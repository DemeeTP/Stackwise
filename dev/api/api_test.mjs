// Backend tests against `wrangler pages dev` (local D1). Run: node api_test.mjs [base]
const BASE = process.argv[2] || 'http://127.0.0.1:8788';
const fails = [];
const check = (n, c) => { if (!c) fails.push(n); console.log((c ? 'PASS' : 'FAIL') + ' - ' + n); };
function client() {
  let jar = {};
  async function req(path, { method = 'GET', body, headers = {}, redirect = 'manual' } = {}) {
    const h = { ...headers };
    const ck = Object.entries(jar).map(([k, v]) => k + '=' + v).join('; ');
    if (ck) h.Cookie = ck;
    if (body !== undefined) { h['Content-Type'] = 'application/json'; if (!('Origin' in h)) h.Origin = BASE; }
    const r = await fetch(BASE + path, { method, headers: h, body: body !== undefined ? JSON.stringify(body) : undefined, redirect });
    for (const sc of r.headers.getSetCookie()) {
      const [pair] = sc.split(';'); const i = pair.indexOf('=');
      const k = pair.slice(0, i), v = pair.slice(i + 1);
      if (/Max-Age=0/.test(sc)) delete jar[k]; else jar[k] = v;
    }
    let data = null; try { data = await r.clone().json(); } catch (e) {}
    return { status: r.status, data, headers: r.headers };
  }
  return { req, jar: () => jar };
}
const lib = await (await fetch(BASE + '/bookmarks.json')).json();
const ytItem = 'yt:' + lib.items.find(i => /youtube/.test(i.url)).url.match(/v=([\w-]{11})/)[1];
const udItem = 'udemy:' + lib.items.find(i => /udemy/.test(i.url)).url.match(/course\/([a-z0-9-]+)/)[1];
const tag = Date.now().toString(36).slice(-4);

const guest = client();
let r = await guest.req('/api/me');
check('guest /api/me says db ready, no user', r.status === 200 && r.data.db === true && r.data.user === null && r.data.providers.google);
r = await guest.req('/api/progress', { method: 'POST', body: { items: {} } });
check('guest cannot write', r.status === 401);
r = await guest.req('/auth/github');
check('GitHub sign-in redirects to github with state', r.status === 302 && /github\.com\/login\/oauth\/authorize/.test(r.headers.get('location')) && /state=/.test(r.headers.get('location')));
r = await guest.req('/auth/github/callback?code=x&state=WRONG');
check('callback with a wrong state is refused', r.status === 303 && /signin=state/.test(r.headers.get('location')));
r = await guest.req('/__login');
check('old password login URL redirects home', r.status === 303 && r.headers.get('location') === '/');

const alice = client(), bob = client(), carol = client();
r = await alice.req('/auth/dev?user=alice' + tag + '&next=/exam');
check('first sign-in returns to next with ?welcome=1 (pick a username)', r.status === 303 && r.headers.get('location') === '/exam?welcome=1' && !!alice.jar().sid);
r = await client().req('/auth/dev?user=alice' + tag + '&next=/exam');
check('signing in again has no welcome', r.headers.get('location') === '/exam');
await bob.req('/auth/dev?user=bob' + tag);
await carol.req('/auth/dev?user=carol' + tag + '&email=admin@example.test');
r = await alice.req('/api/me');
const aName = r.data.user.username;
check('/api/me returns the signed-in user', r.data.user && aName === 'alice' + tag && r.data.user.admin === false);
check('carol (ADMIN_EMAILS) is admin', (await carol.req('/api/me')).data.user.admin === true);
const bName = (await bob.req('/api/me')).data.user.username;
const cName = (await carol.req('/api/me')).data.user.username;

// progress
r = await alice.req('/api/progress', { method: 'POST', body: { items: { 'fn-xp-v1': { v: '{"total":42}', t: 1000 }, 'fn-page': { v: 'x', t: 1000 }, 'bad key': { v: 'x', t: 1 } }, summary: { xp: 42, streak: 3, coursesFinished: 2, junk: 9 } } });
check('progress saved (skips device-only and bad keys)', r.status === 200 && r.data.saved === 2);
r = await alice.req('/api/progress');
check('progress comes back', r.data.items['fn-xp-v1'].v === '{"total":42}' && !r.data.items['fn-page']);
check('server-only rows never come back to the page', !Object.keys(r.data.items).some((k) => !k.startsWith('fn-')));

await alice.req('/api/progress', { method: 'POST', body: { items: { 'fn-xp-v1': { v: '{"total":1}', t: 500 } } } });
r = await alice.req('/api/progress');
check('older write does not overwrite newer', r.data.items['fn-xp-v1'].v === '{"total":42}');
r = await bob.req('/api/progress');
check('progress is per user', !r.data.items['fn-xp-v1']);
r = await alice.req('/api/progress', { method: 'POST', body: { items: {} } , headers: { Origin: 'https://evil.example' } });
check('cross-site write refused', r.status === 403);

// profile
r = await alice.req('/api/profile', { method: 'PUT', body: { username: 'bad name!' } });
check('invalid username rejected', r.status === 400);
r = await alice.req('/api/profile', { method: 'PUT', body: { username: bName } });
check('taken username rejected', r.status === 409);
r = await alice.req('/api/profile', { method: 'PUT', body: { name: 'Alice', bio: 'Hi', website: 'javascript:alert(1)' } });
check('non-http website rejected', r.status === 400);
r = await alice.req('/api/profile', { method: 'PUT', body: { name: 'Alice', bio: 'Learning DevOps', banner: 'aurora', avatar: 'preset:fox', github: 'alice' } });
check('profile updated', r.status === 200 && r.data.user.name === 'Alice' && r.data.user.banner === 'aurora' && r.data.user.avatar === 'preset:fox');
r = await alice.req('/api/profile', { method: 'PUT', body: { banner: 'nope' } });
check('unknown banner rejected', r.status === 400);
r = await guest.req('/api/users/' + aName);
check('public profile visible to guests, email never included', r.status === 200 && r.data.canSee && r.data.user.summary.xp === 42 && !('email' in r.data.user) && !JSON.stringify(r.data).includes('@example.test'));
// cheating: the page can claim anything, the public numbers stay honest
await alice.req('/api/progress', { method: 'POST', body: { items: {}, summary: { xp: 9999999, level: 99, streak: 500, bestStreak: 900, videosWatched: 50, coursesFinished: 60, bestExam: 400 } } });
{
  const sum = (await alice.req('/api/users/' + aName)).data.user.summary;
  check('cheated XP is capped per day, level follows XP', sum.xp <= 4042 && sum.level <= 9);
  check("a streak can't be older than the account", sum.streak <= 1 && sum.bestStreak <= 1);
  check('videos count only when the server saw them watched', sum.videosWatched === 0);
  check('exam score is at most 100', sum.bestExam === 100);
}
r = await alice.req('/api/progress', { method: 'POST', body: { items: { 'fn-big-a': { v: 'x'.repeat(290000), t: Date.now() } } } });
check('big progress values still save', r.data.saved === 1);

// reviews
r = await alice.req('/api/reviews', { method: 'POST', body: { item: 'yt:notinlibrry', stars: 5, body: 'x' } });
check('reviews only for library items', r.status === 400);
r = await alice.req('/api/reviews', { method: 'POST', body: { item: ytItem, stars: 6, body: 'x' } });
check('stars must be 1-5', r.status === 400);
r = await alice.req('/api/reviews', { method: 'POST', body: { item: ytItem, stars: 5, body: 'Finally understood SSH keys' } });
check('review saved', r.status === 200);
await alice.req('/api/reviews', { method: 'POST', body: { item: ytItem, stars: 4, body: 'Edited: SSH keys and nginx' } });
await bob.req('/api/reviews', { method: 'POST', body: { item: ytItem, stars: 2, body: 'Too fast for me' } });
await bob.req('/api/reviews', { method: 'POST', body: { item: udItem, stars: 5, body: 'Great course' } });
r = await guest.req('/api/reviews?item=' + encodeURIComponent(ytItem));
const aRev = r.data.reviews.find(x => x.author.username === aName), bRev = r.data.reviews.find(x => x.author.username === bName);
check('guests can read reviews; one per person (edit replaces)', r.data.reviews.filter(x => x.author.username === aName).length === 1 && aRev.stars === 4 && /Edited/.test(aRev.body));
r = await alice.req('/api/reviews/' + aRev.id + '/vote', { method: 'POST', body: { value: 1 } });
check('cannot vote on your own review', r.status === 400);
r = await bob.req('/api/reviews/' + aRev.id + '/vote', { method: 'POST', body: { value: 1 } });
check('like counted', r.data.up === 1 && r.data.myVote === 1);
r = await carol.req('/api/reviews/' + aRev.id + '/vote', { method: 'POST', body: { value: -1 } });
check('dislike counted', r.data.up === 1 && r.data.down === 1);
r = await bob.req('/api/reviews/' + aRev.id + '/vote', { method: 'POST', body: { value: 0 } });
check('vote can be taken back', r.data.up === 0);
r = await bob.req('/api/reviews/' + aRev.id + '/replies', { method: 'POST', body: { body: 'Which chapter covers nginx?' } });
check('reply saved', r.status === 200);
r = await alice.req('/api/reviews?item=' + encodeURIComponent(ytItem));
const aRev2 = r.data.reviews.find(x => x.id === aRev.id);
check('replies come with the review; mine flags set', aRev2.replies.length === 1 && aRev2.replies[0].author.username === bName && aRev2.mine === true && aRev2.myVote === 0);
r = await guest.req('/api/reviews/summary');
check('summary has count and average', r.data.items[ytItem] && r.data.items[ytItem].n >= 2 && typeof r.data.items[ytItem].avg === 'number');
r = await bob.req('/api/replies/' + aRev2.replies[0].id, { method: 'DELETE', body: {} });
check('reply author can delete their reply', r.status === 200);
r = await bob.req('/api/reviews/' + aRev.id, { method: 'DELETE', body: {} });
check("can't delete someone else's review", r.status === 403);
r = await carol.req('/api/reviews/' + bRev.id, { method: 'DELETE', body: {} });
check('admin can delete any review', r.status === 200);

// private profile + friends
await bob.req('/api/profile', { method: 'PUT', body: { isPublic: false } });
r = await alice.req('/api/users/' + bName);
check('private profile hides reviews from non-friends', r.data.canSee === false && !r.data.reviews && r.data.relation === 'none');
r = await alice.req('/api/users?q=' + bName.slice(0, 4));
check('private people are not in search', !r.data.users.some(u => u.username === bName));
r = await alice.req('/api/friends/' + bName, { method: 'POST', body: {} });
check('friend request sent', r.data.relation === 'pending_out');
r = await bob.req('/api/friends');
check('bob sees the incoming request', r.data.incoming.some(u => u.username === aName));
r = await bob.req('/api/friends/' + aName, { method: 'POST', body: {} });
check('bob accepts', r.data.relation === 'friends');
r = await alice.req('/api/users/' + bName);
check('friends can see a private profile', r.data.canSee === true && r.data.relation === 'friends' && Array.isArray(r.data.reviews) && r.data.friends.some(f => f.username === aName));
r = await alice.req('/api/friends/' + aName, { method: 'POST', body: {} });
check("can't friend yourself", r.status === 400);
r = await alice.req('/api/friends/' + bName, { method: 'DELETE', body: {} });
check('unfriend', r.data.relation === 'none');

// notifications: social events come back as `social` (unread only, shown once as pop-ups); the bell is news
r = await alice.req('/api/notifications');
const kinds = r.data.social.map(n => n.kind);
check('alice has welcome, like and reply events', kinds.includes('welcome') && kinds.includes('review_reply') && r.data.social.length >= 2);
check('a like that was taken back is not listed', !r.data.social.some(n => n.kind === 'review_like' && n.actor && n.actor.username === bName));
check('reply event names the replier and quotes it', r.data.social.some(n => n.kind === 'review_reply' && n.actor.username === bName && /nginx/.test(n.body)));
r = await bob.req('/api/reviews/' + aRev.id + '/vote', { method: 'POST', body: { value: 1 } });
const likeEv = (await alice.req('/api/notifications')).data.social.find(n => n.kind === 'review_like' && n.actor.username === bName);
check('liking notifies the author', !!likeEv);
await alice.req('/api/notifications', { method: 'POST', body: { ids: [likeEv.id] } });
check('a shown event is not sent again', !(await alice.req('/api/notifications')).data.social.some(n => n.id === likeEv.id));
check('guests get no notifications', (await guest.req('/api/notifications')).status === 401);
r = await carol.req('/api/friends/' + aName, { method: 'POST', body: {} });
check('friend request notifies', (await alice.req('/api/notifications')).data.social.some(n => n.kind === 'friend_request' && n.actor.username === cName));
await alice.req('/api/friends/' + cName, { method: 'POST', body: {} });
const cn = (await carol.req('/api/notifications')).data.social;
check('accepting notifies the requester and clears the request', cn.some(n => n.kind === 'friend_accept' && n.actor.username === aName) && !(await alice.req('/api/notifications')).data.social.some(n => n.kind === 'friend_request' && n.actor.username === cName));
// news (only admins post; everyone signed in sees it in the bell)
r = await bob.req('/api/admin/news', { method: 'POST', body: { title: 'Hello', body: 'x' } });
check('only admins can post news', r.status === 403);
r = await carol.req('/api/admin/news', { method: 'POST', body: { title: 'x' } });
check('news needs a title', r.status === 400);
r = await carol.req('/api/admin/news', { method: 'POST', body: { title: 'New chapters' + tag, body: 'Five of them.', link: 'javascript:alert(1)' } });
check('news links must be / or https', r.status === 400);
r = await carol.req('/api/admin/news', { method: 'POST', body: { title: 'New chapters' + tag, body: 'Five of them.', link: '/docs/kubernetes/1' } });
check('admin posts news', r.status === 200);
r = await alice.req('/api/notifications');
const post = r.data.items.find(n => n.title === 'New chapters' + tag);
check('news shows in the bell, unread', post && !post.read && r.data.unread >= 1 && post.link === '/docs/kubernetes/1');
await alice.req('/api/notifications', { method: 'POST', body: { ids: [post.id] } });
r = await alice.req('/api/notifications');
check('news marked read', r.data.items.find(n => n.id === post.id).read === true);
await bob.req('/api/notifications', { method: 'POST', body: {} });
check('mark all read (news)', (await bob.req('/api/notifications')).data.unread === 0);
const adminList = (await carol.req('/api/admin/news')).data.items;
const mine = adminList.find(n => n.title === 'New chapters' + tag);
check('admin sees who read it', mine && mine.reads >= 1);
r = await carol.req('/api/admin/news/' + mine.id, { method: 'DELETE', body: {} });
check('admin deletes news', r.status === 200 && !(await alice.req('/api/notifications')).data.items.some(n => n.id === post.id));

// watch tracking: the server decides when a video is watched
r = await guest.req('/api/watch');
check('guests have no watch progress', r.status === 401);
r = await alice.req('/api/watch', { method: 'POST', body: { vid: 'nope', dur: 300, segs: [[0, 10]] } });
check('watch: bad video id refused', r.status === 400);
r = await alice.req('/api/watch', { method: 'POST', body: { vid: '7aRjGIhwyQM', dur: 300, segs: [[0, 300]] } });
check('watch: a jump to the end counts for nothing', r.status === 200 && r.data.added === 0 && !r.data.done);
r = await alice.req('/api/watch', { method: 'POST', body: { vid: '7aRjGIhwyQM', dur: 300, segs: [[0, 15]] } });
check('watch: rapid-fire reports add nothing', r.status === 200 && r.data.added === 0);
await new Promise((ok) => setTimeout(ok, 6000));
r = await alice.req('/api/watch', { method: 'POST', body: { vid: '7aRjGIhwyQM', dur: 300, segs: [[0, 15]] } });
check('watch: really played seconds count', r.data.added >= 1 && r.data.pct > 0);
r = await alice.req('/api/watch', { method: 'POST', body: { vid: '7aRjGIhwyQM', dur: 300, segs: [[15, 40], [40, 65], [65, 90], [90, 115], [115, 140]] } });
check('watch: can\'t claim more than the time that passed', r.data.pct < 60 && !r.data.done);
check('watch: progress comes back', (await alice.req('/api/watch')).data.items['7aRjGIhwyQM'].pct > 0);
r = await guest.req('/api/hit', { method: 'POST', body: { path: '/docs/linux/3', ref: 'https://reddit.com/', entry: true } });
check('page views accepted for guests', r.status === 200);
// search engines: /docs pages carry the chapter's own title, description, canonical link and text
{
  const t = await (await fetch(BASE + '/docs/kubernetes/3')).text();
  check('docs page has the chapter title', /<title>Deployments, rollouts &amp; scaling · Kubernetes Docs · Stackwise<\/title>/.test(t));
  // v185: the site is open to everyone (OPEN_TO_ALL in functions/docs), so every chapter is marked as free
  check('docs page has a canonical link and Article markup marked as free', /<link rel="canonical" href="[^"]*\/docs\/kubernetes\/3">/.test(t) && /"isAccessibleForFree":true/.test(t) && !/learn-gated/.test(t));
  check('docs page has the chapter text in the HTML', /class="learn-prerender"><h1>Deployments/.test(t) && /ReplicaSet/.test(t));
  const free = await (await fetch(BASE + '/docs/linux/1')).text();
  check('the free chapter is marked free', /"isAccessibleForFree":true/.test(free) && !/learn-gated/.test(free));
  const sm = await fetch(BASE + '/sitemap.xml'), rb = await fetch(BASE + '/robots.txt');
  const smt = await sm.text(), rbt = await rb.text();
  check('sitemap.xml lists every Docs chapter', sm.status === 200 && /\/docs\/devops\/10<\/loc>/.test(smt) && (smt.match(/<url>/g) || []).length > 70);
  check('robots.txt points to the sitemap and keeps /api out', rb.status === 200 && /Sitemap: .*\/sitemap\.xml/.test(rbt) && /Disallow: \/api\//.test(rbt));
}
r = await fetch(BASE + '/api/hit', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ path: '/docs/linux', entry: true }) });
check('page views without the site Origin are refused', r.status === 403);
await guest.req('/api/hit', { method: 'POST', body: { path: '/wp-admin/hack-me', entry: true } });
await guest.req('/api/hit', { method: 'POST', body: { path: '/docs/notatopic', entry: true } });
{
  const ov = (await carol.req('/api/admin/overview')).data;
  const paths = new Set((ov.traffic || []).map((h) => h.path));
  check('made-up paths are counted as /other, never by name', !paths.has('/wp-admin') && !paths.has('/wp-admin/hack-me') && !paths.has('/docs/notatopic') && paths.has('/other'));
  const al = ov.users.find((u) => u.username === aName);
  check('dashboard shows verified stats (no unwatched videos, streak within account age)', al && al.summary.videosWatched <= ((al.watch && al.watch.done) || 0) && al.summary.streak <= 1);
}
// private notes are never refused, even past the account's size limit
{
  const big = 'n'.repeat(1024 * 1024);
  for (let i = 0; i < 5; i++) await alice.req('/api/progress', { method: 'POST', body: { items: { ['fn-fill-' + i]: { v: 'x'.repeat(290000), t: Date.now() } } } });
  r = await alice.req('/api/progress', { method: 'POST', body: { items: { 'fn-learn-notes-Linux': { v: big, t: Date.now() + 1000 } } } });
  const back = (await alice.req('/api/progress')).data.items['fn-learn-notes-Linux'];
  check('a 1 MB private note is saved', r.status === 200 && back && back.v.length === big.length);
}

// logout + account deletion
r = await carol.req('/auth/logout', { method: 'POST', body: {} });
check('logout clears session', r.status === 200 && !carol.jar().sid && (await carol.req('/api/me')).data.user === null);
r = await bob.req('/api/account', { method: 'DELETE', body: {} });
check('account deletion', r.status === 200 && (await guest.req('/api/users/' + bName)).status === 404);
r = await guest.req('/api/reviews?item=' + encodeURIComponent(udItem));
check("deleted account's reviews are gone", !r.data.reviews.some(x => x.author.username === bName));

console.log(fails.length ? '\nFAILURES: ' + fails.join(', ') : '\nAll checks passed.');
process.exit(fails.length ? 1 : 0);
