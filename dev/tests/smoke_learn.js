const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));

  await page.addInitScript(() => {
    window.claude = { use: async () => ({ text: 'noop' }) };
  });

  await page.goto('file://' + require('./_paths').SITE);
  await page.evaluate(() => { try { localStorage.clear(); } catch(e){} });
  await page.reload();
  await page.waitForTimeout(500);

  let failures = [];
  function check(name, cond) {
    if (!cond) failures.push(name);
    console.log((cond ? 'PASS' : 'FAIL') + ' - ' + name);
  }

  check('Docs has a direct top-bar tab (and lives under Resources too)', await page.locator('.nav-link[data-target="learn"]').count() === 1);
  await page.click('#resourcesNavLink').then(() => page.click('.mega-side-item[data-mega-tab="docs"]')).then(() => page.click('#megaExplore-docs'));
  await page.waitForTimeout(300);

  const topicBtns = await page.locator('.learn-topic-btn').allTextContents();
  console.log('topic buttons:', topicBtns);
  check('8 Docs topics', topicBtns.length === 8);

  const activeTopicClass = await page.locator('.learn-topic-btn.active').count();
  check('active topic btn count is 1 (Linux, default)', activeTopicClass === 1);

  const disabledCount = await page.locator('.learn-topic-btn:disabled').count();
  console.log('disabled (soon) topic buttons:', disabledCount);

  const chapterItems = await page.locator('.learn-chapter-item').allTextContents();
  console.log('chapters:', chapterItems);
  const totalChapters = chapterItems.length;
  check('Linux has 11 narrative chapters, the last is the setup guide (no separate Quick reference chapter)', totalChapters === 11);
  check('no chapter is literally titled "Quick reference"', !chapterItems.some(t => t.trim().indexOf('Quick reference') > -1));

  const firstChapterTitle = await page.locator('.learn-chapter-item.active').textContent();
  console.log('current chapter heading:', firstChapterTitle);

  const progressText = await page.locator('.learn-progress').first().textContent();
  check('progress label starts at 1 / 11', progressText.trim() === '1 / 11');

  const prevDisabled = await page.locator('#learnPrevBtn').isDisabled();
  check('prev button disabled on chapter 1', prevDisabled === true);

  // click next all the way through to the last narrative chapter
  for (let i = 0; i < totalChapters - 1; i++) {
    await page.click('#learnNextBtn');
    await page.waitForTimeout(150);
  }
  const lastChapterTitle = (await page.locator('.learn-chapter-item.active').textContent()).trim();
  console.log('chapter title after clicking through to the end:', lastChapterTitle);
  check('ends on the last narrative chapter', lastChapterTitle === '11Start here: set up your practice machine');
  const nextDisabled = await page.locator('#learnNextBtn').isDisabled();
  check('next button disabled on the last chapter', nextDisabled === true);

  // reload and confirm state persisted (should reopen on the last chapter)
  await page.reload();
  await page.waitForTimeout(400);
  await page.click('#resourcesNavLink').then(() => page.click('.mega-side-item[data-mega-tab="docs"]')).then(() => page.click('#megaExplore-docs'));
  await page.waitForTimeout(300);
  const persistedTitle = (await page.locator('.learn-chapter-item.active').textContent()).trim();
  console.log('chapter title after reload (should persist):', persistedTitle);
  check('chapter selection persists across reload', persistedTitle === '11Start here: set up your practice machine');

  // click a chapter nav item directly
  await page.click('.learn-chapter-item >> nth=1');
  await page.waitForTimeout(200);
  const jumpedTitle = await page.locator('.learn-chapter-item.active').textContent();
  console.log('title after clicking chapter 2 in nav:', jumpedTitle);
  check('clicking chapter 2 in the nav jumps there', jumpedTitle.trim().indexOf('2') === 0);

  // check code blocks rendered (spot check chapter 1 pwd example)
  await page.click('.learn-chapter-item >> nth=0');
  await page.waitForTimeout(200);
  const preCount = await page.locator('.learn-content pre, .learn-content .code-notes').count();
  check('chapter 1 still has its code block(s)', preCount > 0);

  // sanity: the old Docs page is gone entirely
  const docsPageCount = await page.locator('#docs').count();
  const docsNavCount = await page.locator('.nav-link[data-target="docs"]').count();
  check('#docs section no longer exists', docsPageCount === 0);
  check('no nav link points at docs anymore', docsNavCount === 0);

  // the reference content that used to live in a separate "Quick reference" chapter is now
  // folded directly into the most relevant existing narrative chapter instead
  await page.evaluate((tp) => { const b = [...document.querySelectorAll('.learn-topic-btn')].find(x => x.textContent.trim() === tp); if(!b.classList.contains('active') || b.classList.contains('collapsed')) b.click(); }, 'Networking');
  await page.waitForTimeout(150);
  await page.locator('.learn-chapter-item', { hasText: 'Security & infrastructure' }).click();
  await page.waitForTimeout(150);
  const netContentText = await page.locator('#learnContent').innerText();
  check('Networking > Security & infrastructure now covers VPCs/subnets', /VPC/.test(netContentText) && /subnet/i.test(netContentText));
  await page.locator('.learn-chapter-item', { hasText: 'Docker & Kubernetes networking' }).click();
  await page.waitForTimeout(150);
  const k8sNetText = await page.locator('#learnContent').innerText();
  check('Networking > Docker & Kubernetes networking covers kube-proxy and Ingress', /kube-proxy/.test(k8sNetText) && /Ingress/.test(k8sNetText));

  // Learn v2: every chapter should be real prose, not a cheat-sheet list, and link its videos
  const topics = ['Linux', 'Python', 'Networking', 'Git', 'Docker', 'Kubernetes', 'Cloud', 'DevOps'];
  for (const topic of topics) {
    await page.evaluate((tp) => { const b = [...document.querySelectorAll('.learn-topic-btn')].find(x => x.textContent.trim() === tp); if(!b.classList.contains('active') || b.classList.contains('collapsed')) b.click(); }, topic);
    await page.waitForTimeout(120);
    const n = await page.locator('.learn-chapter-item').count();
    for (let i = 0; i < n; i++) {
      await page.locator('.learn-chapter-item').nth(i).click();
      await page.waitForTimeout(80);
      const txt = await page.locator('#learnContent').innerText();
      const words = txt.split(/\s+/).filter(Boolean).length;
      const gridItems = await page.locator('#learnContent .cheat-item').count();
      const srcLinks = await page.locator('#learnContent .learn-sources a').count();
      check(topic + ' ch' + (i + 1) + ' has 300+ words (' + words + ')', words >= 300);
      check(topic + ' ch' + (i + 1) + ' has no cheat-grid items', gridItems === 0);
      // no library video covers cron/journalctl or Ansible yet, so those two chapters honestly link none
      const noVideo = (topic === 'Linux' && i === 8) || (topic === 'DevOps' && i === 5) || (topic === 'Cloud' && (i === 0 || i === 5));
      check(topic + ' ch' + (i + 1) + ' links at least one Resources video', noVideo ? srcLinks === 0 : srcLinks >= 1);
    }
  }

  await page.evaluate((tp) => { const b = [...document.querySelectorAll('.learn-topic-btn')].find(x => x.textContent.trim() === tp); if(!b.classList.contains('active') || b.classList.contains('collapsed')) b.click(); }, 'DevOps');
  await page.waitForTimeout(150);
  await page.locator('.learn-chapter-item', { hasText: 'Core tools' }).click();
  await page.waitForTimeout(150);
  const devopsContentText = await page.locator('#learnContent').innerText();
  check('DevOps > Core tools points to the Cloud topic', /Cloud/.test(devopsContentText) && !/DigitalOcean/.test(devopsContentText));

  console.log('Errors:', errors.filter(e => !e.includes('TUNNEL')));
  await browser.close();

  if (failures.length) {
    console.log('\nFAILURES:', failures.join(', '));
    process.exit(1);
  } else {
    console.log('\nAll checks passed.');
  }
})();
