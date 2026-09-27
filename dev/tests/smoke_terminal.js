const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const context = await browser.newContext({ viewport: { width: 1400, height: 1200 } });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('dialog', d => d.accept());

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

  // ---- Not visible on non-Linux topics ----
  await page.click('.learn-topic-btn:has-text("Python")');
  await page.waitForTimeout(150);
  check('terminal hidden on Python topic', !(await page.locator('#learnTerminalWrap').isVisible()));

  // ---- Visible on Linux topic ----
  await page.click('.learn-topic-btn:has-text("Linux")');
  await page.waitForTimeout(150);
  check('terminal visible on Linux topic', await page.locator('#learnTerminalWrap').isVisible());

  const input = page.locator('#learnTerminalInput');
  async function run(cmd) {
    await input.fill(cmd);
    await input.press('Enter');
    await page.waitForTimeout(80);
  }
  async function lastLines(n) {
    return (await page.locator('.learn-terminal-line').allTextContents()).slice(-n);
  }

  // ---- pwd / ls default state ----
  await run('pwd');
  let out = await lastLines(1);
  check('pwd shows home directory', out[0] === '/home/demee');

  await run('ls');
  out = await lastLines(1);
  check('ls shows the three seeded entries', /notes\.txt/.test(out[0]) && /projects/.test(out[0]) && /scripts/.test(out[0]));

  // ---- cd + relative navigation ----
  await run('cd projects');
  await run('pwd');
  out = await lastLines(1);
  check('cd into projects updates pwd', out[0] === '/home/demee/projects');

  await run('cd ..');
  await run('pwd');
  out = await lastLines(1);
  check('cd .. goes back up', out[0] === '/home/demee');

  // ---- cat existing file ----
  await run('cat notes.txt');
  out = await lastLines(1);
  check('cat prints seeded file content', /chmod numeric modes/.test(out[0]));

  // ---- mkdir + touch + ls reflects it ----
  await run('mkdir practice_dir');
  await run('touch practice_dir/hello.txt');
  await run('ls practice_dir');
  out = await lastLines(1);
  check('new dir and file show up via ls', out[0].trim() === 'hello.txt');

  // ---- echo redirection writes a real file ----
  await run('echo hello world > practice_dir/hello.txt');
  await run('cat practice_dir/hello.txt');
  out = await lastLines(1);
  check('echo redirection wrote the file', out[0] === 'hello world');

  await run('echo again >> practice_dir/hello.txt');
  await run('cat practice_dir/hello.txt');
  out = await lastLines(2);
  check('append redirection added a second line', out[0] === 'hello world' && out[1] === 'again');

  // ---- rm removes it ----
  await run('rm -r practice_dir');
  await run('ls');
  out = await lastLines(1);
  check('rm -r removed the practice dir', !/practice_dir/.test(out[0]));

  // ---- chmod + ls -l ----
  await run('chmod 755 scripts/backup.sh');
  await run('ls -l scripts');
  out = await lastLines(1);
  check('chmod + ls -l shows rwxr-xr-x', /^-rwxr-xr-x/.test(out[0]));

  // ---- grep against a file ----
  await run('grep hello webapp/app.py'.replace('webapp', 'projects/webapp'));
  out = await lastLines(1);
  check('grep finds matching line in a file', /hello from the practice terminal/.test(out[0]));

  // ---- pipe: ps aux | grep nginx style ----
  await run('ps | grep nginx');
  out = await page.locator('.learn-terminal-line').allTextContents();
  const pipedLines = out.slice(-2);
  check('piped ps | grep only shows nginx lines', pipedLines.every(l => /nginx/.test(l)) && pipedLines.length === 2);

  // ---- canned commands respond sensibly ----
  await run('uname -a');
  out = await lastLines(1);
  check('uname -a returns a kernel line', /Linux devops-practice/.test(out[0]));

  await run('systemctl status nginx');
  out = await lastLines(2);
  check('systemctl status reports active', /active \(running\)/.test(out.join(' ')));

  // ---- unknown command ----
  await run('frobnicate');
  out = await lastLines(1);
  check('unknown command reports not found', /frobnicate: command not found/.test(out[0]));

  // ---- history via ArrowUp ----
  await input.click();
  await page.keyboard.press('ArrowUp');
  const historyVal = await input.inputValue();
  check('ArrowUp recalls previous command', historyVal === 'frobnicate');
  await input.fill('');

  // ---- clear wipes the screen ----
  await run('clear');
  const lineCount = await page.locator('.learn-terminal-line').count();
  check('clear empties the output', lineCount === 0);

  // ---- persistence across a fresh page in the same context ----
  await run('mkdir persisted_test');
  const page2 = await context.newPage();
  page2.on('pageerror', e => errors.push(e.message));
  await page2.goto('file:///home/claude/work/devops-practice-site.html');
  await page2.waitForTimeout(400);
  await page2.click('#resourcesNavLink').then(() => page2.click('.mega-side-item[data-mega-tab="docs"]')).then(() => page2.click('#megaExplore-docs'));
  await page2.waitForTimeout(150);
  await page2.click('.learn-topic-btn:has-text("Linux")');
  await page2.waitForTimeout(150);
  const input2 = page2.locator('#learnTerminalInput');
  await input2.fill('ls');
  await input2.press('Enter');
  await page2.waitForTimeout(100);
  const out2 = (await page2.locator('.learn-terminal-line').allTextContents()).slice(-1);
  check('filesystem changes persist on a fresh page load', /persisted_test/.test(out2[0]));
  await page2.close();

  // ---- typed reset command restores defaults ----
  await run('reset');
  await run('ls');
  out = await lastLines(1);
  check('reset restores the default filesystem', /notes\.txt/.test(out[0]) && !/persisted_test/.test(out[0]));

  // ---- header chrome: black terminal, simple "Terminal" label, no buttons ----
  check('no help button in the UI', await page.locator('#learnTerminalHelpBtn').count() === 0);
  check('no reset button in the UI', await page.locator('#learnTerminalResetBtn').count() === 0);
  check('label reads exactly "Terminal"', (await page.locator('.learn-terminal-label').textContent()).trim() === 'Terminal');
  const bg = await page.locator('#learnTerminal').evaluate(el => getComputedStyle(el).backgroundColor);
  check('terminal background is fully black', bg === 'rgb(0, 0, 0)');

  console.log('Errors:', errors.filter(e => !e.includes('TUNNEL')));
  await browser.close();

  if (failures.length) {
    console.log('\nFAILURES:', failures.join(', '));
    process.exit(1);
  } else {
    console.log('\nAll checks passed.');
  }
})();
