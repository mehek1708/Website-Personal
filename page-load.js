/* Reset only refreshes; direct section links and Back/Forward keep their place. */
(() => {
  const navigation = performance.getEntriesByType?.('navigation')[0];
  const reloaded = navigation ? navigation.type === 'reload' : performance.navigation?.type === 1;
  if (!reloaded) return;

  const restoration = history.scrollRestoration;
  history.scrollRestoration = 'manual';
  if (location.hash) {
    try { history.replaceState(history.state, '', location.pathname + location.search); } catch (_) {}
  }
  const goToLanding = () => window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  goToLanding();
  document.addEventListener('DOMContentLoaded', goToLanding, { once: true });
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) {
      history.scrollRestoration = restoration || 'auto';
      return;
    }
    goToLanding();
    requestAnimationFrame(() => {
      goToLanding();
      history.scrollRestoration = restoration || 'auto';
    });
  }, { once: true });
})();
