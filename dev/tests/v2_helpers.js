// Shared helpers for the v2 smoke tests: a tiny static server + check().
const http = require('http'), fs = require('fs'), path = require('path');
function serve(extra){
  extra = extra || {};
  const html = fs.readFileSync(path.resolve(__dirname, 'devops-practice-site.html'));
  const books = fs.readFileSync(path.resolve(__dirname, 'site/bookmarks.json'));
  const server = http.createServer((req, res) => {
    const u = req.url.split('?')[0];
    // No accounts backend in these tests (like the Claude preview): /api and /auth are 404.
    if (u.startsWith('/api/') || u.startsWith('/auth/')) { res.writeHead(404, {'Content-Type': 'application/json'}); return res.end('{"error":"not here"}'); }
    // Like Cloudflare Pages with no 404.html: any path that isn't a file gets index.html.
    if (u === '/' || u === '/index.html' || (!/\.[a-z0-9]+$/i.test(u) && !u.startsWith('/__'))) { res.writeHead(200, {'Content-Type': 'text/html'}); return res.end(html); }
    if (u === '/bookmarks.json') { res.writeHead(200, {'Content-Type': 'application/json'}); return res.end(books); }
    if (u === '/__me' && extra.me) { res.writeHead(200, {'Content-Type': 'application/json'}); return res.end(JSON.stringify({user: extra.me})); }
    if (u === '/__logout') { res.writeHead(200, {'Content-Type': 'text/plain'}); return res.end('logged out'); }
    res.writeHead(404); res.end();
  });
  return new Promise(r => server.listen(0, () => r({server, base: 'http://127.0.0.1:' + server.address().port + '/'})));
}
function checker(){
  const failures = [];
  const check = (n, c) => { if (!c) failures.push(n); console.log((c ? 'PASS' : 'FAIL') + ' - ' + n); };
  const done = (errors) => {
    const real = (errors || []).filter(e => !/ERR_TUNNEL|fonts\.g|i\.ytimg/.test(e));
    console.log('Errors:', real);
    if (real.length) failures.push('page errors');
    if (failures.length) { console.log('\nFAILURES:', failures.join(', ')); process.exit(1); }
    console.log('\nAll checks passed.');
    process.exit(0);
  };
  return {check, done};
}
async function fresh(page, base, ls){
  await page.goto(base);
  await page.evaluate((ls) => { localStorage.clear(); Object.keys(ls || {}).forEach(k => localStorage.setItem(k, ls[k])); }, ls || {});
  await page.reload();
  await page.waitForTimeout(700);
}
module.exports = {serve, checker, fresh};
