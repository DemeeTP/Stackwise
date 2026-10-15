// JSON API for accounts, progress sync, profiles, reviews and friends.
// Every write needs a signed-in user and a same-site request.
import { json, error, now, publicUser, clampText, isAdmin } from "../../lib/util.js";
import { libraryKeys } from "../../lib/items.js";
import { countHit, clientInfo } from "../../lib/meta.js";
import { certsOverview, certStart, certSubmit } from "../../lib/certs.js";

const USERNAME_RE = /^[A-Za-z0-9._-]{2,30}$/;
const BANNERS = ["pipeline", "terminal", "circuit", "constellation", "cloudstack", "gitgraph", "k8swheel", "matrix", "sunset", "aurora", "topo", "blueprint"];
const PROGRESS_KEY_RE = /^fn-[A-Za-z0-9-]{1,60}$/;
const PROGRESS_SKIP = new Set(["fn-page", "fn-edit-mode", "fn-edit-undo-stack", "fn-content-overrides", "fn-sync-meta", "fn-channels-v1", "fn-static-version", "fn-avatar-v1", "fn-profile-v1", "fn-profile-banner"]);
const MAX_VALUE = 300 * 1024;
const MAX_KEYS = 300;
const MAX_TOTAL = 4 * 1024 * 1024;
// Private notes are never refused (owner's rule: notes must never be lost): they skip the account total
// and may be bigger than other values.
const NOTE_KEY_RE = /^fn-(learn-notes|video-notes)/;
const MAX_NOTE_VALUE = 2 * 1024 * 1024;
const SUMMARY_FIELDS = ["xp", "level", "streak", "bestStreak", "docsRead", "videosWatched", "coursesFinished", "testsPassed", "examsTaken", "bestExam", "badges"];
// Server-only row in the progress table (not "fn-", so the page can never write or read it).
const XP_LEDGER_KEY = "srv-xp";
const XP_PER_DAY = 4000;          // more than a very busy honest day; stops "set my XP to a million"
const DAY = 86400000;

export async function onRequest(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const path = url.pathname.replace(/^\/api\/?/, "").replace(/\/+$/, "");
  const seg = path.split("/").map((s) => decodeURIComponent(s));
  const method = request.method;
  const me = context.data.user || null;

  if (path === "me" && method === "GET") {
    return json({
      db: !!env.DB && !context.data.dbError,
      providers: { google: !!(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET), github: !!(env.GITHUB_CLIENT_ID && env.GITHUB_CLIENT_SECRET) },
      user: me ? { ...publicUser(me), email: me.email || "", admin: isAdmin(env, me) } : null,
    });
  }
  if (!env.DB) return error(503, "Accounts are not set up yet");

  // ---------- anonymous page-view counter (guests too) ----------
  if (path === "hit" && method === "POST") {
    // Browsers always send Origin on a POST, so a hit without it didn't come from the site.
    const origin = request.headers.get("Origin");
    if (origin !== url.origin) return error(403, "Cross-site request refused");
    if (me && isAdmin(env, me)) return json({ ok: true });       // the owner's own visits don't count
    let hb = {};
    try { hb = JSON.parse((await request.text()).slice(0, 2000)) || {}; } catch (e) {}
    context.waitUntil(countHit(env, request, hb, !!me));
    return json({ ok: true });
  }

  // ---------- errors real users hit in the page (guests too) ----------
  // Grouped by message + place, so a bug hit 500 times is one row with a count. Bounded so it can't be flooded.
  if (path === "errors" && method === "POST") {
    if (request.headers.get("Origin") !== url.origin) return error(403, "Cross-site request refused");
    let e = {};
    try { e = JSON.parse((await request.text()).slice(0, 8000)) || {}; } catch (x) { return error(400, "Bad JSON"); }
    const message = clampText(e.message, 300);
    if (!message) return error(400, "No message");
    const source = clampText(e.source, 200), stack = clampText(e.stack, 1500), page = clampText(e.page, 200);
    const sig = (message + "|" + source).slice(0, 500);
    const c = clientInfo(request), t = now();
    if (c.bot) return json({ ok: true });
    try {
      const known = await env.DB.prepare("SELECT id FROM client_errors WHERE sig = ?").bind(sig).first();
      if (!known) {
        const n = await env.DB.prepare("SELECT COUNT(*) AS n FROM client_errors").first();
        if (n && n.n >= 500) return json({ ok: true });            // full: new kinds wait until old ones are cleared
      }
      await env.DB.prepare(
        "INSERT INTO client_errors (sig, message, source, stack, page, browser, os, device, signed, count, first_seen, last_seen) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?) " +
        "ON CONFLICT(sig) DO UPDATE SET count = count + 1, last_seen = excluded.last_seen, stack = excluded.stack, page = excluded.page, browser = excluded.browser, os = excluded.os, device = excluded.device, signed = excluded.signed"
      ).bind(sig, message, source, stack, page, c.browser || "", c.os || "", c.device || "", me ? 1 : 0, t, t).run();
    } catch (x) { /* table not created yet */ }
    return json({ ok: true });
  }

  // ---------- support / feedback (works signed in or not) ----------
  if (path === "feedback" && method === "POST") {
    if (!env.DB) return error(503, "Support isn't set up yet");
    const origin = request.headers.get("Origin");
    if (origin && origin !== url.origin) return error(403, "Cross-site request refused");
    if (!(request.headers.get("Content-Type") || "").includes("application/json")) return error(403, "Refused");
    const raw = await request.text();
    if (raw.length > 20000) return error(413, "Too long");
    let fb = {};
    try { fb = JSON.parse(raw) || {}; } catch (e) { return error(400, "Bad JSON"); }
    const email = clampText(fb.email, 120);
    const topic = ["bug", "question", "feedback", "content", "account", "other"].includes(fb.topic) ? fb.topic : "other";
    const message = clampText(fb.message, 3000);
    if (fb.website) return json({ ok: true });                       // honeypot: bots fill every field
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return error(400, "Enter a valid email so we can reply.");
    if (message.length < 5) return error(400, "Write a little more about it.");
    const ip = request.headers.get("CF-Connecting-IP") || "";
    const who = me ? "u" + me.id : "ip" + ip;
    const since = now() - 3600000;
    const recent = await env.DB.prepare("SELECT COUNT(*) AS n FROM feedback WHERE sender = ? AND created_at > ?").bind(who, since).first();
    if (recent && recent.n >= 5) return error(429, "You've sent a few messages already. Please wait a bit.");
    await env.DB.prepare("INSERT INTO feedback (user_id, username, sender, email, topic, message, page, user_agent, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)")
      .bind(me ? me.id : null, me ? me.username : null, who, email, topic, message, clampText(fb.page, 300), clampText(request.headers.get("User-Agent"), 300), now()).run();
    return json({ ok: true });
  }

  let body = {};
  if (method !== "GET") {
    const origin = request.headers.get("Origin");
    if (origin && origin !== url.origin) return error(403, "Cross-site request refused");
    if (!origin && !(request.headers.get("Content-Type") || "").includes("application/json")) return error(403, "Refused");
    if (!me) return error(401, "Sign in first");
    const text = await request.text();
    if (text.length > 1024 * 1024 * 6) return error(413, "Too large");
    if (text) { try { body = JSON.parse(text); } catch (e) { return error(400, "Bad JSON"); } }
    if (!body || typeof body !== "object") body = {};
  }
  const db = env.DB;

  try {
    // ---------- owner dashboard (ADMIN_EMAILS only) ----------
    if (seg[0] === "admin") {
      if (!me) return error(401, "Sign in first");
      if (!isAdmin(env, me)) return error(403, "This is only for site admins.");
      if (seg[1] === "overview" && seg.length === 2 && method === "GET") {
        const t = now(), day = 86400000;
        const [counts, users, joins, provs, fb, revs, revStats] = await db.batch([
          db.prepare("SELECT (SELECT COUNT(*) FROM users) AS users, (SELECT COUNT(*) FROM sessions WHERE expires_at > ?) AS sessions, " +
            "(SELECT COUNT(*) FROM feedback WHERE handled = 0) AS openFeedback, (SELECT COUNT(*) FROM feedback) AS feedback, " +
            "(SELECT COUNT(*) FROM review_replies) AS replies, (SELECT COUNT(*) FROM friendships WHERE status = 'accepted') AS friendships").bind(t),
          db.prepare("SELECT u.id, u.username, u.name, u.email, u.avatar, u.is_public, u.summary, u.created_at, u.last_active, " +
            "(SELECT GROUP_CONCAT(i.provider) FROM identities i WHERE i.user_id = u.id) AS providers, " +
            "(SELECT COUNT(*) FROM reviews r WHERE r.user_id = u.id) AS reviews " +
            "FROM users u ORDER BY u.created_at DESC LIMIT 1000"),
          db.prepare("SELECT created_at FROM users WHERE created_at > ? ORDER BY created_at LIMIT 20000").bind(t - 366 * day),
          db.prepare("SELECT provider, COUNT(DISTINCT user_id) AS n FROM identities GROUP BY provider"),
          db.prepare("SELECT id, user_id, username, email, topic, message, page, user_agent, created_at, handled FROM feedback ORDER BY created_at DESC LIMIT 300"),
          db.prepare("SELECT r.id, r.item, r.stars, r.body, r.created_at, r.updated_at, u.username, u.name, u.avatar, " +
            "(SELECT COUNT(*) FROM review_votes v WHERE v.review_id = r.id AND v.value = 1) AS up, " +
            "(SELECT COUNT(*) FROM review_replies rp WHERE rp.review_id = r.id) AS replies " +
            "FROM reviews r JOIN users u ON u.id = r.user_id ORDER BY r.updated_at DESC LIMIT 150"),
          db.prepare("SELECT COUNT(*) AS n, AVG(stars) AS avg, SUM(CASE WHEN TRIM(body) <> '' THEN 1 ELSE 0 END) AS written FROM reviews"),
        ]);
        const c = counts.results[0] || {}, rs = revStats.results[0] || {};
        // Optional tables (created by the v144 SQL): user origin/devices, page views, watch time.
        let meta = {}, traffic = [], watch = {};
        try {
          const m = await db.prepare("SELECT * FROM user_meta").all();
          for (const r of m.results) meta[r.user_id] = r;
        } catch (e) { meta = null; }
        try {
          const h = await db.prepare("SELECT day, path, country, ref, device, signed, n FROM page_hits WHERE day >= ? ORDER BY day").bind(new Date(t - 90 * day).toISOString().slice(0, 10)).all();
          traffic = h.results;
        } catch (e) { traffic = null; }
        let errors = null;
        try {
          const er = await db.prepare("SELECT id, message, source, stack, page, browser, os, device, signed, count, first_seen, last_seen FROM client_errors ORDER BY last_seen DESC LIMIT 200").all();
          errors = er.results;
        } catch (e) { errors = null; }
        try {
          const w = await db.prepare("SELECT user_id, COUNT(*) AS started, SUM(CASE WHEN completed_at IS NOT NULL THEN 1 ELSE 0 END) AS done, SUM(watched_secs) AS secs FROM watch_progress GROUP BY user_id").all();
          for (const r of w.results) watch[r.user_id] = { started: r.started, done: r.done || 0, secs: r.secs || 0 };
        } catch (e) { watch = null; }
        const ledgers = {};
        try {
          const l = await db.prepare("SELECT user_id, value FROM progress WHERE key = ?").bind(XP_LEDGER_KEY).all();
          for (const r of l.results) ledgers[r.user_id] = safeJson(r.value).xp;
        } catch (e) {}
        let udemy = 0;
        try { for (const k of await libraryKeys(context)) if (k.startsWith("udemy:")) udemy++; } catch (e) {}
        return json({
          at: t,
          counts: { ...c, reviews: rs.n || 0, writtenReviews: rs.written || 0, avgStars: rs.avg ? Math.round(rs.avg * 10) / 10 : 0 },
          users: users.results.map((u) => ({
            id: u.id, username: u.username, name: u.name || "", email: u.email || "", avatar: u.avatar || "", isPublic: !!u.is_public,
            summary: verifiedSummary(safeJson(u.summary), u.created_at, watch ? (watch[u.id] ? watch[u.id].done : 0) : null, ledgers[u.id], udemy),
            created: u.created_at, lastActive: u.last_active,
            providers: String(u.providers || "").split(",").filter(Boolean), reviews: u.reviews || 0,
            meta: meta && meta[u.id] ? (({ user_id, ...rest }) => rest)(meta[u.id]) : null,
            watch: watch && watch[u.id] ? watch[u.id] : null,
          })),
          tracking: { meta: meta !== null, traffic: traffic !== null, watch: watch !== null, errors: errors !== null },
          errors: errors || [],
          traffic: traffic || [],
          joins: joins.results.map((r) => r.created_at),
          providers: Object.fromEntries(provs.results.map((r) => [r.provider, r.n])),
          feedback: fb.results.map((f) => ({
            id: f.id, username: f.username || "", email: f.email, topic: f.topic, message: f.message, page: f.page,
            userAgent: f.user_agent, created: f.created_at, handled: !!f.handled,
          })),
          reviews: revs.results.map((r) => ({
            id: r.id, item: r.item, stars: r.stars, body: r.body, created: r.created_at, updated: r.updated_at,
            author: { username: r.username, name: r.name || r.username, avatar: r.avatar || "" }, up: r.up || 0, replies: r.replies || 0,
          })),
        });
      }
      // ---------- news: what shows in everyone's bell ----------
      if (seg[1] === "news" && seg.length === 2 && method === "GET") {
        try {
          const rows = await db.prepare("SELECT n.id, n.title, n.body, n.link, n.created_at, (SELECT COUNT(*) FROM news_reads r WHERE r.news_id = n.id) AS reads FROM news n ORDER BY n.created_at DESC LIMIT 100").all();
          return json({ ready: true, items: rows.results.map((r) => ({ id: r.id, title: r.title, body: r.body, link: r.link || "", created: r.created_at, reads: r.reads || 0 })) });
        } catch (e) { return json({ ready: false, items: [] }); }
      }
      if (seg[1] === "news" && seg.length === 2 && method === "POST") {
        const title = clampText(body.title, 120), text = clampText(body.body, 1000);
        let link = clampText(body.link, 300);
        if (title.length < 3) return error(400, "Give it a title.");
        if (link && !/^\/[^\/\\]/.test(link) && !/^https:\/\/[^\s]+$/.test(link)) return error(400, "Links must start with / (a page on the site) or https://");
        try {
          await db.prepare("INSERT INTO news (title, body, link, created_at, author_id) VALUES (?, ?, ?, ?, ?)").bind(title, text, link, now(), me.id).run();
        } catch (e) { return error(503, "Run the news SQL in the D1 console first (see SETUP-ACCOUNTS.md)."); }
        return json({ ok: true });
      }
      const nid = parseInt(seg[2], 10);
      if (seg[1] === "news" && seg.length === 3 && nid > 0 && method === "DELETE") {
        try {
          await db.batch([db.prepare("DELETE FROM news_reads WHERE news_id = ?").bind(nid), db.prepare("DELETE FROM news WHERE id = ?").bind(nid)]);
        } catch (e) {}
        return json({ ok: true });
      }
      // clear one error group (it's fixed) or all of them
      if (seg[1] === "errors" && method === "DELETE") {
        const eid = parseInt(seg[2], 10);
        try {
          if (seg.length === 3 && eid > 0) await db.prepare("DELETE FROM client_errors WHERE id = ?").bind(eid).run();
          else if (seg.length === 2) await db.prepare("DELETE FROM client_errors").run();
        } catch (e) {}
        return json({ ok: true });
      }
      const fid = parseInt(seg[2], 10);
      if (seg[1] === "feedback" && seg.length === 3 && fid > 0) {
        if (method === "POST") {
          await db.prepare("UPDATE feedback SET handled = ? WHERE id = ?").bind(body.handled ? 1 : 0, fid).run();
          return json({ ok: true });
        }
        if (method === "DELETE") {
          await db.prepare("DELETE FROM feedback WHERE id = ?").bind(fid).run();
          return json({ ok: true });
        }
      }
      return error(404, "Not found");
    }

    // ---------- progress sync ----------
    if (path === "progress") {
      if (!me) return error(401, "Sign in first");
      if (method === "GET") {
        const rows = await db.prepare("SELECT key, value, updated_at FROM progress WHERE user_id = ? AND key LIKE 'fn-%'").bind(me.id).all();
        const items = {};
        for (const r of rows.results) items[r.key] = { v: r.value, t: r.updated_at };
        return json({ items, user: me.username });
      }
      if (method === "POST") {
        const incoming = body.items && typeof body.items === "object" ? body.items : {};
        const existing = await db.prepare("SELECT key, updated_at, LENGTH(value) AS size FROM progress WHERE user_id = ? AND key LIKE 'fn-%'").bind(me.id).all();
        const have = new Map(existing.results.map((r) => [r.key, r.updated_at]));
        const sizes = new Map(existing.results.map((r) => [r.key, r.size || 0]));
        let total = existing.results.reduce((a, r) => a + (r.size || 0), 0);
        const stmts = [];
        let count = have.size;
        for (const [key, item] of Object.entries(incoming)) {
          if (!PROGRESS_KEY_RE.test(key) || PROGRESS_SKIP.has(key)) continue;
          const isNote = NOTE_KEY_RE.test(key);
          if (!item || typeof item.v !== "string" || item.v.length > (isNote ? MAX_NOTE_VALUE : MAX_VALUE)) continue;
          const t = Math.min(Number(item.t) || now(), now() + 60000);
          if (have.has(key) && have.get(key) >= t) continue;
          // One account can't fill the database: all of its saved progress together stays under MAX_TOTAL.
          const grow = item.v.length - (sizes.get(key) || 0);
          if (grow > 0 && !isNote && total + grow > MAX_TOTAL) continue;
          if (!have.has(key)) { if (count >= MAX_KEYS) continue; count++; }
          total += grow; sizes.set(key, item.v.length);
          stmts.push(db.prepare("INSERT INTO progress (user_id, key, value, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(user_id, key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at")
            .bind(me.id, key, item.v, t));
        }
        let ledgerStmt = null;
        if (body.summary && typeof body.summary === "object") {
          const s = {};
          for (const f of SUMMARY_FIELDS) { const n = Math.floor(Number(body.summary[f])); if (Number.isFinite(n)) s[f] = Math.max(0, Math.min(n, 10000000)); }
          const checked = await checkSummary(context, db, me, s);
          stmts.push(db.prepare("UPDATE users SET summary = ? WHERE id = ?").bind(JSON.stringify(checked.summary), me.id));
          ledgerStmt = db.prepare("INSERT INTO progress (user_id, key, value, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(user_id, key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at")
            .bind(me.id, XP_LEDGER_KEY, JSON.stringify(checked.ledger), now());
        }
        const saved = stmts.length;
        if (ledgerStmt) stmts.push(ledgerStmt);
        if (stmts.length) await db.batch(stmts);
        return json({ ok: true, saved });
      }
    }

    // ---------- own profile ----------
    if (path === "profile" && method === "PUT") {
      const upd = {};
      if (body.username !== undefined) {
        const u = String(body.username).trim();
        if (!USERNAME_RE.test(u)) return error(400, "Usernames are 2-30 letters, numbers, dots, dashes or underscores.");
        const taken = await db.prepare("SELECT id FROM users WHERE username = ? AND id != ?").bind(u, me.id).first();
        if (taken) return error(409, "That username is taken.");
        upd.username = u;
      }
      if (body.name !== undefined) upd.name = clampText(body.name, 60);
      if (body.bio !== undefined) upd.bio = clampText(body.bio, 160);
      if (body.location !== undefined) upd.location = clampText(body.location, 60);
      if (body.website !== undefined) {
        const w = clampText(body.website, 200);
        if (w && !/^https?:\/\/[^\s"<>]+$/i.test(w)) return error(400, "The website must start with https://");
        upd.website = w;
      }
      for (const f of ["github", "linkedin"]) if (body[f] !== undefined) {
        const h = clampText(body[f], 60);
        if (h && !/^[A-Za-z0-9._-]+$/.test(h)) return error(400, "Only the username goes in the " + f + " field.");
        upd[f] = h;
      }
      if (body.avatar !== undefined) {
        const a = String(body.avatar || "");
        const ok = a === "" || /^preset:[a-z]{2,20}$/.test(a) || (/^https:\/\/[^\s"<>]+$/.test(a) && a.length <= 500) || (/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(a) && a.length <= 160000);
        if (!ok) return error(400, "That picture can't be used.");
        upd.avatar = a;
      }
      if (body.banner !== undefined) {
        if (!BANNERS.includes(body.banner)) return error(400, "Unknown banner");
        upd.banner = body.banner;
      }
      if (body.isPublic !== undefined) upd.is_public = body.isPublic ? 1 : 0;
      const cols = Object.keys(upd);
      if (cols.length) {
        await db.prepare("UPDATE users SET " + cols.map((c) => c + " = ?").join(", ") + " WHERE id = ?").bind(...cols.map((c) => upd[c]), me.id).run();
      }
      const fresh = await db.prepare("SELECT * FROM users WHERE id = ?").bind(me.id).first();
      return json({ user: publicUser(fresh) });
    }

    if (path === "account" && method === "DELETE") {
      const id = me.id;
      await db.batch([
        db.prepare("DELETE FROM review_votes WHERE user_id = ? OR review_id IN (SELECT id FROM reviews WHERE user_id = ?)").bind(id, id),
        db.prepare("DELETE FROM review_replies WHERE user_id = ? OR review_id IN (SELECT id FROM reviews WHERE user_id = ?)").bind(id, id),
        db.prepare("DELETE FROM reviews WHERE user_id = ?").bind(id),
        db.prepare("DELETE FROM friendships WHERE user_low = ? OR user_high = ?").bind(id, id),
        db.prepare("DELETE FROM progress WHERE user_id = ?").bind(id),
        db.prepare("DELETE FROM identities WHERE user_id = ?").bind(id),
        db.prepare("DELETE FROM sessions WHERE user_id = ?").bind(id),
        db.prepare("DELETE FROM users WHERE id = ?").bind(id),
      ]);
      try { await db.prepare("DELETE FROM notifications WHERE user_id = ? OR actor_id = ?").bind(id, id).run(); } catch (e) {}
      try { await db.prepare("DELETE FROM news_reads WHERE user_id = ?").bind(id).run(); } catch (e) {}
      try { await db.prepare("DELETE FROM user_meta WHERE user_id = ?").bind(id).run(); } catch (e) {}
      try { await db.prepare("DELETE FROM watch_progress WHERE user_id = ?").bind(id).run(); } catch (e) {}
      try { await db.prepare("DELETE FROM certificates WHERE user_id = ?").bind(id).run(); } catch (e) {}
      try { await db.prepare("DELETE FROM cert_attempts WHERE user_id = ?").bind(id).run(); } catch (e) {}
      return json({ ok: true }, 200, { "Set-Cookie": "sid=; Path=/; Secure; SameSite=Lax; HttpOnly; Max-Age=0" });
    }

    // ---------- certificate tests (v183): questions and grading stay on the server, see lib/certs.js ----------
    if (seg[0] === "certs") {
      if (!me) return error(401, "Sign in first");
      if (seg.length === 1 && method === "GET") return certsOverview(db, me);
      if (seg[1] === "start" && method === "POST") return certStart(db, me, body);
      if (seg[1] === "submit" && method === "POST") return certSubmit(db, me, body);
      return error(404, "Not found");
    }

    // ---------- watch tracking: the server decides when a video counts as watched ----------
    // The page reports what it actually played (segments in seconds, at 1x) every ~15 seconds.
    // Coverage is kept in 10-second buckets; a report can't cover more than the real time that
    // passed since the last one (at up to 2x speed), so skipping or faking doesn't count.
    if (path === "watch") {
      if (!me) return error(401, "Sign in first");
      const B = 10;
      if (method === "GET") {
        try {
          const rows = await db.prepare("SELECT video_id, duration, buckets, watched_secs, completed_at FROM watch_progress WHERE user_id = ?").bind(me.id).all();
          const items = {};
          for (const r of rows.results) {
            const n = r.buckets.length || 1, got = (r.buckets.match(/1/g) || []).length;
            items[r.video_id] = { pct: Math.min(100, Math.round(got / n * 100)), done: !!r.completed_at, secs: r.watched_secs };
          }
          return json({ ready: true, items });
        } catch (e) { return json({ ready: false, items: {} }); }
      }
      if (method === "POST") {
        const vid = String(body.vid || "");
        if (!/^[\w-]{11}$/.test(vid)) return error(400, "Which video?");
        const keys = await libraryKeys(context);
        if (!keys.has("yt:" + vid)) return error(400, "Not a library video.");
        let dur = Math.round(Number(body.dur) || 0);
        if (!(dur >= 20 && dur <= 36000)) return error(400, "Bad duration.");
        const segs = Array.isArray(body.segs) ? body.segs.slice(0, 40) : [];
        const t = now();
        let row;
        try { row = await db.prepare("SELECT * FROM watch_progress WHERE user_id = ? AND video_id = ?").bind(me.id, vid).first(); }
        catch (e) { return json({ ready: false }); }
        if (row && Math.abs(row.duration - dur) / row.duration < 0.05) dur = row.duration;
        const n = Math.ceil(dur / B);
        let bits = (row ? row.buckets : "").padEnd(n, "0").slice(0, n).split("");
        const elapsed = row ? Math.max(0, t - row.updated_at) : 30000;
        // Buckets this report may add: only as much as real time allows at up to 2x speed. Rapid-fire
        // requests get nothing (and don't move the clock), so a script can't finish a video in seconds.
        let budget = Math.floor(Math.min(elapsed, 120000) / 1000 * 2.1 / B + 0.5);
        if (row && budget < 1) return json({ ok: true, pct: Math.min(100, Math.round((row.buckets.match(/1/g) || []).length / Math.max(1, row.buckets.length) * 100)), done: !!row.completed_at, added: 0 });
        let added = 0, lastPos = row ? row.last_pos : 0;
        for (const sg of segs) {
          const a = Math.max(0, Math.floor(Number(sg && sg[0]))), z = Math.min(dur, Math.ceil(Number(sg && sg[1])));
          if (!(z > a) || z - a > 130) continue;
          for (let k = Math.floor(a / B); k <= Math.min(n - 1, Math.floor((z - 1) / B)) && budget > 0; k++) {
            // a bucket counts once at least half of it was played
            const lo = k * B, hi = Math.min(dur, lo + B), overlap = Math.min(z, hi) - Math.max(a, lo);
            if (overlap < Math.min(5, (hi - lo) / 2) || bits[k] === "1") continue;
            bits[k] = "1"; added++; budget--;
          }
          lastPos = z;
        }
        const str = bits.join(""), got = (str.match(/1/g) || []).length, pct = got / n;
        const watched = Math.min(dur, got * B), done = (row && row.completed_at) || (pct >= 0.9 ? t : null);
        await db.prepare("INSERT INTO watch_progress (user_id, video_id, duration, buckets, watched_secs, last_pos, started_at, updated_at, completed_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) " +
          "ON CONFLICT(user_id, video_id) DO UPDATE SET duration = excluded.duration, buckets = excluded.buckets, watched_secs = excluded.watched_secs, last_pos = excluded.last_pos, updated_at = excluded.updated_at, completed_at = COALESCE(watch_progress.completed_at, excluded.completed_at)")
          .bind(me.id, vid, dur, str, watched, lastPos, row ? row.started_at : t, t, done).run();
        return json({ ok: true, pct: Math.min(100, Math.round(pct * 100)), done: !!done, added });
      }
    }

    // ---------- notifications ----------
    if (path === "notifications") {
      if (!me) return error(401, "Sign in first");
      if (method === "GET") {
        // The bell is for news from the site team. Social events (likes, replies, friends) come back
        // separately so the page can show them once as a pop-up and mark them read.
        let news = [], social = [];
        try {
          const rows = await db.prepare(
            "SELECT n.id, n.title, n.body, n.link, n.created_at, (SELECT 1 FROM news_reads r WHERE r.news_id = n.id AND r.user_id = ?) AS seen " +
            "FROM news n WHERE n.created_at > ? ORDER BY n.created_at DESC LIMIT 30").bind(me.id, Math.min(me.created_at || now(), now()) - 30 * 86400000).all();
          news = rows.results.map((r) => ({ id: "n" + r.id, title: r.title, body: r.body, link: r.link || "", created: r.created_at, read: !!r.seen }));
        } catch (e) { news = []; }
        try {
          const rows = await db.prepare(
            "SELECT n.id, n.kind, n.item, n.review_id, n.body, n.created_at, n.read, u.username, u.name, u.avatar FROM notifications n " +
            "LEFT JOIN users u ON u.id = n.actor_id WHERE n.user_id = ? AND n.read = 0 ORDER BY n.created_at DESC LIMIT 30").bind(me.id).all();
          social = rows.results.map((r) => ({
            id: r.id, kind: r.kind, item: r.item, reviewId: r.review_id, body: r.body, created: r.created_at,
            actor: r.username ? { username: r.username, name: r.name || r.username, avatar: r.avatar } : null,
          }));
        } catch (e) { social = []; }
        return json({ unread: news.filter((n) => !n.read).length, items: news, social });
      }
      if (method === "POST") {
        const raw = Array.isArray(body.ids) ? body.ids.slice(0, 100).map(String) : null;
        try {
          // news ids look like "n12"
          const newsIds = raw ? raw.filter((x) => /^n\d+$/.test(x)).map((x) => parseInt(x.slice(1), 10)) : null;
          if (newsIds === null) {
            await db.prepare("INSERT OR IGNORE INTO news_reads (user_id, news_id) SELECT ?, id FROM news WHERE created_at > ?").bind(me.id, now() - 400 * 86400000).run();
          } else if (newsIds.length) {
            await db.batch(newsIds.map((id) => db.prepare("INSERT OR IGNORE INTO news_reads (user_id, news_id) VALUES (?, ?)").bind(me.id, id)));
          }
        } catch (e) {}
        try {
          const ids = raw ? raw.filter((x) => /^\d+$/.test(x)).map(Number) : null;
          if (ids && ids.length) await db.prepare("UPDATE notifications SET read = 1 WHERE user_id = ? AND id IN (" + ids.map(() => "?").join(",") + ")").bind(me.id, ...ids).run();
          else if (body.social === "all") await db.prepare("UPDATE notifications SET read = 1 WHERE user_id = ?").bind(me.id).run();
          // keep the table small: anything older than 90 days goes
          await db.prepare("DELETE FROM notifications WHERE user_id = ? AND created_at < ?").bind(me.id, now() - 90 * 86400000).run();
        } catch (e) {}
        return json({ ok: true });
      }
    }

    // ---------- people ----------
    if (seg[0] === "users") {
      if (seg.length === 1 && method === "GET") {
        const q = clampText(url.searchParams.get("q"), 40).replace(/[%_]/g, "");
        if (q.length < 1) return json({ users: [] });
        const rows = await db.prepare("SELECT * FROM users WHERE is_public = 1 AND (username LIKE ? OR name LIKE ?) ORDER BY last_active DESC LIMIT 20")
          .bind(q + "%", "%" + q + "%").all();
        return json({ users: rows.results.map(brief) });
      }
      if (seg.length === 2 && method === "GET") {
        const target = await db.prepare("SELECT * FROM users WHERE username = ?").bind(seg[1]).first();
        if (!target) return error(404, "No one here by that name.");
        const relation = await relationTo(db, me, target);
        const canSee = relation === "self" || relation === "friends" || !!target.is_public;
        const out = { relation, canSee };
        if (!canSee) {
          out.user = { username: target.username, name: target.name || target.username, avatar: target.avatar, banner: target.banner, isPublic: false };
          return json(out);
        }
        out.user = publicUser(target);
        const reviews = await db.prepare(
          "SELECT r.id, r.item, r.stars, r.body, r.created_at, r.updated_at, " +
          "(SELECT COUNT(*) FROM review_votes v WHERE v.review_id = r.id AND v.value = 1) AS up, " +
          "(SELECT COUNT(*) FROM review_votes v WHERE v.review_id = r.id AND v.value = -1) AS down, " +
          "(SELECT COUNT(*) FROM review_replies rp WHERE rp.review_id = r.id) AS replies " +
          "FROM reviews r WHERE r.user_id = ? ORDER BY r.updated_at DESC LIMIT 200").bind(target.id).all();
        out.reviews = reviews.results;
        const friends = await db.prepare(
          "SELECT u.* FROM friendships f JOIN users u ON u.id = CASE WHEN f.user_low = ? THEN f.user_high ELSE f.user_low END " +
          "WHERE (f.user_low = ? OR f.user_high = ?) AND f.status = 'accepted' ORDER BY u.last_active DESC LIMIT 100").bind(target.id, target.id, target.id).all();
        out.friends = friends.results.map(brief);
        return json(out);
      }
    }

    // ---------- friends ----------
    if (seg[0] === "friends") {
      if (!me) return error(401, "Sign in first");
      if (seg.length === 1 && method === "GET") {
        const rows = await db.prepare(
          "SELECT f.status, f.requested_by, u.* FROM friendships f JOIN users u ON u.id = CASE WHEN f.user_low = ? THEN f.user_high ELSE f.user_low END " +
          "WHERE f.user_low = ? OR f.user_high = ? ORDER BY f.created_at DESC").bind(me.id, me.id, me.id).all();
        const out = { friends: [], incoming: [], outgoing: [] };
        for (const r of rows.results) {
          const b = brief(r);
          if (r.status === "accepted") out.friends.push(b);
          else if (r.requested_by === me.id) out.outgoing.push(b);
          else out.incoming.push(b);
        }
        return json(out);
      }
      if (seg.length === 2) {
        const target = await db.prepare("SELECT * FROM users WHERE username = ?").bind(seg[1]).first();
        if (!target) return error(404, "No one here by that name.");
        if (target.id === me.id) return error(400, "That's you.");
        const lo = Math.min(me.id, target.id), hi = Math.max(me.id, target.id);
        const row = await db.prepare("SELECT * FROM friendships WHERE user_low = ? AND user_high = ?").bind(lo, hi).first();
        if (method === "POST") {
          if (!row) {
            const recent = await db.prepare("SELECT COUNT(*) AS n FROM friendships WHERE requested_by = ? AND created_at > ?").bind(me.id, now() - 86400000).first();
            if (recent.n >= 50) return error(429, "That's a lot of friend requests for one day. Try again tomorrow.");
            await db.prepare("INSERT INTO friendships (user_low, user_high, requested_by, status, created_at) VALUES (?, ?, ?, 'pending', ?)").bind(lo, hi, me.id, now()).run();
            await notify(db, target.id, "friend_request", me.id);
          } else if (row.status === "pending" && row.requested_by === target.id) {
            await db.prepare("UPDATE friendships SET status = 'accepted' WHERE user_low = ? AND user_high = ?").bind(lo, hi).run();
            await unnotify(db, me.id, "friend_request", target.id);
            await notify(db, target.id, "friend_accept", me.id);
          }
          return json({ relation: await relationTo(db, me, target) });
        }
        if (method === "DELETE") {
          await db.prepare("DELETE FROM friendships WHERE user_low = ? AND user_high = ?").bind(lo, hi).run();
          await unnotify(db, target.id, "friend_request", me.id);
          await unnotify(db, me.id, "friend_request", target.id);
          return json({ relation: "none" });
        }
      }
    }

    // ---------- reviews ----------
    if (seg[0] === "reviews") {
      if (seg.length === 2 && seg[1] === "summary" && method === "GET") {
        const rows = await db.prepare("SELECT item, COUNT(*) AS n, AVG(stars) AS avg FROM reviews GROUP BY item").all();
        const items = {};
        for (const r of rows.results) items[r.item] = { n: r.n, avg: Math.round(r.avg * 10) / 10 };
        return json({ items });
      }
      if (seg.length === 1 && method === "GET") {
        const item = String(url.searchParams.get("item") || "");
        if (!item || item.length > 200) return error(400, "Which item?");
        const uid = me ? me.id : -1;
        const rows = await db.prepare(
          "SELECT r.id, r.stars, r.body, r.created_at, r.updated_at, r.user_id, u.username, u.name, u.avatar, u.is_public, " +
          "(SELECT COUNT(*) FROM review_votes v WHERE v.review_id = r.id AND v.value = 1) AS up, " +
          "(SELECT COUNT(*) FROM review_votes v WHERE v.review_id = r.id AND v.value = -1) AS down, " +
          "(SELECT value FROM review_votes v WHERE v.review_id = r.id AND v.user_id = ?) AS my " +
          "FROM reviews r JOIN users u ON u.id = r.user_id WHERE r.item = ? ORDER BY (up - down) DESC, r.updated_at DESC LIMIT 200").bind(uid, item).all();
        const replies = await db.prepare(
          "SELECT rp.id, rp.review_id, rp.body, rp.created_at, rp.user_id, u.username, u.name, u.avatar FROM review_replies rp JOIN users u ON u.id = rp.user_id " +
          "WHERE rp.review_id IN (SELECT id FROM reviews WHERE item = ?) ORDER BY rp.created_at ASC LIMIT 1000").bind(item).all();
        const byReview = {};
        for (const rp of replies.results) (byReview[rp.review_id] = byReview[rp.review_id] || []).push({
          id: rp.id, body: rp.body, created: rp.created_at, author: { username: rp.username, name: rp.name || rp.username, avatar: rp.avatar },
          mine: rp.user_id === uid,
        });
        const admin = isAdmin(env, me);
        return json({
          admin,
          reviews: rows.results.map((r) => ({
            id: r.id, stars: r.stars, body: r.body, created: r.created_at, updated: r.updated_at,
            author: { username: r.username, name: r.name || r.username, avatar: r.avatar, isPublic: !!r.is_public },
            up: r.up, down: r.down, myVote: r.my || 0, mine: r.user_id === uid, replies: byReview[r.id] || [],
          })),
        });
      }
      if (seg.length === 1 && method === "POST") {
        const item = String(body.item || "");
        const keys = await libraryKeys(context);
        if (!keys.has(item)) return error(400, "Reviews are for videos and courses in the library.");
        const stars = Math.floor(Number(body.stars));
        if (!(stars >= 1 && stars <= 5)) return error(400, "Pick 1 to 5 stars.");
        const text = clampText(body.body, 1000);
        if (await tooMany(db, me.id)) return error(429, "Slow down a little: too many posts in the last hour.");
        const t = now();
        await db.prepare("INSERT INTO reviews (item, user_id, stars, body, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?) " +
          "ON CONFLICT(item, user_id) DO UPDATE SET stars = excluded.stars, body = excluded.body, updated_at = excluded.updated_at").bind(item, me.id, stars, text, t, t).run();
        return json({ ok: true });
      }
      const id = parseInt(seg[1], 10);
      if (seg.length >= 2 && id > 0) {
        const review = await db.prepare("SELECT * FROM reviews WHERE id = ?").bind(id).first();
        if (!review) return error(404, "That review is gone.");
        if (seg.length === 2 && method === "DELETE") {
          if (review.user_id !== me.id && !isAdmin(env, me)) return error(403, "Not yours.");
          await db.batch([
            db.prepare("DELETE FROM review_votes WHERE review_id = ?").bind(id),
            db.prepare("DELETE FROM review_replies WHERE review_id = ?").bind(id),
            db.prepare("DELETE FROM reviews WHERE id = ?").bind(id),
          ]);
          try { await db.prepare("DELETE FROM notifications WHERE review_id = ?").bind(id).run(); } catch (e) {}
          return json({ ok: true });
        }
        if ((seg[2] === "vote" || seg[2] === "replies") && method === "POST" && !String(review.body || "").trim())
          return error(400, "Only written reviews can be liked or replied to.");
        if (seg[2] === "vote" && method === "POST") {
          const v = Number(body.value);
          if (review.user_id === me.id) return error(400, "You can't vote on your own review.");
          if (v === 0) await db.prepare("DELETE FROM review_votes WHERE review_id = ? AND user_id = ?").bind(id, me.id).run();
          else if (v === 1 || v === -1) await db.prepare("INSERT INTO review_votes (review_id, user_id, value) VALUES (?, ?, ?) ON CONFLICT(review_id, user_id) DO UPDATE SET value = excluded.value").bind(id, me.id, v).run();
          else return error(400, "Vote 1, -1 or 0.");
          await unnotify(db, review.user_id, "review_like", me.id, id);
          if (v === 1) await notify(db, review.user_id, "review_like", me.id, { item: review.item, review_id: id });
          const c = await db.prepare("SELECT SUM(value = 1) AS up, SUM(value = -1) AS down FROM review_votes WHERE review_id = ?").bind(id).first();
          return json({ up: c.up || 0, down: c.down || 0, myVote: v });
        }
        if (seg[2] === "replies" && method === "POST") {
          const text = clampText(body.body, 600);
          if (!text) return error(400, "Write something first.");
          if (await tooMany(db, me.id)) return error(429, "Slow down a little: too many posts in the last hour.");
          await db.prepare("INSERT INTO review_replies (review_id, user_id, body, created_at) VALUES (?, ?, ?, ?)").bind(id, me.id, text, now()).run();
          const snippet = text.slice(0, 140);
          await notify(db, review.user_id, "review_reply", me.id, { item: review.item, review_id: id, body: snippet });
          const others = await db.prepare("SELECT DISTINCT user_id FROM review_replies WHERE review_id = ? AND user_id != ? AND user_id != ?").bind(id, me.id, review.user_id).all();
          for (const o of others.results.slice(0, 20)) await notify(db, o.user_id, "thread_reply", me.id, { item: review.item, review_id: id, body: snippet });
          return json({ ok: true });
        }
      }
    }

    if (seg[0] === "replies" && seg.length === 2 && method === "DELETE") {
      const id = parseInt(seg[1], 10);
      const reply = await db.prepare("SELECT * FROM review_replies WHERE id = ?").bind(id).first();
      if (!reply) return error(404, "That reply is gone.");
      if (reply.user_id !== me.id && !isAdmin(env, me)) return error(403, "Not yours.");
      await db.prepare("DELETE FROM review_replies WHERE id = ?").bind(id).run();
      return json({ ok: true });
    }

    return error(404, "Not found");
  } catch (e) {
    return error(500, "Something went wrong on the server.");
  }
}

// The page reports its own stats, so everything public (profile, friends, admin) is checked here first:
// - XP can only grow XP_PER_DAY per UTC day, and level always comes from that XP;
// - videos count only when the server's watch tracking says they were watched;
// - streaks can't be longer than the account is old; counts can't pass what the site has.
async function checkSummary(context, db, me, s) {
  const t = now(), today = new Date(t).toISOString().slice(0, 10);
  let ledger = null;
  try {
    const row = await db.prepare("SELECT value FROM progress WHERE user_id = ? AND key = ?").bind(me.id, XP_LEDGER_KEY).first();
    if (row) ledger = JSON.parse(row.value);
  } catch (e) {}
  if (!ledger || typeof ledger.xp !== "number") {
    // First check for this account: what it already had is the starting point.
    const old = safeJson(me.summary);
    ledger = { xp: Math.max(0, Math.min(Number(old.xp) || 0, 10000000)), day: today, gain: 0 };
  }
  if (ledger.day !== today) { ledger.day = today; ledger.gain = 0; }
  const claimed = s.xp || 0;
  let xp = ledger.xp;
  if (claimed < xp) xp = claimed;                                      // going down (reset) is always fine
  else {
    const add = Math.min(claimed - xp, Math.max(0, XP_PER_DAY - ledger.gain));
    xp += add; ledger.gain += add;
  }
  ledger.xp = xp;
  const out = { ...s, xp };
  let level = 1;
  while (50 * (level + 1) * level <= xp) level++;
  out.level = level;

  let verified = null;
  try {
    const w = await db.prepare("SELECT COUNT(*) AS n FROM watch_progress WHERE user_id = ? AND completed_at IS NOT NULL").bind(me.id).first();
    verified = w ? w.n || 0 : 0;
  } catch (e) {}
  let udemy = 0;
  try { const keys = await libraryKeys(context); for (const k of keys) if (k.startsWith("udemy:")) udemy++; } catch (e) {}
  const cap = (f, n) => { if (out[f] !== undefined) out[f] = Math.max(0, Math.min(out[f], n)); };
  if (verified !== null) cap("videosWatched", verified);
  cap("coursesFinished", (out.videosWatched || 0) + udemy);
  const ageDays = Math.floor((t - (me.created_at || t)) / DAY) + 1;
  cap("streak", ageDays);
  cap("bestStreak", ageDays);
  if ((out.streak || 0) > (out.bestStreak || 0)) out.bestStreak = out.streak;
  cap("docsRead", 80);
  cap("testsPassed", 80);
  cap("examsTaken", ageDays * 60);
  cap("bestExam", 100);
  cap("badges", 60);
  return { summary: out, ledger };
}

// What the dashboard shows for a user: their stats, limited to what the server can stand behind. Accounts
// that haven't synced since v154 may still carry numbers their browser made up; this keeps those out.
function verifiedSummary(s, createdAt, watchedDone, ledgerXp, udemy) {
  const out = { ...s };
  const num = (v) => Math.max(0, Math.floor(Number(v) || 0));
  if (typeof ledgerXp === "number") out.xp = Math.min(num(out.xp), num(ledgerXp));
  let level = 1;
  while (50 * (level + 1) * level <= num(out.xp)) level++;
  out.level = level;
  if (watchedDone !== null && watchedDone !== undefined) out.videosWatched = Math.min(num(out.videosWatched), watchedDone);
  out.coursesFinished = Math.min(num(out.coursesFinished), num(out.videosWatched) + udemy);
  const ageDays = Math.floor((now() - (createdAt || now())) / DAY) + 1;
  out.streak = Math.min(num(out.streak), ageDays);
  out.bestStreak = Math.max(out.streak, Math.min(num(out.bestStreak), ageDays));
  out.docsRead = Math.min(num(out.docsRead), 80);
  out.testsPassed = Math.min(num(out.testsPassed), 80);
  out.bestExam = Math.min(num(out.bestExam), 100);
  out.badges = Math.min(num(out.badges), 60);
  return out;
}

function brief(u) { return { username: u.username, name: u.name || u.username, avatar: u.avatar || "", summary: safeJson(u.summary) }; }
function safeJson(s) { try { return JSON.parse(s || "{}"); } catch (e) { return {}; } }

async function relationTo(db, me, target) {
  if (!me) return "guest";
  if (me.id === target.id) return "self";
  const lo = Math.min(me.id, target.id), hi = Math.max(me.id, target.id);
  const row = await db.prepare("SELECT status, requested_by FROM friendships WHERE user_low = ? AND user_high = ?").bind(lo, hi).first();
  if (!row) return "none";
  if (row.status === "accepted") return "friends";
  return row.requested_by === me.id ? "pending_out" : "pending_in";
}

// Notifications never block the action that caused them (e.g. before the table exists).
async function notify(db, userId, kind, actorId, extra) {
  if (!userId || userId === actorId) return;
  extra = extra || {};
  try {
    await db.prepare("INSERT INTO notifications (user_id, kind, actor_id, item, review_id, body, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)")
      .bind(userId, kind, actorId || null, extra.item || null, extra.review_id || null, extra.body || "", now()).run();
  } catch (e) {}
}
async function unnotify(db, userId, kind, actorId, reviewId) {
  try {
    if (reviewId) await db.prepare("DELETE FROM notifications WHERE user_id = ? AND kind = ? AND actor_id = ? AND review_id = ?").bind(userId, kind, actorId, reviewId).run();
    else await db.prepare("DELETE FROM notifications WHERE user_id = ? AND kind = ? AND actor_id = ?").bind(userId, kind, actorId).run();
  } catch (e) {}
}

async function tooMany(db, userId) {
  const since = now() - 3600000;
  const a = await db.prepare("SELECT (SELECT COUNT(*) FROM reviews WHERE user_id = ? AND updated_at > ?) + (SELECT COUNT(*) FROM review_replies WHERE user_id = ? AND created_at > ?) AS n")
    .bind(userId, since, userId, since).first();
  return a.n >= 60;
}
