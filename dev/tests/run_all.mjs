// Runs every smoke test one after another and prints a summary.
//   node tests/run_all.mjs            all suites (the local server must be running: npm run dev)
//   node tests/run_all.mjs v144 admin only suites whose file name contains one of the words
// Known flaky: smoke_v121_accounts (run "npm run dev -- --reset" first), smoke_mega_menu, the
// arrow-keys check in smoke_v2_practice. Re-run a failing suite once before digging in.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const want = process.argv.slice(2);
const files = fs.readdirSync(DIR).filter(f => /^(smoke_|solve_).*\.js$/.test(f) && (!want.length || want.some(w => f.includes(w)))).sort();
const results = [];
for (const f of files) {
  const t0 = Date.now();
  const r = spawnSync(process.execPath, ['--require', path.join(DIR, '_calm_motion.cjs'), path.join(DIR, f)], { encoding: 'utf8', timeout: 600000, cwd: DIR });
  const out = (r.stdout || '') + (r.stderr || '');
  const failed = r.status !== 0 || /^(FAIL|FAILURES)/m.test(out);
  results.push({ f, failed, secs: Math.round((Date.now() - t0) / 1000) });
  console.log((failed ? 'FAIL ' : 'ok   ') + f + ' (' + results.at(-1).secs + 's)');
  if (failed) console.log(out.split('\n').filter(l => /FAIL|Error|error/.test(l)).slice(0, 8).map(l => '     ' + l).join('\n'));
}
const bad = results.filter(r => r.failed);
console.log('\n' + (results.length - bad.length) + '/' + results.length + ' suites passed');
process.exit(bad.length ? 1 : 0);
