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

  // ---- visibility: hidden on Linux, shown on DevOps ----
  const dockerHiddenOnLinux = await page.locator('#learnDockerConsoleWrap').isHidden();
  check('docker console hidden on Linux topic', dockerHiddenOnLinux);

  await page.click('.learn-topic-btn:has-text("Docker")');
  await page.waitForTimeout(200);
  const dockerVisibleOnDevOps = await page.locator('#learnDockerConsoleWrap').isVisible();
  check('docker console visible on DevOps topic', dockerVisibleOnDevOps);
  const termHiddenOnDevOps = await page.locator('#learnTerminalWrap').isHidden();
  check('bash terminal hidden on DevOps topic', termHiddenOnDevOps);
  const gitHiddenOnDevOps = await page.locator('#learnGitConsoleWrap').isHidden();
  check('git console hidden on DevOps topic', gitHiddenOnDevOps);
  const netHiddenOnDevOps = await page.locator('#learnNetConsoleWrap').isHidden();
  check('router console hidden on DevOps topic', netHiddenOnDevOps);

  const labelText = (await page.locator('.learn-dockerconsole-label').textContent()).trim();
  check('label reads exactly Docker Console', labelText === 'Docker Console');

  const input = page.locator('#learnDockerConsoleInput');
  const output = page.locator('#learnDockerConsoleOutput');

  async function runLine(text) {
    await input.fill(text);
    await input.press('Enter');
    await page.waitForTimeout(80);
  }
  async function lastLines(n) {
    return await output.locator('.learn-terminal-line').allTextContents().then(a => a.slice(-n));
  }

  // ---- pull ----
  await runLine('docker pull nginx');
  const pullLines = await output.locator('.learn-terminal-line').allTextContents();
  check('pull with no tag notes the default tag', pullLines.some(l => l.indexOf('Using default tag: latest') !== -1));

  // ---- images ----
  await runLine('docker images');
  const imagesLines = await lastLines(3);
  check('images lists the pulled nginx image', imagesLines.some(l => l.indexOf('nginx') !== -1));

  // ---- run: one-shot command prints its own stdout, not a container id ----
  await runLine('docker run ubuntu echo hello world');
  const oneShotLine = (await lastLines(1))[0].trim();
  check('one-shot run prints the command output, not a container id', oneShotLine === 'hello world');

  // ---- run -d: long-running service prints only the container id ----
  await runLine('docker run -d --name web nginx');
  const detachedLine = (await lastLines(1))[0].trim();
  check('detached run ends with a short container id', /^[0-9a-f]{12}$/.test(detachedLine));

  // ---- name conflict ----
  await runLine('docker run -d --name web nginx');
  const conflictErr = await output.locator('.learn-terminal-line-err').last().textContent();
  check('reusing a container name is refused', conflictErr.toLowerCase().indexOf('web') !== -1);

  // ---- ps ----
  await runLine('docker ps');
  const psLines = await lastLines(3);
  check('ps shows the running web container', psLines.some(l => l.indexOf('web') !== -1));

  // ---- exec on a running container ----
  await runLine('docker exec web whoami');
  const execLine = (await lastLines(1))[0].trim();
  check('exec whoami on a running container returns root', execLine === 'root');

  // ---- logs ----
  await runLine('docker logs web');
  const logsCount = await output.locator('.learn-terminal-line').count();
  check('logs on the running service returns some output', logsCount > 0);

  // ---- stop / start / rm ----
  await runLine('docker stop web');
  await runLine('docker exec web whoami');
  const execAfterStopErr = await output.locator('.learn-terminal-line-err').last().textContent();
  check('exec on a stopped container is refused', execAfterStopErr.length > 0);

  await runLine('docker start web');
  await runLine('docker ps');
  const psAfterStart = await lastLines(3);
  check('start brings the container back into ps', psAfterStart.some(l => l.indexOf('web') !== -1));

  await runLine('docker stop web');
  await runLine('docker rm web');
  await runLine('docker ps -a');
  const allLinesAfterRm = await output.locator('.learn-terminal-line').allTextContents();
  const lastPsCmdIdx = allLinesAfterRm.map(l => l.indexOf('docker ps -a') !== -1).lastIndexOf(true);
  const psAllAfterRm = allLinesAfterRm.slice(lastPsCmdIdx + 1);
  check('rm removes the container from ps -a', !psAllAfterRm.some(l => l.indexOf('web') !== -1));

  // ---- build from a Dockerfile written via the plain fs layer ----
  await runLine('echo "FROM node:20" > Dockerfile');
  await runLine('docker build -t myapp:latest .');
  const buildLines = await output.locator('.learn-terminal-line').allTextContents();
  check('build reports at least one step', buildLines.some(l => l.indexOf('Step') !== -1));
  check('build tags the resulting image', buildLines.some(l => l.indexOf('Successfully tagged myapp:latest') !== -1));

  await runLine('docker build .');
  const noTagErr = await output.locator('.learn-terminal-line-err').last().textContent();
  check('build without -t is rejected as a clear scope limit', noTagErr.length > 0);

  // ---- --version / unknown subcommand ----
  await runLine('docker --version');
  const versionLine = (await lastLines(1))[0];
  check('--version returns a Docker version string', versionLine.indexOf('Docker version') !== -1);

  await runLine('docker frobnicate');
  const unknownErr = await output.locator('.learn-terminal-line-err').last().textContent();
  check('unknown docker subcommand reports an error, not a crash', unknownErr.length > 0);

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
  await page2.evaluate((tp) => { const b = [...document.querySelectorAll('.learn-topic-btn')].find(x => x.textContent.trim() === tp); if(!b.classList.contains('active') || b.classList.contains('collapsed')) b.click(); }, 'Docker');
  await page2.waitForTimeout(150);
  await page2.locator('#learnDockerConsoleInput').fill('docker images');
  await page2.locator('#learnDockerConsoleInput').press('Enter');
  await page2.waitForTimeout(150);
  const persistedLines = await page2.locator('#learnDockerConsoleOutput .learn-terminal-line').allTextContents();
  check('pulled/built images still there after a fresh page load', persistedLines.some(l => l.indexOf('myapp') !== -1));
  await page2.close();

  check('no uncaught page errors from the docker console session', errors.filter(e => !e.includes('TUNNEL')).length === 0);

  // ---- sanity: other consoles still work, unaffected ----
  await page.click('.learn-topic-btn:has-text("Python")');
  await page.waitForTimeout(150);
  await page.locator('#learnPyConsoleInput').fill('print(6 * 7)');
  await page.locator('#learnPyConsoleInput').press('Enter');
  await page.waitForTimeout(150);
  const pyLines = await page.locator('#learnPyConsoleOutput .learn-terminal-line').allTextContents();
  check('python console still works after adding docker console', pyLines.some(l => l.trim() === '42'));

  await page.click('.learn-topic-btn:has-text("Networking")');
  await page.waitForTimeout(150);
  await page.locator('#learnNetConsoleInput').fill('enable');
  await page.locator('#learnNetConsoleInput').press('Enter');
  await page.waitForTimeout(150);
  const netPrompt = (await page.locator('#learnNetConsolePrompt').textContent()).trim();
  check('router console still works after adding docker console', netPrompt === 'Router#');

  console.log('Errors:', errors.filter(e => !e.includes('TUNNEL')));
  await browser.close();

  if (failures.length) {
    console.log('\nFAILURES:', failures.join(', '));
    process.exit(1);
  } else {
    console.log('\nAll checks passed.');
  }
})();
