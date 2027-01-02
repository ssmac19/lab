// First script in every tool page. Opened by its own address, a tool has no way out, so this moves the visitor into the gallery's bar
// (index.html), which has All, the landing page, and the part of the site they came from. Inside any frame, or as a home screen app, it does nothing.
(() => {
  if (self !== top || matchMedia('(display-mode: standalone)').matches || navigator.standalone) return;
  const root = new URL('.', document.currentScript.src), path = location.pathname.slice(root.pathname.length).replace(/index\.html$/, '');
  try {
    if (sessionStorage.getItem('wx.alone') === path) return;      // the gallery has no place for this one
    if (document.referrer && new URL(document.referrer).origin !== location.origin) sessionStorage.setItem('wx.from', document.referrer);
    sessionStorage.setItem('wx.at', JSON.stringify([path, location.search + location.hash]));
  } catch (e) { return; }
  location.replace(root.href + '#at');
})();
