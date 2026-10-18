// Resources mega menu (Docs / Cheat Sheets / Sources), Docs sidebar, v3 content migration.
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1320, height: 860 } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const url = 'file://' + require('./_paths').SITE;
  let failures = [];
  const check = (n, c) => { if (!c) failures.push(n); console.log((c ? 'PASS' : 'FAIL') + ' - ' + n); };
  const TOPICS = ['Linux', 'Python', 'Networking', 'Git', 'Docker', 'Kubernetes', 'Cloud', 'DevOps'];

  await page.goto(url);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForTimeout(300);

  // ---- top bar ----
  const navLabels = (await page.locator('.topbar-nav > .nav-item > .nav-link, .topbar-nav > .nav-link').allTextContents()).map(t => t.trim());
  console.log('  nav:', navLabels);
  check('top bar: Home, Docs, Courses, Exam, Challenges, Resources', JSON.stringify(navLabels) === JSON.stringify(['Home', 'Docs', 'Courses', 'Exam', 'Challenges', 'Resources']));
  check('no Practice item in the top bar', await page.locator('#practiceNavItem').count() === 0);
  check('menu starts closed', await page.locator('#resourcesMega').isHidden());

  // ---- open: Docs tab first ----
  await page.click('#resourcesNavLink');
  await page.waitForTimeout(100);
  check('menu opens on click', await page.locator('#resourcesMega').isVisible());
  check('aria-expanded is true', await page.getAttribute('#resourcesNavLink', 'aria-expanded') === 'true');
  const side = (await page.locator('.mega-side-item').allTextContents()).map(t => t.trim());
  check('left side is Docs / Practice tools / Sources', JSON.stringify(side) === JSON.stringify(['Docs', 'Practice tools', 'Sources']));
  check('no separate Cheat Sheets tab or panel', await page.locator('[data-mega-tab="cheatsheets"], #megaPanel-cheatsheets').count() === 0);
  check('Docs tab is active first', (await page.locator('.mega-side-item.active').textContent()).trim() === 'Docs');
  check('Docs panel visible, others hidden', await page.locator('#megaPanel-docs').isVisible() && await page.locator('#megaPanel-practice').isHidden() && await page.locator('#megaPanel-sources').isHidden());
  const docTiles = (await page.locator('#megaGrid-docs .mega-tile > span:nth-child(2)').allTextContents()).map(t => t.trim());
  check('8 Docs tiles in order', JSON.stringify(docTiles) === JSON.stringify(TOPICS));
  check('every Docs tile has a logo', await page.locator('#megaGrid-docs .mega-tile .cat-icon.cat-logo').count() === 8);
  const dockerMeta = (await page.locator('#megaGrid-docs .mega-tile[data-topic="Docker"] .mega-tile-meta').textContent()).trim();
  const dockerN = await page.evaluate(() => Object.keys(window.DP_CH_IDS).filter(k => k.startsWith('Docker:')).length);
  check('Docker tile shows its chapter count (' + dockerMeta + ')', dockerN >= 5 && dockerMeta === dockerN + ' chapters');

  // ---- switch tabs ----
  await page.click('.mega-side-item[data-mega-tab="practice"]');
  check('Practice tools tab switches panel', await page.locator('#megaPanel-practice').isVisible() && await page.locator('#megaPanel-docs').isHidden());
  await page.hover('.mega-side-item[data-mega-tab="sources"]');
  await page.waitForTimeout(80);
  check('hovering Sources does NOT switch the panel', await page.locator('#megaPanel-sources').isHidden() && await page.locator('#megaPanel-practice').isVisible());
  await page.focus('.mega-side-item[data-mega-tab="docs"]');
  check('tabbing onto a tab does NOT switch the panel either', await page.locator('#megaPanel-practice').isVisible());
  await page.click('.mega-side-item[data-mega-tab="sources"]');
  check('clicking Sources switches the panel', await page.locator('#megaPanel-sources').isVisible());
  check('Sources shows YouTube / Udemy / GitHub boxes with counts', await page.locator('#megaGrid-sources [data-mega-kind]').count() === 3 && /\d+ videos?/.test(await page.locator('#megaGrid-sources [data-mega-kind="youtube"] .mega-kind-count').textContent()));

  // ---- Practice tools: 4 cards, in order, each opens its page ----
  await page.click('.mega-side-item[data-mega-tab="practice"]');
  check('Practice tools panel shows', await page.locator('#megaPanel-practice').isVisible());
  check('Practice tools sits right under Docs', (await page.locator('.mega-side-item').nth(1).textContent()).trim() === 'Practice tools');
  const cardTitles = (await page.locator('#megaCards-practice .mega-kind-title').allTextContents()).map(t => t.trim());
  check('cards are Exam, Cheat sheets, Essay, Challenges, Interview prep, Certificates, Linux path', JSON.stringify(cardTitles) === JSON.stringify(['Exam', 'Cheat sheets', 'Essay', 'Challenges', 'Interview prep', 'Certificates', 'Linux path']));
  check('every card has an icon, a count and a description (styled like the Sources boxes)', await page.locator('#megaCards-practice .mega-kind-icon svg').count() === cardTitles.length && await page.locator('#megaCards-practice .mega-kind-count').count() === cardTitles.length && (await page.locator('#megaCards-practice .mega-kind-desc').allTextContents()).every(t => t.trim().length > 20));
  const c0 = await page.locator('#megaCards-practice .mega-kind').nth(0).boundingBox();
  const c1 = await page.locator('#megaCards-practice .mega-kind').nth(1).boundingBox();
  check('cards sit two per row', Math.abs(c0.y - c1.y) < 2 && c1.x > c0.x);
  for (const [title, pageId] of [['Exam', 'exam'], ['Cheat sheets', 'cheatsheets'], ['Essay', 'essay'], ['Challenges', 'tools']]) {
    if (await page.locator('#resourcesMega').isHidden()) await page.click('#resourcesNavLink');
    await page.click('.mega-side-item[data-mega-tab="practice"]');
    await page.locator('#megaCards-practice .mega-kind', { hasText: title }).click();
    await page.waitForTimeout(120);
    check(title + ' card opens ' + pageId, await page.locator('section.page.active').getAttribute('id') === pageId && await page.locator('#resourcesMega').isHidden());
  }
  // the menu opens on the tab for the page you're on, with that item marked
  await page.click('#resourcesNavLink');
  check('on Challenges the menu opens on Practice tools', (await page.locator('.mega-side-item.active').textContent()).trim() === 'Practice tools');
  check('the current page is marked', await page.locator('#megaCards-practice .mega-kind.is-current[data-mega-page="tools"]').count() === 1);
  check('Resources is lit in the top bar', await page.locator('#resourcesNavLink.active').count() === 1 && await page.locator('#homeNavLink.active').count() === 0);
  await page.click('#resourcesNavLink');

  // ---- close: Escape, outside click; reopen resets to Docs ----
  await page.keyboard.press('Escape');
  check('Escape closes the menu', await page.locator('#resourcesMega').isHidden());
  await page.click('#resourcesNavLink');
  check('reopening starts on the current page\'s tab again', (await page.locator('.mega-side-item.active').textContent()).trim() === 'Practice tools');
  await page.mouse.click(1200, 800);
  check('clicking outside closes the menu', await page.locator('#resourcesMega').isHidden());

  // ---- Docs tile -> Docs page at that topic ----
  await page.click('#resourcesNavLink');
  await page.click('.mega-side-item[data-mega-tab="docs"]');
  await page.click('#megaGrid-docs .mega-tile[data-topic="Kubernetes"]');
  await page.waitForTimeout(200);
  check('menu closes after picking a tile', await page.locator('#resourcesMega').isHidden());
  check('Docs page (#learn) is active', await page.locator('section.page.active').getAttribute('id') === 'learn');
  check('Kubernetes is the open topic', (await page.locator('.docs-topic-list .learn-topic-btn.active').textContent()).trim() === 'Kubernetes');
  check('Resources link is highlighted on Docs', await page.locator('#resourcesNavLink.active').count() === 1);
  const sideTopics = (await page.locator('.docs-topic-list .learn-topic-btn').allTextContents()).map(t => t.trim());
  check('sidebar lists all 8 topics vertically', JSON.stringify(sideTopics) === JSON.stringify(TOPICS));
  const b1 = await page.locator('.docs-topic-list .learn-topic-btn').nth(0).boundingBox();
  const b2 = await page.locator('.docs-topic-list .learn-topic-btn').nth(1).boundingBox();
  check('topics are stacked (vertical)', Math.abs(b1.x - b2.x) < 2 && b2.y > b1.y);
  check('open topic shows its chapters nested under it', await page.locator('.docs-chapters .learn-chapter-item').count() === await page.evaluate(() => Object.keys(window.DP_CH_IDS).filter(k => k.startsWith('Kubernetes:')).length));
  check('breadcrumb reads Docs / Kubernetes', (await page.locator('.docs-breadcrumb').innerText()).replace(/\s+/g, ' ').trim() === 'Docs / Kubernetes');
  check('chapter title is the H1', (await page.locator('.docs-title').textContent()).trim() === 'How Kubernetes works');

  // remembers the last chapter per topic
  await page.locator('.docs-chapters .learn-chapter-item').nth(1).click();
  await page.waitForTimeout(100);
  await page.locator('.docs-topic-list .learn-topic-btn', { hasText: 'Linux' }).click();
  await page.waitForTimeout(100);
  await page.click('#resourcesNavLink');
  await page.click('.mega-side-item[data-mega-tab="docs"]');
  await page.click('#megaGrid-docs .mega-tile[data-topic="Kubernetes"]');
  await page.waitForTimeout(150);
  check('reopening a topic returns to the chapter you left', (await page.locator('.docs-title').textContent()).trim() === 'Objects, manifests & kubectl');

  // breadcrumb "Docs" opens the menu
  await page.click('#docsCrumbDocs');
  await page.waitForTimeout(100);
  check('breadcrumb Docs opens the Resources menu', await page.locator('#resourcesMega').isVisible());
  await page.keyboard.press('Escape');

  // sidebar collapse
  await page.click('#docsSidebarToggle');
  check('Topics header collapses the list', await page.locator('#learnTopics').isHidden());
  await page.click('#docsSidebarToggle');
  check('and expands it again', await page.locator('#learnTopics').isVisible());

  // ---- Cheat sheets (via Practice tools) and Sources tiles ----
  await page.click('#resourcesNavLink');
  await page.click('.mega-side-item[data-mega-tab="practice"]');
  await page.click('.mega-kind[data-mega-page="cheatsheets"]');
  await page.waitForTimeout(150);
  check('Cheat sheets card opens cheat sheets', await page.locator('section.page.active').getAttribute('id') === 'cheatsheets');
  await page.locator('.cs-topic-card', { hasText: 'Docker' }).click();
  check('Docker cheat sheet has its own sections', await page.locator('#csBlocks .cs-card').count() === 5);
  check('Resources link highlighted on Cheat sheets', await page.locator('#resourcesNavLink.active').count() === 1);
  await page.click('#resourcesNavLink');
  check('on Cheat sheets the menu opens on Practice tools with Cheat sheets marked', (await page.locator('.mega-side-item.active').textContent()).trim() === 'Practice tools' && await page.locator('.mega-kind.is-current[data-mega-page="cheatsheets"]').count() === 1);
  await page.click('.mega-side-item[data-mega-tab="sources"]');
  await page.click('#megaGrid-sources [data-mega-kind="github"]');
  await page.waitForTimeout(150);
  check('GitHub box opens the library on GitHub projects', await page.locator('section.page.active').getAttribute('id') === 'resources' && await page.locator('#srcTabs .src-tab.on').getAttribute('data-kind') === 'github');
  await page.click('#srcTopicList .src-topic[data-topic="Git"]'); await page.waitForTimeout(150);
  check('...and narrows to the Git topic', (await page.locator('.src-head-title h1').innerText()).trim() === 'Git');
  check('Resources link highlighted on Sources', await page.locator('#resourcesNavLink.active').count() === 1);
  await page.click('#resourcesNavLink'); await page.click('.mega-side-item[data-mega-tab="practice"]');
  await page.click('.mega-kind[data-mega-page="essay"]');
  await page.waitForTimeout(100);
  check('Resources link highlighted on Essay too', await page.locator('#resourcesNavLink.active').count() === 1);
  await page.click('.site-footer [data-go="exam"]');
  await page.waitForTimeout(100);
  check('Resources link highlighted on Exam (it lives in Practice tools)', await page.locator('#resourcesNavLink.active').count() === 1);

  // ---- keyboard: Enter on Resources opens and focuses the first tile ----
  await page.click('#homeNavLink'); await page.waitForTimeout(100);
  await page.focus('#resourcesNavLink');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(80);
  check('Enter opens the menu', await page.locator('#resourcesMega').isVisible());
  check('focus moves to the first tile', await page.evaluate(() => document.activeElement && document.activeElement.getAttribute('data-topic') === 'Linux'));
  await page.keyboard.press('Escape');

  // ---- v2 -> v3 migration: DevOps edit keys shift, Docker/Kubernetes edits backed up ----
  await page.evaluate(() => {
    localStorage.clear();
    localStorage.setItem('fn-learn-content-version', '2');
    localStorage.setItem('fn-content-overrides', JSON.stringify({
      'learn:DevOps:0:body': 'CORE', 'learn:DevOps:2:body': 'OLD DOCKER', 'learn:DevOps:3:body': 'OLD K8S',
      'learn:DevOps:4:body': 'CLOUD', 'learn:DevOps:6:body': 'FITS', 'learn:Git:1:body': 'GIT'
    }));
  });
  await page.reload();
  await page.waitForTimeout(300);
  const mig = await page.evaluate(() => ({
    ver: localStorage.getItem('fn-learn-content-version'),
    cur: JSON.parse(localStorage.getItem('fn-content-overrides') || '{}'),
    bak: JSON.parse(localStorage.getItem('fn-content-overrides-learn-v2-backup') || '{}')
  }));
  console.log('  migrated:', mig);
  check('content version now 4', mig.ver === '4');
  check('DevOps ch1 edit kept in place', mig.cur['learn:DevOps:0:body'] === 'CORE');
  check('old DevOps ch5 (Cloud) now Cloud ch2', mig.cur['learn:Cloud:1:body'] === 'CLOUD' && !mig.cur['learn:DevOps:2:body']);
  check('old DevOps ch7 moved to ch4', mig.cur['learn:DevOps:3:body'] === 'FITS' && !mig.cur['learn:DevOps:6:body']);
  check('old Docker/Kubernetes edits backed up, not shown', mig.bak['learn:DevOps:2:body'] === 'OLD DOCKER' && mig.bak['learn:DevOps:3:body'] === 'OLD K8S' && JSON.stringify(mig.cur).indexOf('OLD') === -1);
  check('other topics untouched', mig.cur['learn:Git:1:body'] === 'GIT');

  // same migration with the keys stored in the opposite order
  await page.evaluate(() => {
    localStorage.clear();
    localStorage.setItem('fn-learn-content-version', '2');
    localStorage.setItem('fn-content-overrides', JSON.stringify({
      'learn:DevOps:6:body': 'FITS', 'learn:DevOps:5:body': 'PRACTICES', 'learn:DevOps:4:body': 'CLOUD',
      'learn:DevOps:3:body': 'OLD K8S', 'learn:DevOps:2:body': 'OLD DOCKER'
    }));
  });
  await page.reload();
  await page.waitForTimeout(300);
  const mig2 = await page.evaluate(() => JSON.parse(localStorage.getItem('fn-content-overrides') || '{}'));
  check('reverse-order keys migrate correctly', mig2['learn:Cloud:1:body'] === 'CLOUD' && mig2['learn:DevOps:2:body'] === 'PRACTICES' && mig2['learn:DevOps:3:body'] === 'FITS' && Object.keys(mig2).length === 3);

  // ---- v3 -> v4: Cloud computing & AWS leaves DevOps; edits, read ticks and the open chapter follow ----
  await page.evaluate(() => {
    localStorage.clear();
    localStorage.setItem('fn-learn-content-version', '3');
    localStorage.setItem('fn-content-overrides', JSON.stringify({'learn:DevOps:2:body': 'CLOUD3', 'learn:DevOps:5:body': 'TF', 'learn:DevOps:1:body': 'CICD'}));
    localStorage.setItem('fn-docs-read', JSON.stringify({'DevOps:2': 1, 'DevOps:7': 2, 'Git:0': 3}));
    localStorage.setItem('fn-learn-state', JSON.stringify({topic: 'DevOps', chapter: 5, last: {DevOps: 2, Git: 1}}));
  });
  await page.reload();
  await page.waitForTimeout(400);
  const m4 = await page.evaluate(() => ({
    ver: localStorage.getItem('fn-learn-content-version'),
    ov: JSON.parse(localStorage.getItem('fn-content-overrides') || '{}'),
    rd: JSON.parse(localStorage.getItem('fn-docs-read') || '{}'),
    ls: JSON.parse(localStorage.getItem('fn-learn-state') || '{}')
  }));
  check('v3 -> v4 version bump', m4.ver === '4');
  check('Cloud chapter edit moved to Cloud ch2', m4.ov['learn:Cloud:1:body'] === 'CLOUD3' && m4.ov['learn:DevOps:4:body'] === 'TF' && m4.ov['learn:DevOps:1:body'] === 'CICD' && !m4.ov['learn:DevOps:5:body']);
  // since v168 read ticks are saved by chapter id, so the moved ones end up under the right chapters' ids
  const ids = await page.evaluate(() => window.DP_CH_IDS);
  check('read ticks follow the chapters', m4.rd[ids['Cloud:1']] === 1 && m4.rd[ids['DevOps:6']] === 2 && m4.rd[ids['Git:0']] === 3 && Object.keys(m4.rd).length === 3);
  check('open chapter follows (DevOps ch6 -> ch5)', m4.ls.topic === 'DevOps' && m4.ls.chapter === 4 && m4.ls.last.Cloud === 1 && m4.ls.last.Git === 1);

  // ---- phone width: menu fits, no sideways scroll ----
  await page.evaluate(() => localStorage.clear());
  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload();
  await page.waitForTimeout(300);
  check('Docs sidebar starts collapsed on a phone', await page.locator('#learnTopics').isHidden());
  await page.click('#resourcesNavLink');
  await page.waitForTimeout(100);
  const mb = await page.locator('#resourcesMega').boundingBox();
  check('menu fits the phone screen', mb.x >= 0 && mb.x + mb.width <= 390);
  check('no horizontal page scroll', await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));

  console.log('Errors:', errors);
  check('no page errors', errors.length === 0);
  await browser.close();
  if (failures.length) { console.log('\nFAILURES:', failures.join(', ')); process.exit(1); }
  console.log('\nAll checks passed.');
})();
