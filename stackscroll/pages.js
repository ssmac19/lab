/* =============================================================
   STACKSCROLL — the list of pages, top to bottom.
   Adding a page = adding one line here.

   id      permanent; used in links (#id). Don't rename once public.
   title   label in the nav
   src     the page itself. Any URL:
             'pages/04.html'                         a file in this folder (GitHub repo)
             'https://media.smacadams.com/…/x.html'  an R2 file
             'https://something.webstudio.is/…'      a Webstudio page
           Pages on another site need one line in their <head> so the stack
           can read their height:
             <script src="https://lab.smacadams.com/stackscroll/stackscroll-page.js"></script>
           Without it they show at `height`.
   height  optional: only for pages that can't report their height (default: one screen)
   thumb   optional image for the nav thumbnail (otherwise a live mini copy of the page)

   landing  the page a first-time visitor starts on
   seams    optional layers over the join after a page:
            { after:'01', src:'seams/01-02.html', up:150, down:150 }
            up/down = how far it reaches into the page above / below, in px
   ============================================================= */
window.STACK = {
  landing: '01',

  pages: [
    { id:'01', title:'One',   src:'pages/01.html' },
    { id:'02', title:'Two',   src:'pages/02.html' },
    { id:'03', title:'Three', src:'pages/03.html' },
  ],

  seams: [
    { after:'01', src:'seams/01-02.html', up:120, down:120 },
  ],
};
