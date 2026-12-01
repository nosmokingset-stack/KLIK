# KLIK Reviews v2

Existing isolated Reviews spreadsheet and Apps Script project, updated 2026-12-01. No Orders or NOSMOKINGSET access. See root VERIFY-REVIEWS-V2.md and REVIEWS-MODERATION.md.

## Sources and deployments

- Code.gs: anonymous JSONP/POST API, validation, signed challenge, rate limits, confirmed writes, Gmail, storage and audit helpers.
- Admin.gs / Admin.html: owner-only responsive panel. Each administrative RPC checks active Google identity against both the configured and hardcoded owner, plus an expiring CSRF token. Caller-supplied roles are ignored. Text is rendered with textContent.
- Maintenance.gs: private owner migration; copies all sheets before narrowly matching known fixtures, archives removed rows and disables old demo/prepared visibility. Never expose through a public route.
- Seed.gs: infrastructure-only installer, inserts no fixtures. examples.json is historical offline test material only.
- appsscript.json: public deployment template USER_DEPLOYING / ANYONE_ANONYMOUS.
- admin-manifest.json: private template USER_ACCESSING / MYSELF, with the same existing scopes.

Two frozen deployments share the existing store. Public version 2 retains the previous endpoint. Private version 3 requires the owner's Google account and ?admin=1. Cloud HEAD currently uses the private manifest. For future updates deliberately select the correct manifest/execution/access settings for each deployment; do not expand permissions.

Run `node prepare-reviews-v2.cjs` to combine GS sources into ignored output/reviews-v2/Deploy.gs; install Admin.html separately. This command does not deploy, authorize, seed or modify Sheets. Temporary editor maintenance/configuration wrappers were removed before deployment. Private Script Properties hold storage configuration, ADMIN_PANEL_URL and LEGACY_BACKUP_URL. Never commit credentials or spreadsheet exports.

## Behaviour and safety

Public output is a whitelist of approved messages whose ancestors are approved. Reserved KLIK variants are rejected server-side. Public requests cannot dispatch administrative actions. The owner check uses Session.getActiveUser, never an effective-user fallback that might identify an anonymous caller as the deployment owner. Private deployment additionally enforces only-owner Google access.

The panel supports moderation, immediate KLIK replies, approve-and-reply, editing own replies with conflict detection, whole-thread view, hide/restore, branch hide/restore preserving pending states, and confirmed deletion with an Audit copy. Visitor replies remain pending. Existing thread/field/frequency limits remain; layered spam protection cannot guarantee zero spam.

Public UI loads five roots plus descendants and refreshes visible feeds every 45 seconds, preserving forms, drafts, focus and scroll. Drafts are not persisted across page close.

## Tests

`node backend/reviews-tests/reviews.cjs` tests backend with an isolated service/Sheets model.

`node verify-reviews-v2.cjs` tests actual local HTML/CSS/JS with routed files and offline API/RPC models. It needs Playwright and Chrome; adjust the installed desktop-runtime path on another computer. No HTTP server or production writes are required. Historical verify-reviews-ui.cjs targets the superseded v1 UI.

Real Google lifecycle, Gmail and cleanup were verified separately. All final technical comments were removed. Anonymous access was tested; another real Google account was unavailable, so non-owner RPC tests use the service model.
