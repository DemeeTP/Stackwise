const { chromium } = require('playwright');
const path = require('path');

(async () => {
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const page = await browser.newPage({ viewport: { width: 1400, height: 1000 } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => {
    window.claude = { use: async () => ({ text: 'noop' }) };
  });

  const fileUrl = 'file://' + require('./_paths').SITE;
  await page.goto(fileUrl);
  await page.evaluate(() => { try { localStorage.clear(); } catch(e){} });
  await page.reload();
  await page.waitForTimeout(400);

  let failures = [];
  function check(name, cond) {
    if (!cond) failures.push(name);
    console.log((cond ? 'PASS' : 'FAIL') + ' - ' + name);
  }

  await page.click('#resourcesNavLink').then(() => page.click('.mega-side-item[data-mega-tab="docs"]')).then(() => page.click('#megaExplore-docs'));
  await page.waitForTimeout(200);

  // topic -> [chapter index, expected diagram count on that chapter]
  const targets = [
    ['Linux', 0, 1],   // Finding your way around - filesystem tree
    ['Linux', 2, 1],   // Processes and services - process tree
    ['Python', 3, 1],  // Data structures & comprehensions
    ['Python', 4, 1],  // OOP & error handling
    ['Networking', 0, 2], // Models & addressing (+ CIDR, v176)
    ['Networking', 1, 2], // Protocols, ports & DNS (+ TCP handshake, v176)
    ['Git', 1, 1],     // Core workflow
    ['Git', 2, 1],     // Branching & merging
    ['DevOps', 0, 1],  // Core tools
    ['DevOps', 1, 1],  // CI/CD & deployment
    ['Docker', 0, 1]   // Containers & images - container vs VM
  ];

  for (const [topic, chapterIdx, expectedCount] of targets) {
    await page.evaluate((tp) => { const b = [...document.querySelectorAll('.learn-topic-btn')].find(x => x.textContent.trim() === tp); if(!b.classList.contains('active') || b.classList.contains('collapsed')) b.click(); }, topic);
    await page.waitForTimeout(150);
    await page.locator('.learn-chapter-item').nth(chapterIdx).click();
    await page.waitForTimeout(150);
    const figCount = await page.locator('#learnContent .learn-diagram').count();
    check(topic + ' chapter ' + chapterIdx + ' has ' + expectedCount + ' diagram(s)', figCount === expectedCount);
    const svgCount = await page.locator('#learnContent .learn-diagram svg[role="img"]').count();
    check(topic + ' chapter ' + chapterIdx + ' diagram has an svg with role=img', svgCount === expectedCount);
    const ariaOk = await page.locator('#learnContent .learn-diagram svg[role="img"]').first().getAttribute('aria-label');
    check(topic + ' chapter ' + chapterIdx + ' diagram has a non-empty aria-label', !!ariaOk && ariaOk.length > 5);
    const capText = await page.locator('#learnContent .learn-diagram figcaption').first().textContent();
    check(topic + ' chapter ' + chapterIdx + ' diagram has a non-empty figcaption', !!capText && capText.trim().length > 10);
  }

  // v176: Permissions and users got the ls -l diagram; the chmod calculator must still be there
  await page.evaluate((tp) => { const b = [...document.querySelectorAll('.learn-topic-btn')].find(x => x.textContent.trim() === tp); if(!b.classList.contains('active') || b.classList.contains('collapsed')) b.click(); }, 'Linux');
  await page.waitForTimeout(150);
  await page.locator('.learn-chapter-item').nth(1).click();
  await page.waitForTimeout(150);
  check('Permissions and users has the ls -l diagram', await page.locator('#learnContent figure.dg[data-dg="ls-l"]').count() === 1);
  const chmodCalc = await page.locator('#learnContent #chmodCalc').count();
  check('Permissions and users still has the chmod calculator', chmodCalc > 0);

  // v176: every chapter has at least one diagram, each an svg with role=img, a label and a caption
  const missing = await page.evaluate(() => {
    const H = window.__LEARN_HTML || {}, out = [];
    const keys = Object.keys(H);
    if (keys.length < 60) return ['only ' + keys.length + ' chapters loaded'];
    keys.forEach(id => {
      const div = document.createElement('div'); div.innerHTML = H[id];
      const figs = [...div.querySelectorAll('figure.learn-diagram')];
      const bad = figs.filter(f => { const svg = f.querySelector('svg[role="img"]'); return !svg || (svg.getAttribute('aria-label') || '').length < 10 || (f.querySelector('figcaption') || {textContent: ''}).textContent.trim().length < 10; });
      if ((!figs.length && !/\{\{DIAG:/.test(H[id])) || bad.length) out.push(id);
    });
    return out;
  }).catch(e => ['error: ' + e.message]);
  check('every chapter has a labelled diagram (' + (missing.join(', ') || 'all ok') + ')', missing.length === 0);
  const ids = await page.evaluate(() => { const H = window.__LEARN_HTML || {}, all = []; Object.keys(H).forEach(k => { const d = document.createElement('div'); d.innerHTML = H[k]; d.querySelectorAll('marker[id]').forEach(e => all.push(e.id)); }); return all.length ? all.filter((x, i) => all.indexOf(x) !== i) : ['no markers found']; }).catch(e => ['error ' + e.message]);
  check('diagram arrow markers have unique ids', ids.length === 0);


  // Dark mode: make sure nothing errors and diagrams still render
  await page.evaluate(() => document.getElementById('themeToggle').click());
  await page.waitForTimeout(200);
  await page.click('#resourcesNavLink').then(() => page.click('.mega-side-item[data-mega-tab="docs"]')).then(() => page.click('#megaExplore-docs'));
  await page.waitForTimeout(150);
  await page.evaluate((tp) => { const b = [...document.querySelectorAll('.learn-topic-btn')].find(x => x.textContent.trim() === tp); if(!b.classList.contains('active') || b.classList.contains('collapsed')) b.click(); }, 'Git');
  await page.waitForTimeout(150);
  await page.locator('.learn-chapter-item').nth(2).click(); // Branching & merging
  await page.waitForTimeout(150);
  const darkSvgCount = await page.locator('#learnContent .learn-diagram svg').count();
  check('branch/merge diagram still renders in dark mode', darkSvgCount === 1);

  console.log('Errors:', errors.filter(e => !e.includes('TUNNEL')));
  await browser.close();

  if (failures.length) {
    console.log('\nFAILURES:', failures.join(', '));
    process.exit(1);
  } else {
    console.log('\nAll checks passed.');
  }
})();
