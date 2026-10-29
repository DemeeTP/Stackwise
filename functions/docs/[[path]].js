// /docs/<topic>/<n>: the normal page, but with that chapter's title, description, preview tags, canonical
// link and text already in the HTML, so search engines (and link previews) see the real chapter.
// The text comes from the same file the page loads (/assets/docs.<hash>.json, written by the build).
// Chapters other than the free one are behind sign-up for people, so they're marked up the way Google
// documents for content behind a registration wall (isAccessibleForFree + cssSelector).
import { DOCS_ASSET, DOCS_INDEX } from "../../lib/docs_asset.js";
// v185: the whole site is open to everyone for now (DP_OPEN_TO_ALL in dev/v2/js/21_gate.js). Keep the two in step.
const OPEN_TO_ALL = true;

const SITE_NAME = "Stackwise";
const TOPICS = {};
for (const t of Object.keys(DOCS_INDEX)) TOPICS[t.toLowerCase()] = t;
let docsCache = null;

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const plain = (html) => String(html).replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/\s+/g, " ").trim();

export async function onRequest(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const shell = await env.ASSETS.fetch(new URL("/", url));
  if (request.method !== "GET" || !shell.ok) return shell;
  const parts = url.pathname.split("/").filter(Boolean);           // ["docs", "linux", "3"]
  const topic = TOPICS[(parts[1] || "").toLowerCase()];
  if (!topic) return shell;
  const idx = Math.max(1, parseInt(parts[2] || "1", 10) || 1) - 1;
  const ch = DOCS_INDEX[topic][idx];
  if (!ch) return shell;
  try {
    if (!docsCache || docsCache.asset !== DOCS_ASSET) {
      const r = await env.ASSETS.fetch(new URL(DOCS_ASSET, url));
      if (!r.ok) return shell;
      docsCache = { asset: DOCS_ASSET, map: await r.json() };
    }
  } catch (e) { return shell; }
  const html = String(docsCache.map[ch.id] || "").replace(/\{\{DIAG:[A-Z_]+\}\}/g, "");
  const lead = (html.match(/<p class="learn-lead">([\s\S]*?)<\/p>/) || [])[1] || html;
  let desc = plain(lead);
  if (desc.length > 158) desc = desc.slice(0, 155).replace(/\s+\S*$/, "") + "...";
  const canonical = url.origin + "/docs/" + topic.toLowerCase() + "/" + (idx + 1);
  const title = ch.title + " · " + topic + " Docs · " + SITE_NAME;
  const free = OPEN_TO_ALL || (topic === "Linux" && idx === 0);
  const ld = {
    "@context": "https://schema.org", "@type": "Article", headline: ch.title, description: desc, url: canonical,
    isAccessibleForFree: free, publisher: { "@type": "Organization", name: SITE_NAME },
    ...(free ? {} : { hasPart: { "@type": "WebPageElement", isAccessibleForFree: false, cssSelector: ".learn-gated" } }),
  };
  const meta = (attr, name) => ({ element(e) { e.setAttribute("content", attr === "desc" ? desc : attr === "title" ? ch.title + " · " + SITE_NAME : canonical); } });
  return new HTMLRewriter()
    .on("title", { element(e) { e.setInnerContent(title); } })
    .on('meta[name="description"]', meta("desc"))
    .on('meta[property="og:title"]', meta("title"))
    .on('meta[property="og:description"]', meta("desc"))
    .on('meta[property="og:url"]', meta("url"))
    .on("head", { element(e) { e.append('<link rel="canonical" href="' + esc(canonical) + '">\n<script type="application/ld+json">' + JSON.stringify(ld).replace(/</g, "\\u003c") + "</script>\n", { html: true }); } })
    .on("#learnContent", { element(e) { e.setInnerContent('<article class="learn-prerender' + (free ? "" : " learn-gated") + '"><h1>' + esc(ch.title) + "</h1>" + html + "</article>", { html: true }); } })
    .transform(shell);
}
