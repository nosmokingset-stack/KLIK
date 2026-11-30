# KLIK Reviews

Separate bound Google Apps Script project and private moderation spreadsheet. No dependencies on KLIK Orders, its spreadsheet, Nova Poshta, or NOSMOKINGSET.

`Code.gs` implements public JSONP list/challenge, confirmed iframe POST acknowledgements, premoderated threads, server validation, locks, idempotency, spam limits, safe cell writes, notification retry, private owner maintenance and cache invalidation. `Seed.gs` adds eight labelled prepared Q&A messages and 28 separate fictional demo messages. `examples.json` is their editable source.

Public web-app routes never call arbitrary functions. Public output is a whitelist and contains APPROVED messages only when all ancestors are approved. Official roles are assigned server-side, never from request parameters. Underscore-suffixed owner functions cannot be called through google.script.run; they also check owner identity where applicable.

Create a new spreadsheet titled `KLIK – Відгуки та коментарі`, open its Extensions → Apps Script, name the new bound project `KLIK Reviews`, and install only these sources. Initialize and seed as owner before deploying. The initializer refuses an unnamed or different sheet when no store ID is configured. Keep the spreadsheet private.

For the one-time editor installation, a temporary public wrapper may call `installKLIKReviews_()`. Remove that wrapper before creating a public deployment. Do not expose installers via doGet/doPost. Configure the manifest from appsscript.json. Deploy as USER_DEPLOYING / ANYONE_ANONYMOUS; the source spreadsheet and script properties remain private.

See the Russian moderation guide in the repository root. Local security/integration checks: `node backend/reviews-tests/reviews.cjs`; UI checks: `node verify-reviews-ui.cjs` after generating the local fixtures. Mock tests do not establish Google deployment or email delivery: see VERIFY-REVIEWS.md for the actual cloud test status.

Reference read-only review: NOSMOKINGSET revision 0095416fccb4fc09a178ec2c09ba3298f202d8ab, blogger/blogger.xml, FAQ/Reviews client. Retained the anonymous name/text workflow, confirmed success, plain-text rendering and JSONP fallback idea; added true thread pagination, separate roles/data sources and isolated private administration. No reference project files were changed.

Cloud deployment verified 2026-11-30; live endpoint is in reviews.config.json. The setup wrapper was removed. Installer avoids getUi because editor executions have no spreadsheet UI; onOpen creates the moderation menu when the bound sheet opens. Gmail delivery and the real three-level moderation/hide cycle were verified.
