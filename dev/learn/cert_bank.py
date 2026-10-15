"""Certificate test questions (v183). SERVER ONLY: build_v2.py writes these to lib/cert_bank.js for the API and
asserts that none of them ever appears in the page, so the answers can't be read from the browser.

Each entry: (question, [4 options], index of the right option, chapter id that teaches it).
Write plain, unambiguous questions with one clearly right answer. The options are shuffled for every test.
"""

BANK = {
'Linux': [
    ('A file shows -rw-r----- in ls -l. Who can read it?', ['The owner and members of its group', 'Only the owner', 'Everyone', 'Only root'], 0, 'linux/permissions-and-users'),
    ('Which command makes deploy.sh executable for its owner without changing anything else?', ['chmod u+x deploy.sh', 'chmod 777 deploy.sh', 'chown +x deploy.sh', 'chmod -x deploy.sh'], 0, 'linux/permissions-and-users'),
    ('What does the 2 in 2>errors.log refer to?', ['Standard error', 'Standard output', 'Standard input', 'The second argument'], 0, 'linux/text-tools-pipes-redirection'),
    ('In cmd > out.log 2>&1, where do error messages end up?', ['In out.log, with the normal output', 'On the screen only', 'In a file called 1', 'They are thrown away'], 0, 'linux/text-tools-pipes-redirection'),
    ('Which signal does kill send by default?', ['SIGTERM, a polite request to stop', 'SIGKILL, an immediate stop', 'SIGHUP, reload the config', 'SIGSTOP, pause the process'], 0, 'linux/processes-and-services'),
    ('A service should start on every boot. Which command sets that up with systemd?', ['systemctl enable myapp', 'systemctl start myapp', 'systemctl status myapp', 'service myapp boot'], 0, 'linux/processes-and-services'),
    ('What does the cron line 0 3 * * 1 mean?', ['At 03:00 every Monday', 'At 00:03 every day', 'Every 3 minutes on Mondays', 'At 03:00 on the 1st of each month'], 0, 'linux/scheduling-jobs-reading-logs'),
    ('A script works in your terminal but fails under cron with "command not found". What is the most likely cause?', ["Cron runs with a much shorter PATH than your shell", 'Cron cannot run shell scripts', 'The script needs sudo', 'Cron only runs Python'], 0, 'linux/scheduling-jobs-reading-logs'),
    ('Where should the public half of your SSH key go on a server so you can log in with it?', ['~/.ssh/authorized_keys of the user you log in as', '/etc/ssh/sshd_config', '~/.ssh/id_ed25519', '/root/.ssh/known_hosts'], 0, 'linux/remote-servers-ssh'),
    ('In a shell script, what does "set -e" do?', ['Stops the script when a command fails', 'Prints each command before running it', 'Exports every variable', 'Ignores errors'], 0, 'linux/shell-scripting'),
    ('What exit code means success in Linux?', ['0', '1', '-1', '255'], 0, 'linux/shell-scripting'),
    ('Which command shows the last 50 log lines of the nginx service?', ['journalctl -u nginx -n 50', 'tail nginx -50', 'systemctl logs nginx', 'cat /var/log/journal'], 0, 'linux/scheduling-jobs-reading-logs'),
    ('How do you make a change to ~/.bashrc take effect in the current terminal?', ['source ~/.bashrc', 'chmod +x ~/.bashrc', 'export ~/.bashrc', 'It only works after a reboot'], 0, 'linux/environment-shell-setup'),
    ('Which command shows how much space is free on each mounted filesystem?', ['df -h', 'du -sh', 'free -h', 'ls -lh /'], 0, 'linux/packages-disks-and-archives'),
    ('What does tar -xzf backup.tar.gz do?', ['Extracts a gzip-compressed archive', 'Creates a compressed archive', 'Lists the files without extracting', 'Deletes the archive after reading it'], 0, 'linux/packages-disks-and-archives'),
    ('Which path is absolute?', ['/var/log/nginx', 'logs/nginx', './nginx', '../var/log'], 0, 'linux/finding-your-way-around'),
],
'Python': [
    ('What does len("devops") return?', ['6', '5', '7', '"devops"'], 0, 'python/syntax-types-variables'),
    ('What is the value of 7 // 2 in Python 3?', ['3', '3.5', '4', '1'], 0, 'python/operators-expressions'),
    ('Given items = ["a", "b", "c", "d"], what is items[1:3]?', ['["b", "c"]', '["a", "b", "c"]', '["b", "c", "d"]', '["a", "b"]'], 0, 'python/operators-expressions'),
    ('Which type would you use to look up a server\'s IP by its name?', ['dict', 'list', 'tuple', 'str'], 0, 'python/data-structures-comprehensions'),
    ('What does [n * 2 for n in range(3)] produce?', ['[0, 2, 4]', '[2, 4, 6]', '[0, 1, 2]', '[1, 2, 3]'], 0, 'python/data-structures-comprehensions'),
    ('Why use "with open(path) as f:" instead of plain open()?', ['The file is closed even if an error happens', 'It reads the file faster', 'It creates the file if missing', 'It locks the file for other programs'], 0, 'python/oop-error-handling'),
    ('Which block runs only when the try block raised no exception?', ['else', 'finally', 'except', 'catch'], 0, 'python/oop-error-handling'),
    ('What does json.loads() take and return?', ['A JSON string, returns Python objects', 'A file path, returns a string', 'Python objects, returns a JSON string', 'A URL, returns the response'], 0, 'python/json-yaml-calling-apis'),
    ('Why pass timeout=10 to requests.get()?', ['So the script fails instead of hanging forever if the server never answers', 'To retry ten times', 'To cache the answer for ten seconds', 'To limit the response to ten kilobytes'], 0, 'python/json-yaml-calling-apis'),
    ('What problem does a virtual environment solve?', ['Different projects needing different package versions', 'Running Python on Windows', 'Making code run faster', 'Hiding source code'], 0, 'python/virtual-environments-packages'),
    ('Which command records a project\'s installed packages for someone else to reinstall?', ['pip freeze > requirements.txt', 'pip list --save', 'python -m venv requirements.txt', 'pip install --export'], 0, 'python/virtual-environments-packages'),
    ('What is the safest way to run "git status" from Python?', ['subprocess.run(["git", "status"], capture_output=True, text=True)', 'os.system("git status")', 'eval("git status")', 'exec("git status")'], 0, 'python/automating-the-system'),
    ('How do you read the environment variable API_URL with a fallback?', ['os.environ.get("API_URL", "http://localhost")', 'os.API_URL or "http://localhost"', 'env("API_URL")', 'sys.argv["API_URL"]'], 0, 'python/automating-the-system'),
    ('What does a function return if it has no return statement?', ['None', '0', 'An empty string', 'It raises an error'], 0, 'python/control-flow-functions'),
    ('Which loop prints 0, 1 and 2?', ['for i in range(3): print(i)', 'for i in range(1, 3): print(i)', 'for i in range(2): print(i)', 'while i < 3: print(i)'], 0, 'python/control-flow-functions'),
    ('What is the difference between == and is?', ['== compares values, is checks it is the very same object', 'They are the same', 'is compares values, == checks identity', '== works only on numbers'], 0, 'python/operators-expressions'),
],
'Networking': [
    ('How many addresses are in 10.0.1.0/24?', ['256', '24', '1024', '65,536'], 0, 'networking/models-addressing'),
    ('Which layer of the TCP/IP model does HTTP belong to?', ['Application', 'Transport', 'Internet', 'Link'], 0, 'networking/models-addressing'),
    ('What are the three messages of the TCP handshake, in order?', ['SYN, SYN-ACK, ACK', 'ACK, SYN, FIN', 'HELLO, OK, DATA', 'SYN, ACK, FIN'], 0, 'networking/protocols-ports-dns'),
    ('Which DNS record points a name at an IPv4 address?', ['A', 'AAAA', 'MX', 'TXT'], 0, 'networking/protocols-ports-dns'),
    ('What port does HTTPS use by default?', ['443', '80', '22', '8080'], 0, 'networking/protocols-ports-dns'),
    ('An API returns 401. What does that usually mean?', ['You are not authenticated (missing or bad credentials)', 'You are logged in but not allowed', 'The page does not exist', 'The server crashed'], 0, 'networking/http-rest'),
    ('Nginx returns 502 Bad Gateway. Where should you look first?', ['The app Nginx forwards to: is it running and listening?', 'Your DNS records', 'The browser cache', 'The TLS certificate'], 0, 'networking/http-rest'),
    ('Which HTTP method should be used to read data without changing anything?', ['GET', 'POST', 'DELETE', 'PATCH'], 0, 'networking/http-rest'),
    ('What does NAT let many private machines do?', ['Share one public IP to reach the internet', 'Get public IPs of their own', 'Block all outbound traffic', 'Encrypt their traffic'], 0, 'networking/security-infrastructure'),
    ('nc -zv host 5432 says "Connection refused". What does that tell you?', ['The host answered, but nothing is listening on that port', 'A firewall silently dropped the traffic', 'The host name does not resolve', 'The port is open'], 0, 'networking/troubleshooting-the-network'),
    ('Which command lists the ports a Linux server is listening on and the program behind each?', ['ss -tulpn', 'ping -l', 'dig +ports', 'traceroute -p'], 0, 'networking/troubleshooting-the-network'),
    ('What does a TLS certificate\'s Subject Alternative Name (SAN) list?', ['The hostnames the certificate is valid for', 'The certificate authorities that trust it', 'The ports it covers', 'The owner\'s email addresses'], 0, 'networking/tls-https-certificates'),
    ('Why must a server send the intermediate certificate along with its own?', ['So clients can build the chain up to a root they trust', 'To make the connection faster', 'Because browsers have no root certificates', 'To encrypt the private key'], 0, 'networking/tls-https-certificates'),
    ('What is the difference between a layer 4 and a layer 7 load balancer?', ['Layer 7 can route by HTTP details like path or host; layer 4 only sees IPs and ports', 'Layer 4 is always faster and has no downsides', 'Layer 7 only works for UDP', 'There is no difference'], 0, 'networking/load-balancers-proxies-cdns'),
    ('A CDN answers a request from its edge without contacting your server. What is that called?', ['A cache hit', 'A cache miss', 'A health check', 'A redirect'], 0, 'networking/load-balancers-proxies-cdns'),
    ('docker run -p 8080:80 nginx: which port do you open in the browser on the host?', ['8080', '80', '443', 'Any port'], 0, 'networking/docker-kubernetes-networking'),
],
'Git': [
    ('What does git add do?', ['Puts changes into the staging area for the next commit', 'Uploads changes to GitHub', 'Creates a new branch', 'Saves a commit'], 0, 'git/basics-concepts'),
    ('Which command shows which files are changed, staged or untracked?', ['git status', 'git log', 'git diff --cached', 'git show'], 0, 'git/core-workflow'),
    ('What is a branch in Git?', ['A movable name that points at a commit', 'A full copy of the repository', 'A folder on GitHub', 'A frozen release'], 0, 'git/branching-merging'),
    ('You pushed a bad commit to main that others have pulled. What is the safe undo?', ['git revert <commit>', 'git reset --hard HEAD~1 and force-push', 'Delete the repository', 'git commit --amend'], 0, 'git/undoing-inspecting'),
    ('What does git fetch do?', ['Downloads new commits without changing your files', 'Downloads and merges into your branch', 'Uploads your commits', 'Deletes remote branches'], 0, 'git/remotes-collaboration'),
    ('A merge stops with a conflict. What must you do?', ['Edit the marked files, then git add them and commit', 'Run git push --force', 'Delete the branch and start over', 'Nothing, Git resolves it later'], 0, 'git/branching-merging'),
    ('Why should you not rebase a branch other people already pulled?', ['Rebase rewrites commits, so their copies no longer match', 'Rebase deletes the branch', 'Rebase only works on main', 'Rebase uploads to GitHub'], 0, 'git/rebase-stash-cherry-pick'),
    ('What does git stash do?', ['Shelves your uncommitted changes so you can switch tasks', 'Deletes uncommitted changes forever', 'Commits everything', 'Pushes to a hidden branch on GitHub'], 0, 'git/rebase-stash-cherry-pick'),
    ('You lost a commit after a bad reset. Which command can help you find it?', ['git reflog', 'git blame', 'git status', 'git clean'], 0, 'git/rebase-stash-cherry-pick'),
    ('A .gitignore rule was added for config.env, but Git still tracks the file. Why?', ['.gitignore only affects untracked files; run git rm --cached config.env', 'The rule needs a leading slash', '.gitignore only works on folders', 'You must restart Git'], 0, 'git/ignoring-files-tags-releases'),
    ('Version 2.4.1 gets a backwards-compatible new feature. What is the next version?', ['2.5.0', '2.4.2', '3.0.0', '2.4.1.1'], 0, 'git/ignoring-files-tags-releases'),
    ('What is a pull request for?', ['Proposing a branch\'s changes for review before merging', 'Downloading the latest code', 'Asking GitHub for more storage', 'Reverting a commit'], 0, 'git/remotes-collaboration'),
    ('In GitHub Actions, what starts a workflow?', ['An event such as push or pull_request', 'A runner', 'A step', 'The Dockerfile'], 0, 'git/automating-with-github-actions-gitlab-ci'),
    ('Where do GitHub Actions workflow files live?', ['.github/workflows/', '.git/hooks/', 'actions/', 'ci/github.yml'], 0, 'git/automating-with-github-actions-gitlab-ci'),
    ('Why does each commit have a hash?', ['It identifies the snapshot and changes if anything in it changes', 'It is a password for pushing', 'It counts the lines changed', 'It shows the author\'s email'], 0, 'git/basics-concepts'),
    ('Which command undoes your last local commit but keeps the changes staged?', ['git reset --soft HEAD~1', 'git reset --hard HEAD~1', 'git revert HEAD', 'git checkout HEAD~1'], 0, 'git/undoing-inspecting'),
],
'Docker': [
    ('What is the difference between an image and a container?', ['An image is the read-only template; a container is a running instance of it', 'They are the same thing', 'A container is stored in a registry; an image runs', 'An image is a VM'], 0, 'docker/containers-images'),
    ('Why do containers start faster than virtual machines?', ['They share the host kernel instead of booting a full OS', 'They use more memory', 'They skip the network', 'They are always smaller than 1 MB'], 0, 'docker/containers-images'),
    ('Why copy package.json and install dependencies before COPY . . in a Dockerfile?', ['So a code change doesn\'t invalidate the cached dependency layer', 'Because Docker requires it', 'To make the image smaller', 'So the app runs as non-root'], 0, 'docker/writing-better-dockerfiles'),
    ('What does a multi-stage build achieve?', ['Build tools stay in an earlier stage; the final image ships only what runs', 'It runs several containers at once', 'It builds for several operating systems', 'It splits the image into many registries'], 0, 'docker/writing-better-dockerfiles'),
    ('Data in a database container must survive the container being removed. What should you use?', ['A named volume', 'The container\'s own filesystem', 'tmpfs', 'An environment variable'], 0, 'docker/volumes-networks-compose-in-practice'),
    ('In Docker Compose, how does the web service reach the db service?', ['By the service name, e.g. db:5432', 'Only by the host\'s IP', 'Through localhost inside the web container', 'It can\'t without -p'], 0, 'docker/volumes-networks-compose-in-practice'),
    ('A container keeps exiting right after it starts. What do you check first?', ['docker logs <container>', 'docker images', 'docker network ls', 'docker system prune'], 0, 'docker/debugging-containers'),
    ('A container exited with code 137. What usually happened?', ['It was killed, often for running out of memory', 'It finished successfully', 'The image was not found', 'A syntax error in the Dockerfile'], 0, 'docker/debugging-containers'),
    ('What does docker run -d do?', ['Runs the container in the background', 'Deletes the container when it stops', 'Runs it in debug mode', 'Downloads the image only'], 0, 'docker/working-with-docker'),
    ('Why is the tag latest a bad choice for production deploys?', ['It moves, so you can\'t tell or reproduce exactly what is running', 'It is always the oldest image', 'Registries refuse it', 'It disables caching'], 0, 'docker/registries-and-image-security'),
    ('What identifies an image\'s exact contents and can never be moved?', ['Its digest (sha256:...)', 'Its tag', 'Its repository name', 'Its container ID'], 0, 'docker/registries-and-image-security'),
    ('You deleted a secret file in a later Dockerfile layer. Is the secret gone from the image?', ['No, it is still readable in the earlier layer', 'Yes, deleted files are removed from all layers', 'Only if you use alpine', 'Only after docker push'], 0, 'docker/registries-and-image-security'),
    ('What does an image scanner like Trivy look for?', ['Packages with known vulnerabilities (CVEs)', 'Syntax errors in your code', 'Slow layers', 'Unused ports'], 0, 'docker/registries-and-image-security'),
    ('Why add a USER line to a Dockerfile?', ['So the app doesn\'t run as root inside the container', 'To log in to Docker Hub', 'To set the container\'s hostname', 'To create a volume'], 0, 'docker/writing-better-dockerfiles'),
    ('What does .dockerignore do?', ['Keeps files out of the build context sent to Docker', 'Hides containers from docker ps', 'Ignores failed builds', 'Skips layers in the cache'], 0, 'docker/writing-better-dockerfiles'),
    ('Which command removes stopped containers, unused networks and dangling images to free disk space?', ['docker system prune', 'docker rm -all', 'docker clean', 'docker image ls --rm'], 0, 'docker/debugging-containers'),
],
'Kubernetes': [
    ('Which control plane component stores the cluster\'s state?', ['etcd', 'kubelet', 'kube-proxy', 'the scheduler'], 0, 'kubernetes/how-kubernetes-works'),
    ('What runs on every worker node and starts the pods assigned to it?', ['kubelet', 'etcd', 'the API server', 'the controller manager'], 0, 'kubernetes/how-kubernetes-works'),
    ('You want 3 identical copies of a stateless web app that are replaced if they die. What do you create?', ['A Deployment with replicas: 3', 'Three separate Pods', 'A DaemonSet', 'A Job'], 0, 'kubernetes/deployments-rollouts-scaling'),
    ('What does a readiness probe failing do?', ['Removes the pod from the Service\'s endpoints until it is ready', 'Restarts the container immediately', 'Deletes the Deployment', 'Nothing'], 0, 'kubernetes/deployments-rollouts-scaling'),
    ('Which command shows a rollout\'s progress?', ['kubectl rollout status deployment/web', 'kubectl get rollout web', 'kubectl logs deployment/web --rollout', 'kubectl describe node'], 0, 'kubernetes/deployments-rollouts-scaling'),
    ('In a Service, what is targetPort?', ['The port on the pod the traffic is sent to', 'The port on every node', 'The port of the load balancer', 'The port kubectl uses'], 0, 'kubernetes/services-ingress-networking'),
    ('Which Service type is only reachable from inside the cluster?', ['ClusterIP', 'NodePort', 'LoadBalancer', 'ExternalName with a public IP'], 0, 'kubernetes/services-ingress-networking'),
    ('An Ingress object exists but nothing routes traffic. What is usually missing?', ['An ingress controller installed in the cluster', 'A ConfigMap', 'A second replica', 'A NetworkPolicy'], 0, 'kubernetes/services-ingress-networking'),
    ('Where should a database password for a pod be kept?', ['A Secret', 'A ConfigMap', 'The container image', 'The Deployment\'s labels'], 0, 'kubernetes/config-secrets-storage-debugging'),
    ('A pod is stuck in CrashLoopBackOff. Which command shows why the last run died?', ['kubectl logs <pod> --previous', 'kubectl get nodes', 'kubectl apply -f pod.yaml', 'kubectl top pod'], 0, 'kubernetes/config-secrets-storage-debugging'),
    ('What does a PersistentVolumeClaim do?', ['Requests storage that outlives any single pod', 'Claims CPU for a pod', 'Reserves a node', 'Stores config values'], 0, 'kubernetes/config-secrets-storage-debugging'),
    ('You need a log collector running on every node. Which workload fits?', ['DaemonSet', 'Deployment', 'Job', 'StatefulSet'], 0, 'kubernetes/helm-jobs-cronjobs-daemonsets'),
    ('A task should run once a night and then finish. Which workload fits?', ['CronJob', 'Deployment', 'DaemonSet', 'ReplicaSet'], 0, 'kubernetes/helm-jobs-cronjobs-daemonsets'),
    ('What is Helm?', ['A package manager that installs templated Kubernetes manifests (charts)', 'A container runtime', 'A replacement for kubectl', 'A Kubernetes cloud provider'], 0, 'kubernetes/helm-jobs-cronjobs-daemonsets'),
    ('How do you reach a ClusterIP Service from your laptop for a quick test?', ['kubectl port-forward svc/web 8080:80', 'kubectl expose --public', 'ssh into the Service', 'kubectl get svc --open'], 0, 'kubernetes/your-first-cluster-hands-on'),
    ('Which command applies the desired state from a manifest file?', ['kubectl apply -f web.yaml', 'kubectl run web.yaml', 'kubectl start -f web.yaml', 'kubectl create pod web.yaml --force'], 0, 'kubernetes/objects-manifests-kubectl'),
],
'Cloud': [
    ('In IaaS, who patches the virtual machine\'s operating system?', ['You', 'The cloud provider', 'Nobody, it never needs patches', 'The hardware vendor'], 0, 'cloud/what-cloud-computing-is'),
    ('What is an availability zone?', ['One or more separate data centres inside a region', 'A whole country', 'A CDN edge location', 'A pricing plan'], 0, 'cloud/what-cloud-computing-is'),
    ('Under the shared responsibility model, which is always the customer\'s job?', ['Who can access their data and how it\'s configured', 'Physical security of the data centre', 'Replacing failed disks', 'Cooling the servers'], 0, 'cloud/what-cloud-computing-is'),
    ('Scaling out means...', ['Adding more machines of the same size behind a load balancer', 'Moving to a bigger machine', 'Moving to another region', 'Turning off unused machines'], 0, 'cloud/cloud-computing-aws'),
    ('What does a security group control?', ['Which traffic may reach an instance (stateful rules)', 'Which IAM users exist', 'The instance\'s disk encryption', 'The billing account'], 0, 'cloud/cloud-networking-security'),
    ('Instances in a private subnet need to download updates but must not be reachable from the internet. What do they use?', ['A NAT gateway', 'An internet gateway with public IPs', 'An S3 bucket', 'Elastic IPs'], 0, 'cloud/cloud-networking-security'),
    ('What is the safest way to give an EC2 instance access to S3?', ['Attach an IAM role to the instance', 'Put access keys in the code', 'Make the bucket public', 'Use the root account\'s keys'], 0, 'cloud/cloud-networking-security'),
    ('Which storage is reached over an HTTP API and suits files any app can read?', ['S3 (object storage)', 'EBS (block storage)', 'Instance store', 'A swap file'], 0, 'cloud/storage-databases-in-the-cloud'),
    ('What do S3 lifecycle rules do?', ['Move or delete objects automatically after a time', 'Encrypt the bucket', 'Speed up uploads', 'Replicate IAM users'], 0, 'cloud/storage-databases-in-the-cloud'),
    ('What does Multi-AZ RDS give you?', ['A standby copy in another AZ that takes over on failure', 'Faster queries for reads in every region', 'A free database', 'Backups to your laptop'], 0, 'cloud/storage-databases-in-the-cloud'),
    ('Which is usually free in AWS?', ['Data coming into AWS from the internet', 'Data going out to the internet', 'Traffic between regions', 'A stopped instance\'s disk'], 0, 'cloud/costs-the-free-tier-the-aws-cli'),
    ('What is the first thing to set up on a new AWS account to avoid surprise bills?', ['A budget with an alert', 'A bigger instance', 'A second region', 'Public S3 buckets'], 0, 'cloud/costs-the-free-tier-the-aws-cli'),
    ('Which AWS service runs a function on demand without servers to manage?', ['Lambda', 'EC2', 'EBS', 'VPC'], 0, 'cloud/compute-virtual-machines-containers-serverless'),
    ('You stop an EC2 instance. What still costs money?', ['Its EBS volumes (and public IPv4 addresses)', 'Nothing at all', 'The compute hours', 'The instance type reservation only'], 0, 'cloud/costs-the-free-tier-the-aws-cli'),
    ('Which AWS CLI option chooses a named set of credentials?', ['--profile', '--account', '--user', '--key'], 0, 'cloud/costs-the-free-tier-the-aws-cli'),
    ('What should you do with the AWS root account day to day?', ['Lock it with MFA and not use it; use IAM users or roles instead', 'Use it for everything', 'Share it with the team', 'Delete it'], 0, 'cloud/cloud-networking-security'),
],
'DevOps': [
    ('What is Continuous Integration?', ['Merging small changes often, with automated builds and tests on each', 'Deploying to production every night', 'Writing all tests before any code', 'Keeping one long-lived branch per developer'], 0, 'devops/ci-cd-deployment'),
    ('In a blue/green deployment, how do you roll back?', ['Switch traffic back to the old environment', 'Rebuild the old version from source', 'Restore a database backup', 'Wait for the new version to fix itself'], 0, 'devops/ci-cd-deployment'),
    ('Which tool is mainly for provisioning infrastructure (creating cloud resources)?', ['Terraform', 'Ansible', 'Grafana', 'Jenkins'], 0, 'devops/core-tools'),
    ('What does terraform plan do?', ['Shows the changes Terraform would make, without making them', 'Applies the changes', 'Downloads providers', 'Deletes the state file'], 0, 'devops/infrastructure-as-code-with-terraform'),
    ('Why keep Terraform state in a remote backend with locking?', ['So a team shares one state and two applies can\'t run at once', 'To make plans faster', 'Because local state is not allowed', 'To hide the code'], 0, 'devops/infrastructure-as-code-with-terraform'),
    ('With count, removing the middle item of a list makes Terraform recreate the items after it. What avoids that?', ['for_each, which tracks each resource by key', 'A bigger count', 'terraform refresh', 'Deleting the state file'], 0, 'devops/terraform-in-practice-variables-modules-and-environments'),
    ('What makes Ansible "agentless"?', ['It connects over SSH and needs nothing installed on the servers but Python', 'It runs inside containers only', 'It uses no network', 'It only works on the control node'], 0, 'devops/configuration-management-with-ansible'),
    ('An Ansible task can run many times and only changes things when needed. What is that property called?', ['Idempotency', 'Immutability', 'Parallelism', 'Drift'], 0, 'devops/configuration-management-with-ansible'),
    ('How does Prometheus usually collect metrics?', ['It pulls them from each target\'s /metrics endpoint', 'Apps push every metric to it by email', 'It reads log files', 'It queries Grafana'], 0, 'devops/monitoring-logging-alerting'),
    ('Your SLO is 99.9% over 30 days. Roughly how much total downtime does the error budget allow?', ['About 43 minutes', 'About 7 hours', 'About 4 minutes', 'None'], 0, 'devops/monitoring-logging-alerting'),
    ('Which are the four golden signals?', ['Latency, traffic, errors, saturation', 'CPU, RAM, disk, network', 'Uptime, cost, users, speed', 'Logs, metrics, traces, alerts'], 0, 'devops/monitoring-logging-alerting'),
    ('In YAML, what does a leading "- " mean?', ['A list item', 'A comment', 'A negative number', 'A multi-line string'], 0, 'devops/yaml-in-15-minutes'),
    ('Why tag CI-built images with the commit SHA?', ['Every running version traces back to the exact code', 'SHA tags are smaller', 'Registries require it', 'It makes builds faster'], 0, 'devops/a-complete-ci-cd-pipeline'),
    ('In GitOps, how do you roll back a bad release?', ['git revert the change in the config repository', 'kubectl delete the namespace', 'Restart Argo CD', 'Edit the pod by hand'], 0, 'devops/gitops-with-argo-cd'),
    ('Why pin third-party GitHub Actions to a commit SHA?', ['A tag can be moved to malicious code; a SHA can\'t', 'SHAs run faster', 'Tags expire after a year', 'GitHub requires it'], 0, 'devops/security-in-the-pipeline-devsecops'),
    ('What is the safer way for CI to deploy to AWS?', ['OIDC: short-lived credentials from a trusted role, no stored keys', 'An admin access key in the workflow file', 'The root account\'s password in a secret', 'Making the S3 bucket public'], 0, 'devops/security-in-the-pipeline-devsecops'),
],
}

QUESTIONS_PER_TEST = 10
PASS_MARK = 8
MINUTES = 15
RETRY_HOURS = 24


def build(chapter_ids):
    """The JS module for the server, after checking every question."""
    import json
    for topic, qs in BANK.items():
        assert len(qs) >= QUESTIONS_PER_TEST, topic
        seen = set()
        for q, opts, a, ch in qs:
            assert len(opts) == 4 and len(set(opts)) == 4, (topic, q)
            assert 0 <= a < 4, (topic, q)
            assert ch in chapter_ids, (topic, q, ch)
            assert q not in seen, (topic, q)
            seen.add(q)
    out = {t: [{'q': q, 'o': o, 'a': a, 'ch': ch} for q, o, a, ch in qs] for t, qs in BANK.items()}
    return ('// Written by dev/v2/build_v2.py from dev/learn/cert_bank.py. Server only: never send answers to the page.\n'
            'export const CERT_BANK = ' + json.dumps(out, ensure_ascii=False) + ';\n'
            'export const CERT_RULES = ' + json.dumps({'perTest': QUESTIONS_PER_TEST, 'pass': PASS_MARK, 'minutes': MINUTES, 'retryHours': RETRY_HOURS}) + ';\n')
