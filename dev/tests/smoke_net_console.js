const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const context = await browser.newContext({ viewport: { width: 1400, height: 1000 } });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));

  await page.addInitScript(() => {
    window.claude = { use: async () => ({ text: 'noop' }) };
    try { localStorage.clear(); } catch(e){}
  });

  await page.goto('file:///home/claude/work/devops-practice-site.html');
  await page.waitForTimeout(400);

  let failures = [];
  function check(name, cond) {
    if (!cond) failures.push(name);
    console.log((cond ? 'PASS' : 'FAIL') + ' - ' + name);
  }

  await page.click('#resourcesNavLink').then(() => page.click('.mega-side-item[data-mega-tab="docs"]')).then(() => page.click('#megaExplore-docs'));
  await page.waitForTimeout(200);

  // ---- visibility: hidden on Linux, shown on Networking ----
  const netHiddenOnLinux = await page.locator('#learnNetConsoleWrap').isHidden();
  check('router console hidden on Linux topic', netHiddenOnLinux);
  const termVisibleOnLinux = await page.locator('#learnTerminalWrap').isVisible();
  check('bash terminal visible on Linux topic', termVisibleOnLinux);

  await page.click('.learn-topic-btn:has-text("Networking")');
  await page.waitForTimeout(200);
  const netVisibleOnNetworking = await page.locator('#learnNetConsoleWrap').isVisible();
  check('router console visible on Networking topic', netVisibleOnNetworking);
  const termHiddenOnNetworking = await page.locator('#learnTerminalWrap').isHidden();
  check('bash terminal hidden on Networking topic', termHiddenOnNetworking);
  const gitHiddenOnNetworking = await page.locator('#learnGitConsoleWrap').isHidden();
  check('git console hidden on Networking topic', gitHiddenOnNetworking);
  const dockerHiddenOnNetworking = await page.locator('#learnDockerConsoleWrap').isHidden();
  check('docker console hidden on Networking topic', dockerHiddenOnNetworking);

  const labelText = (await page.locator('.learn-netconsole-label').textContent()).trim();
  check('label reads exactly Router Console', labelText === 'Router Console');

  const input = page.locator('#learnNetConsoleInput');
  const output = page.locator('#learnNetConsoleOutput');
  const promptEl = page.locator('#learnNetConsolePrompt');

  async function runLine(text) {
    await input.fill(text);
    await input.press('Enter');
    await page.waitForTimeout(80);
  }
  async function lastLines(n) {
    return await output.locator('.learn-terminal-line').allTextContents().then(a => a.slice(-n));
  }

  // ---- starts in user mode ----
  const startPrompt = (await promptEl.textContent()).trim();
  check('starts in user exec mode (Router>)', startPrompt === 'Router>');

  // ---- enable + configure terminal via abbreviations ----
  await runLine('en');
  check('"en" abbreviates enable', (await promptEl.textContent()).trim() === 'Router#');

  await runLine('conf t');
  check('"conf t" abbreviates configure terminal', (await promptEl.textContent()).trim() === 'Router(config)#');

  await runLine('hostname CoreSwitch');
  check('hostname changes the prompt', (await promptEl.textContent()).trim() === 'CoreSwitch(config)#');

  await runLine('int gi0/0');
  check('"int gi0/0" enters interface config mode', (await promptEl.textContent()).trim() === 'CoreSwitch(config-if)#');

  await runLine('ip addr 192.168.1.1 255.255.255.0');
  await runLine('description uplink to core');
  await runLine('no shut');
  await runLine('end');
  check('end returns to privileged mode', (await promptEl.textContent()).trim() === 'CoreSwitch#');

  // ---- show ip interface brief reflects the configured interface ----
  await runLine('sh ip int br');
  const briefLines = await output.locator('.learn-terminal-line').allTextContents();
  check('show ip interface brief lists the configured interface up/up', briefLines.some(l => l.indexOf('GigabitEthernet0/0') !== -1 && l.indexOf('up') !== -1));

  // ---- show running-config reflects hostname, ip, description ----
  await runLine('show running-config');
  const runningLines = await output.locator('.learn-terminal-line').allTextContents();
  check('running-config shows hostname', runningLines.some(l => l.indexOf('hostname CoreSwitch') !== -1));
  check('running-config shows configured ip address', runningLines.some(l => l.indexOf('192.168.1.1') !== -1));

  // ---- connected route shows up automatically ----
  await runLine('show ip route');
  const routeLines1 = await output.locator('.learn-terminal-line').allTextContents();
  check('connected route appears for the up interface', routeLines1.some(l => l.indexOf('C') === 0 && l.indexOf('directly connected, GigabitEthernet0/0') !== -1));

  // ---- static route ----
  await runLine('conf t');
  await runLine('ip route 10.0.0.0 255.255.255.0 192.168.1.254');
  await runLine('end');
  await runLine('show ip route');
  const routeLines2 = await output.locator('.learn-terminal-line').allTextContents();
  check('static route appears in show ip route', routeLines2.some(l => l.indexOf('10.0.0.0') !== -1));

  // ---- VLAN creation ----
  await runLine('conf t');
  await runLine('vlan 10');
  await runLine('name Sales');
  await runLine('exit');
  await runLine('end');
  await runLine('show vlan brief');
  const vlanLines = await output.locator('.learn-terminal-line').allTextContents();
  check('vlan 10 named Sales shows up in show vlan brief', vlanLines.some(l => l.indexOf('10') !== -1 && l.indexOf('Sales') !== -1));

  // ---- unknown command error handling ----
  await runLine('bogus command here');
  const errLine = await output.locator('.learn-terminal-line-err').last().textContent();
  check('unknown command reports an error', errLine.toLowerCase().indexOf('invalid') !== -1 || errLine.toLowerCase().indexOf('unrecognized') !== -1);

  // ---- clear ----
  await runLine('clear');
  const outputAfterClear = await output.locator('.learn-terminal-line').count();
  check('clear empties the transcript', outputAfterClear === 0);

  // ---- persistence across a fresh page load ----
  const page2 = await context.newPage();
  page2.on('pageerror', e => errors.push(e.message));
  await page2.goto('file:///home/claude/work/devops-practice-site.html');
  await page2.waitForTimeout(900);
  await page2.click('#resourcesNavLink').then(() => page2.click('.mega-side-item[data-mega-tab="docs"]')).then(() => page2.click('#megaExplore-docs'));
  await page2.waitForTimeout(150);
  await page2.evaluate((tp) => { const b = [...document.querySelectorAll('.learn-topic-btn')].find(x => x.textContent.trim() === tp); if(!b.classList.contains('active') || b.classList.contains('collapsed')) b.click(); }, 'Networking');
  await page2.waitForTimeout(150);
  await page2.locator('#learnNetConsoleInput').fill('show running-config');
  await page2.locator('#learnNetConsoleInput').press('Enter');
  await page2.waitForTimeout(150);
  const persistedLines = await page2.locator('#learnNetConsoleOutput .learn-terminal-line').allTextContents();
  check('router config still there after a fresh page load', persistedLines.some(l => l.indexOf('hostname CoreSwitch') !== -1));
  await page2.close();

  check('no uncaught page errors from the router console session', errors.filter(e => !e.includes('TUNNEL')).length === 0);

  // ---- sanity: other consoles still work, unaffected ----
  await page.click('.learn-topic-btn:has-text("Linux")');
  await page.waitForTimeout(150);
  await page.locator('#learnTerminalInput').fill('pwd');
  await page.locator('#learnTerminalInput').press('Enter');
  await page.waitForTimeout(150);
  const bashLines = await page.locator('#learnTerminalOutput .learn-terminal-line').allTextContents();
  check('bash terminal (pwd) still works after adding router console', bashLines.some(l => l.indexOf('/home/demee') !== -1));

  await page.click('.learn-topic-btn:has-text("Git")');
  await page.waitForTimeout(150);
  await page.locator('#learnGitConsoleInput').fill('git status');
  await page.locator('#learnGitConsoleInput').press('Enter');
  await page.waitForTimeout(150);
  const gitLines = await page.locator('#learnGitConsoleOutput .learn-terminal-line').allTextContents();
  check('git console still works after adding router console', gitLines.some(l => l.toLowerCase().indexOf('not a git repository') !== -1 || l.toLowerCase().indexOf('nothing to commit') !== -1 || l.length > 0));

  console.log('Errors:', errors.filter(e => !e.includes('TUNNEL')));
  await browser.close();

  if (failures.length) {
    console.log('\nFAILURES:', failures.join(', '));
    process.exit(1);
  } else {
    console.log('\nAll checks passed.');
  }
})();
