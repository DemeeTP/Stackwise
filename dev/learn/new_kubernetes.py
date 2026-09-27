from build import watch, sources

NEW_CHAPTERS = [
{
'title': 'Deployments, rollouts & scaling',
'html': r'''
<p class="learn-lead">A Deployment is how you run a stateless app on Kubernetes: it keeps the right number of pods alive, replaces them one by one when you ship a new version, and lets you roll back in one command. This chapter shows a production-shaped Deployment and everything you do with it after the first <code>kubectl apply</code>.</p>

<h4>Deployment, ReplicaSet, Pod</h4>
<p>A Deployment doesn't create pods itself. It creates a <b>ReplicaSet</b>, whose only job is "keep exactly N pods matching this template running". The pod names show the chain:</p>
<pre><code>$ kubectl get deploy,rs,pods -l app=web
deployment.apps/web              3/3
replicaset.apps/web-7c9d8f6b5    3         # deployment name + template hash
pod/web-7c9d8f6b5-x2kq9          Running   # replicaset name + random suffix</code></pre>
<p>Every time you change the pod <b>template</b> (image, env vars, resources...), the Deployment creates a <i>new</i> ReplicaSet and shifts pods from the old one to the new one. Old ReplicaSets are kept, scaled to 0, which is what makes rollback possible. Changing only <code>replicas</code> doesn't start a rollout.</p>

<h4>A production-shaped Deployment</h4>
<pre><code>apiVersion: apps/v1
kind: Deployment
metadata:
  name: web
  labels:
    app: web
spec:
  replicas: 3
  revisionHistoryLimit: 5            # old ReplicaSets kept for rollback (default 10)
  selector:
    matchLabels:
      app: web                       # can't be changed after creation
  strategy:
    type: RollingUpdate
    rollingUpdate:
      maxSurge: 1                    # at most 1 extra pod during a rollout
      maxUnavailable: 0              # never go below 3 ready pods
  template:
    metadata:
      labels:
        app: web
    spec:
      containers:
        - name: web
          image: demee/app:1.1
          ports:
            - containerPort: 3000
          resources:
            requests:                # what the scheduler reserves on a node
              cpu: 100m              # 0.1 of a CPU core
              memory: 128Mi
            limits:                  # hard ceiling
              cpu: 500m              # above this: throttled (slowed down)
              memory: 256Mi          # above this: container is OOMKilled
          startupProbe:              # allows up to 30 x 5s = 150s to start
            httpGet:
              path: /healthz
              port: 3000
            periodSeconds: 5
            failureThreshold: 30
          readinessProbe:            # ready to receive traffic?
            httpGet:
              path: /ready
              port: 3000
            periodSeconds: 5
          livenessProbe:             # still alive, or stuck?
            httpGet:
              path: /healthz
              port: 3000
            periodSeconds: 10
            failureThreshold: 3</code></pre>
<p><b>Requests</b> are used for scheduling: a pod only goes to a node with that much unreserved CPU and memory. <b>Limits</b> are enforced while it runs. CPU is measured in cores or millicores (<code>500m</code> = half a core), memory in <code>Mi</code>/<code>Gi</code> (mebibytes/gibibytes).</p>

<h4>Liveness vs readiness vs startup probes</h4>
<div class="learn-table-wrap"><table class="learn-table"><thead><tr><th>Probe</th><th>Question it asks</th><th>When it fails</th></tr></thead><tbody>
<tr><td><b>startup</b></td><td>Has the app finished starting?</td><td>The other two probes wait until it succeeds. If it never does, the container is restarted</td></tr>
<tr><td><b>readiness</b></td><td>Can it handle requests right now?</td><td>The pod is taken out of the Service's endpoints (gets no traffic). <i>Not</i> restarted</td></tr>
<tr><td><b>liveness</b></td><td>Is it alive, or hung?</td><td>The kubelet kills and restarts the container</td></tr>
</tbody></table></div>
<p>A probe can be <code>httpGet</code> (any 200-399 status passes), <code>tcpSocket</code>, <code>exec</code> (a command must exit 0) or <code>grpc</code>. Defaults if you don't set them: every 10 s, 1 s timeout, 3 failures in a row. Two classic mistakes: a liveness probe that checks the database (the database blips and every pod restarts at once), and a liveness probe with no startup probe on a slow-starting app (it gets killed before it's up, forever: CrashLoopBackOff).</p>

<h4>Rolling updates</h4>
<p>With <code>RollingUpdate</code>, Kubernetes starts new pods and removes old ones gradually, only moving on as new pods become <b>ready</b>. Two knobs control the pace:</p>
<ul>
<li><code>maxSurge</code>: how many pods <i>above</i> the desired count may exist during the rollout.</li>
<li><code>maxUnavailable</code>: how many pods <i>below</i> the desired count may be unavailable.</li>
</ul>
<p>Both default to 25%; surge rounds up and unavailable rounds down, so with 3 replicas the default is also 1 and 0. The other strategy, <code>Recreate</code>, deletes all old pods before creating new ones: brief downtime, but useful when two versions must never run at the same time.</p>
<pre><code>$ kubectl set image deployment/web web=demee/app:1.2    # or edit the YAML and apply
$ kubectl rollout status deployment/web                 # waits and reports progress
$ kubectl annotate deployment/web kubernetes.io/change-cause="bump to 1.2"
$ kubectl rollout history deployment/web                # revisions + change-cause
$ kubectl rollout history deployment/web --revision=3   # what revision 3 contained
$ kubectl rollout undo deployment/web                   # back to the previous revision
$ kubectl rollout undo deployment/web --to-revision=2
$ kubectl rollout restart deployment/web                # new pods, same spec</code></pre>
<p>If new pods never become ready, the rollout simply stalls: with <code>maxUnavailable: 0</code> the old pods keep serving. After <code>progressDeadlineSeconds</code> (default 600) <code>rollout status</code> reports that the deployment exceeded its progress deadline. Kubernetes does <b>not</b> roll back by itself; that's your <code>rollout undo</code>. Note that an undo is recorded as a new revision number.</p>

<h4>Scaling by hand</h4>
<pre><code>$ kubectl scale deployment/web --replicas=5</code></pre>
<p>Remember that the next <code>kubectl apply</code> of your YAML sets <code>replicas</code> back to whatever the file says.</p>

<h4>Autoscaling with a HorizontalPodAutoscaler</h4>
<p>An HPA changes <code>replicas</code> for you based on metrics:</p>
<pre><code>apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: web
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: web
  minReplicas: 3
  maxReplicas: 10
  metrics:
    - type: Resource
      resource:
        name: cpu
        target:
          type: Utilization
          averageUtilization: 70     # % of the pods' CPU *request*</code></pre>
<p>It aims for <code>desired = ceil(current replicas &times; current usage / target)</code>: 3 pods averaging 140% against a 70% target becomes 6. Scaling up is quick; by default it waits 5 minutes of lower load before scaling down, to avoid flapping.</p>
<ul>
<li>Utilization is a percentage of <b>requests</b>, so the containers must have CPU requests set.</li>
<li>It needs <b>metrics-server</b> installed. Test with <code>kubectl top pods</code>: if that errors, so will the HPA, and <code>kubectl get hpa</code> shows <code>&lt;unknown&gt;</code> in the TARGETS column. On minikube: <code>minikube addons enable metrics-server</code>; elsewhere apply the manifest from the metrics-server GitHub releases.</li>
<li>When an HPA owns a Deployment, remove <code>replicas</code> from the Deployment YAML, or every apply will fight the autoscaler.</li>
</ul>
<pre><code>$ kubectl get hpa web --watch        # current vs target, replica count
$ kubectl describe hpa web           # events explain every scaling decision</code></pre>
''' + sources(
    watch('s_o8dwzRlu4', 1186, 'Deployment and StatefulSet'),
)
},
{
'title': 'Services, Ingress & networking',
'html': r'''
<p class="learn-lead">Pods come and go, and every new pod gets a new IP address. Services give a group of pods one stable name and address, Ingress brings outside HTTP traffic in by hostname and path, and NetworkPolicies decide who may talk to whom.</p>

<h4>The pod network</h4>
<p>Every pod gets its own IP, and every pod can reach every other pod directly, across nodes, without NAT. A <b>CNI plugin</b> (Calico, Cilium, Flannel and others) builds that network. Because pod IPs change whenever a pod is replaced, nothing should ever be hard-coded to one: you talk to a <b>Service</b> instead.</p>

<h4>Service types</h4>
<p><b>ClusterIP</b> (the default) gives a virtual IP reachable only inside the cluster. Right for anything internal: APIs, databases, caches.</p>
<pre><code>apiVersion: v1
kind: Service
metadata:
  name: web
spec:
  type: ClusterIP
  selector:
    app: web                  # all ready pods with this label
  ports:
    - name: http
      port: 80                # the Service's port
      targetPort: 3000        # the container's port</code></pre>
<p><b>NodePort</b> also opens the same port (range 30000-32767) on <i>every</i> node, so <code>http://&lt;any-node-ip&gt;:30080</code> reaches the pods. Fine for labs, rarely used directly in production.</p>
<pre><code>apiVersion: v1
kind: Service
metadata:
  name: web-nodeport
spec:
  type: NodePort
  selector:
    app: web
  ports:
    - port: 80
      targetPort: 3000
      nodePort: 30080         # omit it and Kubernetes picks one</code></pre>
<p><b>LoadBalancer</b> asks the cloud provider (EKS, GKE, AKS) for a real external load balancer with a public IP. Locally, <code>minikube tunnel</code> fills that role; on bare metal you need something like MetalLB, otherwise EXTERNAL-IP stays <code>&lt;pending&gt;</code>.</p>
<pre><code>apiVersion: v1
kind: Service
metadata:
  name: web-public
spec:
  type: LoadBalancer
  selector:
    app: web
  ports:
    - port: 80
      targetPort: 3000</code></pre>

<h4>port, targetPort, nodePort</h4>
<div class="learn-table-wrap"><table class="learn-table"><thead><tr><th>Field</th><th>Where it listens</th><th>Who uses it</th></tr></thead><tbody>
<tr><td><code>port</code></td><td>On the Service's ClusterIP</td><td>Other pods: <code>http://web:80</code></td></tr>
<tr><td><code>targetPort</code></td><td>On the pod (the <code>containerPort</code>); can also be a port <i>name</i></td><td>The Service forwards here. Defaults to <code>port</code></td></tr>
<tr><td><code>nodePort</code></td><td>On every node's IP (30000-32767)</td><td>Clients outside the cluster (NodePort/LoadBalancer only)</td></tr>
</tbody></table></div>

<h4>Selectors and endpoints</h4>
<p>A Service finds its pods purely by <b>label selector</b>, and only pods that pass their readiness probe receive traffic. The list of current pod IPs is kept in <b>EndpointSlices</b>:</p>
<pre><code>$ kubectl describe svc web                       # "Endpoints:" line
$ kubectl get endpointslices -l kubernetes.io/service-name=web
$ kubectl get pods -l app=web --show-labels      # do the labels really match?</code></pre>
<p>A Service with no endpoints is the number one reason for "connection refused": either the selector doesn't match the pod labels (a typo, <code>app: Web</code> vs <code>app: web</code>) or no pod is ready.</p>

<h4>Cluster DNS</h4>
<p>CoreDNS gives every Service a DNS name of the form <code>&lt;service&gt;.&lt;namespace&gt;.svc.cluster.local</code> (<code>cluster.local</code> is the default cluster domain):</p>
<ul>
<li>from the same namespace: <code>web</code></li>
<li>from another namespace: <code>web.shop</code></li>
<li>fully qualified: <code>web.shop.svc.cluster.local</code></li>
</ul>
<pre><code>$ kubectl run tmp --rm -it --image=busybox:1.36 --restart=Never -- \
    nslookup web.shop.svc.cluster.local
$ kubectl run tmp --rm -it --image=busybox:1.36 --restart=Never -- \
    wget -qO- http://web.shop</code></pre>
<p>A ClusterIP is virtual (it's implemented by kube-proxy's forwarding rules), so it usually doesn't answer <code>ping</code>. Test with a real request instead. A <b>headless</b> Service (<code>clusterIP: None</code>) has no virtual IP at all: its DNS name returns the pod IPs directly, which is what StatefulSets use.</p>

<h4>Ingress: HTTP routing from outside</h4>
<p>Instead of one LoadBalancer per Service, an <b>Ingress</b> routes many hostnames and paths through one entry point. The Ingress object is only a set of rules: an <b>ingress controller</b> (Traefik, HAProxy, F5 NGINX, your cloud's controller...) must be installed to actually carry them out. Without one, the Ingress just sits there with no address.</p>
<pre><code>apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: shop
spec:
  ingressClassName: traefik          # must match: kubectl get ingressclass
  tls:
    - hosts:
        - shop.example.com
      secretName: shop-tls           # a kubernetes.io/tls Secret
  rules:
    - host: shop.example.com
      http:
        paths:
          - path: /api
            pathType: Prefix         # /api and /api/..., not /apix
            backend:
              service:
                name: api
                port:
                  number: 80
          - path: /
            pathType: Prefix
            backend:
              service:
                name: web
                port:
                  number: 80</code></pre>
<pre><code>$ kubectl create secret tls shop-tls --cert=tls.crt --key=tls.key
$ kubectl get ingress shop                  # ADDRESS column = controller's IP
$ curl -H "Host: shop.example.com" http://&lt;address&gt;/api/health   # test before DNS exists</code></pre>
<p>The longest matching path wins, so <code>/api/health</code> goes to <code>api</code> and everything else to <code>web</code>. <code>pathType</code> can be <code>Prefix</code>, <code>Exact</code> or <code>ImplementationSpecific</code>.</p>
<div class="learn-callout">The widely used community controller <b>ingress-nginx</b> was retired by the Kubernetes project in March 2026: no more releases or security fixes. Existing installs keep working, but new clusters should choose another controller. The newer <b>Gateway API</b> is the long-term successor to Ingress and is worth learning next.</div>

<h4>kubectl port-forward</h4>
<p>For quick access from your laptop without exposing anything:</p>
<pre><code>$ kubectl port-forward svc/web 8080:80         # localhost:8080 -&gt; Service port 80
$ kubectl port-forward pod/web-7c9d8f6b5-x2kq9 9229:9229   # e.g. a debugger port</code></pre>
<p>It connects to a <i>single</i> pod behind the Service (no load balancing) and stops when you press Ctrl+C. Great for debugging, never for real traffic.</p>

<h4>NetworkPolicy: a firewall for pods</h4>
<p>By default any pod can reach any other pod. A NetworkPolicy restricts that. Once a pod is selected by a policy for <code>Ingress</code>, everything not explicitly allowed is denied. This lets only the web pods reach the database:</p>
<pre><code>apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: db-allow-web
spec:
  podSelector:
    matchLabels:
      app: db                  # the pods being protected
  policyTypes:
    - Ingress
  ingress:
    - from:
        - podSelector:
            matchLabels:
              app: web
      ports:
        - protocol: TCP
          port: 5432</code></pre>
<p>Policies are enforced by the CNI plugin. Calico and Cilium do; plain Flannel doesn't, and there the policy is silently ignored.</p>
''' + sources(
    watch('s_o8dwzRlu4', 739, 'Service and Ingress'),
)
},
{
'title': 'Config, secrets, storage & debugging',
'html': r'''
<p class="learn-lead">The same image should run in every environment, with settings, passwords and data supplied from outside. This chapter covers ConfigMaps, Secrets and persistent storage, then the four pod errors you'll meet most often and the exact commands that explain each one.</p>

<h4>ConfigMaps</h4>
<p>A ConfigMap holds non-secret settings as key-value pairs. Create it from the command line or from YAML:</p>
<pre><code>$ kubectl create configmap web-config \
    --from-literal=LOG_LEVEL=info \
    --from-file=app.yaml               # key = file name, value = file contents
$ kubectl create configmap web-env --from-env-file=web.env   # KEY=value lines
$ kubectl get configmap web-config -o yaml</code></pre>
<pre><code>apiVersion: v1
kind: ConfigMap
metadata:
  name: web-config
data:
  LOG_LEVEL: info
  app.yaml: |
    port: 3000
    cache: true</code></pre>

<h4>Secrets</h4>
<pre><code>$ kubectl create secret generic db-cred \
    --from-literal=username=app \
    --from-literal=password='S3cr3t!'
$ kubectl get secret db-cred -o jsonpath='{.data.password}'
UzNjcjN0IQ==
$ echo 'UzNjcjN0IQ==' | base64 -d
S3cr3t!</code></pre>
<p>That's the important lesson: Secret values are only <b>base64-encoded, not encrypted</b>. Anyone allowed to read Secrets in the namespace can decode them in one command. In YAML, <code>data:</code> expects base64 (<code>echo -n 'S3cr3t!' | base64</code>, where <code>-n</code> avoids encoding a newline) and <code>stringData:</code> takes plain text. To actually protect them: restrict access with RBAC, enable encryption at rest for etcd (off by default in a self-managed cluster), and never commit Secret YAML to git; use Sealed Secrets, SOPS or the External Secrets Operator instead.</p>

<h4>Using them in a pod</h4>
<pre><code>apiVersion: v1
kind: Pod
metadata:
  name: web
spec:
  containers:
    - name: web
      image: demee/app:1.1
      env:
        - name: LOG_LEVEL
          valueFrom:
            configMapKeyRef:
              name: web-config
              key: LOG_LEVEL
        - name: DB_PASSWORD
          valueFrom:
            secretKeyRef:
              name: db-cred
              key: password
      volumeMounts:
        - name: config
          mountPath: /etc/web          # file appears as /etc/web/app.yaml
          readOnly: true
  volumes:
    - name: config
      configMap:
        name: web-config
        items:
          - key: app.yaml
            path: app.yaml</code></pre>
<p><code>envFrom</code> with a <code>configMapRef</code> or <code>secretRef</code> imports every key at once. Secrets can be mounted as files too (<code>secret: {secretName: db-cred}</code>). One behaviour to remember: <b>environment variables are read once, at container start</b>. Edit the ConfigMap and running pods keep the old values until <code>kubectl rollout restart deployment/web</code>. Mounted files do update in place after a short delay (except when mounted with <code>subPath</code>).</p>

<h4>Persistent storage: PVC and StorageClass</h4>
<p>A pod's filesystem is lost when the pod is replaced. For data that must survive, the pod uses a <b>PersistentVolumeClaim</b> (PVC): a request for storage. A <b>StorageClass</b> describes a kind of storage (a cloud SSD, a local path) and creates a matching <b>PersistentVolume</b> (PV) automatically when a claim appears.</p>
<pre><code>apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: uploads
spec:
  accessModes:
    - ReadWriteOnce            # mountable by one node at a time
  storageClassName: standard   # omit to use the cluster's default class
  resources:
    requests:
      storage: 5Gi</code></pre>
<pre><code>$ kubectl get storageclass     # the default one is marked "(default)"
$ kubectl get pvc              # STATUS should become Bound</code></pre>
<p>In the pod spec: <code>volumes: [{name: uploads, persistentVolumeClaim: {claimName: uploads}}]</code> plus a <code>volumeMounts</code> entry. Worth knowing:</p>
<ul>
<li><b>Access modes</b>: <code>ReadWriteOnce</code> is what most block storage supports; <code>ReadWriteMany</code> (many nodes at once) needs shared storage such as NFS or a cloud file service. A 3-replica Deployment sharing one RWO claim fails once pods land on different nodes.</li>
<li>Many classes use <code>WaitForFirstConsumer</code>: the PVC stays <code>Pending</code> until a pod uses it. That's normal.</li>
<li>Dynamically created volumes usually have reclaim policy <code>Delete</code>: <b>delete the PVC and the disk and its data are gone</b>.</li>
</ul>

<h4>StatefulSets, briefly</h4>
<p>Databases need more than a Deployment gives them. A <b>StatefulSet</b> gives each pod a stable name (<code>db-0</code>, <code>db-1</code>), starts them in order, and through <code>volumeClaimTemplates</code> gives each pod its own PVC that follows it when it's rescheduled. It needs a headless Service named in <code>serviceName</code>, which gives each pod a DNS name like <code>db-0.db</code>.</p>
<pre><code>apiVersion: apps/v1
kind: StatefulSet
metadata:
  name: db
spec:
  serviceName: db
  replicas: 1
  selector:
    matchLabels:
      app: db
  template:
    metadata:
      labels:
        app: db
    spec:
      containers:
        - name: postgres
          image: postgres:16
          env:
            - name: POSTGRES_PASSWORD
              valueFrom:
                secretKeyRef:
                  name: db-cred
                  key: password
            - name: PGDATA             # subfolder: some disks have lost+found at the root
              value: /var/lib/postgresql/data/pgdata
          volumeMounts:
            - name: data
              mountPath: /var/lib/postgresql/data
  volumeClaimTemplates:
    - metadata:
        name: data
      spec:
        accessModes: ["ReadWriteOnce"]
        resources:
          requests:
            storage: 10Gi</code></pre>
<p>Deleting or scaling down a StatefulSet leaves its PVCs behind by default, so the data isn't lost by accident.</p>

<h4>Debugging: the three commands</h4>
<pre><code>$ kubectl get pods                               # STATUS and RESTARTS
$ kubectl describe pod web-7c9d8f6b5-x2kq9       # config, Last State, and Events at the bottom
$ kubectl logs web-7c9d8f6b5-x2kq9 --previous    # output of the crashed container
$ kubectl get events --sort-by=.metadata.creationTimestamp   # everything, in order</code></pre>
<p>Plain <code>kubectl logs</code> shows the <i>current</i> container, which may have just restarted and printed nothing useful yet. <code>--previous</code> shows the one that died.</p>

<div class="learn-table-wrap"><table class="learn-table"><thead><tr><th>Status</th><th>What it means</th><th>Where to look</th><th>Typical fix</th></tr></thead><tbody>
<tr><td><b>Pending</b></td><td>The scheduler can't place the pod on any node</td><td><code>describe pod</code> events: <code>0/3 nodes are available: 3 Insufficient cpu</code>, or <code>unbound immediate PersistentVolumeClaims</code></td><td>Lower requests, add nodes, fix the PVC or the nodeSelector/taints</td></tr>
<tr><td><b>ImagePullBackOff</b> / <b>ErrImagePull</b></td><td>The node can't download the image</td><td><code>describe pod</code> events: <code>not found</code>, <code>pull access denied</code>, <code>401 Unauthorized</code></td><td>Fix the name/tag; for private registries add <code>imagePullSecrets</code></td></tr>
<tr><td><b>CrashLoopBackOff</b></td><td>The container keeps starting and exiting; restarts wait longer each time (up to 5 minutes)</td><td><code>logs --previous</code>; <code>describe</code> shows <code>Last State: Terminated</code> with its exit code</td><td>Fix the app error, missing config, or a too-strict liveness probe</td></tr>
<tr><td><b>OOMKilled</b></td><td>The container used more memory than its limit</td><td><code>describe pod</code>: <code>Reason: OOMKilled</code>, <code>Exit Code: 137</code>; <code>kubectl top pod</code></td><td>Raise <code>limits.memory</code> or fix the leak</td></tr>
<tr><td><b>CreateContainerConfigError</b></td><td>A referenced ConfigMap or Secret (or key) doesn't exist</td><td><code>describe pod</code>: e.g. <code>secret "db-cred" not found</code></td><td>Create it in the <i>same namespace</i>, check the key name</td></tr>
</tbody></table></div>

<p>An OOMKilled container often shows as <code>CrashLoopBackOff</code> in <code>kubectl get pods</code>; the real reason is in <code>Last State</code>:</p>
<pre><code>$ kubectl describe pod web-7c9d8f6b5-x2kq9
    State:          Waiting
      Reason:       CrashLoopBackOff
    Last State:     Terminated
      Reason:       OOMKilled
      Exit Code:    137</code></pre>
<p>For a private registry, create the pull secret once and reference it from the pod spec:</p>
<pre><code>$ kubectl create secret docker-registry regcred \
    --docker-server=ghcr.io --docker-username=demee --docker-password=&lt;token&gt;
# in the pod spec:
#   imagePullSecrets:
#     - name: regcred</code></pre>
<p>And when the image has no shell for <code>kubectl exec</code>, attach a temporary debug container that shares the app container's processes:</p>
<pre><code>$ kubectl debug -it web-7c9d8f6b5-x2kq9 --image=busybox:1.36 --target=web</code></pre>
''' + sources(
    watch('s_o8dwzRlu4', 871, 'ConfigMap and Secret'),
    watch('s_o8dwzRlu4', 1072, 'Volume'),
    watch('s_o8dwzRlu4', 1186, 'Deployment and StatefulSet'),
)
},
]
