# dev/ (not deployed)

Source files Claude uses to build `public/index.html`. Cloudflare only serves `public/`, so nothing here goes live.

- `content/`: video chapter data (`videos.json`), the video-test questions (`q_*.json`), command drills (`drills.json`), essay prompts and sample answers (`essays.json`), plus `validate.py` for the questions.
- `v2/`: the app layer added in v118 (CSS, page markup, JS in `js/`, and `build_v2.py`, which applies it to the v117 base page).
- `learn/`: the Docs chapter sources and the cheat sheet builder.
- `tests/`: Playwright smoke tests.
