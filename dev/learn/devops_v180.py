from build import watch, sources

# DevOps chapters added in v180 (security, GitOps, Terraform in practice). more_devops.py appends them, after the
# capstone, so links to the existing chapter numbers stay put.
V180_CHAPTERS = [
{
'title': 'Security in the pipeline (DevSecOps)',
'html': r'''
<p class="learn-lead">DevSecOps means security checks run inside the same pipeline as your tests, on every change, instead of a security review weeks after release. Each check is small and automatic. Together they catch leaked passwords, vulnerable libraries, risky infrastructure and over-powered CI jobs before any of it reaches production.</p>

<h4>Shift left: catch it where it's cheap</h4>
<p>A leaked key caught on your laptop costs a minute. The same key found in production logs costs a rotation, an investigation and maybe a breach notice. "Shift left" means moving each check as early (as far left in the pipeline) as it can go:</p>
<ul>
<li><b>On your machine:</b> a pre-commit hook that refuses to commit secrets.</li>
<li><b>On every push and pull request:</b> dependency, code and config scans in CI.</li>
<li><b>On every image:</b> a vulnerability scan before it's pushed (Docker chapter 6).</li>
<li><b>In production:</b> patching, least privilege and monitoring (DevOps chapter 7).</li>
</ul>

<h4>Secrets never go in Git</h4>
<p>Anything committed stays in the history, even after you delete it in the next commit, and anyone who clones the repo gets it. Bots scan public GitHub for keys within minutes. So:</p>
<ul>
<li>Keep secrets in <code>.env</code> files that are in <code>.gitignore</code>, and commit a <code>.env.example</code> with the names but no values.</li>
<li>In CI, use the platform's secret store (GitHub Actions secrets, GitLab CI variables), never a value in the workflow file.</li>
<li>Run a scanner before each commit. <b>gitleaks</b> knows hundreds of token formats; with the <code>pre-commit</code> framework it runs automatically:
<pre><code># .pre-commit-config.yaml
repos:
  - repo: https://github.com/gitleaks/gitleaks
    rev: v8.21.2          # pin a release
    hooks:
      - id: gitleaks

$ pip install pre-commit
$ pre-commit install            # from now on, every git commit is checked</code></pre></li>
<li>Turn on GitHub's <b>secret scanning with push protection</b> (Settings, then Code security). It blocks pushes that contain known token formats.</li>
</ul>
<div class="learn-callout">Leaked a secret anyway? <b>Rotate it first</b>: revoke the key and make a new one. Cleaning it out of the Git history comes second, because by the time you notice, someone may already have a copy.</div>

<h4>Dependencies: most of your code isn't yours</h4>
<p>A typical app pulls in hundreds of packages, and vulnerabilities are found in them every week. Check them on every build, and let a bot open pull requests for updates:</p>
<pre><code>$ pip-audit                     # Python: checks installed packages against known vulnerabilities
$ npm audit --audit-level=high  # Node: exits non-zero on high or critical issues

# .github/dependabot.yml: weekly update PRs for packages, base images and actions
version: 2
updates:
  - package-ecosystem: "pip"
    directory: "/"
    schedule: { interval: "weekly" }
  - package-ecosystem: "docker"
    directory: "/"
    schedule: { interval: "weekly" }
  - package-ecosystem: "github-actions"
    directory: "/"
    schedule: { interval: "weekly" }</code></pre>
<p>Small, frequent updates are easy to review and test. A year of skipped updates turns into one scary upgrade nobody wants to do.</p>

<h4>Your own code: static analysis</h4>
<p><b>SAST</b> (static application security testing) reads source code for risky patterns: SQL built by string concatenation, user input passed to a shell, disabled TLS checks. <b>CodeQL</b> is free for public repositories on GitHub (Security tab, then Code scanning; the "default setup" needs no YAML at all). <b>Semgrep</b> is another popular choice. Expect some false alarms; review each finding, fix or dismiss it with a reason.</p>

<h4>Infrastructure as code: scan the config too</h4>
<p>A Terraform file can open SSH to the whole internet or make a bucket public without a single line of app code changing. Config scanners catch that before <code>apply</code>:</p>
<pre><code>$ trivy config .                 # Terraform, Kubernetes YAML, Dockerfiles, Helm charts
main.tf:12
HIGH: Security group rule allows ingress from public internet (0.0.0.0/0) to port 22</code></pre>
<p><b>Checkov</b> does the same job. Run it in the pull request, next to <code>terraform plan</code>, so the reviewer sees both.</p>

<h4>Least privilege for the pipeline itself</h4>
<p>CI holds the keys to production, so it's a favourite target. Four habits shrink the damage if a job is ever compromised:</p>
<ul>
<li><b>Give the workflow token only what it needs.</b> Put <code>permissions: contents: read</code> at the top of every workflow and add more (like <code>packages: write</code>) only to the job that needs it.</li>
<li><b>Pin third-party actions to a commit SHA</b>, not a tag: <code>uses: some/action@8f4b7f8...</code>. Tags can be moved. In March 2025 the tags of a widely used action, tj-actions/changed-files, were pointed at malicious code that printed CI secrets into build logs; workflows pinned to a SHA weren't affected. Dependabot can keep pinned SHAs up to date.</li>
<li><b>Use OIDC instead of stored cloud keys.</b> With <code>permissions: id-token: write</code>, the job gets a short-lived token from GitHub, swaps it for temporary AWS credentials, and nothing long-lived is stored anywhere. The IAM role's trust policy decides which repository and branch may use it.</li>
<li><b>Protect deploys with environments.</b> A GitHub environment called <code>production</code> with required reviewers makes a person approve before any job using its secrets can run.</li>
</ul>

<h4>Putting it together</h4>
<pre><code>name: checks
on: [push, pull_request]
permissions:
  contents: read

jobs:
  security:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with: { fetch-depth: 0 }            # full history, so gitleaks sees every commit
      - name: Secrets
        uses: gitleaks/gitleaks-action@v2
        env: { GITHUB_TOKEN: "${{ secrets.GITHUB_TOKEN }}" }   # repos owned by an organisation also need a free GITLEAKS_LICENSE
      - name: Dependencies
        run: pip install pip-audit &amp;&amp; pip-audit -r requirements.txt
      - name: Terraform and Kubernetes config
        run: |
          curl -sfL https://raw.githubusercontent.com/aquasecurity/trivy/main/contrib/install.sh | sh -s -- -b /usr/local/bin
          trivy config --severity HIGH,CRITICAL --exit-code 1 .
      - name: Image
        run: |
          docker build -t app:${{ github.sha }} .
          trivy image --severity HIGH,CRITICAL --ignore-unfixed --exit-code 1 app:${{ github.sha }}</code></pre>
<p>Make the security job a <b>required check</b> on the main branch (branch protection), and a pull request can't merge until it's green.</p>

<h4>Common mistakes</h4>
<ul>
<li><b>Scanning but never failing the build.</b> A report nobody reads changes nothing. Fail on what you can act on (high severity, fix available) and track the rest.</li>
<li><b>Failing on everything on day one.</b> The team learns to ignore red builds. Start strict on new findings only, then work through the old ones.</li>
<li><b>Secrets in logs.</b> <code>echo $TOKEN</code> or <code>set -x</code> in a CI script prints them. GitHub masks secrets it knows about, but not values derived from them.</li>
<li><b>One admin key for everything.</b> Separate credentials per environment and per job, each with the narrowest permissions that work.</li>
<li><b>Forgetting the runtime.</b> A clean scan at build time doesn't stay clean. Rebuild and redeploy regularly so base images pick up fixes.</li>
</ul>
''' + sources(
    watch('MIWH2CpVyXs', 444, 'Shifting testing left'),
    watch('MIWH2CpVyXs', 681, 'A CI pipeline with code quality checks'),
    watch('R8_veQiYBjI', 1475, 'Build an image and push it to a private registry'),
) + '''
'''
},
{
'title': 'GitOps with Argo CD',
'html': r'''
<p class="learn-lead">In the pipelines so far, CI pushes each new version into the cluster. GitOps flips that around: a Git repository describes exactly what should run, and an agent inside the cluster keeps the cluster matching it. Deploying becomes a commit, rolling back becomes a revert, and every change has a reviewer and a history.</p>

<h4>Push versus pull deploys</h4>
<p>In a <b>push</b> deploy, the CI job runs <code>kubectl apply</code> or <code>helm upgrade</code> against the cluster. That works, but CI needs admin credentials for every cluster, and nothing notices if someone later edits the cluster by hand.</p>
<p>In a <b>pull</b> (GitOps) deploy, an agent such as <b>Argo CD</b> or <b>Flux</b> runs inside the cluster, watches a Git repository and applies whatever it says. CI never touches the cluster; it only commits to Git. If the cluster drifts from Git, the agent sees it and can put it back.</p>
<p>Two principles carry the whole idea: <b>Git is the single source of truth</b> for what runs, and <b>the cluster is reconciled continuously</b>, not just at deploy time.</p>

<h4>The pieces</h4>
<ul>
<li><b>A config repository</b> with the Kubernetes manifests, Helm values or Kustomize overlays for each app and environment. Teams usually keep it separate from the app's code, so a config change doesn't trigger an app build and the history reads like a deploy log.</li>
<li><b>Argo CD</b>, installed in the cluster, with a web UI and a CLI.</li>
<li><b>An Application</b>: an Argo CD object that says "keep this path of this repo applied to this namespace".</li>
</ul>

<h4>Install Argo CD on your practice cluster</h4>
<p>Use the kind cluster from Kubernetes chapter 6:</p>
<pre><code>$ kubectl create namespace argocd
$ kubectl apply -n argocd -f https://raw.githubusercontent.com/argoproj/argo-cd/stable/manifests/install.yaml
$ kubectl -n argocd get pods                       # wait until every pod is Running

# the first admin password, then the UI on https://localhost:8080 (accept the self-signed certificate)
$ kubectl -n argocd get secret argocd-initial-admin-secret -o jsonpath="{.data.password}" | base64 -d; echo
$ kubectl port-forward svc/argocd-server -n argocd 8080:443</code></pre>
<p>Log in as <code>admin</code>. The <code>argocd</code> CLI works too: <code>argocd login localhost:8080 --username admin --insecure</code>.</p>

<h4>Your first Application</h4>
<p>Argo CD's own example repository has a small app called guestbook. This manifest tells Argo CD to keep it running in a <code>guestbook</code> namespace:</p>
<pre><code># guestbook-app.yaml
apiVersion: argoproj.io/v1alpha1
kind: Application
metadata:
  name: guestbook
  namespace: argocd                 # Applications live in Argo CD's namespace
spec:
  project: default
  source:
    repoURL: https://github.com/argoproj/argocd-example-apps.git
    targetRevision: HEAD            # a branch, a tag or a commit
    path: guestbook                 # the folder with the manifests
  destination:
    server: https://kubernetes.default.svc   # this same cluster
    namespace: guestbook
  syncPolicy:
    automated:
      prune: true                   # delete things that were removed from Git
      selfHeal: true                # undo changes made by hand in the cluster
    syncOptions:
      - CreateNamespace=true

$ kubectl apply -f guestbook-app.yaml
$ kubectl -n guestbook get pods                    # Argo CD created them, not you</code></pre>
<p>In the UI the app shows two statuses: <b>Synced / OutOfSync</b> (does the cluster match Git?) and <b>Healthy / Progressing / Degraded</b> (are the resources actually working?).</p>

<h4>Drift and self-healing</h4>
<p>Try changing the cluster behind Argo CD's back:</p>
<pre><code>$ kubectl -n guestbook scale deployment guestbook-ui --replicas=5
$ kubectl -n guestbook get deployment guestbook-ui -w     # within moments it goes back to what Git says</code></pre>
<p>With <code>selfHeal</code> on, a hand-made change lasts seconds. That's the point: the only way to change production is a reviewed commit. Without <code>selfHeal</code>, the app just turns OutOfSync and waits for you to sync it.</p>

<h4>How a new version gets deployed</h4>
<ol>
<li>A developer merges a change to the app repository.</li>
<li>CI tests it, builds the image and pushes <code>shop-api:3f9c2a1</code> to the registry, exactly as before.</li>
<li>CI (or a bot such as Argo CD Image Updater) commits the new tag into the config repository, often through a pull request for production.</li>
<li>Argo CD notices the commit (it checks about every 3 minutes by default, or straight away with a webhook) and rolls the Deployment out.</li>
</ol>
<p><b>Rolling back</b> is <code>git revert</code> on the config repository: the old tag comes back, and Argo CD applies it. The history shows who deployed what and when, and who rolled it back.</p>

<h4>More than one app or environment</h4>
<ul>
<li>A common layout is one folder per environment in the config repo (<code>envs/staging</code>, <code>envs/production</code>), each an overlay with its own replicas and image tag, and one Application per folder.</li>
<li>The <b>app of apps</b> pattern is one Application whose folder contains other Application manifests, so a whole cluster is bootstrapped from one object.</li>
<li><b>ApplicationSets</b> generate Applications from a template, for example one per cluster or one per folder.</li>
</ul>
<p><b>Flux</b> is the other big GitOps tool. Both Argo CD and Flux are graduated CNCF projects; Argo CD is known for its UI, Flux for being a set of small controllers you drive entirely from Git.</p>

<h4>Common problems</h4>
<ul>
<li><b>Stuck OutOfSync on a field you never set</b>: something else in the cluster (an autoscaler, a mutating webhook) changes it. Tell Argo CD to ignore that field with <code>ignoreDifferences</code>, or let the HPA own <code>replicas</code> by leaving it out of the manifest.</li>
<li><b>"repository not accessible"</b>: private repos need credentials. Add them with <code>argocd repo add</code> using a deploy key or token.</li>
<li><b>Rollback button greyed out</b>: Argo CD won't roll back while automated sync is on, because Git would win again a moment later. Revert in Git instead.</li>
<li><b>Secrets in the config repo</b>: never commit plain Kubernetes Secrets. Use Sealed Secrets, SOPS, or the External Secrets Operator to pull them from a secrets manager.</li>
</ul>
'''
},
{
'title': 'Terraform in practice: variables, modules and environments',
'html': r'''
<p class="learn-lead">Chapter 5 built one bucket from one file. Real infrastructure has a dev and a production copy that should differ only in size and names, pieces that repeat, resources that already exist, and a team that changes it through pull requests. This chapter covers the Terraform features that make that manageable.</p>

<h4>Variables, outputs and locals</h4>
<p><b>Variables</b> are a configuration's inputs, <b>outputs</b> are what it reports back, and <b>locals</b> are named values you compute inside it:</p>
<pre><code># variables.tf
variable "env" {
  type        = string
  description = "dev, staging or prod"
  validation {
    condition     = contains(["dev", "staging", "prod"], var.env)
    error_message = "env must be dev, staging or prod."
  }
}
variable "instance_type" {
  type    = string
  default = "t3.micro"
}
variable "db_password" {
  type      = string
  sensitive = true                  # hidden in plan output
}

# main.tf
locals {
  name = "shop-${var.env}"
  tags = { project = "shop", env = var.env, managed_by = "terraform" }
}
resource "aws_s3_bucket" "assets" {
  bucket = "${local.name}-assets"
  tags   = local.tags
}

# outputs.tf
output "assets_bucket" {
  value = aws_s3_bucket.assets.bucket
}</code></pre>
<p>Values come from, in rising priority: the <code>default</code>, a <code>terraform.tfvars</code> or <code>*.auto.tfvars</code> file (loaded automatically), <code>-var-file=prod.tfvars</code>, and <code>-var "env=prod"</code> on the command line. Environment variables named <code>TF_VAR_db_password</code> also work, which is how CI passes secrets without writing them to a file.</p>

<h4>Many of the same thing: count and for_each</h4>
<pre><code># count: N copies, numbered 0, 1, 2...
resource "aws_instance" "web" {
  count         = 3
  ami           = data.aws_ami.ubuntu.id
  instance_type = var.instance_type
  tags          = { Name = "web-${count.index}" }
}

# for_each: one per key, named by the key
resource "aws_s3_bucket" "store" {
  for_each = toset(["logs", "backups", "uploads"])
  bucket   = "${local.name}-${each.key}"
}</code></pre>
<p>Prefer <code>for_each</code> for anything with a name. With <code>count</code>, removing the middle item renumbers everything after it, and Terraform destroys and recreates resources that didn't need to change. With <code>for_each</code>, each resource is tracked by its key (<code>aws_s3_bucket.store["logs"]</code>), so removing one touches only that one.</p>

<h4>Data sources: read what already exists</h4>
<p>A <code>data</code> block looks something up instead of creating it: the newest Ubuntu image, the current account ID, a VPC another team manages.</p>
<pre><code>data "aws_ami" "ubuntu" {
  most_recent = true
  owners      = ["099720109477"]                 # Canonical, the publisher of Ubuntu
  filter {
    name   = "name"
    values = ["ubuntu/images/hvm-ssd-gp3/ubuntu-noble-24.04-amd64-server-*"]
  }
}
data "aws_caller_identity" "current" {}

output "account_id" { value = data.aws_caller_identity.current.account_id }</code></pre>

<h4>Modules: write it once, use it everywhere</h4>
<p>A <b>module</b> is just a folder of <code>.tf</code> files with variables and outputs. Every configuration is already a module (the root module); you can call others from it:</p>
<pre><code>modules/
  web_service/
    variables.tf      # name, instance_type, instance_count, vpc_id...
    main.tf           # the security group, instances, load balancer target group
    outputs.tf        # the load balancer DNS name
envs/
  dev/main.tf
  prod/main.tf

# envs/prod/main.tf
module "api" {
  source         = "../../modules/web_service"
  name           = "shop-api-prod"
  instance_type  = "t3.medium"
  instance_count = 3
}
output "api_url" { value = module.api.url }</code></pre>
<p>Run <code>terraform init</code> again after adding or changing a module's <code>source</code>. Public modules from the Terraform Registry work the same way with <code>source = "terraform-aws-modules/vpc/aws"</code> and a <code>version</code> constraint; read one before you use it, since you're taking on all of its choices.</p>

<h4>Environments: one folder each</h4>
<p>The simplest layout that stays safe is a folder per environment, each with its own backend (its own state file) and a small <code>main.tf</code> that calls the shared modules. Dev and prod can't touch each other's state, plans are easy to read, and prod can pin an older module version while dev tries a new one.</p>
<p>Terraform also has <b>workspaces</b> (<code>terraform workspace new dev</code>), several state files for one folder of code, with <code>terraform.workspace</code> holding the current name. They're handy for short-lived copies, but it's easy to run <code>apply</code> in the wrong one, so most teams use separate folders for real environments.</p>

<h4>Importing and moving without destroying</h4>
<p>Resources made by hand can be brought under Terraform with an <code>import</code> block (Terraform 1.5 and later). Terraform can even write the resource block for you:</p>
<pre><code>import {
  to = aws_s3_bucket.legacy
  id = "shop-old-uploads"            # the bucket's real name
}

$ terraform plan -generate-config-out=generated.tf   # writes a starting resource block
$ terraform apply                                    # now it's in state; tidy generated.tf by hand</code></pre>
<p>Renaming a resource in code normally means "destroy the old one, create a new one". A <code>moved</code> block tells Terraform it's the same thing under a new address:</p>
<pre><code>moved {
  from = aws_s3_bucket.assets
  to   = aws_s3_bucket.store["assets"]
}</code></pre>

<h4>Guard rails with lifecycle</h4>
<pre><code>resource "aws_db_instance" "main" {
  # ...
  lifecycle {
    prevent_destroy       = true                # any plan that would delete it fails
    ignore_changes        = [tags["last_backup"]]   # changed by something else, don't fight it
  }
}</code></pre>

<h4>Terraform in a team: plan in the PR, apply on merge</h4>
<ol>
<li>Every pull request runs <code>terraform fmt -check</code>, <code>terraform validate</code>, a linter such as <b>tflint</b>, a config scan (<code>trivy config</code>, see DevOps chapter 11) and <code>terraform plan</code>, and posts the plan as a comment.</li>
<li>The reviewer reads the plan, not just the code: "3 to add, 0 to change, 0 to destroy" is the line that matters.</li>
<li>After merge, CI runs <code>terraform apply</code> on that same plan, using OIDC credentials (no stored keys) and the shared, locked remote state from chapter 5.</li>
</ol>
<p>Nobody runs <code>apply</code> from a laptop against prod. That one rule prevents most Terraform disasters.</p>

<h4>Common mistakes</h4>
<ul>
<li><b>Hard-coding names and sizes</b> so dev and prod need separate copies of the code. Make them variables and keep one module.</li>
<li><b>Using count for named things</b>, then watching Terraform rebuild half of them after one deletion. Use for_each.</li>
<li><b>Secrets in .tfvars files committed to Git.</b> Pass them as <code>TF_VAR_</code> environment variables from the CI secret store, or read them from a secrets manager with a data source. Remember the state file still contains them, so keep state encrypted and private.</li>
<li><b>Renaming without a moved block</b>, and a "simple refactor" plan wants to destroy a database. Always read the plan.</li>
<li><b>Huge root modules</b> where one plan takes ten minutes and touches everything. Split by lifetime and owner: network, data, apps.</li>
</ul>
''' + sources(
    watch('l5k1ai_GBDE'),
    watch('7xngnjfIlK4'),
) + '''
'''
},
]
