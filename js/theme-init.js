/*
 * Runs before first paint, so the page never flashes the wrong theme.
 * Uses the visitor's saved choice, or their device setting if they haven't made one.
 */
(() => {
  const device = matchMedia('(prefers-color-scheme: dark)');

  function applyTheme() {
    let saved;
    try {
      saved = localStorage.getItem('healy-theme');
    } catch {
      // Storage can be blocked in private browsing; follow the device
    }
    document.documentElement.dataset.bsTheme = saved || (device.matches ? 'dark' : 'light');
  }

  applyTheme();
  device.addEventListener('change', applyTheme);
})();
