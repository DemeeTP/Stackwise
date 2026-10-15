// Link previews (v178): each public page URL comes back from the server with its own title, description,
// og/twitter tags and canonical link; private pages say noindex; /docs chapters keep their own tags.
// Needs the local server (npm run dev). Plain HTTP, no browser.
const { BASE } = require('./_paths');

const tag = (html, re) => { const m = html.match(re); return m ? m[1] : null; };
const meta = (html, attr, name) => tag(html, new RegExp('<meta ' + attr + '="' + name + '" content="([^"]*)"'));

(async () => {
  const failures = [];
  const check = (n, c) => { if (!c) failures.push(n); console.log((c ? 'PASS' : 'FAIL') + ' - ' + n); };
  const get = async (p) => (await fetch(BASE + p, { headers: { 'User-Agent': 'smoke-meta' } })).text();

  const pages = {
    '/interview': 'DevOps interview questions',
    '/cheat-sheets': 'DevOps cheat sheets',
    '/cheat-sheets/kubernetes': 'Kubernetes cheat sheet',
    '/challenges': 'Hands-on DevOps challenges',
    '/challenges/git': 'Git challenges',
    '/sources': 'Free DevOps courses',
    '/exam': 'DevOps practice exam',
    '/help': 'Help center',
  };
  for (const [p, want] of Object.entries(pages)) {
    const h = await get(p);
    const title = tag(h, /<title>([^<]*)<\/title>/);
    const desc = meta(h, 'name', 'description');
    check(p + ': title "' + title + '"', title === want + ' · Stackwise');
    check(p + ': its own description', !!desc && !/^Free docs, video courses and hands-on labs/.test(desc) && desc.length > 40);
    check(p + ': og:title, og:description, twitter tags match', meta(h, 'property', 'og:title') === title && meta(h, 'property', 'og:description') === desc && meta(h, 'name', 'twitter:title') === title && meta(h, 'name', 'twitter:description') === desc);
    check(p + ': canonical and og:url point at the page', tag(h, /<link rel="canonical" href="([^"]*)"/) === BASE + p && meta(h, 'property', 'og:url') === BASE + p);
    check(p + ': still the app (page script present)', h.includes('id="learnContent"'));
  }
  const trailing = await get('/interview/');
  check('a trailing slash gets the same tags, canonical without it', tag(trailing, /<link rel="canonical" href="([^"]*)"/) === BASE + '/interview');

  for (const p of ['/profile', '/settings', '/notes', '/admin']) {
    const h = await get(p);
    check(p + ': noindex', h.includes('<meta name="robots" content="noindex">'));
    check(p + ': no canonical added', !/<link rel="canonical"/.test(h));
  }
  const home = await get('/');
  check('home keeps its own tags', tag(home, /<title>([^<]*)<\/title>/) === 'Stackwise: learn DevOps, one command at a time' && !home.includes('noindex'));
  const doc = await get('/docs/linux/2');
  check('/docs chapters keep their chapter title', /Permissions and users · Linux Docs · Stackwise/.test(tag(doc, /<title>([^<]*)<\/title>/) || ''));
  check('/docs chapters have exactly one canonical', (doc.match(/<link rel="canonical"/g) || []).length === 1);
  const api = await fetch(BASE + '/api/me');
  check('API responses untouched (JSON)', (api.headers.get('content-type') || '').includes('json'));

  if (failures.length) { console.log('\nFAILURES:', failures.join(', ')); process.exit(1); }
  console.log('\nAll checks passed.');
})();
