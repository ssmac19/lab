// The gallery wall. Which tools exist comes from experiments.js, words and pictures from gallery-data.js.
// Addresses: #fractal opens the tool (index.html does that), #about-fractal opens its panel here.
window.Gallery = (() => {
// a tool with a set: its name, line and pieces come from that set's own list (paint/set.js)
const PIECES = window.WORDS.filter(t => t.set && window[t.set]).flatMap(t => { const S = window[t.set], dir = window.EXPERIMENTS.find(e => e.id === t.id)?.url; Object.assign(t, { name: S.name, say: S.line }); return S.pieces.map(p => ({ ...p, say: p.line, in: t.id, piece: true, url: p.url && dir + p.url, clip: dir + 'media/' + p.clip + '.mp4' })); });
const words = Object.fromEntries(window.WORDS.map(t => [t.id, t])), clean = { kind: '', say: 'No description yet.', how: [], gives: [], ratio: 1.1, more: [], tier: 2 };
const EXP = window.EXPERIMENTS, EACH = [...EXP].reverse().filter(e => !words[e.id]).map(e => ({ ...clean, id: e.id, name: e.title, thumb: e.thumb, own: true }))
  .concat([...window.WORDS, ...PIECES].filter(t => EXP.some(e => e.id === t.id || e.id === t.in))), by = Object.fromEntries(EACH.map(t => [t.id, t])), url = Object.fromEntries([...EXP, ...window.WORDS.filter(t => t.url), ...PIECES].map(e => [e.id, e.url]));
const TOOLS = EACH.filter(t => !by[t.in]), set = t => [t, ...EACH.filter(k => k.in === t.id && !k.piece)];      // set = the tools behind one thumb
// Placeholder names, dry on purpose. Change them here.
const TIERS = [
  { cls: 'one', name: 'Ready', line: 'These work. Play with them.', high: 190, small: 122 },
  { cls: 'two', name: 'In progress', line: 'May not work, or be useful yet.', high: 125, small: 92 },
  { cls: 'three', name: 'Decommissioned', line: 'Here for parts.', high: 95, small: 74 }
];
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const btn = (text, fn, cls) => { const b = el('button', cls, text); b.type = 'button'; b.onclick = fn; return b; };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const watch = new IntersectionObserver(l => { for (const { target: v, isIntersecting: on } of l) on && !calm ? v.play().catch(() => {}) : v.pause(); });
function media(f, own) {
  if (calm) f = f.replace('-icon.svg', '-icon-still.svg');      // animated icons stand still for people who turned motion off
  const src = own || f.includes('/') ? f : 'gallery/media/' + f;
  if (!/\.(mp4|webm)$/.test(f)) { const i = el('img'); i.src = src; i.alt = ''; i.draggable = false; return i; }
  const v = el('video'); v.muted = v.loop = v.playsInline = true; v.preload = 'none'; if (!own) v.poster = src.replace('.mp4', '.jpg'); v.src = src; watch.observe(v); return v;
}

// Placeholder icon, a dial that fills up. Swap it here once the universal icon set exists.
const LEVELS = ['Back burner', 'Closer to the back burner', 'Closer to in the works', 'In the works'];
function dial(n) {
  const s = el('span', 'dial'), a = n / 3 * 2 * Math.PI, x = 8 + 4.2 * Math.sin(a), y = 8 - 4.2 * Math.cos(a);
  s.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.6" fill="none" stroke="currentColor" stroke-width="1.8"/>' + (n >= 3 ? '<circle cx="8" cy="8" r="4.2" fill="currentColor"/>' : n > 0 ? `<path d="M8 8V3.8A4.2 4.2 0 ${a > Math.PI ? 1 : 0} 1 ${x.toFixed(2)} ${y.toFixed(2)}Z" fill="currentColor"/>` : '') + '</svg>'; return s;
}
const page = document.getElementById('page');
let open = null, pick = null, sift = false, kind = '';

function draw() {
  watch.disconnect(); page.replaceChildren();
  const W = page.clientWidth - parseFloat(getComputedStyle(page).paddingLeft) * 2, phone = innerWidth < 720;
  TIERS.forEach((T, n) => {
    const box = el('section', 'tier ' + T.cls), head = el('div', 'head'); head.append(el('h2', '', T.name), el('p', '', T.line)); box.append(head);
    if (n === 1) { const k = el('p', 'key'); k.append(dial(3), 'In the works', dial(0), 'Back burner'); head.append(k); }
    if (!n) {
      const f = btn(kind || 'Filter', () => { sift = !sift; if (!sift) kind = ''; draw(); }, 'sift'); f.setAttribute('aria-expanded', sift); head.append(f);
      if (sift) { const k = el('div', 'kinds'); for (const g of ['', ...new Set(TOOLS.map(t => t.kind).filter(Boolean))]) { const b = btn(g || 'All', () => { kind = g; open = null; draw(); }); b.setAttribute('aria-pressed', kind === g); k.append(b); } box.append(k); }
    }
    const list = TOOLS.filter(t => t.tier === n + 1 && (!kind || t.kind === kind)), high = phone ? T.small : T.high;
    if (!list.length) box.append(el('p', 'none', 'Nothing here.'));
    let row = [], sum = 0; const rows = []; const all = list.reduce((a, t) => a + (t.ratio), 0), want = W / high, full = all > want ? all / Math.round(all / want) : want;      // even rows, nothing left alone at the end
    for (const t of list) { const r = t.ratio; if (row.length && sum + r / 2 > full) { rows.push([row, sum]); row = []; sum = 0; } row.push(t); sum += r; }
    if (row.length) rows.push([row, sum]);
    for (const [r, s] of rows) {
      const line = el('div', 'row'); for (const t of r) line.append(tile(t));
      if (s < full * .8) { const gap = el('span'); gap.style.flex = (full - s) + ' 1 0'; line.append(gap); }
      box.append(line); if (r.includes(open)) box.append(panel(open));
    }
    page.append(box);
  });
}
function tile(t) {
  const r = t.ratio, b = btn(null, () => go(open === t ? null : t), 'tool'), p = el('span', 'pic'); b.dataset.id = t.id; b.style.flex = r + ' 1 0'; p.style.aspectRatio = r;
  p.append(t.thumb ? media(t.thumb, t.own) : el('span', 'no', 'No picture yet')); const l = el('span', 'label', t.group || t.name); if (t.level != null) { l.prepend(dial(t.level)); b.title = LEVELS[t.level]; p.style.filter = `saturate(${[.12, .4, .7, 1][t.level]}) brightness(${[.6, .75, .9, 1][t.level]})`; } b.append(p, l); b.setAttribute('aria-expanded', t === open); return b;
}
// The play box. A page with a height of its own gets a box that tall, and the box follows it. A tool that fills whatever window it gets has no height of its own:
// it always asks for a bit more than the box, so that one gets a good fixed size instead.
// scrolls: a page that is made to be scrolled. Its box stays lower than the screen, so there is always some of this page left to scroll by.
function fitBox(show, f, min = 0, scrolls = false) {
  let h = 0, timer = 0, wide = 0;
  const set = v => { h = Math.min(4000, Math.round(v)); show.style.height = h + 'px'; }, base = () => scrolls ? Math.max(320, innerHeight * (innerWidth < 720 ? .6 : .75)) : innerWidth < 720 ? innerHeight * .8 : Math.max(min, 600, Math.min(900, innerHeight * .84));
  const need = () => { const d = f.contentDocument; return Math.max(d.documentElement.scrollHeight, d.body.scrollHeight); };
  const fit = () => {
    if (!f.isConnected) return stop(); if (scrolls) return set(base()); if (!f.contentDocument?.body) return;
    const y = scrollY; set(base()); let over = need() - h, last = Infinity, stuck = 0;
    for (let i = 0; i < 40 && over > 1 && stuck < 6; i++) { if (over > last * .9) stuck++; last = over; set(h + over); over = need() - h; }      // stuck = it asks for the same bit more every time
    if (over > 1) { set(base()); if (over < 25) f.contentDocument.documentElement.style.overflow = 'hidden'; }
    if (scrollY !== y) scrollTo({ top: y, behavior: 'instant' });
  };
  const soon = () => { clearTimeout(timer); timer = setTimeout(fit, 120); }, turn = () => { if (innerWidth !== wide) { wide = innerWidth; soon(); } };
  const watchBody = new ResizeObserver(soon), stop = () => { watchBody.disconnect(); removeEventListener('resize', turn); clearTimeout(timer); };
  wide = innerWidth; addEventListener('resize', turn); set(base());
  f.addEventListener('load', () => { fit(); watchBody.disconnect(); const d = f.contentDocument; if (d) { watchBody.observe(d.body); for (const c of d.body.children) watchBody.observe(c); } for (const ms of [500, 1500]) setTimeout(fit, ms); });
}
// Several pieces in one panel: all thumbs together where others have one big picture, in order. The picked one has its words beside them; Play puts it in the box, only that one is loaded.
function pieces(t, p, top, show, words) {
  const all = EACH.filter(k => k.piece && k.in === t.id), wall = el('div', 'six'), info = el('div', 'piece'), bar = el('div', 'nowbar'); info.setAttribute('aria-live', 'polite');
  const to = e => scrollTo({ top: Math.max(0, e.getBoundingClientRect().top + scrollY - 10), behavior: 'instant' });
  const stop = () => { bar.remove(); show.style.height = ''; show.replaceChildren(wall); p.classList.remove('playing'); show.classList.add('all'); to(p); wall.querySelector('[aria-pressed=true]').focus({ preventScroll: true }); };
  const play = k => {
    const f = el('iframe'); f.src = url[k.id]; f.title = k.name; f.allow = 'fullscreen; clipboard-write'; show.replaceChildren(f); p.classList.add('playing'); show.classList.remove('all');
    bar.replaceChildren(el('b', '', k.name), btn('Stop, back to all', stop)); top.before(bar); fitBox(show, f, k.box, k.scrolls); to(p); bar.querySelector('button').focus({ preventScroll: true });
  };
  const choose = k => {
    wall.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.id === k.id));
    info.replaceChildren(el('h4', '', all.indexOf(k) + 1 + '. ' + k.name), el('small', '', k.who + ', ' + k.date), el('p', '', k.say), el('p', 'from', k.from));
    const links = el('div', 'go');
    if (k.url) { const a = el('a', 'plain', 'Launch ' + k.name); a.href = '#' + k.id; a.onclick = () => history.replaceState(null, '', '#about-' + k.id); links.append(btn('Play it here', () => { history.replaceState(null, '', '#about-' + k.id); play(k); }), a); }      // Back from the tool returns to this piece
    if (k.url) info.append(links);
  };
  all.forEach((k, i) => { const b = btn('', () => { pick = k; history.replaceState(null, '', '#about-' + k.id); choose(k); }); b.dataset.id = k.id; b.append(media(k.clip), el('span', '', i + 1 + '. ' + k.name)); wall.append(b); });
  show.replaceChildren(wall); show.classList.add('all'); words.append(info); choose(all.find(k => k === pick) || all[0]);
}
function panel(first) {
  const all = set(first), t = all.includes(pick) ? pick : first;
  const p = el('article', 'panel'), x = btn('\u00d7', () => go(null), 'x'); x.setAttribute('aria-label', 'Close'); p.append(x);
  const top = el('div', 'top'), show = el('div', 'show'), words = el('div', 'words'); top.append(show, words); p.append(top);
  show.append(t.big || t.thumb ? media(t.big || t.thumb, t.own) : el('p', 'none', 'No picture yet'));
  const line = el('p', 'blurb', first.say); words.append(el('h3', '', first.group || t.name), line);
  if (all.length > 1) { const s = el('div', 'switch'); s.setAttribute('role', 'group'); for (const k of all) { const b = btn(k.mode || k.name, () => { pick = k; history.replaceState(null, '', '#about-' + k.id); p.querySelectorAll('video').forEach(v => watch.unobserve(v)); const q = panel(first); p.replaceWith(q); q.querySelector('.switch [aria-pressed=true]').focus({ preventScroll: true }); }); b.setAttribute('aria-pressed', k === t); s.append(b); } words.append(s); }
  if (t.level != null) { const m = el('div', 'meter'), bars = el('span', 'bars'); m.setAttribute('role', 'img'); m.setAttribute('aria-label', LEVELS[t.level]); for (let i = 0; i < 4; i++) bars.append(el('i', i === t.level ? 'on' : '')); m.append('Back burner', bars, 'In the works'); words.append(m); }
  if (first.set) { pieces(first, p, top, show, words); return p; }
  const links = el('div', 'go');
  const toy = by[t.play] || t;      // Copy Hop plays Froggy
  links.append(btn('Play it here', e => {
    const f = el('iframe'), was = show.getBoundingClientRect().top; f.src = url[toy.id]; f.title = toy.name; f.allow = 'fullscreen; clipboard-write'; show.replaceChildren(f); p.classList.add('playing'); e.target.remove(); fitBox(show, f, toy.box, toy.scrolls);
    scrollBy({ top: show.getBoundingClientRect().top - (was < 0 ? 8 : was), behavior: 'instant' });      // the box stays where it was
  }));
  const a = el('a', 'plain', 'Launch ' + toy.name); a.href = '#' + toy.id; links.append(a); if (t.about) { const m = el('a', 'plain', 'More about ' + t.name); m.href = t.about; links.append(m); } words.append(links);
  if (t.how.length) { const o = el('ol'); t.how.forEach(h => o.append(el('li', '', h))); words.append(el('h4', '', 'How it works'), o); }
  if (t.gives.length) words.append(el('h4', '', 'Saves as'), el('div', '', t.gives.join(', ')));
  if (t.more.length) { const m = el('div', 'more'); t.more.forEach(f => m.append(media(f))); p.append(m); }
  return p;
}
function go(t) {
  open = pick = t; history.replaceState(null, '', t ? '#about-' + t.id : location.pathname + location.search); draw(); if (t) reveal();
}
function reveal() { const e = page.querySelector('.tool[aria-expanded=true]'); if (e) scrollTo({ top: Math.max(0, e.getBoundingClientRect().top + scrollY - 10), behavior: 'instant' }); }

addEventListener('keydown', e => { if (e.key === 'Escape' && open && on) { const id = open.id; go(null); page.querySelector(`[data-id="${id}"]`)?.focus({ preventScroll: true }); } });
let last = 0, on = false, at = 0;
addEventListener('resize', () => { if (on && innerWidth !== last && !page.querySelector('iframe')) { last = innerWidth; draw(); } });
return {
  name: id => by[id]?.name,
  // id = the panel to open, '' = just the wall
  show(id) { const want = by[id] || null, t = want && by[want.in] || want; if (on && t === open && want === pick) return; const back = !on && !t; on = true; last = innerWidth; open = t; pick = want; draw(); if (t) { reveal(); if (document.readyState !== 'complete') addEventListener('load', () => open === t && reveal(), { once: true }); } else if (back) scrollTo({ top: at, behavior: 'instant' }); },
  // a tool is on screen: stop the clips and anything playing in the panel. Called before the page is hidden, so the place is kept.
  hide() { if (!on) return; on = false; at = scrollY; watch.disconnect(); page.replaceChildren(); }
};
})();
