"""v176 diagrams for the Cloud chapters (see dg.py and figures.py)."""
from dg import Diagram


def service_models():
    layers = ['your data', 'your app', 'runtime', 'operating system', 'virtualisation', 'servers + storage', 'networking']
    cols = [('on-premises', 7), ('IaaS', 4), ('PaaS', 2), ('SaaS', 0)]   # how many layers from the top you manage
    d = Diagram('cloud-models', 680, 330)
    for ci, (name, mine) in enumerate(cols):
        x = 140 + ci * 135
        d.text(x + 60, 20, name, fs=13, k='tb')
        for li, layer in enumerate(layers):
            y = 32 + li * 38
            d.box(x, y, 120, 32, '', k='hi' if li < mine else 'ok', r=3)
    for li, layer in enumerate(layers):
        d.text(130, 32 + li * 38 + 21, layer, fs=11, anchor='end')
    d.box(140, 300, 120, 24, 'you manage', k='hi', fs=11)
    d.box(275, 300, 170, 24, 'the provider runs it', k='ok', fs=11)
    return d.figure('Who manages what: on-premises you run all seven layers; with IaaS the provider runs virtualisation, servers and networking; with PaaS also the OS and runtime; with SaaS everything',
                    'Moving right, the provider takes over more of the stack. You give up control in exchange for less to patch, secure and keep running.')


def regions():
    d = Diagram('cloud-regions', 680, 240)
    d.group(10, 10, 450, 220, 'region: eu-central-1 (Frankfurt)', k='hi')
    for i, z in enumerate(['a', 'b', 'c']):
        x = 26 + i * 146
        d.group(x, 44, 130, 170, f'AZ eu-central-1{z}')
        d.box(x + 14, 78, 102, 40, 'data centre', fs=11, bold=False)
        d.box(x + 14, 130, 102, 40, 'data centre', fs=11, bold=False)
        d.text(x + 65, 196, 'own power', fs=10)
    d.box(500, 30, 170, 52, 'edge location', 'CDN cache near users', k='warn', sfs=10)
    d.box(500, 100, 170, 52, 'edge location', 'CDN cache near users', k='warn', sfs=10)
    d.text(585, 190, 'many more edge locations', fs=11, anchor='middle')
    d.text(585, 208, 'than regions', fs=11, anchor='middle')
    return d.figure('A region such as eu-central-1 holds three availability zones, each with its own data centres and power; edge locations sit closer to users and cache content',
                    'Spread an app over at least two AZs and one building failing doesn\'t take it down. Regions are for distance and data rules; edges are for speed.')


def scaling():
    d = Diagram('cloud-scaling', 680, 220)
    d.text(160, 22, 'vertical: scale up', fs=13, k='tb')
    d.box(20, 110, 90, 60, 'small', '2 vCPU', sfs=10)
    d.box(170, 60, 140, 140, 'bigger', '16 vCPU, 64 GB', k='hi', sfs=10)
    d.arrow([(112, 140), (168, 140)], 'resize', lx=140, ly=130, lfs=10)
    d.text(160, 214, 'a ceiling, and usually a restart', fs=11, k='bad')
    d.text(510, 22, 'horizontal: scale out', fs=13, k='tb')
    lb = d.box(440, 40, 140, 40, 'load balancer', k='hi', fs=12)
    for j in range(3):
        b = d.box(370 + j * 100, 120, 90, 56, 'app', '2 vCPU', k='ok', sfs=10)
        d.arrow([(510, 82), (b.cx, 118)], k='ok')
    d.text(510, 214, 'no ceiling, but the app must be stateless', fs=11, k='ok')
    return d.figure('Vertical scaling swaps a small machine for a bigger one; horizontal scaling adds more identical machines behind a load balancer',
                    'Scaling out is how the cloud handles real traffic: add a machine when busy, remove it when quiet. It only works if any machine can serve any request.')


def compute_spectrum():
    d = Diagram('cloud-compute', 680, 190)
    opts = [('EC2', 'a whole VM', ''), ('EKS', 'Kubernetes', ''), ('ECS Fargate', 'just containers', 'hi'), ('Lambda', 'just a function', 'ok')]
    for i, (a, b, k) in enumerate(opts):
        d.box(10 + i * 170, 40, 150, 60, a, b, k=k, sfs=11)
    d.arrow([(20, 130), (650, 130)], k='hi')
    d.text(20, 154, 'more control, more to look after', fs=12, anchor='start')
    d.text(650, 154, 'less to manage, more limits', fs=12, anchor='end')
    d.text(340, 180, 'you patch the OS only on the far left; Lambda has a 15-minute limit', fs=11, k='t2')
    return d.figure('AWS compute options from most control to least to manage: EC2, EKS, ECS on Fargate, Lambda',
                    'Start from the right and move left only when you hit a limit. Every step left buys control and costs you patching, scaling and security work.')


def three_tier():
    d = Diagram('cloud-3tier', 680, 400)
    d.box(250, 6, 180, 36, 'internet gateway', k='warn', fs=12)
    d.group(10, 52, 660, 340, 'VPC 10.0.0.0/16', k='hi')
    d.text(178, 84, 'AZ a', fs=12, k='tb')
    d.text(502, 84, 'AZ b', fs=12, k='tb')
    tiers = [('public', ['ALB + NAT', 'ALB + NAT'], 'warn'), ('private app', ['app (EC2/ECS)', 'app (EC2/ECS)'], 'hi'),
             ('private data', ['RDS primary', 'RDS standby'], 'ok')]
    for ti, (name, labels, k) in enumerate(tiers):
        y = 96 + ti * 100
        for zi in range(2):
            x = 26 + zi * 324
            d.group(x, y, 304, 76, name)
            d.box(x + 60, y + 26, 184, 40, labels[zi], k=k, fs=12)
    d.arrow([(320, 44), (200, 120)], k='warn')
    d.arrow([(360, 44), (480, 120)], k='warn')
    d.text(340, 66, '80/443', fs=10, k='warn')
    for cx in (178, 502):
        d.arrow([(cx, 164), (cx, 220)], k='hi')
        d.arrow([(cx, 264), (cx, 320)], k='ok')
    d.text(190, 188, 'only from the LB', fs=10, k='ta', anchor='start')
    d.text(190, 288, '5432 only from the app tier', fs=10, k='ok', anchor='start')
    d.arrow([(272, 342), (408, 342)], 'sync', k='ok', both=True, lx=340, ly=334, lk='ok')
    return d.figure('A three-tier VPC across two availability zones: public subnets hold the load balancer and NAT, private app subnets hold the app servers, private data subnets hold the RDS primary and standby',
                    'Each tier only accepts traffic from the tier above it. Nothing but the load balancer has a public address, and the database has no route to the internet at all.')


def storage_kinds():
    d = Diagram('cloud-storage', 680, 220)
    kinds = [('EBS', ['block: a disk', 'for one instance', 'lives in one AZ']), ('EFS', ['file: a shared', 'NFS folder for', 'many instances']),
             ('S3', ['object: files over', 'an HTTP API, for', 'anything, anywhere'])]
    for i, (n, sub) in enumerate(kinds):
        x = 10 + i * 228
        d.box(x, 10, 204, 112, n, sub, k='hi' if i == 2 else '', fs=18, sfs=11)
    d.box(62, 166, 100, 40, 'EC2', k='ok', fs=12)
    d.arrow([(112, 164), (112, 124)], k='ok')
    for j in range(3):
        d.box(254 + j * 64, 170, 56, 34, 'EC2', k='ok', fs=11)
        d.arrow([(282 + j * 64, 168), (310 + (j - 1) * 30, 124)], k='ok')
    d.box(480, 166, 190, 40, 'apps, browsers, CLI', k='ok', fs=12)
    d.arrow([(575, 164), (570, 124)], k='ok')
    return d.figure('Three kinds of storage: EBS is a block disk for one instance, EFS is a shared file system for many instances, S3 stores objects reached over HTTP by anything',
                    'Ask who needs to read it. One server: EBS. Many servers sharing a folder: EFS. Anything with credentials, including browsers: S3.')


def charges():
    d = Diagram('cloud-charges', 680, 230)
    net = d.box(10, 90, 130, 56, 'internet', 'users, you')
    d.group(220, 10, 450, 210, 'AWS region', k='hi')
    a = d.box(250, 60, 160, 60, 'AZ a', 'EC2 + EBS', sfs=11)
    b = d.box(490, 60, 160, 60, 'AZ b', 'EC2 + EBS', sfs=11)
    d.arrow([(142, 100), (248, 80)], 'in: free', k='ok', lx=190, ly=78, lk='ok')
    d.arrow([(248, 108), (142, 130)], 'out: charged', k='bad', lx=196, ly=152, lk='bad')
    d.arrow([(412, 90), (488, 90)], 'charged', k='warn', both=True, lx=450, ly=82, lk='warn')
    d.text(445, 156, 'running: per second or hour', fs=11, anchor='middle')
    d.text(445, 176, 'stored: per GB-month   requests: per million', fs=11, anchor='middle')
    d.text(445, 200, 'a stopped instance still pays for its disk and IPv4', fs=11, k='bad', anchor='middle')
    return d.figure('How AWS charges: data coming in from the internet is free, data going out is charged, traffic between availability zones is charged, and compute, storage and requests are metered',
                    'Most surprise bills come from things left running or from data leaving AWS. Check the pricing page for each service; prices differ by region.')


FIGS = [
    ('cloud/what-cloud-computing-is', 'Service models: IaaS, PaaS, SaaS and FaaS', service_models(), 'end'),
    ('cloud/what-cloud-computing-is', 'Regions, availability zones and edge locations', regions(), 'end'),
    ('cloud/cloud-computing-aws', 'Scaling', scaling()),
    ('cloud/compute-virtual-machines-containers-serverless', 'Which one to pick', compute_spectrum(), 'h'),
    ('cloud/cloud-networking-security', 'A typical three-tier layout', three_tier(), 'h'),
    ('cloud/storage-databases-in-the-cloud', 'Block, file and object compared', storage_kinds(), 'h'),
    ('cloud/costs-the-free-tier-the-aws-cli', 'How AWS charges', charges()),
]
