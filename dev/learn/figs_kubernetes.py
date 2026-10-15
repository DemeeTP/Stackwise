"""v176 diagrams for the Kubernetes chapters (see dg.py and figures.py)."""
from dg import Diagram


def architecture():
    d = Diagram('k8s-arch', 680, 330)
    kc = d.box(10, 20, 120, 50, 'kubectl', 'you', k='warn', mono=True)
    d.group(150, 10, 520, 120, 'control plane: the brain', k='hi')
    api = d.box(166, 40, 130, 70, 'API server', 'the front door', k='hi', sfs=10)
    d.box(312, 40, 104, 70, 'etcd', 'all state', sfs=10)
    d.box(428, 40, 110, 70, 'scheduler', 'picks nodes', sfs=10)
    d.box(550, 40, 106, 70, 'controller', ['manager', 'keeps it so'], sfs=10)
    d.link(kc, api, side='h')
    for i in range(2):
        x = 150 + i * 266
        d.group(x, 160, 254, 160, f'worker node {i + 1}')
        d.box(x + 12, 188, 112, 40, 'kubelet', fs=12)
        d.box(x + 130, 188, 112, 40, 'kube-proxy', fs=12)
        d.box(x + 12, 236, 230, 32, 'containerd (runtime)', fs=11, bold=False)
        for j in range(3):
            d.box(x + 12 + j * 78, 276, 70, 34, 'pod', k='ok', fs=12)
        d.arrow([(231, 112), (x + 68, 186)], dash=True)
    return d.figure('A Kubernetes cluster: kubectl talks to the API server in the control plane, next to etcd, the scheduler and the controller manager; worker nodes run kubelet, kube-proxy, containerd and pods',
                    'Everything goes through the API server, kubectl included. The control plane decides; the kubelet on each worker node makes it happen.')


def apply_flow():
    steps = [('1 kubectl apply', 'sends the manifest', 'warn'), ('2 API server', 'checks, saves to etcd', 'hi'),
             ('3 controllers', 'Deployment -> 3 pods', ''), ('4 scheduler', 'picks a node each', ''),
             ('5 kubelet', 'pulls image, starts', ''), ('6 Service', 'endpoints updated', 'ok')]
    d = Diagram('k8s-apply', 680, 200)
    boxes = []
    for i, (a, b, k) in enumerate(steps):
        row, col = divmod(i, 3)
        x = 10 + (col if row == 0 else 2 - col) * 230
        boxes.append(d.box(x, 20 + row * 110, 200, 60, a, b, k=k, sfs=11))
    for i in range(5):
        if i == 2:
            d.link(boxes[2], boxes[3], side='v')
        else:
            d.link(boxes[i], boxes[i + 1], side='h')
    return d.figure('What kubectl apply sets off: the API server saves the manifest, controllers create pods, the scheduler places them, kubelets start them and the Service starts sending traffic',
                    'Six components, one shared source of truth. Each one watches the API server for work and writes its result back there.')


def hierarchy():
    d = Diagram('k8s-hierarchy', 680, 220)
    dep = d.box(250, 10, 180, 52, 'Deployment: web', 'image: web:1.1', k='hi', sfs=11)
    rs = d.box(150, 92, 200, 52, 'ReplicaSet web-7d9f', 'replicas: 3', k='ok', sfs=11, fs=12)
    old = d.box(400, 92, 200, 52, 'ReplicaSet web-5c4b', 'replicas: 0 (web:1.0)', k='mut', sfs=10, fs=12)
    d.link(dep, rs, side='v')
    d.arrow([(380, 64), (500, 90)], 'kept for rollback', dash=True, lx=480, ly=74, lfs=10)
    for j in range(3):
        p = d.box(40 + j * 140, 170, 120, 40, f'pod {j + 1}', k='ok')
        d.arrow([(250, 146), (p.cx, 168)], k='ok')
    return d.figure('A Deployment owns a ReplicaSet with three replicas, which owns three pods; the old ReplicaSet from the previous version is kept at zero for rollbacks',
                    'You edit the Deployment. It makes a ReplicaSet per version, and each ReplicaSet keeps its pod count right. Rolling back just scales the old one up again.')


def rolling():
    d = Diagram('k8s-rolling', 680, 250)
    rows = [['1', '1', '1'], ['1', '1', '1', '2s'], ['1', '1', '2', '2s'], ['1', '2', '2', '2s'], ['2', '2', '2']]
    notes = ['3 pods of v1', 'surge: a v2 pod starts', 'v2 ready: one v1 removed', 'and again', 'done: 3 pods of v2']
    for i, (row, note) in enumerate(zip(rows, notes)):
        y = 14 + i * 46
        d.text(10, y + 23, f'step {i}', fs=11, k='t2', anchor='start')
        for j, p in enumerate(row):
            k = 'hi' if p.startswith('2') else ''
            lab = 'v2' if p.startswith('2') else 'v1'
            d.box(80 + j * 86, y, 76, 34, lab, 'starting' if p.endswith('s') else None, k=k if not p.endswith('s') else 'warn', fs=12, sfs=9)
        d.text(440, y + 22, note, fs=12, anchor='start', k='ok tb' if i == 4 else 't2')
    return d.figure('A rolling update with maxSurge 1 and maxUnavailable 0: one v2 pod starts, and only once it is ready is one v1 pod removed, until all three run v2',
                    'There are always at least 3 ready pods, so users never notice. If a new pod never becomes ready, the rollout simply stops there.')


def ports():
    d = Diagram('k8s-ports', 680, 220)
    c = d.box(10, 20, 150, 52, 'outside client', 'curl node-ip:30080', sfs=10)
    n = d.box(210, 20, 150, 52, 'nodePort 30080', 'on every node', k='warn', mono=False, sfs=10)
    s = d.box(410, 20, 120, 52, 'port 80', 'Service web', k='hi', sfs=10)
    p = d.box(570, 20, 100, 52, ':8080', 'targetPort', k='ok', mono=True, sfs=10)
    o = d.box(260, 130, 220, 52, 'another pod', 'http://web:80', sfs=11)
    d.link(c, n)
    d.link(n, s)
    d.link(s, p)
    d.arrow([(482, 156), (470, 156), (470, 74)], 'inside the cluster', lx=520, ly=110, lfs=10, k='hi')
    return d.figure('Three ports: an outside client hits nodePort 30080 on any node, which leads to the Service port 80, which forwards to targetPort 8080 on the pod; other pods use web:80 directly',
                    'Read it right to left: the app listens on <code>targetPort</code>, the Service exposes <code>port</code>, and <code>nodePort</code> exists only for traffic from outside.')


def ingress():
    d = Diagram('k8s-ingress', 680, 240)
    u = d.box(10, 90, 120, 56, 'users', 'the internet')
    ic = d.box(170, 80, 170, 76, 'ingress controller', ['shop.example.com', 'TLS ends here'], k='hi', sfs=10, fs=12)
    a = d.box(400, 30, 130, 52, 'svc: web', 'path /', sfs=10)
    b = d.box(400, 150, 130, 52, 'svc: api', 'path /api', sfs=10)
    for j in range(2):
        d.box(570, 20 + j * 36, 100, 30, 'web pod', k='ok', fs=11)
        d.box(570, 140 + j * 36, 100, 30, 'api pod', k='ok', fs=11)
    d.link(u, ic)
    d.arrow([(342, 104), (398, 56)], '/', lx=370, ly=70)
    d.arrow([(342, 132), (398, 176)], '/api', lx=362, ly=172)
    d.arrow([(532, 56), (568, 40)], k='ok')
    d.arrow([(532, 56), (568, 70)], k='ok')
    d.arrow([(532, 176), (568, 160)], k='ok')
    d.arrow([(532, 176), (568, 190)], k='ok')
    return d.figure('Users reach one ingress controller, which routes / to the web Service and /api to the api Service, each with its own pods',
                    'One entry point, many apps. The Ingress object only holds the rules; the controller is the program that actually receives the traffic.')


def storage():
    d = Diagram('k8s-storage', 680, 200)
    p = d.box(10, 60, 130, 60, 'pod', 'mounts /uploads', k='ok', sfs=10)
    c = d.box(190, 60, 140, 60, 'PVC: uploads', 'asks for 5Gi', k='hi', sfs=10)
    v = d.box(380, 60, 120, 60, 'PV', 'the volume', sfs=10)
    sc = d.box(380, 150, 120, 44, 'StorageClass', fs=12, k='warn')
    disk = d.box(550, 60, 120, 60, 'real disk', 'cloud SSD', sfs=10)
    d.link(p, c, 'uses')
    d.link(c, v, 'bound')
    d.link(v, disk)
    d.arrow([(440, 148), (440, 122)], k='warn')
    d.text(520, 180, 'creates it on demand', fs=11, k='warn', anchor='start')
    d.text(260, 22, 'the pod can be replaced; the claim and the data stay', fs=12)
    return d.figure('A pod mounts a PersistentVolumeClaim asking for 5Gi; it is bound to a PersistentVolume that the StorageClass created on a real cloud disk',
                    'The pod only knows its claim. The StorageClass turns that claim into a real disk, so the data outlives any single pod.')


def port_forward():
    d = Diagram('k8s-port-forward', 680, 220)
    d.group(10, 10, 660, 200, 'your laptop')
    t = d.box(26, 50, 170, 56, 'curl', 'localhost:8080', k='warn', mono=True, sfs=11)
    pf = d.box(26, 130, 170, 56, 'kubectl', 'port-forward', mono=True, sfs=11)
    d.group(250, 40, 404, 156, 'kind cluster (a Docker container)', k='hi')
    s = d.box(270, 90, 150, 56, 'svc/web', ':80  ClusterIP', mono=True, sfs=10, k='hi')
    pod = d.box(480, 90, 150, 56, 'pod: nginx', ':80', k='ok', sfs=10)
    d.link(t, pf, side='v')
    d.arrow([(198, 158), (268, 128)], 'tunnel', lx=226, ly=132)
    d.link(s, pod)
    return d.figure('On your laptop, curl to localhost:8080 goes through kubectl port-forward, which tunnels into the kind cluster to the web Service and on to an nginx pod',
                    'A ClusterIP Service is invisible from outside the cluster. Port-forward borrows kubectl\'s connection to reach it, for you only, while the command runs.')


def workload_tree():
    d = Diagram('k8s-workloads', 680, 324)
    d.box(250, 10, 180, 44, 'runs forever?', k='hi')
    d.box(40, 96, 200, 44, 'one per node?')
    d.box(440, 96, 200, 44, 'on a schedule?')
    d.arrow([(300, 56), (150, 94)], 'yes', lx=210, ly=68)
    d.arrow([(380, 56), (530, 94)], 'no, it finishes', lx=500, ly=68)
    d.box(10, 184, 120, 44, 'DaemonSet', k='ok')
    d.box(170, 184, 160, 44, 'own storage?', fs=12)
    d.arrow([(110, 142), (72, 182)], 'yes', lx=76, ly=160)
    d.arrow([(170, 142), (240, 182)], 'no', lx=222, ly=158)
    d.box(420, 184, 110, 44, 'CronJob', k='ok')
    d.box(560, 184, 110, 44, 'Job', k='ok')
    d.arrow([(510, 142), (476, 182)], 'yes', lx=478, ly=160)
    d.arrow([(570, 142), (612, 182)], 'no', lx=608, ly=160)
    d.box(100, 270, 140, 44, 'StatefulSet', k='ok')
    d.box(270, 270, 140, 44, 'Deployment', k='ok')
    d.arrow([(225, 230), (172, 268)], 'yes', lx=184, ly=248)
    d.arrow([(275, 230), (338, 268)], 'no', lx=322, ly=246)
    return d.figure('Choosing a workload: runs forever and one per node means DaemonSet; runs forever with its own storage means StatefulSet, otherwise Deployment; finishes on a schedule means CronJob, otherwise Job',
                    'Two questions settle most cases: does it run forever, and does each copy need something of its own (a node, a disk, a schedule)?')


FIGS = [
    ('kubernetes/how-kubernetes-works', 'Architecture: control plane and worker nodes', architecture(), 'end'),
    ('kubernetes/objects-manifests-kubectl', 'What happens when you apply a file', apply_flow(), 'h'),
    ('kubernetes/deployments-rollouts-scaling', 'Deployment, ReplicaSet, Pod', hierarchy()),
    ('kubernetes/deployments-rollouts-scaling', 'Rolling updates', rolling()),
    ('kubernetes/services-ingress-networking', 'port, targetPort, nodePort', ports(), 'h'),
    ('kubernetes/services-ingress-networking', 'Ingress: HTTP routing from outside', ingress()),
    ('kubernetes/config-secrets-storage-debugging', 'Persistent storage: PVC and StorageClass', storage()),
    ('kubernetes/your-first-cluster-hands-on', 'Reach it', port_forward()),
    ('kubernetes/helm-jobs-cronjobs-daemonsets', 'Which workload for which job', workload_tree(), 'h'),
]
