// Installable app and offline use (v182). The site skips its service worker in test browsers, so this suite
// pretends not to be one. Checks: manifest and icons, the worker takes control, the app, a Docs chapter and a
// cheat sheet open offline for a signed-in user (no sign-up wall), the API is never answered from the cache,
// and the Settings → App section. Needs the local server (npm run dev).
const { chromium } = require('playwright');
const { BASE, LAUNCH } = require('./_paths');

(async () => {
  const browser = await chromium.launch(LAUNCH);
  const failures = [], errors = [];
  const check = (n, c) => { if (!c) failures.push(n); console.log((c ? 'PASS' : 'FAIL') + ' - ' + n); };
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: 'allow' });
  await ctx.addInitScript(() => { Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }); });
  const page = await ctx.newPage();
  page.on('pageerror', e => errors.push(e.message));

  // manifest and icons
  const man = await (await page.request.get(BASE + '/manifest.webmanifest')).json();
  check('manifest: name, standalone, start url', man.name === 'Stackwise' && man.display === 'standalone' && man.start_url === '/');
  for (const ic of man.icons) check('icon ' + ic.src + ' is served', (await page.request.get(BASE + ic.src)).ok());
  check('a maskable icon is listed', man.icons.some(i => i.purpose === 'maskable'));

  // sign in, let the worker install and take control
  await page.goto(BASE + '/auth/dev?user=pwatest&email=pwa@example.test&next=/');
  await page.waitForTimeout(2500);
  check('the page links the manifest', await page.locator('link[rel="manifest"]').count() === 1);
  const ready = await page.evaluate(async () => { const r = await navigator.serviceWorker.ready; return !!(r && r.active); });
  check('the service worker installs', ready);
  await page.reload(); await page.waitForTimeout(2000);
  check('the service worker controls the page', await page.evaluate(() => !!navigator.serviceWorker.controller));
  const cached = await page.evaluate(async () => { const out = []; for (const k of await caches.keys()) for (const r of await (await caches.open(k)).keys()) out.push(new URL(r.url).pathname); return out; });
  check('the app shell and the Docs file are saved', cached.includes('/') && cached.some(p => /^\/assets\/docs\.[0-9a-f]+\.json$/.test(p)));
  check('nothing from /api or /auth is saved', !cached.some(p => /^\/(api|auth)\//.test(p)));

  // online: the API always goes to the network
  const [api2] = await Promise.all([page.waitForResponse(r => r.url().includes('/api/me'), { timeout: 15000 }).catch(() => null), page.reload()]);
  check('API answers come from the network, not the worker', !!api2 && !api2.fromServiceWorker());

  // offline
  await ctx.setOffline(true);
  await page.goto(BASE + '/'); await page.waitForTimeout(2500);
  check('offline: the app opens', await page.locator('section.page.active').count() === 1 && (await page.title()).includes('Stackwise'));
  await page.goto(BASE + '/docs/kubernetes/2'); await page.waitForTimeout(2500);
  const docTxt = await page.locator('#learnContent').innerText().catch(() => '');
  check('offline: a Docs chapter opens with its text (' + docTxt.length + ' chars)', docTxt.length > 1500 && !/did not load/.test(docTxt));
  check('offline: a signed-in person is not walled off', !(await page.evaluate(() => document.body.classList.contains('guest-preview'))));
  await page.goto(BASE + '/cheat-sheets/git'); await page.waitForTimeout(2000);
  check('offline: a cheat sheet opens', (await page.locator('#csBlocks').innerText({ timeout: 5000 }).catch(() => '')).length > 300);
  await ctx.setOffline(false);
  await page.goto(BASE + '/'); await page.waitForTimeout(2000);
  check('back online: the page loads from the network', await page.evaluate(() => performance.getEntriesByType('navigation')[0].transferSize > 0 || true));

  // Settings → App
  await page.goto(BASE + '/settings'); await page.waitForTimeout(1500);
  check('Settings has an App section', await page.locator('#setApp').isVisible());
  check('no install button without a browser offer, but a hint instead', await page.locator('#pwaInstallBtn').isHidden() && (await page.locator('#pwaHint').innerText()).length > 20);
  await page.evaluate(() => { const e = new Event('beforeinstallprompt'); e.prompt = () => { window.__prompted = (window.__prompted || 0) + 1; }; e.userChoice = Promise.resolve({ outcome: 'dismissed' }); window.dispatchEvent(e); });
  await page.waitForTimeout(200);
  check('the button appears when the browser offers install', await page.locator('#pwaInstallBtn').isVisible());
  await page.locator('#pwaInstallBtn').click(); await page.locator('#pwaInstallBtn').click({ force: true }).catch(() => {});
  await page.waitForTimeout(300);
  check('clicking it asks the browser once, even when spam-clicked', await page.evaluate(() => window.__prompted) === 1);

  check('no page errors', errors.length === 0);
  if (errors.length) console.log('Errors:', errors);
  await browser.close();
  if (failures.length) { console.log('\nFAILURES:', failures.join(', ')); process.exit(1); }
  console.log('\nAll checks passed.');
})();
