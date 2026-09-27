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

  const fileUrl = 'file://' + path.resolve(__dirname, 'devops-practice-site.html');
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
    ['Networking', 0, 1], // Models & addressing
    ['Networking', 1, 1], // Protocols, ports & DNS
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

  // Spot check that a chapter WITHOUT a diagram still renders fine (no accidental leakage)
  await page.evaluate((tp) => { const b = [...document.querySelectorAll('.learn-topic-btn')].find(x => x.textContent.trim() === tp); if(!b.classList.contains('active') || b.classList.contains('collapsed')) b.click(); }, 'Linux');
  await page.waitForTimeout(150);
  await page.locator('.learn-chapter-item').nth(1).click(); // Permissions and users - no diagram added
  await page.waitForTimeout(150);
  const noDiagram = await page.locator('#learnContent .learn-diagram').count();
  check('chapter without a diagram (Permissions and users) has none', noDiagram === 0);
  const chmodCalc = await page.locator('#learnContent #chmodCalc').count();
  check('Permissions and users still has the chmod calculator', chmodCalc > 0);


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
