// Shared helpers for the Pages Functions (sessions, cookies, JSON responses).

export const SESSION_COOKIE = "sid";
export const SESSION_DAYS = 30;

export function now() { return Date.now(); }

export function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...extraHeaders },
  });
}

export function error(status, message) { return json({ error: message }, status); }

export function readCookie(header, name) {
  for (const part of (header || "").split(";")) {
    const i = part.indexOf("=");
    if (i < 0) continue;
    if (part.slice(0, i).trim() === name) return decodeURIComponent(part.slice(i + 1).trim());
  }
  return "";
}

export function cookie(name, value, { maxAge, path = "/", httpOnly = true } = {}) {
  let c = `${name}=${encodeURIComponent(value)}; Path=${path}; Secure; SameSite=Lax`;
  if (httpOnly) c += "; HttpOnly";
  if (maxAge !== undefined) c += `; Max-Age=${maxAge}`;
  return c;
}

export function randomToken(bytes = 32) {
  const a = new Uint8Array(bytes);
  crypto.getRandomValues(a);
  return base64url(a);
}

export function base64url(bytes) {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export async function sha256(text) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return base64url(new Uint8Array(d));
}

// Only same-site paths are allowed as "come back here after signing in".
export function safeNext(next) {
  next = String(next || "/");
  if (!next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\") || next.length > 300) return "/";
  return next;
}

// Session lookup used by the middleware. Returns the user row or null.
export async function userFromRequest(request, env) {
  if (!env.DB) return null;
  const token = readCookie(request.headers.get("Cookie"), SESSION_COOKIE);
  if (!token || token.length > 100) return null;
  const hash = await sha256(token);
  const row = await env.DB.prepare(
    "SELECT u.*, s.expires_at AS session_expires FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ?"
  ).bind(hash).first();
  if (!row) return null;
  if (row.session_expires < now()) {
    await env.DB.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(hash).run();
    return null;
  }
  row.session_hash = hash;
  return row;
}

export async function createSession(env, userId) {
  const token = randomToken(32);
  const t = now();
  await env.DB.prepare("INSERT INTO sessions (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)")
    .bind(await sha256(token), userId, t, t + SESSION_DAYS * 86400000).run();
  // Housekeeping: drop this user's expired sessions.
  await env.DB.prepare("DELETE FROM sessions WHERE user_id = ? AND expires_at < ?").bind(userId, t).run();
  return cookie(SESSION_COOKIE, token, { maxAge: SESSION_DAYS * 86400 });
}

export function clearSessionCookie() { return cookie(SESSION_COOKIE, "", { maxAge: 0 }); }

export function isAdmin(env, user) {
  if (!user || !user.email) return false;
  const list = String(env.ADMIN_EMAILS || "").toLowerCase().split(/[\s,]+/).filter(Boolean);
  return list.includes(String(user.email).toLowerCase());
}

// Public view of a user row (never includes the email).
export function publicUser(u) {
  if (!u) return null;
  let summary = {};
  try { summary = JSON.parse(u.summary || "{}"); } catch (e) {}
  return {
    username: u.username, name: u.name || u.username, bio: u.bio || "", location: u.location || "",
    website: u.website || "", github: u.github || "", linkedin: u.linkedin || "",
    avatar: u.avatar || "", banner: u.banner || "pipeline", isPublic: !!u.is_public,
    summary, joined: u.created_at, lastActive: u.last_active,
  };
}

export function clampText(v, max) { return String(v == null ? "" : v).replace(/\u0000/g, "").trim().slice(0, max); }
