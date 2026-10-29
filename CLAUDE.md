# Stackwise (study.demee.cc)

A free site for learning DevOps: Docs, video courses with tests, an exam, essays, cheat sheets, hands-on Challenges, XP/streaks/badges, accounts and reviews. It was called "DevOps practice" until v146 (you will still see that name in old code, file names and the Cloudflare project). The owner is Demee. He deploys; you build, test and hand over.

## Stack

- **Hosting:** Cloudflare Pages, repo `DemeeTP/Stackwise` (renamed from `Devops-site` in Oct 2026; the old URL redirects), branch `master`. Pushing to master deploys. Pages serves `public/` plus `functions/`.
- **Frontend:** one big single-page app, `public/index.html`. It is **built**, never edited by hand (see Build).
- **Backend:** Pages Functions.
  - `functions/_middleware.js` loads the signed-in user, sets security headers and calls `touchUser`.
  - `functions/auth/[[path]].js` handles Google (PKCE) and GitHub OAuth, logout, and `/auth/dev` for local login.
  - `functions/docs/[[path]].js` serves `/docs/<topic>/<n>` with that chapter's title, description, canonical link, Article markup (non-free chapters marked as behind sign-up) and text in the HTML, for search engines and link previews.
  - `lib/page_meta.js` (v178) holds the title and description of every other public page (`/interview`, `/cheat-sheets/<topic>`, `/challenges/<topic>`, `/exam`, ...); `_middleware.js` writes them into the HTML with og/twitter tags and a canonical link, and marks private pages (`/profile`, `/settings`, `/notes`, `/admin`) noindex. Add a new page there.
  - `functions/cert/[[path]].js` (v183) serves `/cert/<id>`, a standalone public certificate page read from the database. The tests themselves are in `lib/certs.js` (routed from `/api/certs`, `/api/certs/start`, `/api/certs/submit`); the questions are in `lib/cert_bank.js`, built from `dev/learn/cert_bank.py` and never sent to the page (the build fails if one leaks into it).
  - `functions/api/[[path]].js` covers progress sync, profiles, friends, reviews, notifications/news, feedback, admin endpoints, `/api/hit` analytics and `/api/watch` tracking.
  - Shared helpers: `lib/util.js`, `lib/items.js`, `lib/meta.js`.
- **Database:** Cloudflare D1, binding `DB`, database `devops-study`. Tables are in `schema.sql`, all `CREATE ... IF NOT EXISTS`.
- **Env vars** (set in the Cloudflare dashboard, never in the repo):
  - `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`
  - `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET`
  - `ADMIN_EMAILS`
  - `DEV_LOGIN` is local only and must never be set in production.

## Layout

```
public/          deployed: index.html (built), sw.js (built), manifest.webmanifest, icons/, favicon.svg, favicon-32.png, apple-touch-icon.png, og-v3.png (link preview), bookmarks.json (courses/videos), edits.json
functions/ lib/  deployed server code
schema.sql       D1 tables
SETUP-ACCOUNTS.md  dashboard steps + SQL for each backend version (owner follows it)
dev/             NOT deployed: everything used to build and test
  base_v117.html       the pristine old page; build_v2.py starts from it every time
  v2/build_v2.py       the build: patches the base with rep()/regex, injects v2/*.html, v2/app.css and v2/js/*.js, content data, Docs
  v2/js/NN_name.js     the app, split into modules (see below)
  v2/*.html, app.css   page markup pieces and styles
  content/             video chapters (videos.json), video-test questions (q_*.json), essays, drills, channels, Udemy data
  learn/               Docs chapters (topic_*.py, new_*.py, more_*.py, cloud_parts.py) + cheat sheets (cheats.py).
                       Every chapter has a permanent id (topic/slug-of-title, made in learn/build.py); read ticks are saved
                       under it. If you ever rename a chapter, add 'id': '<old id>' to it so nobody loses their ticks.
                       Diagrams (v176): learn/dg.py is a small SVG kit (boxes, arrows, groups; colours are theme tokens, so
                       light and dark both work; every label is checked to fit its box at build time). figs_<topic>.py hold the
                       diagrams, figures.py places each one under a chapter heading by its text. A renamed heading fails the build.
                       Linux path (v184): linux_path.py assembles and validates lx_stages.py, lx_cmd_*.py (one file per stage),
                       lx_combos.py, lx_scenarios.py and lx_compare.py. Text fields are plain text with `code`, blank-line
                       paragraphs and "- " lists. Examples marked 'lab' get their output from lx_lab_outputs.json (see Test).
  tests/               Playwright smoke tests + run_all.mjs
  api/                 local server (local.mjs), API + OAuth tests, wrangler.local.example.toml
  brand/               Stackwise logo pack
  retired/             old code kept for reference, not built
```

## Build

```
cd dev
python v2/build_v2.py
```

This writes `dev/devops-practice-site.html` (git-ignored) and copies it to `public/index.html`. It also writes `public/assets/docs.<hash>.json` (all chapter text; the page loads it after start-up and browsers cache it until it changes), `lib/docs_asset.js` (its name and a chapter index, for the `/docs` function), `public/sitemap.xml`, `public/robots.txt` and `public/_headers`. Commit all of them. The local `dev/devops-practice-site.html` has the chapter text inline, because some tests open it straight from disk. Always rebuild after changing anything in `dev/v2`, `dev/content` or `dev/learn`, and commit the new `public/index.html` together with the source change.

How the build fits together (read before touching JS):
- **One shared scope.** All `v2/js/*.js` files are concatenated in file-name order into one block, appended inside the base page's main IIFE. They share one scope with each other and with the base's top-level code.
- **No duplicate names.** Top-level `function` and `var` names must be unique across all modules and the base, or a later one silently overrides an earlier one. Grep before adding a name.
- **Extending a function:** wrap it with `var f = dpX; dpX = function(){ ...; return f.apply(this, arguments); }`. This is how `dpOnPage`, `dpAwardXp` and others get hooked.
- **Base code in inner IIFEs is out of reach.** For example, the Python interpreter isn't visible to v2 code. Expose what you need through `megaHooks` with a `rep()` in `build_v2.py`; see `megaHooks.py`, used by the Python challenges.
- **`rep(old, new)` fails loudly.** It asserts the old text exists exactly once, so a failed rep means the base or an earlier patch changed.
- **English only.** The base page was bilingual; the build strips every Georgian string, cheat sheet, Docs chapter and code path (v157) and asserts none is left. Don't add Georgian text back.
- **Challenges** live in `10_challenges.js` (engine, shell, UI, nano editor) and `10c_<topic>.js` (8 topics × 12 missions).
  - Each mission defines `make(r)` (seeded random world), and either `answer` (find missions, `submit X`) or `check(ctx)` (fix missions, complete by themselves).
  - A "New set" re-seeds the topic.
  - `tests/solve_v145.js` solves every mission across several seeds with real commands. Keep it passing when you add or change missions.

Main modules:

| Module | What it does |
| --- | --- |
| `01_core` | helpers, `dpToast` (only "+N XP" toasts are allowed through), storage |
| `02_progress` | XP, levels, badges |
| `04_home` | home page |
| `05_sources` | Courses page (YouTube / Udemy / GitHub cards) |
| `07_docs` | Docs |
| `11_watch` | in-site YouTube player |
| `12_router` | real URLs via the History API |
| `13_exam_ui` | 20-minute exam: one question at a time, no jumping back; move on by answering or Skip, skipped ones come back at the end |
| `16_account` | sign in/out |
| `17_sync` | syncs every `fn-*` localStorage key to the account, with a merge rule per key |
| `18_social` | reviews, profiles, friends |
| `21_gate` | guest gating, read-only guest previews, nav-once guard |
| `22_notify` | news only |
| `23_signin` | sign-up / log-in dropdown |
| `24_search` | site search |
| `27_admin` | dashboard, news composer |
| `29_calm` | click-spam guard; all motion: page switches and inner-button swaps (old view gone at once, new content fades in; regions mapped in `DP_SWAPS`), Resources menu animation. Helpers `dpMotionOk` / `dpAnimIn` / `dpEnsureDone` |
| `30_watchtrack` | server-verified watching |
| `32_notes` | notes page |
| `33_adpreview` | owner-only ad preview |
| `34_tour` | guest tour |
| `40_a11y` | keyboard access for sideways-scrolling diagram boxes |
| `42_certs` | Certificates page (`/certificates`): topic cards, the timed test, results, LinkedIn/copy links |
| `41_pwa` | service worker registration, kill switch, Settings → App install button |
| `43_linux` | Linux path (`/linux`): roadmap, stages, command reference with search/filters, command lessons, combinations, scenarios, comparisons, progress (`fn-linux-v1`) |
| `99_init` | page titles, init |

## Run locally

One-time setup:

```
cd dev
npm install
npx playwright install chromium
```

Then:

- `npm run dev` starts the site on http://127.0.0.1:8788 (Pages + Functions + a local D1).
  - It works from a git-ignored copy in `dev/.local-site`, because a `wrangler.toml` must never be in the repo root: Pages would read it as the real config.
- `npm run dev -- --reset` does the same with an empty local database.
- `npm run sync` copies a fresh build into the running server.
- Local sign-in: open `http://127.0.0.1:8788/auth/dev?user=NAME&email=admin@example.test`. That email is the local admin.

## Test

The local server must be running for most suites.

- `npm test` runs every suite. `npm test -- v144 admin` runs only suites whose file name matches.
- `npm run test:api` runs the API checks. `npm run test:oauth` runs the fake Google/GitHub round trip.
- `run_all.mjs` loads `tests/_calm_motion.cjs` into every suite: test browsers ask for reduced motion, so the site's fades are skipped and a click's result is there at once. Suites check behaviour, not animation. A suite that wants the motion can pass `{reducedMotion: 'no-preference'}`.
- Suites are rerunnable on a used local DB (v165): `smoke_v121_accounts` signs up a new name each run and only looks at its own review; `smoke_v140` clears old test news first; `test:oauth` uses a new fake Google/GitHub person each run.
- On Windows, if `npx playwright install chromium` can't download, point the suites at installed Chrome: `NODE_OPTIONS=--require <file>` where the file wraps `chromium.launch` to add `executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe'` (keep that file out of the repo).
- Headless Chrome is treated as a bot, so it doesn't create `page_hits`.
- In a Claude Code cloud container the preinstalled Chromium can be older than the Playwright npm installs. If tests say the browser executable doesn't exist, run `npm install --no-save playwright@<version matching /opt/pw-browsers>` (1.56 for chromium-1194), then restore `package-lock.json`.

## CI (v179)

`.github/workflows/ci.yml` runs on every push and pull request: install, build, check that the built files are committed (the sitemap's date is ignored), start the local site, then `npm test`, `npm run test:api` and `npm run test:oauth`. It doesn't block Cloudflare's deploy of master; it tells you on each commit and PR whether it's safe. Suites launch Chromium through `require('./_paths').LAUNCH`, never a hard-coded browser path.

## Rules from the owner (always)

- **Never push, deploy or run destructive git** unless he asks. Show him what changed and let him ship. His alias is `git ship "vNNN: message"` (commit + push).
- **Secrets never go in files or chat.** OAuth IDs and secrets only go into the Cloudflare dashboard. Don't ask him to paste them.
- **Dashboard work is his.** Cloudflare, Google Cloud and GitHub settings are done by him. Give short, exact click-by-click steps.
- **Schema changes:**
  - add them to `schema.sql` with `IF NOT EXISTS`;
  - add a section to `SETUP-ACCOUNTS.md`;
  - give him the SQL to paste into the D1 console. That SQL must have **no comments**, because the console rejects them.
- **Private notes must never be lost, no matter what.** That covers `fn-learn-notes*` and `fn-video-notes-v1`, plus anything the user typed. Never rename or drop a `fn-*` key without a migration and a sync merge rule. The server never refuses notes (they skip the 4 MB account cap and may be up to 2 MB each).
- **All user progress lives in the database.** Every `fn-*` key syncs to D1 (except the display-only ones in `DP_SYNC_SKIP` in `early_sync.js`); profile fields live in `users`. Anything new that a user earns or types must be an `fn-*` key with a merge rule, so it survives devices and updates.
- **UI:**
  - The only pop-up allowed is the "+N XP" toast. Everything else is inline or in the notifications panel (admin news only).
  - Every button must survive spam-clicking without reloading or double-firing.
  - Check light and dark mode, and phone width (`npm test -- phone`). The site clips sideways overflow, so a too-wide page doesn't scroll, it cuts text off. One-column grids need `minmax(0,1fr)`, not `1fr`, or one long code line widens the whole column.
- **Writing style for site copy and replies:** casual, short, direct. No em dashes. No fake enthusiasm.
- **Version numbers:** each shipped change gets the next number (last shipped: **v184**). Put it in the commit message.

## Current state (late Oct 2026, everything up to v184 shipped)

- **v145:** Challenges for all 8 topics, New set, new landing page.
- **v146:** the Stackwise rebrand. Owl logo in the header and footer, favicons, link-preview image `og-v3.png`, titles and legal pages.
- **v148 to v152:** guest experience.
  - The header has only Sign up; Log in lives in the dropdown.
  - Guests get read-only previews of top-bar pages (Docs, Cheat sheets, Courses, Exam, Essay, Tools). Any click inside opens sign up.
  - A guest tour, started from the home hero or the Courses button, closes only with its X.
  - One free video for guests (TechWorld with Nana, Linux).
- **v153:** no "Mark watched" or "Watch to unlock" for videos. A video counts as watched only from real watching and then shows "Course completed". GitHub repos keep "Mark explored".
- **v154:** the server checks every public stat (XP daily cap, level from XP, verified videos, streak vs account age), closes a rapid-fire watch exploit and caps progress at 4 MB per account.
- **v155, v156:** sign-in feels like one load. A cover starts before first paint, and the account's progress is merged before the page starts. Logout no longer marks keys as deleted, and a sign-in can't delete account data.
- **v157:** Georgian translation removed from the build (about 105 KB off every page load); three stale tests updated for v150 to v153.
- **v158 to v163:** motion. Pages switch with a soft fade (out 0.38s, in 0.75s with a small rise). Don't use the browser's View Transitions for this: they freeze the page and block clicks (search bar) until they finish. Cards no longer pop in one by one on page switch. The guest tour walks through the courses.
- **v164:** the exam can't jump between questions (Skip only, skipped ones come back at the end).
- **v165:** test suites fixed and made rerunnable; reduced-motion CSS zeroes animation delays.
- **v166:** the motion rule, final: a click goes straight to the new screen. The old view disappears at once (never shown behind or fading out) and the new one fades in with a small rise (0.55s). Applies to page switches, inner buttons (Courses topics/filters, Docs chapters, cheat sheet topics, notes tabs, Challenges views) and exam questions. Menus close instantly whatever you click (the Resources menu only animates when opening). Don't bring back fade-outs or "ghost" copies of the old page: the owner rejected both.
- **v167:** Docs for learning from zero: Linux 11 "Start here: set up your practice machine" (linked from a callout at the top of Linux 1), Kubernetes 6 "Your first cluster, hands-on" and 7 "Helm, Jobs, CronJobs & DaemonSets", DevOps 8 "YAML in 15 minutes", 9 "A complete CI/CD pipeline" and 10 "Capstone: ship an app end to end". 64 chapters now.
- **v168:**
  - Docs read ticks are saved by permanent chapter id (old "Topic:position" marks are converted on load, and the merge in `early_sync.js` converts them too, using `window.DP_CH_IDS` from the page head).
  - Guests get one free Docs chapter (Linux 1). Other topics in the Resources menu ask them to sign up; other chapter URLs land on the free one with sign up open.
  - Support "Reply" opens a ready Gmail draft in a new tab (mailto needed a desktop mail app); "Copy email" for anything else.
  - Dashboard learning stats are checked on the server against verified data (watch tracking, XP ledger, account age). Page views only count real pages (anything else is "/other"), need the site's Origin, and skip admins.
  - Private notes are never refused by the server.
- **v169 to v175:**
  - v169: errors real users hit go to the dashboard's "Errors people hit" panel (needs the v169 SQL in SETUP-ACCOUNTS.md). The reporter is `v2/early_errors.js`, in <head>.
  - v170: "Get started" checklist on home (`36_getstarted.js`).
  - v171: "Review your mistakes" (`37_review.js`, key `fn-mistakes-v1`): missed questions come back after 1, 3, 7, 21 days.
  - v172: Python chapters 1-5 roughly doubled (`learn/python_more_basics.py`), with "Try it yourself" boxes.
  - v173: Interview prep page `/interview` (`learn/interview.py`, `38_interview.js`, key `fn-interview-v1`).
  - v174: chapter text moved out of the page (page about 2.1 MB instead of 2.5 MB; the text is a cached file); `/docs` pages filled in on the server for search engines; sitemap and robots.txt.
  - v175: phone width. Nothing sticks out of a 360px screen any more (Kubernetes 6, Courses header, Linux cheat sheet, badge tooltips); keyboard hints hidden on touch screens; `tests/smoke_phone.js` checks every page at 360px.
- **v176:** 65 new diagrams, so every Docs chapter has at least one (`learn/figs_*.py`). On a phone a diagram keeps a readable size and scrolls sideways inside its box. `smoke_learn_diagrams` checks every chapter.
- **v177:** accessibility. An axe-core scan of every main page (guest and signed in, light and dark, desktop and phone) went from 296 problems to 0. Text in brand colours uses the `--g1-text`, `--g2-text`, `--g3-text`, `--gold-text`, `--flame-text` and `--ok-text` tokens (4.5:1 or better in both themes); use them, not `--g1` etc., for any coloured text. The home loop's stages are real links (no longer inside aria-hidden), hidden home slides are `inert`, and diagram scroll boxes become keyboard-focusable only while they actually scroll (`40_a11y.js`). `tests/smoke_a11y.js` fails on any WCAG A/AA violation.
- **v178:** link previews and search titles for every public page, not just /docs (`lib/page_meta.js`, `tests/smoke_meta.js`). Challenge topic pages added to the sitemap.
- **v179:** GitHub Actions CI (see CI above). Four suites no longer hard-code the cloud container's browser path.
- **v180:** four new chapters, 68 now. Docker 6 "Registries and image security" (`learn/more_docker.py`); DevOps 11 "Security in the pipeline (DevSecOps)", 12 "GitOps with Argo CD" and 13 "Terraform in practice" (`learn/devops_v180.py`, appended by `more_devops.py`), each with diagrams. No library video covers Argo CD yet, so DevOps 12 links none (`smoke_learn` knows).
- **v181:** start-up about twice as fast on phones (2.9 s to 1.7 s first visit, 2.2 s to 1.1 s return visits, 4x slowed CPU). The old base page's edit mode re-wired every editable element after each practice card was drawn; edit mode has no button any more, so that pass now skips itself when there are no stored edits (`build_v2.py`). Splitting the page into separate cached files was measured too and gave nothing (return visits already get a 304), so it wasn't done. CI actions moved to Node 24 versions, with read-only permissions.
- **v182:** installable app and offline use. `public/manifest.webmanifest` and `public/icons/` (owl, plus a full-bleed maskable icon). The service worker is built from `v2/sw.js` into `public/sw.js` with a new version per build: pages always come from the network first (offline: the saved app shell), `/assets/*` cache-first (content-named), never `/api` or `/auth`. Kill switch: `DP_SW_ON = false` in `41_pwa.js`, then deploy. Test browsers skip the worker (`navigator.webdriver`); `tests/smoke_pwa.js` turns it on and checks offline Docs and cheat sheets for a signed-in user. Settings has an App section with an Install button when the browser offers one. The page-view ping no longer throws when offline.
- **v184:** the Linux path at `/linux`. 10 stages (objectives, concept lessons, lesson order, guided examples, exercises, mini-project, troubleshooting challenge, final task, checklist), 119 command lessons (what, why, syntax, every flag, arguments, examples with output, mistakes, related, scenarios, safety, practice task, plus level / memorize / frequency / builtin vs external / availability with Debian and RHEL package names / privileges / risk), 24 combinations, 12 nine-step troubleshooting scenarios, 22 comparisons. Content in `dev/learn/lx_*.py`; the build validates every field and every link (related commands, Docs chapters, challenge missions) and writes `public/assets/linux.<hash>.json` (loaded on demand, cached, precached by the service worker), a small index in the page (`DP.linux`, for site search and the reference grid) and `lib/linux_index.js` (titles for link previews in `page_meta.js`, plus sitemap URLs). Practice lab: `public/linux-lab/setup.sh` makes `~/linux-lab` (fake logs, configs, scripts; no sudo, refuses an existing folder, identical every run). Examples marked 'lab' are run for real by `tests/smoke_linux_lab.js` in fresh copies of the lab; after changing a lab example or `setup.sh`, run `node tests/smoke_linux_lab.js --update`, read the diff of `lx_lab_outputs.json`, rebuild. UI test: `tests/smoke_linux.js`. Progress key `fn-linux-v1` (merge: newest per item); +2 XP per practice item, +20 per completed stage checklist. Also fixed: the v178 title rewrite in `_middleware.js` replaced the home loop's SVG `<title>`s too (now `head > title` only).
- **v183:** certificates. A 10-question test per topic drawn from a server-only bank of 16 (`dev/learn/cert_bank.py`), options shuffled, 8 to pass, 15 minutes, one try per topic a day (an abandoned test counts). A pass issues a certificate (+50 XP) with a public page `/cert/<id>` and an "Add to LinkedIn" link; a fail lists the chapters to read. Needs the v183 SQL in SETUP-ACCOUNTS.md; until then the page says it isn't switched on. Tests: `api/certs_test.mjs` (in `npm run test:api`) and `tests/smoke_certs.js`. Privacy policy and help center mention it. To change the rules (questions per test, pass mark, minutes, retry hours), edit the constants at the bottom of `cert_bank.py`.
- **v185 (on branch, not shipped yet):** the whole site is open to everyone for now. `DP_OPEN_TO_ALL = true` in `21_gate.js` takes every learning page (Docs, cheat sheets, courses and videos, exam, essay, challenges, interview prep, certificates page, Linux path) out of `DP_GATED`, so guests use them fully, with no preview mode or sign-up wall; site search works for guests too. Still need an account: profile, settings, notes, the dashboard, and actually taking a certificate test (the button opens sign up). Guests' XP and progress stay in their browser until they sign up (the existing sign-in merge keeps it). `OPEN_TO_ALL` in `functions/docs/[[path]].js` marks every chapter as free for search engines; keep the two flags in step. The guest tour's last two steps say everything is open. To bring the wall back, set both to false and rebuild.
- **Still pending (owner's dashboard steps):**
  - Run the v169 and v183 SQL in the D1 console (SETUP-ACCOUNTS.md) if not done yet.
  - Google Auth Platform → Branding: app name "Stackwise" plus the icon from `dev/brand`.
  - GitHub OAuth app: same name and icon.
- **Ideas on the table:** side ads that don't get in the way of studying (preview only, owner-only toggle), growing beyond DevOps under the Stackwise name.
