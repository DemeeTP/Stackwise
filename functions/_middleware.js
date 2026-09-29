// functions/_middleware.js
// Runs before every request. The site is public: nobody has to log in to read it.
// If the visitor has a session cookie from "Sign in with Google/GitHub", their account
// is looked up once here and handed to the /api and /auth functions.
//
// Settings (Cloudflare Pages > Settings):
//   Bindings:  DB  -> the D1 database (schema.sql)
//   Variables: GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET (secret),
//              GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET (secret),
//              ADMIN_EMAILS (your email; can delete any review or reply)

import { userFromRequest, now, cookie } from "../lib/util.js";
import { touchUser } from "../lib/meta.js";

export async function onRequest(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  context.data = context.data || {};

  // Old shared-password links: send them home and forget the old cookie.
  if (url.pathname === "/__login" || url.pathname === "/__logout" || url.pathname === "/__me") {
    return new Response(null, { status: 303, headers: { Location: "/", "Set-Cookie": cookie("site_session", "", { maxAge: 0 }), "Cache-Control": "no-store" } });
  }

  const needsUser = url.pathname.startsWith("/api/") || url.pathname.startsWith("/auth/");
  if (needsUser) {
    try {
      const user = await userFromRequest(request, env);
      context.data.user = user;
      // "Last active" is written at most every 5 minutes.
      if (user && now() - (user.last_active || 0) > 300000) {
        context.waitUntil(env.DB.prepare("UPDATE users SET last_active = ? WHERE id = ?").bind(now(), user.id).run());
        context.waitUntil(touchUser(env, request, user.id));
      }
    } catch (e) {
      context.data.user = null;
      context.data.dbError = true;
    }
  }

  const res = await context.next();
  const out = new Response(res.body, res);
  out.headers.set("X-Content-Type-Options", "nosniff");
  out.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  out.headers.set("X-Frame-Options", "SAMEORIGIN");
  out.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  if (url.protocol === "https:") out.headers.set("Strict-Transport-Security", "max-age=31536000");
  return out;
}
