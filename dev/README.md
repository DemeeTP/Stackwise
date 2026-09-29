# dev/ (not deployed)

**Start with `/CLAUDE.md`** in the repo root: it has the current layout, build, local server, tests and rules. The version notes below are history.

Source files Claude uses to build `public/index.html`. Cloudflare only serves `public/` (plus `functions/`), so nothing here goes live.

- `content/`: video chapter data (`videos.json`), the video-test questions (`q_*.json`), command drills (`drills.json`), essay prompts and sample answers (`essays.json`), plus `validate.py` for the questions.
- `v2/`: the app layer added in v118 (CSS, page markup, JS in `js/`, and `build_v2.py`, which applies it to the v117 base page).
- `learn/`: the Docs chapter sources and the cheat sheet builder.
- `tests/`: Playwright smoke tests.
- `api/`: tests and scripts for the accounts backend (see v121).

## v119 notes
- New Docs chapters live in `learn/new_<topic>.py` (`NEW_CHAPTERS`); `build.py` appends them after each topic's `CHAPTERS`, so older chapter numbers never shift.
- `v2/build_v2.py` now also splices the Docs chapters in, so one build produces the whole page.
- JS modules: `11_watch.js` (in-site YouTube player + progress), `12_router.js` (real URLs), `13_exam_ui.js` (exam page), `14_settings.js` (settings scroll-spy + avatar and banner pickers). Init is in `99_init.js`; `11_init.js` is an empty placeholder and can be deleted.
- `content/channels.json` maps channel names to YouTube channel URLs for the Subscribe button.
- Real URLs rely on Cloudflare Pages' single-page-app fallback, which only applies while `public/` has no `404.html`.

## v120 notes
- New Cloud topic (8 topics now). Docs: `learn/topic_cloud.py` assembles the chapters: chapter 2 ("Cloud computing & AWS") moved out of DevOps, the rest live in `learn/cloud_parts.py` (not named `new_cloud.py` on purpose, so `build.py` doesn't append them twice).
- `learn/build.py` now also rebuilds the cheat sheets (`cheats.py`), so one `v2/build_v2.py` run builds everything.
- Pen edits, read ticks and the open chapter for DevOps are migrated in the page (LEARN_CONTENT_VERSION 4).
- `content/udemy.tsv` is the course data pulled from Udemy's public course API (slug, title, instructor, minutes); `content/udemy_meta.tsv` adds lecture counts and Udemy's level.

## v121 notes (accounts)
- The site is public. Sign-in is Google or GitHub (OAuth) via Pages Functions; data lives in Cloudflare D1 (binding `DB`, tables in `/schema.sql`). Setup steps: `/SETUP-ACCOUNTS.md`.
- Server code: `functions/_middleware.js` (loads the signed-in user for /api and /auth, security headers, sends old /__login links home), `functions/auth/[[path]].js` (Google with PKCE, GitHub, logout; a verified email links both to one account), `functions/api/[[path]].js` (progress sync, profile, public profiles, friends, reviews with likes/dislikes/replies), `lib/util.js` and `lib/items.js` (item keys shared with the page's `dpItemKey()`).
- Page modules: `15_banners.js` (12 SVG profile banners), `16_account.js` (sign in/out, /api/me), `17_sync.js` (timestamps every fn-* key, pushes changes, pulls and merges on load), `18_social.js` (reviews modal, /u/<name> profiles, friends), `19_cheats.js` (new cheat sheet page), `20_nav.js` (top-bar highlight, Practice tools boxes).
- Page editing, export and import are gone (published `public/edits.json` still applies; it is `{}`).
- bookmarks.json items carry `level` (beginner/intermediate/advanced) and Udemy items `lectures`.
- `api/`: `api_test.mjs` (44 checks), `oauth_test.mjs` (fake Google/GitHub round trip), `start_wr.sh` / `reset_db.sh` and `wrangler.local.example.toml` for running `wrangler pages dev` locally. Never put a `wrangler.toml` in the repo root: Pages would read it as the project config.
