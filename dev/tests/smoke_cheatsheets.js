// v121 cheat sheets: topic hero, 8 topic cards, "at a glance" diagram, section cards,
// search + filters, "known" ticks, copy, flashcards, quiz, download, and the Docs notes privacy line.
const { chromium } = require('playwright');
const fs = require('fs');
const { serve, checker, fresh } = require('./v2_helpers');
(async () => {
  const { server, base } = await serve();
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1360, height: 900 }, acceptDownloads: true });
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: base.replace(/\/$/, '') });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const { check, done } = checker();
  await fresh(page, base, { 'fn-theme': 'light' });
  const data = await page.evaluate(() => window.__DP_DATA.cheats);
  await page.goto(base + 'cheat-sheets/linux'); await page.waitForTimeout(700);
  check('/cheat-sheets/linux opens the Linux sheet', await page.locator('section.page.active').getAttribute('id') === 'cheatsheets' && /Linux/.test(await page.locator('.cs-hero h1').innerText()));
  check('8 topic cards', await page.locator('.cs-topic-card').count() === 8);
  check('an "at a glance" diagram', await page.locator('.cs-visual svg').count() === 1);
  const linuxBlocks = data.Linux.length, linuxItems = data.Linux.reduce((n, b) => n + b[1].length, 0);
  check('one card per section (' + linuxBlocks + ')', await page.locator('#csBlocks .cs-card').count() === linuxBlocks && await page.locator('.cs-toc-item').count() === linuxBlocks);
  check('every line listed (' + linuxItems + ')', await page.locator('#csBlocks .cs-row').count() === linuxItems);
  check('commands have a copy button', await page.locator('#csBlocks .cs-row.is-code .cs-copy').count() === await page.locator('#csBlocks .cs-row.is-code').count());
  // search
  await page.fill('#csQuery', 'chmod'); await page.waitForTimeout(150);
  const rows = await page.locator('#csBlocks .cs-row').count();
  check('search narrows the lines and highlights the word', rows > 0 && rows < 10 && await page.locator('#csBlocks mark').count() >= rows);
  await page.fill('#csQuery', 'zzzz-nothing'); await page.waitForTimeout(150);
  check('no results message', await page.locator('#csEmpty').isVisible());
  await page.fill('#csQuery', ''); await page.waitForTimeout(150);
  await page.click('[data-cs-filter="cmd"]'); await page.waitForTimeout(150);
  check('Commands filter shows only commands', await page.locator('#csBlocks .cs-row:not(.is-code)').count() === 0 && await page.locator('#csBlocks .cs-row').count() > 0);
  await page.click('[data-cs-filter="all"]'); await page.waitForTimeout(150);
  // known
  await page.locator('#csBlocks .cs-know').first().click(); await page.waitForTimeout(150);
  check('ticking a line marks it known and updates the ring', await page.locator('#csBlocks .cs-row.known').count() === 1 && /1 of \d+ known/.test(await page.locator('.cs-hero-ring').innerText()));
  await page.click('[data-cs-filter="known"]'); await page.waitForTimeout(150);
  check('Known filter shows it', await page.locator('#csBlocks .cs-row').count() === 1);
  await page.click('[data-cs-filter="all"]'); await page.waitForTimeout(100);
  // copy
  await page.locator('#csBlocks .cs-row.is-code').first().hover();
  await page.locator('#csBlocks .cs-row.is-code .cs-copy').first().click(); await page.waitForTimeout(150);
  check('copy puts the command on the clipboard', await page.evaluate(() => navigator.clipboard.readText()) === 'pwd');
  // flashcards
  await page.click('[data-cs-act="cards"]'); await page.waitForTimeout(200);
  check('flashcards open', await page.locator('#fcCard').isVisible());
  await page.keyboard.press(' '); await page.waitForTimeout(600);
  check('space flips the card', await page.locator('#fcCard.flipped').count() === 1);
  await page.click('#fcYes'); await page.waitForTimeout(150);
  check('"I knew it" moves on to card 2', /^2 \//.test(await page.locator('.fc-top span').first().innerText()));
  await page.keyboard.press('Escape'); await page.waitForTimeout(150);
  check('knew-it cards are ticked on the sheet', await page.locator('#csBlocks .cs-row.known').count() === 2);
  // quiz
  await page.click('[data-cs-act="quiz"]'); await page.waitForTimeout(200);
  check('quiz shows 4 options', await page.locator('.qz-opt').count() === 4);
  for (let i = 0; i < 10; i++) { await page.locator('.qz-opt').first().click(); await page.waitForTimeout(1500); }
  check('quiz ends with a score', /\d+\/10/.test(await page.locator('#qzBox .ring').innerText()));
  await page.click('#qzClose');
  // topic switch + download
  await page.click('.cs-topic-card[data-cs-topic2="Docker"]'); await page.waitForTimeout(300);
  check('switching topic updates the URL and sections', /\/cheat-sheets\/docker$/.test(page.url()) && await page.locator('#csBlocks .cs-card').count() === data.Docker.length);
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('[data-cs-act="download"]')]);
  const txt = fs.readFileSync(await dl.path(), 'utf8');
  check('download is a readable text sheet', dl.suggestedFilename() === 'docker-cheatsheet.txt' && /Dockerfile/.test(txt) && /docker compose up -d/.test(txt));
  // every topic has a diagram and no errors
  for (const tp of Object.keys(data)) {
    await page.click('.cs-topic-card[data-cs-topic2="' + tp + '"]'); await page.waitForTimeout(150);
    if (await page.locator('.cs-visual svg text').count() < 5) check(tp + ' diagram draws', false);
  }
  // phone
  await page.setViewportSize({ width: 390, height: 844 }); await page.waitForTimeout(200);
  check('no sideways scroll on a phone', await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
  // Docs notes say they're private
  await page.setViewportSize({ width: 1360, height: 900 });
  await page.goto(base + 'docs/linux/1'); await page.waitForTimeout(700);
  check('Docs notes say only you can see them', /Only you can see your notes/.test(await page.locator('.learn-notes-private').innerText()));
  await browser.close(); server.close();
  done(errors);
})();
