# Mr. Jay's Library: a 3D reading room

A warm, wood-and-gold 3D library that a child can walk around in freely. Every reading level has its own bookcase bay, and clicking a bay opens that level. It is one static site: `index.html` plus `assets/`. There is no build step, no npm, no server and no CDN. It runs from a folder, a downloaded Google Drive copy, or GitHub Pages exactly as it is.

## What a child sees
1. **The entrance.** The room is behind a Continue card titled *Mr. Jay's Library*. Signed out, the card says *Choose a shelf to start* and *Your place is kept when you sign in.* Under it is *Pick a level, or ask your teacher which shelf is yours.* Pressing **Enter the library** (or clicking the room) tucks the card away. **Home** brings it back.
2. **The hall.** A coffered walnut ceiling, green patterned walls and walnut wainscot. Three arched windows open onto a sunset, with curtains and warm sunbeams. A Persian rug, two tufted leather wingback chairs, a reading table, floor lamps, sconces and plants fill the room. Gilt-framed pictures (a sunset lake and an autumn valley) hang by the fireplace.
3. **The bookcases.** Each of the 28 levels (Starter, A–Z, Advanced) sits in its own bay, separated by dividers. Each bay has a carved plaque showing the level name, its stage, its book count and a color ribbon. The bays hold rows of 3D books, plus 4–6 real covers shown face-out on the middle shelf. Pointing at a bay (or focusing it with the keyboard) lights it up and shows a tooltip. A click opens that level. On a touch screen, the first tap shows "Tap again to open" and the second tap opens it.
4. **The fireplace.** It sits on its own recessed stone hearth on the right wall and always burns. Clicking it makes it flare up for a moment.
5. **Zoey**, Mr. Jay's soft-coated wheaten terrier, sleeps on her own braided rug and bed in the front-right corner. She is about 4.4 m from the fire and never in front of it. Her brass **Zoey** name sign stands beside her. While she sleeps she breathes. Click her and she lifts her head toward you, blinks, perks her ears, thumps her tail twice, looks at you for about 2 seconds, sighs and goes back to sleep. This happens once per click and never loops. If sound is on she gives one woof.
6. **The Phonics nook.** An arched alcove on the left wall holds five letter-block spines (a, e, i, o, u) for decodable books 1–20, 21–40, 41–60, 61–80 and 81–100. On the bench below are three piped cushions and a small stack of readers.

## Controls
- **Walk:** W A S D or the arrow keys. **Look:** drag with the mouse or a finger. **Walk to a spot:** click or tap the floor.
- **Phones and tablets:** a round move pad in the bottom-left corner, tap-to-walk, and the quick-jump bar (S–A, B–D, E–H, I–N, O–T, U–Adv, 🔥 for the fireplace).
- **Buttons:** **Home** returns to the entrance. **Surprise me** glides to a random level, spotlights it, then opens it. **Phonics** glides to the nook. **Sound** is off by default, and the choice is remembered in localStorage.
- **Keyboard:** Tab goes through Home, Surprise me, Phonics, Sound, Continue, Enter, then every level, every phonics band, *Pet Zoey* and *Make the fire flare*. The camera glides to whatever has focus. Enter opens it.
- Walls and furniture keep the visitor inside the room, and you cannot walk through Zoey or the hearth.

## Sound
Sound is off by default. When it is on, the library plays gentle background music in the style of Satie and Bach (a slow waltz on soft piano with a warm pad), synthesized live with the Web Audio API. The music plays at about 0.14 volume. Near the fireplace you also hear a quiet crackle, and Zoey's single woof plays when you pet her. There are no audio files.

## Publish on GitHub Pages
1. On GitHub, create a new repository, for example `mrj-library` under the `mrjkorea` account.
2. Upload the *contents* of this folder (`index.html`, `README.md`, `assets/`) to the root of the repository. You can drag and drop them in **Add file → Upload files** and then commit.
3. Go to **Settings → Pages**. Set *Source* to **Deploy from a branch**, the branch to **main**, and the folder to **/ (root)**, then save.
4. After about a minute the site is live at `https://mrjkorea.github.io/mrj-library/`.
5. **Recommended:** host it on `mrjkorea.github.io` (same origin as the readers). That lets the Continue card read the child's saved place. From a different domain, Google Drive or a local folder, the page works fully, but the card always shows *Choose a shelf to start*, because the sign-in record lives in the readers' browser storage.

To test locally, double-click `index.html`. Google Drive's web preview does not run HTML sites, so download the folder (or the zip) first.


## Folder tree
```
virtual-library/
├── index.html            3D room UI, the 2D fallback (in a <template>), <noscript> links, boot script
├── README.md
└── assets/
    ├── three.min.js       Three.js r147, vendored (MIT license, © three.js authors), no CDN
    ├── library3d.js       the 3D library: room, bookcases, fire, Zoey, phonics nook, controls, music, Continue card
    ├── library3d.css      HUD, entry card, tooltip, move pad, quick-jump bar
    ├── library-2d.js      2D "still" version (used when WebGL is off or reduced motion is set)
    ├── library-2d.css     2D styles
    ├── books-data.js      1,185 books from books-frozen-2026-12-12.csv (for the Continue card)
    ├── room-*.webp        paintings used by the 2D version
    ├── zoey-*.webp        Zoey cut-outs used by the 2D version
    ├── vendor/            three.js r147 post-processing, classic scripts, no CDN
    │   ├── postprocessing/   EffectComposer, RenderPass, UnrealBloomPass, ShaderPass, MaskPass, Pass
    │   └── shaders/          CopyShader, LuminosityHighPassShader
    └── covers/
        ├── wall-1.webp … wall-6.webp   real cover sheets (face-out covers in 3D, wall covers in 2D)
        └── local-sheets.js            the same sheets as a classic script, for file://
```
Add `?mode=2d` to the address to see the 2D version on purpose. Add `?lite=1` to force the lighter 3D picture (no bloom, no shadows).

## Picture quality
The 3D room picks a quality on its own.

- **High** is the desktop path (WebGL2, a screen that is not small or coarse). It draws the room into a float buffer, then a soft bloom and a warm grade. The passes are the vendored three.js r147 scripts in `assets/vendor/` (EffectComposer, RenderPass, UnrealBloomPass, and the shader passes they need). Shadows are a single modest map. Nothing is loaded from a CDN.
- **Light** is used on a phone, on a short screen, on a coarse pointer, and whenever the address has `?lite=1`. It is the same room without bloom or shadows.
- **`?mode=2d`** takes the 3D room away and shows the painted fallback instead.
- **`file://`** still works. Double-click `index.html`. The page uses classic scripts only (no modules, no build). Face-out covers on that path come from `assets/covers/local-sheets.js`, so the browser does not block them.

## The 16 links (all open in the same tab)
Level sites (a plaque links to `<site>#lv-<code>`):

| Site | Levels | Link |
|---|---|---|
| 1 | Starter (aa), A, B | https://mrjkorea.github.io/mrj-readers-1/ |
| 2 | C, D, E | https://mrjkorea.github.io/mrj-readers-2/ |
| 3 | F, G, H | https://mrjkorea.github.io/mrj-readers-3/ |
| 4 | I, J, K | https://mrjkorea.github.io/mrj-readers-4/ |
| 5 | L, M, N | https://mrjkorea.github.io/mrj-readers-5/ |
| 6 | O, P, Q | https://mrjkorea.github.io/mrj-readers-6/ |
| 7 | R, S, T | https://mrjkorea.github.io/mrj-readers-7/ |
| 8 | U, V | https://mrjkorea.github.io/mrj-readers-8/ |
| 9 | W, X | https://mrjkorea.github.io/mrj-readers-9/ |
| 10 | Advanced (Z1 + Z2) | https://mrjkorea.github.io/mrj-readers-10/ (top, no anchor) |
| 11 | Y, Z | https://mrjkorea.github.io/mrj-readers-11/ |

Decodable bands (Phonics nook):
- https://mrjkorea.github.io/mrj-decodable-try/ (books 1–20)
- https://mrjkorea.github.io/mrj-decodable-try-21/ (books 21–40)
- https://mrjkorea.github.io/mrj-decodable-try-41/ (books 41–60)
- https://mrjkorea.github.io/mrj-decodable-try-61/ (books 61–80)
- https://mrjkorea.github.io/mrj-decodable-try-81/ (books 81–100)

Other absolute addresses:
- The footer link *All levels* goes to the top level list: https://mrjkorea.github.io/mrj-readers/
- The Continue card shows a cover from `https://mrjkorea.github.io/mrj-readers-N/b/<key>/assets/cover.jpg`.
- When it can match the book exactly by its key, the Continue card opens that book's page (`…/b/<key>/index.html`). Otherwise it opens the level shelf.
- When a sign-in session is present, the page loads `https://mrjkorea.github.io/mrj-signin/mrj-auth.js` and calls `MRJ_AUTH.loadPack('readers')`. It never shows a sign-in, and it hides any chrome that script adds.

**Note on shelf anchors (checked 2026-12-12):** only readers-1 and readers-2 have `id="lv-…"` shelf anchors right now. On sites 3–9 and 11, `#lv-G` and similar links open the right site but stay at the top of the page. They will jump straight to the shelf once those sites add the same `id="lv-<code>"` anchors. This library is already linking to them.

## Levels, stages and colors
- Stages: Starter = aa · Beginner = A–D · Growing = E–N · Fluent = O–Z · Advanced = Z1 + Z2.
- The color runs soft green (Starter) → yellow → orange → coral → teal → indigo → deep blue (Advanced). It appears on the plaque edge, the ribbon and the thin shelf line.

## Asset sources
| Asset | Source |
|---|---|
| three.min.js | Three.js r147 from the official npm package (MIT) |
| assets/vendor/ | three.js r147 post-processing examples (EffectComposer, RenderPass, UnrealBloomPass and their passes), MIT, vendored as classic scripts |
| 3D room, bookcases, books, fire, Zoey, furniture, framed pictures | Built in code in library3d.js (procedural canvas textures for wood, plaster, stone, rugs, fur and the gilt pictures; shader flames; instanced books) |
| covers/wall-1…6.webp | Real book covers from the reader sites, shrunk and packed into one sheet per wall with Pillow |
| room-*.webp, zoey-*.webp (2D version) | Generated with Grok Bot image generation, compressed to WebP with Pillow |
| books-data.js | Generated from `My Drive/Leveled Readers/books-frozen-2026-12-12.csv` |
| Music and sounds | Synthesized live with the Web Audio API. No audio files |

## Performance and accessibility
- First screen: about 0.85 MB in total (three.min.js is 0.61 MB raw and about 150 KB gzipped on GitHub Pages). The covers load after the first frame. The scene draws in about 136 calls and about 48,000 triangles.
- **Still mode:** if WebGL is missing or the device asks for reduced motion, the page shows the 2D library instead (all links work, no black screen). If JavaScript is off, a plain list of links is shown.
- Touch targets are at least 44 px and text is at least 16 px. Tested at a 390×844 phone size, a 768×1024 iPad size and 200% zoom.
- No cookies, trackers, analytics or third-party fonts. It never asks a child to sign in.
- Over http(s) the face-out covers load from `assets/covers/wall-1.webp` … `wall-6.webp` after the first frame. Opened as `file://`, the same sheets load from `assets/covers/local-sheets.js` instead, so WebGL is not blocked. Both paths show the covers.
