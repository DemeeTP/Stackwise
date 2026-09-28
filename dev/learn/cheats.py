"""Minimal cheat sheets: one short line per item, one block per Learn chapter.
term starting with '`' is shown as code, otherwise bold."""
import html, os

C = {
'Linux': [
 ('Getting around', [
  ('`pwd', 'Where am I'), ('`ls -la', 'List all, with details'), ('`cd dir', 'Go into a folder'),
  ('`cd ..', 'Up one level'), ('`cd', 'Back home'), ('`cat file', 'Print a file'),
  ('`less file', 'Scroll a long file'), ('`tail -f log', 'Follow a log live'),
  ('`mkdir -p a/b', 'Make folders'), ('`cp -r a b', 'Copy'), ('`mv a b', 'Move or rename'),
  ('`rm -r dir', 'Delete (no undo)'), ('`find . -name "*.log"', 'Find files by name'),
  ('/etc', 'Config files'), ('/var/log', 'Logs'), ('/home', 'User folders'), ('~', 'Your home folder'),
 ]),
 ('Permissions & users', [
  ('rwx', 'Read, write, execute'), ('r=4 w=2 x=1', 'Add them per role'),
  ('`chmod 755 f', 'rwx r-x r-x (scripts)'), ('`chmod 644 f', 'rw- r-- r-- (files)'),
  ('`chmod 600 key', 'Only you (secrets)'), ('`chmod +x f', 'Make runnable'),
  ('`chown user:group f', 'Change owner'), ('`sudo cmd', 'Run one command as root'),
  ('`usermod -aG sudo u', 'Give a user sudo'), ('`su user', 'Switch user'),
 ]),
 ('Processes & services', [
  ('`ps aux', 'All processes'), ('`top` / `htop', 'Live CPU and memory'),
  ('`kill PID', 'Ask to stop (SIGTERM)'), ('`kill -9 PID', 'Force stop (SIGKILL)'),
  ('`systemctl status svc', 'Is it running?'), ('`systemctl restart svc', 'Restart it'),
  ('`systemctl enable svc', 'Start on boot'), ('`journalctl -u svc -f', 'Service logs'),
  ('`crontab -e', 'Schedule jobs'), ('0 3 * * *', 'Cron: daily at 03:00'),
 ]),
 ('Packages, disks & archives', [
  ('`apt update', 'Refresh package list'), ('`apt upgrade', 'Update installed'),
  ('`apt install pkg', 'Install'), ('`dnf install pkg', 'Install (Red Hat family)'),
  ('`df -h', 'Disk space per drive'), ('`du -sh dir', 'Size of a folder'), ('`free -h', 'Memory'),
  ('`tar -czf a.tar.gz dir', 'Pack and compress'), ('`tar -xzf a.tar.gz', 'Extract'),
 ]),
 ('Text, pipes & redirection', [
  ('`a | b', "Pipe a's output into b"), ('`> file', 'Write (overwrite)'), ('`>> file', 'Append'),
  ('`2> file', 'Errors only'), ('`2>&1', 'Errors with output'),
  ('`grep -i word f', 'Find lines'), ('`grep -r word dir', 'Search a folder'),
  ('`wc -l', 'Count lines'), ('`sort | uniq -c', 'Count duplicates'),
  ('`awk \'{print $1}\'', 'First column'), ('`sed \'s/a/b/g\'', 'Replace text'),
  ('`export X=1', 'Set env variable'), ('`history', 'Past commands'),
 ]),
 ('Remote servers & SSH', [
  ('`ssh user@host', 'Remote shell (port 22)'), ('`ssh-keygen -t ed25519', 'Make a key pair'),
  ('`ssh-copy-id user@host', 'Install your public key'), ('private key', 'Never share it'),
  ('`scp f user@host:/path', 'Copy to server'), ('`rsync -avz a/ host:b/', 'Sync a folder'),
  ('`ufw allow 443', 'Open a port'), ('`ufw enable', 'Turn firewall on'),
  ('reverse proxy', 'Nginx forwards to your app'), ('`certbot --nginx', 'Free HTTPS'),
 ]),
 ('Debugging & editing', [
  ('`uname -a', 'Kernel and machine'), ('`cat /etc/os-release', 'Which distro'),
  ('`diff a b', 'Compare files'), ('`curl -I url', 'Is the site answering?'),
  ('`vim f', 'Edit: i type, Esc, :wq save'), ('`:q!', 'Quit Vim without saving'),
  ('`nano f', 'Simple editor'), ('#!/bin/bash', 'Script first line'),
  ('`$1`, `$?', 'First arg, last exit code'), ('`set -e', 'Stop script on error'),
 ]),
],
'Python': [
 ('Syntax & types', [
  ('int float str bool', 'Core types'), ('None', 'No value'), ('`type(x)', 'What type is it'),
  ('`int("5")', 'Convert'), ('`input()', 'Always returns str'), ('`f"Hi {name}"', 'f-string'),
  ('indentation', 'Defines blocks (4 spaces)'), ('`# comment', 'Ignored'),
  ('mutable', 'list, dict, set'), ('immutable', 'str, tuple, int'),
 ]),
 ('Operators', [
  ('`7 / 2', '3.5 (always float)'), ('`7 // 2', '3 (floor)'), ('`7 % 2', '1 (remainder)'),
  ('`2 ** 3', '8 (power)'), ('`==', 'Same value'), ('`is', 'Same object (use for None)'),
  ('`and or not', 'Boolean logic'), ('`in', 'Membership'), ('falsy', '0, "", [], {}, None'),
  ('`a[-1]', 'Last item'), ('`a[1:3]', 'Items 1 and 2'),
 ]),
 ('Control flow & functions', [
  ('`if / elif / else', 'First match wins'), ('`for x in items', 'Loop over items'),
  ('`while cond', 'Loop while true'), ('`range(5)', '0 to 4'), ('`break', 'Leave loop'),
  ('`continue', 'Next iteration'), ('`pass', 'Do nothing'), ('`def f(x, y=1)', 'Function with default'),
  ('`return', 'Give a value back'), ('`*args **kwargs', 'Extra arguments'),
 ]),
 ('Data structures', [
  ('list [ ]', 'Ordered, changeable'), ('tuple ( )', 'Ordered, fixed'), ('dict {k: v}', 'Look up by key'),
  ('set { }', 'Unique items'), ('`.append(x)', 'Add to list'), ('`d.get(k, default)', 'Safe dict lookup'),
  ('`d.items()', 'Key, value pairs'), ('`set(lst)', 'Remove duplicates'),
  ('`[x*2 for x in a]', 'List comprehension'), ('`enumerate(a)', 'Index + item'),
 ]),
 ('OOP & errors', [
  ('`class Dog:', 'Blueprint'), ('`__init__', 'Runs on creation'), ('`self', 'This object'),
  ('`class Puppy(Dog):', 'Inherit'), ('`try / except', 'Catch errors'), ('`else', 'Ran if no error'),
  ('`finally', 'Always runs'), ('`raise ValueError()', 'Throw an error'),
 ]),
 ('Modules, files & DevOps', [
  ('`import os', 'Load a module'), ('`pip install pkg', 'Install from PyPI'),
  ('`python3 -m venv .venv', 'Project environment'), ('requirements.txt', 'Pinned packages'),
  ('`with open(f) as fh', 'Auto-closing file'), ('"r" "w" "a"', 'Read, overwrite, append'),
  ('`json.load / dump', 'JSON file <-> dict'), ('`requests.get(url)', 'Call an API'),
  ('boto3', 'AWS from Python'), ('`__name__ == "__main__"', 'Only when run directly'),
 ]),
],
'Networking': [
 ('Models & addressing', [
  ('OSI 7 layers', 'Physical, Data link, Network, Transport, Session, Presentation, Application'),
  ('TCP/IP 4 layers', 'Link, Internet, Transport, Application'), ('MAC', 'Local hardware address'),
  ('IPv4', '32 bits, 192.168.1.10'), ('IPv6', '128 bits, hex'),
  ('Private ranges', '10/8, 172.16/12, 192.168/16'), ('/24', '256 addresses'), ('/16', '65,536 addresses'),
  ('DHCP', 'Hands out IPs'), ('Default gateway', 'Router for other networks'),
  ('NAT', 'Many private IPs share one public'),
 ]),
 ('Protocols, ports & DNS', [
  ('TCP', 'Reliable, ordered, handshake'), ('UDP', 'Fast, no guarantees'), ('ICMP', 'Used by ping'),
  ('22', 'SSH'), ('53', 'DNS'), ('80 / 443', 'HTTP / HTTPS'), ('5432 / 3306', 'Postgres / MySQL'),
  ('A / AAAA', 'Name to IPv4 / IPv6'), ('CNAME', 'Name to another name'), ('MX', 'Mail servers'),
  ('TXT', 'Verification text'), ('TTL', 'How long answers are cached'),
 ]),
 ('HTTP & REST', [
  ('GET', 'Read'), ('POST', 'Create'), ('PUT / PATCH', 'Replace / update'), ('DELETE', 'Remove'),
  ('2xx', 'Success'), ('3xx', 'Redirect'), ('401 / 403', 'Not logged in / not allowed'),
  ('404', 'Not found'), ('500', 'App crashed'), ('502', 'Proxy got no answer from app'),
  ('HTTPS', 'HTTP over TLS'), ('Stateless', 'Cookies or tokens carry login'),
  ('`curl -v url', 'See the whole exchange'),
 ]),
 ('Security & cloud networking', [
  ('Firewall', 'Allow or block by port/IP'), ('VPN', 'Encrypted tunnel into a network'),
  ('Load balancer', 'Spreads traffic, checks health'), ('Reverse proxy', 'Front door for an app'),
  ('CDN', 'Cached copies near users'), ('VPC', 'Your private cloud network'),
  ('Public subnet', 'Has internet gateway route'), ('Private subnet', 'No inbound internet'),
  ('NAT gateway', 'Outbound only for private'), ('Security group', 'Firewall per instance'),
 ]),
 ('Docker & Kubernetes networking', [
  ('Bridge network', 'Default container network'), ('`-p 8080:80', 'Host port -> container port'),
  ('Container DNS', 'Reach others by name'), ('Overlay', 'Network across hosts'),
  ('Pod IP', 'Every pod gets one'), ('CNI', 'Plugin that wires pods'),
  ('Service', 'Stable name for changing pods'), ('ClusterIP / NodePort / LoadBalancer', 'Service types'),
  ('kube-proxy', 'Makes Services route'), ('Ingress', 'HTTP routing from outside'),
  ('NetworkPolicy', 'Firewall between pods'),
 ]),
 ('Troubleshooting', [
  ('`dig name', 'What does DNS say'), ('`ping host', 'Reachable?'), ('`traceroute host', 'Where it breaks'),
  ('`nc -zv host 443', 'Is the port open?'), ('`ss -tulpn', 'What is listening'),
  ('`curl -v url', 'Does the app answer?'), ('`ip a` / `ip route', 'My IPs and routes'),
  ('`nmap host', 'Scan open ports'), ('`tcpdump', 'Capture packets'),
 ]),
],
'Git': [
 ('Basics', [
  ('Git', 'Version control tool, local'), ('GitHub / GitLab', 'Hosts repos online'),
  ('Commit', 'Snapshot with a message'), ('Hash', 'Unique commit ID'),
  ('Working dir -> staging -> repo', 'The three areas'), ('.gitignore', 'Files Git ignores'),
  ('`git config --global user.name', 'Set your name'),
 ]),
 ('Core workflow', [
  ('`git init', 'New repository'), ('`git clone url', 'Copy an existing repo'),
  ('`git status', "What's changed"), ('`git add .', 'Stage everything'),
  ('`git commit -m "msg"', 'Save staged changes'), ('`git log --oneline', 'History'),
  ('`git diff', 'Unstaged changes'), ('`git push', 'Upload commits'),
  ('`git rm --cached f', 'Stop tracking, keep file'),
 ]),
 ('Branching & merging', [
  ('`git switch -c name', 'New branch'), ('`git switch main', 'Change branch'),
  ('`git merge name', 'Bring a branch in'), ('Fast-forward', 'Just moves the label'),
  ('Conflict', 'Same lines changed: fix, add, commit'), ('`git rebase main', 'Replay on top (unshared only)'),
  ('HEAD', 'Where you are now'), ('Detached HEAD', 'Not on a branch'),
 ]),
 ('Undoing & inspecting', [
  ('`git restore f', 'Discard edits'), ('`git restore --staged f', 'Unstage'),
  ('`git commit --amend', 'Fix last commit'), ('`git reset --soft HEAD~1', 'Undo commit, keep changes'),
  ('`git reset --hard', 'Throw changes away'), ('`git revert hash', 'Safe undo for pushed commits'),
  ('`git stash` / `pop', 'Shelve work'), ('`git blame f', 'Who changed each line'),
  ('`git reflog', 'Recover lost commits'),
 ]),
 ('Remotes & collaboration', [
  ('origin', 'Default remote name'), ('`git push -u origin main', 'First push'),
  ('`git fetch', 'Download, no merge'), ('`git pull', 'Fetch + merge'),
  ('Pull request', 'Propose a merge, get review'), ('Fork', 'Your copy on GitHub'),
  ('`git tag v1.0', 'Label a release'),
 ]),
 ('GitHub Actions & GitLab CI', [
  ('.github/workflows/*.yml', 'Actions workflow files'), ('on:', 'Events that trigger it'),
  ('jobs / steps', 'What runs'), ('runs-on', 'Which runner'), ('uses:', 'Ready-made action'),
  ('secrets.NAME', 'Stored secrets'), ('.gitlab-ci.yml', 'GitLab pipeline file'),
  ('stages', 'Run in order'), ('Runner / executor', 'Where GitLab jobs run'),
  ('Docker in Docker', 'Build images inside CI'),
 ]),
],
'Docker': [
 ('Containers & images', [
  ('Image', 'Read-only package'), ('Layer', 'One step of an image, cached'),
  ('Container', 'Running image'), ('Registry', 'Stores images (Docker Hub, ECR)'),
  ('Tag', 'Version, e.g. nginx:1.27'), ('latest', 'Tag used when none given'),
  ('Container vs VM', 'Shares host kernel, starts in seconds'),
  ('dockerd', 'Engine that runs containers'),
 ]),
 ('Working with Docker', [
  ('`docker pull img', 'Download image'), ('`docker run -d -p 8080:80 img', 'Start in background'),
  ('`docker ps -a', 'All containers'), ('`docker logs -f c', 'Container output'),
  ('`docker exec -it c sh', 'Shell inside'), ('`docker stop c` / `docker rm c', 'Stop / delete'),
  ('`docker build -t name .', 'Build from Dockerfile'), ('`docker push name', 'Upload image'),
  ('FROM / RUN / COPY / CMD', 'Main Dockerfile steps'), ('`-v data:/path', 'Volume: data that survives'),
  ('`-e KEY=value', 'Pass config'), ('`docker compose up -d', 'Start multi-container app'),
 ]),
 ('Dockerfile', [
  ('`FROM python:3.12-slim', 'Base image to start from'), ('`WORKDIR /app', 'Folder for the next steps'),
  ('`COPY requirements.txt .', 'Copy files in (copy deps first: better caching)'), ('`RUN pip install -r requirements.txt', 'Run a command at build time'),
  ('`ENV PORT=8000', 'Default environment variable'), ('`EXPOSE 8000', 'Documents the port (does not publish it)'),
  ('`USER app', 'Stop running as root'), ('`CMD ["python", "app.py"]', 'Default command at start'),
  ('ENTRYPOINT', 'Fixed command; CMD becomes its arguments'), ('.dockerignore', 'Keep .git, venv and secrets out of the build'),
  ('Multi-stage build', 'Build in one stage, copy only the result into a small one'),
 ]),
 ('Volumes, networks & Compose', [
  ('`docker volume create data', 'Named volume Docker manages'), ('`-v $(pwd):/app', 'Bind mount: a host folder inside'),
  ('`docker network create net', 'User network: containers reach each other by name'), ('`--network net', 'Attach a container to it'),
  ('`-p 8080:80', 'host port 8080 -> container port 80'), ('compose.yaml', 'services, ports, volumes, env in one file'),
  ('`docker compose logs -f', 'Follow every service'), ('`docker compose down -v', 'Stop and delete volumes too'),
  ('depends_on', 'Start order in Compose'), ('`--restart unless-stopped', 'Come back after a reboot'),
 ]),
 ('Inspecting & cleaning up', [
  ('`docker images', 'Images on this machine'), ('`docker inspect c', 'Everything about a container (JSON)'),
  ('`docker stats', 'Live CPU and memory per container'), ('`docker top c', 'Processes inside'),
  ('`docker cp c:/path .', 'Copy a file out'), ('`docker history img', 'Layers and their sizes'),
  ('`docker system df', 'Disk used by Docker'), ('`docker system prune', 'Remove stopped containers and dangling images'),
  ('`docker image prune -a', 'Remove unused images'), ('Exit code 137', 'Killed: often out of memory'),
 ]),
],
'Kubernetes': [
 ('How it works', [
  ('Desired state', 'You declare, K8s makes it so'), ('Node', 'One machine in the cluster'),
  ('Control plane', 'The brain'), ('API server', 'Front door for everything'),
  ('etcd', 'Cluster state database'), ('Scheduler', 'Picks a node for each pod'),
  ('Controller manager', 'Fixes drift'), ('kubelet', 'Agent on each node'),
  ('kube-proxy', 'Makes Services work'), ('minikube / kind', 'Local practice cluster'),
  ('EKS / GKE / AKS', 'Managed Kubernetes'),
 ]),
 ('Objects & kubectl', [
  ('Pod', 'Smallest unit'), ('Deployment', 'Keeps N replicas running'),
  ('StatefulSet', 'For databases'), ('Service', 'Stable address for pods'),
  ('Ingress', 'Outside HTTP in'), ('ConfigMap / Secret', 'Config outside the image'),
  ('Namespace', 'Splits a cluster'), ('Labels / selectors', 'How objects find pods'),
  ('`kubectl apply -f f.yaml', 'Create/update'), ('`kubectl get pods', 'List'),
  ('`kubectl describe pod p', 'Why is it failing'), ('`kubectl logs p', 'Output'),
  ('`kubectl scale deploy d --replicas=5', 'Scale'), ('`kubectl rollout undo deploy/d', 'Roll back'),
 ]),
 ('Deployments & Services', [
  ('`kubectl create deploy web --image=nginx', 'Quick Deployment'), ('`kubectl expose deploy web --port=80', 'Service for it'),
  ('ClusterIP', 'Service reachable inside the cluster (default)'), ('NodePort', 'Opens a port on every node (30000-32767)'),
  ('LoadBalancer', 'Cloud load balancer in front'), ('`kubectl set image deploy/web nginx=nginx:1.27', 'Rolling update'),
  ('`kubectl rollout status deploy/web', 'Watch the rollout'), ('`kubectl rollout history deploy/web', 'Past versions'),
  ('HPA', 'Scales replicas on CPU/metrics'), ('`kubectl autoscale deploy web --max=5', 'Create an HPA'),
 ]),
 ('Config, storage & access', [
  ('`kubectl create configmap cfg --from-file=app.conf', 'Config from a file'), ('`kubectl create secret generic db --from-literal=pw=x', 'A Secret (base64, not encrypted)'),
  ('envFrom', 'Load every key as env vars'), ('PersistentVolumeClaim', 'Ask for storage'),
  ('StorageClass', 'What kind of disk to make'), ('requests / limits', 'Reserved vs maximum CPU and memory'),
  ('liveness probe', 'Restart it when it hangs'), ('readiness probe', 'Send traffic only when ready'),
  ('RBAC', 'Role + RoleBinding decide who can do what'), ('`kubectl config use-context c', 'Switch cluster'),
 ]),
 ('Debugging pods', [
  ('Pending', 'No node can fit it (resources, taints)'), ('ImagePullBackOff', 'Wrong image name or no registry access'),
  ('CrashLoopBackOff', 'Starts, crashes, restarts: read the logs'), ('OOMKilled', 'Went over its memory limit'),
  ('`kubectl logs p --previous', 'Logs of the last crashed run'), ('`kubectl get events --sort-by=.lastTimestamp', 'What happened, in order'),
  ('`kubectl exec -it p -- sh', 'Shell inside a pod'), ('`kubectl port-forward svc/web 8080:80', 'Reach it from your laptop'),
  ('`kubectl get pods -o wide', 'Which node, which IP'), ('`kubectl top pods', 'CPU and memory (metrics-server)'),
 ]),
 ('Helm', [
  ('Chart', 'Package of Kubernetes YAML templates'), ('values.yaml', 'Settings you override'),
  ('`helm repo add name url', 'Add a chart repository'), ('`helm install rel chart', 'Install a release'),
  ('`helm upgrade rel chart -f my.yaml', 'Change a release'), ('`helm rollback rel 1', 'Go back to revision 1'),
  ('`helm list', 'Releases in the namespace'), ('`helm template chart', 'Render the YAML without installing'),
 ]),
],
'Cloud': [
 ('What the cloud is', [
  ('On demand', 'Rent by the second or hour'), ('CapEx vs OpEx', 'Buy hardware vs pay as you go'),
  ('IaaS', 'VMs, networks, disks (EC2)'), ('PaaS', 'You bring code (Elastic Beanstalk)'),
  ('SaaS', 'Finished software (Gmail)'), ('FaaS', 'Just functions (Lambda)'),
  ('Public / private / hybrid', 'Shared / yours / both'), ('Multi-cloud', 'More than one provider'),
  ('Region', 'Geographic area'), ('Availability zone', 'Separate data centre(s) in a region'),
  ('Edge location', 'CDN point near users'), ('Shared responsibility', 'Provider: of the cloud. You: in it'),
  ('AWS', 'Largest cloud: EC2, S3, IAM'), ('Azure', "Microsoft\'s cloud"),
  ('GCP', "Google\'s cloud, GKE"), ('DigitalOcean', 'Simple cloud, Droplets'),
 ]),
 ('Cloud & AWS', [
  ('Vertical scaling', 'Bigger machine'), ('Horizontal scaling', 'More machines'),
  ('Autoscaling', 'Adds/removes automatically'), ('Serverless', 'Lambda: just functions'),
  ('Availability', 'Is it up'), ('Durability', 'Is data kept'), ('Region / AZ', 'Area / data centre'),
  ('EC2', 'VMs'), ('S3', 'Object storage'), ('RDS / DynamoDB', 'SQL / NoSQL databases'),
  ('SQS / SNS', 'Queues / notifications'), ('CloudWatch', 'Monitoring'),
  ('IAM', 'Permissions, least privilege'), ('Route 53 / CloudFront', 'DNS / CDN'),
 ]),
 ('Compute', [
  ('t3.micro', 'Family t, generation 3, size micro'), ('AMI', 'Image a VM boots from'),
  ('Key pair', 'SSH login to EC2'), ('User data', 'Script run on first boot'),
  ('Stop vs terminate', 'Pause (keeps disk) vs delete'), ('Elastic IP', 'Fixed public IP'),
  ('ECR', 'Container image registry'), ('ECS / EKS', 'AWS containers / managed Kubernetes'),
  ('Fargate', 'Containers without managing servers'), ('Lambda', 'Functions, max 15 min per run'),
  ('Cold start', 'First call is slower'),
 ]),
 ('Networking & security', [
  ('VPC', 'Your private network'), ('Public subnet', 'Route to an internet gateway'),
  ('Private subnet', 'No direct route in'), ('NAT gateway', 'Private subnets reach out'),
  ('Security group', 'Stateful firewall per instance'), ('Network ACL', 'Stateless firewall per subnet'),
  ('IAM user / group', 'A person / a set of people'), ('IAM role', 'Temporary permissions for a service'),
  ('Policy', 'JSON: Effect, Action, Resource'), ('Least privilege', 'Only what is needed'),
  ('Root account', 'MFA on, then lock it away'), ('KMS', 'Encryption keys'),
  ('Secrets Manager', 'Store and rotate secrets'),
 ]),
 ('Storage & databases', [
  ('S3', 'Objects in buckets, by key'), ('EBS', 'Disk for one EC2 instance'),
  ('EFS', 'Shared file system'), ('Snapshot', 'Point-in-time backup'),
  ('Storage classes', 'Standard, IA, Glacier...'), ('Lifecycle rule', 'Move or expire old objects'),
  ('Versioning', 'Keep every version'), ('Presigned URL', 'Time-limited link'),
  ('RDS / Aurora', 'Managed SQL'), ('DynamoDB', 'Managed NoSQL key-value'),
  ('Multi-AZ', 'Standby copy for failover'), ('Read replica', 'Copy for reads'),
  ('`aws s3 sync ./site s3://b', 'Upload only changes'),
 ]),
 ('Costs & CLI', [
  ('On-Demand', 'Pay per use, no commitment'), ('Savings Plans / RIs', 'Commit 1-3 years, pay less'),
  ('Spot', 'Spare capacity, can be taken back'), ('Data transfer out', 'Often the surprise bill'),
  ('AWS Budgets', 'Alert before you overspend'), ('Tags', 'Label resources by owner/project'),
  ('`aws configure', 'Set keys, region, output'), ('`aws sts get-caller-identity', 'Who am I?'),
  ('`--profile p', 'Use another account'), ('`--query', 'Filter output (JMESPath)'),
 ]),
],
'DevOps': [
 ('Core tools', [
  ('Git', 'Version control'), ('Jenkins / Actions / GitLab CI', 'Run pipelines'),
  ('Docker', 'Package one app'), ('Kubernetes', 'Run many containers'),
  ('Terraform', 'Create infrastructure'), ('Ansible', 'Configure servers'),
  ('Prometheus / Grafana', 'Metrics and dashboards'),
  ('Cloud', 'Where it all runs (see the Cloud sheet)'),
 ]),
 ('CI/CD & deployment', [
  ('CI', 'Build + test every change'), ('Continuous delivery', 'Ready to ship, human clicks'),
  ('Continuous deployment', 'Ships automatically'), ('Shift left', 'Test as early as possible'),
  ('Artifact', 'Built package (image)'), ('Rolling', 'Replace a few at a time'),
  ('Blue-green', 'Switch all traffic at once'), ('Canary', 'Small % first'),
  ('Feature flag', 'Toggle without deploying'), ('Rollback', 'Back to last good version'),
 ]),
 ('Practices', [
  ('IaC', 'Infrastructure in versioned files'), ('`terraform plan', 'Preview changes'),
  ('`terraform apply', 'Make it so'), ('Monolith', 'One deployable app'),
  ('Microservices', 'Small independent services'), ('Metrics / logs / traces', 'Observability'),
  ('SLI / SLO / SLA', 'Measure / target / promise'), ('Error budget', 'Allowed unreliability'),
  ('GitOps', 'Git decides what runs'), ('DevSecOps', 'Security in every step'),
 ]),
 ('Terraform', [
  ('provider', 'Plugin for a platform (aws, azurerm, google)'), ('resource', 'One thing to create'),
  ('variable / output', 'Inputs and printed results'), ('state', 'What Terraform thinks exists'),
  ('remote backend', 'Shared state, e.g. S3 + locking'), ('module', 'Reusable group of resources'),
  ('`terraform init', 'Download providers'), ('`terraform fmt', 'Tidy the files'),
  ('`terraform validate', 'Check syntax'), ('`terraform destroy', 'Delete everything it made'),
  ('drift', 'Real infra changed outside Terraform'),
 ]),
 ('Ansible', [
  ('inventory', 'List of hosts and groups'), ('playbook', 'YAML list of tasks per group'),
  ('module', 'One action: apt, copy, service, user'), ('idempotent', 'Running twice changes nothing new'),
  ('role', 'Reusable bundle of tasks and files'), ('handler', 'Runs on change, e.g. restart nginx'),
  ('`ansible all -m ping', 'Can I reach every host?'), ('`ansible-playbook site.yml', 'Run a playbook'),
  ('`--check', 'Dry run'), ('ansible-vault', 'Encrypt secrets in the repo'),
 ]),
 ('Monitoring & on-call', [
  ('Prometheus', 'Scrapes metrics every few seconds'), ('exporter', 'Turns a system into /metrics'),
  ('PromQL', 'rate(http_requests_total[5m])'), ('Grafana', 'Dashboards over metrics and logs'),
  ('Alertmanager', 'Routes alerts to Slack, email, pager'), ('Four golden signals', 'Latency, traffic, errors, saturation'),
  ('Loki / ELK', 'Log search'), ('Tracing', 'Follow one request across services'),
  ('MTTR', 'Mean time to recovery'), ('Postmortem', 'Blameless write-up after an incident'),
 ]),
],
}


def term_html(t):
    # "`a` / `b" style: backtick-delimited pieces are code, rest is bold
    if t.startswith('`'):
        pieces = t[1:].split('`')
        out = []
        for i, p in enumerate(pieces):
            if i % 2 == 0:
                out.append('<code>' + html.escape(p) + '</code>')
            else:
                out.append(html.escape(p))
        return ''.join(out)
    return '<b>' + html.escape(t) + '</b>'


def build_source():
    lines = ['    <section id="cheatsheetsSourceEn" class="cheat-data-source" aria-hidden="true">']
    for topic, blocks in C.items():
        lines.append(f'      <div class="cs-group-label">{topic}</div>')
        for title, items in blocks:
            lines.append('      <div class="cs-block">')
            lines.append(f'        <h3>{html.escape(title)}</h3>')
            lines.append('        <div class="cheat-grid">')
            for term, text in items:
                lines.append(f'          <div class="cheat-item">{term_html(term)} {html.escape(text)}</div>')
            lines.append('        </div>')
            lines.append('      </div>')
    lines.append('    ')
    return '\n'.join(lines)


if __name__ == '__main__':
    site = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'devops-practice-site.html')
    s = open(site, encoding='utf-8').read()
    a = s.index('    <section id="cheatsheetsSourceEn"')
    b = s.index('</section>', a)
    s = s[:a] + build_source() + s[b:]
    open(site, 'w', encoding='utf-8').write(s)
    n = sum(len(items) for blocks in C.values() for _, items in blocks)
    print('cheat items:', n, 'blocks:', sum(len(b) for b in C.values()))
