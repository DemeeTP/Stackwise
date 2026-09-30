// v2: Sources (topic sidebar, YouTube/Udemy/GitHub tabs, cards, watched, reviews, add/edit/remove)
// and the per-video "Take a test" flow with timestamp links.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const { serve, checker, fresh } = require('./v2_helpers');
(async () => {
  const { server, base } = await serve();
  const lib = JSON.parse(fs.readFileSync(require('./_paths').BOOKMARKS, 'utf8')).items;
  const browser = await browser_launch();
  async function browser_launch(){ return chromium.launch(); }
  const page = await browser.newPage({ viewport: { width: 1360, height: 900 } });
  await page.route('https://www.youtube.com/iframe_api', r => r.fulfill({ status: 200, contentType: 'text/javascript', body: `
    window.__yt = {t: 0, state: -1, opts: null, lastStart: 0, readyDelay: window.__ytDelay || 30};
    window.YT = {Player: function(id, opts){
      window.__yt.made = (window.__yt.made || 0) + 1; var self = this;
      setTimeout(function(){ opts.events && opts.events.onReady && opts.events.onReady({target: self}); }, window.__yt.readyDelay || 30);
      window.__yt.opts = opts; window.__yt.t = opts.playerVars.start || 0; window.__yt.lastStart = window.__yt.t;
      var el = document.getElementById(id); var f = document.createElement('iframe'); f.id = id; el.replaceWith(f);
      this.getIframe = function(){ return f; }; this.destroy = function(){};
      this.getCurrentTime = function(){ return window.__yt.t; };
      this.getDuration = function(){ return window.__DP_DATA.videos[opts.videoId] ? window.__DP_DATA.videos[opts.videoId].len : 600; };
      this.getPlayerState = function(){ return window.__yt.state; };
      this.seekTo = function(s){ window.__yt.t = s; };
      this.playVideo = function(){ window.__yt.state = 1; };
      this.pauseVideo = function(){ window.__yt.state = 2; };
      this.loadVideoById = function(o){ window.__yt.t = o.startSeconds || 0; window.__yt.lastStart = window.__yt.t; };
      this.cueVideoById = this.loadVideoById;
    }};
    setTimeout(function(){ window.onYouTubeIframeAPIReady && window.onYouTubeIframeAPIReady(); }, 10);` }));
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const { check, done } = checker();
  await fresh(page, base, { 'fn-theme': 'light', 'fn-bookmarks-rows-v2': '[]' });
  await page.click('#resourcesNavLink'); await page.click('.mega-side-item[data-mega-tab="sources"]');
  check('Resources → Sources shows YouTube / Udemy / GitHub boxes', JSON.stringify(await page.$$eval('#megaGrid-sources [data-mega-kind]', e => e.map(x => x.getAttribute('data-mega-kind')))) === '["youtube","udemy","github"]');
  await page.click('#megaGrid-sources [data-mega-kind="youtube"]');
  await page.waitForTimeout(600);
  check('the YouTube box opens every YouTube video across topics', (await page.locator('.src-head-title h1').innerText()) === 'All sources' && await page.locator('#srcGrid .src-card').count() === lib.filter(i => /youtube/.test(i.url)).length && /\/sources\/all\/youtube$/.test(page.url()));
  await page.click('#srcTopicList .src-topic[data-topic="Linux"]'); await page.waitForTimeout(300);

  // ---- layout ----
  const topics = (await page.locator('#srcTopicList .src-topic > span:nth-child(2)').allTextContents()).map(t => t.trim());
  check('All topics, then the 8 topics down the left', JSON.stringify(topics) === JSON.stringify(['All topics', 'Linux', 'Python', 'Networking', 'Git', 'Docker', 'Kubernetes', 'Cloud', 'DevOps']));
  const b0 = await page.locator('#srcTopicList .src-topic').nth(1).boundingBox();
  const b1 = await page.locator('#srcTopicList .src-topic').nth(2).boundingBox();
  check('topics are stacked vertically', Math.abs(b0.x - b1.x) < 2 && b1.y > b0.y);
  const tabs = (await page.locator('#srcTabs .src-tab:not([hidden])').allTextContents()).map(t => t.replace(/\d+/g, '').trim());
  check('YouTube / Udemy / GitHub tabs', tabs.slice(0, 3).join('|') === 'YouTube courses|Udemy courses|GitHub projects');
  const linuxVideos = lib.filter(i => i.topic === 'Linux' && /youtube/.test(i.url)).length;
  check('Linux YouTube cards match the library (' + linuxVideos + ')', await page.locator('#srcGrid .src-card').count() === linuxVideos);
  check('YouTube count badge', (await page.locator('#srcTabs [data-count="youtube"]').innerText()) === String(linuxVideos));
  check('cards are boxes with an Open button', await page.locator('#srcGrid .src-card .btn-open').count() === linuxVideos);
  const linuxWithTests = await page.evaluate(() => { const c = {}; window.__DP_DATA.tests.forEach(q => c[q.v] = (c[q.v] || 0) + 1); return Array.from(document.querySelectorAll('#srcGrid .src-card [data-play]')).map(a => a.getAttribute('data-play')).filter((v, i, a) => a.indexOf(v) === i && c[v] >= 3).length; });
  check('every Linux video with questions has a Take a test button', linuxWithTests > 0 && await page.locator('#srcGrid .src-card .btn-test').count() === linuxWithTests);
  const openHref = await page.locator('#srcGrid .src-card .btn-open').first().getAttribute('href');
  check('Watch button plays in the site (YouTube link kept for middle-click)', /youtube\.com\/watch\?v=/.test(openHref) && await page.locator('#srcGrid .src-card .btn-open').first().getAttribute('target') === null && (await page.locator('#srcGrid .src-card .btn-open').first().innerText()).trim() === 'Watch');
  check('no stray scrollbar on the tab row', await page.evaluate(() => { const t = document.getElementById('srcTabs'); return t.scrollHeight <= t.clientHeight + 1; }));
  check('topic blurb is one short line, stats on the right', await page.evaluate(() => { const h = document.querySelector('.src-head'), st = document.getElementById('srcHeadStats'), ti = document.getElementById('srcHeadTitle'); return st.getBoundingClientRect().top < ti.getBoundingClientRect().bottom && st.getBoundingClientRect().left > ti.getBoundingClientRect().left + 200; }));

  // ---- switching topic in the sidebar changes the middle, no dropdown ----
  await page.click('#srcTopicList .src-topic[data-topic="Git"]'); await page.waitForTimeout(250);
  check('clicking a topic shows its videos in the middle', (await page.locator('.src-head-title h1').innerText()) === 'Git' && await page.locator('#srcGrid .src-card').count() === lib.filter(i => i.topic === 'Git' && /youtube/.test(i.url)).length);
  await page.click('#srcTabs [data-kind="github"]'); await page.waitForTimeout(200);
  check('GitHub tab shows the Git repos', await page.locator('#srcGrid .src-card').count() === lib.filter(i => i.topic === 'Git' && /github\.com/.test(i.url)).length && /first-contributions/.test(await page.locator('#srcGrid').innerText()));
  await page.click('#srcTabs [data-kind="udemy"]'); await page.waitForTimeout(200);
  const gitUdemy = lib.filter(i => i.topic === 'Git' && /udemy\.com/.test(i.url)).length;
  check('Udemy tab lists the Git courses (' + gitUdemy + ')', gitUdemy >= 10 && await page.locator('#srcGrid .src-card').count() === gitUdemy);
  check('Udemy cards have course art, length and Open course', await page.locator('#srcGrid .src-card .src-course-art').count() === gitUdemy && /Open course/.test(await page.locator('#srcGrid .src-card').first().innerText()) && await page.locator('#srcGrid .src-card .src-course-art .src-dur').count() === gitUdemy);
  check('Udemy links open udemy.com in a new tab', /^https:\/\/www\.udemy\.com\/course\//.test(await page.locator('#srcGrid .src-card .btn-open').first().getAttribute('href')) && await page.locator('#srcGrid .src-card .btn-open').first().getAttribute('target') === '_blank');

  // ---- no adding, editing or removing: the library is the same for everyone ----
  check('no Add, Edit details, Remove or more menu', await page.locator('#srcAddBtn, [data-more-row], [data-src-add]').count() === 0);
  // ---- level filter + sorting ----
  const lvl = {beginner: lib.filter(i => i.topic === 'Git' && /udemy\.com/.test(i.url) && i.level === 'beginner').length};
  await page.click('[data-src-level="beginner"]'); await page.waitForTimeout(200);
  check('Beginner shows only beginner courses (' + lvl.beginner + ')', await page.locator('#srcGrid .src-card').count() === lvl.beginner && await page.locator('#srcGrid .lvl-pill.lvl-beginner').count() === lvl.beginner);
  await page.click('[data-src-level="all"]'); await page.waitForTimeout(200);
  await page.click('[data-src-quick="short"]'); await page.waitForTimeout(200);
  const secs = await page.$$eval('#srcGrid .src-card', cards => cards.map(c => { const m = (c.querySelector('.src-dur') || {}).textContent || ''; const h = /(\d+)h/.exec(m), mm = /(\d+)m/.exec(m); return (h ? +h[1] * 60 : 0) + (mm ? +mm[1] : 0); }));
  check('Shortest puts the shortest course first', secs.every((v, i) => i === 0 || v >= secs[i - 1]));
  await page.click('[data-src-quick="long"]'); await page.waitForTimeout(200);
  const secs2 = await page.$$eval('#srcGrid .src-card', cards => cards.map(c => { const m = (c.querySelector('.src-dur') || {}).textContent || ''; const h = /(\d+)h/.exec(m), mm = /(\d+)m/.exec(m); return (h ? +h[1] * 60 : 0) + (mm ? +mm[1] : 0); }));
  check('Longest puts the longest first', secs2.every((v, i) => i === 0 || v <= secs2[i - 1]));
  await page.selectOption('#srcSort', 'rec'); await page.waitForTimeout(200);
  // ---- Udemy lecture tracking ----
  const udCard = page.locator('#srcGrid .src-card').first();
  const total = parseInt((await udCard.locator('.ud-of').innerText()).replace(/\D/g, ''), 10);
  const xpU0 = await page.evaluate(() => JSON.parse(localStorage.getItem('fn-xp-v1')).total);
  await udCard.locator('[data-ud-step="1"]').click(); await page.waitForTimeout(150);
  await page.locator('#srcGrid .src-card').first().locator('[data-ud-step="1"]').click(); await page.waitForTimeout(150);
  check('+ counts lectures done', await page.locator('#srcGrid .src-card').first().locator('.ud-num').inputValue() === '2' && await page.locator('#srcGrid .src-card').first().locator('.thumb-progress').count() === 1);
  check('each new lecture gives 2 XP', await page.evaluate(() => JSON.parse(localStorage.getItem('fn-xp-v1')).total) - xpU0 === 4);
  await page.locator('#srcGrid .src-card').first().locator('.ud-num').fill(String(total));
  await page.locator('#srcGrid .src-card').first().locator('.ud-num').dispatchEvent('change'); await page.waitForTimeout(250);
  check('reaching the last lecture finishes the course', /Finished/.test(await page.locator('#srcGrid .src-card').first().innerText()));
  await page.click('#homeNavLink'); await page.waitForTimeout(400);
  check('home counts the finished course', /\b1\s*\/\s*\d+/.test(await page.locator('#homeStats .stat-card:nth-child(4)').innerText()));
  await page.goBack(); await page.waitForTimeout(400);
  await page.locator('#srcGrid .src-card').nth(1).locator('[data-ud-step="1"]').click(); await page.waitForTimeout(150);
  await page.click('#homeNavLink'); await page.waitForTimeout(400);
  check('home offers to continue the Udemy course', /Continue your course/i.test(await page.locator('#homeContinue').innerText()));
  await page.goBack(); await page.waitForTimeout(400);

  // ---- Cloud topic ----
  await page.click('#srcTopicList .src-topic[data-topic="Cloud"]'); await page.waitForTimeout(250);
  check('Cloud Udemy tab lists its courses', await page.locator('#srcGrid .src-card').count() === lib.filter(i => i.topic === 'Cloud' && /udemy\.com/.test(i.url)).length);
  await page.click('#srcTabs [data-kind="youtube"]'); await page.waitForTimeout(200);
  check('the cloud videos moved from DevOps to Cloud', await page.locator('#srcGrid .src-card').count() === lib.filter(i => i.topic === 'Cloud' && /youtube/.test(i.url)).length && /Cloud Computing Explained/.test(await page.locator('#srcGrid').innerText()));
  await page.click('#srcTopicList .src-topic[data-topic="Git"]'); await page.waitForTimeout(200);

  // ---- watched + review ----
  // Since v153 videos only count as watched from real watching; the manual toggle is left for GitHub repos.
  await page.click('#srcTabs [data-kind="youtube"]'); await page.waitForTimeout(200);
  check('YouTube cards have no Mark watched button', await page.locator('#srcGrid .src-card').count() > 0 && await page.locator('#srcGrid [data-watch-row]').count() === 0 && await page.locator('#srcGrid [data-watch-status]').count() === 0);
  await page.click('#srcTabs [data-kind="github"]'); await page.waitForTimeout(200);
  const xp0 = await page.evaluate(() => JSON.parse(localStorage.getItem('fn-xp-v1')).total);
  await page.click('#srcGrid .src-card >> nth=0 >> [data-watch-row]'); await page.waitForTimeout(200);
  const xp1 = await page.evaluate(() => JSON.parse(localStorage.getItem('fn-xp-v1')).total);
  check('marking a repo explored gives 15 XP', xp1 - xp0 === 15);
  check('explored card stands out', /is-watched/.test(await page.locator('#srcGrid .src-card >> nth=0').getAttribute('class')));
  await page.click('#srcGrid .src-card >> nth=0 >> [data-watch-row]'); await page.waitForTimeout(100);
  await page.click('#srcGrid .src-card >> nth=0 >> [data-watch-row]'); await page.waitForTimeout(100);
  check('re-marking does not award XP twice', await page.evaluate(() => JSON.parse(localStorage.getItem('fn-xp-v1')).total) === xp1);
  await page.click('#srcTabs [data-kind="youtube"]'); await page.waitForTimeout(200);
  await page.click('#srcGrid .src-card >> nth=0 >> [data-open-reviews]'); await page.waitForTimeout(300);
  check('Reviews opens the reviews dialog (needs the server here)', await page.locator('#revModal').isVisible() && /study\.demee\.cc/.test(await page.locator('#revModal').innerText()));
  await page.keyboard.press('Escape');

  // ---- video test ----
  await page.click('#srcTopicList .src-topic[data-topic="Docker"]'); await page.waitForTimeout(250);
  await page.click('#srcGrid .btn-test >> nth=0'); await page.waitForTimeout(250);
  check('test opens in a dialog', await page.locator('#testRoot').isVisible());
  const nQ = await page.locator('#testRoot .test-progress i').count();
  const expectN = await page.evaluate(() => { const v = Object.keys(JSON.parse(localStorage.getItem('fn-video-test-seen')))[0]; const d = window.__DP_DATA.videos[v].len / 60; const pool = window.__DP_DATA.tests.filter(q => q.v === v).length; return Math.min(pool, d < 10 ? 3 : d < 20 ? 5 : d < 40 ? 7 : d < 70 ? 9 : d < 120 ? 11 : 14); });
  check('test length follows the video length (' + nQ + ')', nQ === expectN);
  const testVid = await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('fn-video-test-seen')); return Object.keys(s)[0]; });
  const firstIds = await page.evaluate(v => JSON.parse(localStorage.getItem('fn-video-test-seen'))[v], testVid);
  const pool = await page.evaluate(v => window.__DP_DATA.tests.filter(q => q.v === v), testVid);
  check('questions come from this video only', firstIds.every(id => id.indexOf(testVid + '-') === 0));
  let wrongLinkOk = null;
  for (let k = 0; k < nQ; k++) {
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
  const nRight = Math.floor(nQ / 2), nWrong = nQ - nRight;
  check('result screen shows the score', new RegExp(nRight + '/' + nQ).test(await page.locator('#testRoot .ring').innerText()));
  check('missed questions listed with watch links', await page.locator('#testRoot .test-miss').count() === nWrong && await page.locator('#testRoot .test-miss .watch-at').count() === nWrong);
  const res = await page.evaluate(v => JSON.parse(localStorage.getItem('fn-video-tests'))[v], testVid);
  check('best score saved', res.best === nRight && res.of === nQ && res.attempts === 1);
  await page.click('#testRetake'); await page.waitForTimeout(200);
  const secondIds = await page.evaluate(v => JSON.parse(localStorage.getItem('fn-video-test-seen'))[v], testVid);
  const overlap = secondIds.filter(id => firstIds.indexOf(id) > -1).length;
  const freshAvailable = pool.length - nQ;
  check('retake prefers questions you have not just seen', overlap === Math.max(0, nQ - freshAvailable));
  await page.keyboard.press('Escape');
  check('card shows the best test score, updated in place', new RegExp('Retake · best ' + nRight + '/' + nQ).test(await page.locator('#srcGrid').innerText()));

  // ---- watching inside the site (fake YouTube player API) ----
  await page.click('#srcTopicList .src-topic[data-topic="Docker"]'); await page.waitForTimeout(200);
  await page.click('#srcTabs [data-kind="youtube"]'); await page.waitForTimeout(200);
  const vid = await page.locator('#srcGrid .src-card .btn-open').first().getAttribute('data-play');
  await page.click('#srcGrid .src-card .btn-open >> nth=0'); await page.waitForTimeout(600);
  check('Watch opens /watch/<id> in the site', await page.locator('section.page.active').getAttribute('id') === 'watch' && new URL(page.url()).pathname === '/watch/' + vid);
  check('player made with the privacy-enhanced host', await page.evaluate(() => window.__yt && window.__yt.opts.host === 'https://www.youtube-nocookie.com'));
  const vinfo = await page.evaluate(v => window.__DP_DATA.videos[v], vid);
  check('title and channel shown', (await page.locator('#watchTitle').innerText()).length > 5 && (await page.locator('#watchChannel').innerText()) === vinfo.a);
  const chanUrl = await page.evaluate(a => window.__DP_DATA.channels[a], vinfo.a);
  check('Subscribe goes to the channel with the subscribe prompt', (await page.getAttribute('#watchSubscribe', 'href')) === chanUrl + '?sub_confirmation=1' && (await page.getAttribute('#watchSubscribe', 'target')) === '_blank');
  check('all chapters listed', await page.locator('#watchChapters li').count() === vinfo.ch.length);
  check('no Up next, no YouTube button, no player note', await page.locator('#watchNext, #watchOnYt, .watch-note').count() === 0);
  check('channel name links to the channel in a new tab', (await page.getAttribute('#watchChannel', 'href')) === chanUrl && (await page.getAttribute('#watchChannel', 'target')) === '_blank');
  check('YouTube controls are off; ours are there', await page.evaluate(() => window.__yt.opts.playerVars.controls === 0) && await page.locator('#wcPlay').count() === 1 && await page.locator('#wcSeek').count() === 1);
  check('CC button in the bar, off by default', await page.locator('.wc-bar #wcCC').count() === 1 && await page.evaluate(() => window.__yt.opts.playerVars.cc_load_policy === 0) && !(await page.locator('#wcCC').getAttribute('class')).includes('on'));
  await page.hover('.watch-stage'); await page.click('#wcCC');
  check('CC toggles on and is remembered', (await page.locator('#wcCC').getAttribute('class')).includes(' on') && await page.evaluate(() => localStorage.getItem('fn-cc-on')) === '1' && await page.locator('#wcCC').getAttribute('aria-pressed') === 'true');
  await page.click('#wcCC');
  check('CC toggles back off', await page.evaluate(() => localStorage.getItem('fn-cc-on')) === '0');
  // A page load that renders the watch page twice before YouTube is ready must not leave a dead player.
  await page.addInitScript(() => { window.__ytDelay = 1200; });
  await page.goto(base + '/watch/' + vid); await page.waitForTimeout(250);
  await page.evaluate(() => { window.dispatchEvent(new PopStateEvent('popstate')); });
  await page.waitForTimeout(150);
  await page.evaluate(() => { window.dispatchEvent(new PopStateEvent('popstate')); });
  await page.waitForTimeout(1800);
  await page.hover('.watch-stage'); await page.click('#wcHit'); await page.waitForTimeout(300);
  check('double render before ready: one player, and clicking plays', await page.evaluate(() => window.__yt.made) === 1 && await page.evaluate(() => window.__yt.state) === 1);
  await page.evaluate(() => { window.__yt.t = 1300; window.__yt.state = 1; });
  await page.waitForTimeout(3400);
  const saved = await page.evaluate(v => JSON.parse(localStorage.getItem('fn-watch-v1'))[v], vid);
  check('position saved while playing', saved && Math.round(saved.pos) === 1300 && saved.dur === vinfo.len);
  const pct = Math.round(1300 / vinfo.len * 100);
  check('progress shows the percentage watched', (await page.locator('#watchPct').innerText()).indexOf(pct + '% watched') === 0);
  const ch3 = vinfo.ch[3][0];
  await page.click('#watchChapters li:nth-child(4) button'); await page.waitForTimeout(150);
  check('clicking a chapter seeks the player', await page.evaluate(() => window.__yt.t) === ch3);
  await page.evaluate(() => { window.__yt.t = 1300; });
  await page.click('#watchBack'); await page.waitForTimeout(300);
  check('back button returns to Sources', await page.locator('section.page.active').getAttribute('id') === 'resources');
  const card = page.locator('#srcGrid .src-card').first();
  check('card shows a progress bar and Resume', await card.locator('.thumb-progress').count() === 1 && (await card.locator('.btn-open').innerText()).trim() === 'Resume' && /% watched/.test(await card.innerText()));
  await page.click('#homeNavLink'); await page.waitForTimeout(400);
  check('home offers Continue watching', /Continue watching/i.test(await page.locator('#homeContinue').innerText()) && /Resume at/.test(await page.locator('#homeContinue').innerText()));
  await page.click('#homeContinue [data-play]'); await page.waitForTimeout(500);
  check('resuming starts near where you stopped', await page.evaluate(() => window.__yt.t) >= 1290 && await page.evaluate(() => window.__yt.t) <= 1300);
  const xpBefore = await page.evaluate(() => JSON.parse(localStorage.getItem('fn-xp-v1')).total);
  await page.evaluate(d => { window.__yt.t = Math.round(d * 0.93); window.__yt.state = 1; }, vinfo.len);
  await page.waitForTimeout(3400);
  check('reaching 90% marks it watched with XP', await page.evaluate(() => JSON.parse(localStorage.getItem('fn-xp-v1')).total) === xpBefore + 15 && /Watched/.test(await page.locator('#watchPct').innerText()));
  await page.evaluate(() => { window.__yt.state = 2; });
  // a test's "Watch where it's explained" link opens the in-site player at that second
  await page.click('#watchActions [data-test-video]'); await page.waitForTimeout(250);
  for (let k = 0; k < 5; k++) {
    const typed = await page.locator('#testTyped').count();
    if (typed) { await page.fill('#testTyped', 'zzz-wrong'); await page.keyboard.press('Enter'); }
    else await page.click('#testRoot .test-opt >> nth=0');
    await page.waitForTimeout(120);
    if (await page.locator('#testFeedback .watch-at').count()) break;
    await page.click('#testNext'); await page.waitForTimeout(120);
  }
  const link = page.locator('#testFeedback .watch-at');
  if (await link.count()) {
    const want = parseInt(((await link.getAttribute('href')).match(/t=(\d+)/) || [0, 0])[1], 10);
    await link.click(); await page.waitForTimeout(400);
    check('watch-at link seeks the in-site player', await page.locator('#appModal').isHidden() && await page.evaluate(() => window.__yt.t) === want);
  }

  // ---- phone ----
  await page.setViewportSize({ width: 390, height: 844 }); await page.waitForTimeout(200);
  check('no sideways page scroll on the phone', await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));

  await browser.close(); server.close();
  done(errors);
})();
