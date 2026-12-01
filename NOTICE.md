# Third-party notices

kev.dev itself is "All rights reserved" (see `LICENSE`). The parts below are
**not mine**. Each one stays under its own license.

## Libraries (npm, bundled into the site)

| Package | License |
|---|---|
| `@mediapipe/tasks-vision` (incl. the wasm files it ships) | Apache-2.0, © Google LLC |
| `gsap` | GSAP Standard "No Charge" License, © GreenSock / Webflow |
| `lenis` | MIT |
| `@fontsource-variable/jetbrains-mono` | OFL-1.1 (font) / MIT (package) |

Full license texts ship with each package in `node_modules/<package>/`.

## Models

- MediaPipe Selfie Multiclass segmentation model
  (`selfie_multiclass_256x256.tflite`), © Google LLC, Apache License 2.0
  (https://www.apache.org/licenses/LICENSE-2.0). Not stored here: the
  FaceDots tool loads it unmodified from Google's model storage, only
  after the visitor consents.
- `src/projects/widgets/renderer-models/` (ducky, car, pochita30) and
  `public/models/craniumCut01.gzbin`: 3D models converted for the renderer widget. All of them
  are CC0 / public domain models from their respective authors.
  Pochita is a fan model of a character from *Chainsaw Man*
  (© Tatsuki Fujimoto / Shueisha); the character itself belongs to its
  rights holders.

## Fonts

| File | Font | License |
|---|---|---|
| `public/fonts/urban-sign.woff2` | Urban Sign (Anggi Hermawan / Forberas Type Foundry), converted from OTF to WOFF2 | Free for personal use (commercial license at creativemarket.com/forberas); used non-commercially on this personal portfolio, not redistributed for other use |
| `public/models/*.bin` (cat, phone, hammer, keyboard, duck, gnome, boombox, gamepad, clock, baseball, bulb, camera2, yourbrand, tschobbo, kevdev, aniscript, releasewatcher, loadtest, shop, renderer, grundlagen, facedots) | Poly Haven (polyhaven.com): concrete_cat_statue, korean_public_payphone_01, cross_pein_hammer, circuit_board, clipboard, classic_laptop, filmstrip_projector_8mm, television_02, retro_multimeter, CashRegister_01, Camera_01, gaming_console, marble_bust_01; `keyboard` is classic_laptop without its lid; geometry only | CC0 |
| `public/models/mailbox.bin` | "Mail Box - on a metal post" by Klas Karlsson, [QGIS Hub](https://hub.qgis.org/wavefronts/14/); geometry only | CC0 |
| `public/models/llama.bin` | Llama, Farm Animals Pack by Quaternius; subdivided, geometry only | CC0 |
| `public/favicon.svg`, `public/apple-touch-icon.png` | "kev" glyph outlines from Don Graffiti (Juan Miguel Castillo / Don Marciano), converted to SVG paths | Freeware — designer: "If the License is 'Free' do what ever you want with it, even for commercial use" (fontspace.com/don-graffiti-font-f31465) |

## Images and sounds

| File | License |
|---|---|
| `public/images/raygun.png` | CC0 |
| `public/sounds/railgun.mp3` | CC0 |

## Services

- **CheerpJ** (Java in the browser, `grundlagen` widget): loaded from the
  official Leaning Technologies CDN under the CheerpJ Community License
  (free for personal projects, with credit). Credit: CheerpJ by Leaning
  Technologies, https://cheerpj.com.
