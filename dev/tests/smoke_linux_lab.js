// Linux path (v184): every example marked 'lab' in dev/learn/lx_*.py is run for real in the practice lab
// (public/linux-lab/setup.sh), each in a fresh copy of the lab, and its output must match what the lesson shows
// (dev/learn/lx_lab_outputs.json). So the "exact output" a lesson promises is what the command really prints.
// No server or browser needed, only bash and the usual GNU tools.
//   node tests/smoke_linux_lab.js            check
//   node tests/smoke_linux_lab.js --update   rerun everything and rewrite the recorded outputs (read the diff!)
const { spawnSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const DEV = path.resolve(__dirname, '..');
const LEARN = path.join(DEV, 'learn');
const SETUP = path.join(DEV, '..', 'public', 'linux-lab', 'setup.sh');
const OUT = path.join(LEARN, 'lx_lab_outputs.json');
const update = process.argv.includes('--update');

if (spawnSync('bash', ['--version']).status !== 0) { console.log('SKIP - no bash here'); process.exit(0); }
const py = ['python3', 'python'].find((p) => spawnSync(p, ['--version']).status === 0);
const listed = spawnSync(py, ['-c', 'import json, linux_path; print(json.dumps(linux_path.lab_commands()))'], { cwd: LEARN, encoding: 'utf8' });
if (listed.status !== 0) { console.log('FAIL - could not read the lessons:\n' + listed.stderr); process.exit(1); }
const cmds = JSON.parse(listed.stdout);

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'lxlab-'));
const tpl = path.join(root, 'template');
const env = { PATH: process.env.PATH, HOME: root, LC_ALL: 'C.UTF-8', LANG: 'C.UTF-8', TZ: 'UTC', TERM: 'dumb' };
const fails = [];
const check = (n, c) => { if (!c) fails.push(n); console.log((c ? 'PASS' : 'FAIL') + ' - ' + n); };

// the setup script itself
let r = spawnSync('bash', [SETUP, tpl], { env, encoding: 'utf8' });
check('setup.sh creates the lab', r.status === 0 && fs.existsSync(path.join(tpl, 'logs', 'access.log')));
r = spawnSync('bash', [SETUP, tpl], { env, encoding: 'utf8' });
check('setup.sh refuses to touch a folder that already exists', r.status === 1 && /already exists/.test(r.stderr));
const lines = fs.readFileSync(path.join(tpl, 'logs', 'access.log'), 'utf8').trim().split('\n');
check('access.log has 300 requests', lines.length === 300);
const tpl2 = path.join(root, 'again');
spawnSync('bash', [SETUP, tpl2], { env, encoding: 'utf8' });
const same = ['logs/access.log', 'logs/app.log', 'data/users.csv'].every((f) => fs.readFileSync(path.join(tpl, f), 'utf8') === fs.readFileSync(path.join(tpl2, f), 'utf8'));
check('the lab is identical every time it is created', same);
check('setup.sh writes nothing outside the lab folder', fs.readdirSync(root).sort().join(',') === 'again,template');

const recorded = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : {};
const next = {};
let n = 0;
for (const [where, cmd] of cmds) {
  const dir = path.join(root, 'run' + (n++));
  spawnSync('cp', ['-a', tpl, dir]);
  const res = spawnSync('bash', ['-c', 'exec 2>&1\n' + cmd], { cwd: dir, env, encoding: 'utf8', timeout: 20000 });
  const got = (res.stdout || '').replace(/\n$/, '');
  next[cmd] = got;
  if (!update) check(where + ': ' + cmd.split('\n')[0] + (recorded[cmd] === undefined ? ' (no recorded output)' : recorded[cmd] !== got ? '\n   expected: ' + JSON.stringify(recorded[cmd]) + '\n   got:      ' + JSON.stringify(got) : ''), recorded[cmd] === got);
  spawnSync('rm', ['-rf', dir]);
}
spawnSync('rm', ['-rf', root]);
if (update) {
  const sorted = {}; Object.keys(next).sort().forEach((k) => { sorted[k] = next[k]; });
  fs.writeFileSync(OUT, JSON.stringify(sorted, null, 1) + '\n');
  console.log('wrote ' + Object.keys(next).length + ' outputs to ' + path.relative(DEV, OUT) + '; rebuild the site.');
} else {
  const unused = Object.keys(recorded).filter((k) => !(k in next));
  check('no recorded outputs left over from removed examples', unused.length === 0);
}
if (fails.length) { console.log('\nFAILURES:', fails.length); process.exit(1); }
console.log('\nAll checks passed.');
