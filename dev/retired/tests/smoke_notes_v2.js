const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => { window.claude = { use: async () => ({ text: 'noop' }) }; });

  await page.goto('file:///home/claude/work/devops-practice-site.html');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForTimeout(400);

  await page.click('#resourcesNavLink').then(() => page.click('.mega-side-item[data-mega-tab="docs"]')).then(() => page.click('#megaExplore-docs'));
  await page.waitForTimeout(300);

  // ---- Layout: notes should now fill the leftover space (grid col), not float with a gap ----
  const notesBox = await page.locator('.learn-notes').boundingBox();
  const contentBox = await page.locator('.learn-content').boundingBox();
  const notesPosition = await page.locator('.learn-notes').evaluate(el => getComputedStyle(el).position);
  console.log('--- layout (1600px wide) ---');
  console.log('notes position (expect sticky):', notesPosition);
  console.log('notes box:', notesBox);
  console.log('content box:', contentBox);
  const gap = notesBox.x - (contentBox.x + contentBox.width);
  console.log('gap between content right edge and notes left edge (expect small, ~28-40px, not a huge empty gutter):', gap);
  console.log('notes right edge lines up with the 1400px page column (like every other page):', Math.abs((notesBox.x + notesBox.width) - (1600 - (1600 - 1400) / 2 - 64)) < 4);

  // ---- Topic label + placeholder ----
  const topicLabel = await page.locator('#learnNotesTopic').textContent();
  console.log('--- per-topic notes ---');
  console.log('topic label (expect "· Linux"):', topicLabel);
  const placeholder = await page.locator('#learnNotesTextarea').getAttribute('placeholder');
  console.log('placeholder mentions Linux:', placeholder.includes('Linux'));

  // ---- Storage key format ----
  await page.fill('#learnNotesTextarea', 'linux note test');
  await page.waitForTimeout(600);
  const linuxKeyVal = await page.evaluate(() => localStorage.getItem('fn-learn-notes-Linux'));
  const oldSharedKeyVal = await page.evaluate(() => localStorage.getItem('fn-learn-notes'));
  console.log('new per-topic key fn-learn-notes-Linux holds text:', linuxKeyVal);
  console.log('old shared key fn-learn-notes unused (expect null):', oldSharedKeyVal);

  // ---- Reload persistence under new key ----
  await page.reload();
  await page.waitForTimeout(400);
  await page.click('#resourcesNavLink').then(() => page.click('.mega-side-item[data-mega-tab="docs"]')).then(() => page.click('#megaExplore-docs'));
  await page.waitForTimeout(200);
  const valueAfterReload = await page.locator('#learnNotesTextarea').inputValue();
  console.log('notes persisted after reload under new key scheme:', valueAfterReload);

  // ---- Medium viewport still drops notes below content, full width, not squeezing ----
  await page.setViewportSize({ width: 1100, height: 900 });
  await page.waitForTimeout(200);
  const notesPositionMed = await page.locator('.learn-notes').evaluate(el => getComputedStyle(el).position);
  const notesBoxMed = await page.locator('.learn-notes').boundingBox();
  const contentBoxMed = await page.locator('.learn-content').boundingBox();
  console.log('--- medium viewport (1100px) ---');
  console.log('notes position (expect static):', notesPositionMed);
  console.log('notes below content:', notesBoxMed.y >= contentBoxMed.y + contentBoxMed.height - 5);
  console.log('notes spans full width (>600px):', notesBoxMed.width > 600);

  console.log('Errors:', errors.filter(e => !e.includes('TUNNEL')));
  await browser.close();
})();
