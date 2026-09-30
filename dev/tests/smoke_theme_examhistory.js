const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => { window.claude = { use: async () => ({ text: 'noop' }) }; });

  await page.goto('file://' + require('./_paths').SITE);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForTimeout(400);

  // --- Theme toggle ---
  const themeBtnCount = await page.locator('#themeToggle').count();
  console.log('theme toggle button present:', themeBtnCount);
  const oldThemeBtns = await page.locator('.theme-btn').count();
  console.log('old 3-button theme selector gone (expect 0):', oldThemeBtns);
  const progressBoxCount = await page.locator('.progress-box').count();
  console.log('answered-correctly progress box gone (expect 0):', progressBoxCount);

  const themeBefore = await page.evaluate(() => document.documentElement.getAttribute('data-theme'));
  console.log('initial theme:', themeBefore);
  await page.evaluate(() => document.getElementById('themeToggle').click());
  await page.waitForTimeout(100);
  const themeAfter = await page.evaluate(() => document.documentElement.getAttribute('data-theme'));
  console.log('theme after one click (expect flipped):', themeAfter, themeAfter !== themeBefore ? 'OK' : 'NO CHANGE');
  const stored = await page.evaluate(() => localStorage.getItem('fn-theme'));
  console.log('persisted theme choice:', stored);

  await page.reload();
  await page.waitForTimeout(300);
  const themePersisted = await page.evaluate(() => document.documentElement.getAttribute('data-theme'));
  console.log('theme persisted after reload:', themePersisted, themePersisted === themeAfter ? 'OK' : 'MISMATCH');

  const btnPos = await page.locator('#themeToggle').evaluate(el => getComputedStyle(el).position);
  console.log('theme toggle CSS position (expect fixed):', btnPos);

  // --- Exam history ---
  await page.click('.site-footer [data-go="exam"]');
  await page.waitForTimeout(200);
  const emptyHistoryText = await page.locator('#examHistory').textContent();
  console.log('history empty state text present:', emptyHistoryText.includes('No exam attempts yet'));

  await page.click('#examStartBtn');
  await page.waitForTimeout(200);
  // answer all 30 (mix of right/wrong, doesn't matter for the test): MCQ cards get
  // option index 0 clicked, typed (fill-in-the-blank) cards get a placeholder string.
  // re-locate fresh each time since renderExam() rebuilds the whole card list on every click
  let cardCount = await page.locator('#examBank .qcard').count();
  for (let i = 0; i < cardCount; i++) {
    // one way only: answer the question on screen, and it moves on to the next one by itself
    const card = page.locator('#examBank .qcard.cur');
    if (await card.locator('.qcard-typed-input').count() > 0) {
      await card.locator('.qcard-typed-input').fill('placeholderanswer');
      await card.locator('.qcard-typed-input').press('Enter');
    } else {
      await card.locator('.opt-btn').first().click();
    }
    await page.waitForTimeout(450);
  }
  await page.waitForTimeout(200);
  await page.click('#examSubmitBtn');
  await page.waitForTimeout(300);

  const historyItems = await page.locator('.exam-history-item').count();
  console.log('history items after first submit (expect 1):', historyItems);
  const scoreText = await page.locator('.exam-history-score').first().textContent();
  console.log('first history entry score text:', scoreText);
  const missedText = await page.locator('.exam-history-missed').first().textContent();
  console.log('first history entry missed label:', missedText);

  // sneak peek toggle
  const toggleBtn = page.locator('.exam-history-toggle').first();
  const detailHiddenBefore = await page.locator('.exam-history-detail').first().isVisible();
  console.log('detail hidden before click (expect false):', detailHiddenBefore);
  await toggleBtn.click();
  await page.waitForTimeout(150);
  const detailVisibleAfter = await page.locator('.exam-history-detail').first().isVisible();
  console.log('detail visible after sneak peek click:', detailVisibleAfter);
  const toggleText = await toggleBtn.textContent();
  console.log('toggle button text after click (expect Hide):', toggleText);

  const missEntries = await page.locator('.exam-history-detail').first().locator('.exam-history-miss, .exam-history-perfect').count();
  console.log('miss/perfect entries rendered in detail:', missEntries);

  // do a second exam attempt, confirm history accumulates (newest first)
  await page.click('#examAgainBtn');
  await page.waitForTimeout(200);
  cardCount = await page.locator('#examBank .qcard').count();
  for (let i = 0; i < cardCount; i++) {
    const card2 = page.locator('#examBank .qcard.cur');
    if (await card2.locator('.qcard-typed-input').count() > 0) {
      await card2.locator('.qcard-typed-input').fill('anotherplaceholder');
      await card2.locator('.qcard-typed-input').press('Enter');
    } else {
      await card2.locator('.opt-btn').nth(1).click();
    }
    await page.waitForTimeout(450);
  }
  await page.click('#examSubmitBtn');
  await page.waitForTimeout(300);
  const historyItems2 = await page.locator('.exam-history-item').count();
  console.log('history items after second submit (expect 2):', historyItems2);

  const storedHistory = await page.evaluate(() => JSON.parse(localStorage.getItem('fn-exam-history') || '[]'));
  console.log('stored history entries:', storedHistory.length, 'each has missed array:', storedHistory.every(h => Array.isArray(h.missed)));

  console.log('Errors:', errors.filter(e => !e.includes('TUNNEL')));
  await browser.close();
})();

function chunk(arr, size) {
  const out = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}
