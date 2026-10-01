// v121: accounts in the browser against the local Pages server (wrangler pages dev + D1):
// sign in, progress sync, public reviews (like / reply / delete), profiles, friends,
// private profiles, banner + picture, log out clears the browser.
// Needs: bash api/reset_db.sh && bash api/start_wr.sh
const { chromium } = require('playwright');
// A new name every run: other suites (and earlier runs) may already have made 'alice'.
const AL = 'al' + Date.now().toString(36), AL_EMAIL = new RegExp(AL + '@example\.test');
// this run's own review (earlier runs leave theirs on the same video)
const MINE = '.rev-item:has([data-user="' + AL + '"])';
const B = require('./_paths').BASE;
const SH = require('path').join(require('./_paths').SHOTS, 'dp-shots') + require('path').sep; require('fs').mkdirSync(SH, { recursive: true });
const fails = []; const check = (n, c) => { if (!c) fails.push(n); console.log((c ? 'PASS' : 'FAIL') + ' - ' + n); };
(async () => {
  const browser = await chromium.launch();
  const errors = [];
  async function newUser(){
    const ctx = await browser.newContext({ viewport: { width: 1360, height: 900 } });
    const page = await ctx.newPage();
    page.on('pageerror', e => errors.push(e.message));
    await page.route(/i\.ytimg\.com|fonts\.g|youtube\.com/, r => r.abort());
    return page;
  }
  const a = await newUser();
  // guest with local progress
  await a.goto(B + '/');
  await a.evaluate(() => { localStorage.clear(); localStorage.setItem('fn-docs-read', JSON.stringify({'Linux:0': 1700000000000, 'Git:2': 1700000000001})); localStorage.setItem('fn-learn-notes-Linux', 'my private linux note'); localStorage.setItem('fn-reviews-v1', JSON.stringify({'yt:7aRjGIhwyQM': {stars: 5, helped: 'Old local review', learned: ''}})); localStorage.setItem('fn-profile-v1', JSON.stringify({username: 'AliceLocal', name: 'Alice Local'})); });
  await a.reload(); await a.waitForTimeout(1500);
  check('guest top bar: Sign in, no avatar/name/XP', await a.isVisible('#signInBtn') && !(await a.isVisible('#profileBtn')) && !(await a.isVisible('#xpChip')) && await a.isVisible('#guestThemeBtn'));
  check('guest home: no personal stats, a sign-up call to action', !(await a.isVisible('#homeStats')) && await a.isVisible('.guest-cta'));
  await a.click('#signInBtn'); await a.waitForTimeout(500);
  check('Sign in opens a dropdown under the button with Google and GitHub', await a.isVisible('#signinDrop') && await a.locator('#signinDrop .oauth-google').count() === 1 && await a.locator('#signinDrop .oauth-github').count() === 1 && new URL(a.url()).pathname === '/');
  await a.screenshot({ path: SH + 'signin_drop.png' });
  await a.keyboard.press('Escape');
  check('Escape closes it', await a.locator('#signinDrop').isHidden());
  await a.click('.guest-cta [data-action="signin"]'); await a.waitForTimeout(500);
  check('"Start learning free" drops it down and highlights Google', await a.isVisible('#signinDrop') && await a.locator('#signinDrop .oauth-google.pulse').count() === 1);
  await a.keyboard.press('Escape');
  // the learning pages are behind the sign-in: a Docs link shows a read-only preview (v150), any click opens sign up
  await a.goto(B + '/docs/linux/1'); await a.waitForTimeout(1500);
  check('a Docs link shows the guest preview of the Docs', await a.locator('section.page.active').getAttribute('id') === 'learn' && await a.evaluate(() => document.body.classList.contains('guest-preview')));
  await a.locator('#learn p').first().click({ force: true }); await a.waitForTimeout(500);
  check('a click in the preview opens the sign-in dropdown', await a.isVisible('#signinDrop') && /open the Docs/.test(await a.locator('#signinDrop .si-for').innerText()));
  check('the sign-in buttons carry the page to come back to', /next=%2Fdocs%2Flinux%2F1/.test(await a.getAttribute('#signinDrop .oauth-google', 'href')));
  await a.goto(B + '/'); await a.waitForTimeout(1200);
  await a.click('#resourcesNavLink'); await a.waitForTimeout(300);
  check('guests can open the Resources menu', await a.isVisible('#resourcesMega'));
  // guests get one free chapter (Linux 1): any other topic asks them to sign up first
  await a.click('#megaGrid-docs .mega-tile[data-topic="Git"]'); await a.waitForTimeout(500);
  check('...another topic in it asks to sign up, no chapter shown', await a.isVisible('#signinDrop') && await a.locator('section.page.active').getAttribute('id') !== 'learn');
  await a.keyboard.press('Escape'); await a.waitForTimeout(200);
  await a.click('#resourcesNavLink'); await a.waitForTimeout(300);
  await a.click('#megaGrid-docs .mega-tile[data-topic="Linux"]'); await a.waitForTimeout(500);
  check('...and Linux opens the free first chapter as a read-only preview', await a.locator('section.page.active').getAttribute('id') === 'learn' && await a.evaluate(() => document.body.classList.contains('guest-preview')) && new URL(a.url()).pathname === '/docs/linux/1');
  await a.goto(B + '/docs/git/3'); await a.waitForTimeout(1500);
  check('typing another chapter address lands on the free chapter with sign up open', new URL(a.url()).pathname === '/docs/linux/1' && await a.isVisible('#signinDrop'));
  await a.goto(B + '/'); await a.waitForTimeout(1200);
  await a.click('#heroContinueBtn'); await a.waitForTimeout(400);
  check('the home hero button starts the guest tour (v152)', await a.locator('.tour-card').isVisible() && !(await a.isVisible('#signinDrop')));
  await a.click('.tour-card [data-tour="end"]'); await a.waitForTimeout(300);
  check('the tour closes with its X', await a.locator('.tour-card').count() === 0);
  // no refresh: page stays put (same scroll, hero not restarted), only the dropdown comes down
  await a.evaluate(() => { window.scrollTo(0, 600); window.__stay = 1; }); await a.waitForTimeout(300);
  const heroBefore = await a.locator('#heroType').innerText();
  await a.locator('#loopNodes .loop-node[aria-label^="Deploy:"]').scrollIntoViewIfNeeded().catch(() => {});
  const y0 = await a.evaluate(() => window.scrollY);
  await a.locator('#loopNodes .loop-node[aria-label^="Deploy:"]').click(); await a.waitForTimeout(500);
  check('guest click on a loop stage: dropdown only, no scroll jump or page change', await a.isVisible('#signinDrop') && await a.evaluate(() => window.scrollY) === y0 && new URL(a.url()).pathname === '/' && await a.evaluate(() => window.__stay) === 1 && /open the Docs/.test(await a.locator('#signinDrop .si-for').innerText()));
  check('...and it remembers where you were headed', /next=%2Fdocs%2Fkubernetes%2F3/.test(await a.getAttribute('#signinDrop .oauth-google', 'href')));
  const box = await a.locator('#signinDrop').boundingBox();
  check('the dropdown is on screen (sticky top bar)', box && box.y >= 0 && box.y < 200);
  await a.keyboard.press('Escape');
  await a.click('#signInBtn'); await a.waitForTimeout(300);
  check('opening Sign in yourself afterwards has no stale "open the Docs" line', await a.locator('#signinDrop .si-for').count() === 0);
  await a.keyboard.press('Escape');
  // middle click on the logo opens a new tab
  await a.goto(B + '/privacy'); await a.waitForTimeout(1000);
  const [tab] = await Promise.all([a.context().waitForEvent('page', {timeout: 5000}).catch(() => null), a.click('#brandHomeBtn', {button: 'middle'})]);
  check('middle-clicking the logo opens Home in a new tab', !!tab && /\/$/.test(tab.url()));
  if (tab) await tab.close();
  // Sign up vs Log in: the header only has Sign up; the dropdown links to Log in. Log in never creates an account
  await a.goto(B + '/'); await a.waitForTimeout(1200);
  check('the header has no separate Log in button', await a.locator('#logInBtn').count() === 0);
  await a.click('#signInBtn'); await a.waitForTimeout(300);
  check('Sign up opens the dropdown with sign-up links and no tabs', /mode=signup/.test(await a.getAttribute('#signinDrop .oauth-google', 'href')) && /Sign up with Google/.test(await a.locator('#signinDrop .oauth-google').innerText()) && await a.locator('#signinDrop .si-tabs').count() === 0);
  await a.click('#signinDrop .si-switch [data-si-mode="login"]'); await a.waitForTimeout(200);
  check('"Log in" switches to log-in links and the dropdown stays open', await a.isVisible('#signinDrop') && /mode=login/.test(await a.getAttribute('#signinDrop .oauth-google', 'href')) && /Log in with Google/.test(await a.locator('#signinDrop .oauth-google').innerText()));
  await a.click('#signinDrop .si-switch [data-si-mode="signup"]'); await a.waitForTimeout(200);
  check('"Create an account" switches back to Sign up and keeps it open', await a.isVisible('#signinDrop') && /mode=signup/.test(await a.getAttribute('#signinDrop .oauth-google', 'href')));
  await a.keyboard.press('Escape');
  await a.goto(B + '/auth/dev?user=ghost&mode=login&next=/'); await a.waitForTimeout(3000);
  check('logging in with no account: not signed in, told to sign up first', await a.isVisible('#signInBtn') && await a.isVisible('#signinDrop') && /Sign up first/i.test(await a.locator('#signinDrop .si-notice').innerText()) && /Create your free account/.test(await a.locator('#signinDrop h2').innerText()));
  const ghost = await a.evaluate(() => fetch('/api/users/ghost').then(r => r.status));
  check('...and no account was created', ghost === 404);
  await a.keyboard.press('Escape');
  // sign up (test-only route): a new account picks its username
  await a.goto(B + '/auth/dev?user=' + AL + '&next=/'); await a.waitForTimeout(3500);
  check('first sign-in asks for a username, prefilled with the one used before', await a.isVisible('.welcome-modal') && await a.inputValue('#wlUser') === 'AliceLocal' && AL_EMAIL.test(await a.locator('.welcome-modal .email-ro').innerText()));
  await a.screenshot({ path: SH + 'welcome.png' });
  await a.fill('#wlUser', AL); await a.click('#wlSave'); await a.waitForTimeout(900);
  check('signed in: avatar menu back, Sign in hidden, menu says Log out', !(await a.isVisible('#signInBtn')) && await a.isVisible('#profileBtn') && await a.locator('#profileMenu [data-action="logout"]').count() === 1 && await a.isVisible('#notifBtn'));
  check('the welcome step saved the username (no separate name)', (await a.evaluate(() => fetch('/api/me').then(r => r.json()))).user.username === AL && await a.locator('#wlName').count() === 0);
  const prog = await a.evaluate(() => fetch('/api/progress').then(r => r.json()));
  check('local progress was sent to the account (read ticks by chapter id)', prog.items['fn-docs-read'] && /linux\/finding-your-way-around/.test(prog.items['fn-docs-read'].v) && prog.items['fn-learn-notes-Linux'] && prog.items['fn-learn-notes-Linux'].v === 'my private linux note');
  const me = await a.evaluate((n) => fetch('/api/users/' + n).then(r => r.json()), AL);
  check('old local review became a public review', me.reviews && me.reviews.length === 1 && me.reviews[0].stars === 5 && /Old local review/.test(me.reviews[0].body));
  check('notes are never part of the public profile', !JSON.stringify(me).includes('private linux note'));

  // write a review from the watch page
  await a.goto(B + '/watch/7aRjGIhwyQM'); await a.waitForTimeout(1500);
  await a.click('.btn-reviews'); await a.waitForTimeout(800);
  check('reviews modal: one box asking what it helped with, no placeholder', await a.locator('#revModal .rev-q').innerText() === 'What did it help you with?' && (await a.getAttribute('#revBody', 'placeholder')) === null && await a.locator('#revModal textarea').count() === 1);
  await a.click('#revStarPick .star-btn[data-n="4"]');
  await a.fill('#revBody', 'Finally got how systemd units work.');
  await a.click('#revPost'); await a.waitForTimeout(1000);
  check('review updated and listed', /systemd units/.test(await a.locator('#revModal .rev-list').innerText()));
  await a.screenshot({ path: SH + 'reviews.png' });
  await a.keyboard.press('Escape');

  // banner + visibility
  await a.goto(B + '/settings'); await a.waitForTimeout(1200);
  await a.click('#changeBannerBtn'); await a.waitForTimeout(400);
  check('banner picker shows 12 banners', await a.locator('.banner-pick').count() === 12);
  await a.screenshot({ path: SH + 'banners.png' });
  await a.click('[data-banner-pick="aurora"]'); await a.waitForTimeout(800);
  await a.click('#changePicBtn'); await a.waitForTimeout(400);
  check('picture picker shows 12 drawn avatars + upload', await a.locator('.avatar-pick').count() === 12 && await a.locator('#picUpload').count() === 1);
  await a.click('[data-avatar-pick="owl"]'); await a.waitForTimeout(800);
  const meNow = await a.evaluate(() => fetch('/api/me').then(r => r.json()));
  check('banner and picture saved to the account', meNow.user.banner === 'aurora' && meNow.user.avatar === 'preset:owl');
  check('settings has no page editing, export or import', await a.locator('#editModeToggle, #exportProgressBtn, #importProgressBtn').count() === 0);
  check('settings shows the email read-only, apart from the username', AL_EMAIL.test(await a.locator('#pfEmail').innerText()) && await a.inputValue('#pfUsername') === AL);
  await a.screenshot({ path: SH + 'settings_in.png' });

  // bob: likes, replies, friend request
  const b = await newUser();
  await b.goto(B + '/auth/dev?user=bob&next=/'); await b.waitForTimeout(2500);
  await b.goto(B + '/watch/7aRjGIhwyQM'); await b.waitForTimeout(1200);
  await b.click('.btn-reviews'); await b.waitForTimeout(900);
  await b.click(MINE + ' .rev-vote.up'); await b.waitForTimeout(700);
  check('like counts up', (await b.locator(MINE + ' .rev-vote.up span').first().innerText()) === '1');
  await b.click(MINE + ' [data-reply-open]'); await b.waitForTimeout(300);
  await b.fill('#revReplyText', 'Same here, thanks!');
  await b.click('[data-reply-send]'); await b.waitForTimeout(900);
  check('reply shows under the review', /Same here/.test(await b.locator(MINE + ' .rev-replies').innerText()));
  await b.click(MINE + ' .user-link'); await b.waitForTimeout(1500);
  check('clicking the author opens their profile at /u/alice', new URL(b.url()).pathname === '/u/' + AL && new RegExp(AL, 'i').test(await b.locator('#userPage h1').innerText()));
  check('no friend buttons on profiles', await b.locator('[data-friend-act]').count() === 0);
  await b.screenshot({ path: SH + 'user_page.png' });

  // alice: likes and replies show once as pop-ups; the bell is only for news
  await a.goto(B + '/'); await a.waitForTimeout(2500);
  const tt = (await a.locator('.toast').allInnerTexts()).join(' | ');
  check('likes/replies make no pop-up (only XP does)', !/bob|new things|liked|replied/.test(tt));
  await a.click('#notifBtn'); await a.waitForTimeout(700);
  const ntxt = await a.locator('#notifPanel').innerText();
  check('bell has news only, no tabs', /News/.test(ntxt) && !/liked your review/.test(ntxt) && await a.locator('.notif-tabs').count() === 0);
  await a.screenshot({ path: SH + 'notifications.png' });
  await a.keyboard.press('Escape');
  await a.keyboard.press('Escape');
  await a.goto(B + '/profile'); await a.waitForTimeout(2000);
  check('own profile lists your reviews, no friends panel', /systemd/.test(await a.locator('#myReviewsBody').innerText()) && await a.locator('#friendsBody, #peopleQ').count() === 0);
  check('profile banner is the chosen one', await a.locator('#profileBanner .bn-aurora').count() === 1);
  check('no Copy link button on the profile', await a.locator('#copyProfileLink').count() === 0);
  await a.screenshot({ path: SH + 'profile_in.png', fullPage: true });

  // guests can read a public profile's reviews, but not post
  const guest = await newUser();
  await guest.goto(B + '/u/' + AL); await guest.waitForTimeout(1800);
  await guest.click('#userPage .my-review'); await guest.waitForTimeout(900);
  check('guest reads reviews, gets "Sign in to write a review."', await guest.locator(MINE).count() === 1 && (await guest.locator('.rev-signin').innerText()).trim().startsWith('Sign in to write a review.') && await guest.locator('#revBody').count() === 0);
  await guest.keyboard.press('Escape');

  // private profile: guests can't see, friends can
  await a.goto(B + '/settings'); await a.waitForTimeout(1200);
  await a.click('[data-vis="private"]'); await a.waitForTimeout(900);
  check('Private is picked (no pop-up: only XP pop-ups show)', await a.locator('[data-vis="private"].on').count() === 1 && await a.locator('.toast .toast-icon.priv').count() === 0);
  await a.screenshot({ path: SH + 'vis_private.png' });
  await guest.goto(B + '/u/' + AL); await guest.waitForTimeout(1800);
  check('guest sees a private profile, no reviews', await guest.locator('.user-private').count() === 1 && !(/systemd/.test(await guest.locator('#userPage').innerText())));
  await a.goto(B + '/profile'); await a.waitForTimeout(1500);
  check('you still see your own private profile', /systemd/.test(await a.locator('#myReviewsBody').innerText()));

  // sync across devices: bob marks a chapter read on device 1, device 2 gets it
  await b.evaluate(() => { var r = JSON.parse(localStorage.getItem('fn-docs-read') || '{}'); r['Docker:1'] = Date.now(); localStorage.setItem('fn-docs-read', JSON.stringify(r)); });
  await b.waitForTimeout(6000);
  const b2 = await newUser();
  await b2.goto(B + '/auth/dev?user=bob&next=/'); await b2.waitForTimeout(4000);
  check('second device gets the synced progress (an old-style tick arrives as its chapter id)', /docker\/working-with-docker/.test(await b2.evaluate(() => localStorage.getItem('fn-docs-read') || '')));

  // log out clears this browser
  await a.goto(B + '/settings'); await a.waitForTimeout(1200);
  check('Settings > Account is just the Delete account row', await a.locator('#accountBody .danger-row #deleteAccountBtn').count() === 1 && await a.locator('#accountBody .acct-card, #accountBody [data-action="logout"]').count() === 0 && !/@/.test(await a.locator('#accountBody').innerText()));
  await a.click('#deleteAccountBtn'); await a.waitForTimeout(300);
  check('Delete opens its own confirm message', await a.isVisible('#delConfirm') && await a.locator('#delOk').isDisabled());
  await a.click('#delCancel'); await a.waitForTimeout(200);
  await a.click('#profileBtn'); await a.waitForTimeout(200);
  await a.click('#profileMenu [data-action="logout"]'); await a.waitForTimeout(3000);
  const left = await a.evaluate(() => Object.keys(localStorage).filter(k => k.indexOf('fn-') === 0 && k !== 'fn-theme' && k !== 'fn-xp-v1' && k !== 'fn-bookmarks-rows-v2'));
  check('log out: notes and progress are gone from the browser', !left.includes('fn-learn-notes-Linux') && !left.includes('fn-docs-read'));
  check('log out: Sign in shows again', await a.isVisible('#signInBtn'));

  console.log('Errors:', errors);
  await browser.close();
  if (errors.length) fails.push('page errors');
  console.log(fails.length ? '\nFAILURES: ' + fails.join(', ') : '\nAll checks passed.');
  process.exit(fails.length ? 1 : 0);
})();
