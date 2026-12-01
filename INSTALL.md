# Install KLIK v1.5 in Blogger

Current mobile fix (2026-12-01): install the latest template.xml to activate anonymous API reads, corrected color-state handling and automatic Kharkiv selection. Existing Apps Script URLs and deployments remain valid. After manual installation, test on your Android Chrome at www.klik.kh.ua/?m=1; physical Android was not available during development. See VERIFY-MOBILE-FIX.md.

Reviews v2 release, 2026-12-01: the current template.xml includes the compact comment feed and all previous official-domain/Orders v12 fixes. The existing Reviews public API and separate private owner panel are already deployed. No Google backend reinstall is needed. Install only the theme when ready after visual review. See REVIEWS-MODERATION.md and VERIFY-REVIEWS-V2.md. Keep both Google deployments' access settings unchanged.

The provided template.xml already contains direct public HTTPS image URLs from the KLIK GitHub repository. No manual image upload to Blogger, URL copying or XML image edits are required.

The official domain is https://www.klik.kh.ua/. On 2026-11-30, the existing KLIK Orders deployment was updated to version 12, preserving its URL and access settings. It supports both HTTPS www and apex origins; the new client must also be installed through template.xml. A real test order, Google Sheets persistence and Gmail notification were verified; the test was archived outside sales. See VERIFY-DOMAIN.md. DNS and Blogger domain settings need no change.

1. Download template.xml from the main branch of https://github.com/nosmokingset-stack/KLIK . Keep a backup of the existing Blogger theme and settings.
2. Open the intended blog, https://www.klik.kh.ua/ , then Theme → Edit HTML (or restore/upload XML through the theme menu). Replace the theme with template.xml and save only when ready to publish it.
3. If Blogger offers a separate mobile theme, select the current responsive theme for mobile devices.
4. Verify images, UA/RU, mobile menu, anchor links, both comparison panels and their visualization disclaimer in preview and after saving. Check Console/Network and the ?m=1 variant. Blogger may normalize XML during save, so recheck the rendered result.

This task did not install or publish the theme in Blogger. XML syntax and the local browser version are checked; final platform acceptance must be verified in its editor.

For v1.5 also check the comparison marks, FAQ toggles, both clickable packs, independent colors, direct settlement/branch/locker search and mandatory consent in both languages. Open each legal document from the footer and from a filled order; confirm closing returns focus and leaves all fields intact. The existing store switch is checked on the server and was left unchanged; the API currently reports enabled. Never turn on the switch or install the theme on the live blog without explicit owner approval. See [the release verification report](VERIFY-V1.5.md).

## Asset management

All direct graphic links are listed in asset-links.json. The root URL is centralized in assets.config.json. The release pins it to a specific asset commit on raw.githubusercontent.com; future changes to main cannot alter those referenced files. To publish new graphic variants, add files, commit/push them to KLIK, set baseUrl to that asset commit URL, and run `node build.cjs`. Then commit/push the updated XML and sources. Do not delete image paths used by prior releases.

For local preview, image paths remain relative. For Blogger, the builder makes src/srcset/og:image absolute HTTPS addresses. CSS, JavaScript and vector decorations are inline in the XML; fonts use Google Fonts with system fallbacks. No Base64 images are used.

## SEO and future work

The initial HTML language and SEO metadata are Ukrainian. UA/RU changes the interface, alt and accessible labels; it does not create independent language URLs. In XML, canonical and og:url follow Blogger data; anchor navigation is domain-independent. The official domain is https://www.klik.kh.ua/; https://klik.kh.ua/ redirects to it. Local HTML canonical and og:url use the official www URL.

Optional favicon, Search Console verification and Analytics insertion points are commented in build.cjs/template.xml. Add future configuration to build.cjs so it survives rebuilding. There are no active analytics integrations or fabricated ratings. Order submission is implemented but remains disabled pending the owner's explicit approval.

Reference: [Blogger layout sections](https://support.google.com/blogger/answer/46888), [b:skin CSS](https://support.google.com/blogger/answer/46871), [theme editing](https://support.google.com/blogger/answer/176245).
