// Certificate tests (v183) against `npm run dev` (local D1). Run: node api/certs_test.mjs [base]
// Uses the server's own question bank to know the right answers, and rewinds attempt clocks in the local database
// to check the 15-minute limit and the once-a-day rule without waiting.
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CERT_BANK, CERT_RULES } from '../../lib/cert_bank.js';

const BASE = process.argv[2] || 'http://127.0.0.1:8788';
const DEV = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const fails = [];
const check = (n, c) => { if (!c) fails.push(n); console.log((c ? 'PASS' : 'FAIL') + ' - ' + n); };
function client() {
  const jar = {};
  async function req(p, { method = 'GET', body, redirect = 'manual' } = {}) {
    const h = {};
    const ck = Object.entries(jar).map(([k, v]) => k + '=' + v).join('; ');
    if (ck) h.Cookie = ck;
    if (body !== undefined) { h['Content-Type'] = 'application/json'; h.Origin = BASE; }
    const r = await fetch(BASE + p, { method, headers: h, body: body !== undefined ? JSON.stringify(body) : undefined, redirect });
    for (const sc of r.headers.getSetCookie()) { const [pair] = sc.split(';'); const i = pair.indexOf('='); if (/Max-Age=0/.test(sc)) delete jar[pair.slice(0, i)]; else jar[pair.slice(0, i)] = pair.slice(i + 1); }
    let data = null, text = '';
    try { text = await r.clone().text(); data = JSON.parse(text); } catch (e) {}
    return { status: r.status, data, text };
  }
  return { req };
}
// SQL against the local database the dev server uses
function sql(cmd) {
  const bin = path.join(DEV, 'node_modules', '.bin', process.platform === 'win32' ? 'wrangler.cmd' : 'wrangler');
  const r = spawnSync(bin, ['d1', 'execute', 'DB', '--local', '--command', cmd], { cwd: path.join(DEV, '.local-site'), encoding: 'utf8', shell: process.platform === 'win32' });
  if (r.status !== 0) throw new Error('sql failed: ' + (r.stderr || r.stdout));
}
const right = (topic, q) => { const b = CERT_BANK[topic].find((x) => x.q === q.q); return q.o.indexOf(b.o[b.a]); };
const wrong = (topic, q) => { const r = right(topic, q); return (r + 1) % 4; };

const tag = Date.now().toString(36).slice(-5);
const guest = client();
check('guest: GET /api/certs needs sign-in', (await guest.req('/api/certs')).status === 401);
check('guest: can\'t start a test', (await guest.req('/api/certs/start', { method: 'POST', body: { topic: 'Linux' } })).status === 401);

const u = client(), other = client();
await u.req('/auth/dev?user=cert' + tag);
await other.req('/auth/dev?user=certo' + tag);
let r = await u.req('/api/certs');
check('overview: no certificates yet, 8 topics, the rules', r.status === 200 && r.data.certs.length === 0 && r.data.all.length === 8 && r.data.rules.pass === CERT_RULES.pass);
check('unknown topic refused', (await u.req('/api/certs/start', { method: 'POST', body: { topic: 'Cooking' } })).status === 400);

// a test never contains the answers
r = await u.req('/api/certs/start', { method: 'POST', body: { topic: 'Linux' } });
const lin = r.data;
check('start: ' + CERT_RULES.perTest + ' questions with 4 options each', r.status === 200 && lin.questions.length === CERT_RULES.perTest && lin.questions.every((q) => q.o.length === 4));
check('start: the answers and chapters are not sent', !/"a":|"ch":/.test(r.text));
check('start: ends in about ' + CERT_RULES.minutes + ' minutes', Math.abs(lin.endsAt - Date.now() - CERT_RULES.minutes * 60000) < 30000);
const again = (await u.req('/api/certs/start', { method: 'POST', body: { topic: 'Linux' } })).data;
check('starting again continues the same test (no new questions to peek at)', again.attempt === lin.attempt && JSON.stringify(again.questions) === JSON.stringify(lin.questions));
check('options are shuffled per test (not always the bank order)', lin.questions.some((q) => right('Linux', q) !== 0));

// someone else can't hand in your test
check('another account can\'t hand in this test', (await other.req('/api/certs/submit', { method: 'POST', body: { attempt: lin.attempt, answers: [] } })).status === 404);

// fail
r = await u.req('/api/certs/submit', { method: 'POST', body: { attempt: lin.attempt, answers: lin.questions.map((q) => wrong('Linux', q)) } });
check('all wrong: score 0, not passed', r.status === 200 && r.data.score === 0 && r.data.passed === false && r.data.cert === null);
check('the review says right/wrong and the chapter, never the right answer', r.data.review.length === CERT_RULES.perTest && r.data.review.every((x) => x.ok === false && typeof x.ch === 'string' && Object.keys(x).length === 2));
check('next try in about ' + CERT_RULES.retryHours + ' hours', Math.abs(r.data.nextAt - Date.now() - CERT_RULES.retryHours * 3600000) < 60000);
check('a test can be handed in only once', (await u.req('/api/certs/submit', { method: 'POST', body: { attempt: lin.attempt, answers: [] } })).status === 409);
r = await u.req('/api/certs/start', { method: 'POST', body: { topic: 'Linux' } });
check('no new Linux test until tomorrow', r.status === 429 && r.data.nextAt > Date.now());

// junk answers count as wrong
const git = (await u.req('/api/certs/start', { method: 'POST', body: { topic: 'Git' } })).data;
r = await u.req('/api/certs/submit', { method: 'POST', body: { attempt: git.attempt, answers: ['0', 5, -1, null, 1.5, {}, [], true] } });
check('junk answers score nothing', r.status === 200 && r.data.score === 0);

// pass
const py = (await u.req('/api/certs/start', { method: 'POST', body: { topic: 'Python' } })).data;
const pyAns = py.questions.map((q) => right('Python', q));
pyAns[0] = wrong('Python', py.questions[0]); pyAns[1] = wrong('Python', py.questions[1]);   // exactly the pass mark
r = await u.req('/api/certs/submit', { method: 'POST', body: { attempt: py.attempt, answers: pyAns } });
check('8 of 10 passes and issues a certificate', r.status === 200 && r.data.passed === true && r.data.score === CERT_RULES.pass && /^[A-Z2-9]{12}$/.test(r.data.cert && r.data.cert.id));
const certId = r.data.cert.id;
r = await u.req('/api/certs/start', { method: 'POST', body: { topic: 'Python' } });
check('no second Python test once earned', r.status === 409 && r.data.certId === certId);
r = await u.req('/api/certs');
check('overview lists the certificate and the Linux wait', r.data.certs.length === 1 && r.data.certs[0].topic === 'Python' && r.data.topics.Linux && r.data.topics.Linux.nextAt > Date.now());

// the public page
r = await guest.req('/cert/' + certId);
check('public page: 200 for anyone, with the name, topic and score', r.status === 200 && r.text.includes('cert' + tag) && r.text.includes('>Python<') && r.text.includes('8 / 10'));
check('public page: its own title and preview', /<title>[^<]*Python certificate · Stackwise<\/title>/.test(r.text) && r.text.includes('property="og:title"') && r.text.includes('rel="canonical" href="' + BASE + '/cert/' + certId + '"'));
check('lower-case ids work too', (await guest.req('/cert/' + certId.toLowerCase())).status === 200);
r = await guest.req('/cert/ZZZZZZZZZZZZ');
check('unknown id: 404 and noindex', r.status === 404 && r.text.includes('noindex'));
check('a weird id is a 404, not an error', (await guest.req('/cert/%3Cscript%3E')).status === 404);

// time: the 15-minute limit and the daily retry (clocks rewound in the local database)
sql(`UPDATE cert_attempts SET started_at = started_at - ${(CERT_RULES.retryHours + 1) * 3600000} WHERE id = '${lin.attempt}'`);
const lin2 = (await u.req('/api/certs/start', { method: 'POST', body: { topic: 'Linux' } })).data;
check('a day later, Linux can be tried again', !!(lin2 && lin2.attempt) && lin2.attempt !== lin.attempt);
sql(`UPDATE cert_attempts SET started_at = started_at - ${(CERT_RULES.minutes + 2) * 60000} WHERE id = '${lin2.attempt}'`);
r = await u.req('/api/certs/submit', { method: 'POST', body: { attempt: lin2.attempt, answers: lin2.questions.map((q) => right('Linux', q)) } });
check('handed in after the time limit: not counted', r.status === 200 && r.data.late === true && r.data.passed === false && r.data.score === 0);
check('an abandoned test counts as a try (no peeking and restarting)', (await u.req('/api/certs/start', { method: 'POST', body: { topic: 'Linux' } })).status === 429);

// the questions are never in the page
const page = await (await fetch(BASE + '/')).text();
check('no certificate question appears in the page', Object.values(CERT_BANK).flat().every((q) => !page.includes(q.q)));

// deleting the account removes the certificate
await u.req('/api/account', { method: 'DELETE', body: {} });
check('after account deletion the certificate page is gone', (await guest.req('/cert/' + certId)).status === 404);

console.log(fails.length ? '\nFAILED: ' + fails.length + '\n - ' + fails.join('\n - ') : '\nAll checks passed.');
process.exit(fails.length ? 1 : 0);
