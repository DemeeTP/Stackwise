// v2: exam (fresh + generated questions, timestamp links, eye toggles, close), essay (written samples,
// local respin, offline grading), command drills, Docs extras (collapse, go-deeper, annotated code, read XP).
const { chromium } = require('playwright');
const { serve, checker, fresh } = require('./v2_helpers');
(async () => {
  const { server, base } = await serve();
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1360, height: 900 } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const { check, done } = checker();
  await fresh(page, base, { 'fn-theme': 'light' });

  // ---- generated questions are always consistent ----
  const genOk = await page.evaluate(() => {
    const bad = [];
    ['Linux', 'Networking', 'Python'].forEach(cat => {
      for (let i = 0; i < 300; i++) {
        const it = window.__dpTest.gen(cat);
        const opts = it.opts.map(o => o.replace(/<[^>]+>/g, ''));
        const ans = it._short;
        if (opts.length !== 3 || new Set(opts).size !== 3 || opts.indexOf(ans) > -1 || !ans) bad.push(cat + ': ' + it.q + ' => ' + ans + ' / ' + opts.join(','));
      }
    });
    return bad.slice(0, 5);
  });
  check('900 generated questions: 3 distinct wrong options, never the answer', genOk.length === 0);
  if (genOk.length) console.log(genOk);
  const chmodRight = await page.evaluate(() => {
    for (let i = 0; i < 200; i++) {
      const it = window.__dpTest.gen('Linux');
      const m = it.q.match(/chmod (\d{3}) report/);
      if (m) {
        const sym = m[1].split('').map(d => ((d & 4) ? 'r' : '-') + ((d & 2) ? 'w' : '-') + ((d & 1) ? 'x' : '-')).join('');
        if (sym !== it._short) return false;
      }
      const m2 = it.q.match(/permissions <code>([rwx-]{9})<\/code>/);
      if (m2) {
        const oct = [0, 3, 6].map(k => (m2[1][k] === 'r' ? 4 : 0) + (m2[1][k + 1] === 'w' ? 2 : 0) + (m2[1][k + 2] === 'x' ? 1 : 0)).join('');
        if (oct !== it._short) return false;
      }
    }
    return true;
  });
  check('chmod generator answers are correct both ways', chmodRight);

  // ---- exam ----
  await page.click('.site-footer [data-go="exam"]'); await page.waitForTimeout(200);
  await page.click('#examStartBtn'); await page.waitForTimeout(300);
  check('30 questions', await page.locator('#examBank .qcard').count() === 30);
  const firstSet = await page.$$eval('#examBank .qcard .qcard-top > span:nth-child(2)', els => els.map(e => e.textContent));
  check('no duplicate questions in one exam', new Set(firstSet).size === 30);
  check('one question on screen at a time', await page.locator('#examBank .qcard:visible').count() === 1);
  check('navigator with 30 numbers', await page.locator('#examNav button').count() === 30);
  check('landing hidden while the exam runs', await page.locator('#examLanding').isHidden() && await page.locator('#examRunBar').isVisible());
  const q1 = await page.locator('#examBank .qcard.cur .qcard-top > span:nth-child(2)').innerText();
  if (await page.locator('#examBank .qcard.cur .opt-btn').count()) { await page.keyboard.press('1'); }
  else { await page.fill('#examBank .qcard.cur .qcard-typed-input', 'x'); await page.keyboard.press('Enter'); }
  await page.waitForTimeout(600);
  check('answering moves to the next question', (await page.locator('#examBank .qcard.cur .qcard-top > span:nth-child(2)').innerText()) !== q1 && await page.locator('#examNav button.done').count() === 1);
  await page.click('#examNav [data-exam-jump="0"]'); await page.waitForTimeout(200);
  check('navigator jumps back', (await page.locator('#examBank .qcard.cur .qcard-top > span:nth-child(2)').innerText()) === q1);
  await page.keyboard.press('ArrowRight'); await page.waitForTimeout(150);
  check('arrow keys move between questions', /Question 2 of 30/.test(await page.locator('#examPos').innerText()));
  check('timer runs', /^\d+:\d\d$/.test(await page.locator('#examTimerText').innerText()));
  await page.click('#examSubmitBtn'); await page.waitForTimeout(250);
  check('submitting with gaps asks first', await page.locator('#appModal').isVisible() && /29 unanswered/.test(await page.locator('#appModal').innerText()));
  await page.click('#examKeepGoing'); await page.waitForTimeout(250);
  check('Keep going jumps to the first unanswered question', await page.locator('#appModal').isHidden() && /Question 2 of 30/.test(await page.locator('#examPos').innerText()));
  await page.click('#examSubmitBtn'); await page.waitForTimeout(200);
  await page.click('#examSubmitConfirm'); await page.waitForTimeout(500);
  check('results screen with score ring and topic breakdown', await page.locator('#examResult').isVisible() && await page.locator('#examResult .ring.huge').count() === 1 && await page.locator('#examResult .exam-cat-row').count() === 6);
  check('all 30 cards shown for review', await page.locator('#examBank .qcard:visible').count() === 30);
  await page.click('#examFilter [data-exam-filter="skipped"]'); await page.waitForTimeout(100);
  check('filter shows only skipped questions', await page.locator('#examBank .qcard:visible').count() === 29);
  await page.click('#examFilter [data-exam-filter="all"]'); await page.waitForTimeout(100);
  check('close button appears after submitting', await page.locator('#examCloseBtn').isVisible());
  check('wrong/unanswered video questions link to the timestamp', await page.locator('#examBank .qcard .watch-at').count() > 0);
  const aHref = await page.locator('#examBank .qcard .watch-at').first().getAttribute('href');
  check('exam links open YouTube at a time', /youtube\.com\/watch\?v=[\w-]{11}(&t=\d+s)?$/.test(aHref));
  check('no AI "Explain why" button any more', await page.locator('#examBank .explain-why-btn').count() === 0);
  check('exam XP awarded (score 0 gives none, stats count the exam)', await page.evaluate(() => JSON.parse(localStorage.getItem('fn-xp-v1')).stats.examsTaken === 1));
  await page.click('#examCloseBtn'); await page.waitForTimeout(200);
  check('Close exam clears the finished exam', await page.locator('#examBank .qcard').count() === 0 && await page.locator('#examCloseBtn').isHidden());
  check('history keeps the attempt', await page.locator('#examHistory .exam-history-item').count() === 1);
  check('landing record shows the score', /Your record/.test(await page.locator('#examRecord').innerText()) && await page.locator('#examRecord .exam-trend-bar').count() === 1);
  check('topic strength filled in from the exam', await page.locator('#examStrength .exam-cat-row:not(.empty)').count() === 6);
  check('history entry keeps time and topics', await page.evaluate(() => { const h = JSON.parse(localStorage.getItem('fn-exam-history'))[0]; return h.secs >= 0 && Object.keys(h.cats).length === 6; }));
  await page.reload(); await page.waitForTimeout(700);
  check('page still works after a reload with exam history', await page.locator('section.page.active').getAttribute('id') === 'exam' && await page.locator('#examHistory .exam-history-item').count() === 1 && /XP/.test(await page.locator('#xpChip').innerText()));
  check('no Sneak peek text left', !/Sneak peek/i.test(await page.locator('#exam').innerText()));
  await page.click('#examHistory .exam-history-toggle .eye-btn'); await page.waitForTimeout(100);
  check('eye opens the past exam', await page.locator('#examHistoryDetail0').isVisible());
  check('past exam misses keep their video links', await page.locator('#examHistoryDetail0 .watch-at').count() > 0);
  await page.click('#examHistory .exam-history-toggle .eye-btn'); await page.waitForTimeout(100);
  check('eye closes it again', await page.locator('#examHistoryDetail0').isHidden());
  const headEye = page.locator('#exam .exam-history-head .eye-btn');
  await headEye.click(); await page.waitForTimeout(100);
  check('heading eye hides all past exams', await page.locator('#examHistory').isHidden());
  await headEye.click(); await page.waitForTimeout(100);
  check('and shows them again', await page.locator('#examHistory').isVisible());
  await page.click('#examStartBtn'); await page.waitForTimeout(300);
  await page.click('#examQuitBtn'); await page.waitForTimeout(150);
  await page.click('#examQuitYes'); await page.waitForTimeout(250);
  check('Quit asks, then returns to the landing view', await page.locator('#examLanding').isVisible() && await page.locator('#examBank .qcard').count() === 0);
  await page.click('#examStartBtn'); await page.waitForTimeout(300);
  const secondSet = await page.$$eval('#examBank .qcard .qcard-top > span:nth-child(2)', els => els.map(e => e.textContent));
  const repeats = secondSet.filter(q => firstSet.indexOf(q) > -1).length;
  console.log('  repeats between two exams:', repeats);
  check('next exam mostly new questions (<=3 repeats)', repeats <= 3);

  // ---- essay ----
  await page.click('#resourcesNavLink'); await page.click('.mega-side-item[data-mega-tab="practice"]'); await page.click('.mega-card[data-open-page="essay"]');
  await page.waitForTimeout(300);
  check('sample answer is written out (4 paragraphs)', await page.locator('#essaySampleBody p').count() === 4);
  check('sample starters highlighted', await page.locator('#essaySampleBody b.starter').count() === 3);
  const wc = parseInt((await page.locator('#essaySampleBody .essay-sample-meta b').first().innerText()), 10);
  check('sample is 200-250 words', wc >= 200 && wc <= 250);
  const col = await page.locator('#essayRespinBtn').evaluate(el => getComputedStyle(el).color);
  check('respin button is not red', !/rgb\(2[0-4]\d, (3[0-9]|[0-9]{1,2}), (3[0-9]|[0-9]{1,2})\)/.test(col));
  const p1 = await page.locator('#essayPrompt').innerText();
  await page.click('#essayRespinBtn'); await page.waitForTimeout(500);
  const p2 = await page.locator('#essayPrompt').innerText();
  check('respin gives a different prompt, without AI', p1 !== p2 && p2.length > 40);
  check('respin updates the sample to match', await page.locator('#essaySampleBody p').count() === 4);
  const sample = await page.evaluate((q) => window.__DP_DATA.essays.find(e => e.q === q).sample, p2);
  await page.fill('#essayInput', sample);
  await page.click('#essaySubmitBtn'); await page.waitForTimeout(300);
  const score = parseInt(await page.locator('#essayResult .essay-score-total').innerText(), 10);
  check('offline grading scores the model answer highly (' + score + '/20)', score >= 17);
  check('grading says it is a checklist, honestly', /writing checklist/.test(await page.locator('#essayResult').innerText()));
  check('essay history uses an eye button', await page.locator('#essayHistory .eye-btn').count() === 1);

  // ---- command drills ----
  await page.click('.site-footer [data-go="tools"]'); await page.waitForTimeout(300);
  check('drills page lists topics', await page.locator('#drillTopics .chip').count() === 7);
  await page.click('#drillTopics [data-drill-topic="Git"]');
  await page.click('#drillStart'); await page.waitForTimeout(200);
  check('Next is hidden before answering', await page.locator('#drillNext').isHidden());
  let solved = 0;
  for (let k = 0; k < 10; k++) {
    const task = await page.locator('.drill-task').innerText();
    const d = await page.evaluate(t => window.__DP_DATA.drills.find(x => x.task === t), task);
    if (k === 0) {
      await page.fill('#drillInput', 'rm -rf /'); await page.keyboard.press('Enter'); await page.waitForTimeout(100);
      check('wrong command shakes and asks to try again', await page.locator('#drillTerm.bad').count() === 1 && /try again/.test(await page.locator('#drillFeedback').innerText()));
      await page.click('#drillHint');
      check('hint shows without the answer', (await page.locator('.drill-hint').innerText()).indexOf(d.answer) < 0);
    }
    if (k === 1) { await page.click('#drillReveal'); await page.waitForTimeout(100); check('Show answer reveals the command', (await page.locator('.drill-answer').innerText()).indexOf(d.answer) > -1); }
    else { await page.fill('#drillInput', '$ ' + d.answer); await page.keyboard.press('Enter'); await page.waitForTimeout(100); solved++; }
    check('drill ' + d.id + ' done', await page.locator('#drillNext').isVisible());
    await page.keyboard.press('Enter'); await page.waitForTimeout(120);
  }
  check('round ends with a score ring', /9\/10/.test(await page.locator('#drillStage .ring').innerText()));
  check('missed drill listed with its answer', await page.locator('#drillStage .test-miss').count() === 1);
  check('mastery bars update', /\b9 \/ 25\b|\b\d+ \/ 25\b/.test(await page.locator('#drillMastery').innerText()));

  // ---- docs extras ----
  await page.click('.site-footer [data-docs-topic="Python"]'); await page.waitForTimeout(400);
  check('annotated code tables replace comment-heavy blocks', await page.locator('#learnContent .code-notes').count() >= 1);
  check('results shown with an arrow', await page.locator('#learnContent .code-note-row .res').count() >= 3);
  check('go-deeper rows show the part, channel and time', await page.locator('#learnContent .deep-row').count() >= 2 && await page.locator('#learnContent .deep-time').count() >= 2);
  check('each go-deeper row has a Test button', await page.locator('#learnContent .deep-test').count() >= 2);
  await page.click('#learnContent .deep-test >> nth=0'); await page.waitForTimeout(200);
  check('Test from Docs opens the video test', await page.locator('#testRoot').isVisible());
  await page.keyboard.press('Escape');
  const splitOk = await page.evaluate(() => { const s = window.__dpTest.splitComment; const a = s('print("#1")  # hash in a string'); const b = s('x = 7 // 2  # 3'); const c = s('#!/bin/bash'); return a.code === 'print("#1")' && a.note === 'hash in a string' && b.code === 'x = 7 // 2' && b.note === '3' && c.note === ''; });
  check('comment splitter respects strings, // and shebangs', splitOk);
  // collapse
  await page.click('.docs-topic-list .learn-topic-btn.active'); await page.waitForTimeout(150);
  check('clicking the open topic folds its chapters', await page.locator('.docs-chapters').count() === 0);
  await page.click('.docs-topic-list .learn-topic-btn.active'); await page.waitForTimeout(150);
  check('clicking again unfolds them', await page.locator('.docs-chapters').count() === 1);
  // reading a chapter to the end (15s rule shortened by faking time)
  await page.evaluate(() => { const real = Date.now; const start = real(); Date.now = () => start + (real() - start) + 20000; });
  await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(300);
  await page.locator('.learn-nav-buttons').scrollIntoViewIfNeeded(); await page.waitForTimeout(700);
  check('reaching the end of a chapter marks it read', await page.locator('.docs-read-pill').count() === 1);
  check('read chapter gets a check in the sidebar', await page.locator('.docs-chapters .learn-chapter-item.active .read-mark').count() === 1);
  check('reading gives XP', /Read "/.test(await page.evaluate(() => JSON.parse(localStorage.getItem('fn-xp-v1')).log.map(l => l.why).join('|'))));

  await browser.close(); server.close();
  done(errors);
})();
