export async function onRequest(context) {
  const { request, env } = context;
  const user = env.SITE_USER;
  const pass = env.SITE_PASSWORD;

  if (!user || !pass) {
    return new Response("Site login is not configured yet.", { status: 503 });
  }

  const header = request.headers.get("Authorization") || "";
  if (header.startsWith("Basic ")) {
    const [givenUser, givenPass] = decodeBasic(header.slice(6));
    const userOk = await same(givenUser, user);
    const passOk = await same(givenPass ?? "", pass);
    if (givenPass !== null && userOk && passOk) {
      return context.next();
    }
  }

  return new Response("Login required.", {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="DevOps practice", charset="UTF-8"' },
  });
}

function decodeBasic(b64) {
  try {
    const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    const text = new TextDecoder().decode(bytes);
    const i = text.indexOf(":");
    return i === -1 ? ["", null] : [text.slice(0, i), text.slice(i + 1)];
  } catch (e) {
    return ["", null];
  }
}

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
