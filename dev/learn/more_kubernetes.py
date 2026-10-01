from build import watch, sources

# Chapters added in v167. They go after the existing ones so everyone's read ticks (stored by position) stay put.
MORE_CHAPTERS = [
{
'title': 'Your first cluster, hands-on',
'html': r'''
<p class="learn-lead">Reading about Pods and Services only goes so far. In this chapter you build a real Kubernetes cluster on your own laptop, deploy an app to it, reach it, scale it, update it, break it on purpose and clean up. Everything runs inside Docker, so it costs nothing and leaves nothing behind.</p>

<h4>kind or minikube?</h4>
<p>Both give you a working cluster on one machine. <b>kind</b> ("Kubernetes in Docker") runs each Kubernetes node as a Docker container: it starts in under a minute, is very light, and is what many CI pipelines use to test against a real cluster. <b>minikube</b> runs a single node in a container or VM and comes with handy add-ons (dashboard, ingress, metrics-server). Either is fine for learning; this chapter uses kind, and the minikube equivalents are at the end. You need Docker running (Linux chapter 11 sets it up).</p>

<h4>Install kubectl and kind</h4>
<p>On a Mac, <code>brew install kubectl kind</code> does both. On Linux or WSL (Intel/AMD machines), download the binaries:</p>
<pre><code># kubectl: the client you'll use for every cluster, local or cloud
$ curl -LO "https://dl.k8s.io/release/$(curl -L -s https://dl.k8s.io/release/stable.txt)/bin/linux/amd64/kubectl"
$ sudo install -m 0755 kubectl /usr/local/bin/kubectl

# kind: check kind.sigs.k8s.io for the newest version number
$ KIND_VERSION=v0.24.0
$ curl -Lo ./kind https://kind.sigs.k8s.io/dl/${KIND_VERSION}/kind-linux-amd64
$ chmod +x ./kind &amp;&amp; sudo mv ./kind /usr/local/bin/kind

$ kubectl version --client
$ kind version</code></pre>

<h4>Create the cluster</h4>
<pre><code>$ kind create cluster --name dev
Creating cluster "dev" ...
 ✓ Ensuring node image
 ✓ Preparing nodes
 ✓ Starting control-plane
Set kubectl context to "kind-dev"

$ kubectl get nodes
NAME                STATUS   ROLES           AGE   VERSION
dev-control-plane   Ready    control-plane   45s   v1.31.0    # yours may be newer</code></pre>
<p>kind also wrote the connection details into <code>~/.kube/config</code>, the <b>kubeconfig</b> file every kubectl command reads. That's why kubectl "just knows" where the cluster is.</p>

<h4>Contexts and namespaces</h4>
<p>A <b>context</b> in the kubeconfig is a saved combination of a cluster, a user and a default namespace. When you also work with a cloud cluster, switching context is how you choose which cluster a command hits, so always check before running anything destructive.</p>
<pre><code>$ kubectl config get-contexts        # all saved contexts, * marks the current one
$ kubectl config current-context
kind-dev
$ kubectl config use-context kind-dev</code></pre>
<p>A <b>namespace</b> is a folder inside a cluster. It groups related objects, lets two teams use the same names without clashing, and is the unit that access rules and resource quotas apply to. Every cluster starts with <code>default</code>, <code>kube-system</code> (Kubernetes' own parts) and a few others.</p>
<pre><code>$ kubectl create namespace shop
$ kubectl config set-context --current --namespace=shop   # make it the default
$ kubectl get pods -A                                     # -A: every namespace</code></pre>

<h4>Deploy an app</h4>
<p>Save this as <code>web.yaml</code>. It's a Deployment that keeps two copies of nginx running, and a Service that gives them one stable address:</p>
<pre><code>apiVersion: apps/v1
kind: Deployment
metadata:
  name: web
  namespace: shop
spec:
  replicas: 2
  selector:
    matchLabels: {app: web}
  template:
    metadata:
      labels: {app: web}
    spec:
      containers:
        - name: web
          image: nginx:1.27
          ports:
            - containerPort: 80
          resources:
            requests: {cpu: 50m, memory: 32Mi}
            limits: {memory: 128Mi}
---
apiVersion: v1
kind: Service
metadata:
  name: web
  namespace: shop
spec:
  selector: {app: web}
  ports:
    - port: 80
      targetPort: 80</code></pre>
<pre><code>$ kubectl apply -f web.yaml
deployment.apps/web created
service/web created
$ kubectl rollout status deployment/web
deployment "web" successfully rolled out
$ kubectl get deploy,rs,pods -o wide</code></pre>

<h4>Reach it</h4>
<p>The Service is type <code>ClusterIP</code>, so it's only reachable from inside the cluster. For testing from your laptop, <b>port-forward</b> opens a tunnel through kubectl:</p>
<pre><code>$ kubectl port-forward svc/web 8080:80
Forwarding from 127.0.0.1:8080 -&gt; 80
# in a second terminal:
$ curl -I localhost:8080
HTTP/1.1 200 OK
Server: nginx/1.27.x</code></pre>
<p>Port-forward is for you, not for users. Real traffic comes in through an Ingress or a LoadBalancer Service (Kubernetes chapter 4).</p>

<h4>Scale, update, roll back</h4>
<pre><code>$ kubectl scale deployment/web --replicas=4
$ kubectl set image deployment/web web=nginx:1.27-alpine   # container name = new image
$ kubectl rollout status deployment/web                    # watch pods being replaced one by one
$ kubectl rollout history deployment/web
$ kubectl rollout undo deployment/web                      # back to the previous version</code></pre>
<p>In real projects you'd change the image in <code>web.yaml</code> and <code>kubectl apply</code> it again, so the file in Git always matches what's running. The commands above are just the quickest way to see it happen.</p>

<h4>Break it on purpose</h4>
<p>Point the Deployment at an image that doesn't exist and watch how Kubernetes reports it:</p>
<pre><code>$ kubectl set image deployment/web web=nginx:does-not-exist
$ kubectl get pods
web-7c9d...   0/1   ImagePullBackOff   0   30s
$ kubectl describe pod web-7c9d...      # read the Events at the bottom
  Failed to pull image "nginx:does-not-exist": ... not found
$ kubectl rollout undo deployment/web   # fix it</code></pre>
<p>Notice the old pods kept serving while the broken ones failed: a rolling update only removes old pods when new ones become ready. Now delete a pod by hand with <code>kubectl delete pod &lt;name&gt;</code> and run <code>kubectl get pods</code> again. A new one appears within seconds, because the ReplicaSet always works back to the number you asked for.</p>

<h4>Run your own image</h4>
<p>The cluster's nodes are containers, so they can't see images you've only built on your laptop. Load them in first:</p>
<pre><code>$ docker build -t myapp:dev .
$ kind load docker-image myapp:dev --name dev
# then use image: myapp:dev in the Deployment</code></pre>
<p>Use a real tag like <code>dev</code>, not <code>latest</code>: with <code>latest</code>, Kubernetes always tries to pull from a registry and fails with ImagePullBackOff.</p>

<h4>Clean up</h4>
<pre><code>$ kubectl delete namespace shop     # deletes everything inside it
$ kind delete cluster --name dev    # removes the whole cluster</code></pre>

<h4>The same steps on minikube</h4>
<pre><code>$ minikube start                          # instead of kind create cluster
$ minikube image load myapp:dev           # instead of kind load docker-image
$ minikube service web -n shop --url      # prints a URL that reaches the Service
$ minikube addons enable ingress          # a ready-made Ingress controller
$ minikube delete</code></pre>

<h4>Common problems</h4>
<ul>
<li><b><code>The connection to the server localhost:8080 was refused</code></b>: kubectl has no cluster to talk to. Check <code>kubectl config get-contexts</code>, and that Docker (and the kind containers) are running.</li>
<li><b>Pods stuck in <code>Pending</code></b>: <code>kubectl describe pod</code> usually says <code>Insufficient cpu</code> or <code>memory</code>. Give Docker Desktop more resources, or lower the requests.</li>
<li><b>ImagePullBackOff for your own image</b>: you forgot <code>kind load</code>, or used the <code>latest</code> tag.</li>
<li><b>Changes "don't apply"</b>: you're in a different namespace or context than you think. <code>kubectl config get-contexts</code> shows both.</li>
</ul>
''' + sources(
    watch('s_o8dwzRlu4', 1959, 'Minikube and kubectl: a local cluster'),
    watch('s_o8dwzRlu4', 3940, 'Interacting with the cluster'),
    watch('H_a5DTKSEjY', 209, 'Ways to run Kubernetes'),
)
},
{
'title': 'Helm, Jobs, CronJobs & DaemonSets',
'html': r'''
<p class="learn-lead">Deployments are for apps that run forever. Real clusters also run one-off tasks, tasks on a timetable, and agents that must sit on every node, and most third-party software (monitoring, ingress controllers, databases) is installed with Helm rather than hand-written YAML. This chapter covers all four.</p>

<h4>Jobs: run to completion</h4>
<p>A <b>Job</b> runs a pod until it finishes successfully, retrying if it fails. Database migrations, a one-time data import or a report are typical Jobs.</p>
<pre><code>apiVersion: batch/v1
kind: Job
metadata:
  name: migrate-db
spec:
  backoffLimit: 3                  # retry a failed pod at most 3 times
  activeDeadlineSeconds: 600       # give up after 10 minutes in total
  ttlSecondsAfterFinished: 3600    # delete the finished Job an hour later
  template:
    spec:
      restartPolicy: Never         # Jobs need Never or OnFailure
      containers:
        - name: migrate
          image: ghcr.io/you/myapp:1.4.0
          command: ["python", "manage.py", "migrate"]</code></pre>
<pre><code>$ kubectl apply -f job.yaml
$ kubectl get jobs
NAME         STATUS     COMPLETIONS   DURATION   AGE
migrate-db   Complete   1/1           12s        40s
$ kubectl logs job/migrate-db</code></pre>

<h4>CronJobs: Jobs on a timetable</h4>
<p>A <b>CronJob</b> creates a Job on a schedule, written in the same five-field format as Linux cron (Linux chapter 9).</p>
<pre><code>apiVersion: batch/v1
kind: CronJob
metadata:
  name: nightly-backup
spec:
  schedule: "0 2 * * *"            # 02:00 every day
  timeZone: "Europe/London"        # without it, the schedule uses the cluster's time zone (usually UTC)
  concurrencyPolicy: Forbid        # don't start a new run while the last one is still going
  successfulJobsHistoryLimit: 3
  failedJobsHistoryLimit: 3
  jobTemplate:
    spec:
      backoffLimit: 2
      template:
        spec:
          restartPolicy: OnFailure
          containers:
            - name: backup
              image: ghcr.io/you/backup:1.0
              args: ["--target", "s3://my-backups"]</code></pre>
<p>Waiting until 2 a.m. to see whether it works is no fun, so trigger a run by hand:</p>
<pre><code>$ kubectl create job backup-test --from=cronjob/nightly-backup
$ kubectl get cronjob nightly-backup     # LAST SCHEDULE shows when it last fired</code></pre>
<p>Set <code>suspend: true</code> in the spec to pause a CronJob without deleting it.</p>

<h4>DaemonSets: one pod on every node</h4>
<p>A <b>DaemonSet</b> runs exactly one copy of a pod on every node (or every node matching a selector), and adds one automatically when a node joins. It's how clusters run node-level agents: log collectors like Fluent Bit, the Prometheus node exporter, and networking plugins.</p>
<pre><code>apiVersion: apps/v1
kind: DaemonSet
metadata:
  name: node-exporter
  namespace: monitoring
spec:
  selector:
    matchLabels: {app: node-exporter}
  template:
    metadata:
      labels: {app: node-exporter}
    spec:
      tolerations:                         # also run on control-plane nodes
        - key: node-role.kubernetes.io/control-plane
          effect: NoSchedule
      containers:
        - name: node-exporter
          image: prom/node-exporter:v1.8.2
          ports:
            - containerPort: 9100</code></pre>

<h4>Which workload for which job</h4>
<ul>
<li><b>Deployment</b>: stateless apps that run forever and can be copied freely (web servers, APIs).</li>
<li><b>StatefulSet</b>: apps where each copy needs its own identity and storage (databases, queues).</li>
<li><b>DaemonSet</b>: one per node (agents and collectors).</li>
<li><b>Job</b>: run once until done.</li>
<li><b>CronJob</b>: run on a schedule.</li>
</ul>

<h4>Helm: a package manager for Kubernetes</h4>
<p>Installing something like a full monitoring stack by hand means dozens of YAML files. <b>Helm</b> packages them as a <b>chart</b>: templates plus a <code>values.yaml</code> file of settings you can override. Installing a chart creates a <b>release</b>, which Helm can upgrade, list and roll back as one unit.</p>
<pre><code># install Helm (on a Mac: brew install helm)
$ curl https://raw.githubusercontent.com/helm/helm/main/scripts/get-helm-3 | bash

$ helm repo add prometheus-community https://prometheus-community.github.io/helm-charts
$ helm repo update
$ helm search repo prometheus-community
$ helm show values prometheus-community/kube-prometheus-stack &gt; defaults.yaml   # every setting you can change

$ helm install monitoring prometheus-community/kube-prometheus-stack \
    --namespace monitoring --create-namespace -f my-values.yaml

$ helm list -A                         # releases in every namespace
$ helm upgrade monitoring prometheus-community/kube-prometheus-stack -n monitoring -f my-values.yaml
$ helm history monitoring -n monitoring
$ helm rollback monitoring 1 -n monitoring
$ helm uninstall monitoring -n monitoring</code></pre>

<h4>Values: changing a chart's settings</h4>
<p>You never edit a chart's templates; you override its values, either in a file (best, because it goes in Git) or with <code>--set</code> for a one-off:</p>
<pre><code># my-values.yaml
grafana:
  adminPassword: change-me
  persistence:
    enabled: true
alertmanager:
  enabled: false</code></pre>
<pre><code>$ helm template monitoring prometheus-community/kube-prometheus-stack -f my-values.yaml | less   # see the YAML without installing
$ helm upgrade --install myapp ./chart -n prod --set image.tag=1.4.0                              # install or upgrade: safe to rerun</code></pre>
<p><code>helm upgrade --install</code> is what CI pipelines use: it works whether or not the release already exists.</p>

<h4>Your own chart</h4>
<pre><code>$ helm create myapp       # makes Chart.yaml, values.yaml and templates/
$ helm lint myapp
$ helm install myapp ./myapp -n shop</code></pre>
<p>Inside <code>templates/</code>, values are filled in with Go templating, for example <code>image: "{{ .Values.image.repository }}:{{ .Values.image.tag }}"</code>. Start by changing <code>values.yaml</code> and reading what each template does with it.</p>

<h4>Common problems</h4>
<ul>
<li><b><code>cannot re-use a name that is still in use</code></b>: a release with that name exists. Use <code>helm upgrade --install</code>, or pick another name.</li>
<li><b>A Job retries forever, or never</b>: check <code>backoffLimit</code> and <code>restartPolicy</code>; <code>kubectl describe job</code> shows each attempt.</li>
<li><b>A CronJob never fires</b>: check <code>suspend</code>, the time zone, and the schedule (crontab.guru explains any expression). If a run is missed by more than <code>startingDeadlineSeconds</code>, it's skipped.</li>
<li><b>A DaemonSet has fewer pods than nodes</b>: some nodes have taints the pods don't tolerate, or a <code>nodeSelector</code> excludes them.</li>
</ul>
''' + sources(
    watch('s_o8dwzRlu4', 1186, 'Deployment & StatefulSet'),
    watch('H_a5DTKSEjY', 495, 'Data plane objects'),
)
},
]
