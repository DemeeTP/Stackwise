"""v176 diagrams for the Linux chapters (see dg.py and figures.py)."""
from dg import Diagram


def ls_l():
    d = Diagram('ls-l', 680, 190)
    d.text(20, 22, '$ ls -l deploy.sh   ->   -rwxr-x---  demee  devs  deploy.sh', fs=12, k='tc', anchor='start')
    t = d.box(20, 40, 56, 62, '-', 'type', fs=20, mono=True)
    o = d.box(86, 40, 124, 62, 'rwx', 'owner: demee', k='hi', fs=20, mono=True)
    g = d.box(220, 40, 124, 62, 'r-x', 'group: devs', fs=20, mono=True)
    e = d.box(354, 40, 124, 62, '---', 'everyone else', fs=20, mono=True)
    r = d.box(522, 40, 140, 62, 'chmod 750', '= rwxr-x---', k='ok', fs=15)
    d.link(e, r)
    d.text(t.cx, 126, 'file', fs=12)
    d.text(o.cx, 126, '4+2+1 = 7', fs=12, k='ta tb')
    d.text(g.cx, 126, '4+0+1 = 5', fs=12, k='tb')
    d.text(e.cx, 126, '0+0+0 = 0', fs=12, k='tb')
    d.text(340, 166, 'r = 4   w = 2   x = 1   - = 0   (add them up per group)', fs=12)
    return d.figure('ls -l output split into file type, owner rwx, group r-x and others ---, which add up to chmod 750',
                    'Read the ten characters as 1 + 3 + 3 + 3. Each group of three is a sum of <code>r=4</code>, <code>w=2</code>, <code>x=1</code>, which is where numbers like <code>750</code> come from.')


def streams():
    d = Diagram('streams', 680, 250)
    k = d.box(10, 92, 160, 52, 'keyboard', 'or a file: < in.txt')
    c = d.box(260, 82, 160, 72, './deploy.sh', 'a running command', k='hi', fs=14)
    o = d.box(520, 30, 150, 52, 'screen', 'or: > out.log')
    e = d.box(520, 150, 150, 52, 'screen', 'or: 2> errors.txt', k='bad')
    d.link(k, c, '0  stdin', side='h')
    d.arrow([(422, 104), (476, 104), (476, 56), (518, 56)], '1  stdout', lx=476, ly=40, lk='tl tb')
    d.arrow([(422, 134), (476, 134), (476, 176), (518, 176)], '2  stderr', k='bad', lx=476, ly=200, lk='bad tb')
    d.text(340, 236, '2>&1 means: send 2 to wherever 1 is going right now', fs=12)
    return d.figure('A command has three channels: stdin 0 comes in, stdout 1 and stderr 2 go out, each can be redirected to a file',
                    'Three numbered channels. Redirection only changes where a number points: <code>&gt;</code> moves 1, <code>2&gt;</code> moves 2, and <code>2&gt;&amp;1</code> joins 2 to 1.')


def pipes():
    d = Diagram('pipes', 700, 150)
    a = d.box(10, 40, 150, 52, "cut -d' ' -f1", 'take the IP', fs=12, mono=True)
    b = d.box(196, 40, 80, 52, 'sort', 'group', mono=True)
    c = d.box(312, 40, 110, 52, 'uniq -c', 'count each', mono=True)
    e = d.box(458, 40, 100, 52, 'sort -rn', 'biggest 1st', mono=True)
    f = d.box(594, 40, 96, 52, 'head', 'top 10', k='hi', mono=True)
    for x, y in ((a, b), (b, c), (c, e), (e, f)):
        d.link(x, y)
    d.text(350, 124, 'each | feeds one command\'s output into the next command\'s input', fs=12)
    return d.figure('A pipeline: cut takes the IP from each log line, sort groups them, uniq -c counts, sort -rn ranks, head keeps the top 10',
                    'Read a pipeline left to right. No temporary files: the text flows from one small tool into the next.')


def tar_gz():
    d = Diagram('tar-gz', 660, 170)
    d.group(10, 20, 170, 130, 'app/')
    for i, n in enumerate(['app.py', 'config.yml', 'static/']):
        d.box(26, 44 + i * 34, 138, 28, n, fs=12, bold=False, mono=True)
    t = d.box(250, 50, 150, 70, 'backup.tar', 'one file, same size')
    z = d.box(470, 50, 170, 70, 'backup.tar.gz', 'one file, smaller', k='ok')
    d.arrow([(182, 85), (248, 85)], 'tar -c', lx=215, ly=76)
    d.link(t, z, '+ z (gzip)')
    d.text(330, 160, 'tar -czvf does both steps; tar -xzvf undoes them', fs=12)
    return d.figure('tar bundles a folder into one .tar file, gzip then compresses it into .tar.gz',
                    '<code>tar</code> bundles, <code>gzip</code> shrinks. The <code>z</code> in <code>-czvf</code> asks tar to do the gzip step for you.')


def ssh_keys():
    d = Diagram('ssh-keys', 680, 270)
    d.group(10, 14, 220, 240, 'your laptop', k='hi')
    d.group(450, 14, 220, 240, 'server')
    d.box(26, 44, 188, 58, 'private key', ['~/.ssh/id_ed25519', 'never leaves'], k='hi', fs=13, sfs=10)
    d.box(466, 44, 188, 58, 'public key', ['in ~/.ssh/', 'authorized_keys'], fs=13, sfs=10)
    rows = [(124, '1  ssh demee@server', 'r', ''), (160, '2  a random challenge', 'l', ''),
            (196, '3  answer signed with private key', 'r', 'hi'), (232, '4  checks it with public key: in', 'l', 'ok')]
    for y, label, way, k in rows:
        pts = [(232, y), (448, y)] if way == 'r' else [(448, y), (232, y)]
        d.arrow(pts, label, k=k, lx=340, ly=y - 6, lfs=11)
    return d.figure('SSH key login: the laptop keeps the private key, the server has the public key, the server sends a challenge that only the private key can answer',
                    'Nothing secret crosses the network. The server only ever sees the signed answer, and the public key is useless to anyone who copies it.')


def reverse_proxy():
    d = Diagram('nginx-proxy', 680, 180)
    b = d.box(10, 64, 130, 52, 'browser', 'visitor')
    d.group(220, 14, 450, 150, 'your server  (firewall: only 22, 80, 443 open)')
    n = d.box(240, 64, 170, 52, 'Nginx', ':80 / :443', k='hi')
    a = d.box(480, 64, 170, 52, 'your app', 'localhost:5000')
    d.link(b, n, 'HTTPS')
    d.link(n, a, 'proxy_pass')
    d.text(445, 148, 'the app is never reachable from outside', fs=12)
    return d.figure('A browser talks to Nginx on port 80 or 443, Nginx forwards the request to the app on localhost:5000',
                    'Visitors only ever talk to Nginx. Port 5000 stays closed in the firewall, so the app is reachable only through the proxy.')


def debug_routine():
    steps = [('1  Where am I?', 'uname -a, hostname'), ('2  Is it running?', 'systemctl status myapp'),
             ('3  What do the logs say?', 'journalctl -u myapp -n 50'), ('4  Is the config right?', 'diff app.conf app.conf.bak'),
             ('5  Can it reach what it needs?', 'curl -I, nc -zv db 5432'), ('6  Fix, restart, verify', 'systemctl restart; tail -f')]
    d = Diagram('debug-steps', 640, 54 * len(steps) + 6)
    prev = None
    for i, (q, cmd) in enumerate(steps):
        y = 6 + i * 54
        b = d.box(10, y, 280, 34, q, k='ok' if i == len(steps) - 1 else '', fs=13)
        d.text(310, y + 22, cmd, fs=12, k='tc', anchor='start')
        if prev:
            d.link(prev, b)
        prev = b
    return d.figure('Six debugging steps in order: where am I, is it running, logs, config, connectivity, then fix and verify',
                    'Go top to bottom and don\'t skip ahead. Most problems show themselves by step 3, and step 1 stops you fixing the wrong server.')


def exit_codes():
    d = Diagram('exit-codes', 680, 200)
    c = d.box(250, 20, 180, 50, 'ping -c1 db-01', 'sets $?', k='hi', fs=13, mono=True)
    ok = d.box(30, 120, 250, 56, 'exit code 0', 'success: && runs the next', k='ok')
    bad = d.box(400, 120, 250, 56, 'exit code 1-255', 'failure: || runs the next', k='bad')
    d.arrow([(300, 72), (155, 118)], 'worked', k='ok', lx=200, ly=92)
    d.arrow([(380, 72), (525, 118)], 'failed', k='bad', lx=480, ly=92)
    return d.figure('A command finishes with exit code 0 for success, which lets && continue, or 1 to 255 for failure, which triggers ||',
                    '<code>&amp;&amp;</code> and <code>||</code> only look at that one number. So do cron, CI pipelines and monitoring tools.')


def crontab():
    d = Diagram('crontab', 640, 200)
    fields = [('30', 'minute', '0-59'), ('2', 'hour', '0-23'), ('*', 'day of', 'month'), ('*', 'month', '1-12'), ('1-5', 'day of', 'week')]
    for i, (v, a, b) in enumerate(fields):
        x = 10 + i * 82
        d.box(x, 20, 70, 48, v, k='hi' if v != '*' else '', fs=18, mono=True)
        d.text(x + 35, 90, a, fs=11)
        d.text(x + 35, 106, b, fs=11)
    d.box(430, 20, 200, 48, '/opt/backup.sh', 'the command', fs=13, mono=True)
    d.text(320, 150, '= at 02:30, Monday to Friday', fs=14, k='ta tb')
    d.text(320, 180, '* every value   1,15 a list   1-5 a range   */10 every 10th', fs=11)
    return d.figure('A crontab line: minute 30, hour 2, any day of month, any month, days 1-5, then the command',
                    'Five time fields, then the command. Read them left to right as "minute, hour, day, month, weekday".')


def path_lookup():
    d = Diagram('path-lookup', 680, 230)
    d.box(10, 20, 150, 44, '$ python3', k='hi', fs=14, mono=True)
    checks = ['alias?', 'keyword?', 'function?', 'builtin?']
    for i, c in enumerate(checks):
        d.box(190 + i * 120, 20, 104, 44, c, 'no', fs=12, sfs=10)
    d.arrow([(162, 42), (188, 42)])
    for i in range(3):
        d.arrow([(296 + i * 120, 42), (308 + i * 120, 42)])
    d.text(20, 104, 'then the folders in $PATH, left to right:', fs=12, anchor='start')
    dirs = [('/usr/local/sbin', ''), ('/usr/local/bin', ''), ('/usr/sbin', ''), ('/usr/bin', 'ok')]
    for i, (p, k) in enumerate(dirs):
        d.box(10 + i * 168, 120, 156, 46, p, 'found!' if k else 'not here', k=k, fs=12, sfs=10, mono=True)
        if i:
            d.arrow([(10 + i * 168 - 12, 143), (10 + i * 168 - 1, 143)])
    d.text(340, 206, 'first match wins: /usr/bin/python3 runs', fs=13, k='ok tb')
    return d.figure('Bash checks alias, keyword, function and builtin first, then searches each folder in PATH from left to right and runs the first match',
                    'That order is why an alias can hide a program, and why the same name in two PATH folders runs the one listed first. <code>type -a</code> shows every match.')


def setup_stack():
    d = Diagram('setup-stack', 640, 220)
    tools = [('Git', 'save, share'), ('Python 3', 'automate'), ('Docker', 'containers'), ('VS Code', 'edit')]
    for i, (t, s) in enumerate(tools):
        d.box(20 + i * 152, 20, 140, 52, t, s, k='hi')
    d.box(20, 92, 596, 44, 'a Linux shell: bash', fs=14)
    d.box(20, 152, 190, 48, 'Windows', '+ WSL 2', k='mut')
    d.box(223, 152, 190, 48, 'macOS', '+ Homebrew', k='mut')
    d.box(426, 152, 190, 48, 'Linux', 'or a cloud server', k='mut')
    return d.figure('Your practice machine: Windows with WSL 2, macOS or Linux at the bottom, a bash shell on top, then Git, Python, Docker and VS Code',
                    'Pick one row at the bottom. Everything above it works the same on all three, which is why the rest of the Docs never needs to ask which one you have.')


FIGS = [
    ('linux/permissions-and-users', 'Reading ls -l', ls_l()),
    ('linux/packages-disks-and-archives', 'Archives and compression', tar_gz()),
    ('linux/text-tools-pipes-redirection', 'Input, output and errors', streams(), 'h'),
    ('linux/text-tools-pipes-redirection', 'Pipes', pipes(), 'end'),
    ('linux/remote-servers-ssh', 'Key pairs instead of passwords', ssh_keys(), 'end'),
    ('linux/remote-servers-ssh', 'Serving an app: Nginx as a reverse proxy', reverse_proxy()),
    ('linux/debugging-workflow-editing-files', 'A step-by-step debugging routine', debug_routine(), 'h'),
    ('linux/shell-scripting', 'Exit codes, && and ||', exit_codes(), 'end'),
    ('linux/scheduling-jobs-reading-logs', 'The crontab format', crontab()),
    ('linux/environment-shell-setup', 'PATH and how a command is found', path_lookup()),
    ('linux/start-here-set-up-your-practice-machine', "What you're setting up", setup_stack(), 'h'),
]
