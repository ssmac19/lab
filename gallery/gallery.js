// The gallery wall. Which tools exist comes from experiments.js, words and pictures from gallery-data.js.
// Addresses: #fractal opens the tool (index.html does that), #about-fractal opens its panel here.
window.Gallery = (() => {
// Full screen, the same for the play box and a launched tool. Where the browser has none (iPhone) or refuses, the box fills the window. Out: hold the button, or Esc.
const Full = (() => {
  const real = () => document.fullscreenElement || document.webkitFullscreenElement, root = document.documentElement;
  let filled = null, dim = 0;
  const off = () => { if (filled) { filled.classList.remove('fill'); filled = null; root.classList.remove('filled'); } if (real()) (document.exitFullscreen || document.webkitExitFullscreen).call(document); };
  const esc = e => { if (e.key === 'Escape' && (filled || real())) { e.stopImmediatePropagation(); off(); } };      // Esc leaves full screen only, it does not also close the panel
  const fill = box => { filled = box; box.classList.add('fill'); };
  function button(box) {      // held for ~1.2 s, so a scribbling kid can't leave by accident
    const b = document.createElement('button'), bar = document.createElement('i'); let t0 = 0, raf = 0; b.type = 'button'; b.className = 'fsx'; b.append(bar, '\u2715 Hold to exit full screen');
    const stop = () => { cancelAnimationFrame(raf); bar.style.width = '0'; t0 = 0; }, tick = () => { const k = Math.min(1, (performance.now() - t0) / 1200); bar.style.width = k * 100 + '%'; if (k >= 1) { stop(); off(); } else raf = requestAnimationFrame(tick); };
    b.onpointerdown = e => { e.preventDefault(); b.classList.remove('dim'); t0 = performance.now(); try { b.setPointerCapture(e.pointerId); } catch (_) {} tick(); };
    b.onpointerup = b.onpointercancel = b.onlostpointercapture = stop; b.oncontextmenu = e => e.preventDefault(); b.onclick = e => { if (!e.detail) off(); };      // detail 0 = pressed with a key
    box.append(b); return b;
  }
  addEventListener('keydown', esc, true);
  for (const n of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(n, () => { if (!real() && !filled) root.classList.remove('filled'); });
  return { off, is: box => box === filled || box === real(), on(box) {
    try { box.querySelector('iframe').contentWindow.addEventListener('keydown', esc, true); } catch (e) { /* other site */ }
    const b = box.querySelector(':scope > .fsx') || button(box); b.classList.remove('dim'); clearTimeout(dim); dim = setTimeout(() => b.classList.add('dim'), 3000);
    root.classList.add('filled'); const ask = box.requestFullscreen || box.webkitRequestFullscreen; if (!ask) return fill(box);
    try { ask.call(box)?.catch(() => fill(box)); } catch (e) { fill(box); }
  } };
})();
// a tool with a set: its name, line and pieces come from that set's own list (paint/set.js)
const PIECES = window.WORDS.filter(t => t.set && window[t.set]).flatMap(t => { const S = window[t.set], dir = window.EXPERIMENTS.find(e => e.id === t.id)?.url; Object.assign(t, { name: S.name, say: S.line }); return S.pieces.map(p => ({ ...p, say: p.line, in: t.id, piece: true, url: p.url && dir + p.url, clip: dir + 'media/' + p.clip + '.mp4' })); });
const words = Object.fromEntries(window.WORDS.map(t => [t.id, t])), clean = { kind: '', say: 'No description yet.', how: [], gives: [], ratio: 1.1, more: [], tier: 2 };
const EXP = window.EXPERIMENTS, EACH = [...EXP].reverse().filter(e => !words[e.id]).map(e => ({ ...clean, id: e.id, name: e.title, thumb: e.thumb, own: true }))
  .concat([...window.WORDS, ...PIECES].filter(t => EXP.some(e => e.id === t.id || e.id === t.in))), by = Object.fromEntries(EACH.map(t => [t.id, t])), url = Object.fromEntries([...EXP, ...window.WORDS.filter(t => t.url), ...PIECES].map(e => [e.id, e.url]));
const VER = Object.fromEntries(EXP.map(e => [e.id, e.version])), version = t => VER[t.id] || t.mode && VER[t.in];      // one place to change it: experiments.js
const TOOLS = EACH.filter(t => !by[t.in]), set = t => [t, ...EACH.filter(k => k.in === t.id && !k.piece)];      // set = the tools behind one thumb
// Placeholder names, dry on purpose. Change them here.
const TIERS = [
  { cls: 'one', name: 'Ready', line: 'These work. Play with them.', high: 190, small: 122 },
  { cls: 'two', name: 'In progress', line: 'May not work, or be useful yet.', high: 125, small: 92 },
  { cls: 'four', tier: 4, name: 'Dev tools', line: 'For making the other stuff.', high: 95, small: 74 },      // shown, and above Decommissioned (Steve, 2027-01-02)
  { cls: 'three', tier: 3, name: 'Decommissioned', line: 'Here for parts.', high: 95, small: 74 }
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
// A picture's own shape, so its box fits it: no bars, nothing cut off.
const shape = (e, f, done) => { const n = (window.SIZES || {})[f], got = () => done((e.naturalWidth || e.videoWidth) / (e.naturalHeight || e.videoHeight) || 1.5); done(n || 1.5); if (!n) e.addEventListener(e.tagName === 'VIDEO' ? 'loadedmetadata' : 'load', got); };
// The other pictures: rows that fill the width, each picture whole. Tap one and it grows to the full width where it is, tap again and it goes back.
function more(t) {
  const m = el('div', 'more');
  t.more.forEach((f, i) => { const e = media(f), b = btn(null, () => { const big = b.getAttribute('aria-expanded') !== 'true'; m.querySelectorAll('button').forEach(k => k.setAttribute('aria-expanded', k === b && big)); const r = b.getBoundingClientRect(); if (r.top < 0 || r.bottom > innerHeight) scrollBy({ top: Math.min(r.top - 10, Math.max(r.top - 10, r.bottom - innerHeight + 10)), behavior: calm ? 'instant' : 'smooth' }); });
    b.setAttribute('aria-expanded', false); b.setAttribute('aria-label', `Picture ${i + 1} of ${t.more.length}, ${t.name}`); shape(e, f, r => b.style.setProperty('--r', r)); b.append(e); m.append(b); });
  requestAnimationFrame(() => m.querySelectorAll('button').forEach(b => b.disabled = b.offsetWidth >= m.offsetWidth - 1));      // already as wide as it gets (phones)
  return m;
}
const page = document.getElementById('page');
let open = null, pick = null, sift = false, kind = '', unfolded = false;

// the strip on top of a playing box: same parts as the bar of a launched tool
function playbar(name, ver, show, extra) {
  const bar = el('div', 'nowbar'), title = el('b'), f = btn('\u26f6 Full screen', () => Full.on(show)); title.append(el('span', '', name)); if (ver) title.append(el('small', '', ver));
  f.title = 'Full screen (exit: hold the Exit button, or Esc)'; bar.append(title, f); if (extra) bar.append(extra); return bar;
}

function draw() {
  Full.off(); watch.disconnect(); page.replaceChildren();
  const W = page.clientWidth - parseFloat(getComputedStyle(page).paddingLeft) * 2, phone = innerWidth < 720;
  TIERS.forEach((T, n) => {
    const box = el('section', 'tier ' + T.cls), head = el('div', 'head'); head.append(el('h2', '', T.name), el('p', '', T.line)); box.append(head);
    if (n === 1) { const k = el('p', 'key'); k.append(dial(3), 'In the works', dial(0), 'Back burner'); head.append(k); }
    if (!n) {
      const f = btn(kind || 'Filter', () => { sift = !sift; if (!sift) kind = ''; draw(); }, 'sift'); f.setAttribute('aria-expanded', sift); head.append(f);
      if (sift) { const k = el('div', 'kinds'); for (const g of ['', ...new Set(TOOLS.map(t => t.kind).filter(Boolean))]) { const b = btn(g || 'All', () => { kind = g; open = null; draw(); }); b.setAttribute('aria-pressed', kind === g); k.append(b); } box.append(k); }
    }
    const list = TOOLS.filter(t => t.tier === (T.tier || n + 1) && (!kind || set(t).some(k => k.kind === kind))), high = phone ? T.small : T.high;
    if (!list.length) box.append(el('p', 'none', 'Nothing here.'));
    if (T.fold && list.length) {      // shut until asked for, or until a link opens one of its tools
      const on = unfolded || list.includes(open), b = btn(on ? 'Hide' : 'Show', () => { unfolded = !on; if (on && list.includes(open)) go(null); else draw(); page.querySelector('.fold').focus({ preventScroll: true }); }, 'fold'); b.setAttribute('aria-expanded', on); b.setAttribute('aria-label', (on ? 'Hide ' : 'Show ') + T.name); head.append(b);
      if (!on) { page.append(box); return; }
    }
    let row = [], sum = 0; const rows = []; const all = list.reduce((a, t) => a + (t.ratio), 0), want = W / high, full = all > want ? all / Math.round(all / want) : want;      // even rows, nothing left alone at the end
    const sets = []; for (const t of list) { const s = sets.find(s => s.some(k => k.id === t.with)); s ? s.push(t) : sets.push([t]); }      // tools that belong together never end up on two rows
    for (const s of sets) { const r = s.reduce((a, t) => a + t.ratio, 0); if (row.length && sum + r / 2 > full) { rows.push([row, sum]); row = []; sum = 0; } row.push(...s); sum += r; }
    if (row.length) rows.push([row, sum]);
    for (const [r, s] of rows) {
      const line = el('div', 'row'); for (const t of r) line.append(tile(t));
      if (s < full * .8) { const gap = el('span'); gap.style.flex = (full - s) + ' 1 0'; line.append(gap); }
      box.append(line); if (r.includes(open)) box.append(panel(open));
    }
    page.append(box);
  });
}
// A thumb that stays close until the mouse is on it, then zooms out. Without a mouse (phones) the clip just plays on: close, zoom out, close again.
function peek(b, v, t) {
  let over = false; b.onpointerenter = e => { if (e.pointerType === 'mouse') { over = true; if (calm) v.currentTime = t.wide[0]; else if (v.currentTime < t.close[1]) v.currentTime = t.close[1]; } }; b.onpointerleave = () => { over = false; if (calm) v.currentTime = 0; };
  if (calm || !matchMedia('(hover: hover)').matches) return;
  const next = () => v.requestVideoFrameCallback ? v.requestVideoFrameCallback(look) : setTimeout(look, 30), look = () => { if (!b.isConnected && v.currentTime) return; const s = v.currentTime; if (!over && s >= t.close[1] - .06 && s < t.close[1]) v.currentTime = 0; else if (over && s >= t.wide[1] - .06 && s < t.wide[1]) v.currentTime = t.wide[0]; next(); };
  next();
}
function tile(t) {
  const r = t.ratio, b = btn(null, () => go(open === t ? null : t), 'tool'), p = el('span', 'pic'); b.dataset.id = t.id; b.style.flex = r + ' 1 0'; p.style.aspectRatio = r;
  p.append(t.thumb ? media(t.thumb, t.own) : el('span', 'no', 'No picture yet')); const l = el('span', 'label', t.group || t.name), inside = t.set ? PIECES.filter(k => k.in === t.id).length : set(t).length; if (inside > 1) l.append(' ', el('small', '', inside + ' inside')); if (t.level != null) { l.prepend(dial(t.level)); b.title = LEVELS[t.level]; p.style.filter = `saturate(${[.12, .4, .7, 1][t.level]}) brightness(${[.6, .75, .9, 1][t.level]})`; } b.append(p, l); b.setAttribute('aria-expanded', t === open); if (t.close) peek(b, p.firstChild, t); return b;
}
// The play box. A page with a height of its own gets a box that tall, and the box follows it. A tool that fills whatever window it gets has no height of its own:
// it always asks for a bit more than the box, so that one gets a good fixed size instead.
// scrolls: a page that is made to be scrolled. Its box stays lower than the screen, so there is always some of this page left to scroll by.
function fitBox(show, f, min = 0, scrolls = false) {      // while the box is full screen it keeps the height it had
  let h = 0, timer = 0, wide = 0;
  const set = v => { h = Math.min(4000, Math.round(v)); show.style.height = h + 'px'; }, base = () => scrolls ? Math.max(320, innerHeight * (innerWidth < 720 ? .6 : .75)) : innerWidth < 720 ? innerHeight * .8 : Math.max(min, 600, Math.min(900, innerHeight * .84));
  const need = () => { const d = f.contentDocument; return Math.max(d.documentElement.scrollHeight, d.body.scrollHeight); };
  const fit = () => {
    if (!f.isConnected) return stop(); if (Full.is(show)) return; if (scrolls) return set(base()); if (!f.contentDocument?.body) return;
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
  const all = EACH.filter(k => k.piece && k.in === t.id), wall = el('div', 'six'), info = el('div', 'piece'); let bar; info.setAttribute('aria-live', 'polite');
  const to = e => scrollTo({ top: Math.max(0, e.getBoundingClientRect().top + scrollY - 10), behavior: 'instant' });
  const stop = () => { Full.off(); bar.remove(); show.style.height = ''; show.replaceChildren(wall); p.classList.remove('playing'); show.classList.add('all'); to(p); wall.querySelector('[aria-pressed=true]').focus({ preventScroll: true }); };
  const play = k => {
    const f = el('iframe'); f.src = url[k.id]; f.title = k.name; f.allow = 'fullscreen; clipboard-write'; show.replaceChildren(f); p.classList.add('playing'); show.classList.remove('all');
    const s = btn('Stop', stop); s.append(el('span', 'wide', ', back to all')); bar?.remove(); bar = playbar(k.name, version(k), show, s); top.before(bar); fitBox(show, f, k.box, k.scrolls); to(p); s.focus({ preventScroll: true });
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
// The thanked person's own video, small and silent, played by Vimeo. Stays out of sight until Vimeo says it is ready, so a blocked or removed video leaves only the link.
function theirs(name, id, from, to) {      // from, to = seconds: only that stretch, over and over
  const f = el('iframe', 'theirs'); f.title = 'Video by ' + name; f.allow = 'autoplay'; f.loading = 'lazy'; f.referrerPolicy = 'strict-origin-when-cross-origin';
  f.src = `https://player.vimeo.com/video/${id}?dnt=1&muted=1&loop=1&title=0&byline=0&portrait=0&controls=0` + (calm ? '' : '&autoplay=1');
  const say = (method, value) => f.contentWindow?.postMessage(JSON.stringify({ method, value }), 'https://player.vimeo.com');
  addEventListener('message', function hear(e) {
    if (!f.isConnected) return removeEventListener('message', hear);
    if (e.source !== f.contentWindow || e.origin !== 'https://player.vimeo.com') return;
    let d = e.data; if (typeof d === 'string') try { d = JSON.parse(d); } catch (x) { return; }
    if (d.event === 'ready') { f.classList.add('ready'); if (to) { say('setCurrentTime', from); say('addEventListener', 'timeupdate'); } }
    if (/^(timeupdate|playProgress)$/.test(d.event) && (d.data.seconds >= to || d.data.seconds < from - 1)) say('setCurrentTime', from);
  });
  return f;
}
function panel(first) {
  const all = set(first), t = all.includes(pick) ? pick : first;
  const p = el('article', 'panel'), x = btn('\u00d7', () => go(null), 'x'); x.setAttribute('aria-label', 'Close'); p.append(x);
  const top = el('div', 'top'), show = el('div', 'show'), words = el('div', 'words'); top.append(show, words); p.append(top);
  if (t.big || t.thumb) { const e = media(t.big || t.thumb, t.own); if (!first.set) { top.classList.add('fit'); shape(e, t.big || t.thumb, r => top.style.setProperty('--r', r)); } show.append(e); } else show.append(el('p', 'none', 'No picture yet'));
  const h3 = el('h3', '', t.mode ? first.group : t.name); if (version(t)) h3.append(' ', el('small', '', version(t)));
  words.append(h3, el('p', 'blurb', t.mode ? first.say : t.say));
  if (t.kin) { const k = el('p', 'kin'); t.kin.split(/\[(.+?)\]\((.+?)\)/).forEach((s, i, all) => { if (i % 3 === 0) k.append(s); else if (i % 3 === 1) { const a = el('a', '', s), h = all[i + 1]; a.href = h; if (/^#about-/.test(h)) a.onclick = e => { e.preventDefault(); api.show(h.slice(7)); history.replaceState(null, '', h); }; else if (/^http/.test(h)) { a.target = '_blank'; a.rel = 'noopener'; } k.append(a); } }); words.append(k); }      // what it came from, or what it became
  if (all.length > 1) {      // a family: a picture of each one, before anything else, so none is missed
    const s = el('div', 'fam'); s.setAttribute('role', 'group'); s.setAttribute('aria-label', first.group); s.style.setProperty('--n', all.length);
    for (const k of all) { const b = btn(null, () => { pick = k; history.replaceState(null, '', '#about-' + k.id); p.querySelectorAll('video').forEach(v => watch.unobserve(v)); const q = panel(first); p.replaceWith(q); q.querySelector('.fam [aria-pressed=true]').focus({ preventScroll: true }); }); b.append(media(k.thumb, k.own), el('span', '', k.mode || k.name)); b.setAttribute('aria-pressed', k === t); s.append(b); }
    top.before(s);
  }
  if (t.level != null) { const m = el('div', 'meter'), bars = el('span', 'bars'); m.setAttribute('role', 'img'); m.setAttribute('aria-label', LEVELS[t.level]); for (let i = 0; i < 4; i++) bars.append(el('i', i === t.level ? 'on' : '')); m.append('Back burner', bars, 'In the works'); words.append(m); }
  if (first.set) { pieces(first, p, top, show, words); return p; }
  const links = el('div', 'go');
  const toy = by[t.play] || t;      // Copy Hop plays Froggy
  links.append(btn('Play it here', e => {
    const f = el('iframe'), was = show.getBoundingClientRect().top; f.src = url[toy.id]; f.title = toy.name; f.allow = 'fullscreen; clipboard-write'; show.replaceChildren(f); p.classList.add('playing'); e.target.remove(); const bar = playbar(toy.name, version(toy), show); top.before(bar); fitBox(show, f, toy.box, toy.scrolls);
    scrollBy({ top: show.getBoundingClientRect().top - Math.max(was, bar.offsetHeight + 8), behavior: 'instant' });      // the box stays where it was, with its strip in sight
  }));
  const a = el('a', 'plain', 'Launch ' + toy.name); a.href = '#' + toy.id; links.append(a); if (t.about) { const m = el('a', 'plain', 'More about ' + t.name); m.href = t.about; links.append(m); } if (t.archive) { const m = el('a', 'plain', t.archiveName || 'Archive'); m.href = t.archive; links.append(m); } for (const [n, h] of t.links || []) { const m = el('a', 'plain', n); m.href = h; links.append(m); } for (const id of t.also || []) if (by[id]) { const m = el('a', 'plain', 'See ' + by[id].name); m.href = '#about-' + id; links.append(m); } words.append(links);
  if (t.how.length) { const o = el('ol'); t.how.forEach(h => o.append(el('li', '', h))); words.append(el('h4', '', 'How it works'), o); }
  if (t.under) { const f = el('figure', 'under'), e = media(t.under); shape(e, t.under, r => e.style.aspectRatio = r); f.append(e, el('figcaption', '', t.note)); words.append(f); }
  if (t.gives.length) words.append(el('h4', '', 'Saves as'), el('div', '', t.gives.join(', ')));
  if (t.thanks) { const [name, href, rest, ...clip] = t.thanks, a = el('a', '', name), d = el('div', 'thanks', 'Thanks to '); a.href = href; a.target = '_blank'; a.rel = 'noopener'; d.append(a, rest); words.append(el('h4', '', 'Thanks'), d); if (clip.length) d.after(theirs(name, ...clip)); }
  if (t.more.length) { const m = more(t); if (t.pair) m.classList.add('pair'); p.append(m); }      // pair: the first two share a full row
  if (t.small) { const m = more({ name: t.name, more: t.small }); m.classList.add('tiny'); if (/flat/.test(t.small[0])) m.classList.add('square'); p.append(m); }      // a second, small row
  if (t.docs) { const d = el('section', 'docs'), o = el('ol'), m = more({ name: t.name, more: t.docs.pics }); m.classList.add('little'); t.docs.how.forEach(h => o.append(el('li', '', h))); d.append(el('h4', '', 'How to use it'), o, m); p.append(d); }
  return p;
}
function go(t) {
  open = pick = t; history.replaceState(null, '', t ? '#about-' + t.id : location.pathname + location.search); draw(); if (t) reveal();
}
function reveal() { const e = page.querySelector('.tool[aria-expanded=true]'); if (e) scrollTo({ top: Math.max(0, e.getBoundingClientRect().top + scrollY - 10), behavior: 'instant' }); }

addEventListener('keydown', e => { if (e.key === 'Escape' && open && on) { const id = open.id; go(null); page.querySelector(`[data-id="${id}"]`)?.focus({ preventScroll: true }); } });
let last = 0, on = false, at = 0;
addEventListener('resize', () => { if (on && innerWidth !== last && !page.querySelector('.show iframe')) { last = innerWidth; draw(); } });
const api = {
  full: Full,
  name: id => by[id]?.name,
  // id = the panel to open, '' = just the wall
  show(id) { const want = by[id] || null, t = want && by[want.in] || want; if (on && t === open && want === pick) return; const back = !on && !t; on = true; last = innerWidth; open = t; pick = want; draw(); if (t) { reveal(); if (document.readyState !== 'complete') addEventListener('load', () => open === t && reveal(), { once: true }); } else if (back) scrollTo({ top: at, behavior: 'instant' }); },
  // a tool is on screen: stop the clips and anything playing in the panel. Called before the page is hidden, so the place is kept.
  hide() { Full.off(); if (!on) return; on = false; at = scrollY; watch.disconnect(); page.replaceChildren(); }
};
return api;
})();
