# Turning on accounts (Google + GitHub sign-in) for study.demee.cc

The site works without any of this: visitors can use everything, and their progress stays in their browser. These steps switch on sign-in, synced progress, public reviews, profiles and friends. Do them in this order. It takes about 20 minutes.

You'll copy two "Client ID" and two "Client secret" values into Cloudflare. Keep the secrets to yourself: paste them only into Cloudflare, never into a chat, a file in the repo, or a message.

## 1. Create the database (Cloudflare D1)

1. Go to dash.cloudflare.com and sign in.
2. In the left menu open **Storage & Databases → D1 SQL Database**.
3. Click **Create** (or **Create database**). Name it `devops-study`, keep the default location, and click **Create**.
4. Open the new database and go to the **Console** tab.
5. Open `schema.sql` from the repo folder (`C:\Users\Deme\Projects\Devops-site\schema.sql`) in Notepad, select everything, copy it, paste it into the console, and click **Execute**. It's safe to run more than once.
6. Check the **Tables** tab: you should see users, identities, sessions, progress, reviews, review_votes, review_replies and friendships.

## 2. Connect the database to the site

1. Go to **Workers & Pages** and open your Pages project (the one serving study.demee.cc).
2. Open **Settings → Bindings** (on older dashboards: **Settings → Functions → D1 database bindings**).
3. Click **Add → D1 database**.
4. Variable name: `DB` (exactly, in capitals). Database: `devops-study`. Save.
5. If the page asks which environment, add it for **Production** (and Preview too if you use preview links).

## 3. GitHub sign-in

1. Go to github.com → your picture (top right) → **Settings** → **Developer settings** (bottom of the left menu) → **OAuth Apps** → **New OAuth App**.
2. Fill in:
   - Application name: `DevOps practice`
   - Homepage URL: `https://study.demee.cc`
   - Authorization callback URL: `https://study.demee.cc/auth/github/callback`
3. Click **Register application**.
4. Copy the **Client ID** (you'll paste it in step 5).
5. Click **Generate a new client secret** and copy it straight away (GitHub shows it only once).

## 4. Google sign-in

1. Go to console.cloud.google.com and sign in with your Google account.
2. Top bar: click the project picker → **New project**. Name: `DevOps practice`. Create, then make sure it's selected.
3. Left menu: **APIs & Services → OAuth consent screen** (newer console: **Google Auth Platform → Branding**). Click **Get started**.
   - App name: `DevOps practice`, User support email: your email.
   - Audience: **External**.
   - Contact email: your email. Agree and **Create**.
4. **Data access** (or **Scopes**): add `openid`, `.../auth/userinfo.email` and `.../auth/userinfo.profile`. These are the basic scopes, so Google doesn't need to review the app.
5. **Audience**: click **Publish app** so anyone with a Google account can sign in (while it says "Testing", only test users you list can).
6. **Clients** (or **Credentials → Create credentials → OAuth client ID**):
   - Application type: **Web application**, Name: `study.demee.cc`
   - Authorized JavaScript origins: `https://study.demee.cc`
   - Authorized redirect URIs: `https://study.demee.cc/auth/google/callback`
   - **Create**, then copy the **Client ID** and **Client secret**.

## 5. Put the keys into Cloudflare

In your Pages project: **Settings → Variables and Secrets** (older: **Settings → Environment variables**), Production:

| Name | Type | Value |
|---|---|---|
| `GOOGLE_CLIENT_ID` | Text | the Google Client ID |
| `GOOGLE_CLIENT_SECRET` | **Secret** (Encrypt) | the Google Client secret |
| `GITHUB_CLIENT_ID` | Text | the GitHub Client ID |
| `GITHUB_CLIENT_SECRET` | **Secret** (Encrypt) | the GitHub Client secret |
| `ADMIN_EMAILS` | Text | your email (lets you delete any review or reply) |

Then **delete** the old `SITE_USER` and `SITE_PASSWORD` variables: the site is public now.

## 6. Ship it

In Git Bash, in the site folder:

```
git ship "v121: accounts, reviews, profiles, friends, new cheat sheets"
```

Cloudflare builds in about a minute. New settings only apply to a new deployment, so if you changed variables after the last push, go to **Deployments → ⋯ → Retry deployment** on the latest one.

## 7. Check it works

1. Open https://study.demee.cc in a private window. It should open straight away, with a **Sign in** button top right.
2. Click **Sign in → Continue with Google**, pick your account, and you should come back signed in.
3. Settings → Account shows your name and email. Your old progress in that browser is now in your account.
4. Open any video → **Reviews** → post one. Open https://study.demee.cc/u/your-username in another browser: it shows.

If sign-in sends you back with "Sign-in isn't set up on the server yet", a variable or the `DB` binding is missing, or the site hasn't been redeployed since you added them. "Couldn't sign you in" usually means a redirect URL has a typo (it must match exactly, with https and no trailing slash).

## News in the bell (v140)

The bell in the top bar shows news you post from the dashboard (study.demee.cc/admin → **News for everyone**). It needs two tables. In Cloudflare → D1 → `devops-study` → **Console**, paste this and run it once:

```sql
CREATE TABLE IF NOT EXISTS news (id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, body TEXT NOT NULL DEFAULT '', link TEXT NOT NULL DEFAULT '', created_at INTEGER NOT NULL, author_id INTEGER);
CREATE INDEX IF NOT EXISTS idx_news_created ON news(created_at);
CREATE TABLE IF NOT EXISTS news_reads (user_id INTEGER NOT NULL, news_id INTEGER NOT NULL, PRIMARY KEY (user_id, news_id));
```

Links in a post can be a page on the site (`/docs/kubernetes/1`) or a full `https://` address. Everything personal (XP, level ups, achievements, likes, replies, friend requests) is a pop-up in the bottom-right corner instead, shown once.

## Dashboard origin, visitors and real watch tracking (v144)

Run this once in Cloudflare → D1 → `devops-study` → **Console**:

```sql
CREATE TABLE IF NOT EXISTS user_meta (user_id INTEGER PRIMARY KEY, signup_country TEXT, signup_region TEXT, signup_city TEXT, signup_tz TEXT, signup_device TEXT, signup_browser TEXT, signup_os TEXT, signup_ref TEXT, signup_landing TEXT, signup_provider TEXT, last_country TEXT, last_city TEXT, last_device TEXT, last_browser TEXT, last_os TEXT, last_seen INTEGER, visits INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS page_hits (day TEXT NOT NULL, path TEXT NOT NULL, country TEXT NOT NULL, ref TEXT NOT NULL, device TEXT NOT NULL, signed INTEGER NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (day, path, country, ref, device, signed));
CREATE TABLE IF NOT EXISTS watch_progress (user_id INTEGER NOT NULL, video_id TEXT NOT NULL, duration INTEGER NOT NULL DEFAULT 0, buckets TEXT NOT NULL DEFAULT '', watched_secs INTEGER NOT NULL DEFAULT 0, last_pos INTEGER NOT NULL DEFAULT 0, started_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, completed_at INTEGER, PRIMARY KEY (user_id, video_id));
```

- **user_meta**: where each person signed up from (country/city from Cloudflare, never the IP), device, browser, OS, the site that sent them and their first page, plus where they were last seen. People who joined before v144 get "last seen" data on their next visit.
- **page_hits**: anonymous daily page-view counts (page, country, source, device). No ids.
- **watch_progress**: what each person actually played of each YouTube video, in 10-second pieces. A video counts as watched at 90%, and the Watched button stays locked until then. Until this table exists, the site falls back to the old behaviour.

## Errors people hit (v169)

The dashboard's **Errors people hit** panel lists bugs real visitors run into in their browser (grouped by kind, with how often, which page and which browser). It needs one table. In Cloudflare → D1 → `devops-study` → **Console**, paste this and run it once:

```sql
CREATE TABLE IF NOT EXISTS client_errors (id INTEGER PRIMARY KEY AUTOINCREMENT, sig TEXT NOT NULL UNIQUE, message TEXT NOT NULL, source TEXT NOT NULL DEFAULT '', stack TEXT NOT NULL DEFAULT '', page TEXT NOT NULL DEFAULT '', browser TEXT NOT NULL DEFAULT '', os TEXT NOT NULL DEFAULT '', device TEXT NOT NULL DEFAULT '', signed INTEGER NOT NULL DEFAULT 0, count INTEGER NOT NULL DEFAULT 1, first_seen INTEGER NOT NULL, last_seen INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS idx_client_errors_last ON client_errors(last_seen);
```

- Only errors from the site's own code are sent. Browser extensions, YouTube's player and network blips are ignored, and each page load sends at most 5.
- No IP addresses or user ids are stored, just the browser, OS, device type and whether the person was signed in.
- Click **Fixed** once you've shipped a fix. If it happens again, it comes back.

## Certificates (v183)

Each topic gets a 10-question certificate test, graded on the server. A pass issues a certificate with a public page at `/cert/<id>`. It needs two tables. In Cloudflare → D1 → `devops-study` → **Console**, paste this and run it once:

```sql
CREATE TABLE IF NOT EXISTS cert_attempts (id TEXT PRIMARY KEY, user_id INTEGER NOT NULL, topic TEXT NOT NULL, questions TEXT NOT NULL, started_at INTEGER NOT NULL, submitted_at INTEGER, score INTEGER);
CREATE INDEX IF NOT EXISTS idx_cert_attempts_user ON cert_attempts(user_id, topic, started_at);
CREATE TABLE IF NOT EXISTS certificates (id TEXT PRIMARY KEY, user_id INTEGER NOT NULL, topic TEXT NOT NULL, score INTEGER NOT NULL, total INTEGER NOT NULL, issued_at INTEGER NOT NULL, UNIQUE (user_id, topic));
```

- **cert_attempts**: every test someone starts (which questions, in which order, when, and the score once handed in). It's how the once-a-day rule and the 15-minute limit are enforced.
- **certificates**: one row per person per topic they passed. The public page reads it every time, so deleting an account removes its certificates.
- Until the tables exist, the Certificates page says they aren't switched on yet. Nothing else is affected.
- The questions live only on the server (`lib/cert_bank.js`, built from `dev/learn/cert_bank.py`). The build fails if any of them ever appears in the page.
