// Checks that pen edits can be exported on the real site and that a published
// edits.json shows those edits in every browser.
const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');

let edits = null; // what /edits.json returns (null = 404)
const html = fs.readFileSync(path.resolve(__dirname, 'devops-practice-site.html'));
const server = http.createServer((req, res) => {
  if (req.url === '/' || req.url.startsWith('/index.html') || !/\.[a-z]+(\?|$)/i.test(req.url)) { res.writeHead(200, {'Content-Type': 'text/html'}); return res.end(html); }
  if (req.url.startsWith('/edits.json')) {
    if (!edits) { res.writeHead(404); return res.end(); }
    res.writeHead(200, {'Content-Type': 'application/json'}); return res.end(JSON.stringify(edits));
  }
  res.writeHead(404); res.end();
});

(async () => {
  await new Promise(r => server.listen(0, r));
  const base = 'http://127.0.0.1:' + server.address().port + '/';
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const errors = [];
  let failures = [];
  function check(name, cond) { if (!cond) failures.push(name); console.log((cond ? 'PASS' : 'FAIL') + ' - ' + name); }

  // ---- Browser A: make a pen edit, export it ----
  const ctxA = await browser.newContext({ acceptDownloads: true, viewport: { width: 1200, height: 900 } });
  const a = await ctxA.newPage();
  a.on('pageerror', e => errors.push(e.message));
  await a.goto(base); await a.waitForTimeout(400);
  await a.click('.site-footer [data-go="exam"]'); await a.waitForTimeout(200);
  check('exam title starts as the built-in text', (await a.locator('#exam h2').textContent()) === 'Exam');
  await a.evaluate(() => document.getElementById('editModeToggle').click()); await a.waitForTimeout(150);
  await a.locator('#exam h2').click();
  await a.keyboard.press('Control+A');
  await a.keyboard.type('My DevOps home');
  await a.keyboard.press('Enter');
  await a.waitForTimeout(200);
  check('export button is enabled on the real site', await a.locator('#editModeExportBtn').isEnabled());
  const [dl] = await Promise.all([a.waitForEvent('download'), a.click('#editModeExportBtn')]);
  check('download is called edits.json', dl.suggestedFilename() === 'edits.json');
  const exported = JSON.parse(fs.readFileSync(await dl.path(), 'utf8'));
  check('export contains the edit', exported['i18n:exam_title'] === 'My DevOps home');
  await ctxA.close();

  // ---- Browser B (a different device): nothing yet, then edits.json is published ----
  const ctxB = await browser.newContext({ viewport: { width: 1200, height: 900 } });
  let b = await ctxB.newPage();
  b.on('pageerror', e => errors.push(e.message));
  await b.goto(base); await b.waitForTimeout(400);
  await b.click('.site-footer [data-go="exam"]'); await b.waitForTimeout(150);
  check('other device does not see the edit before it is published', (await b.locator('#exam h2').textContent()) === 'Exam');
  edits = exported;
  await b.reload(); await b.waitForTimeout(500);
  await b.click('.site-footer [data-go="exam"]'); await b.waitForTimeout(150);
  check('other device sees the edit once edits.json is published', (await b.locator('#exam h2').textContent()) === 'My DevOps home');

  // a Learn chapter edit published site-wide shows on a freshly rendered page too
  const learnId = await b.evaluate(() => { const el = document.querySelector('#learn [data-edit-id^="learn:"]'); return el && el.getAttribute('data-edit-id'); });
  if (learnId) {
    edits[learnId] = '<p>Published chapter text</p>';
    await b.reload(); await b.waitForTimeout(500);
    await b.click('#resourcesNavLink').then(() => b.click('.mega-side-item[data-mega-tab="docs"]')).then(() => b.click('#megaExplore-docs')); await b.waitForTimeout(250);
    check('published Learn edit shows on the Learn page', (await b.locator('[data-edit-id="' + learnId + '"]').innerHTML()) === '<p>Published chapter text</p>');
  }

  // this browser's own newer edit wins over the published one
  await b.click('.site-footer [data-go="exam"]'); await b.waitForTimeout(150);
  await b.evaluate(() => document.getElementById('editModeToggle').click()); await b.waitForTimeout(150);
  await b.locator('#exam h2').click();
  await b.keyboard.press('Control+A');
  await b.keyboard.type('Phone version');
  await b.keyboard.press('Enter');
  await b.waitForTimeout(200);
  await b.evaluate(() => document.getElementById('editModeToggle').click()); await b.waitForTimeout(150);
  await b.reload(); await b.waitForTimeout(500);
  await b.click('.site-footer [data-go="exam"]'); await b.waitForTimeout(150);
  check('this browser\'s own edit wins over the published one', (await b.locator('#exam h2').textContent()) === 'Phone version');
  await ctxB.close();

  // ---- no edits.json at all: still fine ----
  edits = null;
  const ctxC = await browser.newContext();
  const c = await ctxC.newPage();
  c.on('pageerror', e => errors.push(e.message));
  await c.goto(base); await c.waitForTimeout(400);
  check('no edits.json: built-in text, no errors', (await c.locator('#exam h2').textContent()) === 'Exam');
  await ctxC.close();

  console.log('Errors:', errors);
  await browser.close();
  server.close();
  if (failures.length || errors.length) { console.log('\nFAILURES:', failures.join(', ')); process.exit(1); }
  console.log('\nAll checks passed.');
})();
