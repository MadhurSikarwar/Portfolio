# Madhur Rishi Sikarwar · Portfolio

A single-page portfolio with an old-west frontier theme inspired by Red Dead Redemption 2: aged paper,
condensed wood-type lettering, and real scenery from the game.

## Features

- **Wanted poster hero** over real RDR2 scenery, with campfire embers rising at night and dust drifting by day.
- **Day and night**: follows the visitor's clock on the first visit (day 06:00 to 17:59), then the button.
  Switching crossfades the scenery, particles, page colour and sound together.
- **Ambient sound**, off by default: crickets and a campfire at night, wind and birdsong by day. It is
  synthesised live with the Web Audio API, so there are no audio files.
- **Sections**: a journal (about), a bounty board (projects), a hand-drawn map of the territory, the Frontier
  Gazette (hackathons), a satchel inventory (skills) and a telegraph office (contact).
- **Cutscene project view**: letterbox bars slide in when a bounty or map pin is opened. Each project has
  its own shareable link (`/#wanted/resqmesh`), and the view has a "Copy link" button.
- **RDR2-style selection**: a red brush stroke marks the current section in the menu and the main buttons.
- **Telegram stamp**: sending the form stamps it "Wired", shows a mission-style banner, then opens the
  visitor's mail app with the message filled in. Visitors without a mail app can copy the address instead.
- **Lost trail page**: a themed `404.html` for broken links, which Vercel serves automatically.
- **Search and hosting**: schema.org `Person` data, a canonical URL, `robots.txt` and `sitemap.xml`;
  `vercel.json` adds security headers and longer caching for images, CSS and scripts.
- **Responsive and accessible**: phones to wide screens, keyboard support (arrow keys in the satchel),
  skip link, screen-reader announcements, and all motion and particles off for reduced-motion users.
- Plain HTML, CSS and JavaScript modules. No framework and no build step.

## Project structure

```text
index.html                 Markup only; links every stylesheet in cascade order
404.html                   "Lost trail" page for missing URLs
robots.txt, sitemap.xml    For search engines (update the domain here if the site moves)
vercel.json                Response headers: security and caching
css/
  base/                    fonts, design tokens, reset, typography
  components/              reusable pieces: paper, buttons, scenic photo bands, banner
  layout/                  header, sections, footer
  sections/                one file per page section (hero, bounties, territory, gazette, satchel, ...)
js/
  boot.js                  Tiny blocking script: sets day or night before first paint
  main.js                  Entry point; wires data and modules to the page
  config.js                Contact email and storage keys
  data/                    All page content: projects, satchel, dispatches, territory
  modules/                 one behaviour per file (particles, ambient sound, dossier, satchel, ...)
  utils/                   Small helpers: DOM building (no innerHTML) and clipboard copy
assets/
  fonts/                   Self-hosted webfont and its license
  img/                     Portrait, map, brush stroke, paper texture, divider
  img/scenery/             RDR2 screenshots (WebP + JPEG fallback, 1920 and 960 wide)
  icons/                   Favicon
```

## Editing content

Everything on the page comes from the files in `js/data/`:

| File | Controls |
| --- | --- |
| `projects.js` | Bounty posters and their detail views |
| `territory.js` | Map pins (coordinates match `assets/img/territory-map.svg`, 1000 x 625) |
| `dispatches.js` | Gazette stories. The first is the lead. Add `result` and `date` to print them |
| `satchel.js` | Skills: the mark in each slot, name, category and note |

**Your photo**: the poster shows `assets/img/portrait-ascii.svg`, a photo drawn in ASCII characters
(`. ' _ : - = + * # % @`), printed in the poster's ink. It is made by `tools/ascii_portrait.py` (needs
Pillow), which crops the photo to the frame, cuts the subject out along a silhouette you trace in crop
pixels, then picks a character per cell by brightness. Run the script with `--help` for the options. The
original photo is not in the repo. The current portrait was made from a 400 x 400 photo with:

```bash
python tools/ascii_portrait.py photo.png assets/img/portrait-ascii.svg --ramp simple --cols 52 --gamma 1.3 \
  --box 75 20 345 317 --title "ASCII-art portrait of Madhur Rishi Sikarwar" \
  --silhouette "55,60 75,40 115,33 165,37 205,55 223,85 220,115 207,150 197,175 193,210 213,217 250,250 275,280 275,315 -25,315 -25,257 25,231 75,221 79,210 73,203 70,195 65,185 60,175 57,165 53,155 57,145 60,130 53,105 51,85"
```
 A plain photo (any non-SVG file) would be printed in sepia automatically.
`assets/img/portrait.svg` is the old hat sketch, kept as a fallback.

## Scenery and credits

The background photos are official Red Dead Redemption 2 screenshots, published by Rockstar Games on the
game's Steam store page. They are © Rockstar Games. Rockstar's
[policy on copyrighted material](https://support.rockstargames.com/articles/7bNaeoMFTV0iUDGhStTXvz/policy-on-posting-copyrighted-rockstar-games-material)
allows non-commercial fan use, and says they can ask for removal at any time. The footer credits them and
states the site isn't affiliated with Rockstar.

| File | Used for |
| --- | --- |
| `camp-night-*` | Hero, night |
| `fields-day-*` | Hero, day |
| `mountain-pass.*` | Behind the bounty board (cropped to the landscape, no characters) |

To use your own Photo Mode shots instead, export them at 1920 wide, save them with the same names, and
add WebP and JPEG versions.

## Font

The whole site uses one typeface, set as `--font` in `css/base/tokens.css`.

RDR2's lettering is based on **Chinese Rocks** (Typodermic). Its free download covers desktop use only.
Putting it on a website needs a paid webfont license from MyFonts. Until then, the site uses
**Oswald**, a free condensed face with a similar shape (SIL Open Font License, `assets/fonts/OFL.txt`).
A slight SVG roughness filter gives the headings worn edges.

To switch to Chinese Rocks after buying the webfont license:

1. Save the file as `assets/fonts/chinese-rocks.woff2`.
2. Uncomment the `@font-face` block in `css/base/fonts.css`.

## Running locally

The scripts are ES modules, so browsers won't run them from a `file://` path. Serve the folder instead:

```bash
python -m http.server 8000
# or
npx serve .
```

Then open http://localhost:8000.

## Contact

- LinkedIn: [madhur-sikarwar](https://www.linkedin.com/in/madhur-sikarwar-025b87342/)
- GitHub: [@MadhurSikarwar](https://github.com/MadhurSikarwar)
- Email: madhur.sikarwar3095@gmail.com
