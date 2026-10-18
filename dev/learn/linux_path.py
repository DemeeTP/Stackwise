"""v184: the Linux command path (/linux). Puts the stages, command lessons, combinations, scenarios and
comparisons from lx_*.py together, checks every entry is complete, and turns the text into HTML.

Text fields are plain text: `code` becomes <code>, a blank line starts a new paragraph, lines starting with
"- " become a list. Nothing else is interpreted, so content can't break the page.

Outputs:
  build()  -> (full, index)
    full:  everything, written to public/assets/linux.<hash>.json and loaded when someone opens /linux
    index: the small part the page needs up front (names, one-liners, filters) for search and the reference grid
Examples marked lab=True are run for real in the practice lab (public/linux-lab/setup.sh) by
tests/smoke_linux_lab.js; their output comes from lx_lab_outputs.json, which that test checks and can rewrite
(node tests/smoke_linux_lab.js --update). The build fails if a lab example has no recorded output.
"""
import html as _html
import json
import os
import re

HERE = os.path.dirname(os.path.abspath(__file__))

LEVELS = {'beginner': 'Beginner essential', 'intermediate': 'Intermediate', 'advanced': 'Advanced', 'situational': 'Situational'}
MEMO = {'memorize': 'Memorize', 'lookup': 'Look up when needed'}
FREQ = {'daily': 'Daily', 'weekly': 'Regularly', 'occasional': 'Now and then'}
KIND = {'external': 'External program', 'builtin': 'Bash builtin', 'keyword': 'Bash keyword', 'both': 'Bash builtin and external program'}
AVAIL = {'core': 'On every standard install', 'common': 'Usually installed; may be missing on minimal images and containers', 'install': 'Install it first'}
PRIV = {'none': 'No sudo needed', 'some': 'Some uses need sudo', 'root': 'Needs root (sudo) for most uses'}
DANGER = {0: 'Read-only: safe to run', 1: 'Changes things: check before you run', 2: 'Destructive or disruptive: read the warning'}
CATS = {
    'basics': 'Shell basics', 'files': 'Files and folders', 'users': 'Users and permissions', 'security': 'Security',
    'process': 'Processes', 'services': 'Services and logs', 'packages': 'Packages', 'system': 'System info',
    'text': 'Text processing', 'network': 'Networking', 'remote': 'Remote access', 'storage': 'Storage and disks',
    'scripting': 'Scripting', 'perf': 'Performance', 'debug': 'Deep debugging',
}
USES = {
    'navigate': 'Getting around', 'inspect': 'Reading files', 'edit-files': 'Managing files', 'search': 'Finding things',
    'logs': 'Logs', 'disk': 'Disk space', 'permissions': 'Permissions', 'processes': 'Processes', 'services': 'Services',
    'net-debug': 'Network debugging', 'transfer': 'Copying between servers', 'perf': 'Performance', 'install': 'Installing software',
    'automation': 'Automation', 'security': 'Security', 'containers': 'Containers', 'help': 'Getting help',
}
CMD_FIELDS = ['id', 'stage', 'cat', 'level', 'memo', 'freq', 'kind', 'avail', 'priv', 'danger', 'use', 'what', 'why',
              'syntax', 'flags', 'args', 'ex', 'mistakes', 'related', 'scen', 'safety', 'task']


def md(text):
    """Plain text with `code`, paragraphs and "- " lists -> HTML."""
    out = []
    for block in re.split(r'\n\s*\n', str(text).strip()):
        lines = [l.rstrip() for l in block.strip().split('\n')]
        if all(l.lstrip().startswith('- ') for l in lines):
            out.append('<ul>' + ''.join('<li>' + inline(l.lstrip()[2:]) + '</li>' for l in lines) + '</ul>')
        else:
            out.append('<p>' + inline(' '.join(l.strip() for l in lines)) + '</p>')
    return ''.join(out)


def inline(text):
    parts = str(text).split('`')
    assert len(parts) % 2 == 1, 'unbalanced backticks in: ' + str(text)[:120]
    return ''.join(('<code>' + _html.escape(p, quote=False) + '</code>') if i % 2 else _html.escape(p, quote=False) for i, p in enumerate(parts))


def esc(t):
    return _html.escape(str(t), quote=False)


def _load():
    import lx_stages, lx_combos, lx_scenarios, lx_compare
    cmds = []
    for name in ['lx_cmd_basics', 'lx_cmd_files', 'lx_cmd_users', 'lx_cmd_procs', 'lx_cmd_text', 'lx_cmd_net',
                 'lx_cmd_storage', 'lx_cmd_bash', 'lx_cmd_devops', 'lx_cmd_adv']:
        cmds += __import__(name).CMDS
    return lx_stages.STAGES, cmds, lx_combos.COMBOS, lx_scenarios.SCENARIOS, lx_compare.COMPARE


def lab_outputs():
    p = os.path.join(HERE, 'lx_lab_outputs.json')
    return json.load(open(p, encoding='utf-8')) if os.path.isfile(p) else {}


def lab_commands():
    """Every command line run in the practice lab: [(where, cmd)]."""
    stages, cmds, combos, scens, comps = _load()
    out = []
    for c in cmds:
        for e in c['ex']:
            if len(e) > 4 and e[4] == 'lab':
                out.append(('command ' + c['id'], e[1]))
    for k in combos:
        if k.get('lab'):
            out.append(('combo ' + k['id'], k['cmd']))
    for st in stages:
        for g in st['guided']:
            if len(g) > 4 and g[4] == 'lab':
                out.append(('stage %d guided' % st['n'], g[1]))
    return out


def build(chapter_ids, mission_ids):
    stages, cmds, combos, scens, comps = _load()
    outs = lab_outputs()
    problems = []

    def need(cond, msg):
        if not cond:
            problems.append(msg)

    ids = [c['id'] for c in cmds]
    dup = sorted(set(i for i in ids if ids.count(i) > 1))
    need(not dup, 'duplicate command ids: ' + ', '.join(dup))
    known = set(ids)
    stage_ns = [s['n'] for s in stages]
    need(stage_ns == list(range(1, len(stages) + 1)), 'stages must be numbered 1..N')

    def lab_out(where, cmd):
        if cmd not in outs:
            problems.append(where + ': lab example has no recorded output (run node tests/smoke_linux_lab.js --update): ' + cmd)
            return ''
        return outs[cmd]

    # ---- commands ----
    C = []
    for c in cmds:
        w = 'command ' + c.get('id', '?')
        for f in CMD_FIELDS:
            need(f in c and c[f] not in (None, '', []), w + ': missing ' + f)
        if any(f not in c for f in CMD_FIELDS):
            continue
        need(c['stage'] in stage_ns, w + ': unknown stage')
        need(c['cat'] in CATS, w + ': unknown category ' + str(c['cat']))
        need(c['level'] in LEVELS, w + ': unknown level')
        need(c['memo'] in MEMO and c['freq'] in FREQ and c['kind'] in KIND and c['avail'] in AVAIL and c['priv'] in PRIV and c['danger'] in DANGER, w + ': bad classification')
        need(all(u in USES for u in c['use']), w + ': unknown use case in ' + str(c['use']))
        need(len(c['ex']) >= 2, w + ': needs at least 2 examples')
        need(len(c['flags']) >= 1 or c.get('noflags'), w + ': no flags explained')
        need(len(c['mistakes']) >= 1, w + ': no common mistakes')
        need(c['avail'] != 'install' or c.get('pkg'), w + ': says install but names no package')
        for r in c['related']:
            need(r in known, w + ': related command not found: ' + r)
        for d in c.get('docs', []):
            need(d in chapter_ids, w + ': unknown Docs chapter ' + d)
        exs = []
        for e in c['ex']:
            need(len(e) >= 4, w + ': example needs (title, cmd, output, note)')
            lab = len(e) > 4 and e[4] == 'lab'
            out = lab_out(w, e[1]) if lab else e[2]
            need(lab or e[2] is not None, w + ': example output missing (use "" for no output): ' + e[1])
            exs.append({'t': esc(e[0]), 'cmd': esc(e[1]), 'out': esc(out or ''), 'note': md(e[3]) if e[3] else '', 'lab': lab})
        C.append({
            'id': c['id'], 'stage': c['stage'], 'cat': c['cat'], 'level': c['level'], 'memo': c['memo'], 'freq': c['freq'],
            'kind': c['kind'], 'avail': c['avail'], 'pkg': c.get('pkg') or {}, 'priv': c['priv'], 'danger': c['danger'], 'use': c['use'],
            'what': md(c['what']), 'why': md(c['why']), 'syntax': [esc(x) for x in c['syntax']],
            'flags': [[esc(a), md(b)] for a, b in c['flags']], 'args': [[esc(a), md(b)] for a, b in c['args']],
            'ex': exs, 'mistakes': [[md(a), md(b)] for a, b in c['mistakes']], 'related': c['related'],
            'scen': [md(x) for x in c['scen']], 'safety': md(c['safety']), 'task': md(c['task']),
            'distro': md(c['distro']) if c.get('distro') else '', 'docs': c.get('docs', []),
            'one': c['one'] if 'one' in c else None,
        })
        need(bool(c.get('one')), w + ': missing one-liner (one)')

    # ---- combinations ----
    K = []
    kids = [k['id'] for k in combos]
    need(len(set(kids)) == len(kids), 'duplicate combo ids')
    for k in combos:
        w = 'combo ' + k['id']
        for f in ['id', 'title', 'stage', 'level', 'cmd', 'problem', 'why', 'steps', 'flow', 'alts', 'mistakes', 'scen', 'avoid', 'cmds']:
            need(k.get(f) not in (None, '', []), w + ': missing ' + f)
        need(k.get('lab') or k.get('out') is not None, w + ': missing output')
        for r in k.get('cmds', []):
            need(r in known, w + ': unknown command ' + r)
        out = lab_out(w, k['cmd']) if k.get('lab') else k.get('out', '')
        K.append({'id': k['id'], 'title': esc(k['title']), 'stage': k['stage'], 'level': k['level'], 'cmd': esc(k['cmd']),
                  'problem': md(k['problem']), 'why': md(k['why']), 'steps': [[esc(a), md(b)] for a, b in k['steps']],
                  'flow': md(k['flow']), 'out': esc(out or ''), 'outNote': md(k['outNote']) if k.get('outNote') else '', 'lab': bool(k.get('lab')),
                  'alts': [md(x) for x in k['alts']], 'mistakes': [[md(a), md(b)] for a, b in k['mistakes']],
                  'scen': md(k['scen']), 'avoid': md(k['avoid']), 'cmds': k['cmds']})

    # ---- scenarios ----
    S = []
    for sc in scens:
        w = 'scenario ' + sc['id']
        for f in ['id', 'title', 'stage', 'symptoms', 'evidence', 'cmds', 'causes', 'fix', 'verify', 'prevent']:
            need(sc.get(f) not in (None, '', []), w + ': missing ' + f)
        need(len(sc.get('causes', [])) >= 2, w + ': give more than one possible cause')
        for cm in sc.get('cmds', []):
            need(len(cm) == 3, w + ': each command needs (cmd, why, how to read it)')
        for r in sc.get('uses', []):
            need(r in known, w + ': unknown command ' + r)
        for d in sc.get('docs', []):
            need(d in chapter_ids, w + ': unknown Docs chapter ' + d)
        S.append({'id': sc['id'], 'title': esc(sc['title']), 'stage': sc['stage'], 'symptoms': md(sc['symptoms']), 'evidence': md(sc['evidence']),
                  'cmds': [[esc(a), md(b), md(c)] for a, b, c in sc['cmds']], 'causes': [[md(a), md(b)] for a, b in sc['causes']],
                  'fix': md(sc['fix']), 'verify': md(sc['verify']), 'prevent': md(sc['prevent']), 'uses': sc.get('uses', []),
                  'docs': sc.get('docs', []), 'safety': md(sc['safety']) if sc.get('safety') else ''})

    # ---- comparisons ----
    P = []
    for cp in comps:
        w = 'compare ' + cp['id']
        for i in cp['items']:
            need(i in known, w + ': unknown command ' + i)
        for row in cp['rows']:
            need(len(row[1]) == len(cp['items']), w + ': row "' + row[0] + '" needs one cell per command')
        need(len(cp.get('choose', [])) == len(cp['items']), w + ': say when to choose each one')
        P.append({'id': cp['id'], 'title': esc(cp['title']), 'items': cp['items'], 'rows': [[esc(a), [md(x) for x in b]] for a, b in cp['rows']],
                  'choose': [[a, md(b)] for a, b in cp['choose']], 'note': md(cp['note']) if cp.get('note') else ''})

    # ---- stages ----
    T = []
    for st in stages:
        w = 'stage %d' % st['n']
        for f in ['n', 'id', 'title', 'level', 'summary', 'objectives', 'lessons', 'order', 'guided', 'exercises', 'mini', 'trouble', 'final', 'checklist', 'env']:
            need(st.get(f) not in (None, '', []), w + ': missing ' + f)
        for o in st.get('order', []):
            kind, _, ref = o.partition(':')
            if kind == 'c':
                need(ref in known, w + ': order names unknown command ' + ref)
            elif kind == 'k':
                need(ref in kids, w + ': order names unknown combo ' + ref)
            elif kind == 'l':
                need(ref.isdigit() and int(ref) < len(st['lessons']), w + ': order names unknown lesson ' + ref)
            elif kind == 's':
                need(ref in [x['id'] for x in scens], w + ': order names unknown scenario ' + ref)
            else:
                problems.append(w + ': bad order entry ' + o)
        for d in st.get('docs', []):
            need(d in chapter_ids, w + ': unknown Docs chapter ' + d)
        for m in st.get('missions', []):
            need(m in mission_ids, w + ': unknown challenge ' + m)
        stage_cmds = [c['id'] for c in cmds if c['stage'] == st['n']]
        listed = [o[2:] for o in st.get('order', []) if o.startswith('c:')]
        for cid in stage_cmds:
            need(cid in listed, w + ': command ' + cid + ' belongs to this stage but is not in its lesson order')
        guided = []
        for g in st['guided']:
            need(len(g) >= 4, w + ': guided example needs (title, cmd, output, note)')
            lab = len(g) > 4 and g[4] == 'lab'
            guided.append([esc(g[0]), esc(g[1]), esc(lab_out(w + ' guided', g[1]) if lab else g[2]), md(g[3]), lab])
        T.append({'n': st['n'], 'id': st['id'], 'title': esc(st['title']), 'level': st['level'], 'summary': md(st['summary']),
                  'objectives': [inline(x) for x in st['objectives']], 'lessons': [[esc(a), md(b)] for a, b in st['lessons']],
                  'order': st['order'], 'guided': guided,
                  'exercises': [md(x) for x in st['exercises']], 'mini': [esc(st['mini'][0]), md(st['mini'][1])],
                  'trouble': [esc(st['trouble'][0]), md(st['trouble'][1]), md(st['trouble'][2])],
                  'final': [esc(st['final'][0]), md(st['final'][1])], 'checklist': [inline(x) for x in st['checklist']],
                  'env': md(st['env']), 'docs': st.get('docs', []), 'missions': st.get('missions', []),
                  'links': [[esc(a), b] for a, b in st.get('links', [])]})

    placed = set(o for st in stages for o in st.get('order', []))
    for k in combos:
        need('k:' + k['id'] in placed, 'combo ' + k['id'] + ' is not in any stage\'s lesson order')
    for sc in scens:
        need('s:' + sc['id'] in placed, 'scenario ' + sc['id'] + ' is not in any stage\'s lesson order')
    unused = sorted(set(outs) - set(cmd for _, cmd in lab_commands()))
    need(not unused, 'lx_lab_outputs.json has outputs nobody uses (run the lab test with --update): ' + '; '.join(unused[:3]))
    assert not problems, 'Linux path content problems:\n  ' + '\n  '.join(problems[:60])

    full = {'stages': T, 'cmds': C, 'combos': K, 'scenarios': S, 'compare': P,
            'meta': {'levels': LEVELS, 'memo': MEMO, 'freq': FREQ, 'kind': KIND, 'avail': AVAIL, 'priv': PRIV,
                     'danger': {str(k): v for k, v in DANGER.items()}, 'cats': CATS, 'uses': USES}}
    index = {
        'stages': [[s['n'], s['title'], s['level']] for s in stages],
        'cmds': [[c['id'], c['one'], c['stage'], c['cat'], c['level'], c['memo'], c['freq'], c['use'], c['danger']] for c in cmds],
        'combos': [[k['id'], k['title'], k['stage']] for k in combos],
        'scenarios': [[s['id'], s['title'], s['stage']] for s in scens],
        'compare': [[p['id'], p['title']] for p in comps],
        'cats': CATS, 'uses': USES, 'levels': LEVELS,
    }
    return full, index
