'use strict';
// Runs in <head> before the first paint: picks the light (Olympus) or dark (night) theme so the page never flashes the wrong colours.
// Stored choice: localStorage 'vv.theme' = 'light' | 'dark' | 'system' (default).
(function () {
  const pick = () => { const m = localStorage.getItem('vv.theme') || 'system'; return m === 'system' ? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : m; };
  document.documentElement.dataset.theme = pick();
  if (window.vc && window.vc.setTheme) document.documentElement.classList.add('wco'); // desktop shell: OS window buttons sit over the top bar
  window.vvTheme = { pick };
})();
