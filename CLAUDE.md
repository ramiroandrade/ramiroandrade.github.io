# CLAUDE.md

Personal portfolio of Ramiro Andrade (product designer), served by GitHub Pages at **ramiroandrade.com** (see `CNAME`).

## Stack

- Static site built with **Jekyll**, which GitHub Pages runs on every push to `master`. No other build step or JS framework.
- jQuery, AOS (scroll animations) and Owl Carousel come from CDNs; `tilt.js` and `glide.js` are vendored in `assets/js/`.
- Fonts: Satoshi for titles and menus (Fontshare, `--font`) and Figtree for text (Google Fonts, `--text-font`), both set at the top of `styles.css` and loaded in `_includes/head.html`. `blog/`, `work/dni/` and `work/siicex/` load Open Sans themselves and keep it.
- Google Analytics (`UA-47955547-1`) is loaded from `_includes/scripts.html`.

## Layout

```
_config.yml           Jekyll config (defaults, excluded files)
_layouts/default.html Page shell: <head>, body, footer, menu, scripts
_plugins/             Edit mode for the local preview (see Local preview)
_includes/            head.html, menu.html, footer.html, scripts.html
_includes/scripts/    Optional per-page script bundles (case-study, owl-carousel)
index.html            Home: hero, UI Shots grid, featured projects
about/                About page
work/                 Project index + one folder per case study (work/<project>/index.html)
playground/           Side projects, one folder each: emochi, banking, restaurant-booking, board, art-crush
                      (playground/art-crush/ shows the game from /art-crush/ in a phone frame)
redirects/            Old URLs (/uishots/..., /work/emochi/) that forward to their new address
404.html              Page not found: the seatback with a flight map (see Conventions)
blog/                 Blog (old design, not on the layout; link commented out in the menu)
art-crush/            Compiled Vite/React game Art Crush — DO NOT EDIT BY HAND (see below)
art-crush-museum/     Static play-test museum for Art Crush (kept out of search)
assets/css/styles.css The single main stylesheet (styles-min.css is empty/unused)
assets/js/scripts.js  Menu toggle, dark-mode toggle, smooth scroll, tilt plugin
assets/img/<project>/ Images and .mov videos per project
```

## Shared layout

- **The head, menu, footer and common scripts live only in `_includes/`.** Edit them there once; never paste them back into pages.
- Pages contain front matter plus their own content (usually starting at `<main>`), nothing else:

  ```yaml
  ---
  layout: default
  title: "Emochi"            # becomes "Emochi | Ramiro Andrade · Senior Product Designer"; omit for the home title
  description: "..."         # meta + link-preview description; defaults to the standard bio line
  image: /assets/img/emochi/img-emochi.png   # link-preview image; defaults to /assets/img/og-image.png
  case_study: true           # adds the hero fade + reading progress bar scripts and the case-study menu style
  body_id: home              # optional <body id>
  dark_mode: false           # optional, dark mode is on by default
  noindex: true              # optional, tells search engines not to index the page (drafts)
  extra_css: [/assets/css/carousel.css]
  extra_js: [/assets/js/tilt.js]
  wait_for: ac-phone         # optional: id the page waits for before showing, so a page transition can morph into it
  scripts: [owl-carousel]    # includes _includes/scripts/<name>.html after jQuery
  ---
  ```

- Paths in the includes are root-absolute (`/assets/...`, `/about/`). Paths inside page content are still relative to the page's folder.
- Home hero "Currently working on..." line (`_includes/now.html`): one sentence, no box; the rest of its text, company and link are the `now` keys in `_config.yml`. Restart `jekyll serve` after editing `_config.yml`; it isn't reloaded live.
- Home hero moving light: WebGL on the `.hero-light` canvas, script in `_includes/scripts/home-hero.html` (`SPEED` and `LIGHT` at the top; the brightness limit in the shader keeps white text readable, don't remove it). Drawn at half size, 30 times a second, paused off screen. `--hero-bg` in `refresh.css` is the still version for reduced motion or no WebGL.
- Analytics: set `ga4_id` in `_config.yml` (GA4 measurement ID, `G-...`). Empty = no analytics tag.
- Pages still on the old self-contained design (no front matter): `work/dni/`, `work/siicex/`, `blog/`. They keep their own copies of head/menu/footer.
- Don't write `{{` or `{%` in page content: Jekyll treats it as Liquid. Wrap it in `{% raw %}...{% endraw %}` if it's ever needed.

## Conventions

- New case study: copy an existing `work/<project>/index.html` (keep its front matter; change `title`, `description` and `image`), put media in `assets/img/<project>/`, and add a card to `work/index.html` (and to the home page if featured). Every case card gets a card-to-hero page transition: add a line with a unique `view-transition-name` for `.card.<project> .project__img` and `.shot__cover.vt-<project>` to the "Project card image <-> case-study cover" block in `assets/css/refresh.css`, and keep the card and cover images alike so the morph looks smooth (Onboard, Ground, gub.uy and Seatback have their screens mocked in a photo as the cover, so there the image fades as it grows; mock-ups are kept in `_ideas/cover-mocks/`). It only runs from a list into the project: going back to Home, Work or Playground nothing morphs (`vt-no-morph`, set in `_includes/head.html`).
- Hero, the same on every Work case and Playground page (`.case-hero` in `assets/css/refresh.css`): `section.case-hero > .wrapper` with `span.client` (client, or the project name in Playground), `h1` (light, 3.5rem; no `<br>` or `text-wrap: balance`, lines wrap naturally inside the text column) and one `p`, then `<picture><img class="shot__cover ..."></picture>` right after the section. Playground is grey; Work cases add `case-hero--work <project>` for the gradient, darkened by one shared layer (`--dim` in `refresh.css`, adjustable per case). A full-bleed cover is 2120px wide; a transparent cut-out adds `shot__cover--art <project>` (neutral box that follows the theme; bleeding side in `--focus`). Work cases have a `dl.facts` strip under the `p` (Role, Tasks, Duration, Key figure); a value still missing is `<dd class="todo">` (dashed orange), to be filled in before publishing. `#hero-case-study` is the old hero, kept for `work/dni/`, `work/siicex/` and hidden pages.
- Case-study components (styles in `assets/css/refresh.css`): results grid `div.stats`, 2×2 cards of equal height; with an odd number, the last one fills the row, centred (each item `<div><strong>+25%</strong><span>label</span></div>`, followed by a `.caption` with the source); before/after `figure.compare[data-compare]` (a `.compare__box.img-wrapper__no-padding` holding a `.compare__bar` with two `.compare__btn` buttons, then a `.compare__frame` with two same-size images; copy it from `work/nextbus/`, script in `_includes/scripts/compare.html`, on other pages load it with `scripts: [compare]`; for screens inside the phone, put the `.compare__frame` in `div.compare__device > div.phone`, as in `playground/banking/`; each `.compare__btn` wraps its label in `<span data-label="Before">Before</span>` so the bold selected label doesn't shift); phone screens side by side `div.img-wrapper.screens` holding one or more `<picture>`s. A desktop screenshot uses the same box with `.screens--desktop` (one per box, filling it inside its padding); a single interface component uses `.screens--component` (small, centred). A component with its own background goes straight on the page, in `div.component-shot`. Several interface cards together go in `div.img-wrapper.card-wall` (one `div` per column; `card-wall--pair` for two side by side, see `work/immfly-onboard/`). Old and new colors go in `figure.palettes` (one `.palettes__set` per palette, each `li` with its `--color`, name, hex and contrast with white). A website screenshot goes in a browser window: `div.browser` with `{% include browser-bar.html url="" %}` and then the image; several of them in a switch are a `figure.compare.compare--bare` with the `.compare__frame` inside the `.browser` and the `.compare__bar` after it, next to the caption (no grey box, see `work/gubuy/`), where an image's `data-url` changes the address. Templates and prototypes get a made-up address, never a real one. Images inside a case are never wider than 780px (only the cover is): stack them instead. `component-shot--full` is 780px, for groups of components on a transparent background; `picture.text-width` keeps an image as wide as the text (650px). A design system's palette adds `palettes--grid` to `figure.palettes`, with `is-light` on the colors that need dark text. A long, thin crop such as a header goes in `div.thin-strip` (swiped sideways on mobile); a flow diagram is an `a.thin-strip.thin-strip--flow` linking to the same image, so it opens full size (see `work/immfly-ground/`). Add `data-play` to a `<video controls poster>` to show a play button over it until it is played (every case video has it; outside `case_study` pages also load `scripts: [video-play]`). Emochi's screens sit in the phone of its cover, seen from the front: `div.phone.phone--pixel > div > img|video` (360×640 screens; the frame is a 3D render, with no status bar or navigation buttons), in a grey `div.phone-box`, which can take the place of `.browser` in a `compare--bare` switch (see `playground/emochi/`); one phone per box. The PayMe phone (`div.phone` without a modifier) works the same way in a `div.phone-box`, with 375×832 screens exported at 2x (see Iberia in `work/immfly-ground/`). A longer page scrolls inside that phone: wrap each image in `div.phone__page[tabindex="0"]` with `--bar` set to the header's colour and `--end` to the colour at the bottom of the page (they show when the scroll bounces); the image is 750px wide with 60px of that colour added on top for the notch (see `work/immfly-onboard/`). A phone outside a switch, such as a video, has no box: add `phone-box--bare`. Videos of the seatback platform can go inside a rendered device: `div.seatback-frame > video` (16:9). A `.compare` can hold more than two options, for the steps of a flow: add `compare__toggle--many` to its toggle. Playground flows (`playground/banking/`): a playable flow `div.proto[data-proto]` (stacked `.proto__screen.screen` images with `button.proto__hot[data-go]` hotspots placed with `--x/--y/--w/--h` percentages) and a scroll-driven story `div.scrolly[data-scrolly]` (sticky screen on desktop, a row of cards you swipe sideways on mobile); script in `_includes/scripts/banking-proto.html`, loaded with `scripts: [banking-proto]`. Both sit straight on the page, without a grey box (only switches have one), in a rendered phone, `div.phone` around the `.screen` or `.proto__stage` (frame `banking/phone-frame.webp`, the same phone as the PayMe card and cover). A screen can carry animated layers over its image (`.screen__sheet` + `.screen__scrim` for a bottom sheet, or a positioned `img.screen__layer`, placed in % of the 360×800 Figma frame); they play when a parent gets `.is-active`. Layers come from the Portfolio 2.0 Figma file, Shots page.
- Shapes: fully round (`999px`) is only for controls you can press (buttons, menu, switches). Labels, like the category on the project cards (`.project__role span`), are plain small caps text in the `.label-caps` style, never pills.
- Dark theme fill: cards, image boxes, phone boxes and both game stages share `var(--card-dark)` (#181818, top of `styles.css`), flat, no gradients. In the light theme image boxes are #F0F2F5.
- Card corners: large cards and cards that open a page (project and Playground cards, Next project, the resume card, the home photo) use `var(--card-radius)` (16px, top of `styles.css`); everything inside a page is 8px.
- Image corners: every cover, image, video, image box and special component (compare, proto, scrolly, game stage) in the Work and Playground cases uses `var(--img-radius)` (8px, top of `styles.css`). Never set another radius on them. Text cards (stats, quotes, highlights) are 8px, and screenshots inside a box keep square corners.
- Quotes: `figure.case-study__quote` with a `figcaption.label-caps` (who said it) and a `blockquote > p`. Highlights: `div.case-study__highlight` with an optional `p.case-study__highlight-title` and one `p`; two in a row group together. The icons come from the CSS. Images with a white background get `has-line` on their box (a thin edge in the light theme).
- The light/dark button shows on case studies and on each Playground project (`has_toggle` in `_includes/header.html`), so those pages must look right in both themes. Every page starts dark.
- The floating menu picks white or dark text from what is behind it (`_includes/scripts/header-tone.html` sets `data-tone`; colours in `refresh.css`), whatever the page theme. Don't colour it per page.
- About page game ("spot the lie"): a stage (`.lies-stage` in `about/index.html`) with three rounds shown one at a time; the script `_includes/scripts/lies-game.html` turns each `button.ttal__option` into a card that flips. In `data-wrong`/`data-right`, the text up to the first `:` or `!` becomes the result title. The winner's screens are in `_includes/lies-game.html`. Three right on the first try opens a blue screen, "Just kidding", initials and the Hall of Fame: people pinned in `_data/hall_of_fame.yml` (MOM stays first), then the latest 9 from `hallOfFame` in Art Crush's Firebase database (rules in `~/Documents/art-crush/database.rules.json`; delete an entry from the Firebase console). Entries are only sent from ramiroandrade.com, never from a local preview. `/about/?lies=reset` starts from zero.
- Animations use AOS `data-aos="fade-in|fade-up"` attributes; tilt cards use `class="card" data-tilt`.
- Playground holds everything that isn't client work: side projects plus the UI shots grid (the home `#playground` section replaced `#uishots`). A new entry gets a tile in `playground/index.html` and on the home page (copy an existing `.tile`: image box with `alt=""` plus a `.tile__caption` with the name and a `.label-caps` type, which is the link's accessible name), and a page in `playground/<name>/` built like the UI shots pages (`.case-hero`, cover below, then `#shot-page`); its `h1` is the card's title. Embedded builds like `art-crush/` are only linked or framed, never edited; `robots.txt` keeps `/art-crush/` out of search results.
- Art Crush phone on the cards (`.ac-mockup`, Home and Playground): a 3D render in two layers, phone and shadow, placed in millimetres (`--mm`). The phone has its own page transition (`art-crush-phone` in `refresh.css`): it travels to `#ac-phone` on the game page and turns to face you. Its angles and offsets match the render, so a new render at another angle needs new values; if the game's start screen changes, both `art-crush-phone-3d.webp` and `art-crush-start-screen.png` need updating (captured from `/art-crush/?framed` at 351×756, the size of the phone's screen, and saved under a new file name so browsers don't keep the old one). The game loads only after the transition has ended (`window.pageArrived` in `head.html`).
- 404 page (`404.html`, GitHub Pages shows it for any broken address): the photo of the Seatback cover with an SVG laid over its screen by a `matrix3d`, drawn at the photo's own size (2120×1400) and scaled by a small script. The map (`assets/img/404/flight-map.webp`) is made from NASA's Blue Marble and Black Marble; the comment in the SVG gives the formula to place a city by longitude and latitude. The preview only shows it on broken addresses if `404.html` existed when `jekyll serve` started.
- Moving a page: leave its old URL working. Add `redirects/<name>.html` with front matter `layout: redirect`, `permalink: <old URL>` and `redirect_to: <new URL>`.
- Hidden/draft pages are kept out of navigation (e.g. `work/immfly/indexHIDDEN.html`); don't link them unless asked.
- Draft case studies: add `noindex: true` to the front matter and mark missing content with `<div class="todo-note">...</div>` (dashed orange box). Before publishing, remove every `.todo-note` and the `noindex` line, then uncomment the page's card in `work/index.html`. Current drafts (cards already visible on the Work page while they are written): `work/immfly-onboard/` and `work/immfly-seatback/`. `work/nextbus/` is also a draft, but hidden for now: its card in `work/index.html` is commented out and nothing links to it (the note there says how to bring it back).
- Disabled content is commented out in HTML rather than deleted — leave those comments alone unless asked.
- Images: prefer `.webp`; add `loading="lazy" decoding="async"` except for the hero/cover at the top of a page; videos use `preload="metadata"`.
- Alt text: describe content images (the caption is usually a good alt). Use `alt=""` only for decorative images next to their own title text, like project-card thumbnails and case-study hero covers.

## Focus & off-limits

- Current work is on the **home page (`index.html`)** and the **work case studies (`work/`)**.
- **Never edit `art-crush/` by hand** — no edits, renames, moves or deletions, even for site-wide changes like nav, footer or path fixes. It's the compiled build of the Art Crush game, whose source is in `~/Documents/art-crush`; only that repo's `npm run deploy` replaces it. (Its files have no front matter, so Jekyll copies them unchanged.) The game used to be called Design Match and live at `/design-match/`; `redirects/` keeps the old URLs working.

## Local preview & deploy

Needs Homebrew Ruby (macOS system Ruby is too old). One-time setup:

```bash
bundle install
```

Then:

```bash
bundle exec jekyll serve --livereload
```

Or double-click `preview.command` in the Finder: it does the same and opens the browser.

**Edit mode**: in the local preview every page has an "Edit text" button (bottom left) to change its texts on the page and save them into its HTML file. It lives in `_plugins/` (`edit_mode.rb` finds the texts and writes them, `edit_mode.js` is the bar), needs no markup in the pages, and never reaches the live site: GitHub Pages ignores custom plugins and `jekyll build` skips it. In the main column of a case it can also add ("+ Add", or Enter at the end of a text) and delete paragraphs, titles (h2), subtitles (h3) and section labels (`case-study__chapter`), and items in text lists; the markup for new ones is `BLOCKS` in `edit_mode.rb`. Everything else is left to the files: menu, footer, button labels, alt texts, images, videos and front matter. Saving a new value in a `.todo` removes that class; a `.todo-note` can be replaced with paragraphs or removed. Ramiro may have saved texts this way since you last read a page, so read it again before editing. Restart the preview after changing `edit_mode.rb`.

Open http://localhost:4000. A plain `python3 -m http.server` no longer works: pages need Jekyll to get their layout.

Deploys happen automatically when `master` is pushed to GitHub. There are no tests or linters — check changes visually in the browser, on both desktop and mobile widths.

## Git

- Work on `master`; commit messages are short and informal (Spanish or English).
- `.DS_Store` and Jekyll build output (`_site/`, `.jekyll-cache/`, `vendor/`) are ignored; don't commit them.
