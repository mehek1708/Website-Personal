/* Runs before stylesheets so the first paint uses the selected theme. */
(() => {
  const root = document.documentElement;
  const key = 'portfolio-theme';
  let preference = null;
  let system = null;
  try { system = window.matchMedia('(prefers-color-scheme: dark)'); } catch (_) {}
  try {
    const saved = window.localStorage.getItem(key);
    if (saved === 'light' || saved === 'dark') preference = saved;
  } catch (_) { /* Storage may be disabled; retain selection for this page. */ }

  function applyTheme() {
    const theme = preference || (system && system.matches ? 'dark' : 'light');
    root.dataset.theme = theme;
    document.querySelectorAll('.theme-toggle').forEach((button) => {
      const label = `Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`;
      button.setAttribute('aria-label', label);
      button.title = label;
    });
  }

  applyTheme();
  if (system) {
    if (system.addEventListener) system.addEventListener('change', applyTheme);
    else if (system.addListener) system.addListener(applyTheme);
  }
  window.addEventListener('storage', (event) => {
    if (event.key !== key && event.key !== null) return;
    preference = event.newValue === 'light' || event.newValue === 'dark' ? event.newValue : null;
    applyTheme();
  });
  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('.theme-toggle').forEach((button) => {
      button.hidden = false;
      button.addEventListener('click', () => {
        preference = root.dataset.theme === 'dark' ? 'light' : 'dark';
        try { window.localStorage.setItem(key, preference); } catch (_) {}
        applyTheme();
      });
    });
    applyTheme();
  });
})();
