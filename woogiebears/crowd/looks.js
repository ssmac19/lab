// looks.js : coats and colours for the crowd. One coat for everybody (it is one fur), seven colourings out of one family.
// along 1 = the colours run from tail to head, 0 = from root to tip. goop = what he is full of. tint = one flat colour: his head in the counter, his eyelids
export const TYPES = 7;
const tip = (root, tip, goop) => ({ along: 0, s: [[0, root], [1, tip]], goop, tint: tip }), run = (s, goop, tint) => ({ along: 1, s, goop, tint });
const bear = (a, b) => [[0, a], [.3, a], [.36, b], [.62, b], [.68, a], [1, a]];
export const PALETTES = {
  Mix: [tip('#7a4420', '#d29a5c', '#f0a010'), run(bear('#1f1613', '#d4641c'), '#ff5a14', '#d4641c'), run([[0, '#4a1f86'], [.35, '#d62f74'], [.7, '#f5883a'], [1, '#ffcf8c']], '#ff2f86', '#e8557f'), tip('#b8a47e', '#f5ead2', '#ffc21a'), tip('#6b2210', '#cf5a26', '#ee3512'), run([[0, '#0b5a5c'], [.5, '#25b8a0'], [1, '#c8f5d4']], '#12d69c', '#25b8a0'), tip('#3b2f63', '#8d78d0', '#7a4cff')],
  Woodland: [tip('#7a4420', '#d29a5c', '#f0a010'), tip('#5a2a12', '#b4632c', '#e8720c'), tip('#b08a4e', '#f2dba8', '#ffc21a'), run(bear('#2a1a12', '#c8702a'), '#ff7a14', '#c8702a'), tip('#6b2210', '#cf5a26', '#ee4a12'), run([[0, '#4a2816'], [.6, '#b87838'], [1, '#f0d09a']], '#f0a010', '#b87838'), tip('#8a5a1e', '#e0ac3e', '#ffb400')],
  Sunset: [run([[0, '#4a1f86'], [.35, '#d62f74'], [.7, '#f5883a'], [1, '#ffcf8c']], '#ff2f86', '#e8557f'), tip('#a82a1c', '#ff7a45', '#ff4a1a'), tip('#a01f58', '#f76a9a', '#ff2f86'), tip('#b8661c', '#ffc05a', '#ff9a10'), run([[0, '#8a1f4e'], [1, '#ff9a5c']], '#ff5040', '#d85a55'), tip('#5a2280', '#b860c8', '#c83cff'), tip('#c87a4a', '#ffdcae', '#ffb030')],
  Reef: [run([[0, '#0b5a5c'], [.5, '#25b8a0'], [1, '#c8f5d4']], '#12d69c', '#25b8a0'), tip('#123f86', '#4a94e6', '#1a7cff'), tip('#0c6a70', '#3cc8cc', '#10c8d8'), run([[0, '#1c2c7a'], [.5, '#2f7ad0'], [1, '#8ae4ee']], '#2090ff', '#2f7ad0'), tip('#3a8a6e', '#a8f0cc', '#28e090'), tip('#2c3c9a', '#7c8cf0', '#4a5cff'), tip('#4a9aa0', '#c4f4f0', '#20dcd0')],
  Candy: [tip('#b03a78', '#ff94c4', '#ff3c98'), tip('#7a48b0', '#c8a0f8', '#a04cff'), run([[0, '#c03c86'], [.5, '#ff8cb8'], [1, '#ffdce8']], '#ff5cae', '#ff8cb8'), tip('#a8284c', '#f8607c', '#ff2c5c'), run([[0, '#6a3cb0'], [.5, '#c46ce0'], [1, '#ffb4e0']], '#d83cff', '#c46ce0'), tip('#c87a98', '#ffd4de', '#ff70a8'), run(bear('#8a2c6c', '#ffb0d0'), '#ff3c98', '#d868a0')],
  'Woolly bear': [run(bear('#1f1613', '#d4641c'), '#ff5a14', '#d4641c'), run(bear('#1f1613', '#e89a24'), '#ffa010', '#e89a24'), run(bear('#2a1410', '#b83418'), '#f0300c', '#b83418'), run([[0, '#1f1613'], [.5, '#1f1613'], [.58, '#d4641c'], [1, '#d4641c']], '#ff5a14', '#a85020'), run(bear('#d4641c', '#1f1613'), '#ff7a14', '#8a4018'), run([[0, '#e89a24'], [.42, '#e89a24'], [.5, '#1f1613'], [1, '#1f1613']], '#ffa010', '#b87820'), run(bear('#4a1c10', '#f0c070'), '#ffb020', '#e0a860')],
  Meadow: [tip('#4a6a14', '#a8cc3c', '#98e010'), tip('#a88a14', '#f8dc4c', '#ffd400'), run([[0, '#2c5c20'], [.5, '#74b038'], [1, '#e4f080']], '#70d818', '#74b038'), tip('#2c6a34', '#7cc868', '#3cd840'), tip('#b0a050', '#fbf2b4', '#f0e020'), run(bear('#3c5418', '#f0d040'), '#d8e010', '#c8b838'), run([[0, '#6a8a1c'], [1, '#f4e868']], '#c0e810', '#b0bc48')],
};
// girth: how wide he is to his neighbours, body (.72) plus the fur that doesn't squash. thick: hair thickness when there are few of them
const short = { radius: .36, clump: 0, headFluff: 0, curl: 0, swirl: .1, loft: 0, comb: 0, stand: 1, droop: .02 };
export const FURS = {
  Fuzzy: { girth: .88, thick: 1.65, fur: { ...short, length: .25, lengthVar: .3, clumpSize: .17, taper: .85, under: .45, underLength: .6, fineClump: .18, splay: .45, frizz: .12, messy: .22, flyaway: .03, roughness: .27, shine: 1.25 } },
  Plush: { girth: .82, thick: 1.9, fur: { ...short, length: .16, lengthVar: .13, clumpSize: .17, taper: .42, under: .45, underLength: .6, fineClump: .18, splay: .16, curl: .34, curlFreq: 3.1, frizz: .29, messy: .2, flyaway: .006, roughness: .3, shine: 1.1 } },
  Velvet: { girth: .77, thick: 2, fur: { ...short, length: .09, lengthVar: .11, clumpSize: .17, taper: .5, under: .24, underLength: .6, fineClump: 0, splay: .03, comb: -.36, frizz: .025, messy: .05, flyaway: 0, roughness: .3, shine: 1.2 } },
  Shaggy: { girth: .92, thick: 1.7, fur: { length: .5, headFluff: .12, droop: .34, stand: .85, clumpSize: .17, curl: .2, frizz: .35, flyaway: .03 } },
};
