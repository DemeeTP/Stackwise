from build import watch, sources

CHAPTERS = [
{
'title': 'Core tools',
'html': '''
<p class="learn-lead">DevOps is a way of working where the people who write software and the people who run it share responsibility for getting changes to users quickly and safely. In practice that means automating everything between "I wrote code" and "it's running in production", with a set of tools that each own one step.</p>

<h4>The idea behind DevOps</h4>
<p>Traditionally developers wrote code and "threw it over the wall" to an operations team, who deployed it by hand, often weeks later. Releases were rare, risky and slow. DevOps replaces that with small, frequent changes that flow through an automated pipeline, with fast feedback when something breaks. The lifecycle is usually drawn as a loop: <b>plan → code → build → test → release → deploy → operate → monitor</b>, and back to plan with what you learned.</p>

<h4>The toolchain, one job each</h4>
<ul>
<li><b>Git</b> (with GitHub or GitLab): version control, the single source of truth for code and, increasingly, for infrastructure too.</li>
<li><b>Jenkins, GitHub Actions, GitLab CI</b>: CI/CD servers that run the pipeline on every change.</li>
<li><b>Docker</b>: packages an app with everything it needs into an image that runs the same everywhere.</li>
<li><b>Kubernetes</b>: runs and manages many containers across many machines, restarting and scaling them automatically.</li>
<li><b>Terraform</b>: infrastructure as code; creates servers, networks and databases in the cloud from config files.</li>
<li><b>Ansible</b>: configuration management; logs in to existing servers and brings them to a described state (packages installed, files in place, services running), using YAML playbooks.</li>
<li><b>Prometheus and Grafana</b>: monitoring; collect metrics and draw dashboards and alerts.</li>
</ul>
<p>The easy way to keep Terraform and Ansible apart: Terraform <i>creates</i> the infrastructure, Ansible <i>configures</i> what's on it. Likewise, Docker packages <i>one</i> app; Kubernetes manages <i>many</i> containers at scale.</p>
{{DIAG:TOOL_LIFECYCLE}}

<h4>Cloud platforms</h4>
<p>Most of this runs in a public cloud: you rent computing, storage and networking by the hour instead of buying hardware. The big providers offer the same basic building blocks under different names:</p>
<ul>
<li><b>AWS</b> (Amazon Web Services): the largest and most widely used. EC2 for virtual machines, S3 for file storage, IAM for permissions.</li>
<li><b>Azure</b>: Microsoft's cloud, strong in companies already using Windows servers and Active Directory.</li>
<li><b>GCP</b> (Google Cloud Platform): known for Kubernetes (Google created it and runs GKE), BigQuery and data/ML tools.</li>
<li><b>DigitalOcean</b>: simpler and cheaper, popular for small apps and learning. Its virtual machines are called Droplets.</li>
</ul>
<div class="learn-callout">Exam distractors: tools like Power BI or Excel are for business reporting, not DevOps. If a question lists "DevOps tools", look for the ones above.</div>
''' + sources(
    watch('GzIFoJBVwh8', 29, 'Why Linux is at the heart of DevOps'),
    watch('OGYEXGy8ca4', 0, 'Tour of the most important AWS services'),
)
},
{
'title': 'CI/CD & deployment',
'html': '''
<p class="learn-lead">CI/CD is the automated path every change takes to production. Nana's CI video makes the key point: automated tests are a <b>gatekeeper</b>. Code only moves forward if they pass, so broken changes are caught minutes after they're written instead of by users.</p>

<h4>Continuous Integration</h4>
<p>In <b>CI</b>, developers merge small changes into the shared branch often (at least daily), and every push automatically triggers a pipeline that builds the code and runs the tests. Tests run at several points:</p>
<ul>
<li>on every <b>feature branch</b> push, so you learn about a problem while the change is fresh in your head;</li>
<li>on every <b>pull/merge request</b>, where a failing check blocks the merge: the gatekeeper;</li>
<li>on <b>main</b> after merging, because the combination of everyone's changes can fail even when each passed alone.</li>
</ul>
<p>Testing as early as possible is called <b>shifting left</b> (left being the start of the timeline). The earlier a bug is found, the cheaper it is to fix. Pipelines typically run several kinds of checks: <b>unit tests</b> (small functions in isolation), <b>integration tests</b> (parts working together, like app plus database), <b>linting</b> and code-quality scans, and security scans of dependencies.</p>

<h4>Continuous Delivery and Deployment</h4>
<p>Once the code passes, it's packaged into an <b>artifact</b> (today usually a Docker image), tagged with a version or commit ID, and stored in a <b>registry</b>. Then it's released through <b>environments</b>: typically dev, then staging (a copy of production for final checks), then production.</p>
<ul>
<li><b>Continuous Delivery</b>: every passing build is ready to go live, but a human clicks the button for production.</li>
<li><b>Continuous Deployment</b>: every passing build goes to production automatically, no human step.</li>
</ul>
{{DIAG:CICD_GATE_EN}}

<h4>Deployment strategies</h4>
<p>Replacing a running app without downtime needs a plan:</p>
<ul>
<li><b>Rolling</b>: replace servers or pods a few at a time. Kubernetes does this by default.</li>
<li><b>Blue-green</b>: run the new version (green) next to the old one (blue), test it, then switch all traffic at once. Rolling back is just switching back.</li>
<li><b>Canary</b>: send a small share of users (say 5%) to the new version, watch error rates, and increase gradually if it's healthy.</li>
<li><b>Feature flags</b>: ship code switched off and turn features on for chosen users without a new deployment.</li>
<li><b>Rollback</b>: going back to the previous version when something goes wrong. Pipelines should make this one click, which is why artifacts are kept with version tags.</li>
</ul>

<h4>CI/CD on AWS</h4>
<p>The edureka AWS DevOps tutorial builds the same pipeline with AWS's own services: <b>CodeCommit</b> (Git hosting), <b>CodeBuild</b> (build and test), <b>CodeDeploy</b> (deploy to EC2 or other targets) and <b>CodePipeline</b>, which chains them together and triggers on every change. Jenkins, GitHub Actions and GitLab CI do the same job; the choice is mostly about where your code already lives.</p>
''' + sources(
    watch('MIWH2CpVyXs', 32, 'Why tests matter'),
    watch('MIWH2CpVyXs', 204, 'Tests as the gatekeeper on merge requests'),
    watch('MIWH2CpVyXs', 406, 'What CI and a CI pipeline are, shifting left'),
    watch('FhLu0ASUrzA', 597, 'CI/CD pipeline on AWS'),
)
},


{
'title': 'Cloud computing & AWS',
'html': '''
<p class="learn-lead">Cloud computing means renting infrastructure on demand and paying for what you use. The Be A Better Dev videos cover the concepts that come up in every cloud design, and the most important AWS services that implement them.</p>

<h4>Scaling</h4>
<p><b>Vertical scaling</b> (scaling up) means a bigger machine: more CPU and RAM. It's simple but has a ceiling, and upgrading usually means a restart. <b>Horizontal scaling</b> (scaling out) means more machines of the same size behind a load balancer. There's practically no ceiling and no single point of failure, but the app must be <b>stateless</b>: session data lives in a shared database or cache, not on one server, so any server can answer any request.</p>
<p><b>Autoscaling</b> adds and removes servers (or containers) automatically based on a metric like CPU usage or request count: more machines at peak times, fewer at night, so you pay for what you actually need.</p>

<h4>Serverless and event-driven</h4>
<p>With <b>serverless</b> functions (AWS <b>Lambda</b>) you upload just a function; the cloud runs it when it's triggered, scales it automatically, and bills per call. There are no servers to patch, at the cost of time limits, cold starts and less control. It suits <b>event-driven</b> designs, where services react to events instead of calling each other directly: "a file was uploaded", "an order was placed". Queues and topics (<b>SQS</b>, <b>SNS</b>, <b>EventBridge</b>) pass those events along and keep services loosely connected, so one slow service doesn't bring down the rest.</p>

<h4>Storage types</h4>
<ul>
<li><b>Object storage</b> (<b>S3</b>): files ("objects") in buckets, reached over HTTP. Practically unlimited and cheap. Used for backups, images, logs, static websites.</li>
<li><b>Block storage</b> (<b>EBS</b>): a virtual hard disk attached to one server. Used for operating systems and databases.</li>
<li><b>File storage</b> (<b>EFS</b>): a shared network drive that many servers mount at once.</li>
</ul>

<h4>Availability and durability</h4>
<p><b>Availability</b> is whether the service is up and answering, measured in "nines": 99.9% availability allows about 8.8 hours of downtime a year, 99.99% about 53 minutes. <b>Durability</b> is whether stored data survives: S3 is designed for 11 nines of durability, meaning it's practically never lost. They're different: a system can be temporarily down (unavailable) while your data is perfectly safe (durable).</p>
<p>Clouds are split into <b>regions</b> (geographic areas, like Frankfurt) and each region into several <b>availability zones</b>: separate data centres with their own power and network. Running copies in two or more zones keeps you up if one fails.</p>

<h4>The main AWS services, by job</h4>
<div class="learn-table-wrap"><table class="learn-table">
<tr><th>Job</th><th>AWS service</th></tr>
<tr><td>DNS for your domains</td><td>Route 53</td></tr>
<tr><td>Virtual machines</td><td>EC2</td></tr>
<tr><td>Containers</td><td>ECS, EKS (Kubernetes), Fargate (serverless containers), ECR (image registry)</td></tr>
<tr><td>Functions</td><td>Lambda</td></tr>
<tr><td>Load balancing and autoscaling</td><td>Elastic Load Balancing (ALB/NLB), Auto Scaling groups</td></tr>
<tr><td>Storage</td><td>S3 (objects), EBS (disks), EFS (shared files)</td></tr>
<tr><td>CDN</td><td>CloudFront</td></tr>
<tr><td>Databases and caching</td><td>RDS / Aurora (SQL), DynamoDB (NoSQL), ElastiCache (Redis)</td></tr>
<tr><td>APIs and user login</td><td>API Gateway, Cognito</td></tr>
<tr><td>Messaging</td><td>SQS (queues), SNS (notifications), EventBridge (events), Step Functions (workflows)</td></tr>
<tr><td>Secrets and config</td><td>Secrets Manager, Systems Manager Parameter Store</td></tr>
<tr><td>Monitoring and logs</td><td>CloudWatch</td></tr>
<tr><td>Permissions</td><td>IAM (users, roles, policies)</td></tr>
<tr><td>Private network</td><td>VPC (see Networking)</td></tr>
<tr><td>Infrastructure as code and CI/CD</td><td>CloudFormation / CDK, CodePipeline, CodeBuild, CodeDeploy</td></tr>
</table></div>
<p><b>IAM</b> deserves a special mention: every action in AWS is checked against IAM policies. The golden rule is <b>least privilege</b>: give each user, server and pipeline only the permissions it actually needs, and give servers <b>roles</b> instead of storing access keys on them.</p>
''' + sources(
    watch('ZaA0kNm18pE', 18, 'Scaling, load balancing, autoscaling'),
    watch('ZaA0kNm18pE', 651, 'Serverless and event-driven architecture'),
    watch('ZaA0kNm18pE', 1631, 'Storage, availability, durability'),
    watch('OGYEXGy8ca4', 792, 'Compute, containers and serverless on AWS'),
    watch('OGYEXGy8ca4', 1490, 'Databases and caching'),
    watch('OGYEXGy8ca4', 3554, 'IAM and networking'),
)
},
{
'title': 'Concepts & practices',
'html': '''
<p class="learn-lead">Beyond the tools, DevOps rests on a few ideas: treat infrastructure like code, design systems that can change safely, and always know what your system is doing in production.</p>

<h4>Infrastructure as Code</h4>
<p><b>IaC</b> means describing servers, networks and databases in files instead of clicking through a cloud console. The files live in Git, so infrastructure changes get reviewed, versioned and can be rebuilt identically in a new region or after a disaster. No more "nobody knows how that server was set up".</p>
<pre><code># main.tf (Terraform)
resource "aws_instance" "web" {
  ami           = "ami-0abcdef1234567890"
  instance_type = "t3.micro"
  tags = { Name = "web-01" }
}

$ terraform init      # download the provider plugins
$ terraform plan      # preview: what would change?
$ terraform apply     # make it so
$ terraform destroy   # remove everything it created</code></pre>
<p>Terraform is <b>declarative</b>: you describe the end result, not the steps, and it works out what to create, change or delete. It records what it built in a <b>state file</b>, which teams keep in shared remote storage. AWS's own equivalent is CloudFormation. <b>Ansible</b> complements it by configuring the servers once they exist; it connects over SSH and needs no agent installed on them.</p>

<h4>Monoliths and microservices</h4>
<p>A <b>monolith</b> is one application deployed as a single unit: simple to build, test and deploy at first, but every change redeploys everything and one part can't scale without the rest. <b>Microservices</b> split the system into small services that each own one job and their own data, talk over APIs or events, and deploy independently. That brings flexibility and independent scaling, but much more to operate: networking, monitoring, and failures between services. Containers and Kubernetes are what made microservices practical.</p>

<h4>Observability: knowing what's happening</h4>
<p>You can't fix what you can't see. <b>Observability</b> rests on three kinds of data:</p>
<ul>
<li><b>Metrics</b>: numbers over time (CPU, request rate, error rate, response time). Collected by <b>Prometheus</b> or CloudWatch, graphed in <b>Grafana</b>.</li>
<li><b>Logs</b>: timestamped records of events, collected centrally (ELK stack, Loki, CloudWatch Logs) so you can search across all servers at once.</li>
<li><b>Traces</b>: the path of a single request across several services, showing where time was spent.</li>
</ul>
<p><b>Alerts</b> turn metrics into action: page someone when the error rate goes above 5% for five minutes, not every time CPU briefly spikes.</p>

<h4>SRE and reliability targets</h4>
<p><b>Site Reliability Engineering</b> (from Google) applies software engineering to operations. Its vocabulary: an <b>SLI</b> is something measured (the percentage of requests that succeed), an <b>SLO</b> is the internal target for it (99.9% over 30 days), and an <b>SLA</b> is the promise to customers, with penalties if missed. The gap between 100% and the SLO is the <b>error budget</b>: while there's budget left, ship features; when it's used up, focus on stability.</p>

<h4>GitOps and DevSecOps</h4>
<p><b>GitOps</b> takes IaC one step further: the Git repository describes exactly what should run in production, and a tool like Argo CD continuously syncs the cluster to match it. Deploying means merging a pull request, and rolling back means reverting one. <b>DevSecOps</b> builds security into every step instead of checking it at the end: scanning code and dependencies in CI, scanning images, keeping secrets out of Git, and least-privilege permissions everywhere.</p>
''' + sources(
    watch('ZaA0kNm18pE', 2167, 'Infrastructure as Code'),
    watch('OGYEXGy8ca4', 2952, 'Monitoring and logging on AWS'),
    watch('guCFLTU-XRM', 95, 'Python for automation and IaC'),
)
},
{
'title': 'How it all fits together',
'html': '''
<p class="learn-lead">Each topic on this site is one piece of the same machine. Following a single change from your keyboard to users shows where every piece fits.</p>

<h4>The journey of one change</h4>
<ol>
<li><b>Code</b>: you create a branch, edit files and commit (<b>Git</b>). The app is written in, or automated with, <b>Python</b> and shell scripts.</li>
<li><b>Push and review</b>: you push the branch and open a pull request on GitHub. A teammate reviews it.</li>
<li><b>Continuous integration</b>: the push triggers a pipeline (<b>GitHub Actions / GitLab CI</b>) on a runner, a <b>Linux</b> machine. It installs dependencies and runs the tests. If any fail, the merge is blocked.</li>
<li><b>Build</b>: after merging, the pipeline builds a <b>Docker</b> image tagged with the commit ID and pushes it to a registry.</li>
<li><b>Deploy</b>: the pipeline updates the <b>Kubernetes</b> Deployment to the new image tag, and Kubernetes does a rolling update: new pods start, pass their health checks, then old pods are removed. No downtime.</li>
<li><b>Infrastructure</b>: the cluster, VPC, databases and load balancer it all runs on were created by <b>Terraform</b> in the <b>cloud</b> (AWS), and are themselves versioned in Git.</li>
<li><b>Traffic</b>: a user types your domain. <b>DNS</b> returns the load balancer's IP, the request arrives over <b>HTTPS</b>, passes the Ingress and a Service, and reaches one of your pods, all inside a VPC protected by security groups (<b>Networking</b>).</li>
<li><b>Monitor</b>: metrics, logs and alerts (<b>Prometheus, Grafana, CloudWatch</b>) show whether the new version is healthy. If error rates jump, you roll back, fix it, and the loop starts again.</li>
</ol>

<h4>How the topics build on each other</h4>
<pre><code>Linux        the machine everything runs on
  ↓
Networking   how those machines find and talk to each other
  ↓
Git          tracks every change to code and infrastructure
  ↓
Python       automates the repetitive work
  ↓
CI/CD        builds, tests and ships each change automatically
  ↓
Docker       packages the app so it runs the same everywhere
  ↓
Kubernetes   runs many containers reliably at scale
  ↓
Cloud        rents the servers, networks and storage underneath
  ↓
Monitoring   shows whether it's all actually working</code></pre>

<h4>What to focus on for the exam</h4>
<p>You don't need to memorise every flag. For each technology, make sure you can explain: <b>what it is</b>, <b>what problem it solves</b>, its <b>two or three core ideas</b> (for example image vs container, commit vs push, pod vs deployment), a <b>few basic commands</b>, and <b>how it connects</b> to the technologies before and after it in the journey above. The Cheat sheets page has the one-line versions for a final review.</p>
''' + sources(
    watch('pg19Z8LL06w', 3819, 'Docker in the complete development lifecycle'),
    watch('qP8kir2GUgo', 3284, 'A full pipeline: test, build, push, deploy'),
)
},
]
