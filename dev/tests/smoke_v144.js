// v144: exam countdown + back, sample answer toggle, XP-only pop-ups, loop nodes after Back,
// search closes on outside click, notes page, challenges, watch lock, dashboard origin, ad preview.
const { chromium } = require('playwright');
const B = require('./_paths').BASE;
let fails = 0; const check = (name, ok) => { console.log((ok ? 'ok   ' : 'FAIL ') + name); if (!ok) fails++; };
(async () => {
  const br = await chromium.launch();
  const errors = [];
  const mk = async (vp) => { const c = await br.newContext({ viewport: vp || { width: 1440, height: 950 } }); const p = await c.newPage(); p.on('pageerror', e => errors.push(e.message)); return p; };
  const p = await mk();
  await p.goto(B + '/auth/dev?user=v144u' + Date.now() % 10000 + '&next=/'); await p.waitForTimeout(2800); await p.keyboard.press('Escape');
  // footer colour = page colour
  check('footer has no own background', await p.evaluate(() => getComputedStyle(document.querySelector('.site-footer')).backgroundColor === 'rgba(0, 0, 0, 0)'));
  // loop node works again after Back
  await p.locator('#home .loop-node').nth(1).click(); await p.waitForTimeout(1000);
  check('Code opens Python docs', /\/docs\/python\//.test(p.url()));
  await p.goBack(); await p.waitForTimeout(1200);
  await p.locator('#home .loop-node').nth(1).click(); await p.waitForTimeout(1000);
  check('...and again after Back', /\/docs\/python\//.test(p.url()));
  // search closes when clicking elsewhere
  await p.goto(B + '/'); await p.waitForTimeout(1500);
  await p.click('#siteSearchInput'); await p.keyboard.type('docker'); await p.waitForTimeout(300);
  check('search shows grouped results', await p.locator('#searchResults .sr-group').count() >= 1);
  await p.mouse.click(300, 600); await p.waitForTimeout(200);
  check('search closes on outside click', await p.locator('#searchResults').isHidden());
  // only XP pop-ups
  const shown = await p.evaluate(() => { const n0 = document.querySelectorAll('#toastStack .toast').length; return n0; });
  // exam: countdown + back button
  await p.goto(B + '/exam'); await p.waitForTimeout(1500);
  await p.click('#examStartBtn'); await p.waitForTimeout(1500);
  const t = await p.locator('#examTimerText').innerText();
  check('exam timer counts down from 20:00 (' + t + ')', /^19:5\d|^20:00/.test(t));
  await p.evaluate(() => document.getElementById('examSubmitBtn').click()); await p.waitForTimeout(500);
  await p.click('#examSubmitConfirm').catch(() => {}); await p.waitForTimeout(1200);
  check('results have a Back button', await p.locator('#examBackBtn').isVisible());
  await p.click('#examBackBtn'); await p.waitForTimeout(800);
  check('Back returns to the exam page', await p.locator('#examLanding').isVisible());
  // essay sample answer toggle
  await p.goto(B + '/essay'); await p.waitForTimeout(1500);
  await p.click('#essaySampleToggle'); await p.waitForTimeout(200);
  check('sample answer hides', await p.locator('.essay-sample-body').isHidden());
  await p.click('#essaySampleToggle'); await p.waitForTimeout(200);
  check('...and shows again', await p.locator('.essay-sample-body').isVisible());
  // challenges replace terminal labs
  check('nav says Challenges', (await p.locator('.nav-link[data-nav="tools"]').innerText()).includes('Challenges'));
  await p.goto(B + '/challenges'); await p.waitForTimeout(1500);
  check('8 topic cards', await p.locator('.chx-card').count() === 8);
  await p.click('.chx-card[data-ch-topic="linux"]'); await p.waitForTimeout(500);
  check('topic page: 9 missions in 3 levels, URL /challenges/linux', await p.locator('.chx-mission').count() === 9 && await p.locator('.chx-lane').count() === 3 && /\/challenges\/linux$/.test(p.url()));
  const before = await p.locator('.chx-path').innerText();
  await p.click('[data-ch-newset="linux"]'); await p.waitForTimeout(300); await p.click('[data-ch-newset-go="linux"]'); await p.waitForTimeout(400);
  check('New set gives different missions', (await p.locator('.chx-path').innerText()) !== before && await p.locator('.chx-mission').count() === 9);
  await p.goto(B + '/challenges/linux/first-look'); await p.waitForTimeout(1500);
  const fl = await p.evaluate(() => window.__dpCh.v());
  for (const c of ['ls', 'cat ' + fl.file, 'submit ' + fl.code]) { await p.fill('#chIn', c); await p.press('#chIn', 'Enter'); await p.waitForTimeout(150); }
  check('mission can be solved', await p.locator('.ch-win').isVisible());
  const toastTxt = (await p.locator('#toastStack').innerText()).trim();
  check('XP pop-up still shows (' + toastTxt.replace(/\n/g, ' ') + ')', /\+20 XP/.test(toastTxt));
  await p.evaluate(() => dpToast ? 0 : 0).catch(() => {});
  // notes page
  await p.goto(B + '/notes'); await p.waitForTimeout(1500);
  check('My notes page opens', await p.locator('#notes').isVisible() && (await p.locator('#notesGrid').innerText()).includes('No notes yet'));
  // videos count as watched only from real watching (v153): no Mark watched button, no Watch to unlock
  await p.goto(B + '/sources/all/youtube'); await p.waitForTimeout(2000);
  check('videos have no Mark watched or Watch to unlock', await p.locator('#srcGrid .src-card').count() > 0 && await p.locator('#srcGrid [data-watch-status]').count() === 0 && await p.locator('#srcGrid [data-watch-row]').count() === 0);
  // admin: user origin + ad preview
  const a = await mk({ width: 1873, height: 950 });
  await a.goto(B + '/auth/dev?user=v144boss&email=admin@example.test&next=/admin'); await a.waitForTimeout(3500); await a.keyboard.press('Escape');
  check('users table shows where they signed up from', (await a.locator('#admUsersPanel thead').innerText()).includes('SIGNED UP FROM'));
  await a.locator('tr[data-adm-user]').first().click(); await a.waitForTimeout(400);
  check('user details window', await a.locator('.ud-grid section').count() === 4);
  await a.keyboard.press('Escape');
  check('visitors panel', await a.locator('#admTraffic').isVisible());
  await a.click('#admAdToggle'); await a.waitForTimeout(300);
  check('ad preview on for admin', await a.locator('#adRails .fake-ad').count() === 3);
  await a.click('#admAdToggle'); await a.waitForTimeout(300);
  check('ad preview off again', await a.locator('#adRails').count() === 0);
  check('no page errors', errors.length === 0); if (errors.length) console.log(errors.slice(0, 5));
  await br.close();
  console.log(fails ? fails + ' FAILED' : 'all passed');
  process.exit(fails ? 1 : 0);
})();
