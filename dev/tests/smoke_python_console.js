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

  // ---- visibility: hidden on Linux, shown on Python ----
  const pyHiddenOnLinux = await page.locator('#learnPyConsoleWrap').isHidden();
  check('python console hidden on Linux topic', pyHiddenOnLinux);
  const termVisibleOnLinux = await page.locator('#learnTerminalWrap').isVisible();
  check('bash terminal visible on Linux topic', termVisibleOnLinux);

  await page.click('.learn-topic-btn:has-text("Python")');
  await page.waitForTimeout(200);
  const pyVisibleOnPython = await page.locator('#learnPyConsoleWrap').isVisible();
  check('python console visible on Python topic', pyVisibleOnPython);
  const termHiddenOnPython = await page.locator('#learnTerminalWrap').isHidden();
  check('bash terminal hidden on Python topic', termHiddenOnPython);

  const input = page.locator('#learnPyConsoleInput');
  const output = page.locator('#learnPyConsoleOutput');

  async function runLine(text) {
    await input.fill(text);
    await input.press('Enter');
    await page.waitForTimeout(80);
  }
  async function lastLines(n) {
    return await output.locator('.learn-terminal-line').allTextContents().then(a => a.slice(-n));
  }

  // ---- basic expression / print ----
  await runLine('print(1 + 2)');
  check('print(1+2) -> 3', (await lastLines(1))[0].trim() === '3');

  // ---- variables persist across lines ----
  await runLine('x = 10');
  await runLine('print(x * 2)');
  check('variable persists across lines: x*2 -> 20', (await lastLines(1))[0].trim() === '20');

  // ---- multi-line if block via blank-line-finalize ----
  await runLine('if x > 5:');
  const promptDuringBlock = (await page.locator('#learnPyConsolePrompt').textContent()).trim();
  check('prompt switches to ... while buffering a block', promptDuringBlock === '...');
  await runLine('    print("big")');
  await runLine(''); // blank line finalizes the block
  const linesAfterIf = await lastLines(3);
  check('if-block executed after blank line finalizes it', linesAfterIf.some(l => l.trim() === 'big'));
  const promptAfterBlock = (await page.locator('#learnPyConsolePrompt').textContent()).trim();
  check('prompt back to >>> after block finalizes', promptAfterBlock === '>>>');

  // ---- for loop with accumulator (the scoping case that was tricky to get right) ----
  await runLine('total = 0');
  await runLine('for i in range(5):');
  await runLine('    total += i');
  await runLine('');
  await runLine('print(total)');
  check('for-loop accumulator gives 10', (await lastLines(1))[0].trim() === '10');

  // ---- function definition across multiple lines ----
  await runLine('def square(n):');
  await runLine('    return n * n');
  await runLine('');
  await runLine('print(square(9))');
  check('multi-line function def works: square(9) -> 81', (await lastLines(1))[0].trim() === '81');

  // ---- list / dict / comprehension ----
  await runLine('print([n*n for n in range(5) if n % 2 == 0])');
  check('list comprehension', (await lastLines(1))[0].trim() === '[0, 4, 16]');

  // ---- f-string ----
  await runLine('name = "Demee"');
  await runLine('print(f"hi {name}, {1+1}")');
  check('f-string interpolation', (await lastLines(1))[0].trim() === 'hi Demee, 2');

  // ---- error handling: shows a Python-style error, not a JS crash ----
  await runLine('print(undefined_thing)');
  const errLine = await output.locator('.learn-terminal-line-err').last().textContent();
  check('undefined name shows a NameError, not a JS crash', errLine.indexOf('NameError') !== -1);
  check('no uncaught page errors from a NameError', errors.filter(e => !e.includes('TUNNEL')).length === 0);

  // ---- class + inheritance ----
  await runLine('class Animal:');
  await runLine('    def __init__(self, name):');
  await runLine('        self.name = name');
  await runLine('    def speak(self):');
  await runLine('        return self.name + " makes a sound"');
  await runLine('');
  await runLine('a = Animal("Rex")');
  await runLine('print(a.speak())');
  check('class with __init__ and method', (await lastLines(1))[0].trim() === 'Rex makes a sound');

  // ---- try/except ----
  await runLine('try:');
  await runLine('    1/0');
  await runLine('except ZeroDivisionError:');
  await runLine('    print("caught")');
  await runLine('');
  check('try/except catches ZeroDivisionError', (await lastLines(1))[0].trim() === 'caught');

  // ---- clear / reset ----
  await runLine('clear');
  const outputAfterClear = await output.locator('.learn-terminal-line').count();
  check('clear empties the transcript', outputAfterClear === 0);

  // ---- persistence across a fresh page load (context.newPage(), not page.reload()) ----
  const page2 = await context.newPage();
  page2.on('pageerror', e => errors.push(e.message));
  await page2.goto('file:///home/claude/work/devops-practice-site.html');
  await page2.waitForTimeout(900);
  await page2.click('#resourcesNavLink').then(() => page2.click('.mega-side-item[data-mega-tab="docs"]')).then(() => page2.click('#megaExplore-docs'));
  await page2.waitForTimeout(150);
  await page2.evaluate((tp) => { const b = [...document.querySelectorAll('.learn-topic-btn')].find(x => x.textContent.trim() === tp); if(!b.classList.contains('active') || b.classList.contains('collapsed')) b.click(); }, 'Python');
  await page2.waitForTimeout(150);
  await page2.locator('#learnPyConsoleInput').fill('print(square(4))');
  await page2.locator('#learnPyConsoleInput').press('Enter');
  await page2.waitForTimeout(150);
  const persistedLines = await page2.locator('#learnPyConsoleOutput .learn-terminal-line').allTextContents();
  check('function defined earlier still callable after a fresh page load', persistedLines.some(l => l.trim() === '16'));
  await page2.close();

  // ---- sanity: Linux terminal still works, unaffected by any of this ----
  await page.click('.learn-topic-btn:has-text("Linux")');
  await page.waitForTimeout(150);
  await page.locator('#learnTerminalInput').fill('pwd');
  await page.locator('#learnTerminalInput').press('Enter');
  await page.waitForTimeout(150);
  const bashLines = await page.locator('#learnTerminalOutput .learn-terminal-line').allTextContents();
  check('bash terminal (pwd) still works after adding python console', bashLines.some(l => l.indexOf('/home/demee') !== -1));

  console.log('Errors:', errors.filter(e => !e.includes('TUNNEL')));
  await browser.close();

  if (failures.length) {
    console.log('\nFAILURES:', failures.join(', '));
    process.exit(1);
  } else {
    console.log('\nAll checks passed.');
  }
})();
