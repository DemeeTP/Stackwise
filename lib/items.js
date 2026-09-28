// Stable keys for library items (videos, courses, repos), shared by reviews on the server
// and the page. Keep in sync with dpItemKey() in the site's JavaScript.
export function itemKeyFromUrl(url) {
  const u = String(url || "").trim();
  let m = u.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([\w-]{11})/i);
  if (m) return "yt:" + m[1];
  m = u.match(/udemy\.com\/course\/([a-z0-9-]+)/i);
  if (m) return "udemy:" + m[1].toLowerCase();
  m = u.match(/github\.com\/([\w.-]+)\/([\w.-]+)/i);
  if (m) return "gh:" + (m[1] + "/" + m[2].replace(/\.git$/, "")).toLowerCase();
  return "";
}

let cache = { at: 0, keys: null };
// The set of item keys in the published library (bookmarks.json), cached for 5 minutes.
export async function libraryKeys(context) {
  if (cache.keys && Date.now() - cache.at < 300000) return cache.keys;
  const keys = new Set();
  try {
    const res = await context.env.ASSETS.fetch(new URL("/bookmarks.json", context.request.url));
    const data = await res.json();
    for (const it of (data.items || [])) { const k = itemKeyFromUrl(it.url); if (k) keys.add(k); }
  } catch (e) { /* no library: nothing can be reviewed */ }
  cache = { at: Date.now(), keys };
  return keys;
}
