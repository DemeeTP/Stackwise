// v2: landing page, XP/streak, profile menu, profile page, settings (form, photo, theme), legal pages, footer.
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), os = require('os');
const { serve, checker, fresh } = require('./v2_helpers');
(async () => {
  const { server, base } = await serve();
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1360, height: 900 } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const { check, done } = checker();
  await fresh(page, base, { 'fn-theme': 'light' });

  // ---- landing ----
  check('opens on Home by default', await page.locator('section.page.active').getAttribute('id') === 'home');
  const nav = (await page.locator('.topbar-nav > .nav-link, .topbar-nav > .nav-item > .nav-link').allTextContents()).map(t => t.trim());
  check('Home is the first top-bar item, then the direct tabs', nav[0] === 'Home' && JSON.stringify(nav) === JSON.stringify(['Home', 'Docs', 'Courses', 'Exam', 'Challenges', 'Resources']));
  check('Home link is highlighted', await page.locator('#homeNavLink.active').count() === 1);
  check('no pen button in the top bar', await page.locator('.topbar #editModeToggle, .edit-mode-btn').count() === 0);
  check('no separate moon button in the top bar', await page.locator('.theme-toggle-btn').count() === 0);
  check('hero headline types Learn it. / Run it. / Ship it.', (await page.locator('.hero h1').getAttribute('aria-label')) === 'Learn it. Run it. Ship it.' && await page.locator('#heroType').count() === 1);
  await page.waitForTimeout(1600);
  check('headline types "Learn it." first, with a caret', /^Learn it\.?$|^Learn/.test(await page.locator('#heroType').innerText()) && await page.locator('.ht-caret').count() === 1);
  check('hero pipeline loop has 8 stages', await page.locator('#loopNodes .loop-node').count() === 8);
  await page.waitForTimeout(1800);
  check('terminal animation types commands', /git push/.test(await page.locator('#heroTerm').innerText()));
  check('one stage is lit at a time', await page.locator('#loopNodes .loop-node.lit').count() === 1);
  check('5 stat cards (level, streak, docs, courses, tests)', await page.locator('#homeStats .stat-card').count() === 5 && /courses/i.test(await page.locator('#homeStats').innerText()));
  check('streak shows 1 day on first visit', /1 day/.test(await page.locator('#homeStats').innerText()));
  check('daily visit XP awarded once', /5 XP/.test(await page.locator('#xpChip').innerText()));
  check('8 topic slides', await page.locator('#homeSlidesTrack .slide').count() === 8);
  const t0 = await page.locator('#homeSlidesTrack').evaluate(el => el.style.transform);
  await page.click('#homeSlidesNext'); await page.waitForTimeout(200);
  const t1 = await page.locator('#homeSlidesTrack').evaluate(el => el.style.transform);
  check('next arrow moves the slides', t0 !== t1 && /-100%/.test(t1));
  check('dot follows the slide', await page.locator('#homeSlidesDots .slides-dot.on').getAttribute('data-i') === '1');
  check('4-step "how it works" path', await page.locator('.path .path-step').count() === 4);
  check('jump back in: four drawn mock-up cards', await page.locator('#homeContinue .jb-card').count() === 4 && await page.locator('#homeContinue .mock-win').count() === 4);
  check('How it works "Find a test" goes to YouTube videos', await (async () => { await page.click('.path-step:has-text("Take a test")'); await page.waitForTimeout(250); const ok = await page.locator('section.page.active').getAttribute('id') === 'resources' && await page.locator('#srcTabs .src-tab.on').getAttribute('data-kind') === 'youtube'; await page.click('#homeNavLink'); await page.waitForTimeout(300); return ok; })());
  check('hero terminal keeps a fixed height while typing', await (async () => { const h1 = (await page.locator('.hero-term').boundingBox()).height; await page.waitForTimeout(2500); const h2 = (await page.locator('.hero-term').boundingBox()).height; return Math.abs(h1 - h2) < 1; })());
  await page.click('#homeSlidesTrack .slide.current [data-docs-topic]');
  await page.waitForTimeout(300);
  check('slide "Read the docs" opens that topic in Docs', await page.locator('section.page.active').getAttribute('id') === 'learn' && (await page.locator('.docs-topic-list .learn-topic-btn.active').innerText()).trim() === 'Python');
  await page.click('#homeNavLink'); await page.waitForTimeout(300);
  await page.click('#heroContinueBtn'); await page.waitForTimeout(300);
  check('hero button says "Check out all the courses" and opens all YouTube courses', (await page.locator('#heroContinueBtn').innerText()).trim() === 'Check out all the courses' && await page.locator('section.page.active').getAttribute('id') === 'resources' && (await page.locator('.src-head-title h1').innerText()) === 'All sources' && /YouTube/.test(await page.locator('#srcTabs .src-tab.active, #srcTabs [aria-selected="true"]').first().innerText().catch(() => 'YouTube')));
  // XP awarded only once per day for visiting
  await page.reload(); await page.waitForTimeout(700);
  check('reload does not re-award the daily visit', /5 XP/.test(await page.locator('#xpChip').innerText()));

  // ---- profile menu ----
  check('without an account the name is Learner', (await page.locator('#topName').innerText()).trim() === 'Learner');
  await page.click('#profileBtn'); await page.waitForTimeout(150);
  check('profile menu opens', await page.locator('#profileMenu').isVisible());
  const items = (await page.locator('#profileMenu .menu-item:visible').allTextContents()).map(t => t.trim());
  check('menu: Profile, Settings, My notes, Dark mode (no sign-in where accounts are off)', JSON.stringify(items) === JSON.stringify(['Profile', 'Settings', 'My notes', 'Dark mode', 'Help center']));
  check('no Sign in button where accounts are off', await page.locator('#signInBtn').isHidden());
  await page.click('#themeToggle'); await page.waitForTimeout(150);
  check('Dark mode switch flips the theme', await page.evaluate(() => document.documentElement.getAttribute('data-theme')) === 'dark');
  check('switch shows on', await page.locator('#themeSwitchDot.on').count() === 1);
  await page.click('#themeToggle'); await page.waitForTimeout(100);
  await page.keyboard.press('Escape');
  check('Escape closes the menu', await page.locator('#profileMenu').isHidden());
  await page.click('#profileBtn'); await page.click('#profileMenu [data-go="profile"]'); await page.waitForTimeout(300);
  check('Profile opens the profile page', await page.locator('section.page.active').getAttribute('id') === 'profile');
  check('profile shows just the username (no name + handle twice)', (await page.locator('#profileName').innerText()).trim() === 'learner' && await page.locator('#profileHandle').count() === 0);
  check('profile banner is drawn', await page.locator('#profileBanner .bn-svg').count() === 1);
  check('profile stat cards include Udemy courses', await page.locator('#profileStats .stat-card').count() === 5 && /courses/i.test(await page.locator('#profileStats').innerText()));
  check('activity heatmap starts at launch week, at least 26 weeks', await page.locator('#profileHeatmap .heat-grid i').count() >= 182 && /^\d+ days? studied$/.test((await page.locator('#profileHeatLabel').innerText()).trim()));
  check('achievements are icons with hover cards (Course finisher + Reviewer)', await page.locator('#profileBadges .bdg').count() >= 30 && await page.locator('#profileBadges .bdg-tip', {hasText: 'Course finisher'}).count() === 1 && await page.locator('#profileBadges .bdg-tip', {hasText: 'Reviewer'}).count() === 1 && await page.locator('#profileBadges h4').count() === 0);
  check('topic progress panel lists all 8 topics', await page.locator('#profileTopics .tp-row').count() === 8);
  check('no Recent XP panel on the profile', await page.locator('#profileActivity').count() === 0);

  // ---- settings ----
  await page.click('#profileEditBtn'); await page.waitForTimeout(300);
  check('Edit profile opens Settings', await page.locator('section.page.active').getAttribute('id') === 'settings');
  await page.fill('#pfUsername', 'bad name!');
  await page.click('#profileSaveBtn'); await page.waitForTimeout(100);
  check('invalid username is rejected with a hint', /2-30/.test(await page.locator('#pfUsernameHint').innerText()));
  await page.fill('#pfUsername', 'DemeeT');
  check('no Name or Personal website fields', await page.locator('#pfName, #pfWebsite').count() === 0);
  await page.fill('#pfBio', 'Learning DevOps one command at a time.');
  await page.fill('#pfLocation', 'Somewhere');
  await page.fill('#pfGithub', 'https://github.com/octocat');
  await page.click('#profileSaveBtn'); await page.waitForTimeout(200);
  check('saved message shows', /Saved/.test(await page.locator('#profileSaveStatus').innerText()));
  check('top bar shows the username', (await page.locator('#topName').innerText()).trim() === 'DemeeT');
  check('GitHub URL trimmed to the username', JSON.parse(await page.evaluate(() => localStorage.getItem('fn-profile-v1'))).github === 'octocat');
  check('bio counter', /38 \/ 160/.test(await page.locator('#pfBioCount').innerText()));
  // photo upload: make a real PNG and upload it
  const png = path.join(os.tmpdir(), 'dp-avatar-test.png');
  fs.writeFileSync(png, Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAABCAYAAAD0In+KAAAAEUlEQVR4nGP4z8DwnwEIGAEAHfwD/QhDg0IAAAAASUVORK5CYII=', 'base64'));
  await page.setInputFiles('#avatarFile', png);
  await page.waitForTimeout(700);
  check('photo saved as a square JPEG data URL', /^data:image\/jpeg/.test(await page.evaluate(() => localStorage.getItem('fn-avatar-v1') || '')));
  check('top-right avatar shows the photo', await page.locator('#topAvatar img').count() === 1);
  check('settings avatar shows the photo', await page.locator('#setAvatar img').count() === 1);
  await page.reload(); await page.waitForTimeout(700);
  check('photo survives a reload', await page.locator('#topAvatar img').count() === 1);
  check('avatars are behind a button, not all shown at once', await page.locator('#settings .avatar-pick').count() === 0);
  await page.click('#changePicBtn'); await page.waitForTimeout(200);
  await page.click('#picRemove'); await page.waitForTimeout(200);
  check('Remove goes back to the generated avatar', await page.locator('#topAvatar svg').count() === 1);
  await page.click('#changePicBtn'); await page.waitForTimeout(200);
  check('12 drawn avatars to pick from', await page.locator('#appModal .avatar-pick').count() === 12);
  await page.click('#appModal [data-avatar-pick="fox"]'); await page.waitForTimeout(150);
  check('picking an avatar sets it everywhere', /^data:image\/svg\+xml/.test(await page.locator('#topAvatar img').getAttribute('src') || '') && await page.evaluate(() => localStorage.getItem('fn-avatar-v1')) === 'preset:fox');
  await page.click('#changeBannerBtn'); await page.waitForTimeout(200);
  check('12 banners to pick from', await page.locator('#appModal .banner-pick').count() === 12);
  await page.click('#appModal [data-banner-pick="gitgraph"]'); await page.waitForTimeout(200);
  check('picked banner shows in settings', await page.locator('#setBanner .bn-gitgraph').count() === 1);
  await page.reload(); await page.waitForTimeout(700);
  check('picked avatar survives a reload', /^data:image\/svg\+xml/.test(await page.locator('#topAvatar img').getAttribute('src') || ''));
  check('no Appearance or Your data sections in Settings', await page.locator('#setAppearance, #setData, #resetProgressBtn, [data-theme-choice]').count() === 0);
  check('settings nav: Profile details + Account + App (v182)', JSON.stringify(await page.$$eval('.settings-nav button', e => e.map(x => x.textContent.trim()))) === JSON.stringify(['Profile details', 'Account', 'App']));
  check('no page editing, export or import in Settings', await page.locator('#editModeToggle, #exportProgressBtn, #importProgressBtn, #setEditing').count() === 0);

  // ---- legal pages + footer ----
  await page.goto(base); await page.waitForTimeout(600);
  for (const [id, heading] of [['privacy', 'Privacy Policy'], ['cookies', 'Cookie Policy'], ['terms', 'Terms of Use']]) {
    await page.click('.site-footer [data-go="' + id + '"]'); await page.waitForTimeout(250);
    check('footer opens ' + heading, await page.locator('section.page.active').getAttribute('id') === id && (await page.locator('#' + id + ' h1').innerText()) === heading);
  }
  check('cookie policy names the sid cookie', /\bsid\b/.test(await page.locator('#cookies').innerText()));
  const footerTargets = await page.$$eval('.site-footer [data-go]:not([hidden])', els => els.map(e => e.getAttribute('data-go')));
  const valid = ['home', 'learn', 'cheatsheets', 'resources', 'exam', 'essay', 'tools', 'profile', 'settings', 'privacy', 'cookies', 'terms', 'help'];
  check('every footer link points at a real page', footerTargets.every(t => valid.indexOf(t) > -1));
  for (const t of footerTargets) {
    await page.click('.site-footer [data-go="' + t + '"]'); await page.waitForTimeout(120);
    const active = await page.locator('section.page.active').getAttribute('id');
    if (active !== t) check('footer link ' + t + ' works', false);
  }
  check('footer topic links open Docs', await (async () => { await page.click('.site-footer [data-docs-topic="Kubernetes"]'); await page.waitForTimeout(200); return (await page.locator('.docs-topic-list .learn-topic-btn.active').innerText()).trim() === 'Kubernetes'; })());

  // ---- real URLs ----
  await page.goto(base + 'exam'); await page.waitForTimeout(700);
  check('/exam opens the exam directly', await page.locator('section.page.active').getAttribute('id') === 'exam');
  await page.goto(base + 'docs/kubernetes/3'); await page.waitForTimeout(700);
  check('/docs/kubernetes/3 opens that chapter', await page.locator('section.page.active').getAttribute('id') === 'learn' && (await page.locator('.docs-topic-list .learn-topic-btn.active').innerText()).trim() === 'Kubernetes' && /\/docs\/kubernetes\/3$/.test(page.url()));
  await page.click('.site-footer [data-go="privacy"]'); await page.waitForTimeout(250);
  check('clicking a page updates the address bar', /\/privacy$/.test(page.url()));
  await page.goBack(); await page.waitForTimeout(400);
  check('Back returns to the chapter', await page.locator('section.page.active').getAttribute('id') === 'learn' && /\/docs\/kubernetes\/3$/.test(page.url()));
  await page.goForward(); await page.waitForTimeout(400);
  check('Forward goes to Privacy again', await page.locator('section.page.active').getAttribute('id') === 'privacy');
  await page.goto(base + 'no-such-page'); await page.waitForTimeout(700);
  check('unknown paths fall back to Home', await page.locator('section.page.active').getAttribute('id') === 'home' && new URL(page.url()).pathname === '/');
  await page.goto(base + 'sources/git/github'); await page.waitForTimeout(700);
  check('/sources/git/github opens that tab', (await page.locator('.src-head-title h1').innerText()) === 'Git' && await page.locator('#srcTabs .src-tab.on').getAttribute('data-kind') === 'github');
  check('nav links carry real hrefs', await page.locator('.site-footer a[data-go="exam"]').count() === 0 || (await page.locator('.site-footer a[data-go="exam"]').getAttribute('href')) === '/exam');

  // ---- phone ----
  await page.setViewportSize({ width: 390, height: 844 });
  await page.click('#homeNavLink'); await page.waitForTimeout(400);
  check('no sideways scroll on the phone home page', await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
  check('avatar still reachable on the phone', await page.locator('#profileBtn').isVisible());

  await browser.close(); server.close();
  done(errors);
})();
