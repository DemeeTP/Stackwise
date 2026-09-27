// v2: Sources (topic sidebar, YouTube/Udemy/GitHub tabs, cards, watched, reviews, add/edit/remove)
// and the per-video "Take a test" flow with timestamp links.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const { serve, checker, fresh } = require('./v2_helpers');
(async () => {
  const { server, base } = await serve();
  const lib = JSON.parse(fs.readFileSync(path.resolve(__dirname, 'site/bookmarks.json'), 'utf8')).items;
  const browser = await browser_launch();
  async function browser_launch(){ return chromium.launch(); }
  const page = await browser.newPage({ viewport: { width: 1360, height: 900 } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const { check, done } = checker();
  await fresh(page, base, { 'fn-theme': 'light', 'fn-bookmarks-rows-v2': '[]' });
  await page.click('#resourcesNavLink'); await page.click('.mega-side-item[data-mega-tab="sources"]');
  await page.click('.mega-tile[data-mega-open="sources"][data-topic="Linux"]');
  await page.waitForTimeout(600);

  // ---- layout ----
  const topics = (await page.locator('#srcTopicList .src-topic > span:nth-child(2)').allTextContents()).map(t => t.trim());
  check('topics listed down the left', JSON.stringify(topics) === JSON.stringify(['Linux', 'Python', 'Networking', 'Git', 'Docker', 'Kubernetes', 'DevOps']));
  const b0 = await page.locator('#srcTopicList .src-topic').nth(0).boundingBox();
  const b1 = await page.locator('#srcTopicList .src-topic').nth(1).boundingBox();
  check('topics are stacked vertically', Math.abs(b0.x - b1.x) < 2 && b1.y > b0.y);
  const tabs = (await page.locator('#srcTabs .src-tab:not([hidden])').allTextContents()).map(t => t.replace(/\d+/g, '').trim());
  check('YouTube / Udemy / GitHub tabs', tabs.slice(0, 3).join('|') === 'YouTube courses|Udemy courses|GitHub projects');
  const linuxVideos = lib.filter(i => i.topic === 'Linux' && /youtube/.test(i.url)).length;
  check('Linux YouTube cards match the library (' + linuxVideos + ')', await page.locator('#srcGrid .src-card').count() === linuxVideos);
  check('YouTube count badge', (await page.locator('#srcTabs [data-count="youtube"]').innerText()) === String(linuxVideos));
  check('cards are boxes with an Open button', await page.locator('#srcGrid .src-card .btn-open').count() === linuxVideos);
  check('every Linux video has a Take a test button', await page.locator('#srcGrid .src-card .btn-test').count() === linuxVideos);
  const openHref = await page.locator('#srcGrid .src-card .btn-open').first().getAttribute('href');
  check('Open links to the video in a new tab', /youtube\.com\/watch\?v=/.test(openHref) && await page.locator('#srcGrid .src-card .btn-open').first().getAttribute('target') === '_blank');

  // ---- switching topic in the sidebar changes the middle, no dropdown ----
  await page.click('#srcTopicList .src-topic[data-topic="Git"]'); await page.waitForTimeout(250);
  check('clicking a topic shows its videos in the middle', (await page.locator('.src-head-title h1').innerText()) === 'Git' && await page.locator('#srcGrid .src-card').count() === lib.filter(i => i.topic === 'Git' && /youtube/.test(i.url)).length);
  await page.click('#srcTabs [data-kind="github"]'); await page.waitForTimeout(200);
  check('GitHub tab shows the Git repos', await page.locator('#srcGrid .src-card').count() === lib.filter(i => i.topic === 'Git' && /github\.com/.test(i.url)).length && /first-contributions/.test(await page.locator('#srcGrid').innerText()));
  await page.click('#srcTabs [data-kind="udemy"]'); await page.waitForTimeout(200);
  check('empty Udemy tab explains how to add one', /No udemy courses for Git yet/i.test(await page.locator('#srcGrid').innerText()));

  // ---- add a Udemy course through the dialog ----
  await page.click('#srcGrid [data-src-add]'); await page.waitForTimeout(150);
  await page.fill('#edUrl', 'https://www.udemy.com/course/git-complete/');
  await page.waitForTimeout(100);
  check('type auto-detected from the link', await page.inputValue('#edKind') === 'udemy');
  check('title filled from the course URL', await page.inputValue('#edTitle') === 'Git Complete');
  await page.fill('#edCreator', 'Some Instructor');
  await page.fill('#edH', '6'); await page.fill('#edM', '30');
  await page.click('#edSave'); await page.waitForTimeout(250);
  check('added course shows in the Udemy tab', await page.locator('#srcGrid .src-card').count() === 1 && /Git Complete/.test(await page.locator('#srcGrid').innerText()));
  check('length stored as 6h 30m', /6h 30m/.test(await page.locator('#srcGrid').innerText()));
  // edit via the more menu
  await page.click('#srcGrid [data-more-row]'); await page.click('.more-menu [data-mm="edit"]'); await page.waitForTimeout(150);
  await page.fill('#edTitle', 'Git Complete (updated)');
  await page.click('#edSave'); await page.waitForTimeout(200);
  check('edit saves the new title', /Git Complete \(updated\)/.test(await page.locator('#srcGrid').innerText()));
  // remove
  await page.click('#srcGrid [data-more-row]'); await page.click('.more-menu [data-mm="remove"]'); await page.waitForTimeout(150);
  await page.click('#rmOk'); await page.waitForTimeout(200);
  check('remove deletes the card', await page.locator('#srcGrid .src-card').count() === 0);

  // ---- watched + review ----
  await page.click('#srcTabs [data-kind="youtube"]'); await page.waitForTimeout(200);
  const xp0 = await page.evaluate(() => JSON.parse(localStorage.getItem('fn-xp-v1')).total);
  await page.click('#srcGrid .src-card >> nth=0 >> [data-watch-row]'); await page.waitForTimeout(200);
  const xp1 = await page.evaluate(() => JSON.parse(localStorage.getItem('fn-xp-v1')).total);
  check('marking a video watched gives 15 XP', xp1 - xp0 === 15);
  check('watched flag on the thumbnail', await page.locator('#srcGrid .src-card >> nth=0 >> .src-watched-flag').count() === 1);
  await page.click('#srcGrid .src-card >> nth=0 >> [data-watch-row]'); await page.waitForTimeout(100);
  await page.click('#srcGrid .src-card >> nth=0 >> [data-watch-row]'); await page.waitForTimeout(100);
  check('re-marking does not award XP twice', await page.evaluate(() => JSON.parse(localStorage.getItem('fn-xp-v1')).total) === xp1);
  await page.click('#srcGrid .src-card >> nth=0 >> [data-review-row]'); await page.waitForTimeout(150);
  check('review dialog has stars and two questions', await page.locator('#revStars .star-btn').count() === 5 && await page.locator('#revHelped').count() === 1 && await page.locator('#revLearned').count() === 1);
  await page.click('#revStars .star-btn[data-n="4"]');
  await page.fill('#revHelped', 'Understood branches finally');
  await page.fill('#revLearned', 'git switch -c makes and moves to a branch');
  await page.click('#revSave'); await page.waitForTimeout(200);
  check('review snippet shows on the card', /git switch -c makes/.test(await page.locator('#srcGrid .src-card >> nth=0').innerText()));
  check('4 stars shown', await page.locator('#srcGrid .src-card >> nth=0 >> .stars-static span:not(.off)').count() === 4);
  await page.reload(); await page.waitForTimeout(700);
  check('review persists after reload', /git switch -c makes/.test(await page.locator('#srcGrid').innerText()));

  // ---- video test ----
  await page.click('#srcTopicList .src-topic[data-topic="Docker"]'); await page.waitForTimeout(250);
  await page.click('#srcGrid .btn-test >> nth=0'); await page.waitForTimeout(250);
  check('test opens in a dialog', await page.locator('#testRoot').isVisible());
  check('5 questions per test', await page.locator('#testRoot .test-progress i').count() === 5);
  const testVid = await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('fn-video-test-seen')); return Object.keys(s)[0]; });
  const firstIds = await page.evaluate(v => JSON.parse(localStorage.getItem('fn-video-test-seen'))[v], testVid);
  const pool = await page.evaluate(v => window.__DP_DATA.tests.filter(q => q.v === v), testVid);
  check('questions come from this video only', firstIds.every(id => id.indexOf(testVid + '-') === 0));
  let wrongLinkOk = null;
  for (let k = 0; k < 5; k++) {
    const qid = firstIds[k];
    const q = pool.find(x => x.id === qid);
    const isTyped = await page.locator('#testTyped').count();
    const answerWrong = k % 2 === 0;
    if (isTyped) {
      await page.fill('#testTyped', answerWrong ? 'definitely-wrong-zz' : q.answerGroups[0][0]);
      await page.keyboard.press('Enter');
    } else {
      const texts = (await page.locator('#testRoot .test-opt span:nth-child(2)').allTextContents()).map(t => t.trim());
      const ci = texts.indexOf(q.a);
      if (ci < 0) { check('correct answer is among the options', false); }
      const pick = answerWrong ? (ci + 1) % texts.length : ci;
      await page.keyboard.press(String(pick + 1));
    }
    await page.waitForTimeout(150);
    const fb = await page.locator('#testFeedback').innerText();
    if (answerWrong) {
      const href = await page.locator('#testFeedback .watch-at').getAttribute('href');
      const okLink = href === 'https://www.youtube.com/watch?v=' + testVid + (q.t ? '&t=' + q.t + 's' : '');
      wrongLinkOk = (wrongLinkOk === null ? true : wrongLinkOk) && okLink && /Not quite/.test(fb);
    } else if (!/Correct!/.test(fb)) { check('right answer marked correct (' + qid + ')', false); }
    await page.click('#testNext'); await page.waitForTimeout(150);
  }
  check('wrong answers show the explanation + a link to the exact timestamp', wrongLinkOk === true);
  check('result screen shows 2/5', /2\/5/.test(await page.locator('#testRoot .ring').innerText()));
  check('missed questions listed with watch links', await page.locator('#testRoot .test-miss').count() === 3 && await page.locator('#testRoot .test-miss .watch-at').count() === 3);
  const res = await page.evaluate(v => JSON.parse(localStorage.getItem('fn-video-tests'))[v], testVid);
  check('best score saved', res.best === 2 && res.of === 5 && res.attempts === 1);
  await page.click('#testRetake'); await page.waitForTimeout(200);
  const secondIds = await page.evaluate(v => JSON.parse(localStorage.getItem('fn-video-test-seen'))[v], testVid);
  const overlap = secondIds.filter(id => firstIds.indexOf(id) > -1).length;
  const freshAvailable = pool.length - 5;
  check('retake prefers questions you have not just seen', overlap === Math.max(0, 5 - freshAvailable));
  await page.keyboard.press('Escape');
  check('card shows the best test score', /Test 2\/5/.test(await page.locator('#srcGrid').innerText()));

  // ---- phone ----
  await page.setViewportSize({ width: 390, height: 844 }); await page.waitForTimeout(200);
  check('no sideways page scroll on the phone', await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));

  await browser.close(); server.close();
  done(errors);
})();
