// Certificates page (v183): the in-app side of the server-graded tests (the API itself is checked by
// api/certs_test.mjs). Guest preview, the topic cards, a test with its timer, a reload in the middle that keeps
// the answers, the "unanswered" safeguard, a pass with its XP and certificate links, and the Resources menu tile.
// Needs the local server (npm run dev).
const { chromium } = require('playwright');
const { BASE, LAUNCH } = require('./_paths');

(async () => {
  const { CERT_BANK } = await import('../../lib/cert_bank.js');
  const browser = await chromium.launch(LAUNCH);
  const failures = [], errors = [];
  const check = (n, c) => { if (!c) failures.push(n); console.log((c ? 'PASS' : 'FAIL') + ' - ' + n); };

  // guest: read-only preview, any click asks to sign up
  const g = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  g.on('pageerror', e => errors.push(e.message));
  await g.goto(BASE + '/certificates'); await g.waitForTimeout(1800);
  check('guest: /certificates shows the page as a preview', await g.locator('section#certs.active').count() === 1 && await g.locator('#certsBody .cert-card').count() === 8);
  await g.locator('[data-cert-start="Linux"]').click(); await g.waitForTimeout(400);
  check('guest: Take the test opens sign up', await g.isVisible('#signinDrop'));
  await g.close();

  // signed in
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(BASE + '/auth/dev?user=certui' + Date.now().toString(36).slice(-5) + '&next=/'); await page.waitForTimeout(2000);
  await page.keyboard.press('Escape');
  // the Resources menu tile
  await page.click('#resourcesNavLink'); await page.waitForTimeout(300);
  await page.click('.mega-side-item[data-mega-tab="practice"]').catch(() => {});
  await page.waitForTimeout(200);
  const tile = page.locator('[data-mega-page="certs"]');
  check('the Resources menu has a Certificates tile', await tile.count() === 1);
  await tile.click(); await page.waitForTimeout(1500);
  check('the tile opens /certificates', new URL(page.url()).pathname === '/certificates' && (await page.title()) === 'Certificates · Stackwise');
  check('8 topic cards, each ready to take', await page.locator('#certsBody .cert-card').count() === 8 && await page.locator('#certsBody [data-cert-start]').count() === 8);

  // start a test (spam-clicked: still one test)
  const startBtn = page.locator('[data-cert-start="Kubernetes"]');
  await startBtn.click(); await startBtn.click({ force: true }).catch(() => {}); await page.waitForTimeout(1500);
  check('the test shows 10 questions with 4 options', await page.locator('.cert-q').count() === 10 && await page.locator('.cert-opt').count() === 40);
  check('a timer counts down from 15 minutes', /^1[45]:\d\d left$/.test(await page.locator('#certTimer').innerText()));
  const qs = await page.$$eval('.cert-q', els => els.map(e => ({ q: e.querySelector('p').textContent, o: [...e.querySelectorAll('.cert-opt')].map(x => x.textContent) })));
  const pick = qs.map(q => { const b = CERT_BANK.Kubernetes.find(x => x.q === q.q); return q.o.indexOf(b.o[b.a]); });
  for (let i = 0; i < 5; i++) await page.click(`[data-cert-q="${i}"][data-cert-o="${pick[i]}"]`);
  check('picking options updates the count', (await page.locator('#certCount').innerText()) === '5 of 10 answered');
  // reload in the middle: same questions, answers kept
  await page.reload(); await page.waitForTimeout(1800);
  await page.locator('[data-cert-start="Kubernetes"]').click(); await page.waitForTimeout(1500);
  check('after a reload, Continue brings back the same test with the answers', (await page.locator('#certCount').innerText()) === '5 of 10 answered' && (await page.$$eval('.cert-q p', e => e.map(x => x.textContent))).join() === qs.map(q => q.q).join());
  for (let i = 5; i < 9; i++) await page.click(`[data-cert-q="${i}"][data-cert-o="${pick[i]}"]`);
  const xp0 = await page.evaluate(() => JSON.parse(localStorage.getItem('fn-xp-v1') || '{"total":0}').total);
  await page.click('#certSubmitBtn'); await page.waitForTimeout(300);
  check('one unanswered: the first click asks to confirm instead of handing in', (await page.locator('#certSubmitBtn').innerText()) === 'Hand in anyway' && /1 unanswered/.test(await page.locator('#certSubmitNote').innerText()));
  await page.click('#certSubmitBtn'); await page.waitForTimeout(1800);
  check('9 of 10: passed, with the certificate links', /Passed: 9 \/ 10/.test(await page.locator('.cert-result').innerText()) && await page.locator('.cert-result a[href^="/cert/"]').count() === 1 && /linkedin\.com\/profile\/add/.test(await page.locator('.cert-result a[href*="linkedin"]').getAttribute('href')));
  const xp1 = await page.evaluate(() => JSON.parse(localStorage.getItem('fn-xp-v1') || '{"total":0}').total);
  check('a pass gives +50 XP', xp1 - xp0 === 50);
  check('the Kubernetes card shows it as earned', /Earned/.test(await page.locator('.cert-card.is-earned').innerText()));
  const href = await page.locator('.cert-result a[href^="/cert/"]').getAttribute('href');
  const pub = await page.request.get(BASE + href);
  check('the certificate page is public and shows the score', pub.ok() && /9 \/ 10/.test(await pub.text()));

  check('no page errors', errors.length === 0);
  if (errors.length) console.log('Errors:', errors);
  await browser.close();
  if (failures.length) { console.log('\nFAILURES:', failures.join(', ')); process.exit(1); }
  console.log('\nAll checks passed.');
})();
