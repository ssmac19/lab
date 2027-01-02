// node check-way-back.js : lists tool pages that lost their way back (a new copy from the source folder drops the line). "fix" puts it back.
const fs = require('fs'); global.window = {}; for (const f of ['experiments.js', 'paint/set.js']) (0, eval)(fs.readFileSync(f, 'utf8'));
const fix = process.argv[2] === 'fix', lost = [];
for (const u of window.EXPERIMENTS.flatMap(e => e.set ? window[e.set].pieces.filter(p => p.url).map(p => e.url + p.url) : [e.url])) {
  const f = u.endsWith('/') ? u + 'index.html' : u; let b = fs.readFileSync(f, 'utf8'); if (b.includes('way-back.js')) continue; lost.push(f);
  const m = b.match(/<meta charset[^>]*>/i) || b.match(/<head[^>]*>/i) || b.match(/<!doctype html>/i); if (!fix || !m) continue;
  const at = m.index + m[0].length; fs.writeFileSync(f, b.slice(0, at) + '<script src="' + '../'.repeat(f.split('/').length - 1) + 'way-back.js"></script>' + b.slice(at));
}
console.log(lost.length ? (fix ? 'Put back in: ' : 'No way back in: ') + lost.join(', ') : 'Every tool page has its way back.');
