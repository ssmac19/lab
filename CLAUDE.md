# lab: the web experiments gallery

This folder **is** the live site. It's served at **webexperiments.smacadams.com** and **lab.smacadams.com**. Git repo `ssmac19/lab` → Cloudflare Pages (`lab-619.pages.dev`), **no build step**. A push to `main` is live about 20 s later.

For anything beyond this folder, such as experiment sources, R2/busket, Cloudflare or the new smacadams.com, read `C:\Users\steve\.claude\notes\INDEX.md` and then `web.md`.

## What controls the navigation
| File | Controls | Edit it when |
|---|---|---|
| `experiments.js` | the grid of experiments: which ones, titles, thumbs, `#id` links, NEW tags | adding, renaming, re-thumbing or removing an experiment |
| `index.html` | the whole shell (redesigned 2026-12-21): no `#` = the gallery from `gallery/` (since 2026-12-31: three tiers, info panels, Filter); `#about-id` = a tool's info panel; `#id` = the experiment full size under a slim white bar: `All` (back to grid), title, ‹ › prev/next, ⛶ full screen, Hide, smacadams.com (shows as `S` on phones). Browser Back works. | only to redesign the navigation itself |
| `index.html` also has (2026-12-17) | **Hide** (white "web experiments ▾" tab at top-centre, remembered in localStorage `wx.navHidden`), **⛶ Full screen** of the experiment with a hold-to-exit button (falls back to hiding the bar if refused), and pen-safe CSS/events injected into same-site experiment pages on load | changing those |
| `gallery/gallery.js`, `.css` | shared by every tool: the version beside the panel title (from `experiments.js`) and full screen for the play box and for `#id` (`Full` in `gallery.js`; where the browser has none, the box fills the window) | changing those for the whole gallery |
| `gallery/gallery-data.js` | the words, pictures, tier and order in the gallery (2026-12-31). One line per tool: `tier` 1 = Ready, 2 = In progress, 3 = Earlier attempts; the order of the lines is the order on the page; pictures are in `gallery/media/`. A tool without a line still shows, with its thumb from `experiments.js` and "No description yet." Edit it here; don't run `make.py` in the mockup folder for it any more | adding a tool, changing its words, tier or thumb |
| `projects/index.html` | the page for projects being worked on (`#colon`, `#tod`) | changing those |
| `_headers` | keeps `experiments.js` fresh after each push | rarely |

## Rules
- **Never change an `id`** once posted. `site/#id` is the public link, and people have bookmarked it.
- **`url` must match the folder name exactly**, e.g. `mcrib/` for `lab/mcrib/`. A wrong path makes Pages serve this shell inside its own iframe: you get a second "web experiments" logo over a black page.
- Add new experiments as one line at the **bottom** of `experiments.js`. Then add its line in `gallery/gallery-data.js` (Steve decides the tier). No numbers on cards since 2026-12-24 (Steve); the `version` field shows on the card and in the bar.
- Thumbs: about 256×232, under ~100 KB (grid cards are 11:10, crop to fill, keep the subject centred). `.mp4` loops automatically.
- Experiment pages must be self-contained; there is no bundler.
- Leave `.wrangler/` alone and never commit it.
- **Touch counts as much as mouse.** Tablets often get the desktop layout, so don't detect touch by width or user agent (use Pointer Events / `pointerType`). Every hotkey and modifier key (Shift, Alt, Ctrl+Z, H, T…) needs an on-screen button or toggle near the canvas.
- **Drawing canvases must be kid-proof:** `touch-action:none`, `overscroll-behavior:none`, no text selection or long-press menu, and a full screen mode with an obvious exit. Details: `C:\Users\steve\.claude\notes\web.md`.

## Publishing a new version ("publish")
**After copying any tool page here, run `node check-way-back.js fix`.** Each tool page starts with one line that loads `way-back.js`: opened by its own address, the tool moves into the gallery's bar (All, landing page, and "← Werk" or "← Sketchbook" if they came from there). Source files don't have that line. Steve, 2027-01-02: everything gets back to where it came from, or to the landing page.

Versions live in each experiment's **source folder** as numbered files. Only the newest gets copied here, and the URL never changes.

| Gallery id | lab folder | Source (copy the newest over `index.html`) |
|---|---|---|
| fractal | `fractal/` | `E:\webExperiments\fractalmakerthingfromhoudinitest\index_vNN.html` |
| (fractal archive) | `fractal/archive/` | No card of its own: the Archive button on Fractals (`archive` in `gallery-data.js`). Source `E:\webExperiments\fractalmakerthingfromhoudinitest\gallery_v02.html` + kit + list, copied by `tools/publish_archive.py` there |
| (fractal-solo) | `fractal-solo/` | No card since 2027-01-01: part of Fractal Sheet v12. The folder only forwards old links to `fractal/?one`; `#fractal-solo` is in `moved` in `index.html`. Keep both, Werk links to them |
| (dobbleploppings) | `dobbleploppings/` | No card of its own: the "Gallery of machines" button on DobblePlopper (`archive` + `archiveName` in `gallery-data.js`). Source `E:\webExperiments\dobbleploppings`, copied by `node tools/publish.mjs <this folder>` there. Never add Body relay |
| tear-wall | `tear-wall/` | `E:\webExperiments\mutantball\tear-wall_vNN_*.html` |
| tear-wall-screen | `tear-wall-screen/` | `E:\webExperiments\mutantball\tear-wall-screen_vNN.html` |
| mcrib | `mcrib/` | `E:\webExperiments\mutantball\goo-hobby_vNN.html` (up to v19.1: `mcrib_vNN.html`) |
| htop2d | `htop2d/` | `E:\webExperiments\htop2d\htop2d_vNN.html` |
| makerlines | `makerlines/` | `E:\webExperiments\makerlines\makerlines_vNN.html` |
| gearguys | `gearguys/` | `E:\webExperiments\gearguys web\gearguys_vNN.html` (Houdini side: `E:\Houdini_labs\gearguys`, read HANDOFF.md) |
| super-cape | `super-cape/` | `E:\webExperiments\super cape\super-cape_vNN.html`, plus `flykit.js` beside it **Locked: only `node "E:/webExperiments/super cape/lock/build.mjs"` writes here, never copy the plain page in.** |
| studio | `studio/` | `E:\webExperiments\studio\studio_demo.html` → `index.html`, plus `studio.js`, `studio-tex.js` (never `studio-razum.js`: licence not checked) |
| dohpaq | `dohpaq/` | `E:\webExperiments\doughpack\dohpaq-studio\dohpaq_studio_vNN.html` → `index.html`, plus `studio.js`, `studio-tex.js` (never `studio-razum.js`) |
| panoforms | `panoforms/` | `E:\webExperiments\panoforms\panoforms_vNN.html` → `index.html`, **plus** `machine-handoff/machine.html` copied to the same path (the Panobot machine in About, built in `E:\dobbleplopper`) (WIP, unreviewed; idea from `E:\Houdini_labs\gearguys\HANDOFF.md` §4) |
| junction | `junction/` | `E:\dobbleplopper\DobblePlopper_vNN.html` → `index.html`, **plus** `Motion Studio.html` copied as-is (built by `Studio/build.py`). Never publish a version with the "06 - Body relay" example (v13, v14): traced from someone else's book. Gallery title: DobblePlopper |
| tilt | `tilt/` | `E:\webExperiments\tiltMechSimulator\publish\tiltMechSim\` (icon paths made relative) |
| krang | `krang/` | `E:\webExperiments\wbxp_krang_interactive_arms\publish\standalone\` |
| krang-drag | `krang-drag/` | `E:\webExperiments\krang_draggable\publish\krang_draggable\` plus `krang-field.js` from `wbxp_krang_interactive_arms\publish\`; its loader points at the file beside it |
| gearvalentine | `gearvalentine/` | `E:\webExperiments\gearguys web\gearvalentine\gearvalentine_vNN.html` |
| gearguys-swap | `gearguys-swap/` | `E:\webExperiments\gearguys web\gearguys_swap_vNN.html` → `index.html`, plus `studio.js`, `studio-tex.js` from the same folder |
| blumqin | `blumqin/` | `E:\webExperiments\doughpack\blumqin\blumqin_vNN.html` |
| pr0ggiz | `pr0ggiz/` | `E:/webExperiments/pr0ggi3z splash gen/splash_vNN.html` |
| bevelhell | `bevelhell/` | `E:\webExperiments\pr0ggi3z splash gen\bevelhell_vNN.html` → `index.html`, plus `bevelhell-engine.js`, `bevelhell-packs.js`, `bevelhell-ui.js` (Claude's; Astra's is `pr0ggiz`) |
| ripfoam | `ripfoam/` | `E:\webExperiments\ripfoam\ripfoam_vNN.html` |
| renderlab | `renderlab/` | `E:\webExperiments\renderlab\renderlab_vNN.html`, plus `assets/totem375dev_web.glb` and an `assets/assets.json` listing only Totem (never the teeth: origin not confirmed) |
| woogiebears | `woogiebears/` | `E:\webExperiments\woogiebears`: `woogie_vNN.html` → `index.html`, `woogie_*.js`, `look/variations.js`, `env/`, `vendor/`; card words and media in its `card/`. `woogiebears/crowd/` = its `crowd/` (no test files) with own copies of `woogie_fur.js`, `woogie_eyes.js`, `woogie_presets.js` (`../woogie_` becomes `./woogie_`) |
| copyhop | `copyhop/` | `C:\tools\drop\frog\playground_vNN.html` → `index.html`, plus `thumb.png` (the frog motion builder only; never `..\page.html`, the private app) |
| froggy | `froggy/` | `C:\tools\drop\frog\froggy_vNN.html` → `index.html`, plus `froggy-thumb.png` → `thumb.png` and `icon.png` (built by `build_toy.py` there) |
| paint | `paint/` | One tile, six pieces listed in `paint/set.js`. Copies made by `E:\webExperiments\claude_mockupdatagallery\paint-set\build.py` from `E:\webExperiments\material sim loop station`. Werk smears is a clip only, never launchable (Steve) |
| tooth-booth | `tooth-booth/` | `E:/Houdini_labs/teeth_labs/tooth-booth/tooth-booth_vNN.html` (v04 cel shading, built by cel.cjs from v03 and cel.txt) |

Since 2026-12-24 the gallery uses nothing from busket except the favicon and og image. The old `webExpergies/` files stay there for old links and embeds.

Steps:
0. `git pull`, check `git log -3`, and look for a newer `_vNN` in the source folder first: Astra (Codex) and Claude both publish here. (2026-12-16: a v04 publish overwrote Astra's v05; restored in 3fb27f0.)
1. Copy the newest version over `lab/<folder>/index.html`.
   Each experiment should show its version on the page (makerlines: "v06" label bottom-left of the tool rail). Bump the label in every new `_vNN`.
2. Commit with a summary like `McRib v19: slower heal`.
3. Push: Steve uses GitHub Desktop, or `git push` works too.

**Bump `version` in `experiments.js` with every publish.** Gear Guys v07+ also needs its `studio.js` and `studio-tex.js` beside it, and v09+ its `facekit_vNN.js`.

## Offline copy
`/offline.html` saves the whole gallery on a phone or tablet (service worker `sw.js`, used only by devices that pressed Save; online they still get the newest files). **After adding or updating an experiment run `python tools/make_offline_list.py`**, which rebuilds `offline-list.js`. Test it with the server really stopped: Chrome's offline switch doesn't reach the worker.

## Keep notes current
After publishing or changing the navigation, add one line to `C:\Users\steve\.claude\notes\web.md` saying what changed and which commit. When you add an experiment, also add a row to the table above.
