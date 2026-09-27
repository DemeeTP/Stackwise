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

  // ---- visibility: hidden on Linux, shown on Git ----
  const gitHiddenOnLinux = await page.locator('#learnGitConsoleWrap').isHidden();
  check('git console hidden on Linux topic', gitHiddenOnLinux);
  const termVisibleOnLinux = await page.locator('#learnTerminalWrap').isVisible();
  check('bash terminal visible on Linux topic', termVisibleOnLinux);

  await page.click('.learn-topic-btn:has-text("Git")');
  await page.waitForTimeout(200);
  const gitVisibleOnGit = await page.locator('#learnGitConsoleWrap').isVisible();
  check('git console visible on Git topic', gitVisibleOnGit);
  const termHiddenOnGit = await page.locator('#learnTerminalWrap').isHidden();
  check('bash terminal hidden on Git topic', termHiddenOnGit);
  const pyHiddenOnGit = await page.locator('#learnPyConsoleWrap').isHidden();
  check('python console hidden on Git topic', pyHiddenOnGit);

  const labelText = (await page.locator('.learn-gitconsole-label').textContent()).trim();
  check('label reads exactly Git Console', labelText === 'Git Console');

  const input = page.locator('#learnGitConsoleInput');
  const output = page.locator('#learnGitConsoleOutput');
  const promptEl = page.locator('#learnGitConsolePrompt');

  async function runLine(text) {
    await input.fill(text);
    await input.press('Enter');
    await page.waitForTimeout(80);
  }
  async function lastLines(n) {
    return await output.locator('.learn-terminal-line').allTextContents().then(a => a.slice(-n));
  }

  // ---- before init, git commands fail with "not a git repository" ----
  await runLine('git status');
  const preInitErr = await output.locator('.learn-terminal-line-err').last().textContent();
  check('git status before init reports not a repository', preInitErr.indexOf('not a git repository') !== -1);

  // ---- init ----
  await runLine('git init');
  check('git init reports initialized', (await lastLines(1))[0].trim().indexOf('Initialized empty Git repository') !== -1);
  const promptAfterInit = (await promptEl.textContent()).trim();
  check('prompt shows main branch after init', promptAfterInit.indexOf('(main)') !== -1);

  // ---- create a file with the plain shell layer, stage it, commit it ----
  await runLine('touch README.md');
  await runLine('git status');
  const statusLines = (await output.locator('.learn-terminal-line').allTextContents());
  check('untracked README.md shown in status', statusLines.some(l => l.indexOf('README.md') !== -1));

  await runLine('git add README.md');
  await runLine('git commit -m "first commit"');
  const commitLine = (await lastLines(2))[0];
  check('commit reports root-commit', commitLine.indexOf('root-commit') !== -1);

  await runLine('git log --oneline');
  const logLines = await lastLines(1);
  check('log --oneline shows the commit message', logLines[0].indexOf('first commit') !== -1);

  // ---- branch + fast-forward merge ----
  await runLine('git checkout -b feature');
  const promptOnFeature = (await promptEl.textContent()).trim();
  check('prompt switches to feature branch', promptOnFeature.indexOf('(feature)') !== -1);

  await runLine('echo "hello" > notes.txt');
  await runLine('git add notes.txt');
  await runLine('git commit -m "add notes"');
  await runLine('git checkout main');
  await runLine('git merge feature');
  const mergeLines = (await output.locator('.learn-terminal-line').allTextContents());
  check('fast-forward merge reports Fast-forward', mergeLines.some(l => l.indexOf('Fast-forward') !== -1));

  await runLine('cat notes.txt');
  const catLines = await lastLines(1);
  check('merged file content visible on main after ff merge', catLines[0].trim() === 'hello');

  // ---- merge conflict, resolve, commit ----
  await runLine('git checkout -b conflictbranch');
  await runLine('echo "branch version" > README.md');
  await runLine('git add README.md');
  await runLine('git commit -m "branch edits readme"');
  await runLine('git checkout main');
  await runLine('echo "main version" > README.md');
  await runLine('git add README.md');
  await runLine('git commit -m "main edits readme"');
  await runLine('git merge conflictbranch');
  const conflictErrLine = await output.locator('.learn-terminal-line-err').last().textContent();
  check('conflicting merge reports a CONFLICT', conflictErrLine.indexOf('CONFLICT') !== -1 || (await lastLines(3)).some(l => l.indexOf('CONFLICT') !== -1));

  await runLine('cat README.md');
  const conflictedCat = await lastLines(8);
  check('conflict markers show up in the file', conflictedCat.some(l => l.indexOf('<<<<<<< HEAD') !== -1));

  await runLine('git commit -m "should fail"');
  const blockedCommitLines = await lastLines(2);
  check('commit refused while a conflict is unresolved', blockedCommitLines.some(l => l.toLowerCase().indexOf('unmerged') !== -1));

  await runLine('echo "resolved together" > README.md');
  await runLine('git add README.md');
  await runLine('git commit -m "resolve conflict"');
  const resolveCommitLine = (await lastLines(2))[0];
  check('merge commit succeeds after resolving', resolveCommitLine.indexOf('[main') !== -1);

  // ---- status / clear ----
  await runLine('git status');
  const cleanStatus = await lastLines(1);
  check('working tree clean after resolved merge commit', cleanStatus[0].indexOf('nothing to commit') !== -1);

  await runLine('clear');
  const outputAfterClear = await output.locator('.learn-terminal-line').count();
  check('clear empties the transcript', outputAfterClear === 0);

  // ---- persistence across a fresh page load (context.newPage(), not page.reload()) ----
  const page2 = await context.newPage();
  page2.on('pageerror', e => errors.push(e.message));
  await page2.goto('file:///home/claude/work/devops-practice-site.html');
  await page2.waitForTimeout(400);
  await page2.click('#resourcesNavLink').then(() => page2.click('.mega-side-item[data-mega-tab="docs"]')).then(() => page2.click('#megaExplore-docs'));
  await page2.waitForTimeout(150);
  await page2.click('.learn-topic-btn:has-text("Git")');
  await page2.waitForTimeout(150);
  await page2.locator('#learnGitConsoleInput').fill('git log --oneline');
  await page2.locator('#learnGitConsoleInput').press('Enter');
  await page2.waitForTimeout(150);
  const persistedLines = await page2.locator('#learnGitConsoleOutput .learn-terminal-line').allTextContents();
  check('repo history still there after a fresh page load', persistedLines.some(l => l.indexOf('resolve conflict') !== -1));
  await page2.close();

  check('no uncaught page errors from the git console session', errors.filter(e => !e.includes('TUNNEL')).length === 0);

  // ---- sanity: bash terminal and python console still work, unaffected ----
  await page.click('.learn-topic-btn:has-text("Linux")');
  await page.waitForTimeout(150);
  await page.locator('#learnTerminalInput').fill('pwd');
  await page.locator('#learnTerminalInput').press('Enter');
  await page.waitForTimeout(150);
  const bashLines = await page.locator('#learnTerminalOutput .learn-terminal-line').allTextContents();
  check('bash terminal (pwd) still works after adding git console', bashLines.some(l => l.indexOf('/home/demee') !== -1));

  await page.click('.learn-topic-btn:has-text("Python")');
  await page.waitForTimeout(150);
  await page.locator('#learnPyConsoleInput').fill('print(21 * 2)');
  await page.locator('#learnPyConsoleInput').press('Enter');
  await page.waitForTimeout(150);
  const pyLines = await page.locator('#learnPyConsoleOutput .learn-terminal-line').allTextContents();
  check('python console still works after adding git console', pyLines.some(l => l.trim() === '42'));

  console.log('Errors:', errors.filter(e => !e.includes('TUNNEL')));
  await browser.close();

  if (failures.length) {
    console.log('\nFAILURES:', failures.join(', '));
    process.exit(1);
  } else {
    console.log('\nAll checks passed.');
  }
})();
