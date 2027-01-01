// The gallery wall. Which tools exist comes from experiments.js, words and pictures from gallery-data.js.
// Addresses: #fractal opens the tool (index.html does that), #about-fractal opens its panel here.
window.Gallery = (() => {
const words = Object.fromEntries(window.WORDS.map(t => [t.id, t])), clean = { kind: '', say: 'No description yet.', how: [], gives: [], ratio: 1.1, more: [], tier: 2 };
const EXP = window.EXPERIMENTS, TOOLS = [...EXP].reverse().filter(e => !words[e.id]).map(e => ({ ...clean, id: e.id, name: e.title, thumb: e.thumb, own: true }))
  .concat(window.WORDS.filter(t => EXP.some(e => e.id === t.id))), by = Object.fromEntries(TOOLS.map(t => [t.id, t])), url = Object.fromEntries(EXP.map(e => [e.id, e.url]));
// Placeholder names, dry on purpose. Change them here.
const TIERS = [
  { cls: 'one', name: 'Ready', line: 'These work. Play with them.', high: 190, small: 122 },
  { cls: 'two', name: 'In progress', line: 'May not work, or be useful yet.', high: 125, small: 92 },
  { cls: 'three', name: 'Earlier attempts', line: 'Kept to look at. Not maintained.', high: 95, small: 74 }
];
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const btn = (text, fn, cls) => { const b = el('button', cls, text); b.type = 'button'; b.onclick = fn; return b; };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const watch = new IntersectionObserver(l => { for (const { target: v, isIntersecting: on } of l) on && !calm ? v.play().catch(() => {}) : v.pause(); });
function media(f, own) {
  const src = own ? f : 'gallery/media/' + f;
  if (!/\.(mp4|webm)$/.test(f)) { const i = el('img'); i.src = src; i.alt = ''; i.draggable = false; return i; }
  const v = el('video'); v.muted = v.loop = v.playsInline = true; v.preload = 'none'; if (!own) v.poster = src.replace('.mp4', '.jpg'); v.src = src; watch.observe(v); return v;
}

const page = document.getElementById('page');
let open = null, sift = false, kind = '';

function draw() {
  watch.disconnect(); page.replaceChildren();
  const W = page.clientWidth - parseFloat(getComputedStyle(page).paddingLeft) * 2, phone = innerWidth < 720;
  TIERS.forEach((T, n) => {
    const box = el('section', 'tier ' + T.cls), head = el('div', 'head'); head.append(el('h2', '', T.name), el('p', '', T.line)); box.append(head);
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
  p.append(t.thumb ? media(t.thumb, t.own) : el('span', 'no', 'No picture yet')); b.append(p, el('span', 'label', t.name)); b.setAttribute('aria-expanded', t === open); return b;
}
function panel(t) {
  const p = el('article', 'panel'), x = btn('\u00d7', () => go(null), 'x'); x.setAttribute('aria-label', 'Close'); p.append(x);
  const top = el('div', 'top'), show = el('div', 'show'), words = el('div', 'words'); top.append(show, words); p.append(top);
  show.append(t.big || t.thumb ? media(t.big || t.thumb, t.own) : el('p', 'none', 'No picture yet'));
  const line = el('p', 'blurb', t.say); words.append(el('h3', '', t.name), line);
  const links = el('div', 'go');
  links.append(btn('Play it here', e => { const f = el('iframe'); f.src = url[t.id]; f.title = t.name; f.allow = 'fullscreen; clipboard-write'; show.replaceChildren(f); show.classList.add('playing'); e.target.remove(); }));
  const a = el('a', 'plain', 'Launch ' + t.name); a.href = '#' + t.id; links.append(a); words.append(links);
  if (t.how.length) { const o = el('ol'); t.how.forEach(h => o.append(el('li', '', h))); words.append(el('h4', '', 'How it works'), o); }
  if (t.gives.length) words.append(el('h4', '', 'Saves as'), el('div', '', t.gives.join(', ')));
  if (t.more.length) { const m = el('div', 'more'); t.more.forEach(f => m.append(media(f))); p.append(m); }
  return p;
}
function go(t) {
  open = t; history.replaceState(null, '', t ? '#about-' + t.id : location.pathname + location.search); draw(); if (t) reveal();
}
function reveal() { const e = page.querySelector('.tool[aria-expanded=true]'); if (e) scrollTo({ top: Math.max(0, e.getBoundingClientRect().top + scrollY - 10), behavior: 'instant' }); }

addEventListener('keydown', e => { if (e.key === 'Escape' && open && on) { const id = open.id; go(null); page.querySelector(`[data-id="${id}"]`)?.focus({ preventScroll: true }); } });
let last = 0, on = false, at = 0;
addEventListener('resize', () => { if (on && innerWidth !== last && !page.querySelector('iframe')) { last = innerWidth; draw(); } });
return {
  name: id => by[id]?.name,
  // id = the panel to open, '' = just the wall
  show(id) { const t = by[id] || null; if (on && t === open) return; const back = !on && !t; on = true; last = innerWidth; open = t; draw(); if (t) { reveal(); if (document.readyState !== 'complete') addEventListener('load', () => open === t && reveal(), { once: true }); } else if (back) scrollTo({ top: at, behavior: 'instant' }); },
  // a tool is on screen: stop the clips and anything playing in the panel. Called before the page is hidden, so the place is kept.
  hide() { if (!on) return; on = false; at = scrollY; watch.disconnect(); page.replaceChildren(); }
};
})();
