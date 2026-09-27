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

const LOGO = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAYAAACqaXHeAAAfeElEQVR42u2beZicVZX/v+fe+75V1dVd1UtSnU4n6ZCEJHYWwpLIIiaAOCi4jYQRUWbQccFRGB1F/c1oyODM8DCi8kNFUBwQlCWyg4AEkkBYDCSQhHQIWTvdSe+1V73LXc780UEB0UEHHecZ7/O8f1R1dd3z/dxb5z3nnvMCfx5/Hn8efx7/hwf9L7CL/y8C+KPBUH9UKcwEgJZevFZg2bLx99YCuXngVasAdF/MWHkx/xfrQn/oXfFGq6alK1hhxZrXB3sFK6xgBawQh8T+putP/SfAtHQN5LqTyLz0ztzbe9p80TmLlNfFmtrhOGEja8ByEFGwv14+sHvv3y8c+qVtK1jiYljQf2km/2kBWMECALCSXPetzzf6zYe/Ayze7yy/hTV1Ck+NT2wBNgBrwIYWbNwAW36Kw9pd1T0b7un/5mn57uW3+j0tBcY1nzBvtPg/CIClK9aodStPMlh+qzziY+/6CEj9A5GaAwe4gOEiY2DYgsHkCNaAYVnAkQSUIkmAA2wQ7zT18jd3XX7mDZiYi7sWv1P0Xn9eDKwAsJL/JAEsXcNq3UlkFt4zNl8ks98VSp7IdcAGOnbWObCURMojcchyO776bACOwc5oQ5adM0SCPJ8k4Gq11ZUX13/+wH+c1tNxxtXeQGp1hFXd/EZBoDda/KL7w/dAqesA2ewqJmLDAAufPEk2cDDVYsFWxoocVoocm5jIVyKZbaZES7tKNjcSAbZuDcfWgkHS930bRn3Bvsf/Zv8PTlnfccbV6jUg/M8CeEn8gnvrZ8uEf6MLIFzkImYo6XtSF8v1cN/mp2pbHtlUe+HRwXh4b9FWx2oAHJEyItPupSYvnJies+yw5GEnvtXPzjqGRAIuijVZdtJLJGwcDpWfv/fcgbXffLLjuFPtQKrn5RD+JwAwAcRYsUZh5Ulmwd2VUyiRuh8hhAutA0nFLCjc+YtHR+6+7MHyxvu2Q6lAptucl0jVSDbERkjrETE7ksZUHEqj5LxMc8txHzuh6YgPfijZMu1wG4xDECqR0JXCzuFH/+2DqJk95QwCJDIa6+D+OxDo9xK+HALdoO55EBMnwpVLozmtss+Qkx0c2ggQvtU6Ljx87Y2D112wWmY7yn62bczUozrZKCbDUaRcDCEcXFKkklYwNxOamykhMyo4uM3zMpOm5k7/9mf9ifPfyWE0vhP8ZCIc3H7nnhvPuHDSsksDGwwHDUibXkw3WLfWASvdHw7ArSyXA1h1FtlX/6n7jvB6L5U41xTiiFkodtaN3XX594dX/eOj/rSFNa7XBkRcLkbKj6A5gFAOQjmQYLAjkGCgFQCQbfSlaZ7uORKe2bWmufPDqy/2W2efiSiIyZEgBsrbb/7YwQfPuxdAGUD8kpajj35GbZyxx2HVWe717gh6PcKxHA5EDABz7hxp8tmbbTg1E9a1SqKcY/EVaCI4diQ9r7DuhpsOfu/c2/xpR4RcGh7UcGMwHEAlYySjGEKMG+f7Dum0QxwfsmMWULGqrTklTLJFWtWm9PCz2c533XKD1zDxOA5rkZQJX1cGe2xt7CHptxakQ78zwc54cOfO3nVnDB5ySgq5ET4E4uVO8tfCaPqtcfvFkFhJBoA44sHgbezUB5zDMjLoYqmEOBTMmIqxcM6R53v1vc/v6P/a0ktFW8dBVykOCTblyFIVfmMEWXJoaDBIp8cN65nogNyvDFo6TDiQktABweaobdoxamz/lWbK4u8sbZh66h1w5MEYFuQrKXyQBdgYsK47NmY/W7vGhMWbd905+2EAtrv7Vr+n5yzzKtGvA8AKFlgJBogX3Fd9h0wk/hGsTmAGXAC4SBs2bOHIwQFsWQKCrLU0fNNF36o8ecNakW0fFPV6PkpGNcTpCH6jgZd36M9Y4CXhq17Dea0gLF0rUJ1DCDqoddqsZH7DhZj5l89f5TV0nM1hNSTHAswOlkGOCZYVQShBSbi4Bjb6gai+91/2PHDc411L/yPRuy6tgeXuVXL5tQHcyhJnkV34o+fSnJt7BanER8kBtqo1G7bsSBI8jyQAN345DSAJ1F98Yfv+r735a/6EGQdcUByUsJWgUdQRZjWSJYt02qFnnn1t4a+CgB7C0m6aEmW8/qd+Yqaffe3JydYjHiAAZBnkAFh3aAcEzFZr1s6Rc0qpRuVMFOpo8LKdG5Z9vWP6p+3AxgENdBzyX7+6a7wyQ1s+Lv6Ie0Y7XTJ7q1DqeF3Umgw7kFTkS4/rDqY8ktfFkUFbL40hDiOGANJtE4LN9z9FjDEhXRl+QyBhYqSVgW1wSJtD4l/PWMnACiDXg/49bzNdS8+QXHp2s5bZn9qo2sxRsUTOEFg1S5WZpGR2ivKaMywIztS0CYsRWHi+P+2rc45cN6N/ywWfb1/4juqQ2aDR021etvBMr9728+8aynGy7edCqoW2FIewkMLzPVurm7B368ba1oeeDnZv2GfH9uc5qpdcrKsgchCekpkWEqlMGSbKW2NKvi+CJKXiobo06AwscjkeD15eLvQ3bYIVhJ55dHRLQYxGvmQ9McX77k/lB3e0ubiaQuyElMqTXktCZWfnGrLHHJlId/+FSnQugDVgE8fEYOVnE1Ft748PbP3YF5LNZ9Ty2YEAGwsOWOVetgOYgLVi1s86pRNdN0ulFtp8HIJJQXkq6N2xo7T6qnurm3621UW1PKlURWQ7a96U+fCam1kYNsHQYFjd9XiIUomT3Udz4/T5rJWEGOxj+ClGrol/fZV/e3bbjVXSSy+QvdccHwMIAZRbjv5iLd02daKEU1FlKCj179al3bc/P2Z/8mR28gkPNubed2pD9tjzlGya6HQt1vWx2FOTz2k/7JIDe59efnnrrI8gD4TAcgCrHP3yEGIlmTfdG/yr15j8shnTIRsoSE9Vnlv92NiPP3dzPDayp2nRiX526bunpOceOUdmc4cJSuaIRZqNc866MkfxHlcf3Vzb9eyTvZee0wMgnnXOFZ7uz8e9gEGuh18jkfl18ctXiVmTFqldV86OAGDJJQOHscy+lVgsYUuHw7icsOyxpprTZtjqaHtcHN5Y2vXYtv6nPjHWPv+f3tI08axLPNU2m009goMC27gwePt5Qweve7jVXxzn8/11YJ2lcacHN/e2/DzZkHmGQ0iOHUP5XvnZ1Y8OfPMD1zQec4qd/KELj0pO7z4NXrpbeJ4kO+782I47QiJAiHH7XRAXOaw9FPbt+P4Lnz9u/ZTlnwWmHIf+zDaNnh5Gdzdj5ashHHq5Yq3EypMsAF70reJiiYZPCUfvFlCtZMYzR5jx2+9LF1nABhocxT0mKN8yuOm7q2xYamme8skfkWiaiagSSpVOxvW9j/Zt+cQnkrkTh8v9B2rAA5qW38py1Vlk59wR3KBSyQ/ZYhyw9FNR745tA5e+/Zsd5/9zR3bZu89RTS1zOQJs3ViybOGY+dBdACCwY4hx30IE8kRKkQm0cdXSj8qP//SS3qvPPzjrtM+Q39TKPcNrHZYt+1XYuvJiBgPdF2/zelbOjxf825aWRPPhF5P1zhdCeq5iwIZjxMz0kv824/DJMGCYnGYhoJQgD7ZW3l4f2vTV0oGttVTmL24lZ1PkLAOM4tCqvxve963b2tuPDYeG4ogAYNZto1MkMtuh0eCMYBNHJn/jZ74xafk5U9NHLz2bYyltPdawNE6cIYg8KbxxY9gdMsg454y1AEAO7CCEapQqHq0+Y03wCMfh8I5PTfvWlM/e6vdv2qaR62FgOdC9jWe1nuPtunB2dOSVI8eIVPP1SqhuWzKWLAxpJ1gT2AklpRyPSQ3gYoAjzWysgXGAZsA5Bns+x9qFxee/XD5QbEul51/EcTGQsiFVr2y4c/+2v7koO+3M0dL+52oSAFrO/Op7pZ/8K1e3EfueX3v6nvtaly2Z1HjsyWfqomUOnSVLRI5I+Z7HTgpbHivpwf1D+uDe4Xh0KM86ion8JCWTPqyUzjjHDuTq1kCmpqp0+gTH3jGyaeKacM+GwpT5XS6/p5GRzqFr4jx/75eOieZfVXqnSjXdI5ya4io6IkcEywTyPUBKFwV1XRwYjMd6D5jS4KgJKiGxktJrSoGVZBM7ZpZOawtm8pOdbyccfCosjhSUl+tmGzBDqCDcto6rQVHrkUgBgLBqCWswe36yvuXJx5LtOs4sOXm5HtVaOBAsiIQnWEBUdzy3s/z0/Wurzz2yRw/vK7mgHopkA3ktk1TqsKOaGxedtig1Y8mpMts2wQXGsINkY7QL2aqGhtam+ad/qe+h6z6b6Tyu2J3L19W0rLdl5Um1hdfkz5B++qcI4dtQx3BQ5MDS87xoZGCg8uLq1cUX798aDr1QNkGxJlXCymQTpVq609kpbz+qKXfcaX66a7qN6gZw5JxlILQNzUddWM/f/i9RnduTyenHCEq1J5OHzYjj9TuBdiEBoPW9//hpkVCHR/0H9ps9tz3W9r6/PQs1luNOh0HSV7ZWCkfv/s5tB77/ubuDFzdsJaEOyub2ITWxa0i1dAxTIj0U5Qd2VdfftUEP73pStUxLy8aJc9iSg2HBjoQN2VEiM1tm2nqKj129i4841991xdtL874zcpJqaL6dYiQ4cpYNS3aCpVCq/OKaNXtXfeSHY8/fstGGlX7V2DLmNXUMeg25IZlsH4rrY7353Xc8Vxl6/PFEw7TQT3YcCUfjTsk6hlOen5g4ozR4z20kJh8lhd+ow76N5fwDW9raDosklkNmZ37l00xqSvmRa2+e8O6/fIufzU1xNWvYgYikNOVSdeAHX7pu7K4r1smJM/pkMj0oDMaMroxyvVpwYaXMoS0TvHKqPVczOh4or772Mb/r6KRqnnK0i512FsJqxyR8jxNtM+3o9vVh35axmRfcPMdrm3wHNLUiZM0Okp1gQVIVn/vp7ftvOfcWr6ljKDlhVjHVOqUg0rlievJsl54wl0hQ0c9M08nmI7RKTh3b/4svrUu3HTmQTE85BSCCY7COrFJtrUAwUMlv351seNO8KOjZXC89timZnBMorALcO7x0tGfP3oZ2ChOTZs43RW3YgQAiGGNGb7n0pmDP0z0dH7+kg5IZqZLZRhJJQ4mGOssGDQMQhIPzyJqkz5Wxcn7tlS+C1FNGm7OE9NIuZDhnYhvGkcx0zPPnfuA9qvf2m8SE6TfDykkc6pgdSTZwJJRXePaOu/vu+Pgd6WlLiqZSGuEorJe239s78+OrZ2WnnnAXOZUo9W391K4fHHVXx+yzs9VqwJ3H/r/UrodO/+G80ze0pLLzv2RsRYNB1lQ42TTvJB5Y98Og1qetdUkAKDhNCoBj68K4d8PmCSe+bQFBEDnr2DIJ31OVZx5ZP3THZY90feUnR7acsvwfXM05a0BkDiVBBiBL7AzIBEaLWliPaWrsdx77vvKDV/1MzTp+KDHtzWdRduopwmtqhwfEw0MHo533jXac+ZXvCenPsSUdE5N0mp30PK/Ss2ZN36qP3pKeekwpGNk3PPXsKxdnZh5/jh0ZuFYmJp9KIjkFDmhoOeyi7o9ub/JSXX81oTZwz9Y7T71x2onfaNi74QtXzH7LjScL2bzEurJmZ6ySLbl00/SJtUrfRscsAAhwJBQAdtXRZwQXSt7E6aeYqgNbEFgqW6xWC6uveyiR6ch7rZ0WnlLM4wEPi0OBjwCcBUgCLtJh8OIzT4vcCX/hqiNzgqhvWGy4dePwbV/e0rz4r25KzH3XWV5uzuLK2stvzJ1+3imyacJxOq9jwSSdtk76Ca+2d9Pm/pvP+Yk38fDRsD42OHHJ+5syh7/1EpVItqq2w49nC3A8ns14yebFXlvzYljAmElvm7ZwRW+4//6n63ExisoHrk5lmxaPBynjqX1D08KZhdH7Hne2UACg4Ealwq23SrvmkR+ku6a+nSiZc5G1bBjClxQN9e6s7XxyV6LzsNAMDb0Q7RvdaKu1DFsmjEdk5IywbAGnnbAhQ2ZndMdDPVv04A4HS5KybVEqd66LKkPP0oZv7cv3bk10fe72zyQ7j3iHyZuYLKQzzkk/4YUDe/b333ze9yiZHRBKFNPZWWbgsf94ccLSL9zpOPnXHDuLKOZoZM9ujrVONMyYRUgkyUlEhX3b8rt+4vsNM1pzrUvz4cjT6xPpqQcJspOdjpkDEqpllou33qyDoX2+P9nG1dCqWQOL1K6rZm+ad+O+U4iUIKtjZ5nggGhg94CLg6pIt4ZxPX8wEZd2c1SZzJElWMBZIjZknCVwbEg6AQe/SejRPmYzBpKMIGaJfu3PPiaR//n/75/9xdUf9Ccd/mFXsZosSzaOhUx4cXEkP3DHBVdzVOyTjVOGpFI14WXt5NP/uQXwW8CQJo7DsSeuuG70F9c8Q/BqE+af1zVhwSc/L2S2XciGRLJ5UauOKwk0Jr2x/D2jTVPes1NQspNdHdYZBvwWz2sWUXnzQaWyVaAYK78jZhAxpVoTcICzYFhBLgZ0caysko0m3LuznPvkCccnZ848y5UOxeD6V1Udp8ejQVusRbVdm3eISW89TWXvv9kOPcXcOEMkWmb7Y6suLc265JHj1YQZl7maZY4dwYFBnjBhPRh58OKrgwObtnut0wuSuGrHBioNyz7b1Tzn9NvJUjsbIDy4ecfQ+m/9onHycYMq1VY5+PSVz2WmvHtqItt0gfBaZ05a9MUrir33fnps+48eDNwey0YPQwHMxHDs4ERCqeYmTcU4qVpDoMGIVGEegxlspXLmJVE8nnQoL4RQEaV9jbrTrgK4uoOrMWwdsAFg6oCtMbgG6LoT4EzGBbFljpNI+NTQNge87/7q1H+6t8ufMOc60iLNkXNsmOAE2FoqPHrldeWNNzyRnHZsSap0RTbnwsBG9WTTBEHSa3dGgA1g47Cskq2BSudKgibk0TapwEj2sWXAMnt+SwPi4hwZFTKNyRYPzMzMgHNgxwCDGJTy2PPGk5Beqxpnj6dhrLkOPb6ycMSsANkwqYFirdNHneTVX9j0hJLe5aZSybkgTrKxPqxksIqddhKWndMkSKTS7uBDj6A6NOS3zpPh8BbTcPynJqYmHXETs9fhAh3DQrITTgjplTdcvyqq9g23nPzF3OgDlz2anDw78jsXon3JIq/et3uvwoQLuKHzQpVomplsXTCnofOt6fy+NcNgWc42H8bCb34HM8FGlXJp950PVgbWviCbpqajsF5jphxbA3aWwEzsnHa2GgMqwWwEAKh1a8dZ2Mj0kQScA7FlkgbwJxw2Hek26foH6o3vXzJXtc9cLmuRJM3SaiZognPEiJnYElhbbSuB1unJXTS8aRXpAe03TlbNR555raTEAluJYzBJ1uyE73nFzXf/PB7bur/jvZdfxIbDtsXn3RMP9Kwaue9LTxUGNgaTTru2oecbb/renM8NzGXRdL5UmdzkZV/78sT8QE5QalSI1rOIxUkchawr/Xv7Npy/Kj3hxJKnEjozcWkLMc1mG4KZiRjCmagWhwOjzCmqsiMAJF5KaMNKYbuuaw0LBQtygXWqafK8xqPee3hh20OaOTlVNvjThGrqhJ+ZJJPZdpnKtCuvaRKpTDslmtpNrJqre5/rMaZxrvAyE6ORXa7tPf/6beWnl5qSjtiQdBGPH5/v2fBEccPX17SeevG5khIp5WSz3zT53PT0Zbd1fXTNT2ZfsO99yjXZrr9eM1Oo1g/AgMBKqkTbnGTb/Mv8xuk/VMmW04RIEdiR3zDzyAmzL+hiV8uH9d3F1tyyY4VMdVqrNTsGQcG50lBc2z7m+2lGrQYAGD/+XsEi3vbzHS6225g8giXmyFrppdKZRe//MHzZRMXKiB2u7zfF0kFdKA7oQnEgLhQGdSE/rAtjI/FwftjVooqXW3IUV0d2udHn7eS/vu3fRSLzPlPUsTOknB6vHYQHdjw/dvfHryfH+1xQPwALtoa1qcax00xeY9OpAvT3xX0359yB58umPPgDG9SKQd+Gh6L8YJ8NA2PjSJvq4Gj1wNonTL1Yro08uT4YeHgsmZicaGpc4Klk5yedc4BzADsmSIT1PdvjeLAEkANqDIAUQMDAM3Lgmk/UZ15x1o/ZTy5yBkxM0tWNVq2z3tp14eqP937nb6/KHPGuD9paocMEBYU4IuscCysamCBBykEmQXFgRDJBbWdc8jGVbl9myjpmB+nceKATDff2jdzx4WssuUE3sncofHH1tf4RZ19BVghiJhiw0TYWqnVa25vOO6139QU3tQ/v+x43dzxe3vTtUutRXzi6eda5lytKY3Tfj287+MT5P89O/2CbqewNWKSGo8KO+rTFN32VROpIG5Y0rBNkAWNLUXnsZ89KmWZjagEgNQBIAMAZHUDu70QLxnYiPeVMItXmDBtmEBlile04Pj1zqQx3rXvUjLx4gES2CkoWBVGRWA6TtQO2NHKA6yMDjUs+0tF83Pn/INKTlpiqjsGQcM6RSnhxYWh47J6//WY8tmcf/FQ+kZlWrey4Y0e2+0PdKtU0iyMbw0GyBQmRaEpkDju5ZeYZnB96anN44KH9DVPeZYWNB+L68NO1gbWbgoF1W/zsm4pGF3YKk+9PNMx1nQu+fpHyc+fYuKphnWBnrZRpr17auH6w/9L7E15HNYpqw0CiBtQ0/bJC9PFnFK45Rk+/eOeHVevMH9nYxuT4UBWPIH2lbFB5Jh7rv746uPEZfXBLIa4c0D4yntfenU1MPX5WIjfjL4XX9C5ByrdRrBkkyLElz/dNeTQ/et+nvhHtf+R5apw0Kmw1LzIz6mF+Y2XaGbce3zDt5Duk8BRrY2EcwzKIiYTwpa0VNsXlA9dWBx9dU9pzWznof0TDn9TmZaYkPWpyTRNPSTRPOPVYLzn5k0TJN9moPC7eakdOKh2NFg7suvDforh3q3CiX+vaEFCtADD0ihLZiuc9rJzP07/af5lo6/x7rptYOCfARMxwpDwPDFgdjQinD1qgTExJgpwM6XeSEECkHTNbdiAwnPB9XxcHBgs//+x3gz0PbKXM5DERlYakl66pZHNI0xZy+alrzdwLB77rwtJUlZy6WMiGlI3CmCwEO8dSJD2yDBfV9tk4fA4m2m+j0JBBWgrVRZyYL5CYAhPD6romy4KNccRCsol4uPfr3ymO3fyY57UNhWG+D4hGDlWVrXxFnTA3gq7FX1DFOz/9hD/znc2yofXNbEBOW8MgwdpaNs4SyYxQyUlC+l1C+J3sRMZpYzgyhscPSxmslPQ8FR7ctnnk7vOuigef2k0N7YOmOjpsyVYNyXosVRwVrUWm2zVw7enRZ76znmTiRS/ddYxS6SbE2sA6Yh071toRVJtSTXOlaHyzFJnjlGw6higxC9ZkWAfaGe1gHMEZJ5Dw2dTj0YPfvz4/fN16z+sYi7g0DCsLQBwdimf5lQB6erjUvAit005B6Wefekx1Hl+gRMtRMplqhCUBdo4tg5mts9a42FqrjWXjHBwYTETwPfKUdEGlXN122x2F+z58s4sL/eRl8iYoDsKTZSRMiAQbNAmDPjaYluPSwSdr2czCcGDTt7eTDdcnGmdMVcm2mQQl2Wpma5mtsRwFhuPQOhM61qHhOLRsjYNzBOsAJk8iJeOgb+9w37//oDD846eUmlxkHh1x2hWAeuXQwTr/OgAA6F2GatOL3DT3FBq64axNMpF5kpITBclkp/AaGoVSkiAls1RgqYiUIqkkSSVhSLpgbDjc/+iawpqLrq9suOwxlc6V4MyYiQoD8E0RKRliLGVQ8x3yrQ6Y4TACxpQsaqWqzk5dwnrwkcHRF6592E9NGRQy0y4pNUmKtCQLCWsVrBVkHcFaCYaSUErAl+ScNOHoSGXs4XsH9lx0U1DdtN3zJo0xjwxr7QpAWHlp6//qQP+1GiaWLxfYBtk6rTupt6z3KgcfTmYWf2ZBavpb3yKzM+ax19JFIpEhwHdGx04HeVcfPBgfeHJfuOvOXdHAhn0y3VYjv01TlK9rE1WQQB6VxgDwHdBrX1qBV1ZFlhNmVVSbnOzHpP3KCzf4qdwJXS0zzzkh1bzoWE9NWEDwO9iKlHAs2DrHJg5dVC3EQV9vUH62pzxy+5agvHXA9ydbJzBiXGUUsa0C9RqA6GXi+ZXF0VdAWEFY3kPYBtlmo0TUOCnBfZtlbfgXDQAyMtvVKhPNWZZ+GmHFudpgzcbFGFKyTE6KKZmuUlgKtK5rCBUg1HUgHQBD+mXC+VUQXipRC3RvkyikVDY33zeVsl87eH8CYdiUaF002U9P71QqN0EKlXC6JnU4XIvru8tRsK8IxHXlTagpNBhry1WtwyLgVYFKeGjl3avnpd/SOkPAckI3JAp7VEuqxdNC+caIBhcXk2xrChwKOPKYlQA0yEZam1BDByGkDlBXEeBpYOylbfdanRr82vMfLTGrJFDyvUY1I2mV8F15yAcflBzWEjHblGKbhEoBSMEj3xrSkTaVEGRDRKYG+BFQ0C8Tj1dDp9fRQzQOYtazCiXfQyw9pAIFoxScFQjqBGYCRRZCGaAK1KQByuHLqni/T1fn+LzYJtGuPJhIwIQybbK+SwQesye5XpVEwgGxC0MTA4EBiA9B14dE/4af2+vvEnvpMwI4WgCj446zIxaIY4kx8bIvHLG/6hv55aS/c+vaq+YWQLcAYgJ8BsoS0AI4VNmG4PFr4OVi6WV2/Fbw9Dt0kb26V/9Qxy/cy7qvfhNp/m82Z9KrbHit8ZvE8hvRJ/haIP6r3zL/Dt/5u8Lg3/Kafx+yb8Rn38jHWH4fOH+sVtlf+58/5PM79EeA/Sf/tNgb+ozQ/0YAfx5/Hn/A8Z/X/pKJZckXywAAAABJRU5ErkJggg==";
