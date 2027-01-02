// The paint pieces: names, words, clips and where each opens. Order here = order in the panel.
window.PAINT_SET = {
  name: 'Paint experiments (WIP)',
  line: "Paint on your website, tweakable parameters, adjustable nipples. Then it's live on your website forever. tested 6x so far. test it on my website, test it on ur website.",
  pieces: [
    { id: 'reactor', name: 'Reactor', who: 'Astra', date: 'Dec 25', line: "Wet paint that loops every four seconds. Draw where it pours in, where it gets pushed and where it gets eaten. Just to play with, it doesn't save yet.", from: 'A note about a small tool for short paint loops. Two builders started on it at the same time.', clip: 'reactor', url: 'reactor/' },
    { id: 'goop', name: 'Goop', who: 'Claude', date: 'Dec 25', line: 'Lay down paint, drag a knife through it, add water, then watch it play back. Save it with a see-through background and put it on your site.', from: 'The same note, the other builder. The first version swirled, so this second one does not.', clip: 'goop', url: 'goop/' },
    { id: 'fray', name: 'Fray', who: 'Claude', date: 'Dec 25', line: 'Draw around a picture or logo and it gets a torn, painted edge. Save it with a see-through background and put it on your site.', from: 'After Goop the aim changed to torn frames and borders. New code.', clip: 'fray', url: 'fray/' },
    { id: 'knife-wipe', name: 'Knife wipe', who: 'Claude', date: 'Dec 26', line: 'Go to another page and a knife smears paint over the whole screen, then scrapes it off. The new page is underneath.', from: 'Uses lighting adapted from Goop. The paint is drawn, not simulated.', clip: 'knife-wipe', url: 'knife-wipe/' },
    { id: 'paintscroll', name: 'Paint on scroll', who: 'Claude', date: 'Dec 26', line: 'Paint stuck to the page, over and under the pictures. Scroll, and a knife drags through it.', from: 'Knife wipe covered the whole screen. Here the paint is part of the page.', clip: 'paintscroll', url: 'paint-scroll/', scrolls: true },
    { id: 'smears', name: 'Werk smears', who: 'Claude', date: 'Dec 26', line: 'The one where you paint straight onto a page. Scroll to scrape it off, or mow it if it is grass. Only a clip for now.', from: 'Made the same day as Paint on scroll.', clip: 'smears' }
  ]
};
