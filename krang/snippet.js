// Builds the paste-ready Krang embed code. Shared by the standalone builder (index.html)
// and the in-page tool (tool.js, bundled into krang-field.js).

export const ENGINE_URL = 'https://media.smacadams.com/webExpergies/krang/krang-field.js?v=4';

export const DEFAULT_BG = { top: '#ff3f97', bottom: '#f2832f', dots: '#ffffff', dotAlpha: 0, dotSize: 1.5, spacing: 14, image: '', imageFit: 'cover' };

const hexA = (hex, a) => { const n = parseInt(String(hex).slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };

/** CSS background for a bg settings object (dots over optional image over gradient). */
export function bgCss(bg, imageOverride) {
  const b = { ...DEFAULT_BG, ...bg }, src = imageOverride ?? b.image, tile = b.imageFit === 'tile';
  const img = src ? `url('${src}') center/${tile ? 'auto' : b.imageFit} ${tile ? 'repeat' : 'no-repeat'}, ` : '';
  return `radial-gradient(circle,${hexA(b.dots, b.dotAlpha)} ${b.dotSize}px,transparent ${b.dotSize + 0.1}px) 0 0/${b.spacing}px ${b.spacing}px, ${img}linear-gradient(${b.top},${b.bottom})`;
}

const attrJSON = (o) => JSON.stringify(o).replace(/&/g, '&amp;').replace(/'/g, '&#39;');

/**
 * field: { style, cell, packing, bpm, lines, arms }
 * look: full look; only keys that differ from lookDefaults (plus brain/line colour) are written
 * bg: background settings
 * inner: HTML inside the box (your LOOK AT THIS thing etc.)
 * boxStyle: the box's own inline style (size/layout)
 * tool: true = controls show on the page, false = data-tool="off" (ready to publish)
 */
export function buildSnippet({ field: f, look, lookDefaults = {}, bg, inner, boxStyle, tool }) {
  const always = ['brain', 'lineColor', 'lineAlpha'];
  const lk = Object.fromEntries(Object.entries(look).filter(([k, v]) =>
    always.includes(k) || JSON.stringify(v) !== JSON.stringify(lookDefaults[k])));
  const style = (boxStyle || 'position:relative;min-height:70vh;display:grid;place-items:center')
    .replace(/(^|;)\s*background[^;]*/gi, '$1').replace(/;{2,}/g, ';').replace(/^;|;\s*$/g, '').trim();
  const attrs = [
    `data-style="${f.style}"`, `data-cell="${f.cell}"`, `data-packing="${f.packing}"`, `data-bpm="${f.bpm}"`,
    `data-arms="${f.arms || 'hose'}"`, ...(f.lines ? [] : ['data-lines="false"']), ...(f.bounce ? ['data-bounce="true"'] : []),
  ].join(' ');
  return [
    `<!-- Krang Field. data-tool="on" shows the tuning controls on your page; "off" hides them. -->`,
    `<div data-krang-field data-tool="${tool ? 'on' : 'off'}"`,
    `     ${attrs}`,
    `     data-look='${attrJSON(lk)}'`,
    `     data-bg='${attrJSON({ ...DEFAULT_BG, ...bg })}'`,
    `     style="${style.replace(/"/g, "'")}">`,
    `  ${String(inner).trim()}`,
    `</div>`,
    `<script src="${ENGINE_URL}" defer><\/script>`,
  ].join('\n');
}
