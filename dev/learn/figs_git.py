"""v176 diagrams for the Git chapters (see dg.py and figures.py)."""
from dg import Diagram


def _commits(d, xs, y, names, k='', link=True):
    """Draws commits as circles left to right, each pointing back at its parent."""
    for i, (x, n) in enumerate(zip(xs, names)):
        kk = k(i) if callable(k) else k
        d.dot(x, y, r=16, k=kk, label=n)
        if link and i:
            d.arrow([(x - 17, y), (xs[i - 1] + 18, y)])


def snapshots():
    d = Diagram('git-snapshots', 660, 200)
    xs = [80, 250, 420]
    labels = [('3a1f9c2', 'first commit'), ('8b07d41', 'add login'), ('c94e3b0', 'fix typo')]
    for i, (x, (h, m)) in enumerate(zip(xs, labels)):
        d.box(x - 70, 60, 140, 56, h, m, k='hi' if i == 2 else '', mono=True)
        if i:
            d.arrow([(x - 72, 88), (xs[i - 1] + 72, 88)], 'parent', lx=x - 85, ly=106, lfs=10)
    d.box(530, 20, 110, 34, 'main', k='ok', mono=True)
    d.box(530, 70, 110, 34, 'HEAD', k='warn', mono=True)
    d.arrow([(528, 37), (492, 70)], k='ok')
    d.arrow([(528, 87), (492, 88)], k='warn')
    d.text(330, 160, 'each commit: a full snapshot, author, time, message, parent link', fs=12)
    d.text(330, 182, 'change anything and the hash changes', fs=11, k='t2')
    return d.figure('Three commits, each identified by a hash and linked back to its parent; the main branch and HEAD point at the newest one',
                    'History is a chain of snapshots that point backwards. A branch like <code>main</code> is just a name stuck on the newest commit.')


def reset_revert():
    d = Diagram('git-reset-revert', 680, 250)
    d.text(10, 24, 'git reset --hard HEAD~1   rewrites history', fs=12, k='bad tb', anchor='start')
    xs = [60, 170, 280]
    _commits(d, xs, 64, ['A', 'B', 'C'], k=lambda i: 'bad' if i == 2 else '')
    d.box(360, 47, 90, 34, 'main', k='ok', mono=True)
    d.arrow([(358, 64), (190, 50)], k='ok', dash=False)
    d.text(470, 70, 'C drops out of the branch', fs=11, k='bad', anchor='start')
    d.text(10, 140, 'git revert C   adds a new commit, safe after a push', fs=12, k='ok tb', anchor='start')
    xs2 = [60, 170, 280, 390]
    _commits(d, xs2, 184, ['A', 'B', 'C', "C'"], k=lambda i: 'ok' if i == 3 else '')
    d.box(470, 167, 90, 34, 'main', k='ok', mono=True)
    d.arrow([(468, 184), (408, 184)], k='ok')
    d.text(390, 228, "C' undoes C's changes", fs=11, k='ok')
    return d.figure("Reset moves the main pointer back from C to B so C leaves the history; revert keeps C and adds a new commit C' that undoes it",
                    '<code>reset</code> moves the pointer back and rewrites history, fine for local commits. <code>revert</code> only adds, which is why it\'s the safe undo for anything already pushed.')


def remotes():
    d = Diagram('git-remotes', 680, 230)
    d.group(10, 10, 300, 210, 'your laptop', k='hi')
    w = d.box(30, 40, 260, 44, 'working files', 'what you edit', sfs=10)
    l = d.box(30, 104, 260, 44, 'local repo: main', 'your commits', k='hi', sfs=10)
    t = d.box(30, 164, 260, 44, 'origin/main', "last known state of GitHub", mono=True, sfs=10)
    o = d.box(470, 84, 200, 70, 'origin', 'GitHub', k='ok')
    d.arrow([(292, 120), (468, 108)], 'push', lx=380, ly=104)
    d.arrow([(468, 132), (292, 182)], 'fetch', k='ok', lx=390, ly=176, lk='ok')
    d.text(520, 196, 'pull = fetch + merge', fs=12, k='ta tb')
    d.link(l, w, side='v')
    return d.figure('Push sends local commits to origin on GitHub; fetch downloads new commits into origin/main without touching your files; pull is fetch plus merge',
                    'Only <code>push</code>, <code>fetch</code> and <code>pull</code> talk to the network. <code>fetch</code> is always safe: it updates <code>origin/main</code> and leaves your work alone.')


def pull_request():
    d = Diagram('git-pr', 680, 170)
    steps = [('branch', 'feature/login'), ('push', 'to GitHub'), ('pull request', 'asks to merge'), ('review + CI', 'must be green'), ('merge', 'into main')]
    prev = None
    for i, (a, b) in enumerate(steps):
        bx = d.box(10 + i * 134, 50, 120, 60, a, b, k='ok' if i == 4 else ('hi' if i == 2 else ''), sfs=10)
        if prev:
            d.link(prev, bx)
        prev = bx
    d.text(340, 150, 'main only ever receives reviewed, tested changes', fs=12)
    return d.figure('Pull request flow: work on a branch, push it, open a pull request, pass review and CI, then merge into main',
                    'A pull request is a conversation about a branch. The merge button waits until reviewers and the CI checks are happy.')


def actions():
    d = Diagram('git-actions', 680, 250)
    e = d.box(10, 90, 130, 60, 'event', ['push,', 'pull_request'], k='warn', sfs=10)
    d.group(170, 10, 500, 230, 'workflow  .github/workflows/ci.yml', k='hi')
    for i, (job, steps) in enumerate([('job: test', ['checkout', 'setup-python', 'pytest']), ('job: build', ['checkout', 'docker build', 'push image'])]):
        x = 186 + i * 262
        d.group(x, 40, 212, 186, job + '  (runner: ubuntu)')
        for j, st in enumerate(steps):
            d.box(x + 14, 70 + j * 50, 184, 38, 'step: ' + st, fs=12, mono=True, bold=False)
    d.arrow([(142, 120), (168, 120)])
    d.arrow([(400, 133), (446, 133)], 'needs', lx=423, ly=124, lfs=10)
    return d.figure('An event like push starts a workflow file, which runs jobs on runners; each job is a list of steps, and build waits for test',
                    'Event, workflow, job, step: four levels. Jobs run in parallel on fresh machines unless one <code>needs</code> another.')


def rebase_merge():
    d = Diagram('git-rebase', 680, 270)
    d.text(10, 20, 'merge', fs=12, k='tb', anchor='start')
    _commits(d, [60, 150, 240], 60, ['A', 'B', 'E'])
    _commits(d, [195, 285], 120, ['C', 'D'], k='hi', link=False)
    d.arrow([(178, 112), (164, 72)], k='hi')
    d.arrow([(268, 120), (212, 120)], k='hi')
    d.dot(370, 60, r=16, k='ok', label='M')
    d.arrow([(353, 60), (258, 60)])
    d.arrow([(356, 72), (302, 112)], k='hi')
    d.text(430, 64, 'a merge commit joins both lines', fs=11, k='t2', anchor='start')
    d.text(10, 176, 'rebase', fs=12, k='tb', anchor='start')
    _commits(d, [60, 150, 240, 330, 420], 220, ['A', 'B', 'E', "C'", "D'"], k=lambda i: 'hi' if i >= 3 else '')
    d.text(470, 224, 'one straight line', fs=11, k='t2', anchor='start')
    d.text(470, 242, "C', D' are new copies", fs=11, k='t2', anchor='start')
    return d.figure("Merge joins the feature commits C and D with main's E through a merge commit M; rebase replays C and D on top of E as new commits C' and D' in one straight line",
                    "Same end result in your files, different history. Rebase rewrites the feature commits, so only rebase branches nobody else has pulled.")


def semver():
    d = Diagram('git-semver', 640, 200)
    parts = [('2', 'MAJOR', 'breaking change', 'bad'), ('4', 'MINOR', 'new feature', 'hi'), ('1', 'PATCH', 'bug fix', 'ok')]
    for i, (n, name, what, k) in enumerate(parts):
        x = 40 + i * 200
        d.box(x, 20, 160, 64, n, name, k=k, fs=26, mono=True)
        d.text(x + 80, 110, what, fs=12, k=k + ' tb' if k != 'hi' else 'ta tb')
        if i:
            d.text(x - 20, 62, '.', fs=26, k='tb')
    d.text(320, 150, '2.4.1 -> 2.4.2 fix   2.4.1 -> 2.5.0 feature   2.4.1 -> 3.0.0 breaks', fs=12, k='tc')
    d.text(320, 180, 'bumping one number resets the ones to its right to 0', fs=11)
    return d.figure('Semantic version 2.4.1: MAJOR 2 for breaking changes, MINOR 4 for new features, PATCH 1 for bug fixes',
                    'The version number is a promise to whoever depends on you: same MAJOR means upgrading shouldn\'t break their code.')


FIGS = [
    ('git/basics-concepts', 'Commits are snapshots', snapshots()),
    ('git/undoing-inspecting', 'reset versus revert', reset_revert(), 'end'),
    ('git/remotes-collaboration', 'Remotes, push, fetch and pull', remotes(), 'end'),
    ('git/remotes-collaboration', 'Pull requests', pull_request()),
    ('git/automating-with-github-actions-gitlab-ci', 'GitHub Actions: the pieces', actions()),
    ('git/rebase-stash-cherry-pick', 'Rebase vs merge', rebase_merge()),
    ('git/ignoring-files-tags-releases', 'Semantic versioning', semver()),
]
