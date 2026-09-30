// Full OAuth round trip against a fake Google/GitHub (local only).
import http from 'node:http';
import crypto from 'node:crypto';
// A new fake Google/GitHub person every run, so "signs up and gets the welcome" holds on a used local DB too.
const RUN = Date.now().toString(36), GH_ID = Date.now() % 1e9;
const BASE = 'http://127.0.0.1:8788';
const fails = []; const check = (n, c) => { if (!c) fails.push(n); console.log((c ? 'PASS' : 'FAIL') + ' - ' + n); };
let expectChallenge = '';
const b64u = (buf) => buf.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const srv = http.createServer(async (req, res) => {
  let body = ''; for await (const c of req) body += c;
  const send = (code, obj) => { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(obj)); };
  if (req.url === '/google/token') {
    const f = new URLSearchParams(body);
    const ok = f.get('code') === 'gcode' && f.get('client_secret') === 'test-google-secret' && f.get('grant_type') === 'authorization_code' && b64u(crypto.createHash('sha256').update(f.get('code_verifier') || '').digest()) === expectChallenge && /\/auth\/google\/callback$/.test(f.get('redirect_uri'));
    return ok ? send(200, { access_token: 'gat' }) : send(400, { error: 'bad' });
  }
  if (req.url === '/google/userinfo') return req.headers.authorization === 'Bearer gat' ? send(200, { sub: 'g-' + RUN, email: 'Alice.OAuth.' + RUN + '@Example.test', email_verified: true, name: 'Alice Oauth', picture: 'https://example.test/a.png' }) : send(401, {});
  if (req.url === '/github/token') { const j = JSON.parse(body || '{}'); return j.code === 'ghcode' && j.client_secret === 'test-github-secret' ? send(200, { access_token: 'ghat' }) : send(400, {}); }
  if (req.url === '/github/user') return req.headers.authorization === 'Bearer ghat' && req.headers['user-agent'] ? send(200, { id: GH_ID, login: 'aliceGH', name: 'Alice GH', avatar_url: 'https://avatars.example/x' }) : send(401, {});
  if (req.url === '/github/user/emails') return send(200, [{ email: 'other@example.test', primary: false, verified: true }, { email: 'alice.oauth.' + RUN + '@example.test', primary: true, verified: true }]);
  send(404, {});
});
await new Promise(r => srv.listen(8799, '127.0.0.1', r));
function jarClient() {
  const jar = {};
  return async (path, opts = {}) => {
    const h = { ...(opts.headers || {}) };
    const ck = Object.entries(jar).map(([k, v]) => k + '=' + v).join('; '); if (ck) h.Cookie = ck;
    const r = await fetch(path.startsWith('http') ? path : BASE + path, { ...opts, headers: h, redirect: 'manual' });
    for (const sc of r.headers.getSetCookie()) { const [p] = sc.split(';'); const i = p.indexOf('='); if (/Max-Age=0/.test(sc)) delete jar[p.slice(0, i)]; else jar[p.slice(0, i)] = p.slice(i + 1); }
    r.jar = jar; return r;
  };
}
const c = jarClient();
let r = await c('/auth/google?next=/settings');
const loc = new URL(r.headers.get('location'));
expectChallenge = loc.searchParams.get('code_challenge');
check('Google authorize URL has PKCE S256, state, email scope', loc.searchParams.get('code_challenge_method') === 'S256' && !!expectChallenge && loc.searchParams.get('scope') === 'openid email profile' && !!r.jar.oauth_state);
r = await c('/auth/google/callback?code=gcode&state=' + loc.searchParams.get('state'));
check('Google callback signs in and returns to next', r.status === 303 && r.headers.get('location') === '/settings?welcome=1' && !!r.jar.sid && !r.jar.oauth_state);
let me = await (await c('/api/me')).json();
check('account created from Google profile', me.user && me.user.name === 'Alice Oauth' && me.user.avatar === 'https://example.test/a.png' && me.user.email === 'alice.oauth.' + RUN + '@example.test');
const uname = me.user && me.user.username;
r = await c('/auth/google/callback?code=gcode&state=' + loc.searchParams.get('state'));
check('state cannot be replayed after use', r.status === 303 && /signin=state/.test(r.headers.get('location')));
const c2 = jarClient();
r = await c2('/auth/github?next=/');
const gl = new URL(r.headers.get('location'));
check('GitHub authorize URL asks for user + email', gl.searchParams.get('scope') === 'read:user user:email');
r = await c2('/auth/github/callback?code=ghcode&state=' + gl.searchParams.get('state'));
me = await (await c2('/api/me')).json();
check('GitHub with the same verified email links to the same account', r.status === 303 && me.user && me.user.username === uname);
r = await c2('/auth/github/callback?error=access_denied&state=x');
check('cancelled sign-in goes home with a message', /signin=cancelled/.test(r.headers.get('location')));
r = await jarClient()('/auth/github/callback?code=ghcode&state=forged');
check('forged state without cookie refused', /signin=state/.test(r.headers.get('location')));
srv.close();
console.log(fails.length ? '\nFAILURES: ' + fails.join(', ') : '\nAll checks passed.');
process.exit(fails.length ? 1 : 0);
