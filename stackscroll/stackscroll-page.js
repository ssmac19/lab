/* stackscroll-page.js
   Put this in a page's <head> if the page lives on a different site from the
   stack (R2, Webstudio, GitHub Pages…). It tells the stack how tall the page is.
   Pages in the stack's own folder don't need it (harmless if present).

   It also sets --screen on the page: the visitor's real screen height.
   Inside the stack, 100vh means "this page's height", not the screen,
   so use var(--screen, 100vh) for "one screen tall". */
(function () {
  if (window.parent === window) return;          // opened on its own: do nothing
  var root = document.documentElement;
  root.style.overflow = 'hidden';
  function send() {
    parent.postMessage({ stackscroll:'height', h:Math.ceil(root.getBoundingClientRect().height) }, '*');
  }
  addEventListener('message', function (e) {
    if (e.data && e.data.stackscroll === 'screen') {
      root.style.setProperty('--screen', e.data.h + 'px');
      root.style.setProperty('--ss-vh', (e.data.h / 100) + 'px');   // used by pages served through frame-pass
    }
  });
  if (window.ResizeObserver) new ResizeObserver(send).observe(root);
  addEventListener('load', send);
  send();
})();
