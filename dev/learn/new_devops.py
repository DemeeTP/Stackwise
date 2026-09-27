from build import watch, sources

NEW_CHAPTERS = [
{
'title': 'Infrastructure as Code with Terraform',
'html': '''
<p class="learn-lead">The Concepts chapter showed four Terraform commands and one resource. This chapter builds a small but complete project: how a Terraform configuration is structured, what actually happens during plan and apply, why the state file matters so much, and the mistakes that bite most beginners.</p>

<h4>Why Infrastructure as Code</h4>
<p>Clicking through the AWS console works once. It doesn't tell anyone what you clicked, it can't be reviewed, and rebuilding the same setup for staging or after an accident is guesswork. With IaC the files <i>are</i> the documentation, changes go through pull requests like code, and <code>apply</code> produces the same result every time. Terraform is <b>declarative</b> (you describe the end state, it works out the steps) and works with hundreds of platforms through <b>providers</b>. Since 2023 Terraform is under the BSL licence; <b>OpenTofu</b> is an open-source fork with the same language and a <code>tofu</code> command.</p>

<h4>The building blocks</h4>
<ul>
<li><b>Provider</b>: a plugin that talks to one platform's API (AWS, Azure, Cloudflare, GitHub…). Terraform downloads it during <code>init</code>.</li>
<li><b>Resource</b>: one thing to create and manage, written <code>resource "TYPE" "NAME"</code>. Its address, like <code>aws_s3_bucket.site</code>, is how you refer to it elsewhere.</li>
<li><b>Variable</b>: an input, so the same code works for different names, regions or environments.</li>
<li><b>Output</b>: a value printed after apply (an IP, a URL, an ARN) and readable by other tools.</li>
<li><b>Data source</b>: reads something that already exists without managing it, like the latest Ubuntu AMI.</li>
</ul>
<p>Terraform loads every <code>.tf</code> file in the folder together, so splitting into files is just for readability.</p>

<h4>A small, complete example: a private S3 bucket</h4>
<pre><code># main.tf
terraform {
  required_version = "&gt;= 1.5"
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~&gt; 6.0"          # any 6.x, never a surprise 7.0
    }
  }
}

provider "aws" {
  region = var.region
}

resource "aws_s3_bucket" "site" {
  bucket = var.bucket_name
  tags = {
    Project   = "devops-practice"
    ManagedBy = "terraform"
  }
}

resource "aws_s3_bucket_versioning" "site" {
  bucket = aws_s3_bucket.site.id     # a reference: Terraform creates the bucket first
  versioning_configuration {
    status = "Enabled"
  }
}

resource "aws_s3_bucket_public_access_block" "site" {
  bucket                  = aws_s3_bucket.site.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

# variables.tf
variable "region" {
  type    = string
  default = "eu-central-1"
}

variable "bucket_name" {
  description = "Globally unique S3 bucket name"
  type        = string
}

# outputs.tf
output "bucket_arn" {
  value = aws_s3_bucket.site.arn
}

# terraform.tfvars  (loaded automatically)
bucket_name = "demee-devops-practice-2026"</code></pre>
<p>References like <code>aws_s3_bucket.site.id</code> tell Terraform about <b>dependencies</b>, so it knows the bucket must exist before its versioning and access settings. Terraform finds AWS credentials the same way the AWS CLI does (<code>aws configure</code>, <code>AWS_PROFILE</code>, or environment variables). Never write access keys in a <code>.tf</code> file.</p>

<h4>The workflow: init, plan, apply, destroy</h4>
<pre><code>$ terraform init       # download providers and modules, set up the backend
$ terraform fmt        # format the files
$ terraform validate   # catch syntax and type errors without touching AWS
$ terraform plan
  # aws_s3_bucket.site will be created
  + resource "aws_s3_bucket" "site" {
      + arn    = (known after apply)
      + bucket = "demee-devops-practice-2026"
      ...
Plan: 3 to add, 0 to change, 0 to destroy.

$ terraform apply      # shows the plan again, asks you to type "yes"
Apply complete! Resources: 3 added, 0 changed, 0 destroyed.
Outputs:
bucket_arn = "arn:aws:s3:::demee-devops-practice-2026"

$ terraform destroy    # delete everything this configuration manages</code></pre>
<p>Read plans carefully: <code>+</code> create, <code>~</code> update in place, <code>-</code> destroy, and <code>-/+</code> <b>destroy and re-create</b>. Some attribute changes (like a bucket's name) can't be made in place, and <code>-/+</code> on a database means losing its data. In CI, save the reviewed plan with <code>terraform plan -out=tfplan</code> and run <code>terraform apply tfplan</code>, so exactly what was reviewed is applied.</p>

<h4>State, remote state and locking</h4>
<p>After apply, Terraform writes <code>terraform.tfstate</code>: a JSON map from each resource address to the real object's ID and attributes. That's how it knows <code>aws_s3_bucket.site</code> is that bucket, and what to change next time. Two big problems with keeping it on your laptop: teammates don't have it, and it contains <b>secrets in plain text</b> (database passwords, keys). Teams use a <b>remote backend</b>:</p>
<pre><code>terraform {
  backend "s3" {
    bucket       = "demee-terraform-state"
    key          = "practice-site/terraform.tfstate"
    region       = "eu-central-1"
    encrypt      = true
    use_lockfile = true      # S3-native locking (Terraform 1.10+)
  }
}</code></pre>
<p><b>Locking</b> stops two people (or two pipelines) running apply at the same time and corrupting the state. Older setups used a DynamoDB table for this; since Terraform 1.11 that option is deprecated in favour of <code>use_lockfile</code>. Other backends include HCP Terraform, Azure Blob Storage and Google Cloud Storage. Backend blocks can't use variables, and after changing one you run <code>terraform init</code> again. Useful state commands: <code>terraform state list</code>, <code>terraform state show aws_s3_bucket.site</code>, <code>terraform output</code>.</p>

<h4>Modules</h4>
<p>A <b>module</b> is a folder of <code>.tf</code> files you call like a function with inputs. Your root folder is itself a module. Write your own for repeated patterns, or use well-maintained ones from the Terraform Registry, always pinning a version:</p>
<pre><code>module "vpc" {
  source  = "terraform-aws-modules/vpc/aws"
  version = "~&gt; 6.0"
  name    = "practice"
  cidr    = "10.0.0.0/16"
}

module "logs_bucket" {
  source      = "./modules/bucket"     # your own module in a subfolder
  bucket_name = "demee-practice-logs"
}</code></pre>

<h4>Drift</h4>
<p><b>Drift</b> is when real infrastructure no longer matches the code, usually because someone changed it by hand in the console. <code>terraform plan</code> detects it ("Objects have changed outside of Terraform") and proposes changing it back. If the manual change was right, copy it into the code. <code>terraform apply -refresh-only</code> updates the state to match reality without changing any infrastructure. To bring an existing, hand-made resource under Terraform, write an <code>import</code> block (Terraform 1.5+) with the resource's address and real ID, then plan and apply.</p>

<h4>Common mistakes</h4>
<ul>
<li><b>Committing state or secrets.</b> Add <code>.terraform/</code>, <code>*.tfstate</code>, <code>*.tfstate.*</code> and any <code>.tfvars</code> holding secrets to <code>.gitignore</code>. Do commit <code>.terraform.lock.hcl</code>: it pins exact provider versions for everyone.</li>
<li><b>Hard-coded credentials</b> in the provider block. Use profiles locally and short-lived roles (OIDC) in CI.</li>
<li><b>Renaming a resource</b> in code (say <code>site</code> to <code>website</code>) makes Terraform plan a destroy and a create. Add a <code>moved</code> block with <code>from = aws_s3_bucket.site</code> and <code>to = aws_s3_bucket.website</code> so it just updates the state.</li>
<li><b>Unpinned versions</b>: a new major provider version can change behaviour. Always set <code>version</code> constraints.</li>
<li><code>Error: No valid credential sources found</code>: Terraform can't find AWS credentials. Run <code>aws configure</code> or <code>aws sso login</code>, or set <code>AWS_PROFILE</code>.</li>
<li><code>Error acquiring the state lock</code>: someone else is running, or a crashed run left a lock. Wait; only if you're sure nothing is running, use <code>terraform force-unlock LOCK_ID</code>.</li>
<li><code>BucketAlreadyExists</code>: S3 names are global across all AWS accounts. Pick a more unique name.</li>
</ul>
''' + sources(
    watch('ZaA0kNm18pE', 2167, 'Infrastructure as Code'),
    watch('OGYEXGy8ca4', 3179, 'CI/CD and infrastructure on AWS'),
)
},
{
'title': 'Configuration management with Ansible',
'html': '''
<p class="learn-lead">Terraform creates servers; Ansible makes them useful: packages installed, config files in place, services running. You describe the desired state in YAML, and Ansible logs in over SSH and makes each machine match it, as many times as you like, on as many machines as you like.</p>

<h4>How Ansible works</h4>
<ul>
<li><b>Agentless</b>: nothing to install on the servers. The <b>control node</b> (your laptop or a CI runner, Linux or macOS; on Windows use WSL) connects over plain <b>SSH</b> with your normal keys, copies a small Python module over, runs it and removes it. The <b>managed nodes</b> just need SSH and Python 3.</li>
<li><b>Push-based</b>: changes happen when you run Ansible, not on a schedule.</li>
<li><b>Modules</b> do the work: <code>ansible.builtin.apt</code>, <code>copy</code>, <code>template</code>, <code>service</code>, <code>user</code> and thousands more in collections. Each one knows how to check the current state before changing anything.</li>
</ul>
<pre><code>$ pipx install --include-deps ansible     # or: sudo apt install ansible
$ ansible --version</code></pre>

<h4>Inventory: which machines</h4>
<p>The <b>inventory</b> lists hosts and sorts them into groups. The INI format is the simplest:</p>
<pre><code># inventory.ini
[web]
web1 ansible_host=203.0.113.11
web2 ansible_host=203.0.113.12

[db]
db1 ansible_host=10.0.2.20

[all:vars]
ansible_user=ubuntu
ansible_ssh_private_key_file=~/.ssh/id_ed25519</code></pre>
<p>A small <code>ansible.cfg</code> next to it saves typing <code>-i inventory.ini</code> every time:</p>
<pre><code># ansible.cfg
[defaults]
inventory = inventory.ini</code></pre>
<p>In the cloud, <b>dynamic inventory</b> plugins (like <code>amazon.aws.aws_ec2</code>) build the list from your account instead, grouping instances by tags.</p>

<h4>Ad-hoc commands</h4>
<p>For one-off jobs you don't need a playbook: <code>ansible &lt;hosts&gt; -m &lt;module&gt; -a &lt;arguments&gt;</code>.</p>
<pre><code>$ ansible all -m ansible.builtin.ping          # can Ansible log in and run Python?
web1 | SUCCESS =&gt; {
    "changed": false,
    "ping": "pong"
}
$ ansible web -a "uptime"                      # default module: command
web1 | CHANGED | rc=0 &gt;&gt;
 10:42:07 up 12 days,  3:10,  0 user,  load average: 0.08, 0.03, 0.01
$ ansible web -b -m ansible.builtin.apt -a "name=htop state=present"   # -b = sudo
$ ansible db -m ansible.builtin.setup -a "filter=ansible_distribution*" # facts</code></pre>
<p>(<code>ping</code> here isn't ICMP ping: it checks SSH login and Python.)</p>

<h4>A playbook: install and run nginx</h4>
<p>A <b>playbook</b> is a YAML file with one or more <b>plays</b>; each play maps a group of hosts to a list of <b>tasks</b>, run in order.</p>
<pre><code># site.yml
---
- name: Install and run nginx
  hosts: web
  become: true                      # run tasks with sudo
  vars:
    site_title: "DevOps practice"

  tasks:
    - name: Install nginx
      ansible.builtin.apt:
        name: nginx
        state: present
        update_cache: true
        cache_valid_time: 3600      # refresh the package list at most once an hour

    - name: Deploy the nginx site config
      ansible.builtin.template:
        src: templates/site.conf.j2
        dest: /etc/nginx/sites-available/default
        owner: root
        group: root
        mode: "0644"
      notify: Reload nginx          # trigger the handler, only if this changed

    - name: Deploy the homepage
      ansible.builtin.template:
        src: templates/index.html.j2
        dest: /var/www/html/index.html
        mode: "0644"

    - name: Make sure nginx is running and starts on boot
      ansible.builtin.service:
        name: nginx
        state: started
        enabled: true

  handlers:
    - name: Reload nginx
      ansible.builtin.service:
        name: nginx
        state: reloaded</code></pre>
<p>The templates use <b>Jinja2</b>: <code>templates/index.html.j2</code> could contain <code>&lt;h1&gt;{{ site_title }}&lt;/h1&gt;&lt;p&gt;Served by {{ inventory_hostname }}&lt;/p&gt;</code>, and each server gets its own name filled in.</p>
<pre><code>$ ansible-playbook site.yml --syntax-check
$ ansible-playbook site.yml
...
PLAY RECAP *********************************************************
web1   : ok=5    changed=0    unreachable=0    failed=0    skipped=0    rescued=0    ignored=0
web2   : ok=5    changed=0    unreachable=0    failed=0    skipped=0    rescued=0    ignored=0</code></pre>
<p>That recap is from a <b>second</b> run: everything is already correct, so nothing changed. On the first run you'd see <code>changed</code> for the tasks that did real work, and the handler running at the end.</p>

<h4>Idempotency and handlers</h4>
<p><b>Idempotent</b> means running the same playbook once or ten times gives the same result. Modules make this work by describing a <i>state</i> ("nginx is present") rather than an action ("install nginx"): if it's already true, they report <code>ok</code> and do nothing. The raw <code>command</code> and <code>shell</code> modules can't know that, so they report <code>changed</code> every run. Prefer a real module, or add <code>creates:</code>/<code>removes:</code> so the command is skipped when its work is done:</p>
<pre><code># not idempotent: adds another copy of the line on every run
- name: Tune swappiness
  ansible.builtin.shell: echo "vm.swappiness=10" &gt;&gt; /etc/sysctl.conf

# idempotent: makes sure the line exists exactly once
- name: Tune swappiness
  ansible.builtin.lineinfile:
    path: /etc/sysctl.conf
    line: "vm.swappiness=10"</code></pre>
<p><b>Handlers</b> are tasks that run only when notified, and only once, at the end of the play, however many tasks notified them. So nginx is reloaded only when its config actually changed, never on a run where nothing did.</p>

<h4>Variables, roles and dry runs</h4>
<ul>
<li><b>Variables</b> can live in the play (<code>vars:</code>), in <code>group_vars/web.yml</code> (for every host in the group), in <code>host_vars/web1.yml</code>, or on the command line with <code>-e "site_title=Test"</code>, which beats everything else. <b>Facts</b> gathered at the start of each play, like <code>ansible_facts['distribution']</code>, are variables too.</li>
<li><b>Roles</b> package tasks, handlers, templates and default variables into a reusable folder: <code>ansible-galaxy role init roles/nginx</code> creates the structure, and a play uses it with <code>roles: [nginx]</code>. Community roles and collections come from Ansible Galaxy.</li>
<li><code>--check</code> is a dry run: it reports what <i>would</i> change without changing it. Add <code>--diff</code> to see the exact lines that would change in files. Note that tasks depending on earlier ones can fail in check mode (the service task can't find nginx if it wasn't really installed).</li>
<li><code>--limit web1</code> runs on one host only, which is great for trying a change on one server first. <code>-v</code> to <code>-vvvv</code> adds detail when debugging.</li>
<li>Secrets go in files encrypted with <b>Ansible Vault</b> (<code>ansible-vault create group_vars/web/vault.yml</code>), and you run with <code>--ask-vault-pass</code>.</li>
</ul>

<h4>Common errors and fixes</h4>
<ul>
<li><b>UNREACHABLE</b> with "Permission denied (publickey)": wrong user or key. Check <code>ansible_user</code> and <code>ansible_ssh_private_key_file</code>, and that <code>ssh ubuntu@203.0.113.11</code> works by hand.</li>
<li><b>Host key verification failed</b>: the server isn't in <code>known_hosts</code> yet. Connect once with <code>ssh</code>, or add it with <code>ssh-keyscan</code>.</li>
<li><b>"Missing sudo password"</b>: <code>become</code> needs a password on that server. Run with <code>-K</code> (<code>--ask-become-pass</code>).</li>
<li><b>YAML errors</b>: indentation must be spaces, and a value that <i>starts</i> with <code>{{</code> must be quoted: <code>dest: "{{ web_root }}/index.html"</code>.</li>
<li><b>"… is undefined"</b>: a variable is misspelled or not defined for that host. <code>ansible-inventory --host web1</code> shows which variables a host gets from the inventory.</li>
</ul>
''' + ''
},
{
'title': 'Monitoring, logging & alerting',
'html': '''
<p class="learn-lead">Shipping a change is half the job; knowing whether production is healthy is the other half. Building on the observability overview in Concepts &amp; practices, this chapter covers Prometheus and PromQL, dashboards, alerting without noise, SLOs and error budgets with real numbers, and centralised logging.</p>

<h4>Metrics, logs and traces</h4>
<div class="learn-table-wrap"><table class="learn-table">
<thead><tr><th></th><th>Metrics</th><th>Logs</th><th>Traces</th></tr></thead>
<tbody>
<tr><td>What</td><td>Numbers over time</td><td>Timestamped event records</td><td>One request's path through many services</td></tr>
<tr><td>Answers</td><td>Is something wrong? How much, since when?</td><td>What exactly happened, to which request?</td><td>Where did the time go? Which service failed?</td></tr>
<tr><td>Tools</td><td>Prometheus, CloudWatch</td><td>Loki, ELK / OpenSearch</td><td>OpenTelemetry, Jaeger, Tempo</td></tr>
</tbody>
</table></div>
<p>A typical investigation uses all three: a metric alert says errors went up, a trace finds the slow service, its logs explain why.</p>

<h4>Prometheus: the pull model</h4>
<p>Prometheus <b>pulls</b> (scrapes): every few seconds it sends an HTTP GET to each target's <code>/metrics</code> endpoint and stores the values in its time-series database (15 days by default). Apps expose metrics with a client library; for everything else there are <b>exporters</b>, like <code>node_exporter</code> (port 9100) for a Linux machine's CPU, memory, disk and network. Short batch jobs that finish before a scrape can push to a <b>Pushgateway</b> instead.</p>
<pre><code># what Prometheus reads from http://10.0.2.11:3000/metrics
# HELP http_requests_total Total HTTP requests.
# TYPE http_requests_total counter
http_requests_total{method="GET",status="200"} 10427
http_requests_total{method="GET",status="500"} 31</code></pre>
<pre><code># prometheus.yml
global:
  scrape_interval: 15s

rule_files:
  - alerts.yml

scrape_configs:
  - job_name: node
    static_configs:
      - targets: ["10.0.2.11:9100", "10.0.2.12:9100"]
  - job_name: app
    static_configs:
      - targets: ["10.0.2.11:3000"]</code></pre>
<p>Each series is a metric name plus <b>labels</b>. A <b>counter</b> only goes up (requests, errors), a <b>gauge</b> goes up and down (memory, queue length), a <b>histogram</b> counts observations into buckets (request durations) for percentiles. Because it pulls, Prometheus notices when a target stops answering and records it in the built-in <code>up</code> metric (1 = scrape worked, 0 = failed).</p>

<h4>PromQL by example</h4>
<pre><code>up == 0                                            # which targets are down?

rate(http_requests_total[5m])                      # requests per second, averaged over 5 min

sum by (status) (rate(http_requests_total[5m]))    # per-second rate, grouped by status code

# error ratio: share of requests that returned 5xx
sum(rate(http_requests_total{status=~"5.."}[5m]))
  / sum(rate(http_requests_total[5m]))

# 95th-percentile latency from a histogram
histogram_quantile(0.95, sum by (le) (rate(http_request_duration_seconds_bucket[5m])))

# CPU busy % per machine
100 * (1 - avg by (instance) (rate(node_cpu_seconds_total{mode="idle"}[5m])))

# will the root disk fill up within 24 hours at the current trend?
predict_linear(node_filesystem_avail_bytes{mountpoint="/"}[6h], 24 * 3600) &lt; 0</code></pre>
<p>Rule of thumb: a raw counter is useless on a graph (it just climbs), so always wrap counters in <code>rate()</code> <i>before</i> you <code>sum</code> them. Never <code>rate()</code> a gauge.</p>

<h4>Grafana dashboards</h4>
<p><b>Grafana</b> stores no data itself; it queries <b>data sources</b> (Prometheus, Loki, CloudWatch, SQL…) and draws <b>panels</b>. <b>Variables</b> like <code>$instance</code> add a dropdown so one dashboard serves every server. Import community dashboards by ID: "Node Exporter Full" (1860) is the classic for Linux hosts. Put the golden signals across the top and details below.</p>

<h4>The four golden signals</h4>
<p>Google's SRE book suggests that if you can only measure four things about a user-facing service, measure these:</p>
<ol>
<li><b>Latency</b>: how long requests take. Track slow <i>errors</i> separately from slow successes, and use percentiles (p95, p99), since averages hide the unlucky users.</li>
<li><b>Traffic</b>: demand, like requests per second.</li>
<li><b>Errors</b>: the rate of failed requests (5xx, and also wrong answers or requests that were too slow).</li>
<li><b>Saturation</b>: how full the service is: CPU, memory, disk, connection pools, queue length.</li>
</ol>
<p>Related checklists: <b>RED</b> (Rate, Errors, Duration) for services, <b>USE</b> (Utilisation, Saturation, Errors) for resources.</p>

<h4>Alerting and on-call</h4>
<p>Prometheus evaluates <b>alerting rules</b> and sends firing alerts to <b>Alertmanager</b>, which groups related alerts, removes duplicates, applies silences during maintenance, and routes them to Slack, email or a paging tool such as PagerDuty or Opsgenie.</p>
<pre><code># alerts.yml
groups:
  - name: app
    rules:
      - alert: HighErrorRate
        expr: |
          sum(rate(http_requests_total{status=~"5.."}[5m]))
            / sum(rate(http_requests_total[5m])) &gt; 0.05
        for: 5m                      # must stay true for 5 minutes before firing
        labels:
          severity: page
        annotations:
          summary: "More than 5% of requests are failing"
          description: "Error ratio is {{ $value | humanizePercentage }}."

$ promtool check config prometheus.yml    # also checks the rule files it loads</code></pre>
<ul>
<li><b>Page on symptoms users feel</b> (errors, latency, downtime), not every cause. High CPU with happy users belongs on a dashboard or in a ticket.</li>
<li><b>Every page must be actionable</b>, with a short <b>runbook</b> linked in the annotations. If the answer is "ignore it", fix or delete the alert: teams paged constantly start ignoring pages.</li>
<li><code>for:</code> stops <b>flapping</b> on brief spikes.</li>
<li><b>On-call</b> is a rotation of engineers who respond to pages, with escalation if nobody acknowledges. After a major incident, write a <b>blameless postmortem</b>: timeline, root cause, follow-ups, focused on the system rather than who slipped.</li>
</ul>

<h4>SLI, SLO, SLA and the error budget, with numbers</h4>
<p>A quick reminder: the <b>SLI</b> is what you measure, the <b>SLO</b> is your internal target, the <b>SLA</b> is the contract with customers. Say your API promises customers 99.5% (the SLA, with credits if missed) and targets 99.9% internally (the SLO), measured as "the share of requests that return a non-5xx response within 500 ms, over 30 days". The stricter SLO warns you long before the contract is at risk.</p>
<ul>
<li>The API serves 200 requests per minute. 30 days = 43,200 minutes, so 8,640,000 requests.</li>
<li><b>Error budget</b> = 100% − 99.9% = 0.1% of requests = <b>8,640 bad requests</b> allowed in 30 days. (In time terms, 0.1% of 30 days is 43.2 minutes of total outage.)</li>
<li>On day 12, a bad deploy makes half the requests fail for 30 minutes: 30 × 200 × 50% = <b>3,000</b> bad requests. That's about 35% of the budget gone; 5,640 remain.</li>
<li><b>Burn rate</b> is how fast you're spending: the actual error rate divided by the allowed one. A steady 0.5% error rate is 0.5 / 0.1 = a burn rate of 5, which would use up a 30-day budget in 30 / 5 = 6 days.</li>
</ul>
<p>Teams agree in advance what happens when the budget runs low: freeze risky releases and spend the time on reliability. Good SLO alerts page on fast burn; for example, the Google SRE workbook suggests paging when 2% of a 30-day budget is spent within one hour (a burn rate of 14.4).</p>
<div class="learn-table-wrap"><table class="learn-table">
<thead><tr><th>SLO</th><th>Allowed downtime per 30 days</th></tr></thead>
<tbody>
<tr><td>99%</td><td>7 h 12 min</td></tr>
<tr><td>99.5%</td><td>3 h 36 min</td></tr>
<tr><td>99.9%</td><td>43 min 12 s</td></tr>
<tr><td>99.95%</td><td>21 min 36 s</td></tr>
<tr><td>99.99%</td><td>4 min 19 s</td></tr>
</tbody>
</table></div>

<h4>Centralised logging</h4>
<p>With many servers, and containers that vanish with their logs, SSH plus <code>grep</code> doesn't scale. An <b>agent</b> on each machine ships logs to a central store searchable in one place:</p>
<ul>
<li><b>ELK / Elastic Stack</b>: Elasticsearch indexes the full text of every line, Logstash or Beats collect, Kibana searches. Powerful, but indexing everything costs storage and memory. <b>OpenSearch</b> is the open-source fork.</li>
<li><b>Grafana Loki</b>: indexes only a few <b>labels</b> (app, env, host) and stores lines compressed, so it's much cheaper, and you query it in Grafana beside your metrics. Collect with <b>Grafana Alloy</b> (Promtail reached end of life in March 2026), Fluent Bit or Vector.</li>
</ul>
<pre><code>{app="api", env="prod"} |= "error"                        # lines containing "error"
{app="api"} | json | status &gt;= 500                        # parse JSON logs, filter on a field
sum by (app) (rate({env="prod"} |= "error" [5m]))         # error lines per second, per app</code></pre>
<p>Log <b>structured JSON</b> with consistent fields (level, message, request ID) so you can filter logs like data and follow one request across services. Never log passwords, tokens or personal data, and set a retention period: logs get expensive.</p>

<h4>Common problems</h4>
<ul>
<li><b>Target DOWN</b> on Prometheus's Status → Targets page: "connection refused" means nothing listens on that port; "context deadline exceeded" usually means a firewall or security group is blocking the scrape.</li>
<li><b>Grafana shows "No data"</b>: wrong data source, a time range with no data, or a typo in the metric or label name. Run the query in Prometheus's own UI first.</li>
<li><b>Prometheus using huge amounts of memory</b>: <b>high cardinality</b>. Every unique label combination is a separate series, so labels like user ID, email or full URL create millions. Keep label values to small, fixed sets.</li>
<li><b>Counters drop to zero after a deploy</b>: they reset on restart. <code>rate()</code> handles that; raw values don't.</li>
</ul>
''' + sources(
    watch('OGYEXGy8ca4', 2951, 'Monitoring and logging on AWS'),
    watch('guCFLTU-XRM', 305, 'Python for monitoring and alerting'),
)
},
]
