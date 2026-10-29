// Linux path (v184): /linux in the browser. Guest access (open to all since v185), the roadmap and a stage, the command reference
// (search, filters, toggles), a full command lesson with all 13 parts, a combination with lab output, a scenario
// with its 9 steps, comparisons, site search, real URLs and the back button, progress with XP (spam-clicked),
// a whole checklist completing a stage, progress surviving a sign-in on another device, the Resources menu tile
// and the Docs callout. Needs the local server (npm run dev). The lab outputs themselves: smoke_linux_lab.js.
const { chromium } = require('playwright');
const { BASE, LAUNCH } = require('./_paths');

(async () => {
  const browser = await chromium.launch(LAUNCH);
  const failures = [], errors = [];
  const check = (n, c) => { if (!c) failures.push(n); console.log((c ? 'PASS' : 'FAIL') + ' - ' + n); };
  const path = (p) => new URL(p.url()).pathname;
  const xpOf = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('fn-xp-v1') || '{"total":0}').total);
  const ticks = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('fn-linux-v1') || '{}'));

  // ---- guest: read-only preview ----
  const g = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  g.on('pageerror', e => errors.push('guest: ' + e.message));
  await g.goto(BASE + '/linux'); await g.waitForTimeout(2200);
  check('guest: /linux shows the roadmap', await g.locator('section#linux.active').count() === 1 && await g.locator('.lx-stage-card').count() === 10);
  await g.locator('.lx-stage-card a').first().click(); await g.waitForTimeout(600);
  check('guest: a stage opens without signing up (site open to all, v185)', !(await g.isVisible('#signinDrop')) && path(g) === '/linux/stage/1');
  await g.close();

  // ---- signed in ----
  const user = 'lxui' + Date.now().toString(36).slice(-5);
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, permissions: ['clipboard-read', 'clipboard-write'] });
  const page = await ctx.newPage();
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(BASE + '/auth/dev?user=' + user + '&next=/'); await page.waitForTimeout(2200);
  await page.keyboard.press('Escape');

  // the Resources menu tile
  await page.click('#resourcesNavLink'); await page.waitForTimeout(300);
  await page.click('.mega-side-item[data-mega-tab="practice"]').catch(() => {});
  await page.waitForTimeout(200);
  const tile = page.locator('[data-mega-page="linux"]');
  check('the Resources menu has a Linux path tile with the command count', await tile.count() === 1 && /119 commands/.test(await tile.innerText()));
  await tile.click(); await page.waitForTimeout(1800);
  check('the tile opens /linux with its title', path(page) === '/linux' && (await page.title()) === 'Linux path · Stackwise');
  check('roadmap: 10 stages, the lab setup and the label legend', await page.locator('.lx-stage-card').count() === 10 && /setup\.sh/.test(await page.locator('.lx-lab').innerText()) && await page.locator('.lx-legend').count() === 1);
  check('roadmap: progress starts at 0%', /^0%/.test(await page.locator('#lxProgress').innerText()));

  // a stage
  await page.locator('[data-lx-open="stage:1"]').click(); await page.waitForTimeout(500);
  check('stage 1 has its own URL and title', path(page) === '/linux/stage/1' && /^Stage 1: Linux fundamentals · Stackwise$/.test(await page.title()));
  const stageText = await page.locator('#lxBody').innerText();
  check('a stage has objectives, lessons in order, guided examples, exercises, mini-project, troubleshooting challenge, final task and checklist',
    ['Learning objectives', 'Lessons, in order', 'Guided examples', 'Exercises', 'Mini-project', 'Troubleshooting challenge', 'Final task', 'Ready to move on?'].every(h => stageText.includes(h)));
  const lesson = page.locator('[data-lx-toggle="l1:0"]');
  await lesson.click(); await page.waitForTimeout(200);
  check('a concept lesson opens in place', /kernel/.test(await page.locator('.lx-step.lesson.open').innerText()) && (await lesson.getAttribute('aria-expanded')) === 'true');
  await page.locator('[data-lx-toggle="tc1"]').click(); await page.waitForTimeout(200);
  check('the troubleshooting answer is hidden until asked for', await page.locator('.lx-answer').count() === 1);
  await page.locator('.lx-step.cmd[data-lx-open="cmd:pwd"]').click(); await page.waitForTimeout(500);
  check('a command in the lesson order opens its lesson', path(page) === '/linux/commands/pwd');
  await page.goBack(); await page.waitForTimeout(700);
  check('Back returns to the stage', path(page) === '/linux/stage/1' && await page.locator('.lx-order').count() === 1);

  // command reference
  await page.locator('[data-lx-tab="cmds"]').click(); await page.waitForTimeout(500);
  check('commands tab: 119 command cards', path(page) === '/linux/commands' && await page.locator('.lx-cmd-card').count() === 119);
  await page.fill('#lxQ', 'grep'); await page.waitForTimeout(200);
  check('search finds grep first and keeps focus in the box', (await page.locator('.lx-cmd-card b').first().innerText()) === 'grep' && await page.evaluate(() => document.activeElement.id) === 'lxQ');
  await page.fill('#lxQ', 'disk'); await page.waitForTimeout(200);
  check('search also matches descriptions ("disk")', await page.locator('.lx-cmd-card').count() >= 2);
  await page.fill('#lxQ', '');
  await page.selectOption('#lxFLevel', 'advanced'); await page.waitForTimeout(200);
  const adv = await page.locator('.lx-cmd-card').count();
  check('level filter: only advanced commands', adv > 0 && adv < 119 && await page.locator('.lx-cmd-card .lv-advanced').count() === adv);
  await page.selectOption('#lxFLevel', ''); await page.selectOption('#lxFUse', 'logs'); await page.waitForTimeout(200);
  const logs = await page.locator('.lx-cmd-card').count();
  await page.locator('[data-lx-flag="memo"]').click(); await page.waitForTimeout(200);
  const memo = await page.locator('.lx-cmd-card').count();
  check('use-case filter plus the Memorize toggle narrow the list', logs > 0 && memo > 0 && memo < logs && /\d+ of 119 commands/.test(await page.locator('#lxCount').innerText()));
  await page.selectOption('#lxFCat', 'scripting'); await page.waitForTimeout(200);
  check('no match shows a way to clear the filters', await page.locator('[data-lx-clear]').count() === 1);
  await page.locator('[data-lx-clear]').click(); await page.waitForTimeout(200);
  check('clearing brings all 119 back', await page.locator('.lx-cmd-card').count() === 119);

  // a full command lesson
  await page.locator('.lx-cmd-card[data-lx-open="cmd:grep"]').click(); await page.waitForTimeout(500);
  const cmdText = await page.locator('#lxBody').innerText();
  check('grep lesson: all 13 parts', ['What it does', 'Why it matters in DevOps', 'Syntax', 'Options and flags', 'Arguments and paths', 'Examples, simple to advanced', 'Common mistakes', 'Related commands', 'Real DevOps scenarios', 'Safety', 'Practice task'].every(h => cmdText.toUpperCase().includes(h.toUpperCase())) && /^grep$/m.test(cmdText));
  check('grep lesson: lab outputs are labelled exact, others illustrative', await page.locator('.lx-out.lab').count() >= 5 && /Exact output in the practice lab/i.test(cmdText));
  check('safety comes before the examples', cmdText.toUpperCase().indexOf('SAFETY') < cmdText.toUpperCase().indexOf('EXAMPLES, SIMPLE TO ADVANCED'));
  check('flags are explained (-i, -r, -v)', ['-i', '-r', '-v'].every(f => cmdText.includes(f)));
  const copy = page.locator('.lx-copy').first();
  await copy.click(); await page.waitForTimeout(150);
  check('Copy copies the command and says so inline', (await copy.innerText()).includes('Copied') && /grep/.test(await page.evaluate(() => navigator.clipboard.readText())));
  await page.locator('.lx-chip[data-lx-open="cmd:find"]').first().click(); await page.waitForTimeout(400);
  check('a related command opens its lesson', path(page) === '/linux/commands/find' && /find command · Stackwise/.test(await page.title()));

  // practice task: XP once, spam-click safe
  const xp0 = await xpOf(page);
  const done = page.locator('[data-lx-done="c:find"]');
  for (let i = 0; i < 7; i++) { await page.locator('[data-lx-done="c:find"]').click(); }
  await page.waitForTimeout(300);
  check('7 clicks on "I did this": ends done, +2 XP only once', (await ticks(page))['c:find'].d === true && (await xpOf(page)) - xp0 === 2 && (await done.getAttribute('aria-pressed')) === 'true');
  check('the progress ring moved', !/^0%/.test(await page.locator('#lxProgress').innerText()) || /1 of/.test(await page.locator('#lxProgress').innerText()));

  // combination with real lab output
  await page.goto(BASE + '/linux/combos/failed-requests'); await page.waitForTimeout(2000);
  const comboText = await page.locator('#lxBody').innerText();
  check('a combination: problem, steps, data flow, exact output, alternatives, mistakes, scenario, when not to use',
    ['The problem', 'Step by step', 'How the data flows', 'Alternatives', 'Common mistakes', 'A real scenario', 'When not to use it'].every(h => comboText.toUpperCase().includes(h.toUpperCase())) && /33 203\.0\.113\.50/.test(comboText));

  // scenario with 9 steps
  await page.locator('[data-lx-tab="scen"]').click(); await page.waitForTimeout(400);
  check('scenarios list: 12', await page.locator('.lx-row').count() === 12);
  await page.locator('.lx-row[data-lx-open="scenario:disk-full"]').click(); await page.waitForTimeout(400);
  check('a scenario walks through 9 numbered steps', await page.locator('.lx-nine').count() === 9 && path(page) === '/linux/scenarios/disk-full');
  check('a scenario lists more than one possible cause', await page.locator('.lx-nine').nth(5).locator('.lx-pair:not(.head)').count() >= 2);

  // comparisons
  await page.goto(BASE + '/linux/compare'); await page.waitForTimeout(1800);
  check('compare: 22 side-by-side tables', await page.locator('.lx-cmp').count() === 22);
  await page.locator('[data-lx-jump="cmp-scp-rsync"]').click(); await page.waitForTimeout(300);
  check('compare: the index jumps to a table', await page.evaluate(() => Math.abs(document.getElementById('cmp-scp-rsync').getBoundingClientRect().top) < 200));

  // site search finds a command lesson
  await page.fill('#siteSearchInput', 'rsync'); await page.waitForTimeout(400);
  const hit = page.locator('#searchResults [data-lx-open="cmd:rsync"]');
  check('site search lists the rsync lesson under "Linux path"', await hit.count() === 1 && /Linux path/.test(await page.locator('#searchResults').innerText()));
  await hit.click(); await page.waitForTimeout(500);
  check('the search result opens the lesson', path(page) === '/linux/commands/rsync');

  // direct URLs
  await page.goto(BASE + '/linux/stage/9'); await page.waitForTimeout(1800);
  check('a typed stage URL works', /Linux for DevOps engineers/.test(await page.locator('.lx-head h1').innerText()));
  await page.goto(BASE + '/linux/commands/not-a-command'); await page.waitForTimeout(1800);
  check('an unknown command URL falls back to the reference', await page.locator('.lx-cmd-card').count() === 119);

  // a whole checklist completes the stage (+20 XP once)
  await page.goto(BASE + '/linux/stage/2'); await page.waitForTimeout(1800);
  const xp2 = await xpOf(page);
  const boxes = await page.locator('.lx-check-btn').count();
  for (let i = 0; i < boxes; i++) await page.locator('.lx-check-btn').nth(i).click();
  await page.waitForTimeout(300);
  check('ticking the whole checklist: +2 per item and +20 for the stage', (await xpOf(page)) - xp2 === boxes * 2 + 20 && await page.locator('.lx-check-btn.on').count() === boxes);
  await page.locator('.lx-check-btn').first().click(); await page.locator('.lx-check-btn').first().click(); await page.waitForTimeout(200);
  check('un-ticking and re-ticking gives no more XP', (await xpOf(page)) - xp2 === boxes * 2 + 20);

  // progress follows the account to another device
  await page.waitForTimeout(6000);
  const other = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const p2 = await other.newPage();
  p2.on('pageerror', e => errors.push('device 2: ' + e.message));
  await p2.goto(BASE + '/auth/dev?user=' + user + '&mode=login&next=/linux/commands/find'); await p2.waitForTimeout(4000);
  check('another device signs in and sees the practice task done', (await p2.locator('[data-lx-done="c:find"]').getAttribute('aria-pressed')) === 'true');
  await other.close();

  // the Docs point to the path
  await page.goto(BASE + '/docs/linux/1'); await page.waitForTimeout(2200);
  const callout = page.locator('#learnContent a[data-go="linux"]');
  check('Linux Docs chapter 1 links to the path', await callout.count() === 1);
  await callout.click(); await page.waitForTimeout(500);
  check('the callout opens /linux', path(page).startsWith('/linux'));

  // server-side titles for link previews
  const html = await (await fetch(BASE + '/linux/commands/journalctl')).text();
  check('the server gives each command lesson its own title', /<title>journalctl: [^<]+ · Stackwise<\/title>/.test(html) && html.includes('rel="canonical" href="' + BASE + '/linux/commands/journalctl"'));
  check('the SVG tooltips on the home loop keep their own titles', (html.match(/<title>/g) || []).length > 2 && !/<title>journalctl[^<]*<\/title>[\s\S]*<title>journalctl/.test(html));

  check('no script errors', errors.length === 0);
  if (errors.length) console.log(errors);
  await browser.close();
  if (failures.length) { console.log('\nFAILURES:', failures.length); process.exit(1); }
  console.log('\nAll checks passed.');
})();
