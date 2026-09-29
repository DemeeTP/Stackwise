// Runs the site locally with Cloudflare's own dev server (Pages + Functions + a local D1 database).
//
//   node api/local.mjs           copy the site into dev/.local-site, set up the database, start on http://127.0.0.1:8788
//   node api/local.mjs --sync    only copy the latest public/, functions/ and lib/ in (the running server picks them up)
//   node api/local.mjs --reset   delete the local database first (all test users and progress)
//
// Why a copy: wrangler needs a wrangler.toml next to the site, and a wrangler.toml in the repo root
// would be read by Cloudflare Pages as the real project config. So the local one lives in the
// ignored dev/.local-site folder instead. Local sign-in: /auth/dev?user=NAME&email=admin@example.test
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DEV = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ROOT = path.resolve(DEV, '..');
const BOX = path.join(DEV, '.local-site');
const WIN = process.platform === 'win32';
const WRANGLER = path.join(DEV, 'node_modules', '.bin', WIN ? 'wrangler.cmd' : 'wrangler');
const args = process.argv.slice(2);

if (!fs.existsSync(WRANGLER)) { console.error('wrangler is missing: run "npm install" in dev/ first.'); process.exit(1); }
fs.mkdirSync(BOX, { recursive: true });
for (const d of ['public', 'functions', 'lib']) {
  fs.rmSync(path.join(BOX, d), { recursive: true, force: true });
  fs.cpSync(path.join(ROOT, d), path.join(BOX, d), { recursive: true, filter: (p) => !/(desktop\.ini|Thumbs\.db)$/i.test(p) });
}
fs.copyFileSync(path.join(ROOT, 'schema.sql'), path.join(BOX, 'schema.sql'));
fs.copyFileSync(path.join(DEV, 'api', 'wrangler.local.example.toml'), path.join(BOX, 'wrangler.toml'));
// wrangler treats the nearest package.json as the project root, so the box needs its own (else it skips wrangler.toml).
fs.writeFileSync(path.join(BOX, 'package.json'), '{"name": "stackwise-local", "private": true}\n');
console.log('copied public/, functions/, lib/ and schema.sql into dev/.local-site');
if (args.includes('--sync')) process.exit(0);

if (args.includes('--reset')) { fs.rmSync(path.join(BOX, '.wrangler', 'state'), { recursive: true, force: true }); console.log('local database deleted'); }

const run = (a) => spawnSync(WRANGLER, a, { cwd: BOX, stdio: 'inherit', shell: WIN });
const r = run(['d1', 'execute', 'DB', '--local', '--file', 'schema.sql']);
if (r.status !== 0) { console.error('could not set up the local database'); process.exit(1); }

const srv = spawn(WRANGLER, ['pages', 'dev', '--port', '8788', '--ip', '127.0.0.1'], { cwd: BOX, stdio: 'inherit', shell: WIN });
srv.on('exit', (code) => process.exit(code ?? 0));
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => srv.kill(s));
