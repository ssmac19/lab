// The paint family: one list for the Web Experiments panel, and later the Werk post. Made 2027-01-01.
// ALL WORDS HERE ARE PLACEHOLDERS BY CLAUDE, the family name too. Steve rewrites them and cuts pieces.
// Order here = order on the page. To cut a piece: delete its line, then run build.py (remakes the combined clip and the copies).
// url = folder in here to open (none = clip only). clip = media/<clip>.mp4 with a .jpg still. from = how it came about.
window.PAINT_SET = {
  name: 'Paint experiments (WIP)',
  line: 'Thick paint for web pages, tried six ways over two days.',
  pieces: [
    { id: 'reactor', name: 'Reactor', who: 'Astra', date: 'Dec 25', line: 'A four-second paint loop. Draw where paint comes in, gets pushed and gets eaten.', from: 'A note about a small tool for short paint loops. Two builders started on it at the same time.', clip: 'reactor', url: 'reactor/' },
    { id: 'goop', name: 'Goop', who: 'Claude', date: 'Dec 25', line: 'Strokes play one after another on a blank canvas: paint, knife, water, growth. Saves see-through frames.', from: 'The same note, the other builder. The first version swirled, so this second one does not.', clip: 'goop', url: 'goop/' },
    { id: 'fray', name: 'Fray', who: 'Claude', date: 'Dec 25', line: 'Draw a shape around a graphic and torn material flows inside it. Saves see-through pictures.', from: 'After Goop the aim changed to torn frames and borders. New code.', clip: 'fray', url: 'fray/' },
    { id: 'knife-wipe', name: 'Knife wipe', who: 'Claude', date: 'Dec 26', line: 'A page change. Paint covers the page, the page swaps, a scrape clears it.', from: 'Uses lighting adapted from Goop. The paint is drawn, not simulated.', clip: 'knife-wipe', url: 'knife-wipe/' },
    { id: 'paintscroll', name: 'Paint on scroll', who: 'Claude', date: 'Dec 26', line: 'Paint that sits in the page, over and under the pictures. Scrolling moves the knife.', from: 'Knife wipe covered the whole screen. Here the paint is part of the page.', clip: 'paintscroll', url: 'paint-scroll/', scrolls: true },
    { id: 'smears', name: 'Werk smears', who: 'Claude', date: 'Dec 26', line: 'Paint or grass over a portfolio page. Scrolling scrapes or mows it off.', from: 'Made the same day as Paint on scroll.', clip: 'smears' }
  ]
};
