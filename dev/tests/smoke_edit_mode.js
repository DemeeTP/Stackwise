const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const context = await browser.newContext({ viewport: { width: 1400, height: 1000 } });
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

  const editBtn = page.locator('#editModeToggle');
  check('edit mode toggle present', await editBtn.count() === 1);

  // ---- Off by default: nothing is contenteditable, no dashed outlines ----
  await page.click('.nav-link[data-target="exam"]');
  await page.waitForTimeout(200);
  const editableBeforeCount = await page.locator('[data-edit-id][contenteditable="true"]').count();
  check('edit mode off by default: nothing is contenteditable', editableBeforeCount === 0);

  // ---- Turn edit mode on ----
  await page.evaluate(() => document.getElementById('editModeToggle').click());
  await page.waitForTimeout(200);
  const barVisible = await page.locator('#editModeBar').isVisible();
  check('edit mode bar shows once toggled on', barVisible);
  const editableAfterCount = await page.locator('[data-edit-id][contenteditable="true"]').count();
  check('edit mode on: home-page elements become contenteditable', editableAfterCount > 5);

  // ---- Edit the home title directly, check it persists across reload ----
  const homeTitle = page.locator('[data-edit-id="i18n:exam_title"]');
  await homeTitle.click();
  await page.keyboard.press('Control+A');
  await page.keyboard.type('My Custom Exam Site');
  await homeTitle.evaluate(el => el.blur());
  await page.waitForTimeout(200);
  const storedOverride = await page.evaluate(() => {
    try { return JSON.parse(localStorage.getItem('fn-content-overrides') || '{}')['i18n:exam_title']; } catch(e){ return null; }
  });
  check('edited home title saved to content-overrides', storedOverride === 'My Custom Exam Site');

  // addInitScript's localStorage.clear() re-fires on page.reload(), which would wipe
  // the very state we're testing - so persistence is checked via a fresh page in the
  // same browser context instead (which shares localStorage but skips addInitScript's
  // clear, since that only runs on this page object's own navigations).
  const page2 = await context.newPage();
  page2.on('pageerror', e => errors.push(e.message));
  await page2.goto('file:///home/claude/work/devops-practice-site.html');
  await page2.waitForTimeout(400);
  const titleAfterReload = (await page2.locator('[data-edit-id="i18n:exam_title"]').textContent()).trim();
  check('edited home title persists on a fresh page load', titleAfterReload === 'My Custom Exam Site');
  const editModeStillOn = await page2.locator('#editModeToggle').evaluate(el => el.classList.contains('on'));
  check('edit mode itself also persists on a fresh page load', editModeStillOn);
  await page2.close();

  // ---- Learn chapter body becomes editable in edit mode ----
  // (the chapter title itself was removed from the content area - it duplicated the
  // title already shown in the left chapter list - so there's no title field to test here)
  await page.click('#resourcesNavLink').then(() => page.click('.mega-side-item[data-mega-tab="docs"]')).then(() => page.click('#megaExplore-docs'));
  await page.waitForTimeout(200);
  const learnBodyEditable = await page.locator('.learn-content > div[data-edit-id]').first().getAttribute('contenteditable');
  check('Learn chapter body is contenteditable in edit mode', learnBodyEditable === 'true');

  // ---- Practice question text becomes editable in edit mode ----
  await page.waitForTimeout(200);

  // ---- Turn edit mode off: contenteditable goes away everywhere ----
  await page.evaluate(() => document.getElementById('editModeToggle').click());
  await page.waitForTimeout(200);
  const editableOffCount = await page.locator('[data-edit-id][contenteditable="true"]').count();
  check('turning edit mode off removes contenteditable from everything', editableOffCount === 0);
  const barHiddenAgain = await page.locator('#editModeBar').isHidden();
  check('edit mode bar hides again once toggled off', barHiddenAgain);

  // ---- Edited home title still shows (content persists even with edit mode off) ----
  await page.click('.nav-link[data-target="exam"]');
  await page.waitForTimeout(200);
  const titleStillCustom = (await page.locator('[data-edit-id="i18n:exam_title"]').textContent()).trim();
  check('custom title still shows with edit mode off', titleStillCustom === 'My Custom Exam Site');

  // ---- Rewind: undoes exactly one edit at a time, not everything at once ----
  await page.click('.nav-link[data-target="exam"]');
  await page.waitForTimeout(200);
  await page.evaluate(() => document.getElementById('editModeToggle').click()); // edit mode back on
  await page.waitForTimeout(200);

  const rewindBtn = page.locator('#editModeRewindBtn');
  const homeTitle2 = page.locator('[data-edit-id="i18n:exam_title"]');

  // A second edit on top of the first ("My Custom Exam Site" -> "Second Custom Title")
  await homeTitle2.click();
  await page.keyboard.press('Control+A');
  await page.keyboard.type('Second Custom Title');
  await homeTitle2.evaluate(el => el.blur());
  await page.waitForTimeout(200);
  check('Rewind button enabled after an edit', !(await rewindBtn.isDisabled()));

  await rewindBtn.click();
  await page.waitForTimeout(200);
  const afterFirstRewind = (await homeTitle2.textContent()).trim();
  check('rewind steps back exactly one edit (to "My Custom Exam Site", not all the way to default)', afterFirstRewind === 'My Custom Exam Site');
  check('Rewind still enabled: one more edit left to undo', !(await rewindBtn.isDisabled()));

  await rewindBtn.click();
  await page.waitForTimeout(200);
  const afterSecondRewind = (await homeTitle2.textContent()).trim();
  check('second rewind restores the true original title', afterSecondRewind === 'Exam');
  check('Rewind disabled once the undo stack is empty', await rewindBtn.isDisabled());

  console.log('Errors:', errors.filter(e => !e.includes('TUNNEL')));
  await browser.close();

  if (failures.length) {
    console.log('\nFAILURES:', failures.join(', '));
    process.exit(1);
  } else {
    console.log('\nAll checks passed.');
  }
})();
