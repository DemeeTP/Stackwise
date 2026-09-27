from build import watch, sources

CHAPTERS = [
{
'title': 'How Kubernetes works',
'html': '''
<p class="learn-lead">Docker runs containers on one machine. Kubernetes (K8s) runs them across a whole cluster of machines and keeps them healthy: you describe what you want running, and it works continuously to make reality match.</p>

<h4>Why it exists</h4>
<p>Once an app is split into many containers across many servers, doing it by hand breaks down: which server has room? What happens when a container crashes at 3 a.m., or a whole server dies? How do you roll out a new version without downtime, or add copies when traffic spikes? Kubernetes is a <b>container orchestrator</b> that handles all of this automatically: scheduling, self-healing, scaling, rolling updates and service discovery.</p>
<p>The core idea is <b>desired state</b>. You tell Kubernetes "I want 3 copies of this app running"; controllers constantly compare that with what's actually running and fix any difference. Kill a pod and a new one appears.</p>

<h4>Architecture: control plane and worker nodes</h4>
<p>A <b>cluster</b> is a set of machines called <b>nodes</b>. The <b>control plane</b> is the brain:</p>
<ul>
<li><b>API server</b>: the front door. Everything, including <code>kubectl</code> and the other components, talks to the cluster through it.</li>
<li><b>etcd</b>: a key-value database holding the whole cluster's state and configuration.</li>
<li><b>Scheduler</b>: decides which node each new pod should run on, based on free CPU and memory.</li>
<li><b>Controller manager</b>: runs the control loops that keep actual state matching desired state.</li>
</ul>
<p><b>Worker nodes</b> run your apps, and each one has:</p>
<ul>
<li><b>kubelet</b>: the agent that starts and watches the pods assigned to its node;</li>
<li>a <b>container runtime</b> (containerd) that actually runs the containers;</li>
<li><b>kube-proxy</b>: the networking rules that make Services work.</li>
</ul>
<p>You can run Kubernetes locally with <b>minikube</b> or <b>kind</b> for learning, or use a managed service (<b>EKS</b> on AWS, <b>GKE</b> on Google, <b>AKS</b> on Azure) where the cloud runs the control plane for you.</p>

''' + sources(
    watch('H_a5DTKSEjY', 108, 'Why Kubernetes exists'),
    watch('H_a5DTKSEjY', 330, 'Architecture: control plane vs data plane'),
    watch('s_o8dwzRlu4', 0, 'Kubernetes crash course'),
)
},
{
'title': 'Objects, manifests & kubectl',
'html': '''
<p class="learn-lead">You never tell Kubernetes "start this container on that server". You describe objects (a Deployment with 3 replicas, a Service in front of it) in YAML files, hand them to the cluster, and let the control plane work out the rest.</p>

<h4>The main objects</h4>
<ul>
<li><b>Pod</b>: the smallest unit, one (sometimes a few tightly coupled) containers sharing an IP. Pods are disposable and get replaced, never repaired.</li>
<li><b>Deployment</b>: manages identical pods for a stateless app: how many replicas, which image, how to roll out updates. You almost never create pods directly; you create a Deployment.</li>
<li><b>StatefulSet</b>: like a Deployment, but for databases and other stateful apps, giving each pod a stable name and its own storage.</li>
<li><b>Service</b>: a stable name and IP in front of a changing set of pods, load-balancing between them.</li>
<li><b>Ingress</b>: routes outside HTTP/HTTPS traffic to Services by hostname or path.</li>
<li><b>ConfigMap</b> and <b>Secret</b>: configuration and sensitive values kept outside the image and passed to pods as environment variables or files. Secrets are only base64-encoded by default, not encrypted, so access to them must be restricted.</li>
<li><b>Volume / PersistentVolumeClaim</b>: storage that outlives a pod.</li>
<li><b>Namespace</b>: a way to divide one cluster into separate areas (per team or per environment).</li>
</ul>

<h4>Manifests: describing what you want</h4>
<p>Objects are written as YAML files with four parts: <code>apiVersion</code>, <code>kind</code>, <code>metadata</code> (name, labels) and <code>spec</code> (the desired state). <b>Labels</b> and <b>selectors</b> connect things: the Service finds its pods because they carry the label it selects.</p>
<pre><code>apiVersion: apps/v1
kind: Deployment
metadata:
  name: web
spec:
  replicas: 3                        # keep 3 pods running
  selector:
    matchLabels: {app: web}
  template:                          # the pod blueprint
    metadata:
      labels: {app: web}
    spec:
      containers:
        - name: web
          image: demee/app:1.0
          ports: [{containerPort: 3000}]
          envFrom: [{configMapRef: {name: web-config}}]
---
apiVersion: v1
kind: Service
metadata:
  name: web
spec:
  selector: {app: web}               # send traffic to pods labelled app=web
  ports: [{port: 80, targetPort: 3000}]</code></pre>

<h4>kubectl: talking to the cluster</h4>
<pre><code>$ kubectl apply -f web.yaml          # create/update to match the file
$ kubectl get pods                   # also: deployments, services, nodes, all
$ kubectl describe pod web-6d9f...   # details and recent events (why it's failing)
$ kubectl logs -f web-6d9f...        # container output
$ kubectl exec -it web-6d9f... -- sh # shell inside the pod
$ kubectl scale deployment web --replicas=5
$ kubectl set image deployment/web web=demee/app:1.1   # rolling update
$ kubectl rollout undo deployment/web                   # roll back
$ kubectl delete -f web.yaml</code></pre>
<h4>What happens when you apply a file</h4>
<p><code>kubectl apply</code> sends the manifest to the <b>API server</b>, which checks it and saves it in <b>etcd</b>. The Deployment controller notices the new desired state and creates a ReplicaSet, which creates 3 pod objects. The <b>scheduler</b> sees pods with no node yet and assigns each one to a node with room. On those nodes the <b>kubelet</b> sees its new pods, tells the container runtime to pull the image and start the containers, and reports back. Finally the Service's endpoint list is updated so traffic reaches the new pods. Nothing talks to a node directly: every step goes through the API server.</p>
''' + sources(
    watch('s_o8dwzRlu4', 569, 'Main components: pod, service, ingress, configmap, secret, volume'),
    watch('s_o8dwzRlu4', 1588, 'Configuration files'),
    watch('s_o8dwzRlu4', 1959, 'minikube and kubectl'),
    watch('s_o8dwzRlu4', 2477, 'Demo: web app with MongoDB'),
)
},
]
