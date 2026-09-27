const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));

  await page.addInitScript(() => {
    window.claude = { use: async () => ({ text: 'noop' }) };
  });

  await page.goto('file:///home/claude/work/devops-practice-site.html');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForTimeout(400);

  await page.click('#resourcesNavLink').then(() => page.click('.mega-side-item[data-mega-tab="docs"]')).then(() => page.click('#megaExplore-docs'));
  await page.waitForTimeout(200);
  // go to chapter 2 (Permissions and users)
  await page.click('.learn-chapter-item >> nth=1');
  await page.waitForTimeout(200);

  const calcCount = await page.locator('#chmodCalc').count();
  console.log('calculator present:', calcCount);

  const initialOctal = await page.locator('#chmodOctal').textContent();
  const initialSymbolic = await page.locator('#chmodSymbolic').textContent();
  console.log('initial octal (expect 644):', initialOctal, 'symbolic (expect -rw-r--r--):', initialSymbolic);

  // check all owner boxes -> should become 7xx
  await page.click('input[data-role="owner"][data-perm="x"]');
  await page.waitForTimeout(100);
  const afterOwnerExec = await page.locator('#chmodOctal').textContent();
  console.log('after checking owner execute (expect 744):', afterOwnerExec);

  // uncheck group read, check group write+exec -> group becomes 3
  await page.click('input[data-role="group"][data-perm="r"]');
  await page.click('input[data-role="group"][data-perm="w"]');
  await page.click('input[data-role="group"][data-perm="x"]');
  await page.waitForTimeout(100);
  const afterGroup = await page.locator('#chmodOctal').textContent();
  console.log('after group -> wx only (expect 734):', afterGroup);

  const cmdText = await page.locator('#chmodOctalInline').textContent();
  console.log('cmd inline matches octal:', cmdText === afterGroup);

  // reverse input: type 750, should update checkboxes and displays
  const reverseInput = page.locator('#chmodReverseInput');
  await reverseInput.fill('');
  await reverseInput.type('750');
  await page.waitForTimeout(150);
  const octalAfterReverse = await page.locator('#chmodOctal').textContent();
  const symbolicAfterReverse = await page.locator('#chmodSymbolic').textContent();
  console.log('octal after typing 750 (expect 750):', octalAfterReverse, 'symbolic (expect -rwxr-x---):', symbolicAfterReverse);

  const ownerXChecked = await page.locator('input[data-role="owner"][data-perm="x"]').isChecked();
  const othersRChecked = await page.locator('input[data-role="others"][data-perm="r"]').isChecked();
  console.log('owner x checked after 750 (expect true):', ownerXChecked, 'others r checked (expect false):', othersRChecked);

  // invalid input should not crash / not update until valid
  await reverseInput.fill('');
  await reverseInput.type('7');
  await page.waitForTimeout(100);
  const octalDuringPartial = await page.locator('#chmodOctal').textContent();
  console.log('octal unchanged during partial invalid input (expect still 750):', octalDuringPartial);

  // navigate away and back, calc should reset to default and not throw
  await page.click('.learn-chapter-item >> nth=0');
  await page.waitForTimeout(150);
  await page.click('.learn-chapter-item >> nth=1');
  await page.waitForTimeout(150);
  const resetOctal = await page.locator('#chmodOctal').textContent();
  console.log('octal resets to default (644) after leaving and returning to chapter:', resetOctal);

  let failures = [];
  function check(name, cond) {
    if (!cond) failures.push(name);
    console.log((cond ? 'PASS' : 'FAIL') + ' - ' + name);
  }

  // ---- Regression: toggling Edit Mode must not silently freeze the calculator ----
  // (bug: the chapter body's "editable content" wrapper snapshotted innerHTML on every
  // bubbled input/change event from the checkboxes, but a checkbox's live .checked never
  // round-trips through innerHTML, so re-applying that snapshot on an edit-mode toggle
  // replaced the calculator's DOM with stale nodes carrying no event listeners at all.)
  await page.click('input[data-role="group"][data-perm="w"]');
  await page.waitForTimeout(100);
  await page.evaluate(() => document.getElementById('editModeToggle').click()); // edit mode ON
  await page.waitForTimeout(150);
  await page.evaluate(() => document.getElementById('editModeToggle').click()); // edit mode OFF (a second toggle used to be what applied the stale snapshot)
  await page.waitForTimeout(150);
  await page.evaluate(() => document.getElementById('editModeToggle').click()); // edit mode ON again
  await page.waitForTimeout(150);

  const beforeClick = await page.locator('#chmodOctal').textContent();
  await page.click('input[data-role="others"][data-perm="x"]');
  await page.waitForTimeout(150);
  const afterClick = await page.locator('#chmodOctal').textContent();
  check('chmod calculator still responds to checkbox clicks after toggling edit mode', afterClick !== beforeClick);

  const statesConsistent = await page.evaluate(() => {
    function st(role, perm){ return document.querySelector('input[data-role="'+role+'"][data-perm="'+perm+'"]').checked; }
    var roles = ['owner', 'group', 'others'];
    var octal = roles.map(function(r){
      return String((st(r,'r')?4:0) + (st(r,'w')?2:0) + (st(r,'x')?1:0));
    }).join('');
    return { octal: octal, displayed: document.getElementById('chmodOctal').textContent };
  });
  check('displayed octal matches actual checkbox state after edit-mode toggling', statesConsistent.octal === statesConsistent.displayed);

  // turn edit mode back off so it doesn't leak into other smoke tests' shared expectations
  await page.evaluate(() => document.getElementById('editModeToggle').click());
  await page.waitForTimeout(100);

  console.log('Errors:', errors.filter(e => !e.includes('TUNNEL')));
  await browser.close();

  if (failures.length) {
    console.log('\nFAILURES:', failures.join(', '));
    process.exit(1);
  } else {
    console.log('\nAll checks passed.');
  }
})();
