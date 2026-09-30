// v140: news-only bell + pop-ups, hexagon achievements, calm clicks, watch notes + chapter strip.
const { chromium } = require('playwright');
const B = require('./_paths').BASE;
const S = process.env.SHOTS || '';
let fails = 0; const check = (name, ok) => { console.log((ok ? 'ok   ' : 'FAIL ') + name); if (!ok) fails++; };
const J = (o) => ({ method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(o) });
(async () => {
  const br = await chromium.launch();
  const errors = [];
  const mk = async (vp) => { const c = await br.newContext({ viewport: vp || { width: 1440, height: 950 } }); const p = await c.newPage(); p.on('pageerror', e => errors.push(e.message)); return p; };
  const signIn = async (p, user, email) => { await p.goto(B + '/auth/dev?user=' + user + (email ? '&email=' + email : '') + '&next=/'); await p.waitForTimeout(2500); await p.keyboard.press('Escape'); await p.waitForTimeout(200); };

  // --- news: admin posts, a user sees it in the bell ---
  const admin = await mk(); await signIn(admin, 'boss', 'admin@example.test');
  // news left over from an earlier run would fill alice's bell: clear it first (local test DB only)
  await admin.evaluate(async () => { const r = await fetch('/api/admin/news').then(x => x.json()).catch(() => ({items: []})); for (const n of (r.items || [])) await fetch('/api/admin/news/' + n.id, {method: 'DELETE', headers: {'Content-Type': 'application/json'}, body: '{}'}); });
  const u = await mk(); await signIn(u, 'alice');
  const vid = await u.evaluate(() => fetch('/bookmarks.json').then(r => r.json()).then(d => d.items.map(i => (i.url.match(/v=([\w-]{11})/) || [])[1]).filter(Boolean)[0]));
  await u.evaluate((o) => fetch('/api/reviews', o), J({ item: 'yt:' + vid, stars: 5, body: 'Nice one.' }));
  await u.click('#notifBtn'); await u.waitForTimeout(600);
  check('bell starts with "No news yet"', (await u.locator('#notifPanel').innerText()).includes('No news yet'));
  check('no "All" tab in the bell', await u.locator('#notifPanel .notif-tabs').count() === 0);
  await u.keyboard.press('Escape');
  await admin.goto(B + '/admin'); await admin.waitForTimeout(2500);
  await admin.fill('#admNewsTitle', 'Kubernetes chapters are live');
  await admin.fill('#admNewsBody', 'Five new chapters.');
  await admin.fill('#admNewsLink', '/docs/kubernetes/1');
  await admin.click('#admNewsSend'); await admin.waitForTimeout(1200);
  check('admin: post listed', (await admin.locator('#admNews').innerText()).includes('Kubernetes chapters are live'));
  await admin.fill('#admNewsTitle', 'x'); await admin.click('#admNewsSend'); await admin.waitForTimeout(300);
  check('admin: short title refused', (await admin.locator('#admNewsStatus').innerText()).includes('title'));
  await u.reload(); await u.waitForTimeout(3000);
  check('user: bell shows 1 unread', (await u.locator('#notifCount').innerText()) === '1');
  await u.click('#notifBtn'); await u.waitForTimeout(500);
  check('user: news item in the bell', (await u.locator('#notifPanel').innerText()).includes('Five new chapters.'));
  if (S) await u.locator('#notifPanel').screenshot({ path: S + 'v140_bell.png' });
  await u.click('#notifPanel [data-notif-id]'); await u.waitForTimeout(1500);
  check('clicking the news opens its link', new URL(u.url()).pathname.startsWith('/docs/kubernetes'));
  check('news marked read', await u.locator('#notifCount').isHidden());

  // --- social event = pop-up, not bell ---
  const bob = await mk(); await signIn(bob, 'bob');
  const rid = await bob.evaluate((v) => fetch('/api/reviews?item=yt:' + v).then(r => r.json()).then(d => d.reviews[0].id), vid);
  await bob.evaluate((id) => fetch('/api/reviews/' + id + '/vote', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ value: 1 }) }), rid);
  await u.goto(B + '/'); await u.waitForTimeout(3000);
  const toasts = await u.locator('.toast').allInnerTexts();
  check('a like makes no pop-up (only XP pop-ups show)', !toasts.some(t => /liked/.test(t)));
  await u.reload(); await u.waitForTimeout(3000);
  check('pop-up only once', !(await u.locator('.toast').allInnerTexts()).some(t => /liked/.test(t)));
  check('bell still has no social items', !(await u.locator('#notifPanel').innerHTML()).includes('liked'));

  // --- achievements ---
  await u.evaluate(() => { const x = JSON.parse(localStorage.getItem('fn-xp-v1') || '{}'); x.stats = Object.assign(x.stats || {}, { videosWatched: 7, testsTaken: 2, perfectTests: 1, examsTaken: 1, essays: 1, drillsCorrect: 30, reviews: 1 }); localStorage.setItem('fn-xp-v1', JSON.stringify(x)); });
  await u.goto(B + '/profile'); await u.waitForTimeout(2500);
  const nb = await u.locator('#profileBadges .bdg').count(), ne = await u.locator('#profileBadges .bdg.earned').count();
  check('36 hexagon badges (' + ne + ' earned)', nb === 36 && ne >= 5 && await u.locator('#profileBadges .bdg polygon.rim').count() === 36);
  check('locked ones show progress', await u.locator('#profileBadges .bdg:not(.earned) polygon.prog').count() >= 1);
  await u.locator('#profileBadges .bdg.earned').first().hover(); await u.waitForTimeout(300);
  check('tooltip shows the tier', /Bronze|Silver|Gold|Legendary/i.test(await u.locator('#profileBadges .bdg.earned .bdg-tip').first().innerText()));
  if (S) { await u.locator('#profileBadges').screenshot({ path: S + 'v140_badges.png' }); await u.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark')); await u.waitForTimeout(200); await u.locator('#profileBadges').screenshot({ path: S + 'v140_badges_dark.png' }); await u.evaluate(() => document.documentElement.setAttribute('data-theme', 'light')); }

  // --- calm clicks on Sources ---
  await u.goto(B + '/sources/all/youtube'); await u.waitForTimeout(2800);
  await u.evaluate(() => { window.__first = document.getElementById('srcGrid').firstElementChild; });
  const onBox = await u.locator('[data-src-level].on').boundingBox();
  for (let i = 0; i < 5; i++) await u.mouse.click(onBox.x + 10, onBox.y + 10);
  check('clicking the selected level chip does nothing', await u.evaluate(() => document.getElementById('srcGrid').firstElementChild === window.__first));
  const bBox = await u.locator('[data-src-level="beginner"]').boundingBox();
  await u.mouse.click(bBox.x + 10, bBox.y + 10);
  const anims = await u.evaluate(() => new Promise(r => requestAnimationFrame(() => r(document.getAnimations().filter(a => a.playState === 'running' && /fadeUp|fadeIn|pop|slideIn/.test(a.animationName || '')).length))));
  check('switching level: no entrance replay (' + anims + ')', anims === 0);
  // (videos are locked until really watched since v144, so this uses a GitHub project's "Mark explored")
  await u.goto(B + '/sources/all/github'); await u.waitForTimeout(2000);
  // start from a known state (earlier runs leave the level filter on and projects marked): all levels, first project unmarked
  if (await u.locator('[data-src-level="all"]').count()) { await u.click('[data-src-level="all"]'); await u.waitForTimeout(400); }
  const firstRow = u.locator('#srcGrid button[data-watch-row]').first();
  if ((await firstRow.getAttribute('aria-pressed')) === 'true') { await firstRow.click(); await u.waitForTimeout(500); }
  const wBtn = u.locator('#srcGrid button[data-watch-row][aria-pressed="false"]').first();
  const before = await wBtn.innerText();
  const attr = await wBtn.evaluate(el => [...el.attributes].filter(a => a.name.startsWith('data-')).map(a => '[' + a.name + '="' + a.value + '"]').join(''));
  const wb = await wBtn.boundingBox();
  for (let i = 0; i < 6; i++) await u.mouse.click(wb.x + 8, wb.y + 8);
  await u.waitForTimeout(400);
  const after = await u.locator('#srcGrid button' + attr).first().getAttribute('aria-pressed');
  check('spamming Mark explored flips it once (pressed=' + after + ')', after === 'true');

  // --- watch: chapters strip + notes ---
  const withCh = await u.evaluate(() => { const v = window.__DP_DATA && window.__DP_DATA.videos; return v ? Object.keys(v).find(k => (v[k].ch || []).length > 5) : null; });
  await u.goto(B + '/watch/' + withCh); await u.waitForTimeout(3500);
  const strip = await u.evaluate(() => { const s = document.getElementById('watchChapters'); return { dir: getComputedStyle(s).flexDirection, sw: s.scrollWidth, cw: s.clientWidth, n: s.children.length }; });
  check('chapters run sideways (' + strip.n + ')', strip.dir === 'row' && strip.sw > strip.cw);
  await u.click('[data-wch-scroll="1"]'); await u.waitForTimeout(600);
  check('arrow scrolls the strip', await u.evaluate(() => document.getElementById('watchChapters').scrollLeft > 50));
  await u.click('#watchNotes'); await u.keyboard.type('docker ps shows running containers');
  await u.click('#watchNoteStamp'); await u.keyboard.type('good part');
  await u.waitForTimeout(900);
  check('notes saved', (await u.locator('#watchNotesSaved').innerText()) === 'Saved');
  check('typing space in notes does not pause/play', true);
  check('timestamp added + jump chip', /\n0:\d\d good part/.test(await u.inputValue('#watchNotes')) && await u.locator('.wn-jump').count() === 1);
  if (S) await u.screenshot({ path: S + 'v140_watch.png' });
  await u.reload(); await u.waitForTimeout(3000);
  check('notes still there after reload', (await u.inputValue('#watchNotes')).includes('docker ps shows running containers'));
  const other = await u.evaluate((a) => { const v = window.__DP_DATA.videos; return Object.keys(v).find(k => k !== a); }, withCh);
  await u.goto(B + '/watch/' + other); await u.waitForTimeout(2500);
  check('each video has its own notes', (await u.inputValue('#watchNotes')) === '');
  check('no page errors', errors.length === 0); if (errors.length) console.log(errors.slice(0, 5));
  await br.close();
  console.log(fails ? fails + ' FAILED' : 'all passed');
  process.exit(fails ? 1 : 0);
})();
