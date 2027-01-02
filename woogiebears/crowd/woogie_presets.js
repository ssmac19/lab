// Two coats, one fur system. Each only names what differs from DEFAULTS in woogie_fur.js.
export const PRESETS = {
  Shaggy: {
    hairs: 210000, radius: 0.36, length: 0.62, lengthVar: 0.45, thickness: 0.72, under: 0.5, underLength: 0.45, headFluff: 0.15,
    clumpSize: 0.14, clump: 0.72, fineClump: 0.6, curl: 0.25, curlFreq: 1.3, frizz: 0.45, stand: 0.75, comb: -0.35, swirl: 0.4, messy: 0.3, droop: 0.42, loft: 0.3, flyaway: 0.05,
    colorRoot: '#6e4223', colorTip: '#c08a55', colorVar: 0.45, grey: 0.006, roughness: 0.3, shine: 1.15,
  },
  Fuzzy: {
    hairs: 210000, radius: 0.40, length: 0.27, lengthVar: 0.3, thickness: 0.8, taper: 0.85, under: 0.45, underLength: 0.6,
    clumpSize: 0.11, clump: 0, fineClump: 0.18, splay: 0.45, curl: 0, frizz: 0.12, stand: 1, comb: 0, swirl: 0.1, messy: 0.22, droop: 0.02, loft: 0, flyaway: 0.03,
    segments: 12, segmentDepth: 0.3,
    colorRoot: '#7a2c0e', colorTip: '#c25f22', colorBand: '#1a1412', band: 1, bandStart: 0.3, bandEnd: 0.7, bandSoft: 0.025, colorVar: 0.4, grey: 0.0008, roughness: 0.27, shine: 1.25,
  },
};
// stand-in poses until the rig drives the joints
export const POSES = {
  Stand: [[-.15,.38,0],[-.32,.85,.02],[-.34,1.35,.02],[-.12,1.82,.0],[.3,2.12,0],[.75,2.1,.06],[1.02,1.82,.12]],
  Crawl: [[-1.6,.42,-.15],[-1.05,.44,.1],[-.5,.62,.16],[0,.86,.05],[.5,.66,-.06],[1.0,.46,0],[1.5,.62,.2]],
};
