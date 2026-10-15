// v178: title and description for each page URL, put into the HTML on the server (by _middleware.js) so link
// previews (Slack, WhatsApp, LinkedIn, Discord, X) and search engines see the real page, not the home page.
// /docs/<topic>/<n> is done by functions/docs with the chapter's own text. Private pages get noindex.
import { DOCS_INDEX } from "./docs_asset.js";

const SITE = "Stackwise";
const TOPICS = Object.keys(DOCS_INDEX);          // Linux, Python, Networking, Git, Docker, Kubernetes, Cloud, DevOps
const LIST = "Linux, Python, networking, Git, Docker, Kubernetes, cloud and DevOps";

const PAGES = {
  "/cheat-sheets": { title: "DevOps cheat sheets", desc: `One-page cheat sheets for ${LIST}. The commands and ideas you use most, easy to scan.` },
  "/sources": { title: "Free DevOps courses", desc: `Free video courses for ${LIST}, from YouTube, Udemy and GitHub, sorted by topic and level, with short tests after the videos.` },
  "/exam": { title: "DevOps practice exam", desc: "A 20-minute mixed test across the whole site. Every mistake comes with the reason and a link to the part of the video that explains it." },
  "/challenges": { title: "Hands-on DevOps challenges", desc: `Find and fix real problems in a terminal in your browser: 12 missions each for ${LIST}.` },
  "/interview": { title: "DevOps interview questions", desc: `80 questions that come up in real DevOps interviews, across ${LIST}, with the kind of answer that lands.` },
  "/certificates": { title: "DevOps certificates", desc: `Free certificates for ${LIST}: pass a 10-question test graded on the server and get a public page you can share or add to LinkedIn.` },
  "/essay": { title: "Essay practice", desc: "Write a 200 to 250 word essay and get scored feedback on content, organisation, vocabulary and grammar." },
  "/help": { title: "Help center", desc: "Answers to the questions people ask most about Stackwise: accounts, progress and XP, videos and tests, reviews and profiles." },
  "/privacy": { title: "Privacy Policy", desc: "What Stackwise collects, why, who can see it and how to delete it." },
  "/terms": { title: "Terms of Use", desc: "The rules for using Stackwise." },
  "/cookies": { title: "Cookie Policy", desc: "The one cookie Stackwise uses and what it's for." },
};
for (const t of TOPICS) {
  PAGES["/cheat-sheets/" + t.toLowerCase()] = { title: `${t} cheat sheet`, desc: `${t} cheat sheet: the commands and ideas you use most, on one page. Free, with the full ${t} Docs one click away.` };
  PAGES["/challenges/" + t.toLowerCase()] = { title: `${t} challenges`, desc: `12 hands-on ${t} missions in a terminal in your browser. Find the answer or fix what's broken, with a new set any time.` };
}
const PRIVATE = ["/profile", "/settings", "/notes", "/admin", "/signin"];

// {title, desc, canonical} for a public page, {noindex: true} for a private one, or null to leave the page as it is.
export function pageMeta(pathname) {
  let p = pathname.toLowerCase().replace(/\/+$/, "") || "/";
  if (PRIVATE.some((x) => p === x || p.startsWith(x + "/"))) return { noindex: true };
  const m = PAGES[p];
  if (!m) return null;
  return { title: m.title + " · " + SITE, desc: m.desc, path: p };
}
