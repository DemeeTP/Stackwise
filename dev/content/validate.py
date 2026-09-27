"""Validate a video-test question file.  usage: python3 validate.py FILE.json"""
import json, sys, collections
V = json.load(open('/home/claude/work/tests_v1/videos.json'))
CATS = {'Linux', 'Python', 'Networking', 'Git', 'DevOps', 'HTML'}
errs = []
data = json.load(open(sys.argv[1]))
per = collections.Counter()
seen_q = set()
for i, q in enumerate(data):
    w = f"#{i} {q.get('id')}"
    for k in ('id', 'v', 't', 'ch', 'cat', 'q', 'a', 'why'):
        if k not in q: errs.append(f'{w}: missing {k}')
    v = q.get('v')
    if v not in V: errs.append(f'{w}: unknown video {v}'); continue
    per[v] += 1
    if q.get('cat') not in CATS: errs.append(f'{w}: bad cat {q.get("cat")}')
    t = q.get('t')
    if not isinstance(t, int) or t < 0 or t > V[v]['len']: errs.append(f'{w}: bad t {t}')
    chs = {c[0]: c[1] for c in V[v]['ch']}
    if V[v]['ch'] and t not in chs: errs.append(f'{w}: t={t} is not a chapter start of {v}')
    if q.get('type') == 'text':
        g = q.get('answerGroups')
        if not (isinstance(g, list) and g and all(isinstance(x, list) and x for x in g)): errs.append(f'{w}: text needs answerGroups')
        if 'opts' in q: errs.append(f'{w}: text question must not have opts')
    else:
        o = q.get('opts')
        if not (isinstance(o, list) and len(o) == 3 and all(isinstance(x, str) and x.strip() for x in o)): errs.append(f'{w}: mcq needs exactly 3 opts')
        elif len({x.strip().lower() for x in o + [q['a']]}) != 4: errs.append(f'{w}: options not distinct')
        if len(q.get('a', '')) > 90: errs.append(f'{w}: answer too long ({len(q["a"])})')
    key = q.get('q', '').strip().lower()
    if key in seen_q: errs.append(f'{w}: duplicate question text')
    seen_q.add(key)
    if len(q.get('why', '')) < 25: errs.append(f'{w}: why too short')
    if '<' in q.get('q', '') + q.get('a', '') + ''.join(q.get('opts', [])): errs.append(f'{w}: no HTML allowed in q/a/opts (use plain text)')
ids = [q.get('id') for q in data]
if len(ids) != len(set(ids)): errs.append('duplicate ids')
print('questions:', len(data), '| per video:', dict(per))
print('ERRORS' if errs else 'OK', len(errs))
for e in errs[:60]: print(' -', e)
sys.exit(1 if errs else 0)
