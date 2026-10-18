// Phone width (v175): every page at 360px wide, as a guest and signed in. Nothing may stick out past the screen
// edge. The site clips sideways overflow, so a page that is too wide doesn't scroll, it just cuts text off; this
// finds those spots. Wide bits that scroll inside their own box (code blocks, tab strips) are fine.
// Needs the local server (npm run dev).
const { chromium } = require('playwright');
const { BASE } = require('./_paths');

const GUEST = ['/', '/docs/linux/1', '/cheat-sheets/linux', '/sources', '/exam', '/challenges', '/interview', '/certificates', '/linux'];
const SIGNED = ['/', '/docs/linux/1', '/docs/python/2', '/docs/kubernetes/6', '/cheat-sheets/linux', '/sources', '/exam', '/essay',
  '/challenges', '/challenges/linux', '/interview', '/certificates', '/profile', '/settings', '/notes', '/admin', '/help', '/privacy',
  // v184: the Linux path (its widest pages: long commands, tables, comparisons)
  '/linux', '/linux/stage/5', '/linux/commands', '/linux/commands/find', '/linux/commands/awk', '/linux/combos/failed-requests', '/linux/combos/safe-config-change', '/linux/scenarios/service-connectivity', '/linux/compare'];

// The outermost visible elements whose right edge is past the screen and that no scrolling/clipping box contains.
const sticksOut = () => {
  const vw = window.innerWidth, bad = [];
  const inScroller = (el) => { for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
    const o = getComputedStyle(p).overflowX; if (o === 'auto' || o === 'scroll' || o === 'hidden' || o === 'clip') return true; } return false; };
  for (const el of document.querySelectorAll('body *')) {
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height || r.right <= vw + 1) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.opacity === '0' || (cs.position === 'fixed' && r.left >= vw)) continue;
    if (inScroller(el)) continue;
    const pr = el.parentElement && el.parentElement.getBoundingClientRect();
    if (pr && pr.right > vw + 1 && !inScroller(el.parentElement)) continue;
    bad.push((el.id ? '#' + el.id : el.tagName.toLowerCase() + (typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/).join('.') : '')) + ' (' + Math.round(r.right - vw) + 'px)');
  }
  return bad.slice(0, 5);
};

(async () => {
  const browser = await chromium.launch();
  const failures = [], errors = [];
  const check = (n, c) => { if (!c) failures.push(n); console.log((c ? 'PASS' : 'FAIL') + ' - ' + n); };
  for (const who of ['guest', 'signed in']) {
    const ctx = await browser.newContext({ viewport: { width: 360, height: 780 }, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    page.on('pageerror', e => errors.push(e.message));
    if (who === 'signed in') {
      await page.goto(BASE + '/auth/dev?user=phonetest&email=admin@example.test&mode=login&next=/');
      await page.waitForTimeout(1500);
    }
    for (const p of (who === 'guest' ? GUEST : SIGNED)) {
      await page.goto(BASE + p);
      await page.waitForTimeout(700);
      const bad = await page.evaluate(sticksOut);
      check(who + ': ' + p + ' fits a 360px phone' + (bad.length ? '  (sticking out: ' + bad.join(', ') + ')' : ''), bad.length === 0);
    }
    if (who === 'signed in') {
      // badge tooltips are moved back on screen when they show (twice each: the second hover must work too)
      await page.goto(BASE + '/profile');
      await page.waitForTimeout(700);
      await page.addStyleTag({ content: '.bdg-tip{transition:none !important;}' });
      const tips = await page.evaluate(() => [...document.querySelectorAll('#profileBadges .bdg')].slice(0, 8).concat([...document.querySelectorAll('#profileBadges .bdg')].slice(0, 8)).map(b => {
        b.dispatchEvent(new PointerEvent('pointerover', { bubbles: true }));
        const r = b.querySelector('.bdg-tip').getBoundingClientRect();
        return r.left >= 0 && r.right <= window.innerWidth;
      }));
      check('badge tooltips stay on screen', tips.length > 0 && tips.every(Boolean));
    }
    await ctx.close();
  }
  console.log('Errors:', errors);
  check('no page errors', errors.length === 0);
  await browser.close();
  if (failures.length) { console.log('\nFAILURES:', failures.join(', ')); process.exit(1); }
  console.log('\nAll checks passed.');
})();
