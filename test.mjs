import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { runInNewContext } from 'node:vm';

const script = readFileSync(new URL('./duo-fit.js', import.meta.url), 'utf8');
const original = 'width=device-width, initial-scale=1';
const wide = 'width=951, height=669, initial-scale=1, viewport-fit=cover';

function page({ standalone = true, ratio = 3, meta = { content: original } } = {}) {
  const events = new EventTarget();
  const viewport = Object.assign(new EventTarget(), { width: 867, height: 669, scale: 1 });
  const document = Object.assign(new EventTarget(), { hidden: false, querySelector: () => meta });
  let pending, retry;
  runInNewContext(script, {
    document, window: { visualViewport: viewport }, devicePixelRatio: ratio, navigator: { standalone },
    addEventListener: events.addEventListener.bind(events),
    clearTimeout(id) { if (id === 1) pending = undefined; if (id === 2) retry = undefined; },
    setTimeout(fn, delay) { if (delay === 1300) { retry = fn; return 2; } assert.equal(delay, 550); pending = fn; return 1; }
  });
  function settle() {
    const fn = pending;
    pending = undefined;
    fn?.();
  }
  function resize(width, height, scale = 1) {
    Object.assign(viewport, { width, height, scale });
    viewport.dispatchEvent(new Event('resize'));
    settle();
  }
  return { document, events, viewport, meta, settle, resize, retry: () => { const fn = retry; retry = undefined; fn?.(); } };
}

test('leaves tabs, other pixel ratios, zoom and unmatched sizes alone', () => {
  assert.doesNotThrow(() => page({ meta: null }));
  for (const options of [{ standalone: false }, { ratio: 2 }]) {
    const p = page(options);
    p.settle();
    assert.equal(p.meta.content, original);
  }
  const p = page();
  for (const size of [[867, 669, 2], [669, 869], [428, 669], [867, 600]]) {
    p.resize(...size);
    assert.equal(p.meta.content, original);
  }
});

test('holds the wide request even when the visible width stays at 867', () => {
  const p = page();
  assert.equal(p.meta.content, original);
  p.settle();
  assert.equal(p.meta.content, wide);
  for (const width of [867, 951, 867]) {
    p.resize(width, 669);
    assert.equal(p.meta.content, wide);
  }
  p.events.dispatchEvent(new Event('orientationchange'));
  assert.equal(p.meta.content, original);
  p.resize(669, 869);
  assert.equal(p.meta.content, original);
  p.resize(867, 669);
  assert.equal(p.meta.content, wide);
  p.resize(428, 669);
  assert.equal(p.meta.content, original);
  p.resize(867, 669);
  assert.equal(p.meta.content, wide);
});

test('refreshes on foreground and cached page restoration', () => {
  const p = page();
  p.settle();
  p.document.hidden = true;
  p.document.dispatchEvent(new Event('visibilitychange'));
  p.settle();
  assert.equal(p.meta.content, wide);
  p.document.hidden = false;
  p.document.dispatchEvent(new Event('visibilitychange'));
  assert.equal(p.meta.content, original);
  p.resize(951, 587);
  assert.equal(p.meta.content, wide);
  p.events.dispatchEvent(Object.assign(new Event('pageshow'), { persisted: true }));
  assert.equal(p.meta.content, original);
  p.resize(867, 587);
  assert.equal(p.meta.content, wide);
});

test('finishes a foreground refresh once the keyboard closes', () => {
  const p = page();
  p.settle();
  const focus = () => { p.document.activeElement = { matches: () => true }; };
  const blur = () => {
    p.document.activeElement = null;
    p.document.dispatchEvent(new Event('focusout'));
    p.settle();
  };
  focus();
  blur();
  assert.equal(p.meta.content, wide, 'typing alone does not refit');
  focus();
  for (const hidden of [true, false]) {
    p.document.hidden = hidden;
    p.document.dispatchEvent(new Event('visibilitychange'));
  }
  p.resize(867, 300);
  assert.equal(p.meta.content, wide, 'nothing changes while typing');
  Object.assign(p.viewport, { height: 669 });
  blur();
  assert.equal(p.meta.content, original);
  p.settle();
  assert.equal(p.meta.content, wide);
  p.resize(867, 669);
  assert.equal(p.meta.content, wide, 'the refresh runs only once');
});

test('retries an idle launch even when the viewport already reports full size', () => {
  for (const type of ['', 'keydown', 'pointerdown', 'focusin', 'visibilitychange']) {
    const p = page();
    p.events.dispatchEvent(new Event('pageshow'));
    p.resize(951, 669);
    assert.equal(p.meta.content, wide);
    if (type === 'visibilitychange') {
      p.document.hidden = true;
      p.document.dispatchEvent(new Event(type));
      p.document.hidden = false;
    } else if (type) p.events.dispatchEvent(new Event(type));
    p.retry();
    assert.equal(p.meta.content, type ? wide : original);
    p.settle();
    assert.equal(p.meta.content, wide);
    p.events.dispatchEvent(new Event('pageshow'));
    p.retry();
    assert.equal(p.meta.content, wide);
  }
});

test('temporarily drops cover and restores the original on a turn during retry', () => {
  const covered = original + ', viewport-fit=cover';
  const p = page({meta:{content:covered}});
  p.events.dispatchEvent(new Event('pageshow'));
  p.settle();
  p.retry();
  assert.equal(p.meta.content, original);
  p.resize(669, 951);
  assert.equal(p.meta.content, covered);
});

test('accepts fractional Duo readings but rejects nearby whole sizes', () => {
  const p = page();
  p.resize(866.97, 587.12);
  assert.equal(p.meta.content, wide);
  p.resize(868, 587);
  assert.equal(p.meta.content, original);
});

test('example shows live safe area insets and keeps the edge stripe', () => {
  const html = readFileSync(new URL('./example.html', import.meta.url), 'utf8');
  assert.match(html, /border-right: 16px solid transparent/);
  assert.match(html, /repeating-linear-gradient\(#ff5377 0 24px, white 24px 30px\) border-box/);
  assert.match(html, /#near \{ width: env\(safe-area-inset-left, 0px\); height: env\(safe-area-inset-top, 0px\) \}/);
  assert.match(html, /#far \{ width: env\(safe-area-inset-right, 0px\); height: env\(safe-area-inset-bottom, 0px\) \}/);
  const boxes = {
    main: { width: 951, height: 669 },
    '#near': { width: 62, height: 0 },
    '#far': { width: 0, height: 20.6 }
  };
  const nodes = {}, observed = new Set();
  let notify;
  const querySelector = name => nodes[name] ??= { getBoundingClientRect: () => boxes[name] };
  runInNewContext(html.match(/<script>([\s\S]*?)<\/script>/)[1], {
    document: { querySelector }, navigator: { standalone: true }, window: {},
    ResizeObserver: class {
      constructor(fn) { notify = fn; }
      observe(node) { observed.add(node); }
    }
  });
  assert.equal(nodes['#insets'].textContent, 'T 0 · R 0 · B 21 · L 62');
  for (const name of ['main', '#near', '#far']) assert.ok(observed.has(nodes[name]), name);
  // A half turn swaps the sides without resizing the page.
  boxes['#near'].width = 0;
  boxes['#far'].width = 62;
  notify();
  assert.equal(nodes['#insets'].textContent, 'T 0 · R 62 · B 21 · L 0');
});
