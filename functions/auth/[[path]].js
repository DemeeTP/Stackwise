// /auth/google, /auth/github            -> send the visitor to Google / GitHub to sign in
// /auth/google/callback, /auth/github/callback -> they come back here; we make the session
// /auth/logout (POST)                    -> end the session
import {
  json, error, readCookie, cookie, randomToken, sha256, safeNext, now,
  createSession, clearSessionCookie,
} from "../../lib/util.js";
import { recordSignup } from "../../lib/meta.js";

const STATE_COOKIE = "oauth_state";

// Real endpoints. The automated tests on a local machine can point these at a fake server
// (only when DEV_LOGIN is on AND the site runs on localhost; never on the real site).
const REAL = {
  googleAuth: "https://accounts.google.com/o/oauth2/v2/auth",
  googleToken: "https://oauth2.googleapis.com/token",
  googleUser: "https://openidconnect.googleapis.com/v1/userinfo",
  githubAuth: "https://github.com/login/oauth/authorize",
  githubToken: "https://github.com/login/oauth/access_token",
  githubApi: "https://api.github.com",
};
let E = REAL;

const PROVIDERS = {
  google: {
    ready: (env) => !!(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET),
    authorize(env, redirectUri, state, challenge) {
      const q = new URLSearchParams({
        client_id: env.GOOGLE_CLIENT_ID, redirect_uri: redirectUri, response_type: "code",
        scope: "openid email profile", state, code_challenge: challenge, code_challenge_method: "S256",
        prompt: "select_account",
      });
      return E.googleAuth + "?" + q;
    },
    async profile(env, code, redirectUri, verifier) {
      const tr = await fetch(E.googleToken, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          code, client_id: env.GOOGLE_CLIENT_ID, client_secret: env.GOOGLE_CLIENT_SECRET,
          redirect_uri: redirectUri, grant_type: "authorization_code", code_verifier: verifier,
        }),
      });
      const tok = await tr.json().catch(() => ({}));
      if (!tr.ok || !tok.access_token) throw new Error("google token");
      const ur = await fetch(E.googleUser, { headers: { Authorization: "Bearer " + tok.access_token } });
      const u = await ur.json().catch(() => ({}));
      if (!ur.ok || !u.sub) throw new Error("google user");
      return {
        id: String(u.sub), email: u.email_verified ? String(u.email || "").toLowerCase() : "",
        name: u.name || "", avatar: u.picture || "", handle: (u.email || u.name || "").split("@")[0],
      };
    },
  },
  github: {
    ready: (env) => !!(env.GITHUB_CLIENT_ID && env.GITHUB_CLIENT_SECRET),
    authorize(env, redirectUri, state) {
      const q = new URLSearchParams({ client_id: env.GITHUB_CLIENT_ID, redirect_uri: redirectUri, scope: "read:user user:email", state, allow_signup: "true" });
      return E.githubAuth + "?" + q;
    },
    async profile(env, code, redirectUri) {
      const tr = await fetch(E.githubToken, {
        method: "POST",
        headers: { Accept: "application/json", "Content-Type": "application/json" },
        body: JSON.stringify({ client_id: env.GITHUB_CLIENT_ID, client_secret: env.GITHUB_CLIENT_SECRET, code, redirect_uri: redirectUri }),
      });
      const tok = await tr.json().catch(() => ({}));
      if (!tr.ok || !tok.access_token) throw new Error("github token");
      const h = { Authorization: "Bearer " + tok.access_token, Accept: "application/vnd.github+json", "User-Agent": "study.demee.cc" };
      const ur = await fetch(E.githubApi + "/user", { headers: h });
      const u = await ur.json().catch(() => ({}));
      if (!ur.ok || !u.id) throw new Error("github user");
      let email = "";
      const er = await fetch(E.githubApi + "/user/emails", { headers: h });
      if (er.ok) {
        const list = await er.json().catch(() => []);
        const primary = Array.isArray(list) ? list.find((e) => e.primary && e.verified) : null;
        if (primary) email = String(primary.email).toLowerCase();
      }
      return { id: String(u.id), email, name: u.name || u.login || "", avatar: u.avatar_url || "", handle: u.login || "" };
    },
  },
};

export async function onRequest(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const parts = url.pathname.split("/").filter(Boolean); // ["auth", provider, "callback"?]
  const provider = parts[1] || "";
  const localTest = /^(localhost|127\.0\.0\.1)$/.test(url.hostname) && env.DEV_LOGIN === "on";
  E = localTest && env.OAUTH_TEST_ENDPOINTS ? { ...REAL, ...JSON.parse(env.OAUTH_TEST_ENDPOINTS) } : REAL;

  if (provider === "logout") {
    if (request.method !== "POST") return error(405, "Use POST");
    const user = context.data.user;
    if (user && env.DB) await env.DB.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(user.session_hash).run();
    return json({ ok: true }, 200, { "Set-Cookie": clearSessionCookie() });
  }

  // Test-only sign in, for the automated tests on a local machine. Never active on the real site.
  if (provider === "dev") {
    if (!localTest || !env.DB) return error(404, "Not found");
    const handle = (url.searchParams.get("user") || "tester").replace(/[^a-z0-9]/gi, "").slice(0, 20) || "tester";
    const r = await findOrCreateUser(env, "dev", handle, { email: url.searchParams.get("email") || (handle + "@example.test"), name: handle, avatar: "", handle }, url.searchParams.get("mode") !== "login");
    if (!r.id) return redirectHome("nosignup");
    if (r.isNew) await recordSignup(env, request, r.id, "dev");
    return new Response(null, { status: 303, headers: { Location: withWelcome(safeNext(url.searchParams.get("next")), r.isNew), "Set-Cookie": await createSession(env, r.id) } });
  }

  const p = PROVIDERS[provider];
  if (!p) return error(404, "Unknown sign-in provider");
  if (!env.DB || !p.ready(env)) return redirectHome("setup");
  const redirectUri = url.origin + "/auth/" + provider + "/callback";

  if (parts[2] !== "callback") {
    const state = randomToken(18);
    const verifier = randomToken(32);
    const challenge = await sha256(verifier);
    const mode = url.searchParams.get("mode") === "login" ? "login" : "signup";
    const payload = btoa(JSON.stringify({ s: state, v: verifier, n: safeNext(url.searchParams.get("next")), p: provider, m: mode }));
    return new Response(null, {
      status: 302,
      headers: {
        Location: p.authorize(env, redirectUri, state, challenge),
        "Set-Cookie": cookie(STATE_COOKIE, payload, { maxAge: 600, path: "/auth" }),
        "Cache-Control": "no-store",
      },
    });
  }

  // Callback
  let saved = null;
  try { saved = JSON.parse(atob(readCookie(request.headers.get("Cookie"), STATE_COOKIE))); } catch (e) {}
  const clearState = cookie(STATE_COOKIE, "", { maxAge: 0, path: "/auth" });
  if (url.searchParams.get("error")) return redirectHome("cancelled", clearState);
  const code = url.searchParams.get("code");
  if (!saved || saved.p !== provider || !code || saved.s !== url.searchParams.get("state")) return redirectHome("state", clearState);
  try {
    const prof = await p.profile(env, code, redirectUri, saved.v);
    // "Log in" never creates an account: someone who hasn't signed up is sent back to sign up first.
    const r = await findOrCreateUser(env, provider, prof.id, prof, saved.m !== "login");
    if (!r.id) return redirectHome("nosignup", clearState);
    if (r.isNew) await recordSignup(env, request, r.id, provider);
    const headers = new Headers({ Location: withWelcome(safeNext(saved.n), r.isNew), "Cache-Control": "no-store" });
    headers.append("Set-Cookie", clearState);
    headers.append("Set-Cookie", await createSession(env, r.id));
    return new Response(null, { status: 303, headers });
  } catch (e) {
    return redirectHome("failed", clearState);
  }
}

// A brand-new account lands with ?welcome=1 so the page can ask for a username.
function withWelcome(next, isNew) {
  if (!isNew) return next;
  return next + (next.indexOf("?") > -1 ? "&" : "?") + "welcome=1";
}

function redirectHome(reason, setCookie) {
  const h = { Location: "/?signin=" + encodeURIComponent(reason), "Cache-Control": "no-store" };
  if (setCookie) h["Set-Cookie"] = setCookie;
  return new Response(null, { status: 303, headers: h });
}

// Same person signing in again -> same account. A verified email already on an account
// (e.g. first Google, then GitHub) links to that account instead of making a second one.
async function findOrCreateUser(env, provider, providerId, prof, allowCreate = true) {
  const db = env.DB;
  const ident = await db.prepare("SELECT user_id FROM identities WHERE provider = ? AND provider_id = ?").bind(provider, providerId).first();
  if (ident) return { id: ident.user_id, isNew: false };
  let userId = null, isNew = false;
  if (prof.email) {
    const byEmail = await db.prepare("SELECT id FROM users WHERE email = ?").bind(prof.email).first();
    if (byEmail) userId = byEmail.id;
  }
  if (!userId && !allowCreate) return { id: null, isNew: false };
  if (!userId) {
    const username = await freeUsername(db, prof.handle || prof.name || "learner");
    const t = now();
    const res = await db.prepare(
      "INSERT INTO users (username, name, email, avatar, created_at, last_active) VALUES (?, ?, ?, ?, ?, ?)"
    ).bind(username, String(prof.name || username).slice(0, 60), prof.email || null, String(prof.avatar || "").slice(0, 500), t, t).run();
    userId = res.meta.last_row_id;
    isNew = true;
    try {
      await db.prepare("INSERT INTO notifications (user_id, kind, body, created_at) VALUES (?, 'welcome', '', ?)").bind(userId, t).run();
    } catch (e) { /* notifications table not created yet */ }
  }
  await db.prepare("INSERT OR IGNORE INTO identities (provider, provider_id, user_id, email) VALUES (?, ?, ?, ?)")
    .bind(provider, providerId, userId, prof.email || null).run();
  return { id: userId, isNew };
}

async function freeUsername(db, seed) {
  let base = String(seed).normalize("NFKD").replace(/[^A-Za-z0-9._-]+/g, "").replace(/^[._-]+/, "").slice(0, 20);
  if (base.length < 2) base = "learner";
  for (let i = 0; i < 20; i++) {
    const candidate = i === 0 ? base : base + (i < 10 ? i + 1 : Math.floor(Math.random() * 9000 + 1000));
    const taken = await db.prepare("SELECT 1 FROM users WHERE username = ?").bind(candidate).first();
    if (!taken) return candidate;
  }
  return base + "-" + randomToken(4).toLowerCase().replace(/[^a-z0-9]/g, "");
}
