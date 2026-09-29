// v138: owner dashboard at /admin (local Pages server + D1). Admin = ADMIN_EMAILS (admin@example.test locally).
const { chromium } = require('playwright');
const B = require('./_paths').BASE;
const S = process.env.SHOTS || '';
let fails = 0; const check = (name, ok) => { console.log((ok ? 'ok   ' : 'FAIL ') + name); if (!ok) fails++; };
(async () => {
  const br = await chromium.launch();
  const errors = [];
  const mk = async (vp) => { const c = await br.newContext({ viewport: vp || { width: 1440, height: 1000 } }); const p = await c.newPage(); p.on('pageerror', e => errors.push(e.message)); return p; };

  // guest: wall (and leaves two support messages to work with)
  const g = await mk();
  await g.goto(B + '/help'); await g.waitForTimeout(800);
  for (const n of [1, 2]) await g.evaluate(n => fetch('/api/feedback', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({email: 'guest' + n + '@mail.test', topic: 'bug', message: 'Test message number ' + n + ' from the dashboard test.', page: '/watch'})}), n);
  await g.goto(B + '/admin'); await g.waitForTimeout(2500);
  check('guest at /admin gets the sign-in dropdown', await g.locator('#signinDrop').isVisible());
  check('guest never sees the dashboard', !(await g.locator('#admin').isVisible()));

  // normal user: menu item hidden, page refuses
  const u = await mk();
  await u.goto(B + '/auth/dev?user=bob&next=/admin'); await u.waitForTimeout(3000);
  check('non-admin: no Dashboard in the menu', await u.locator('#menuAdmin').evaluate(e => e.hidden));
  check('non-admin: page says admins only', (await u.locator('#admRoot').innerText()).includes('only for site admins'));

  // admin
  const a = await mk();
  await a.goto(B + '/auth/dev?user=demee&email=admin@example.test&next=/'); await a.waitForTimeout(3000);
  await a.evaluate(() => fetch('/bookmarks.json').then(r => r.json()).then(d => {
    const m = d.items.map(i => (i.url.match(/v=([\w-]{11})/) || [])[1]).filter(Boolean)[0];
    return fetch('/api/reviews', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({item: 'yt:' + m, stars: 5, body: 'Great one.'})});
  }));
  check('admin: Dashboard in the menu', !(await a.locator('#menuAdmin').evaluate(e => e.hidden)));
  await a.keyboard.press('Escape'); await a.waitForTimeout(300);   // a brand-new account gets a welcome window first
  await a.click('#profileBtn'); await a.click('#menuAdmin'); await a.waitForTimeout(2000);
  check('menu opens /admin', new URL(a.url()).pathname === '/admin');
  check('6 KPI cards', await a.locator('.adm-kpi').count() === 6);
  const kpi = await a.locator('.adm-kpi-users b').innerText();
  check('total users shown (' + kpi + ')', Number(kpi.replace(/\D/g, '')) >= 2);
  check('30 day columns', await a.locator('#admChart .adm-col').count() === 30);
  await a.click('[data-adm-range="7"]'); check('7d range', await a.locator('#admChart .adm-col').count() === 7);
  await a.click('[data-adm-range="365"]'); check('1y = 52 weeks', await a.locator('#admChart .adm-col').count() === 52);
  await a.click('[data-adm-mode="total"]'); check('total mode draws a line', await a.locator('.adm-area .adm-line').count() === 1);
  await a.click('[data-adm-range="30"]');
  await a.locator('#admChart .adm-col').last().hover(); await a.waitForTimeout(100);
  check('tooltip on hover', /users/.test(await a.locator('#admTip').innerText()) && await a.locator('#admTip').isVisible());
  await a.click('[data-adm-mode="new"]');
  const rows = await a.locator('.adm-table tbody tr').count();
  check('users table has rows (' + rows + ')', rows >= 2);
  await a.fill('#admUserQ', 'bob'); await a.waitForTimeout(100);
  check('search filters users', await a.locator('.adm-table tbody tr').count() === 1 && (await a.locator('.adm-table tbody').innerText()).includes('bob'));
  check('search input keeps focus', await a.evaluate(() => document.activeElement && document.activeElement.id === 'admUserQ'));
  await a.fill('#admUserQ', ''); await a.click('[data-adm-sort="xp"]');
  check('sort by XP', (await a.locator('[data-adm-sort="xp"]').getAttribute('class')).includes('on'));
  // messages
  const open0 = await a.locator('.adm-msg').count();
  check('open messages listed (' + open0 + ')', open0 >= 1);
  await a.locator('[data-adm-handle]').first().click(); await a.waitForTimeout(600);
  check('mark done removes it from Open', await a.locator('.adm-msg').count() === open0 - 1);
  await a.click('[data-adm-fb="handled"]'); check('shows under Done', await a.locator('.adm-msg.done').count() >= 1);
  await a.click('[data-adm-fb="all"]');
  const all0 = await a.locator('.adm-msg').count();
  await a.locator('[data-adm-delfb]').last().click();
  check('delete asks first', (await a.locator('[data-adm-delfb]').last().innerText()).includes('for good'));
  await a.locator('[data-adm-delfb]').last().click(); await a.waitForTimeout(700);
  check('delete removes it', await a.locator('.adm-msg').count() === all0 - 1);
  // reviews
  check('reviews listed', await a.locator('.adm-rev').count() >= 1);
  // persisted on the server
  await a.reload(); await a.waitForTimeout(2500);
  await a.click('[data-adm-fb="all"]');
  check('changes saved on the server', await a.locator('.adm-msg').count() === all0 - 1 && await a.locator('.adm-msg.done').count() >= 1);
  // CSV
  const [dl] = await Promise.all([a.waitForEvent('download'), a.click('#admExport')]);
  const csv = require('fs').readFileSync(await dl.path(), 'utf8');
  check('CSV export has header + rows', csv.includes('username,name,email') && csv.split('\n').length > 2);
  if (S) {
    await a.evaluate(() => window.scrollTo(0, 0)); await a.screenshot({ path: S + 'adm_light.png', fullPage: true });
    await a.evaluate(() => { document.documentElement.setAttribute('data-theme', 'dark'); }); await a.waitForTimeout(300);
    await a.screenshot({ path: S + 'adm_dark.png', fullPage: true });
  }
  // phone width: no sideways page scroll
  const m = await mk({ width: 390, height: 850 });
  await m.goto(B + '/auth/dev?user=demee&email=admin@example.test&next=/admin'); await m.waitForTimeout(3000);
  check('phone: no horizontal page scroll', await m.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
  if (S) await m.screenshot({ path: S + 'adm_phone.png', fullPage: true });
  check('no page errors', errors.length === 0); if (errors.length) console.log(errors);
  await br.close();
  console.log(fails ? fails + ' FAILED' : 'all passed');
  process.exit(fails ? 1 : 0);
})();
