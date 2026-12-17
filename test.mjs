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
  let pending;
  runInNewContext(script, {
    document, window: { visualViewport: viewport }, devicePixelRatio: ratio, navigator: { standalone },
    addEventListener: events.addEventListener.bind(events),
    clearTimeout() { pending = undefined; },
    setTimeout(fn, delay) { assert.equal(delay, 550); pending = fn; return 1; }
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
  return { document, events, meta, settle, resize };
}

test('leaves tabs, other pixel ratios, zoom and unmatched sizes alone', () => {
  assert.doesNotThrow(() => page({ meta: null }));
  for (const options of [{ standalone: false }, { ratio: 2 }]) {
    const p = page(options);
    p.settle();
    assert.equal(p.meta.content, original);
  }
  const p = page();
  for (const size of [[867, 669, 2], [951, 669], [669, 869], [428, 669], [867, 600]]) {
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
