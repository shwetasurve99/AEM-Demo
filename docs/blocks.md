# Massey Ferguson EDS — Block & Authoring Contract

Single source of truth for **block code** (`/blocks/*`) and **authored content** (`/content/*.html`, uploaded to da.live).
Code must decorate exactly this markup; content must be authored exactly this way.

## 1. DA document format

Each page is one HTML file in `content/` (uploaded to da.live). Shape:

```html
<body>
  <header></header>
  <main>
    <div><!-- section 1 -->
      <div class="hero">
        <div><div><picture><img src="https://..." alt="..."></picture></div></div>
        <div><div><p>Ownership</p><h1>AGCO Reman</h1></div></div>
      </div>
    </div>
    <div><!-- section 2 -->
      <h2>What is Reman?</h2>
      <p>Default content…</p>
      <div class="section-metadata">
        <div><div>style</div><div>sand</div></div>
      </div>
    </div>
    <div><!-- last section: page metadata -->
      <div class="metadata">
        <div><div>title</div><div>AGCO Reman | Massey Ferguson US</div></div>
        <div><div>description</div><div>…</div></div>
      </div>
    </div>
  </main>
  <footer></footer>
</body>
```

Rules:
- A block = `<div class="blockname variant1 variant2">`; each row = `<div>`; each cell = `<div>`. Variants are space‑separated extra classes (DA shows them as `Blockname (variant1, variant2)`).
- Blocks cannot be nested. Use one block per design component; put headings/intros that sit above a component as **default content** in the same section, before the block.
- Images: `<picture><img src="ABSOLUTE_URL" alt="meaningful alt"></picture>`. Keep the original `https://www.masseyferguson.com/...` URLs. Never use data: URIs (the home design embeds base64 images — replace them with an equivalent masseyferguson.com image used elsewhere in the designs).
- Allowed inline markup: `p h1–h6 ul ol li a strong em sub sup br picture img`. No `class`, `style`, `id`, `script`, `svg`, `button`, `form`, `input`, `iframe` anywhere in content.
- Exactly one `h1` per page.
- Keep all visible copy from the design verbatim (no lorem changes, no rewriting).

### Buttons (default content and inside blocks)
A paragraph containing only a link becomes a button when formatted:
- `<p><strong><a href="…">Label</a></strong></p>` → **primary** (red)
- `<p><em><a href="…">Label</a></em></p>` → **secondary** (outline; white outline on dark/image backgrounds)
- `<p><strong><em><a href="…">Label</a></em></strong></p>` → **accent** (dark/ink; white on red)
- A plain link paragraph `<p><a>…</a></p>` stays a text link (rendered as red "link-arrow" when it is the last element of a card body).
Several consecutive button paragraphs render in one row.

### Eyebrow (kicker)
A short paragraph (no link, < 60 chars) **immediately followed by a heading** (h1–h3), and that is the first element of its block cell or of the section's default content, is rendered as the red uppercase eyebrow. Example: `<p>Ownership</p><h1>AGCO Reman</h1>`.

### Icons
`:name:` text in content renders `/icons/name.svg`. Available icons:
`arrow-right, check, close, pin, tag, wrench, document, play, phone, mail, clock, calendar, search, menu, chevron-down, globe, user, truck, facebook, instagram, x, youtube, logo`.

### Links between pages
Design file → URL (all lowercase, kebab-case, no `.html`):

| Design file | URL |
|---|---|
| Massey Ferguson Home - with footer bar | `/` (file `content/index.html`) |
| Accessibility | `/accessibility` |
| AGCO GenuineCare | `/agco-genuinecare` |
| AGCO Protection | `/agco-protection` |
| AGCO Reman | `/agco-reman` |
| Apply for Financing | `/apply-for-financing` |
| At Home With Massey Ferguson | `/at-home-with-massey-ferguson` |
| Beauvais Factory | `/beauvais-factory` |
| Build My Massey Ferguson | `/build-my-massey-ferguson` |
| Community | `/community` |
| Contact Us | `/contact-us` |
| Farming Technology | `/farming-technology` |
| Find a Dealer | `/find-a-dealer` |
| Hay and Forage | `/hay-and-forage` |
| Hay Loft Newsletter - Quarter One | `/hay-loft-newsletter-quarter-one` |
| High-Horsepower Tractors | `/high-horsepower-tractors` |
| Manufacturing | `/manufacturing` |
| Market Language Selector | `/market-language-selector` |
| Massey Moments | `/massey-moments` |
| Media and Events | `/media-and-events` |
| MF 5S Series Dyna-VT Transmission | `/mf-5s-series-dyna-vt-transmission` |
| Offers | `/offers` |
| Ownership | `/ownership` |
| Parts and Services | `/parts-and-services` |
| Ready For It - Compact Utility | `/ready-for-it-compact-utility` |
| Service and Information | `/service-and-information` |
| Southeastern Hay Contest | `/southeastern-hay-contest` |
| The Hay Loft | `/the-hay-loft` |
| Book a Service / Download a Brochure / Keep Me Informed / Legal Text Page | `/book-a-service`, `/download-a-brochure`, `/keep-me-informed`, `/legal` (not yet designed) |

`href="#"` placeholders stay `#`. External absolute links stay as-is. In-page anchors (`#lineup`) stay.

## 2. Section styles (`section-metadata` → `style`, comma-separated)

| Style | Effect |
|---|---|
| *(none)* | white, 96px vertical padding, content max-width 1280px |
| `sand` | `--sand` background |
| `dark` | ink background, white text |
| `form-dark` | near-black form theme (inputs, panels) |
| `red` | red background, white text |
| `narrow` | content max-width 860px |
| `tight` | 64px vertical padding |
| `flush` | no vertical padding (use for full-bleed hero/banner/carousel sections) |
| `center` | centered default content |
| `head-split` | default content laid out as heading (left) + trailing link/buttons (right) |

Section `id` for anchors: section-metadata row `id | lineup` → section gets `id="lineup"`.

## 3. Page metadata (`metadata` block)
Rows: `title`, `description`, optional `template` (`home` | `article` | `landing`), optional `image` (og image), optional `nav`/`footer` overrides, optional `theme`.
- `template: home` → display font (Barlow Condensed, uppercase) for h1/h2.
- `template: article` → narrow reading column (news article).

## 4. Blocks

Notation: **row** = one `<div>` child of the block; **cell** = `<div>` in a row.

### hero
- Row 1 cell: `picture` (optional). Row 2 cell: [eyebrow p] `h1` [p…] [buttons].
- Also accepted: single row with two cells (picture | content), or one cell with picture first.
- No picture → dark "page hero" (ink bg with red radial glow).
- Variants: `short` (min-height 420px), `banner` (image only, no overlay; text optional below), `home` (tall 78vh, display font, Barlow uppercase h1), `center`.

### carousel
- Each row = slide: cell 1 `picture`, cell 2 content (eyebrow, h2/h1, p, buttons).
- Default: full-bleed image slider with dark gradient, autoplay 6s (pauses on hover/focus, respects reduced motion), prev/next + dots.
- Variant `media`: in-content slider, image left (3:2, rounded) / copy right, arrows + bar dots (HHP "implements").

### cards
- Each row = one card. Cells: 1 `picture` (optional), 2 body (`h3`, p…, links/buttons), 3 *optional* category list (comma-separated plain text, e.g. `Tractors, Hay & Forage`), 4 *optional* detail content (rich text shown in a modal when the card's "Find out more" link with `href="#details"` is clicked).
- If any row has a non-empty cell 3 → filter chips are rendered above the grid: "All (n)" + one chip per category with counts; clicking filters cards.
- If body has exactly one link and variant `linked` → the whole card is clickable.
- The last plain link in a body renders as a red arrow link; button paragraphs render as buttons.
- Column variants: `cols-2`, `cols-3` (default), `cols-4`.
- Style variants:
  - *(default)* white card, border, radius 14px, media 16:10, hover lift.
  - `icon` — small 64–72px rounded icon image (red-soft bg, multiply blend) top-left, no media frame (benefit cards).
  - `accent` — 3px red top border on body (GenuineCare/Reman product cards, media 3:2).
  - `product` — sand square media, image `contain` with drop shadow, tag from cell 3 shown top-left, display-font title (home lineup).
  - `track` — horizontal scroll-snap track with prev/next arrows and "1 / n" counter (combine with `product`).
  - `offer` — offer cards: media, h3 title, first `strong` paragraph = rate (red), `em`/small paragraph = validity, button.
  - `offer-feature` — home dark offers: first card large (media left, huge red rate), rest in 2-col row.
  - `news` — first card lead (16:10), others listed as rows (image 200px left) in right column.
  - `promo` — dark ink tiles with decorative red ring, h2/h3 + button, no image.
  - `specs` — product cards (square sand media; h3 name; first p = HP in red; p tagline; `ul` = quick specs hidden until the block-level "Quick view" toggle is on; buttons). Toggle bar rendered above grid with the text from the section's last paragraph before the block, or "Quick view".
  - `numbered` — counter badge 01, 02… before the title.
  - `text` — no media, padding 32px (info cards).
  - `top` — crop media from the top edge instead of the centre (illustrations with a caption strip at the bottom, e.g. Build My MF "How it works").
  - `dark` — cards on dark section.

### columns
- Standard boilerplate columns: each row → N cells laid out side by side; stack on mobile (picture cell first).
- Variants:
  - `split` — 2 cols, 72px gap, centered; picture cell gets 4:3 rounded cover media.
  - `intro` — h2 left; right cell gets 3px red left border, large muted text (ow2-intro / rm-intro).
  - `panel` — ink rounded panel: picture left (cover, min-height 360px) + copy right (ow-dl dark download panel).
  - `stretch` — media stretches to copy height.
  - `event` — card with border, media left 1.1fr, body right.
  - `bordered` — each cell a white bordered rounded box (definitions, contact methods).
- Person byline: in a text cell, a paragraph holding only a picture followed by `h4`/`h5`/`h6` (name, role) renders as a compact avatar card (48px round photo + name/role).

### stats
- Rows: cell 1 value (e.g. `1958`), cell 2 label. Renders 4-up bordered strip, value in big red. Variant `dark`.

### steps
- Rows: one cell: `h3` + `p`. Auto numbered 01, 02… Variants: `vertical` (stacked list, round red number badge, red connector line — Reman steps), `cols-4` (default auto from count, max 4).

### table
- Row 1 = header row. Other rows = data. Cell text `yes` / `no` (case-insensitive, whole cell) → red check / grey cross icon.
- First column of body rows rendered as row header (`th scope=row`).
- Variants: `highlight-last` (last column highlighted red header + pink cells), `striped`, `plans` (first header cell narrow, row headers bold on sand; on mobile ≤860px renders each column as a card).
- Wrapped in rounded bordered scroll container.

### accordion
- Rows: cell 1 question/summary, cell 2 answer (rich text). Uses `<details>`. Plus/rotate icon in red.

### quick-links
- Rows: cell 1 icon (`:pin:` etc.), cell 2 `<p><a href>Title</a></p><p>Subtitle</p>`. 4-col bordered strip; whole tile is the link.

### cta
- Row: cell 1 heading + p; cell 2 buttons. Red band (default) or variant `dark`.
- Variant `zip`: cell 2 contains the text for the input placeholder and a link (e.g. `<p>Enter ZIP or postal code</p><p><a href="/find-a-dealer">Search</a></p>`) → renders a ZIP search form that navigates to `link?q=<value>`.
- Variant `box`: centered rounded box (newsletter CTA).

### anchor-nav
- One cell with `ul` of `<a href="#heading-id">` links. Sticky horizontal pill nav under header; highlights current section. Heading ids are the auto-generated ids of headings (lowercase, non-alnum → `-`).
- Optional label: short default content (< 80 chars, e.g. a heading "Topics covered in this page") placed in the same section before the block becomes the small uppercase label at the left of the sticky bar (hidden on mobile) and the nav's accessible name.

### gallery
- Rows: cell 1 `picture`, optional cell 2 caption. Masonry-ish 3-col grid; click opens lightbox (`<dialog>`) with prev/next/close and keyboard support.

### video
- Row: cell 1 link to the video (`.mp4` URL, YouTube or Vimeo URL), cell 2 optional poster `picture`. Renders poster with red play button; click loads `<video controls autoplay>` or iframe embed.
- Auto-block: a paragraph containing only a link to an `.mp4` inside any block cell or default content, immediately preceded by a picture paragraph, becomes a video tile with that picture as poster.

### form
- Rows: `label | type | name | options-or-placeholder | flags`.
  - `type`: `text, email, tel, number, zip, date, select, textarea, checkbox, radio, hidden, heading, note, submit`.
  - `options-or-placeholder`: for `select`/`radio` comma-separated options; for others the placeholder; for `hidden` the value; for `heading`/`note` ignored (label is the text and may be rich text).
  - `flags` (comma-separated): `required`, `half` (half width on desktop), `full`.
- Config rows (cell 1 exactly): `action` (cell 2 = submit URL; JSON POST `{data:{…}}`), `success` (cell 2 rich text shown after submit), `submit-label`.
- With no `action`, submit validates and shows the success message (demo mode).
- Variants: `dark` (panel in form-dark style), `inline` (single row email + button, newsletter), `card` (white card with shadow).

### cta-dock
- One row, each cell a button link. Fixed bottom-center dock on desktop, 2-col grid on mobile. Links to `/modals/...` open modals.

### dealer-locator
- Row 1 (config, optional): cell 1 `brands`, cell 2 comma-separated brands.
- Following rows = dealers: `name | type | address (use <br>/<p> lines) | phone | distance-in-miles`. Types: `Dealership, Service, Parts, Service Vehicle`.
- Renders: left panel (eyebrow "Dealer locator", h1 "Find a Dealer" from section default content if present else built-in, brand select, town input, dealership name input, Search + Location buttons, type & distance filters, results count, lettered result list with Get Directions + Select as Preferred Dealer) and right Google Maps embed iframe (`https://maps.google.com/maps?q=…&output=embed`). Reads `?q=` from URL into the town field.

### market-selector
- Rows: cell 1 region name (e.g. `North America`), cell 2 `ul` of links (`United States · English`). Renders region tabs/columns with flag-less market links; current market highlighted. Variant `modal` shows it in a dialog on load.

### modal (utility, not authored as a block)
- Any link whose path starts with `/modals/` opens that page as a fragment in a `<dialog>` (title from its first heading). Modal fragments live in `content/modals/*.html`.

### fragment
- Boilerplate. Cell = link to `/fragments/...`.

## 5. Header & footer
- `/nav` (content/nav.html) sections: 1 utility bar (p tagline + ul links), 2 brand (`:logo:` + link to `/`), 3 sections (`ul` of top items, each with nested `ul` dropdown links), 4 tools (`ul`: search icon link, `strong` link "Find a Dealer").
- `/footer` (content/footer.html) sections: 1 newsletter (h3 + p, then a `form (inline)` block), 2 explore bar (`cards` not used — plain `ul` of `picture + link` items, styled via footer CSS), 3 brand (`:logo:` p + social icon links) and link columns (`h4` + `ul` each), 4 bottom bar (copyright p + `ul` legal links incl. market link).
