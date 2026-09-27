const { chromium } = require('playwright');
const path = require('path');

(async () => {
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const page = await browser.newPage({ viewport: { width: 1400, height: 1000 } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => {
    window.claude = {
      use: async (name) => {
        if(name === 'downloads') return { save: async (opts) => { window.__lastDownload = opts; return {}; } };
        return { text: 'noop' };
      }
    };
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

  // ---- nav + home tile reach the page ----
  check('cheat sheets reachable from Resources > Practice tools', await page.locator('.mega-card[data-open-page="cheatsheets"]').count() === 1);
  await page.click('#resourcesNavLink'); await page.click('.mega-side-item[data-mega-tab="practice"]'); await page.click('.mega-card[data-open-page="cheatsheets"]');
  await page.waitForTimeout(200);
  const activePage = await page.locator('section.page.active').getAttribute('id');
  check('cheatsheets page becomes active', activePage === 'cheatsheets');

  check('footer links to cheat sheets', await page.locator('.site-footer [data-go="cheatsheets"]').count() === 1);

  // ---- topic pills: default Linux, switching works ----
  const topicBtns = await page.locator('#csTopics .cs-topic-btn').allTextContents();
  check('8 topic pills rendered', topicBtns.length === 8);
  const activeTopicBtn = await page.locator('#csTopics .cs-topic-btn.active').textContent();
  check('Linux active by default', activeTopicBtn.trim() === 'Linux');
  let blockCount = await page.locator('#csContent .cs-block').count();
  check('Linux topic shows its 7 blocks', blockCount === 7);
  const linuxContentText = await page.locator('#csContent').innerText();
  check('Linux content mentions a real term (chmod)', /chmod/.test(linuxContentText));

  await page.locator('#csTopics .cs-topic-btn', { hasText: 'DevOps' }).click();
  await page.waitForTimeout(150);
  blockCount = await page.locator('#csContent .cs-block').count();
  check('DevOps topic shows its 3 blocks', blockCount === 3);
  const devopsCsText = await page.locator('#csContent').innerText();
  check('DevOps cheat sheet no longer carries the cloud blocks', !/Region \/ AZ/.test(devopsCsText));
  await page.locator('#csTopics .cs-topic-btn', { hasText: 'Cloud' }).click();
  await page.waitForTimeout(150);
  check('Cloud cheat sheet has 6 blocks incl. AWS and Azure', await page.locator('#csContent .cs-block').count() === 6 && /AWS/.test(await page.locator('#csContent').innerText()) && /Azure/.test(await page.locator('#csContent').innerText()));

  // ---- persists across reload ----
  await page.reload();
  await page.waitForTimeout(400);
  await page.click('#resourcesNavLink').then(() => page.click('.mega-side-item[data-mega-tab="practice"]')).then(() => page.click('.mega-card[data-open-page="cheatsheets"]'));
  await page.waitForTimeout(150);
  const persistedTopic = await page.locator('#csTopics .cs-topic-btn.active').textContent();
  check('selected topic persists across reload', persistedTopic.trim() === 'Cloud');

  // ---- search filters within the topic, and does NOT affect Learn's own cheat-grid ----
  await page.fill('#csSearch', 'kubernetes');
  await page.waitForTimeout(200);
  const visibleItemsCount = await page.locator('#csContent .cheat-item:visible').count();
  const allItemsCount = await page.locator('#csContent .cheat-item').count();
  console.log('  visible items while searching "kubernetes":', visibleItemsCount, '/', allItemsCount);
  check('search narrows down visible items', visibleItemsCount > 0 && visibleItemsCount < allItemsCount);
  const noResultsHiddenWhileMatching = await page.locator('#csNoResults').isHidden();
  check('"no results" message hidden while there are matches', noResultsHiddenWhileMatching);

  await page.fill('#csSearch', 'zzzznomatchzzzz');
  await page.waitForTimeout(200);
  const noResultsShown = await page.locator('#csNoResults').isVisible();
  check('"no results" message shows for a nonsense search', noResultsShown);

  await page.fill('#csSearch', '');
  await page.waitForTimeout(200);
  const allVisibleAgain = await page.locator('#csContent .cheat-item:visible').count();
  check('clearing search shows all items again', allVisibleAgain === allItemsCount);

  // Learn page's own embedded cheat-grid (e.g. DevOps > Core tools) must be untouched by
  // the cheat-sheets search box - this was the whole risk of reviving the old dead search JS.
  await page.click('#resourcesNavLink').then(() => page.click('.mega-side-item[data-mega-tab="docs"]')).then(() => page.click('#megaExplore-docs'));
  await page.waitForTimeout(150);
  await page.locator('.learn-topic-btn', { hasText: 'DevOps' }).first().click();
  await page.waitForTimeout(150);
  await page.locator('.learn-chapter-item', { hasText: 'Core tools' }).click();
  await page.waitForTimeout(150);
  const learnItemsVisible = await page.locator('#learnContent .cheat-item:visible').count();
  const learnItemsTotal = await page.locator('#learnContent .cheat-item').count();
  check('Learn page cheat-grid items (if any) are all still visible (cheat-sheets search did not leak in)', learnItemsVisible === learnItemsTotal);
  const learnPVisible = await page.locator('#learnContent p:visible').count();
  check('Learn prose is still visible after a cheat-sheets search', learnPVisible > 3);

  // ---- cheat sheets stay minimal: short one-line explanations, no page title/intro ----
  await page.click('#resourcesNavLink').then(() => page.click('.mega-side-item[data-mega-tab="practice"]')).then(() => page.click('.mega-card[data-open-page="cheatsheets"]'));
  await page.waitForTimeout(150);
  check('cheat sheets page has no big title/intro anymore', await page.locator('#cheatsheets h2[data-i18n="cheatsheets_title"], #cheatsheets [data-i18n="cheatsheets_intro"]').count() === 0);
  const longest = await page.evaluate(() => {
    let m = 0;
    document.querySelectorAll('#cheatsheetsSourceEn .cheat-item').forEach(el => { m = Math.max(m, el.textContent.trim().length); });
    return m;
  });
  console.log('  longest cheat item chars:', longest);
  check('every cheat item is short (<= 140 chars)', longest > 0 && longest <= 140);


  // ---- download button (downloads capability mocked from page load via addInitScript) ----
  await page.click('#resourcesNavLink').then(() => page.click('.mega-side-item[data-mega-tab="practice"]')).then(() => page.click('.mega-card[data-open-page="cheatsheets"]'));
  await page.waitForTimeout(200);
  await page.click('#csDownloadBtn');
  await page.waitForTimeout(300);
  const lastDownload = await page.evaluate(() => window.__lastDownload || null);
  console.log('  download payload:', lastDownload ? { filename: lastDownload.filename, len: (lastDownload.data||'').length } : null);
  check('download button triggers downloads.save with a filename and content', !!lastDownload && /cheatsheet\.txt$/.test(lastDownload.filename) && lastDownload.data.length > 100);
  const statusText = await page.locator('#csDownloadStatus').textContent();
  check('download status shows a saved confirmation', statusText.trim().length > 0);

  console.log('Errors:', errors.filter(e => !e.includes('TUNNEL')));
  await browser.close();

  if (failures.length) {
    console.log('\nFAILURES:', failures.join(', '));
    process.exit(1);
  } else {
    console.log('\nAll checks passed.');
  }
})();
