// functions/_middleware.js
// Runs before every page on the site. Shows our own login page instead of the
// browser's grey password box, and keeps you signed in with a secure cookie.
//
// Settings (Cloudflare Pages > Settings > Variables and Secrets):
//   SITE_USER      your username
//   SITE_PASSWORD  your password (type: Secret)
// Changing SITE_PASSWORD signs out every browser that was logged in.

const COOKIE_NAME = "site_session";
const SESSION_DAYS = 30;
const LOGIN_PATH = "/__login";
const LOGOUT_PATH = "/__logout";
const ME_PATH = "/__me";

export async function onRequest(context) {
  const { request, env } = context;
  const user = env.SITE_USER;
  const pass = env.SITE_PASSWORD;

  // If the login isn't set up, keep the site locked instead of open.
  if (!user || !pass) {
    return new Response("Site login is not configured yet.", { status: 503 });
  }

  const url = new URL(request.url);
  const secret = user + "\n" + pass;

  // Log out: forget the cookie and go back to the login page.
  if (url.pathname === LOGOUT_PATH) {
    return new Response(null, {
      status: 303,
      headers: { "Location": "/", "Set-Cookie": clearCookie(), "Cache-Control": "no-store" },
    });
  }

  // The login form was sent.
  if (url.pathname === LOGIN_PATH && request.method === "POST") {
    let form;
    try { form = await request.formData(); } catch (e) { form = new FormData(); }
    const givenUser = String(form.get("username") || "");
    const givenPass = String(form.get("password") || "");
    const next = safeNext(String(form.get("next") || "/"));
    const userOk = await same(givenUser, user);
    const passOk = await same(givenPass, pass);
    if (userOk && passOk) {
      const token = await makeToken(secret);
      return new Response(null, {
        status: 303,
        headers: { "Location": next, "Set-Cookie": sessionCookie(token), "Cache-Control": "no-store" },
      });
    }
    // Wrong login: wait a moment (slows down guessing), then show the form again.
    await new Promise((r) => setTimeout(r, 600));
    return loginPage(next, "Wrong username or password.", givenUser);
  }

  // Everything else: let it through only with a valid session cookie.
  const token = readCookie(request.headers.get("Cookie") || "", COOKIE_NAME);
  if (token && (await validToken(token, secret))) {
    // Tells the page who is signed in (used for the profile name and Log out).
    if (url.pathname === ME_PATH) {
      return new Response(JSON.stringify({ user: user }), {
        status: 200,
        headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
      });
    }
    return context.next();
  }

  const next = url.pathname === LOGIN_PATH ? "/" : safeNext(url.pathname + url.search);
  return loginPage(next, "", "");
}

// ---------- session cookie ----------

// A token is "<expiry time>.<signature>". The signature is made with your username
// and password, so nobody can forge one without knowing them.
async function makeToken(secret) {
  const expires = Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000;
  return expires + "." + (await sign(String(expires), secret));
}

async function validToken(token, secret) {
  const dot = token.indexOf(".");
  if (dot < 1) return false;
  const expires = token.slice(0, dot);
  const signature = token.slice(dot + 1);
  if (!/^\d+$/.test(expires) || Number(expires) < Date.now()) return false;
  return same(signature, await sign(expires, secret));
}

async function sign(message, secret) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]
  );
  const mac = await crypto.subtle.sign("HMAC", key, enc.encode(message));
  return [...new Uint8Array(mac)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function sessionCookie(token) {
  const maxAge = SESSION_DAYS * 24 * 60 * 60;
  return `${COOKIE_NAME}=${token}; Path=/; Max-Age=${maxAge}; HttpOnly; Secure; SameSite=Lax`;
}

function clearCookie() {
  return `${COOKIE_NAME}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`;
}

function readCookie(header, name) {
  for (const part of header.split(";")) {
    const i = part.indexOf("=");
    if (i > -1 && part.slice(0, i).trim() === name) return part.slice(i + 1).trim();
  }
  return "";
}

// Only ever send people back to a page on this site after logging in.
function safeNext(path) {
  if (!path.startsWith("/") || path.startsWith("//") || path.startsWith("/\\")) return "/";
  if (path.startsWith(LOGIN_PATH) || path.startsWith(LOGOUT_PATH)) return "/";
  return path;
}

// Compares two strings in a way that doesn't leak how close a wrong guess was.
async function same(a, b) {
  const enc = new TextEncoder();
  const [x, y] = await Promise.all([
    crypto.subtle.digest("SHA-256", enc.encode(a)),
    crypto.subtle.digest("SHA-256", enc.encode(b)),
  ]);
  const ax = new Uint8Array(x), by = new Uint8Array(y);
  let diff = 0;
  for (let k = 0; k < ax.length; k++) diff |= ax[k] ^ by[k];
  return diff === 0;
}

// ---------- the login page ----------

function esc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function loginPage(next, error, username) {
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>DevOps</title>
<link rel="icon" type="image/png" href="${LOGO}">
<style>
  :root{
    color-scheme: dark;
    --paper:#0A0A0A; --raised:#141416; --ink:#FAFAFA; --ink-soft:#A3A3A8;
    --line:#27272A; --accent:#8098C4; --accent-strong:#3B82F6; --warn:#F87171;
  }
  @media (prefers-color-scheme: light){
    :root{
      color-scheme: light;
      --paper:#F4F4F5; --raised:#FFFFFF; --ink:#0A0A0A; --ink-soft:#54545A;
      --line:#E4E4E7; --accent:#33518F; --accent-strong:#2563EB; --warn:#DC2626;
    }
  }
  *{box-sizing:border-box;}
  html,body{height:100%;}
  body{
    margin:0; padding:24px 16px; display:grid; place-items:center;
    background:
      radial-gradient(600px 400px at 50% 30%, rgba(59,130,246,0.14), transparent 70%),
      var(--paper);
    color:var(--ink);
    font:15px/1.5 Inter, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  }
  .card{
    width:100%; max-width:360px; padding:32px 28px 28px;
    background:var(--raised); border:1px solid var(--line); border-radius:14px;
    box-shadow:0 20px 50px rgba(0,0,0,0.35);
  }
  .brand{display:flex; flex-direction:column; align-items:center; gap:10px; margin-bottom:24px; text-align:center;}
  .brand img{width:64px; height:64px;}
  .brand h1{margin:0; font-size:1.25rem; font-weight:700; letter-spacing:0.01em;}
  .brand p{margin:0; color:var(--ink-soft); font-size:0.9rem;}
  form{display:grid; gap:14px;}
  label{display:grid; gap:6px; font-size:0.85rem; color:var(--ink-soft);}
  input{
    width:100%; padding:11px 12px; border-radius:8px; border:1px solid var(--line);
    background:var(--paper); color:var(--ink); font:inherit;
  }
  input:focus{outline:none; border-color:var(--accent); box-shadow:0 0 0 3px rgba(128,152,196,0.25);}
  button{
    margin-top:6px; padding:11px 12px; border:none; border-radius:8px; cursor:pointer;
    background:var(--accent-strong); color:#fff; font:inherit; font-weight:600;
  }
  button:hover{filter:brightness(1.08);}
  button:focus-visible{outline:2px solid var(--accent); outline-offset:2px;}
  .error{
    margin:0; padding:10px 12px; border-radius:8px; font-size:0.88rem;
    color:var(--warn); background:rgba(248,113,113,0.1); border:1px solid rgba(248,113,113,0.3);
  }
</style>
</head>
<body>
  <main class="card">
    <div class="brand">
      <img src="${LOGO}" alt="" width="64" height="64">
      <h1>DevOps</h1>
      <p>Sign in to continue</p>
    </div>
    <form method="post" action="${LOGIN_PATH}">
      ${error ? `<p class="error" role="alert">${esc(error)}</p>` : ""}
      <input type="hidden" name="next" value="${esc(next)}">
      <label>Username
        <input name="username" id="username" autocomplete="username" required value="${esc(username)}" ${username ? "" : "autofocus"}>
      </label>
      <label>Password
        <input name="password" id="password" type="password" autocomplete="current-password" required ${username ? "autofocus" : ""}>
      </label>
      <button type="submit">Sign in</button>
    </form>
  </main>
</body>
</html>`;
  return new Response(html, {
    status: 401,
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
  });
}

const LOGO = "__LOGO_DATA_URI__";
