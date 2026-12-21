(function fitDuo() {
  if (window.Capacitor || !navigator.standalone || devicePixelRatio !== 3) return;
  const meta = document.querySelector('meta[name="viewport"]');
  if (!meta) return;
  const original = meta.content;
  const plain = original.split(',').filter(part => !/^\s*viewport-fit\s*=/i.test(part)).join(',');
  const wide = 'width=951, height=669, initial-scale=1, viewport-fit=cover';
  let timer, launch, stale = false;
  const ready = () => !document.hidden && window.visualViewport?.scale === 1 &&
    !document.activeElement?.matches?.('input,textarea,select,[contenteditable]:not([contenteditable="false"])');
  function apply(tag) {
    meta.content = tag;
    window.requestAnimationFrame?.(() => window.dispatchEvent(new Event('resize')));
  }
  function settle() {
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (!ready()) return;
      if (stale) return refresh();
      const width = Math.round(window.visualViewport.width);
      const height = Math.round(window.visualViewport.height);
      const landscape = (width === 867 || width === 951) && (height === 669 || height === 587);
      if (landscape && (meta.content === original || meta.content === plain)) {
        apply(wide);
      } else if (!landscape && (meta.content === wide || meta.content === plain && plain !== original)) {
        apply(original);
      }
    }, 550);
  }
  // On return WebKit may lose the painted area while keeping the same meta value.
  function cancelLaunch() {
    clearTimeout(launch);
    launch = null;
  }
  function refresh() {
    cancelLaunch();
    clearTimeout(timer);
    // Typing or zoom can block this, so settle() finishes it once they end.
    const blocked = !ready();
    stale = blocked && meta.content === wide;
    if (blocked) return;
    if (meta.content === wide) apply(original);
    settle();
  }
  addEventListener('orientationchange', refresh);
  // A fresh install can report full width while the bar is still painted.
  addEventListener('pageshow', event => {
    if (event.persisted) return refresh();
    if (launch !== undefined) return;
    launch = setTimeout(() => {
      if (!ready() || meta.content !== wide || document.body?.dataset?.playing != null) return;
      apply(plain);
      settle();
    }, 1300);
  });
  for (const type of ['pointerdown', 'keydown', 'focusin']) {
    addEventListener(type, cancelLaunch, { once: true, capture: true });
  }
  document.addEventListener('focusout', settle);
  addEventListener('resize', settle);
  window.visualViewport?.addEventListener('resize', settle);
  document.addEventListener('visibilitychange', refresh);
  settle();
})();
