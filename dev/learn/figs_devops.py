"""v176 diagrams for the DevOps chapters (see dg.py and figures.py)."""
from dg import Diagram


def mono_micro():
    d = Diagram('do-micro', 680, 250)
    d.text(150, 20, 'monolith', fs=13, k='tb')
    d.group(20, 32, 260, 150, 'one app, one deploy', k='warn')
    for j, n in enumerate(['users', 'orders', 'payments']):
        d.box(36, 60 + j * 38, 228, 30, n, fs=12, bold=False)
    d.box(70, 200, 160, 40, 'one database', k='warn', fs=12)
    d.arrow([(150, 184), (150, 198)], k='warn')
    d.text(500, 20, 'microservices', fs=13, k='tb')
    for j, n in enumerate(['users', 'orders', 'payments']):
        x = 336 + j * 116
        d.box(x, 60, 96, 50, n, 'own deploy', k='hi', sfs=10)
        d.box(x + 8, 190, 80, 40, 'own DB', k='ok', fs=11)
        d.arrow([(x + 48, 112), (x + 48, 188)], k='ok')
        if j:
            d.arrow([(x - 18, 85), (x - 2, 85)], k='hi', both=True)
    d.text(502, 150, 'talk over APIs or events', fs=11, k='ta')
    return d.figure('A monolith is one app with users, orders and payments sharing one database and one deploy; microservices split them into separate services, each with its own database and deploy',
                    'Microservices trade one big deploy for many small ones. You gain independent releases and scaling, and you take on networking, versioning and a lot more to monitor.')


def journey():
    d = Diagram('do-journey', 680, 260)
    steps = [('code', 'branch + commit'), ('pull request', 'review'), ('CI', 'tests on a runner'), ('build', 'image :sha'),
             ('registry', 'stores it'), ('deploy', 'rolling update'), ('monitor', 'metrics, alerts')]
    pos = [(10, 20), (190, 20), (370, 20), (540, 20), (540, 170), (330, 170), (110, 170)]
    boxes = []
    for (a, b), (x, y) in zip(steps, pos):
        k = 'hi' if a == 'code' else ('ok' if a == 'monitor' else '')
        boxes.append(d.box(x, y, 130, 60, a, b, k=k, sfs=10))
    for i in range(6):
        d.link(boxes[i], boxes[i + 1], side='v' if i == 3 else 'h')
    d.arrow([(108, 168), (75, 82)], 'feedback: the next change', k='hi', dash=True, lx=110, ly=128, lanchor='start')
    return d.figure('One change travels from code to pull request, CI, an image build, a registry, a rolling deploy and monitoring, and what monitoring shows feeds the next change',
                    'Every topic in the Docs is one box here. Git starts it, Linux and Python run it, Docker packages it, Kubernetes and the cloud host it, monitoring closes the loop.')


def tf_workflow():
    d = Diagram('do-tf', 680, 240)
    tf = d.box(10, 30, 140, 60, 'main.tf', 'what you want', k='hi', mono=True, sfs=10)
    st = d.box(10, 150, 140, 60, 'state', 'what exists', k='warn', sfs=10)
    pl = d.box(240, 90, 150, 60, 'terraform plan', 'the difference', mono=True, fs=12, sfs=10)
    ap = d.box(470, 30, 200, 60, 'terraform apply', 'makes the changes', k='ok', mono=True, fs=12, sfs=10)
    cl = d.box(470, 150, 200, 60, 'real resources', 'S3, EC2, VPC...', sfs=10)
    d.arrow([(152, 60), (238, 110)])
    d.arrow([(152, 180), (238, 130)])
    d.arrow([(392, 110), (468, 64)], 'you type yes', lx=430, ly=80, lfs=10)
    d.link(ap, cl, side='v')
    d.arrow([(468, 196), (152, 196)], 'state updated', k='warn', dash=True, lx=310, ly=214, lk='warn')
    return d.figure('Terraform compares main.tf, what you want, with the state, what exists, and plan shows the difference; apply makes the changes to real resources and updates the state',
                    'Plan is a dry run you can read; apply does exactly that plan. The state file is how Terraform knows which real resource each block in your code means.')


def tf_state():
    d = Diagram('do-tf-state', 680, 210)
    for j, n in enumerate(['you', 'a teammate', 'CI pipeline']):
        d.box(10, 14 + j * 64, 150, 50, n, 'terraform apply', k='hi' if j == 0 else '', sfs=10)
    b = d.box(330, 50, 200, 100, 's3 backend', ['terraform.tfstate', 'encrypted', 'lock: one at a time'], k='ok', sfs=11)
    for j in range(3):
        d.arrow([(162, 39 + j * 64), (328, 100)], dash=(j == 1), k='' if j != 1 else 'warn')
    d.text(250, 196, 'a second apply waits for the lock', fs=11, k='warn')
    d.box(570, 70, 100, 60, 'AWS', 'resources', sfs=10)
    d.arrow([(532, 100), (568, 100)])
    return d.figure('You, a teammate and a CI pipeline all read and write one remote state file in an S3 backend, with a lock so only one apply runs at a time',
                    'One shared, locked state means everyone sees the same picture of what exists. A state file on one laptop is the classic way teams overwrite each other.')


def ansible():
    d = Diagram('do-ansible', 680, 230)
    d.group(10, 10, 250, 210, 'control node: your laptop or CI', k='hi')
    d.box(26, 46, 218, 52, 'inventory.ini', 'which machines', mono=True, sfs=10)
    d.box(26, 112, 218, 52, 'site.yml', 'what they should look like', mono=True, sfs=10, k='hi')
    d.text(135, 196, 'runs when you run it', fs=11, k='ta')
    for j, n in enumerate(['web1', 'web2', 'db1']):
        b = d.box(470, 14 + j * 70, 200, 56, n, 'SSH + Python 3, no agent', k='ok', sfs=10, mono=False)
        d.arrow([(262, 115), (468, b.cy)], 'SSH' if j == 0 else None, lx=360, ly=70)
    return d.figure('An Ansible control node with an inventory and a playbook connects over SSH to web1, web2 and db1, which need only SSH and Python, no agent',
                    'Ansible pushes: nothing runs on the servers until you run a playbook. The modules check first and only change what isn\'t already right.')


def prometheus():
    d = Diagram('do-prom', 680, 250)
    a = d.box(10, 20, 170, 50, 'your app', ':3000/metrics', sfs=10, mono=False)
    n = d.box(10, 90, 170, 50, 'node_exporter', ':9100/metrics', sfs=10, mono=False)
    p = d.box(260, 50, 170, 66, 'Prometheus', ['scrapes every 15s', 'time-series DB'], k='hi', sfs=10)
    g = d.box(510, 20, 160, 50, 'Grafana', 'dashboards', k='ok', sfs=10)
    am = d.box(510, 110, 160, 50, 'Alertmanager', 'routes alerts', k='warn', sfs=10)
    sl = d.box(510, 190, 160, 44, 'Slack, pager', k='warn', fs=12)
    d.arrow([(258, 70), (182, 45)], 'GET', lx=220, ly=48)
    d.arrow([(258, 96), (182, 115)])
    d.arrow([(508, 45), (432, 72)], 'PromQL', k='ok', lx=470, ly=48, lk='ok')
    d.arrow([(432, 100), (508, 135)], 'alert rules', k='warn', lx=455, ly=134, lk='warn')
    d.link(am, sl, side='v', k='warn')
    return d.figure('Prometheus pulls metrics from your app and node_exporter, stores them, answers Grafana PromQL queries, and sends firing alerts to Alertmanager, which routes them to Slack or a pager',
                    'Prometheus does the pulling: if a target stops answering, that itself shows up as <code>up == 0</code>. Grafana only draws; Alertmanager only routes.')


def budget():
    d = Diagram('do-budget', 680, 190)
    d.text(10, 22, 'SLO 99.9% over 30 days at 200 requests a minute: 8,640 bad requests allowed', fs=12, anchor='start', k='tb')
    total_w = 640
    spent = round(total_w * 3000 / 8640)
    d.box(20, 44, spent, 50, '3,000 spent', 'bad deploy, day 12', k='bad', fs=12, sfs=10)
    d.box(20 + spent, 44, total_w - spent, 50, '5,640 left', 'spend on releases, or save', k='ok', fs=12, sfs=10)
    d.text(20 + spent, 120, '35% gone', fs=12, k='bad tb', anchor='middle')
    d.text(340, 154, 'burn rate = actual error rate / allowed error rate', fs=12)
    d.text(340, 176, '0.5% / 0.1% = 5: the whole month\'s budget gone in 6 days', fs=11, k='t2')
    return d.figure('An error budget bar: 8,640 bad requests allowed per 30 days; a bad deploy on day 12 used 3,000 of them, 35 percent, leaving 5,640',
                    'The budget turns reliability into a number the team can spend. Plenty left: ship faster. Running low: slow down and fix what\'s burning it.')


def yaml_json():
    d = Diagram('do-yaml-json', 680, 220)
    d.group(10, 10, 300, 200, 'YAML', k='hi')
    d.mono_lines(28, 48, ['name: web', 'replicas: 3', 'ports:', '  - 80', '  - 443', 'env:', '  DEBUG: false'], fs=13, gap=8)
    d.group(370, 10, 300, 200, 'the same data in JSON', k='ok')
    d.mono_lines(388, 48, ['{', '  "name": "web",', '  "replicas": 3,', '  "ports": [80, 443],', '  "env": {"DEBUG": false}', '}'], fs=13, gap=8)
    d.arrow([(312, 110), (368, 110)], both=True)
    d.text(340, 100, '=', fs=14, k='tb')
    return d.figure('The same data written as YAML, with indentation and dashes, and as JSON, with braces, brackets and quotes',
                    'Indentation in YAML does the job of JSON\'s braces, and a leading dash marks a list item. Both load into the same dicts and lists.')


def pipeline_plan():
    d = Diagram('do-pipeline', 680, 200)
    steps = [('push / PR', '', 'warn'), ('test', 'every push', ''), ('build + push', 'main only, :sha', 'hi'), ('approve', 'a person', 'warn'), ('deploy', 'the same image', 'ok')]
    prev = None
    for i, (a, b, k) in enumerate(steps):
        bx = d.box(10 + i * 134, 40, 118, 64, a, b or None, k=k, sfs=10)
        if prev:
            d.link(prev, bx)
        prev = bx
    d.arrow([(203, 106), (203, 150)], k='bad')
    d.text(203, 170, 'fails: nothing else runs', fs=11, k='bad')
    d.text(480, 150, 'same image tested, built once, deployed', fs=11, k='ok')
    return d.figure('The pipeline: a push or pull request runs the tests; on main a passing build pushes an image tagged with the commit SHA; after a person approves, that exact image is deployed',
                    'Each stage only runs if the one before it passed. Tagging by commit SHA means you always know exactly which code is live, and rolling back is just redeploying an older tag.')


def capstone():
    d = Diagram('do-capstone', 680, 270)
    y = d.box(10, 20, 120, 52, 'you', 'git push', k='hi', sfs=10)
    gh = d.box(190, 10, 200, 72, 'GitHub', ['repo + Actions:', 'test, build, deploy'], sfs=10)
    reg = d.box(470, 20, 200, 52, 'ghcr.io', 'the image, tagged :sha', k='warn', sfs=10, mono=False)
    d.group(190, 120, 480, 140, 'cloud server  /srv/app', k='hi')
    c = d.box(210, 160, 170, 60, 'Caddy', 'HTTPS, auto certs', k='ok', sfs=10)
    w = d.box(470, 160, 180, 60, 'web container', 'the Python API', k='hi', sfs=10)
    u = d.box(10, 160, 120, 60, 'users', 'https://', sfs=10)
    d.link(y, gh)
    d.link(gh, reg, 'push image')
    d.arrow([(290, 84), (290, 118)], 'deploy over SSH', lx=300, ly=104, lanchor='start')
    d.arrow([(570, 74), (570, 158)], 'pull', lx=580, ly=118, lanchor='start')
    d.link(u, c, 'HTTPS')
    d.link(c, w, 'proxy')
    return d.figure('The capstone: you push to GitHub, Actions tests and builds an image to ghcr.io and deploys over SSH; on the server Caddy serves HTTPS and forwards to the web container',
                    'Every piece is something an earlier chapter taught. Build it once end to end and the whole Docs will click into place.')


def shift_left():
    d = Diagram('do-shiftleft', 680, 230)
    stages = [('commit', 'your laptop', 'gitleaks', ''), ('pull request', 'CI', 'deps, SAST, IaC', 'hi'), ('image', 'CI', 'trivy image', 'hi'), ('production', 'running', 'patch, monitor', 'ok')]
    prev = None
    for i, (a, b, check, k) in enumerate(stages):
        x = 10 + i * 170
        bx = d.box(x, 30, 150, 56, a, b, k=k, sfs=10)
        d.box(x + 10, 110, 130, 38, check, k='warn', fs=11, mono=(i < 3))
        d.arrow([(x + 75, 88), (x + 75, 108)], k='warn')
        if prev:
            d.link(prev, bx)
        prev = bx
    d.arrow([(640, 190), (40, 190)], k='ok')
    d.text(340, 182, 'the earlier a problem is caught, the cheaper it is to fix', fs=12, k='ok tb')
    d.text(340, 214, 'a leaked key: one minute on a laptop, a rotation and an incident in production', fs=11)
    return d.figure('Security checks at each stage: gitleaks before a commit, dependency, code and config scans on each pull request, an image scan in CI, and patching and monitoring in production',
                    'Each check is small and automatic, and sits as early as it can. Most problems never get past the pull request.')


def oidc():
    d = Diagram('do-oidc', 680, 210)
    j = d.box(10, 70, 160, 64, 'CI job', 'id-token: write', k='hi', sfs=10)
    g = d.box(250, 10, 180, 56, 'GitHub OIDC', 'signed: repo + branch', sfs=10)
    a = d.box(250, 140, 180, 56, 'AWS STS', 'checks the role trust', k='warn', sfs=10)
    c = d.box(510, 70, 160, 64, 'AWS', 'short-lived keys', k='ok', sfs=10)
    d.arrow([(172, 86), (248, 40)], '1 ask', lx=196, ly=52)
    d.arrow([(248, 56), (172, 98)], '2 token', lx=212, ly=96)
    d.arrow([(172, 120), (248, 166)], '3 swap it', lx=198, ly=158)
    d.arrow([(432, 168), (508, 116)], '4 deploy', k='ok', lx=482, ly=152, lk='ok')
    d.text(340, 104, 'no stored keys anywhere', fs=12, k='ok tb')
    return d.figure('OIDC: the CI job asks GitHub for a signed token naming its repo and branch, swaps it with AWS STS for temporary credentials the role trusts, and deploys with them',
                    'Nothing long-lived to leak. The IAM role\'s trust policy decides which repository and branch may assume it, and the credentials expire on their own.')


def push_pull():
    d = Diagram('do-gitops', 680, 250)
    d.text(165, 20, 'push deploy', fs=13, k='tb')
    c1 = d.box(10, 40, 130, 52, 'CI', 'has cluster admin', k='bad', sfs=10)
    k1 = d.box(220, 40, 110, 52, 'cluster', sfs=10)
    d.link(c1, k1)
    d.text(175, 112, 'kubectl apply', fs=11, k='tc')
    d.text(165, 150, 'hand edits go unnoticed', fs=11, k='bad')
    d.text(520, 20, 'pull deploy (GitOps)', fs=13, k='tb')
    c2 = d.box(370, 40, 110, 52, 'CI', 'commits a tag', sfs=10)
    g2 = d.box(560, 40, 110, 52, 'config repo', 'the truth', k='hi', sfs=10)
    d.link(c2, g2)
    d.text(520, 112, 'git push', fs=11, k='tc')
    d.group(370, 128, 300, 112, 'cluster', k='ok')
    ar = d.box(386, 164, 110, 56, 'Argo CD', 'watches Git', k='ok', sfs=10)
    ap = d.box(560, 164, 100, 56, 'your apps', sfs=10)
    d.arrow([(441, 162), (441, 140), (600, 140), (600, 94)], k='ok')
    d.text(612, 124, 'pulls', fs=11, k='ok', anchor='start')
    d.link(ar, ap)
    d.text(528, 184, 'applies', fs=10, k='tl')
    return d.figure('Push deploy: CI with cluster admin runs kubectl apply. Pull deploy: CI only commits to a config repo, and Argo CD inside the cluster pulls and applies it',
                    'With GitOps, CI never holds cluster credentials, and the cluster keeps matching Git: a change made by hand is noticed and undone.')


def gitops_flow():
    steps = [('merge', 'app repo', ''), ('CI', 'test, build', ''), ('registry', ':3f9c2a1', 'warn'), ('config repo', 'new tag', 'hi'), ('Argo CD', 'syncs', 'ok')]
    d = Diagram('do-gitops-flow', 680, 160)
    prev = None
    for i, (a, b, k) in enumerate(steps):
        bx = d.box(10 + i * 134, 30, 118, 56, a, b, k=k, sfs=10)
        if prev:
            d.link(prev, bx)
        prev = bx
    d.text(340, 130, 'roll back: git revert on the config repo', fs=12, k='ta tb')
    return d.figure('A release under GitOps: merge, CI builds and pushes the image, the new tag is committed to the config repo, and Argo CD syncs it into the cluster',
                    'Every deploy and every rollback is a commit, with a reviewer and a timestamp.')


def tf_envs():
    d = Diagram('do-tf-envs', 680, 250)
    d.group(10, 10, 250, 230, 'modules/', k='hi')
    d.box(26, 46, 218, 52, 'web_service', 'variables, main, outputs', mono=True, sfs=10, k='hi')
    d.box(26, 110, 218, 52, 'network', 'VPC, subnets', mono=True, sfs=10)
    d.box(26, 174, 218, 52, 'database', 'RDS, backups', mono=True, sfs=10)
    for i, (env, size, k) in enumerate([('envs/dev', '1 x t3.micro', ''), ('envs/prod', '3 x t3.medium', 'ok')]):
        y = 20 + i * 120
        d.group(330, y, 340, 100, env, k=k)
        d.box(346, y + 34, 150, 52, 'main.tf', size, mono=True, sfs=10)
        d.box(510, y + 34, 144, 52, 'own state', 'own backend', k='warn', sfs=10)
        d.arrow([(344, y + 60), (262, 72 if i == 0 else 140)], 'uses' if i == 0 else None, lx=300, ly=y + 30, k='hi')
    return d.figure('Shared modules for web_service, network and database, used by envs/dev and envs/prod, which pass different sizes and each keep their own state',
                    'One copy of the logic, one folder per environment. Dev and prod differ only in the values they pass in, and can never touch each other\'s state.')


def count_foreach():
    d = Diagram('do-tf-count', 680, 220)
    d.text(160, 20, 'count: remove "backups"', fs=12, k='tb')
    rows = [('[0] logs', 'kept', 'ok'), ('[1] uploads', 'was backups: replaced!', 'bad'), ('[2] uploads', 'destroyed', 'bad')]
    for i, (a, b, k) in enumerate(rows):
        d.box(10, 36 + i * 58, 150, 46, a, mono=True, k=k, fs=12)
        d.text(170, 36 + i * 58 + 28, b, fs=11, k=k, anchor='start')
    d.text(510, 20, 'for_each: remove "backups"', fs=12, k='tb')
    rows = [('["logs"]', 'kept', 'ok'), ('["backups"]', 'destroyed, as asked', 'warn'), ('["uploads"]', 'kept', 'ok')]
    for i, (a, b, k) in enumerate(rows):
        d.box(360, 36 + i * 58, 150, 46, a, mono=True, k=k, fs=12)
        d.text(520, 36 + i * 58 + 28, b, fs=11, k=k, anchor='start')
    return d.figure('Removing the middle item: with count the later items are renumbered so uploads is replaced and destroyed; with for_each only backups is destroyed and the others are kept',
                    'count tracks resources by position, for_each by name. Removing one name only ever touches that one resource.')


FIGS = [
    ('devops/concepts-practices', 'Monoliths and microservices', mono_micro()),
    ('devops/how-it-all-fits-together', 'The journey of one change', journey(), 'h'),
    ('devops/infrastructure-as-code-with-terraform', 'The workflow: init, plan, apply, destroy', tf_workflow(), 'h'),
    ('devops/infrastructure-as-code-with-terraform', 'State, remote state and locking', tf_state(), 'end'),
    ('devops/configuration-management-with-ansible', 'How Ansible works', ansible(), 'h'),
    ('devops/monitoring-logging-alerting', 'Prometheus: the pull model', prometheus()),
    ('devops/monitoring-logging-alerting', 'SLI, SLO, SLA and the error budget, with numbers', budget(), 'end'),
    ('devops/yaml-in-15-minutes', 'YAML and JSON', yaml_json()),
    ('devops/a-complete-ci-cd-pipeline', 'The plan', pipeline_plan(), 'end'),
    ('devops/capstone-ship-an-app-end-to-end', "What you'll build", capstone()),
    ('devops/security-in-the-pipeline-devsecops', "Shift left: catch it where it's cheap", shift_left(), 'end'),
    ('devops/security-in-the-pipeline-devsecops', 'Least privilege for the pipeline itself', oidc(), 'end'),
    ('devops/gitops-with-argo-cd', 'Push versus pull deploys', push_pull(), 'end'),
    ('devops/gitops-with-argo-cd', 'How a new version gets deployed', gitops_flow(), 'h'),
    ('devops/terraform-in-practice-variables-modules-and-environments', 'Many of the same thing: count and for_each', count_foreach(), 'end'),
    ('devops/terraform-in-practice-variables-modules-and-environments', 'Environments: one folder each', tf_envs(), 'h'),
]
