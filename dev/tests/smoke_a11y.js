// Accessibility (v177): runs axe-core's WCAG 2 A/AA rules on every main page, as a guest and signed in,
// in light and dark mode, on a desktop and a phone. Any violation fails: low contrast text, unnamed buttons,
// focusable things hidden from screen readers, scroll boxes a keyboard can't reach, and so on.
// Needs the local server (npm run dev).
const { chromium } = require('playwright');
const { BASE } = require('./_paths');
const AXE = require('fs').readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');

const PAGES = ['/', '/docs/linux/2', '/docs/kubernetes/1', '/cheat-sheets', '/sources', '/exam', '/challenges', '/interview', '/certificates',
  '/notes', '/profile', '/settings', '/essay', '/tools', '/privacy',
  '/linux', '/linux/stage/3', '/linux/commands', '/linux/commands/grep', '/linux/combos/redirection', '/linux/scenarios/ssh-fails', '/linux/compare'];
const RUNS = [
  { who: 'guest', theme: 'light', w: 1366 },
  { who: 'guest', theme: 'dark', w: 375 },
  { who: 'signed in', theme: 'light', w: 375 },
  { who: 'signed in', theme: 'dark', w: 1366 },
];

(async () => {
  const browser = await chromium.launch();
  const failures = [];
  const check = (n, c) => { if (!c) failures.push(n); console.log((c ? 'PASS' : 'FAIL') + ' - ' + n); };
  for (const run of RUNS) {
    const ctx = await browser.newContext({ viewport: { width: run.w, height: 850 }, colorScheme: run.theme, isMobile: run.w < 500, hasTouch: run.w < 500 });
    const page = await ctx.newPage();
    if (run.who === 'signed in') {
      await page.goto(BASE + '/auth/dev?user=a11ytest&email=a11y@example.test&next=/');
      await page.waitForTimeout(2000);
    }
    for (const path of PAGES) {
      if (run.who === 'guest' && (path === '/notes' || path === '/profile' || path === '/settings')) continue;
      await page.goto(BASE + path);
      await page.waitForTimeout(1500);
      await page.keyboard.press('Escape').catch(() => {});
      await page.evaluate(t => document.documentElement.setAttribute('data-theme', t), run.theme);
      await page.addScriptTag({ content: AXE });
      const v = await page.evaluate(async () => (await axe.run(document, { runOnly: ['wcag2a', 'wcag2aa'] })).violations
        .map(x => x.id + ': ' + x.nodes.slice(0, 2).map(n => n.target.join(' ')).join(', ')));
      check(`${run.who}, ${run.theme}, ${run.w < 500 ? 'phone' : 'desktop'} ${path}` + (v.length ? ' -> ' + v.join(' | ') : ''), v.length === 0);
    }
    await ctx.close();
  }
  await browser.close();
  if (failures.length) { console.log('\nFAILURES:', failures.length); process.exit(1); }
  console.log('\nAll checks passed.');
})();
