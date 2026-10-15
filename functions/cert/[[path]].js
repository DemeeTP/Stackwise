// v183: /cert/<id>, the public page of one certificate. Anyone with the link can see it; the page itself is the
// proof (it is read from the database every time, so a certificate deleted with its account disappears here too).
import { certById } from "../../lib/certs.js";

const SITE = "Stackwise";
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const esc = (s) => String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const day = (ms) => { const d = new Date(ms); return d.getUTCDate() + " " + MONTHS[d.getUTCMonth()] + " " + d.getUTCFullYear(); };

function page({ title, desc, url, body, status = 200, noindex = false }) {
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
${noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${esc(url)}">`}
<meta property="og:type" content="website">
<meta property="og:site_name" content="${SITE}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${esc(url)}">
<meta property="og:image" content="https://study.demee.cc/og-v3.png">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<style>
  :root{--bg:#F4F4F5; --ink:#18181B; --soft:#52525B; --line:#E4E4E7; --brand:#4F46E5; --ok:#15803D;}
  @media (prefers-color-scheme: dark){ :root{--bg:#0A0A0A;} }
  *{box-sizing:border-box;}
  body{margin:0; min-height:100vh; background:var(--bg); font-family:Inter, -apple-system, "Segoe UI", sans-serif; color:var(--ink); display:flex; flex-direction:column; align-items:center; padding:32px 16px;}
  .cert{width:100%; max-width:760px; background:#fff; color:var(--ink); border-radius:18px; padding:48px 56px; position:relative; overflow:hidden;
        box-shadow:0 1px 2px rgba(0,0,0,.06), 0 12px 40px rgba(0,0,0,.08); border:1px solid var(--line);}
  .cert::before{content:""; position:absolute; inset:0 0 auto 0; height:8px; background:linear-gradient(90deg,#6366F1,#8B5CF6 55%,#14B8A6);}
  .brand{display:flex; align-items:center; gap:10px; font-weight:800; font-size:1.15rem; letter-spacing:-.01em;}
  .brand img{width:36px; height:36px;} .brand em{font-style:normal; font-weight:500; color:var(--brand);}
  .kicker{margin:36px 0 6px; font-size:.78rem; font-weight:800; letter-spacing:.14em; text-transform:uppercase; color:var(--soft);}
  h1{margin:0 0 22px; font-size:2rem; line-height:1.15; letter-spacing:-.02em;}
  .who{font-size:.95rem; color:var(--soft); margin:0;}
  .name{font-size:2.2rem; font-weight:800; letter-spacing:-.02em; margin:4px 0 2px; word-break:break-word;}
  .user{color:var(--soft); font-weight:600; margin:0 0 22px;}
  .what{font-size:1.05rem; line-height:1.55; margin:0 0 28px; max-width:56ch;}
  .facts{display:grid; grid-template-columns:repeat(3, minmax(0,1fr)); gap:14px; border-top:1px solid var(--line); padding-top:20px;}
  .facts b{display:block; font-size:1.05rem;} .facts span{font-size:.75rem; font-weight:700; letter-spacing:.08em; text-transform:uppercase; color:var(--soft);}
  .verified{display:inline-flex; align-items:center; gap:6px; margin-top:26px; font-size:.85rem; font-weight:600; color:var(--ok);}
  .verified svg{width:16px; height:16px;}
  .foot{max-width:760px; width:100%; display:flex; flex-wrap:wrap; gap:10px 18px; justify-content:space-between; margin-top:18px; font-size:.88rem; color:var(--soft);}
  .foot a{color:var(--brand); font-weight:600; text-decoration:none;} .foot a:hover{text-decoration:underline;}
  @media (prefers-color-scheme: dark){ .foot{color:#A1A1AA;} .foot a{color:#A5B4FC;} }
  .mono{font-family:ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;}
  @media (max-width:560px){ .cert{padding:36px 22px;} h1{font-size:1.6rem;} .name{font-size:1.7rem;} .facts{grid-template-columns:minmax(0,1fr);} }
  @media print{ body{background:#fff; padding:0;} .cert{box-shadow:none;} .foot{display:none;} }
</style>
</head>
<body>
${body}
</body>
</html>`;
  return new Response(html, { status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-cache" } });
}

export async function onRequest(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const id = url.pathname.split("/").filter(Boolean)[1] || "";
  const c = env.DB && /^[A-Za-z0-9]{6,40}$/.test(id) ? await certById(env.DB, id) : null;
  if (!c) {
    return page({
      title: "Certificate not found · " + SITE, desc: "This certificate doesn't exist, or its owner deleted their account.", url: url.href, status: 404, noindex: true,
      body: `<main class="cert"><div class="brand"><img src="/favicon.svg" alt=""><span>stack<em>wise</em></span></div><p class="kicker">Certificate</p><h1>Not found</h1><p class="what">There is no certificate with this ID. It may have been typed wrong, or its owner deleted their account.</p></main>
<div class="foot"><a href="/">Learn DevOps on Stackwise</a></div>`,
    });
  }
  const shown = c.name || c.username;
  const canonical = url.origin + "/cert/" + c.id;
  const issued = day(c.issued_at);
  const title = `${shown}: ${c.topic} certificate · ${SITE}`;
  const desc = `${shown} passed the ${SITE} ${c.topic} certificate test with ${c.score} out of ${c.total} on ${issued}.`;
  return page({
    title, desc, url: canonical,
    body: `<main class="cert">
  <div class="brand"><img src="/favicon.svg" alt=""><span>stack<em>wise</em></span></div>
  <p class="kicker">Certificate of achievement</p>
  <h1>${esc(c.topic)}</h1>
  <p class="who">This certifies that</p>
  <p class="name">${esc(shown)}</p>
  <p class="user">@${esc(c.username)}</p>
  <p class="what">passed the ${SITE} ${esc(c.topic)} certificate test: ${c.total} questions drawn at random and graded on the server, with 15 minutes to finish.</p>
  <div class="facts">
    <div><span>Score</span><b>${c.score} / ${c.total}</b></div>
    <div><span>Issued</span><b>${esc(issued)}</b></div>
    <div><span>Certificate ID</span><b class="mono">${esc(c.id)}</b></div>
  </div>
  <p class="verified"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>Verified: this page is read from ${SITE}'s records</p>
</main>
<div class="foot"><span>Check it any time at <span class="mono">${esc(url.host)}/cert/${esc(c.id)}</span></span><a href="/">Learn DevOps on Stackwise</a></div>`,
  });
}
