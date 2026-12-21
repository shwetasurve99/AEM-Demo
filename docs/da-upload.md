# Uploading the Massey Ferguson pages to DA (da.live)

Code (blocks, styles, scripts) ships from GitHub via the AEM Code Sync app when `main` is merged.
Content ships separately: the files in `content/` are DA documents you upload once, then edit in DA.
`content/`, `docs/` and `input_code/` are listed in `.hlxignore`, so they are never served as code.

## 1. Upload
1. Open `https://da.live/#/shwetasurve99/AEM-Demo` (your org/site).
2. Drag the **contents** of `content/` (not the folder itself) into the site root:
   - `index.html` → home page `/`
   - `nav.html`, `footer.html` → global header and footer
   - every other `*.html` → page at `/<file-name>`
   - `modals/` folder → `/modals/*` dialog fragments (brochure, quote, demo, dealer search)
3. DA converts each file into an editable document; blocks appear as tables (e.g. `Cards (offer)`).

## 2. Preview & publish
For each document: **Preview** (→ `https://main--AEM-Demo--shwetasurve99.aem.page/<path>`), check it, then **Publish** (→ `.aem.live`).
Publish `nav` and `footer` first — every page loads them. Modals must be published too or their buttons open nothing.
Bulk option: select all in the DA folder view → Preview / Publish.

## 3. Test locally before uploading
```sh
npx -y @adobe/aem-cli up --html-folder content --html-mount /
```
Serves the local `content/*.html` files with the local code at http://localhost:3000.

## 4. Things to know
- **Images** point at `https://www.masseyferguson.com/content/dam/...`. Check after the first preview that they render. If any are missing or broken (external hosting, hotlink protection), download them and drag them into the DA document in place of the URL so they are stored with the content. For a production site you should own/host these assets anyway.
- **Forms** run in demo mode (validate + show the success message) because no `action` row is set. To collect submissions add a row `action | <endpoint URL>` to each `Form` block (the endpoint receives `POST {"data": {...}}` as JSON and must allow CORS if on another host).
- **Dropdowns with only `--None--`** (Contact Us / Parts & Services: Business Type, Request Type, Purchase Timeframe) need their real options added by an author.
- **Pages not in the designs** are linked but don't exist yet (they will 404): `/book-a-service`, `/download-a-brochure`, `/keep-me-informed`, `/legal`, `/sowing-good-deeds`.
- **Market selector** links point to `https://www.masseyferguson.com/<market>.html`; verify the market codes.
- **Placeholder copy** from the designs is kept verbatim (e.g. the lorem-ipsum home hero text, "Subheading", repeated "MF 6700" product cards, sample dealers).
- Authoring rules (blocks, variants, buttons, eyebrows, section styles) are in `docs/blocks.md`.
