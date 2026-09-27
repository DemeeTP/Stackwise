// Learn v2 migration: old Learn pen-edits are moved to a backup key once, other edits are kept.
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const url = 'file://' + path.resolve(__dirname, 'devops-practice-site.html');
  let failures = [];
  const check = (n, c) => { if (!c) failures.push(n); console.log((c ? 'PASS' : 'FAIL') + ' - ' + n); };

  await page.goto(url);
  await page.evaluate(() => {
    localStorage.clear();
    localStorage.setItem('fn-content-overrides', JSON.stringify({
      'learn:Linux:0:body': '<p>OLD LEARN TEXT</p>',
      'cs:something': 'keep me'
    }));
  });
  const key = await page.evaluate(() => typeof CONTENT_OVERRIDES_KEY !== 'undefined' ? CONTENT_OVERRIDES_KEY : null);
  if (key && key !== 'fn-content-overrides') {
    await page.evaluate(k => {
      localStorage.setItem(k, localStorage.getItem('fn-content-overrides'));
      localStorage.removeItem('fn-content-overrides');
    }, key);
  }
  await page.reload();
  await page.waitForTimeout(400);
  const st = await page.evaluate(k => ({
    ver: localStorage.getItem('fn-learn-content-version'),
    backup: localStorage.getItem('fn-content-overrides-learn-v1-backup'),
    cur: localStorage.getItem(k)
  }), key || 'fn-content-overrides');
  check('content version set to 3', st.ver === '3');
  check('old learn edit backed up', !!st.backup && st.backup.indexOf('OLD LEARN TEXT') > -1);
  check('old learn edit removed from live overrides', !!st.cur && st.cur.indexOf('OLD LEARN TEXT') === -1);
  check('non-learn edits kept', !!st.cur && st.cur.indexOf('keep me') > -1);

  await page.click('#resourcesNavLink').then(() => page.click('.mega-side-item[data-mega-tab="docs"]')).then(() => page.click('#megaExplore-docs'));
  await page.waitForTimeout(200);
  const txt = await page.locator('#learnContent').innerText();
  check('Learn shows new content, not the old override', txt.indexOf('OLD LEARN TEXT') === -1 && txt.length > 500);

  // a Learn edit made after migration survives reloads (migration runs only once)
  await page.evaluate(k => {
    const o = JSON.parse(localStorage.getItem(k) || '{}');
    o['learn:Linux:0:body'] = '<p>NEW EDIT</p>';
    localStorage.setItem(k, JSON.stringify(o));
  }, key || 'fn-content-overrides');
  await page.reload();
  await page.waitForTimeout(300);
  const after = await page.evaluate(k => localStorage.getItem(k), key || 'fn-content-overrides');
  check('post-migration learn edit is not wiped on next load', after.indexOf('NEW EDIT') > -1);

  console.log('Errors:', errors);
  check('no page errors', errors.length === 0);
  await browser.close();
  if (failures.length) { console.log('\nFAILURES:', failures.join(', ')); process.exit(1); }
  console.log('\nAll checks passed.');
})();
