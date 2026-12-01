# KLIK v1.5 – Blogger landing page

KLIK — «Магнітна кнопка для води». Один клік – вільні руки!

Standalone Blogger XML theme and buildless local preview. Ukrainian is the default language; Russian is available without reloading, with the choice saved locally. Prices: one button 199 грн, two buttons 299 грн, saving 99 грн.

## Preview and source

Mobile reliability fix 2026-12-01: anonymous fetch with JSONP fallback, correct unknown/false color settings, default Kharkiv selected by the real carrier Ref, cached search previews and stale-search cancellation. Existing bilingual Nova Poshta search, orders and Reviews services are retained. Real order/comment tests were completed and cleaned up. Physical Android was unavailable; see VERIFY-MOBILE-FIX.md. Install template.xml manually; no backend redeployment is needed. No new archives or screenshots.

Official-domain fix 2026-11-30: orders support HTTPS www.klik.kh.ua and klik.kh.ua. The existing KLIK Orders API was updated to version 12; a real order, sheet persistence, Gmail notification and success UI were verified. The test order was archived outside sales. HTML canonical/og:url use the official www URL. See VERIFY-DOMAIN.md. Install the new template.xml manually to apply the client fix on Blogger.

KLIK Reviews v2 deployed and verified on 2026-12-01: compact bilingual feed, inline replies with preserved drafts, five-root pagination, and a separate Google-authenticated owner panel. Existing Sheets and public endpoint are retained. A full backup preceded removal of 41 old prepared/demo/test rows; one existing visitor comment was preserved. Final technical test messages were removed. See VERIFY-REVIEWS-V2.md and REVIEWS-MODERATION.md for tests and the panel link. XML and standalone HTML include the new UI; live Blogger publication remains manual. Orders version 12, domain fixes and all other sections are retained.

Latest update: comparison images replaced with approved plain crops; the titled usage photo/video block now follows the comfort caption and has a full clickable video preview; a dedicated flat/convex button section precedes the instructions. See VERIFY-COMPARISON-UPDATE.md and preview/comparison-update-*.png. Live Blogger publication remains the owner's manual step.

Design update 2026-11-30: approved usage photo and native video player below the existing collage; readable hero wordmark spacing; compact approved Ukrainian/Russian care copy. See VERIFY-USAGE-DESIGN.md for validation and screenshots. `klik-preview.html` is a single-file HTML version using pinned public media, while `index.html` uses the project sidecar files. The live Blogger site was not updated.

Delivery search was optimized on 2026-11-27. See [the measured before/after report](NP-SEARCH-REPORT.md) and preview/np-performance.json. The UI now uses anchored, keyboard-accessible lists, a short public-data cache and first-page rendering. New `pointsSearch` server code is saved in the separate KLIK Orders source project; activating it requires updating that existing web-app deployment. No live deployment or Blogger installation was performed. Until then the new client remains compatible with the old endpoint and progressively loads pages.

Open index.html locally, or run `node serve.cjs` and visit http://127.0.0.1:4173/. `preview/index.html` is an alternate preview entry. Internet access is used for Google Fonts; system-font fallbacks are available.

Version 1.5 contains six landing sections, ten localized FAQ entries and a Ukraine-wide delivery form for Nova Poshta branches and lockers. Customers can read the three legal drafts from the footer and the order dialog. The build includes legal.html in both outputs. The current order API reports the store enabled by the owner; this task did not change the switch. Blogger installation remains manual. See VERIFY-V1.5.md for tests, operational constraints and launch requirements.

The existing header, navigation, brand typography/colors, decorative waves and approved comparison block are preserved. Comparison text, frames and arrow are native, localized HTML/CSS/SVG. Reduced motion is supported throughout.

- `body.html`, CSS files, `site.js`, `directory-search.js` and `directory.js`: source; translations are centralized in site.js, with bilingual directory status messages in the search module.
- `backend/apps-script/`: separate KLIK Apps Script source. It must not be deployed over another project.
- `build.cjs`: generates index.html, preview/index.html and standalone template.xml with inline CSS/JS.
- `assets.config.json`: central public asset base, pinned to the asset commit.
- `asset-links.json`: all direct public graphic URLs.
- `template.xml`: installable Blogger theme; no Base64 images and no manual image upload required.
- `preview/`: preview, desktop/mobile screenshots and public-link validation report.
- `INSTALL.md`, `PUBLICATION.md`, `VERIFY-V1.2.md`: installation, public scope and validation limits. The v1.1 report/screenshots remain as history.

Run `node build.cjs` after source edits. For a deliberate new asset host, run `node build.cjs --asset-base https://your-host.example/path/`. The trailing assets/ directory is included in source paths; the base points to its parent. Do not use local disk paths in the XML.

Yellow and blue availability are controlled independently in the settings sheet. The before/after comparison remains visibly identified as a visualization rather than a documentary product test. Compatibility with a particular station needs real testing. KLIK is independent and no municipal endorsement is asserted.

Earlier water-station photos with unconfirmed rights, original high-resolution images, rejected edits and local working files are not published. The newly supplied and explicitly selected v1.2 transparent kiosk asset is included in two WebP sizes without regeneration. See PUBLICATION.md. Retain old asset paths when releasing updates so earlier themes keep working.

Official domain: https://www.klik.kh.ua/ . The apex https://klik.kh.ua/ redirects to www. The previous Blogger address remains compatible. This work does not change DNS or Blogger domain settings.
