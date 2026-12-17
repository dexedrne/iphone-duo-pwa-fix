(function fitDuo() {
  if (!navigator.standalone || devicePixelRatio !== 3) return;
  const meta = document.querySelector('meta[name="viewport"]');
  if (!meta) return;
  const original = meta.content;
  const wide = 'width=951, height=669, initial-scale=1, viewport-fit=cover';
  let timer;
  function settle() {
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (document.hidden || window.visualViewport?.scale !== 1) return;
      const { width, height } = window.visualViewport;
      const landscape = (width === 867 || width === 951) && (height === 669 || height === 587);
      if (landscape && meta.content === original && (width === 867 || height === 587)) {
        meta.content = wide;
      } else if (!landscape && meta.content === wide) {
        meta.content = original;
      }
    }, 550);
  }
  // On return WebKit may lose the painted area while keeping the same meta value.
  function refresh() {
    clearTimeout(timer);
    if (document.hidden || window.visualViewport?.scale !== 1) return;
    if (meta.content === wide) meta.content = original;
    settle();
  }
  addEventListener('orientationchange', refresh);
  addEventListener('pageshow', event => { if (event.persisted) refresh(); });
  addEventListener('resize', settle);
  window.visualViewport?.addEventListener('resize', settle);
  document.addEventListener('visibilitychange', refresh);
  settle();
})();
