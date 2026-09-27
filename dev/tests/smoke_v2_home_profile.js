// v2: landing page, XP/streak, profile menu, profile page, settings (form, photo, theme), legal pages, footer.
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), os = require('os');
const { serve, checker, fresh } = require('./v2_helpers');
(async () => {
  const { server, base } = await serve({ me: 'Demee' });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1360, height: 900 } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const { check, done } = checker();
  await fresh(page, base, { 'fn-theme': 'light' });

  // ---- landing ----
  check('opens on Home by default', await page.locator('section.page.active').getAttribute('id') === 'home');
  const nav = (await page.locator('.topbar-nav > .nav-link, .topbar-nav > .nav-item > .nav-link').allTextContents()).map(t => t.trim());
  check('Home is the first top-bar item, no separate Exam link', nav[0] === 'Home' && nav.length === 2 && nav.indexOf('Exam') < 0);
  check('Home link is highlighted', await page.locator('#homeNavLink.active').count() === 1);
  check('no pen button in the top bar', await page.locator('.topbar #editModeToggle, .edit-mode-btn').count() === 0);
  check('no separate moon button in the top bar', await page.locator('.theme-toggle-btn').count() === 0);
  check('hero headline', /Learn it\.\s*Run it\.\s*Ship it\./.test(await page.locator('.hero h1').innerText()));
  check('hero pipeline loop has 8 stages', await page.locator('#loopNodes .loop-node').count() === 8);
  await page.waitForTimeout(1800);
  check('terminal animation types commands', /git push/.test(await page.locator('#heroTerm').innerText()));
  check('one stage is lit at a time', await page.locator('#loopNodes .loop-node.lit').count() === 1);
  check('4 stat cards (level, streak, docs, tests)', await page.locator('#homeStats .stat-card').count() === 4);
  check('streak shows 1 day on first visit', /1 day/.test(await page.locator('#homeStats').innerText()));
  check('daily visit XP awarded once', /5 XP/.test(await page.locator('#xpChip').innerText()));
  check('8 topic slides', await page.locator('#homeSlidesTrack .slide').count() === 8);
  const t0 = await page.locator('#homeSlidesTrack').evaluate(el => el.style.transform);
  await page.click('#homeSlidesNext'); await page.waitForTimeout(200);
  const t1 = await page.locator('#homeSlidesTrack').evaluate(el => el.style.transform);
  check('next arrow moves the slides', t0 !== t1 && /-100%/.test(t1));
  check('dot follows the slide', await page.locator('#homeSlidesDots .slides-dot.on').getAttribute('data-i') === '1');
  check('4-step "how it works" path', await page.locator('.path .path-step').count() === 4);
  check('continue cards render', await page.locator('#homeContinue .continue-card').count() === 3);
  await page.click('#homeSlidesTrack .slide.current [data-docs-topic]');
  await page.waitForTimeout(300);
  check('slide "Read the docs" opens that topic in Docs', await page.locator('section.page.active').getAttribute('id') === 'learn' && (await page.locator('.docs-topic-list .learn-topic-btn.active').innerText()).trim() === 'Python');
  await page.click('#homeNavLink'); await page.waitForTimeout(300);
  await page.click('#heroContinueBtn'); await page.waitForTimeout(300);
  check('hero Continue button reopens the last Docs chapter', await page.locator('section.page.active').getAttribute('id') === 'learn');
  // XP awarded only once per day for visiting
  await page.reload(); await page.waitForTimeout(700);
  check('reload does not re-award the daily visit', /5 XP/.test(await page.locator('#xpChip').innerText()));

  // ---- profile menu ----
  check('profile shows the signed-in username from /__me', (await page.locator('#topName').innerText()).trim() === 'Demee');
  await page.click('#profileBtn'); await page.waitForTimeout(150);
  check('profile menu opens', await page.locator('#profileMenu').isVisible());
  const items = (await page.locator('#profileMenu .menu-item').allTextContents()).map(t => t.trim());
  check('menu: Profile, Settings, Dark mode, Log out', JSON.stringify(items) === JSON.stringify(['Profile', 'Settings', 'Dark mode', 'Log out']));
  const sepBeforeLogout = await page.evaluate(() => { const lo = document.querySelector('#profileMenu [data-action="logout"]'); return lo.previousElementSibling && lo.previousElementSibling.classList.contains('menu-sep'); });
  check('a line sits above Log out', sepBeforeLogout);
  await page.click('#themeToggle'); await page.waitForTimeout(150);
  check('Dark mode switch flips the theme', await page.evaluate(() => document.documentElement.getAttribute('data-theme')) === 'dark');
  check('switch shows on', await page.locator('#themeSwitchDot.on').count() === 1);
  await page.click('#themeToggle'); await page.waitForTimeout(100);
  await page.keyboard.press('Escape');
  check('Escape closes the menu', await page.locator('#profileMenu').isHidden());
  await page.click('#profileBtn'); await page.click('#profileMenu [data-go="profile"]'); await page.waitForTimeout(300);
  check('Profile opens the profile page', await page.locator('section.page.active').getAttribute('id') === 'profile');
  check('profile shows @username', (await page.locator('#profileHandle').innerText()).trim() === '@Demee');
  check('profile stat cards', await page.locator('#profileStats .stat-card').count() === 4);
  check('activity heatmap has 18 weeks of days', await page.locator('#profileHeatmap i').count() === 126);
  check('achievements listed', await page.locator('#profileBadges .badge').count() === 12);
  check('recent XP lists the daily visit', /Daily visit/.test(await page.locator('#profileActivity').innerText()));

  // ---- settings ----
  await page.click('#profileEditBtn'); await page.waitForTimeout(300);
  check('Edit profile opens Settings', await page.locator('section.page.active').getAttribute('id') === 'settings');
  check('username prefilled from the login', await page.inputValue('#pfUsername') === 'Demee');
  await page.fill('#pfUsername', 'bad name!');
  await page.click('#profileSaveBtn'); await page.waitForTimeout(100);
  check('invalid username is rejected with a hint', /2-30/.test(await page.locator('#pfUsernameHint').innerText()));
  await page.fill('#pfUsername', 'DemeeT');
  await page.fill('#pfName', 'Deme');
  await page.fill('#pfBio', 'Learning DevOps one command at a time.');
  await page.fill('#pfLocation', 'Somewhere');
  await page.fill('#pfGithub', 'https://github.com/octocat');
  await page.click('#profileSaveBtn'); await page.waitForTimeout(200);
  check('saved message shows', /Saved/.test(await page.locator('#profileSaveStatus').innerText()));
  check('top bar name updates', (await page.locator('#topName').innerText()).trim() === 'Deme');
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
  await page.click('#avatarRemoveBtn'); await page.waitForTimeout(200);
  check('Remove goes back to the generated avatar', await page.locator('#topAvatar svg').count() === 1);
  check('12 drawn avatars to pick from', await page.locator('#avatarGallery .avatar-pick').count() === 12);
  await page.click('#avatarGallery [data-avatar-pick="fox"]'); await page.waitForTimeout(150);
  check('picking an avatar sets it everywhere', /^data:image\/svg\+xml/.test(await page.locator('#topAvatar img').getAttribute('src') || '') && await page.locator('#avatarGallery .avatar-pick.on').count() === 1);
  await page.reload(); await page.waitForTimeout(700);
  check('picked avatar survives a reload', /^data:image\/svg\+xml/.test(await page.locator('#topAvatar img').getAttribute('src') || ''));
  // side nav follows the scroll
  await page.evaluate(() => { const el = document.getElementById('setData'); window.scrollTo(0, el.getBoundingClientRect().top + scrollY - 100); }); await page.waitForTimeout(400);
  check('settings nav highlights the section in view', (await page.locator('.settings-nav button.on').innerText()).trim() === 'Your data');
  check('settings nav stays on screen while scrolling', await page.evaluate(() => { const r = document.querySelector('.settings-nav').getBoundingClientRect(); return r.top >= 0 && r.top < 200; }));
  await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(200);
  await page.click('#avatarRemoveBtn'); await page.waitForTimeout(150);
  await page.click('[data-theme-choice="dark"]'); await page.waitForTimeout(100);
  check('theme: Dark', await page.evaluate(() => document.documentElement.getAttribute('data-theme')) === 'dark' && await page.evaluate(() => localStorage.getItem('fn-theme')) === 'dark');
  await page.click('[data-theme-choice="system"]'); await page.waitForTimeout(100);
  check('theme: System clears the saved choice', await page.evaluate(() => localStorage.getItem('fn-theme')) === null);
  check('System button marked on', await page.locator('[data-theme-choice="system"].on').count() === 1);
  await page.click('[data-theme-choice="light"]');
  // edit mode lives in Settings now
  await page.click('#editModeToggle'); await page.waitForTimeout(100);
  check('Edit page text toggle turns edit mode on', await page.evaluate(() => document.body.classList.contains('edit-mode')) && await page.getAttribute('#editModeToggle', 'aria-pressed') === 'true');
  await page.click('#editModeToggle');
  // export
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#exportProgressBtn')]);
  const exported = JSON.parse(fs.readFileSync(await dl.path(), 'utf8'));
  check('export has the XP and profile', !!exported.data['fn-xp-v1'] && !!exported.data['fn-profile-v1']);
  // reset dialog (custom, not a browser confirm)
  await page.click('#resetProgressBtn'); await page.waitForTimeout(150);
  check('reset asks in a styled dialog', await page.locator('#appModal').isVisible() && /Reset your progress/.test(await page.locator('#appModal').innerText()));
  await page.click('#resetCancel');
  check('cancel keeps XP', !!(await page.evaluate(() => localStorage.getItem('fn-xp-v1'))));

  // ---- log out ----
  await page.click('#profileBtn'); await page.click('#profileMenu [data-action="logout"]');
  await page.waitForTimeout(400);
  check('Log out goes to /__logout on the real site', /\/__logout$/.test(page.url()));

  // ---- legal pages + footer ----
  await page.goto(base); await page.waitForTimeout(600);
  for (const [id, heading] of [['privacy', 'Privacy Policy'], ['cookies', 'Cookie Policy'], ['terms', 'Terms of Use']]) {
    await page.click('.site-footer [data-go="' + id + '"]'); await page.waitForTimeout(250);
    check('footer opens ' + heading, await page.locator('section.page.active').getAttribute('id') === id && (await page.locator('#' + id + ' h1').innerText()) === heading);
  }
  check('cookie policy names the site_session cookie', /site_session/.test(await page.locator('#cookies').innerText()));
  const footerTargets = await page.$$eval('.site-footer [data-go]', els => els.map(e => e.getAttribute('data-go')));
  const valid = ['home', 'learn', 'cheatsheets', 'resources', 'exam', 'essay', 'tools', 'profile', 'settings', 'privacy', 'cookies', 'terms'];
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
