// v183: certificate tests. The questions and answers live only here on the server (lib/cert_bank.js, built from
// dev/learn/cert_bank.py); the page gets the questions with shuffled options and never the answers.
// Rules: CERT_RULES.perTest questions, CERT_RULES.pass right to pass, CERT_RULES.minutes to finish, and one attempt
// per topic every CERT_RULES.retryHours (an attempt that is started and abandoned counts, so nobody can peek and retry).
import { CERT_BANK, CERT_RULES } from "./cert_bank.js";
import { json, error, now } from "./util.js";

export const CERT_TOPICS = Object.keys(CERT_BANK);
const WINDOW = CERT_RULES.minutes * 60000;
const GRACE = 60000;                                  // a slow network on submit shouldn't fail an honest test
const RETRY = CERT_RULES.retryHours * 3600000;
const ID_CHARS = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";   // no 0/O or 1/I, so an id read aloud or typed works

export function certId() {
  const a = new Uint8Array(12);
  crypto.getRandomValues(a);
  let s = "";
  for (const b of a) s += ID_CHARS[b % ID_CHARS.length];
  return s;
}

function shuffled(n) {
  const a = Array.from({ length: n }, (_, i) => i);
  const r = new Uint32Array(n);
  crypto.getRandomValues(r);
  for (let i = n - 1; i > 0; i--) { const j = r[i] % (i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

const missingTable = (e) => /no such table/i.test(String(e && e.message));
const notSetUp = () => error(503, "Certificates aren't switched on yet. The site owner needs to run the v183 database step.");

function questionsFor(topic, plan) {
  const bank = CERT_BANK[topic];
  return plan.map(([qi, perm]) => ({ q: bank[qi].q, o: perm.map((i) => bank[qi].o[i]) }));
}

// GET /api/certs: what this person has, and when each topic can be tried next.
export async function certsOverview(db, me) {
  try {
    const t = now();
    const [certs, atts] = await db.batch([
      db.prepare("SELECT id, topic, score, total, issued_at FROM certificates WHERE user_id = ? ORDER BY issued_at").bind(me.id),
      db.prepare("SELECT topic, started_at, submitted_at FROM cert_attempts WHERE user_id = ? AND started_at > ? ORDER BY started_at DESC").bind(me.id, t - RETRY),
    ]);
    const topics = {};
    for (const a of atts.results || []) {
      if (topics[a.topic]) continue;
      const open = !a.submitted_at && t - a.started_at < WINDOW;
      topics[a.topic] = open ? { open: true, endsAt: a.started_at + WINDOW } : { nextAt: a.started_at + RETRY };
    }
    return json({ certs: certs.results || [], topics, rules: CERT_RULES, all: CERT_TOPICS });
  } catch (e) {
    if (missingTable(e)) return notSetUp();
    throw e;
  }
}

// POST /api/certs/start {topic}: a new test, or the one already running for this topic.
export async function certStart(db, me, body) {
  const topic = String(body.topic || "");
  if (!CERT_BANK[topic]) return error(400, "Unknown topic");
  try {
    const t = now();
    const has = await db.prepare("SELECT id FROM certificates WHERE user_id = ? AND topic = ?").bind(me.id, topic).first();
    if (has) return json({ error: "You already have this certificate.", certId: has.id }, 409);
    const last = await db.prepare("SELECT id, questions, started_at, submitted_at FROM cert_attempts WHERE user_id = ? AND topic = ? ORDER BY started_at DESC LIMIT 1").bind(me.id, topic).first();
    if (last && !last.submitted_at && t - last.started_at < WINDOW) {
      return json({ attempt: last.id, topic, endsAt: last.started_at + WINDOW, questions: questionsFor(topic, JSON.parse(last.questions)) });
    }
    if (last && t - last.started_at < RETRY) return json({ error: "You can try this one again later.", nextAt: last.started_at + RETRY }, 429);
    const bank = CERT_BANK[topic];
    const plan = shuffled(bank.length).slice(0, CERT_RULES.perTest).map((qi) => [qi, shuffled(4)]);
    const id = certId() + certId();
    await db.prepare("INSERT INTO cert_attempts (id, user_id, topic, questions, started_at) VALUES (?, ?, ?, ?, ?)").bind(id, me.id, topic, JSON.stringify(plan), t).run();
    return json({ attempt: id, topic, endsAt: t + WINDOW, questions: questionsFor(topic, plan) });
  } catch (e) {
    if (missingTable(e)) return notSetUp();
    throw e;
  }
}

// POST /api/certs/submit {attempt, answers: [option index shown, or null]}: grade it once; a pass issues the certificate.
// Only right/wrong per question comes back (with the chapter to read), never the right answers.
export async function certSubmit(db, me, body) {
  try {
    const t = now();
    const att = await db.prepare("SELECT id, topic, questions, started_at, submitted_at FROM cert_attempts WHERE id = ? AND user_id = ?").bind(String(body.attempt || ""), me.id).first();
    if (!att) return error(404, "That test wasn't found.");
    if (att.submitted_at) return error(409, "This test was already handed in.");
    const late = t - att.started_at > WINDOW + GRACE;
    const bank = CERT_BANK[att.topic];
    const plan = JSON.parse(att.questions);
    const answers = Array.isArray(body.answers) ? body.answers : [];
    let score = 0;
    const review = plan.map(([qi, perm], i) => {
      const pick = answers[i];
      const ok = !late && Number.isInteger(pick) && pick >= 0 && pick < 4 && perm[pick] === bank[qi].a;
      if (ok) score++;
      return { ok, ch: bank[qi].ch };
    });
    const done = await db.prepare("UPDATE cert_attempts SET submitted_at = ?, score = ? WHERE id = ? AND submitted_at IS NULL").bind(t, score, att.id).run();
    if (!done.meta || done.meta.changes !== 1) return error(409, "This test was already handed in.");
    const passed = score >= CERT_RULES.pass;
    let cert = null;
    if (passed) {
      await db.prepare("INSERT OR IGNORE INTO certificates (id, user_id, topic, score, total, issued_at) VALUES (?, ?, ?, ?, ?, ?)")
        .bind(certId(), me.id, att.topic, score, plan.length, t).run();
      cert = await db.prepare("SELECT id, topic, score, total, issued_at FROM certificates WHERE user_id = ? AND topic = ?").bind(me.id, att.topic).first();
    }
    return json({ topic: att.topic, score, total: plan.length, pass: CERT_RULES.pass, passed, late, cert, review, nextAt: passed ? null : att.started_at + RETRY });
  } catch (e) {
    if (missingTable(e)) return notSetUp();
    throw e;
  }
}

// For the public page and profiles.
export async function certById(db, id) {
  try {
    return await db.prepare("SELECT c.id, c.topic, c.score, c.total, c.issued_at, u.username, u.name FROM certificates c JOIN users u ON u.id = c.user_id WHERE c.id = ?")
      .bind(String(id || "").toUpperCase().slice(0, 40)).first();
  } catch (e) {
    if (missingTable(e)) return null;
    throw e;
  }
}
