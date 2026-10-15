"""v176 diagrams for the Python chapters (see dg.py and figures.py)."""
from dg import Diagram


def labels():
    d = Diagram('py-labels', 640, 230)
    rows = [('server', '"web-01"', 'str'), ('port', '8080', 'int'), ('load', '0.75', 'float'), ('healthy', 'True', 'bool')]
    d.text(90, 18, 'names', fs=12, bold=True)
    d.text(420, 18, 'values in memory', fs=12, bold=True)
    for i, (n, v, t) in enumerate(rows):
        y = 30 + i * 48
        a = d.box(20, y, 140, 36, n, k='hi', mono=True)
        b = d.box(340, y, 160, 36, v, mono=True)
        d.link(a, b)
        d.text(520, y + 23, t, fs=12, k='t2', anchor='start')
    return d.figure('Four names, server, port, load and healthy, each pointing at a value in memory, a str, an int, a float and a bool',
                    'A variable is a label tied to a value, not a box with a type. Point the same name at something else later and the label simply moves.')


def slicing():
    d = Diagram('py-slice', 640, 200)
    word = 'DEVOPS'
    x0, cw = 140, 60
    d.text(70, 46, 'index', fs=11, anchor='middle')
    d.text(70, 128, 'from end', fs=11, anchor='middle')
    for i, ch in enumerate(word):
        k = 'hi' if 1 <= i < 4 else ''
        d.box(x0 + i * cw, 60, cw - 6, 46, ch, k=k, fs=18, mono=True)
        d.text(x0 + i * cw + (cw - 6) / 2, 46, str(i), fs=12, k='tc')
        d.text(x0 + i * cw + (cw - 6) / 2, 128, str(i - 6), fs=12, k='tc')
    d.text(320, 166, 's[1:4]  ->  "EVO"     starts at 1, stops before 4', fs=13, k='ta tb')
    d.text(320, 190, 's[-1]  ->  "S"     s[:3]  ->  "DEV"     s[::-1]  ->  "SPOVED"', fs=12, k='tc')
    return d.figure('The string DEVOPS with positions 0 to 5 above and -6 to -1 below; the slice s[1:4] picks E, V and O',
                    'Count from 0 at the front or from -1 at the back. A slice includes its start and stops just before its end, so <code>s[1:4]</code> is three items.')


def function_call():
    d = Diagram('py-func', 680, 220)
    c = d.box(10, 84, 170, 52, 'disk_status(95)', 'the call', k='hi', mono=True, fs=12)
    d.group(250, 14, 260, 192, 'def disk_status(used, total=100)', fs=10)
    p = d.box(266, 42, 228, 42, 'used = 95  total = 100', 'parameters filled in', mono=True, fs=12)
    b = d.box(266, 102, 228, 42, 'percent = 95.0', 'the body runs', mono=True, fs=12)
    r = d.box(266, 162, 228, 36, 'return "full"', k='ok', mono=True, fs=12)
    d.link(p, b)
    d.link(b, r)
    d.arrow([(182, 100), (264, 64)], 'arguments', lx=212, ly=70)
    res = d.box(550, 140, 120, 52, '"full"', 'back to caller', k='ok', mono=True)
    d.arrow([(496, 180), (548, 168)])
    return d.figure('Calling disk_status(95) fills the parameters used=95 and total=100, runs the body, and return sends "full" back to the caller',
                    'Arguments go in, the body runs once, <code>return</code> hands one value back and ends the function. <code>total</code> wasn\'t passed, so its default was used.')


def scope():
    d = Diagram('py-scope', 640, 220)
    d.group(10, 10, 620, 200, 'global scope: the whole script')
    d.box(30, 44, 200, 40, 'LIMIT = 90', 'lives all along', mono=True, fs=13, sfs=10)
    d.group(270, 40, 340, 156, 'local scope: inside check(used)', k='hi')
    d.box(290, 76, 300, 40, 'percent = used / 2', 'exists only while it runs', mono=True, fs=13, sfs=10)
    d.box(290, 134, 300, 44, 'if percent > LIMIT:', 'reading LIMIT is fine', mono=True, fs=13, sfs=10, k='ok')
    d.arrow([(288, 156), (130, 156), (130, 86)], 'reads outward', k='ok', lx=200, ly=150)
    d.text(130, 196, 'percent is gone after return', fs=11, k='bad')
    return d.figure('A global scope holding LIMIT contains the local scope of check(), whose variable percent exists only while the function runs; the function can read LIMIT',
                    'Inside a function you can see out, but nothing outside can see in. When the function returns, its local variables are thrown away.')


def modules():
    d = Diagram('py-modules', 680, 210)
    s = d.box(250, 140, 180, 52, 'monitor.py', 'your script', k='hi', mono=True)
    a = d.box(10, 20, 200, 64, 'your own files', ['utils.py', 'from utils import ...'], sfs=10)
    b = d.box(240, 20, 200, 64, 'standard library', ['os, json, pathlib', 'comes with Python'], sfs=10, k='ok')
    c = d.box(470, 20, 200, 64, 'PyPI packages', ['requests, boto3', 'pip install first'], sfs=10, k='warn')
    for x, tx in ((a, 290), (b, 340), (c, 390)):
        d.arrow([(x.cx, 86), (tx, 138)])
    d.text(352, 118, 'import', fs=11, k='tl', anchor='start')
    return d.figure('A script imports from three places: your own .py files, the standard library that ships with Python, and PyPI packages installed with pip',
                    'All three look the same in code: <code>import name</code>. Only PyPI packages need installing first, ideally into the project\'s virtual environment.')


def venv():
    d = Diagram('py-venv', 680, 210)
    d.group(10, 14, 200, 182, 'system Python', k='bad')
    d.box(26, 48, 168, 60, 'used by the OS', ["apt's own tools", "don't pip here"], k='bad', sfs=10)
    d.box(26, 120, 168, 60, 'python3', '/usr/bin', mono=True)
    for i, (proj, ver) in enumerate([('project-a/.venv', 'requests 2.28'), ('project-b/.venv', 'requests 2.32')]):
        x = 240 + i * 220
        d.group(x, 14, 200, 182, proj, k='ok')
        d.box(x + 16, 48, 168, 60, ver, 'its own site-packages', k='ok', mono=True, sfs=10)
        d.box(x + 16, 120, 168, 60, 'python, pip', 'its own copies', mono=True, sfs=10)
    return d.figure('Three separate Pythons: the system one used by the OS, and two project virtual environments each with its own requests version',
                    'Each project folder gets its own Python, pip and packages. Different versions stop clashing, and the system Python stays untouched.')


def api_call():
    d = Diagram('py-api', 680, 220)
    s = d.box(10, 30, 180, 56, 'your script', 'requests.get(url)', k='hi', sfs=11)
    a = d.box(490, 30, 180, 56, 'the API', 'api.github.com')
    d.arrow([(192, 48), (488, 48)], 'GET + params + headers', lx=340, ly=40)
    d.arrow([(488, 72), (192, 72)], '200 OK + JSON body', k='ok', lx=340, ly=92, lk='ok')
    j = d.box(10, 130, 180, 56, 'resp.json()', 'text -> Python', mono=True)
    o = d.box(260, 130, 410, 56, '{"items": [{"name": ...}, ...]}', 'a dict you can loop over', k='ok', mono=True, fs=12)
    d.link(s, j)
    d.link(j, o)
    return d.figure('The script sends a GET request with params and headers to the API, gets a 200 response with a JSON body, and resp.json() turns it into a Python dict',
                    'Check <code>resp.status_code</code> (or call <code>raise_for_status()</code>) before trusting the body, and always pass a <code>timeout</code>.')


def subproc():
    d = Diagram('py-subprocess', 680, 200)
    p = d.box(10, 40, 230, 120, 'your Python script', ['subprocess.run(', '["systemctl",', '"is-active", "nginx"])'], k='hi', sfs=11)
    c = d.box(440, 60, 230, 80, 'a new process', 'systemctl is-active nginx', mono=False, sfs=11)
    d.arrow([(242, 76), (438, 76)], 'starts and waits', lx=340, ly=68)
    d.arrow([(438, 124), (242, 124)], 'returncode 0, stdout "active"', k='ok', lx=340, ly=146, lk='ok')
    return d.figure('A Python script starts systemctl as a separate process with subprocess.run, waits for it, and gets back its return code and output',
                    'Pass the command as a list, one item per argument. You get back the same three things a shell gives you: an exit code, stdout and stderr.')


FIGS = [
    ('python/syntax-types-variables', 'Variables are labels', labels()),
    ('python/operators-expressions', 'Indexing and slicing', slicing()),
    ('python/control-flow-functions', 'Functions', function_call(), 'end'),
    ('python/control-flow-functions', 'Scope: where a variable exists', scope()),
    ('python/modules-files-python-for-devops', 'Modules and packages', modules()),
    ('python/virtual-environments-packages', 'Why virtual environments exist', venv(), 'end'),
    ('python/json-yaml-calling-apis', 'Calling APIs with requests', api_call()),
    ('python/automating-the-system', 'Running commands with subprocess', subproc(), 'end'),
]
