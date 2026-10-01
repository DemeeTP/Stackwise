// Where people come from and what they use, for the owner dashboard.
// Location is Cloudflare's approximate country/city for the request; the IP address itself is never stored.

export function parseUA(ua) {
  ua = String(ua || "");
  const bot = /bot|crawl|spider|slurp|preview|facebookexternalhit|discord|telegram|whatsapp|curl|wget|python-requests|headless/i.test(ua);
  const device = /iPad|Tablet|Android(?!.*Mobile)/i.test(ua) ? "tablet" : /Mobi|iPhone|Android/i.test(ua) ? "mobile" : "desktop";
  const browser = /Edg\//.test(ua) ? "Edge" : /OPR\/|Opera/.test(ua) ? "Opera" : /SamsungBrowser/.test(ua) ? "Samsung Internet"
    : /Firefox\//.test(ua) ? "Firefox" : /Chrome\/|CriOS/.test(ua) ? "Chrome" : /Safari\//.test(ua) ? "Safari" : ua ? "Other" : "";
  const os = /Windows NT/.test(ua) ? "Windows" : /iPhone|iPad|iPod/.test(ua) ? "iOS" : /Mac OS X/.test(ua) ? "macOS"
    : /Android/.test(ua) ? "Android" : /CrOS/.test(ua) ? "ChromeOS" : /Linux/.test(ua) ? "Linux" : ua ? "Other" : "";
  return { bot, device, browser, os };
}

export function clientInfo(request) {
  const cf = request.cf || {};
  const ua = parseUA(request.headers.get("User-Agent"));
  const clip = (v, n) => String(v || "").slice(0, n);
  return {
    country: clip(cf.country || request.headers.get("CF-IPCountry") || "", 2).toUpperCase().replace(/^XX$|^T1$/, ""),
    region: clip(cf.region, 60), city: clip(cf.city, 60), tz: clip(cf.timezone, 60),
    ...ua,
  };
}

// The page stores where a visitor first came from in a small first-party cookie (dp_src)
// so it can be kept with the account if they sign up.
export function sourceFromCookie(request) {
  const raw = (request.headers.get("Cookie") || "").split(";").map((s) => s.trim()).find((s) => s.startsWith("dp_src="));
  if (!raw) return { ref: "", landing: "" };
  try {
    const v = JSON.parse(decodeURIComponent(raw.slice(7)));
    return { ref: String(v.r || "").slice(0, 120), landing: String(v.l || "").slice(0, 200) };
  } catch (e) { return { ref: "", landing: "" }; }
}

export async function recordSignup(env, request, userId, provider) {
  if (!env.DB || !userId) return;
  const c = clientInfo(request), src = sourceFromCookie(request), t = Date.now();
  try {
    await env.DB.prepare(
      "INSERT INTO user_meta (user_id, signup_country, signup_region, signup_city, signup_tz, signup_device, signup_browser, signup_os, signup_ref, signup_landing, signup_provider, " +
      "last_country, last_city, last_device, last_browser, last_os, last_seen, visits) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1) " +
      "ON CONFLICT(user_id) DO NOTHING"
    ).bind(userId, c.country, c.region, c.city, c.tz, c.device, c.browser, c.os, src.ref || "direct", src.landing, provider,
      c.country, c.city, c.device, c.browser, c.os, t).run();
  } catch (e) { /* table not created yet: skip quietly */ }
}

// Called at most every 5 minutes per user (same moment "last active" is written).
export async function touchUser(env, request, userId) {
  if (!env.DB || !userId) return;
  const c = clientInfo(request), t = Date.now();
  try {
    await env.DB.prepare(
      "INSERT INTO user_meta (user_id, last_country, last_city, last_device, last_browser, last_os, last_seen, visits) VALUES (?, ?, ?, ?, ?, ?, ?, 1) " +
      "ON CONFLICT(user_id) DO UPDATE SET last_country = excluded.last_country, last_city = excluded.last_city, last_device = excluded.last_device, " +
      "last_browser = excluded.last_browser, last_os = excluded.last_os, visits = visits + CASE WHEN ? - COALESCE(last_seen, 0) > 1800000 THEN 1 ELSE 0 END, last_seen = excluded.last_seen"
    ).bind(userId, c.country, c.city, c.device, c.browser, c.os, t, t).run();
  } catch (e) {}
}

// Anonymous page-view counter: one row per day + page + country + source + device (no ids, no IPs).
const PAGES = new Set(["docs", "cheat-sheets", "sources", "watch", "exam", "essay", "challenges", "profile", "settings", "signin", "privacy",
  "cookies", "terms", "help", "admin", "notes", "u", "learn", "cheatsheets", "tools", "drills", "resources"]);
const TOPICS = new Set(["linux", "python", "networking", "git", "docker", "kubernetes", "cloud", "devops"]);

export async function countHit(env, request, body, signedIn) {
  const c = clientInfo(request);
  if (c.bot) return;
  let path = String(body.path || "/").split("?")[0].slice(0, 120);
  const parts = path.split("/").filter(Boolean).map((p) => p.toLowerCase());
  // Only the site's real pages are counted, so made-up paths can't fill "Top pages".
  if (parts.length && !PAGES.has(parts[0])) path = "/other";
  else if ((parts[0] === "docs" || parts[0] === "cheat-sheets") && TOPICS.has(parts[1])) path = "/" + parts[0] + "/" + parts[1];
  else path = "/" + (parts[0] || "");
  let ref = String(body.ref || "").toLowerCase();
  try { ref = ref ? new URL(ref).hostname.replace(/^www\./, "") : ""; } catch (e) { ref = ""; }
  const self = new URL(request.url).hostname;
  if (!ref || ref === self || ref.endsWith(".demee.cc") || ref === "localhost" || ref === "127.0.0.1") ref = "direct";
  if (!body.entry) ref = "internal";                     // only the first page of a visit says where it came from
  const day = new Date().toISOString().slice(0, 10);
  try {
    await env.DB.prepare(
      "INSERT INTO page_hits (day, path, country, ref, device, signed, n) VALUES (?, ?, ?, ?, ?, ?, 1) " +
      "ON CONFLICT(day, path, country, ref, device, signed) DO UPDATE SET n = n + 1"
    ).bind(day, path, c.country || "", ref.slice(0, 80), c.device, signedIn ? 1 : 0).run();
  } catch (e) {}
}
