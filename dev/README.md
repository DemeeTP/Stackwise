# dev/ (not deployed)

Source files Claude uses to build `public/index.html`. Cloudflare only serves `public/`, so nothing here goes live.

- `content/`: video chapter data (`videos.json`), the video-test questions (`q_*.json`), command drills (`drills.json`), essay prompts and sample answers (`essays.json`), plus `validate.py` for the questions.
- `v2/`: the app layer added in v118 (CSS, page markup, JS in `js/`, and `build_v2.py`, which applies it to the v117 base page).
- `learn/`: the Docs chapter sources and the cheat sheet builder.
- `tests/`: Playwright smoke tests.

## v119 notes
- New Docs chapters live in `learn/new_<topic>.py` (`NEW_CHAPTERS`); `build.py` appends them after each topic's `CHAPTERS`, so older chapter numbers never shift.
- `v2/build_v2.py` now also splices the Docs chapters in, so one build produces the whole page.
- JS modules: `11_watch.js` (in-site YouTube player + progress), `12_router.js` (real URLs), `13_exam_ui.js` (exam page), `14_settings.js` (settings scroll-spy + drawn avatars). Init moved to `99_init.js`; `11_init.js` is now an empty placeholder and can be deleted.
- `content/channels.json` maps channel names to YouTube channel URLs for the Subscribe button.
- Real URLs rely on Cloudflare Pages' single-page-app fallback, which only applies while `public/` has no `404.html`.

## v120 notes
- New Cloud topic (8 topics now). Docs: `learn/topic_cloud.py` assembles the chapters: chapter 2 ("Cloud computing & AWS") moved out of DevOps, the rest live in `learn/cloud_parts.py` (not named `new_cloud.py` on purpose, so `build.py` doesn't append them twice).
- `learn/build.py` now also rebuilds the cheat sheets (`cheats.py`), so one `v2/build_v2.py` run builds everything.
- Pen edits, read ticks and the open chapter for DevOps are migrated in the page (LEARN_CONTENT_VERSION 4).
- `content/udemy.tsv` is the course data pulled from Udemy's public course API (slug, title, instructor, minutes).
