// Where the tests find things, so they run both in the repo (dev/tests) and in a flat work folder.
const path = require('path'), fs = require('fs'), os = require('os');
const first = (...c) => c.find(p => fs.existsSync(p)) || c[0];
module.exports = {
  SITE: process.env.SITE_FILE || first(path.resolve(__dirname, '../devops-practice-site.html'), path.resolve(__dirname, 'devops-practice-site.html')),
  BOOKMARKS: first(path.resolve(__dirname, '../../public/bookmarks.json'), path.resolve(__dirname, 'site/bookmarks.json')),
  SHOTS: process.env.SHOTS_DIR || os.tmpdir(),
  BASE: process.env.BASE_URL || 'http://127.0.0.1:8788',
  // chromium.launch() options: the browser preinstalled in Claude Code cloud containers if it's there, else Playwright's own (v179)
  LAUNCH: fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {}
};
