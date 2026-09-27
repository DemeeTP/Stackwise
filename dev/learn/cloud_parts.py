from build import watch, sources

NEW_CHAPTERS = [
{
'title': 'What cloud computing is',
'html': '''
<p class="learn-lead">Cloud computing means renting computing power, storage, networking and ready-made services from a provider over the internet, starting and stopping them yourself in minutes and paying only for what you use. This chapter sets up the vocabulary the rest of the Cloud topic relies on: service models, where the cloud physically lives, who is responsible for what, and how AWS, Azure and Google Cloud name the same building blocks.</p>

<h4>Renting instead of owning</h4>
<p>Before the cloud, running a website meant buying servers, waiting weeks for delivery, installing them in a data centre and sizing them for your busiest day, so most of the time they sat half idle. That money is <b>CapEx</b> (capital expenditure): a large up-front purchase of something you own and depreciate over years. The cloud turns it into <b>OpEx</b> (operating expenditure): a running bill that goes up and down with usage, like electricity. You trade ownership and long-term planning for flexibility.</p>
<p>The usual definition (from the US standards body NIST) lists five characteristics. A service that has all five is "cloud"; a rented server you have to phone someone to resize is not.</p>
<ul>
<li><b>On-demand self-service</b>: you create a server or a database yourself, from a web console, a CLI or an API, with no human at the provider involved.</li>
<li><b>Broad network access</b>: everything is reachable over the network with standard protocols.</li>
<li><b>Resource pooling</b>: many customers share the same huge pool of hardware, isolated from each other.</li>
<li><b>Rapid elasticity</b>: capacity grows and shrinks quickly, even automatically (the autoscaling from the AWS chapter).</li>
<li><b>Measured service</b>: usage is metered (per second, per GB, per request) and you are billed for exactly that. <b>Pay-as-you-go</b> is the pricing side of this.</li>
</ul>
<p>Pay-as-you-go is not automatically cheaper. A server that runs flat out 24/7 for three years can cost more to rent than to own. The cloud wins when load varies, when you need to start fast, or when you'd rather not run a data centre at all.</p>

<h4>Service models: IaaS, PaaS, SaaS and FaaS</h4>
<p>The service models differ in <b>how much of the stack the provider runs for you</b>. The higher up you go, the less you manage and the less you can control.</p>
<div class="learn-table-wrap"><table class="learn-table"><thead><tr><th>Model</th><th>You get</th><th>You still manage</th><th>Examples</th></tr></thead><tbody>
<tr><td><b>IaaS</b> (Infrastructure as a Service)</td><td>Virtual machines, disks, networks</td><td>The operating system and its patches, runtimes, your app, your data</td><td>AWS EC2, Azure Virtual Machines, Google Compute Engine, DigitalOcean Droplets</td></tr>
<tr><td><b>PaaS</b> (Platform as a Service)</td><td>A platform that runs your code or hosts your database</td><td>Your app code, its configuration, your data</td><td>AWS Elastic Beanstalk, Azure App Service, Google App Engine, Heroku, managed databases like Amazon RDS</td></tr>
<tr><td><b>FaaS</b> (Functions as a Service, "serverless")</td><td>Runs a single function when an event arrives</td><td>The function code and its permissions</td><td>AWS Lambda, Azure Functions, Google Cloud Run functions</td></tr>
<tr><td><b>SaaS</b> (Software as a Service)</td><td>A finished application in the browser</td><td>Your users, your data, the settings</td><td>Gmail, Microsoft 365, Slack, GitHub</td></tr>
</tbody></table></div>
<p>An everyday comparison: IaaS is renting an empty flat, PaaS is a serviced apartment, SaaS is a hotel room. You'll also meet in-between terms such as <b>CaaS</b> (Containers as a Service): you hand over a container image and the platform runs it, as with AWS Fargate, Azure Container Apps and Google Cloud Run. Google renamed Cloud Functions to <b>Cloud Run functions</b> in 2024, so older tutorials use the old name.</p>

<h4>Deployment models: public, private, hybrid, multi-cloud</h4>
<ul>
<li><b>Public cloud</b>: the provider's shared infrastructure, used over the internet (AWS, Azure, Google Cloud). What people usually mean by "the cloud".</li>
<li><b>Private cloud</b>: cloud-style self-service on hardware dedicated to one organisation, often in its own data centre (for example with OpenStack or VMware). More control, but you're back to buying and running hardware.</li>
<li><b>Hybrid cloud</b>: on-premises systems and a public cloud connected and used together, for example a bank keeping its core database in-house while running its website on AWS. Providers sell tools for this, such as AWS Outposts (AWS hardware in your building) and Azure Arc (managing your own servers from Azure).</li>
<li><b>Multi-cloud</b>: using more than one public provider, for example AWS for the app and Google Cloud for data analytics. It can avoid depending on a single vendor, but every provider has different services, permissions and bills, so it multiplies the work. Many companies end up multi-cloud by accident rather than by design.</li>
</ul>

<h4>Regions, availability zones and edge locations</h4>
<p>The cloud is real buildings. Providers group them in three levels:</p>
<ul>
<li>A <b>region</b> is a geographic area with its own independent set of data centres, named with a code: AWS <code>eu-central-1</code> (Frankfurt), Google Cloud <code>europe-west3</code> (also Frankfurt), Azure <code>germanywestcentral</code>. Most resources live in exactly one region, and your data stays there unless you copy it elsewhere.</li>
<li>An <b>availability zone</b> (AZ) is one or more data centres inside a region with separate power, cooling and networking, physically separated (typically by kilometres) and linked by fast private fibre. AWS names them by adding a letter (<code>eu-central-1a</code>), Google by adding a suffix (<code>europe-west3-a</code>). AWS regions normally have three or more AZs, and Google Cloud regions and zone-enabled Azure regions usually have three.</li>
<li><b>Edge locations</b> (points of presence) are many small sites in cities worldwide that sit close to users. They don't run your servers; they cache content (CloudFront, the AWS CDN), answer DNS (Route 53) and run tiny edge functions.</li>
</ul>
<p>Spreading copies across two or more AZs protects you from a data-centre failure; copying to a second region protects you from a whole-region outage, at more cost and complexity. On AWS, <code>eu-central-1a</code> in your account is not necessarily the same building as <code>eu-central-1a</code> in someone else's: AWS maps the letters differently per account. When comparing across accounts, use the <b>AZ ID</b> (like <code>euc1-az2</code>), which is the same everywhere.</p>
<div class="learn-callout">To choose a region, weigh: <b>latency</b> (close to your users), <b>data residency</b> (some laws require data to stay in a country or in the EU), <b>service availability</b> (new services don't reach every region at once) and <b>price</b> (the same service costs different amounts in different regions). AWS's <code>us-east-1</code> (N. Virginia) is special: some global features live there, such as billing metrics and the TLS certificates used by CloudFront.</div>

<h4>The shared responsibility model</h4>
<p>Security in the cloud is split between you and the provider. AWS phrases it as: AWS is responsible for security <b>of</b> the cloud (buildings, hardware, the virtualisation layer, the global network), and you are responsible for security <b>in</b> the cloud (what you build and how you configure it). Where the line sits depends on the service model:</p>
<div class="learn-table-wrap"><table class="learn-table"><thead><tr><th>Service</th><th>Provider handles</th><th>You handle</th></tr></thead><tbody>
<tr><td>EC2 virtual machine (IaaS)</td><td>Hardware, hypervisor, physical network</td><td>OS updates, firewall rules (security groups), installed software, SSH keys, data, IAM permissions</td></tr>
<tr><td>RDS database (managed)</td><td>Also the OS and database engine patching, automated backups</td><td>Who can connect, network placement, choosing encryption and backup retention, your schema and data</td></tr>
<tr><td>Lambda function (FaaS)</td><td>Also the servers, OS and language runtime</td><td>Your code and its dependencies, the function's permissions, input validation</td></tr>
<tr><td>S3 storage</td><td>Durability, disks, the storage service itself</td><td>Who can read and write each bucket, encryption settings, versioning</td></tr>
</tbody></table></div>
<p>Whatever the model, <b>your data, your identities and permissions, and your configuration are always your job</b>. Most cloud breaches aren't provider failures; they're a public bucket, a leaked access key or a database open to the internet.</p>

<h4>The same building blocks on AWS, Azure and Google Cloud</h4>
<p>Learn the concepts once and the names are mostly translation:</p>
<div class="learn-table-wrap"><table class="learn-table"><thead><tr><th>Building block</th><th>AWS</th><th>Azure</th><th>Google Cloud</th></tr></thead><tbody>
<tr><td>Virtual machines</td><td>EC2</td><td>Virtual Machines</td><td>Compute Engine</td></tr>
<tr><td>Object storage</td><td>S3</td><td>Blob Storage</td><td>Cloud Storage</td></tr>
<tr><td>Block disks for VMs</td><td>EBS</td><td>Managed Disks</td><td>Persistent Disk, Hyperdisk</td></tr>
<tr><td>Managed SQL databases</td><td>RDS, Aurora</td><td>Azure SQL Database, Azure Database for PostgreSQL / MySQL</td><td>Cloud SQL, AlloyDB</td></tr>
<tr><td>NoSQL database</td><td>DynamoDB</td><td>Cosmos DB</td><td>Firestore, Bigtable</td></tr>
<tr><td>Serverless functions</td><td>Lambda</td><td>Azure Functions</td><td>Cloud Run functions</td></tr>
<tr><td>Serverless containers</td><td>ECS on Fargate</td><td>Container Apps</td><td>Cloud Run</td></tr>
<tr><td>Managed Kubernetes</td><td>EKS</td><td>AKS</td><td>GKE</td></tr>
<tr><td>Container registry</td><td>ECR</td><td>Container Registry (ACR)</td><td>Artifact Registry</td></tr>
<tr><td>Private network</td><td>VPC</td><td>Virtual Network (VNet)</td><td>VPC</td></tr>
<tr><td>Identity and permissions</td><td>IAM, IAM Identity Center</td><td>Microsoft Entra ID (formerly Azure AD) plus Azure RBAC</td><td>Cloud IAM</td></tr>
<tr><td>Monitoring and logs</td><td>CloudWatch</td><td>Azure Monitor</td><td>Cloud Monitoring, Cloud Logging</td></tr>
<tr><td>Provider's own IaC</td><td>CloudFormation, CDK</td><td>ARM templates, Bicep</td><td>Infrastructure Manager (runs Terraform)</td></tr>
</tbody></table></div>
<p>The differences are in the details. AWS organises everything into <b>accounts</b>; Azure into <b>subscriptions</b> and <b>resource groups</b>; Google Cloud into <b>projects</b>. A Google Cloud VPC is global with regional subnets, while AWS and Azure networks belong to one region. Terraform, covered in the DevOps topic, works with all three.</p>

<h4>How to choose</h4>
<ul>
<li><b>What the team already knows</b> usually matters most. A provider your team can operate safely beats a slightly better one nobody understands.</li>
<li><b>Existing ecosystem</b>: companies built on Microsoft 365 and Active Directory often pick Azure; data and ML-heavy teams often like Google Cloud (BigQuery, GKE); AWS has the widest range of services and the largest community, so most tutorials and job ads assume it.</li>
<li><b>Regions and compliance</b>: is there a region near your users that meets your legal requirements?</li>
<li><b>Managed services you need</b>, and how much lock-in you accept. Plain VMs, containers and PostgreSQL move between clouds easily; DynamoDB or Cosmos DB don't.</li>
<li><b>Cost</b> for your actual workload, estimated with each provider's own pricing calculator rather than list-price comparisons.</li>
</ul>
<p>For learning, pick one (this topic uses AWS) and go deep. The second cloud is much faster to learn than the first.</p>

<h4>Common misconceptions</h4>
<ul>
<li><b>"The cloud is always cheaper."</b> Only if you size things properly and switch off what you don't use. The costs chapter shows where surprise bills come from.</li>
<li><b>"The provider handles security."</b> Only its half. Your configuration is on you.</li>
<li><b>"The cloud never goes down."</b> Whole AZs and occasionally whole regions have outages. Resilience is something you design, using several AZs.</li>
<li><b>"Serverless means no servers."</b> There are servers; you just don't see or manage them.</li>
</ul>
''' + ''
},
{
'title': 'Compute: virtual machines, containers & serverless',
'html': '''
<p class="learn-lead">The AWS chapter listed the compute services by job. This chapter gets hands-on: how to pick and launch an EC2 virtual machine and log in to it, what happens when you stop or terminate it, how containers run on ECS and EKS, and what a Lambda function looks like in practice, with its limits and cold starts.</p>

<h4>Reading an EC2 instance type</h4>
<p>An <b>instance type</b> decides the CPU, memory, network and storage your VM gets. The name is a code:</p>
<pre><code>t3.micro      t = family (burstable general purpose)   3 = generation   micro = size
m7g.xlarge    m = family (general purpose)   7 = generation   g = Graviton (ARM) CPU   xlarge = size
c7i.2xlarge   c = compute optimised   7 = generation   i = Intel CPU   2xlarge = size</code></pre>
<p>Extra letters after the generation describe the variant: <b>g</b> AWS Graviton (ARM), <b>a</b> AMD, <b>i</b> Intel, <b>d</b> local NVMe instance-store disks, <b>n</b> extra network bandwidth, <b>e</b> extra memory or storage. Sizes go <code>nano</code>, <code>micro</code>, <code>small</code>, <code>medium</code>, <code>large</code>, <code>xlarge</code>, <code>2xlarge</code> and up; from <code>large</code> upward each step roughly doubles CPU and memory, and the price with it. A newer generation is usually faster for the money, so prefer it when the choice is free.</p>
<ul>
<li><b>General purpose</b> (M, T): web servers, small apps, dev machines. T types are "burstable": a low baseline CPU plus credits to burst above it.</li>
<li><b>Compute optimised</b> (C): CPU-heavy work such as CI builds and batch jobs.</li>
<li><b>Memory optimised</b> (R, X): databases and in-memory caches.</li>
<li><b>Storage optimised</b> (I, D): very fast local disks. <b>Accelerated</b> (P, G, Inf, Trn): GPUs and ML chips.</li>
</ul>
<p>T3 and newer burstable types start in <b>unlimited</b> mode by default: if the CPU stays above the baseline for a long time you pay extra instead of being slowed down. A burstable instance running at 100% all day is a sign you want an M or C type.</p>

<h4>The pieces of an EC2 instance</h4>
<ul>
<li><b>AMI</b> (Amazon Machine Image): the template the root disk is created from: operating system plus anything pre-installed. AMI IDs (<code>ami-…</code>) are different in every region, and the AMI's CPU architecture (x86_64 or arm64) must match the instance type.</li>
<li><b>Key pair</b>: AWS puts the public key on the instance; you keep the private key (<code>.pem</code>), which you can download only once. The login user depends on the AMI: <code>ec2-user</code> on Amazon Linux, <code>ubuntu</code> on Ubuntu, <code>admin</code> on Debian.</li>
<li><b>Security group</b>: the instance's stateful firewall. A new one allows no inbound traffic and all outbound. Open only what you need, and SSH only from your own IP.</li>
<li><b>User data</b>: a script that cloud-init runs as root on the <b>first boot</b> only, perfect for installing packages. It must start with a shebang like <code>#!/bin/bash</code>; its output goes to <code>/var/log/cloud-init-output.log</code>.</li>
<li><b>EBS root volume</b>: the network disk holding the OS, usually <b>gp3</b> (general-purpose SSD). Its size and type are chosen at launch and can be increased later. Some types also have <b>instance store</b>: fast local disks whose data is lost when the instance stops.</li>
</ul>

<h4>Launching from the console</h4>
<ol>
<li>Pick your region (top right), open <b>EC2 → Instances → Launch instances</b>, give it a name.</li>
<li>Choose an AMI (<b>Amazon Linux 2023</b> or Ubuntu Server LTS) and a type such as <code>t3.micro</code>; the console marks types that are free-tier eligible for your account.</li>
<li>Create a <b>key pair</b> (ED25519) and save the <code>.pem</code>. Under <b>Network settings</b>, keep the default VPC with "Auto-assign public IP" enabled, and allow SSH from <b>My IP</b> (plus HTTP for a web server).</li>
<li>Check the storage, optionally paste a script into <b>Advanced details → User data</b>, and click <b>Launch instance</b>.</li>
</ol>

<h4>The same launch with the AWS CLI</h4>
<pre><code># 1. Key pair: the private key is printed once, so save it straight to a file
$ aws ec2 create-key-pair --key-name practice-key --key-type ed25519 \\
    --query 'KeyMaterial' --output text &gt; practice-key.pem
$ chmod 400 practice-key.pem          # ssh refuses keys that others can read

# 2. Security group in the default VPC: SSH from my IP only, HTTP from anywhere
$ aws ec2 create-security-group --group-name web-sg \\
    --description "SSH from my IP, HTTP from anywhere" --query 'GroupId' --output text
sg-0123456789abcdef0
$ aws ec2 authorize-security-group-ingress --group-id sg-0123456789abcdef0 \\
    --protocol tcp --port 22 --cidr 203.0.113.25/32
$ aws ec2 authorize-security-group-ingress --group-id sg-0123456789abcdef0 \\
    --protocol tcp --port 80 --cidr 0.0.0.0/0

# 3. user-data.sh (runs once, as root, on first boot)
#!/bin/bash
dnf install -y nginx
systemctl enable --now nginx

# 4. Launch. resolve:ssm: looks up the latest Amazon Linux 2023 AMI ID for this region
$ aws ec2 run-instances \\
    --image-id resolve:ssm:/aws/service/ami-amazon-linux-latest/al2023-ami-kernel-default-x86_64 \\
    --instance-type t3.micro \\
    --count 1 \\
    --key-name practice-key \\
    --security-group-ids sg-0123456789abcdef0 \\
    --user-data file://user-data.sh \\
    --metadata-options HttpTokens=required \\
    --tag-specifications 'ResourceType=instance,Tags=[{Key=Name,Value=web-01},{Key=Project,Value=practice}]' \\
    --query 'Instances[0].InstanceId' --output text
i-0abc1234def567890

# 5. Wait, find the public IP, connect
$ aws ec2 wait instance-running --instance-ids i-0abc1234def567890
$ aws ec2 describe-instances --instance-ids i-0abc1234def567890 \\
    --query 'Reservations[0].Instances[0].PublicIpAddress' --output text
198.51.100.7
$ ssh -i practice-key.pem ec2-user@198.51.100.7
$ curl http://198.51.100.7            # nginx welcome page once user data has finished</code></pre>
<p><code>HttpTokens=required</code> forces <b>IMDSv2</b>, the safer version of the instance metadata service that hands out the role's credentials. Without <code>--subnet-id</code>, the instance goes into a default subnet of the default VPC, which gives it a public IP. Instead of SSH you can use <b>EC2 Instance Connect</b> or <b>Session Manager</b> in the console; Session Manager needs no open port 22 at all, just the SSM agent (preinstalled on Amazon Linux) and an instance role with the <code>AmazonSSMManagedInstanceCore</code> policy.</p>

<h4>Stop, terminate and Elastic IPs</h4>
<div class="learn-table-wrap"><table class="learn-table"><thead><tr><th></th><th>Stop</th><th>Terminate</th></tr></thead><tbody>
<tr><td>What happens</td><td>The VM is shut down but kept; start it again any time</td><td>The VM is deleted permanently</td></tr>
<tr><td>Compute charges</td><td>None while stopped</td><td>None</td></tr>
<tr><td>EBS volumes</td><td>Kept, and still billed</td><td>Root volume deleted by default; volumes attached later are kept by default (and still billed)</td></tr>
<tr><td>Public IPv4</td><td>Released; a new one is given on start</td><td>Released</td></tr>
<tr><td>Instance store data</td><td>Lost</td><td>Lost</td></tr>
</tbody></table></div>
<p>The CLI equivalents are <code>aws ec2 stop-instances</code>, <code>start-instances</code> and <code>terminate-instances</code>, each with <code>--instance-ids</code>. Launch with <code>--disable-api-termination</code> (termination protection) for instances that must never be deleted by accident. An <b>Elastic IP</b> is a static public IPv4 address that stays in your account until you release it, so a server keeps the same address across stops:</p>
<pre><code>$ aws ec2 allocate-address --domain vpc --query 'AllocationId' --output text
eipalloc-0a1b2c3d4e5f67890
$ aws ec2 associate-address --instance-id i-0abc1234def567890 --allocation-id eipalloc-0a1b2c3d4e5f67890
$ aws ec2 release-address --allocation-id eipalloc-0a1b2c3d4e5f67890   # when you no longer need it</code></pre>
<p>AWS charges by the hour for every public IPv4 address, attached or idle, so release Elastic IPs you don't use. For real websites, a load balancer or DNS name in front of the servers usually beats pinning one IP.</p>

<h4>Containers on AWS: ECR, ECS and EKS</h4>
<p>Images live in <b>ECR</b> (Elastic Container Registry), which works like any registry after a login:</p>
<pre><code>$ aws ecr create-repository --repository-name practice-app
$ aws ecr get-login-password --region eu-central-1 | docker login --username AWS \\
    --password-stdin 123456789012.dkr.ecr.eu-central-1.amazonaws.com
$ docker tag practice-app:1.0 123456789012.dkr.ecr.eu-central-1.amazonaws.com/practice-app:1.0
$ docker push 123456789012.dkr.ecr.eu-central-1.amazonaws.com/practice-app:1.0</code></pre>
<p>To run them, AWS offers two orchestrators:</p>
<ul>
<li><b>ECS</b> (Elastic Container Service): AWS's own, simpler orchestrator. A <b>task definition</b> (JSON) describes the containers: image, CPU and memory, ports, environment variables, log settings and an IAM <b>task role</b>. A <b>task</b> is a running copy; a <b>service</b> keeps N tasks running behind a load balancer and does rolling deployments.</li>
<li><b>EKS</b> (Elastic Kubernetes Service): real Kubernetes with AWS running the control plane. You use <code>kubectl</code> and everything from the Kubernetes topic; it's portable, but there's an hourly charge per cluster on top of the worker capacity, and more to learn.</li>
</ul>
<p>Both need somewhere for the containers to run:</p>
<ul>
<li><b>Fargate</b>: serverless. You set CPU and memory per task and AWS supplies the machine, with no instances to patch or scale; you pay per second for what each task requests, and can't reach the host.</li>
<li><b>EC2 launch type</b>: containers run on EC2 instances you manage (usually in an Auto Scaling group). More work, more control (GPUs, special types, per-host daemons), often cheaper for large steady workloads.</li>
<li><b>ECS Managed Instances</b> (launched in 2025) sits in between: EC2 instances in your account that AWS provisions, patches and scales for you. On EKS, <b>Auto Mode</b> plays a similar role.</li>
</ul>

<h4>Lambda in practice</h4>
<p>A Lambda function is code plus a <b>handler</b>, the function Lambda calls for each event:</p>
<pre><code># lambda_function.py
import json

def lambda_handler(event, context):
    name = event.get("name", "world")
    return {"statusCode": 200, "body": json.dumps({"message": f"Hello, {name}!"})}</code></pre>
<pre><code>$ zip function.zip lambda_function.py
$ aws lambda create-function --function-name hello \\
    --runtime python3.13 --handler lambda_function.lambda_handler \\
    --zip-file fileb://function.zip \\
    --role arn:aws:iam::123456789012:role/hello-lambda-role \\
    --timeout 10 --memory-size 256
$ aws lambda invoke --function-name hello \\
    --cli-binary-format raw-in-base64-out --payload '{"name": "Demee"}' response.json
$ cat response.json
{"statusCode": 200, "body": "{\\"message\\": \\"Hello, Demee!\\"}"}</code></pre>
<p>The handler setting is <code>file_name.function_name</code>. The <b>execution role</b> must at least allow writing logs (the AWS managed policy <code>AWSLambdaBasicExecutionRole</code>); output from <code>print</code> goes to CloudWatch Logs in the log group <code>/aws/lambda/hello</code>. A <b>trigger</b> decides what calls the function: an HTTP request through API Gateway or a function URL, a file landing in S3, a message on an SQS queue, a schedule in EventBridge Scheduler, a change in a DynamoDB table.</p>
<p>Limits worth knowing (check the Lambda quotas page, they change): the <b>timeout</b> defaults to 3 seconds and can be raised to at most <b>15 minutes</b> (900 seconds); <b>memory</b> is set from 128 MB to 10,240 MB, and CPU power grows in proportion to it, so more memory often makes a function faster; <code>/tmp</code> gives 512 MB of scratch space by default, configurable up to 10,240 MB. New accounts start with lower concurrency and memory quotas that AWS raises with usage. You pay per request and per GB-second of run time.</p>
<p>A <b>cold start</b> happens when Lambda must create a new execution environment: download your code, start the runtime and run the code outside the handler. It adds latency to that one request; later requests reuse the warm environment. To reduce it: keep the package and its dependencies small, create clients (database connections, SDK clients) <b>outside</b> the handler so warm calls reuse them, and for latency-sensitive functions use <b>provisioned concurrency</b> (paid, pre-warmed environments) or <b>SnapStart</b> (available for Java, Python and .NET).</p>

<h4>Which one to pick</h4>
<div class="learn-table-wrap"><table class="learn-table"><thead><tr><th>Option</th><th>Pick it when</th><th>Watch out for</th></tr></thead><tbody>
<tr><td>EC2</td><td>You need full control of the OS, run legacy or stateful software, or are learning Linux servers</td><td>You patch, secure, back up and scale it yourself</td></tr>
<tr><td>ECS on Fargate</td><td>You have containers and want the least operations work</td><td>Per-task pricing adds up for large steady fleets; no host access</td></tr>
<tr><td>EKS</td><td>Your team already runs Kubernetes, or needs its ecosystem and portability</td><td>Cluster fee, and Kubernetes' complexity</td></tr>
<tr><td>Lambda</td><td>Short, event-driven tasks, spiky or low traffic, glue between services</td><td>15-minute limit, cold starts, harder local testing, cost at very high steady volume</td></tr>
</tbody></table></div>

<h4>Common errors and fixes</h4>
<ul>
<li><b>SSH hangs, then "Connection timed out"</b>: the security group doesn't allow port 22 from your current IP (it changes on home and mobile networks), or the instance has no public IP or its subnet has no route to an internet gateway.</li>
<li><b>"Permission denied (publickey)"</b>: wrong user name for the AMI, or the wrong key. <b>"UNPROTECTED PRIVATE KEY FILE!"</b>: run <code>chmod 400</code> on the <code>.pem</code>.</li>
<li><b>User data did nothing</b>: missing <code>#!/bin/bash</code> first line, or you edited it after the first boot (it only runs once). Read <code>/var/log/cloud-init-output.log</code>.</li>
<li><b>An error that the instance type's architecture doesn't match the AMI's</b>: an x86_64 AMI on a Graviton (<code>g</code>) type or the reverse. Use the <code>arm64</code> AMI for Graviton.</li>
<li><code>VcpuLimitExceeded</code>: new accounts have low vCPU quotas. Use a smaller type or request an increase in Service Quotas.</li>
<li><b>Lambda "Task timed out after 3.00 seconds"</b>: the default timeout is 3 seconds; raise it with <code>aws lambda update-function-configuration --function-name hello --timeout 30</code>, and check the function isn't waiting on a network call that can never succeed (for example a function in a private subnet with no NAT).</li>
</ul>
''' + sources(
    watch('OGYEXGy8ca4', 791, 'Compute services'),
    watch('OGYEXGy8ca4', 957, 'Container services'),
    watch('OGYEXGy8ca4', 1080, 'Serverless compute'),
    watch('ZaA0kNm18pE', 1420, 'Container orchestration'),
)
},
{
'title': 'Cloud networking & security',
'html': '''
<p class="learn-lead">The Networking topic showed what a VPC looks like: public and private subnets, an internet gateway, a NAT gateway, security groups. This chapter builds one step by step, compares the two AWS firewalls properly, and then covers the other half of cloud security: IAM permissions, secrets and encryption.</p>

<h4>A VPC, piece by piece</h4>
<p>A <b>VPC</b> belongs to one region and has an IPv4 range such as <code>10.0.0.0/16</code> (65,536 addresses). You split it into <b>subnets</b>, and each subnet lives in exactly <b>one availability zone</b>, so a highly available design has at least one public and one private subnet in each of two or more AZs. AWS reserves five addresses in every subnet (the first four and the last), so a <code>/24</code> gives 251 usable IPs, not 256. Every region also has a <b>default VPC</b> (<code>172.31.0.0/16</code>) with a public subnet in each AZ: fine for experiments, but real setups create their own.</p>
<p>What makes a subnet "public" is nothing more than its <b>route table</b>. Each subnet is associated with one; the <code>local</code> route (traffic inside the VPC) is always there:</p>
<div class="learn-table-wrap"><table class="learn-table"><thead><tr><th>Route table</th><th>Destination</th><th>Target</th></tr></thead><tbody>
<tr><td rowspan="2">Public</td><td><code>10.0.0.0/16</code></td><td><code>local</code></td></tr>
<tr><td><code>0.0.0.0/0</code></td><td>Internet gateway (<code>igw-…</code>)</td></tr>
<tr><td rowspan="2">Private</td><td><code>10.0.0.0/16</code></td><td><code>local</code></td></tr>
<tr><td><code>0.0.0.0/0</code></td><td>NAT gateway (<code>nat-…</code>), or no default route at all</td></tr>
</tbody></table></div>
<p>An instance in a public subnet also needs a public IP to be reachable. Building a VPC with the CLI shows every piece (in practice you'd write this in Terraform):</p>
<pre><code>$ aws ec2 create-vpc --cidr-block 10.0.0.0/16 --query 'Vpc.VpcId' --output text
vpc-0a1b2c3d4e5f67890
$ aws ec2 create-subnet --vpc-id vpc-0a1b2c3d4e5f67890 --cidr-block 10.0.1.0/24 \\
    --availability-zone eu-central-1a --query 'Subnet.SubnetId' --output text
subnet-0aaa1111bbbb22223
$ aws ec2 create-internet-gateway --query 'InternetGateway.InternetGatewayId' --output text
igw-0fedcba9876543210
$ aws ec2 attach-internet-gateway --internet-gateway-id igw-0fedcba9876543210 \\
    --vpc-id vpc-0a1b2c3d4e5f67890
$ aws ec2 create-route-table --vpc-id vpc-0a1b2c3d4e5f67890 --query 'RouteTable.RouteTableId' --output text
rtb-0123abcd4567ef890
$ aws ec2 create-route --route-table-id rtb-0123abcd4567ef890 \\
    --destination-cidr-block 0.0.0.0/0 --gateway-id igw-0fedcba9876543210
$ aws ec2 associate-route-table --route-table-id rtb-0123abcd4567ef890 \\
    --subnet-id subnet-0aaa1111bbbb22223
$ aws ec2 modify-subnet-attribute --subnet-id subnet-0aaa1111bbbb22223 --map-public-ip-on-launch</code></pre>

<h4>Internet gateway, NAT gateway and VPC endpoints</h4>
<ul>
<li>An <b>internet gateway</b> is attached to the VPC and allows traffic both ways for resources that have public IPs. It has no charge of its own.</li>
<li>A <b>NAT gateway</b> lets private resources start connections <i>out</i> (to download updates or call an external API) while nothing on the internet can connect <i>in</i>. The classic <b>zonal</b> NAT gateway lives in a public subnet of one AZ with an Elastic IP, so for high availability you create one per AZ. Since late 2025 there's also a <b>regional</b> mode: one NAT gateway that spreads across the AZs where you have workloads and needs no public subnet. Either way, NAT gateways are billed per hour <i>and</i> per GB processed, a classic source of surprise bills.</li>
<li><b>VPC endpoints</b> let private subnets reach AWS services without going through NAT or the internet. <b>Gateway endpoints</b> exist for S3 and DynamoDB and have no extra charge; <b>interface endpoints</b> (PrivateLink) cover most other services and cost per hour per AZ.</li>
</ul>

<h4>Security groups vs network ACLs</h4>
<div class="learn-table-wrap"><table class="learn-table"><thead><tr><th></th><th>Security group</th><th>Network ACL</th></tr></thead><tbody>
<tr><td>Attached to</td><td>A network interface (an instance, load balancer, database…)</td><td>A subnet: applies to everything in it</td></tr>
<tr><td>State</td><td><b>Stateful</b>: if a request is allowed in, its reply is allowed out automatically</td><td><b>Stateless</b>: replies must be allowed separately, usually by opening ephemeral ports 1024-65535</td></tr>
<tr><td>Rule types</td><td>Allow only</td><td>Allow and deny</td></tr>
<tr><td>Evaluation</td><td>All rules are considered together</td><td>Rules in number order, lowest first; the first match wins</td></tr>
<tr><td>Default</td><td>A new group: no inbound, all outbound allowed</td><td>The default NACL allows everything; a new custom NACL denies everything until you add rules</td></tr>
<tr><td>Can reference</td><td>IP ranges <b>and other security groups</b></td><td>IP ranges only</td></tr>
<tr><td>Typical use</td><td>The main firewall for every resource</td><td>A coarse extra layer, for example blocking an abusive IP range</td></tr>
</tbody></table></div>
<p>Referencing security groups is the key idea for layered apps. "The database accepts PostgreSQL only from members of the app servers' group" keeps working however many app servers come and go:</p>
<pre><code>$ aws ec2 authorize-security-group-ingress --group-id sg-0d1e2f3a4b5c6d7e8 \\
    --protocol tcp --port 5432 --source-group sg-0a1b2c3d4e5f6a7b8     # db group, app group</code></pre>

<h4>IAM: who can do what</h4>
<p>Every AWS API call, from the console, the CLI or code, is checked by <b>IAM</b> (Identity and Access Management). The pieces:</p>
<ul>
<li><b>Root user</b>: the email address that created the account. It can do everything, including closing the account, and can't be restricted by IAM policies.</li>
<li><b>IAM users</b>: long-term identities with a password and/or access keys. For people, AWS now recommends <b>IAM Identity Center</b> (single sign-on with short-lived credentials) over IAM users where possible.</li>
<li><b>Groups</b>: collections of users that share policies ("developers", "admins"). Attach permissions to groups, not to individual users.</li>
<li><b>Roles</b>: identities with no password or keys of their own. Someone or something <b>assumes</b> a role and gets temporary credentials. EC2 instances, Lambda functions, ECS tasks, CI pipelines and users from other accounts all use roles.</li>
<li><b>Policies</b>: JSON documents listing what is allowed or denied. <b>Identity-based</b> policies attach to users, groups and roles; <b>resource-based</b> policies attach to a resource, such as an S3 bucket policy.</li>
</ul>
<p>A policy that lets an app read and write objects in one bucket, and nothing else:</p>
<pre><code>{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "ListTheBucket",
      "Effect": "Allow",
      "Action": "s3:ListBucket",
      "Resource": "arn:aws:s3:::demee-practice-assets"
    },
    {
      "Sid": "ReadWriteObjects",
      "Effect": "Allow",
      "Action": ["s3:GetObject", "s3:PutObject"],
      "Resource": "arn:aws:s3:::demee-practice-assets/*"
    }
  ]
}</code></pre>
<ul>
<li><code>"Version": "2012-10-17"</code> is the policy language version, not today's date. Always use exactly this value.</li>
<li>Each <b>statement</b> has an <code>Effect</code> (Allow or Deny), <code>Action</code>s in the form <code>service:Operation</code>, and the <code>Resource</code>s they apply to, as ARNs (Amazon Resource Names). <code>Sid</code> is just a label.</li>
<li>Listing is an action on the <b>bucket</b> (<code>arn:aws:s3:::bucket</code>), while reading and writing are actions on <b>objects</b> (<code>arn:aws:s3:::bucket/*</code>). Mixing these two up is the most common reason an S3 policy "doesn't work".</li>
</ul>
<p>How AWS decides: everything is <b>denied by default</b>; an <b>Allow</b> in any applicable policy permits the action; an explicit <b>Deny</b> anywhere always wins over any Allow. A role also has a <b>trust policy</b> saying who may assume it. This one lets EC2 instances use the role:</p>
<pre><code>{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Principal": { "Service": "ec2.amazonaws.com" },
      "Action": "sts:AssumeRole"
    }
  ]
}</code></pre>

<h4>Least privilege, MFA and the root account</h4>
<p><b>Least privilege</b> means every identity gets only the actions and resources it needs. Start with AWS managed policies while learning, then narrow them down; IAM Access Analyzer can generate a policy from the actions a role actually used. Protect the root user above everything else: turn on <b>MFA</b> (AWS now requires it for root users on all account types), never create access keys for it, and use it only for the few tasks that need it, such as changing account settings or closing the account. Day to day, sign in as an admin user or Identity Center user that also has MFA. If root is compromised, everything is.</p>

<h4>Access keys vs roles</h4>
<p>An <b>access key</b> (an ID starting <code>AKIA</code> plus a secret) is a long-lived password for the API. It works from anywhere until someone deletes it, so a key pasted into code and pushed to a public GitHub repository can be found and abused within minutes, typically to launch crypto-mining instances on your bill. A <b>role</b> hands out temporary credentials (IDs starting <code>ASIA</code>, plus a session token) that expire on their own. The rule: <b>code running in AWS uses a role</b> (EC2 instance profile, Lambda execution role, ECS task role), and <b>CI pipelines use OIDC</b> (for example GitHub Actions assuming a role) instead of stored keys. Creating a role for EC2 from the trust policy above:</p>
<pre><code>$ aws iam create-role --role-name web-server-role --assume-role-policy-document file://trust.json
$ aws iam attach-role-policy --role-name web-server-role \\
    --policy-arn arn:aws:iam::aws:policy/AmazonSSMManagedInstanceCore</code></pre>
<p>EC2 receives a role through an <b>instance profile</b>, a wrapper the console creates for you when you pick the role at launch (with the CLI: <code>create-instance-profile</code>, <code>add-role-to-instance-profile</code>, then <code>aws ec2 associate-iam-instance-profile</code>).</p>

<h4>Secrets: Secrets Manager and Parameter Store</h4>
<p>Database passwords and API tokens don't belong in code, AMIs, user data or environment variables baked into images. AWS has two places for them, and your app reads them at start-up using its role:</p>
<ul>
<li><b>Systems Manager Parameter Store</b>: key-value configuration in a path hierarchy; the <code>SecureString</code> type is encrypted with KMS. Standard parameters have no extra charge. Good for config and simple secrets.</li>
<li><b>Secrets Manager</b>: built for secrets, with <b>automatic rotation</b> (for example changing an RDS password on a schedule) and cross-account sharing. Charged per secret per month and per API call.</li>
</ul>
<pre><code>$ aws ssm put-parameter --name /practice/db/password --type SecureString --value 'S3cure-Example'
$ aws ssm get-parameter --name /practice/db/password --with-decryption \\
    --query 'Parameter.Value' --output text
$ aws secretsmanager get-secret-value --secret-id practice/db \\
    --query 'SecretString' --output text</code></pre>
<p>Values typed on the command line end up in your shell history; for real secrets, use <code>--value file://secret.txt</code> or let the service generate them (RDS can keep its master password in Secrets Manager for you).</p>

<h4>Encryption at rest and in transit</h4>
<p><b>At rest</b> means stored data is encrypted on disk. AWS services use <b>KMS</b> (Key Management Service) keys for this: either AWS managed keys (named like <code>aws/s3</code>, <code>aws/ebs</code>) or <b>customer managed keys</b> you create, which let you control who may use the key, see its use in CloudTrail and disable it. S3 encrypts every new object by default. EBS encryption can be switched on by default per region (<code>aws ec2 enable-ebs-encryption-by-default</code>). RDS encryption has to be chosen when the database is created. <b>In transit</b> means TLS on every connection (see the TLS chapter in Networking): HTTPS on load balancers with free certificates from <b>ACM</b> (AWS Certificate Manager), TLS to databases, and S3 bucket policies that deny requests where <code>aws:SecureTransport</code> is false.</p>

<h4>A typical three-tier layout</h4>
<p>Picture a VPC spread over two AZs, each with three subnets. The <b>public tier</b> holds only an Application Load Balancer (and zonal NAT gateways, if used); its security group accepts 80 and 443 from the internet. The <b>app tier</b> sits in private subnets: EC2 instances in an Auto Scaling group, or ECS tasks, whose security group accepts traffic only from the load balancer's group; they reach the internet outbound through NAT and reach S3 through a gateway endpoint. The <b>data tier</b> is a further set of private subnets with no route to the internet at all, holding a Multi-AZ RDS database whose security group accepts port 5432 only from the app tier's group. Nothing but the load balancer has a public IP; admins connect with Session Manager instead of SSH through a bastion; the app reads its database password from Secrets Manager using its role; and every tier keeps working if one AZ fails.</p>

<h4>Common mistakes</h4>
<ul>
<li><b>SSH or databases open to <code>0.0.0.0/0</code></b>. Bots scan the whole internet constantly. Restrict to your IP, use security-group references, or use Session Manager.</li>
<li><b>Private instances can't install packages</b>: the private route table has no <code>0.0.0.0/0</code> route to a NAT gateway (or the NAT gateway itself sits in a private subnet).</li>
<li><b>A custom network ACL breaks everything</b>: it's stateless, so without an outbound rule for ports 1024-65535 the replies never leave.</li>
<li><code>AccessDenied</code> / <code>UnauthorizedOperation</code> "is not authorized to perform": read the message; it names the identity, the action and the resource. Check for an explicit Deny, bucket vs object ARNs, and the region.</li>
<li><b>Access keys in code, <code>.env</code> files committed to Git, or on EC2 instances</b>. Use roles; if a key leaks, deactivate and delete it immediately, then check CloudTrail and your bill in every region.</li>
</ul>
''' + sources(
    watch('OGYEXGy8ca4', 3553, 'Identity management'),
    watch('OGYEXGy8ca4', 3753, 'Networking'),
    watch('OGYEXGy8ca4', 1303, 'Configuration and secrets'),
    watch('ZaA0kNm18pE', 2480, 'Cloud networks'),
)
},
{
'title': 'Storage & databases in the cloud',
'html': '''
<p class="learn-lead">The AWS chapter introduced object, block and file storage and the difference between availability and durability. This chapter goes deeper: how S3 is organised and secured, which storage class to use, lifecycle rules, backups and snapshots, and how the managed databases (RDS, Aurora and DynamoDB) differ, with the AWS CLI commands you'll use daily.</p>

<h4>Block, file and object compared</h4>
<div class="learn-table-wrap"><table class="learn-table"><thead><tr><th></th><th>EBS (block)</th><th>EFS (file)</th><th>S3 (object)</th></tr></thead><tbody>
<tr><td>Looks like</td><td>A raw disk you format and mount</td><td>A shared NFS folder</td><td>Objects reached by an HTTP API</td></tr>
<tr><td>Used by</td><td>One EC2 instance at a time (with rare exceptions)</td><td>Many Linux instances, containers and Lambdas at once</td><td>Anything with credentials and network access</td></tr>
<tr><td>Scope</td><td>One availability zone</td><td>Regional (across AZs)</td><td>Regional, data spread across AZs</td></tr>
<tr><td>Size</td><td>You pick a size and pay for all of it</td><td>Grows and shrinks automatically</td><td>Practically unlimited</td></tr>
<tr><td>Billed for</td><td>Provisioned GB (plus extra IOPS/throughput if configured)</td><td>GB actually stored</td><td>GB stored, requests, data transfer out</td></tr>
<tr><td>Typical use</td><td>OS disks, databases on EC2</td><td>Shared uploads folder, content for a fleet of web servers</td><td>Backups, logs, images, static sites, data lakes</td></tr>
</tbody></table></div>
<p>EBS volume types include <b>gp3</b> (general-purpose SSD, the usual default), <b>io2</b> (provisioned IOPS for demanding databases) and <b>st1</b>/<b>sc1</b> (cheaper hard disks for large sequential data). A volume can only attach to instances in its own AZ; to move it, snapshot it and create a new volume elsewhere. You can grow a volume while it's in use (<code>aws ec2 modify-volume --volume-id vol-0123456789abcdef0 --size 30</code>), then extend the partition and filesystem inside the OS (<code>growpart</code>, then <code>xfs_growfs</code> or <code>resize2fs</code>). Volumes can't be shrunk.</p>

<h4>S3: buckets, keys and prefixes</h4>
<ul>
<li>A <b>bucket</b> is a container created in one region. Its name must be <b>unique across all AWS accounts</b>, 3-63 characters of lowercase letters, numbers, hyphens and dots.</li>
<li>An <b>object</b> is a file plus metadata, identified by its <b>key</b>, like <code>images/2026/logo.png</code>. S3 is flat: there are no real folders, and the console just groups keys by the <b>prefix</b> before each <code>/</code>.</li>
<li>Objects can be up to 50 TB (raised from 5 TB in late 2025), but a single upload request is limited to 5 GB; larger files use <b>multipart upload</b>, which the AWS CLI does automatically.</li>
<li>S3 is <b>strongly consistent</b>: once a write succeeds, every following read sees it.</li>
</ul>

<h4>Storage classes</h4>
<p>Each object has a storage class. They trade storage price against retrieval price and speed; the durability design is the same everywhere except the One Zone classes, which keep data in a single AZ.</p>
<div class="learn-table-wrap"><table class="learn-table"><thead><tr><th>Class (API name)</th><th>For</th><th>Notes</th></tr></thead><tbody>
<tr><td>Standard (<code>STANDARD</code>)</td><td>Frequently accessed data</td><td>The default; no retrieval fee</td></tr>
<tr><td>Intelligent-Tiering (<code>INTELLIGENT_TIERING</code>)</td><td>Unknown or changing access patterns</td><td>Moves objects between tiers automatically for a small per-object monitoring fee</td></tr>
<tr><td>Standard-IA (<code>STANDARD_IA</code>)</td><td>Infrequent access, needed instantly</td><td>Cheaper storage, retrieval fee, 30-day minimum</td></tr>
<tr><td>One Zone-IA (<code>ONEZONE_IA</code>)</td><td>Re-creatable infrequent data</td><td>One AZ only, so data is lost if that AZ is</td></tr>
<tr><td>Glacier Instant Retrieval (<code>GLACIER_IR</code>)</td><td>Archives read a few times a year</td><td>Millisecond access, 90-day minimum</td></tr>
<tr><td>Glacier Flexible Retrieval (<code>GLACIER</code>)</td><td>Archives</td><td>Restore takes minutes to hours before you can read; 90-day minimum</td></tr>
<tr><td>Glacier Deep Archive (<code>DEEP_ARCHIVE</code>)</td><td>Long-term compliance archives</td><td>Cheapest storage; restore takes hours; 180-day minimum</td></tr>
</tbody></table></div>
<p>"Minimum" means you pay for at least that many days even if you delete the object sooner. Infrequent-access classes also bill small objects as if they were 128 KB. Check the S3 pricing page for actual prices in your region.</p>

<h4>Versioning and lifecycle rules</h4>
<p>With <b>versioning</b> on, overwriting an object keeps the old version, and deleting one just adds a <b>delete marker</b> on top, so mistakes and ransomware-style overwrites are recoverable. Once enabled it can only be suspended, never fully turned off, and every old version is billed. <b>Lifecycle rules</b> keep that under control by moving or deleting objects by age:</p>
<pre><code># lifecycle.json
{
  "Rules": [
    {
      "ID": "logs-archive-then-expire",
      "Filter": { "Prefix": "logs/" },
      "Status": "Enabled",
      "Transitions": [
        { "Days": 30, "StorageClass": "STANDARD_IA" },
        { "Days": 90, "StorageClass": "GLACIER" }
      ],
      "Expiration": { "Days": 365 },
      "NoncurrentVersionExpiration": { "NoncurrentDays": 30 }
    },
    {
      "ID": "clean-up-failed-uploads",
      "Filter": { "Prefix": "" },
      "Status": "Enabled",
      "AbortIncompleteMultipartUpload": { "DaysAfterInitiation": 7 }
    }
  ]
}

$ aws s3api put-bucket-versioning --bucket demee-practice-assets \\
    --versioning-configuration Status=Enabled
$ aws s3api put-bucket-lifecycle-configuration --bucket demee-practice-assets \\
    --lifecycle-configuration file://lifecycle.json</code></pre>
<p>The first rule moves anything under <code>logs/</code> to Standard-IA after 30 days and to Glacier Flexible Retrieval after 90, deletes it after a year, and removes old versions 30 days after they're replaced. The second deletes the invisible parts of multipart uploads that never finished, which are otherwise billed forever.</p>

<h4>Keeping buckets private, and sharing safely</h4>
<p>New buckets have <b>Block Public Access</b> turned on and <b>ACLs disabled</b> (the "bucket owner enforced" setting), so nothing is public unless you deliberately change that. Access is granted with IAM policies (for your own users and roles) and <b>bucket policies</b> (for other accounts or services). Leave Block Public Access on unless the bucket really must serve the public, and even then prefer CloudFront in front.</p>
<p>To share one private object temporarily, create a <b>presigned URL</b>: a link that carries a signature made with your credentials and works until it expires, with no change to the bucket's settings.</p>
<pre><code>$ aws s3 presign s3://demee-practice-assets/docs/report.pdf --expires-in 3600
https://demee-practice-assets.s3.eu-central-1.amazonaws.com/docs/report.pdf?X-Amz-Algorithm=AWS4-HMAC-SHA256&amp;...</code></pre>
<p><code>--expires-in</code> is in seconds (default 3600, maximum 604800, which is 7 days). A URL signed with temporary role credentials stops working when those credentials expire, even if the time you asked for hasn't passed.</p>

<h4>Static website hosting</h4>
<p>S3 can serve a static site (HTML, CSS, JS, images) directly:</p>
<pre><code>$ aws s3 website s3://demee-practice-site/ --index-document index.html --error-document error.html
$ aws s3 sync ./public s3://demee-practice-site/ --delete</code></pre>
<p>The website endpoint only speaks <b>HTTP</b> and needs the bucket to be publicly readable (Block Public Access off plus a bucket policy allowing <code>s3:GetObject</code> to everyone). The better production setup keeps the bucket private and puts <b>CloudFront</b> in front with <b>Origin Access Control</b>: you get HTTPS with an ACM certificate, your own domain, caching at edge locations, and only CloudFront can read the bucket.</p>

<h4>The AWS CLI for S3</h4>
<pre><code>$ aws s3 mb s3://demee-practice-assets --region eu-central-1      # make a bucket
$ aws s3 ls                                                       # list your buckets
$ aws s3 ls s3://demee-practice-assets/images/                    # list one prefix
$ aws s3 ls s3://demee-practice-assets --recursive --human-readable --summarize

$ aws s3 cp report.pdf s3://demee-practice-assets/docs/report.pdf         # upload
$ aws s3 cp s3://demee-practice-assets/docs/report.pdf ./report-copy.pdf  # download
$ aws s3 cp ./photos s3://demee-practice-assets/photos/ --recursive \\
    --exclude "*" --include "*.jpg"                                # only .jpg files
$ aws s3 cp backup.tar.gz s3://demee-practice-assets/backups/ --storage-class STANDARD_IA

$ aws s3 sync ./site s3://demee-practice-assets/site/ --delete --dryrun   # preview
$ aws s3 sync ./site s3://demee-practice-assets/site/ --delete            # mirror it

$ aws s3 rm s3://demee-practice-assets/docs/report.pdf
$ aws s3 rm s3://demee-practice-assets/tmp/ --recursive
$ aws s3 rb s3://demee-practice-assets --force     # delete all objects, then the bucket</code></pre>
<p><code>cp</code> copies what you name; <code>sync</code> copies only new and changed files, and with <code>--delete</code> also removes files from the destination that no longer exist in the source, so run it with <code>--dryrun</code> first. Filters are applied in order, which is why "exclude everything, then include <code>*.jpg</code>" works. <code>rb --force</code> can't remove old versions, so on a versioned bucket delete those first (or empty the bucket in the console).</p>

<h4>Backups and snapshots</h4>
<ul>
<li><b>EBS snapshots</b> are point-in-time copies stored regionally (so they survive the loss of an AZ). They're <b>incremental</b>: after the first one, only changed blocks are stored. You can create volumes or AMIs from them and copy them to other regions.</li>
<li><b>RDS</b> takes <b>automated backups</b> daily plus transaction logs, allowing <b>point-in-time restore</b> to any second within the retention period (up to 35 days). They are deleted with the database unless you choose to keep them. <b>Manual snapshots</b> stay until you delete them.</li>
<li><b>AWS Backup</b> manages schedules and retention for EBS, RDS, DynamoDB, EFS and more in one place.</li>
<li>A backup you have never restored is a hope, not a backup. Test restores regularly.</li>
</ul>
<pre><code>$ aws ec2 create-snapshot --volume-id vol-0123456789abcdef0 --description "before upgrade"
$ aws rds create-db-snapshot --db-instance-identifier practice-db \\
    --db-snapshot-identifier practice-db-before-upgrade</code></pre>

<h4>Managed relational databases: RDS and Aurora</h4>
<p><b>RDS</b> runs PostgreSQL, MySQL, MariaDB, Oracle, SQL Server or Db2 for you: AWS installs, patches, backs up and monitors it; you choose the instance size, storage, network and settings. <b>Aurora</b> is AWS's own MySQL- and PostgreSQL-compatible engine with a distributed storage layer that keeps six copies across three AZs; it's usually faster to fail over and to add readers, at a higher price, and <b>Aurora Serverless v2</b> scales capacity up and down automatically.</p>
<pre><code>$ aws rds create-db-instance --db-instance-identifier practice-db \\
    --engine postgres --db-instance-class db.t4g.micro --allocated-storage 20 \\
    --master-username appadmin --manage-master-user-password \\
    --no-publicly-accessible --storage-encrypted --backup-retention-period 7</code></pre>
<p><code>--manage-master-user-password</code> makes RDS generate the password and keep it in Secrets Manager. Two features are often confused:</p>
<div class="learn-table-wrap"><table class="learn-table"><thead><tr><th></th><th>Multi-AZ</th><th>Read replica</th></tr></thead><tbody>
<tr><td>Purpose</td><td><b>Availability</b>: survive an AZ or instance failure</td><td><b>Scaling reads</b> (reports, read-heavy pages)</td></tr>
<tr><td>Replication</td><td>Synchronous to a standby in another AZ</td><td>Asynchronous, so replicas can lag slightly</td></tr>
<tr><td>Serves traffic?</td><td>The classic single standby doesn't; it takes over automatically on failure, with the same endpoint</td><td>Yes, reads only, on its own endpoint</td></tr>
<tr><td>Where</td><td>Same region</td><td>Same or another region; can be promoted to a standalone database</td></tr>
</tbody></table></div>
<p>Add <code>--multi-az</code> to the create command for the first; <code>aws rds create-db-instance-read-replica --db-instance-identifier practice-db-replica --source-db-instance-identifier practice-db</code> for the second. (RDS also offers a Multi-AZ <i>cluster</i> deployment with two readable standbys.)</p>

<h4>DynamoDB</h4>
<p><b>DynamoDB</b> is a serverless key-value and document database: no instances, consistent single-digit-millisecond responses at almost any scale, billed <b>on-demand</b> per request or with <b>provisioned</b> capacity. Every item is found by its <b>partition key</b>, optionally combined with a <b>sort key</b>, and you design the keys around the queries you'll run, because there are no joins and scanning a whole table is slow and expensive.</p>
<pre><code>$ aws dynamodb create-table --table-name Orders \\
    --attribute-definitions AttributeName=customerId,AttributeType=S AttributeName=orderId,AttributeType=S \\
    --key-schema AttributeName=customerId,KeyType=HASH AttributeName=orderId,KeyType=RANGE \\
    --billing-mode PAY_PER_REQUEST
$ aws dynamodb put-item --table-name Orders \\
    --item '{"customerId": {"S": "c-42"}, "orderId": {"S": "o-1001"}, "total": {"N": "59.90"}}'
$ aws dynamodb query --table-name Orders --key-condition-expression "customerId = :c" \\
    --expression-attribute-values '{":c": {"S": "c-42"}}'</code></pre>
<p><code>HASH</code> is the partition key and <code>RANGE</code> the sort key; the query returns all orders for customer <code>c-42</code>. Note the typed JSON format (<code>"S"</code> string, <code>"N"</code> number sent as a string).</p>

<h4>SQL or NoSQL?</h4>
<ul>
<li>Choose <b>SQL</b> (RDS/Aurora) when data is relational (users, orders, products linked together), you need joins, ad-hoc queries and multi-row transactions, or you don't yet know every question you'll ask of the data. It's the safe default for most apps.</li>
<li>Choose <b>DynamoDB</b> when access patterns are known and simple (get by ID, list by owner), you need huge scale or spiky traffic with no servers to size, or you're building serverless with Lambda.</li>
<li>Many systems use both, plus S3 for files and ElastiCache for caching. Never store large files inside a database; store them in S3 and keep the key in the database.</li>
</ul>

<h4>Common mistakes</h4>
<ul>
<li><code>BucketAlreadyExists</code>: someone, in any account, already has that name. Add something unique.</li>
<li><code>AccessDenied</code> on <code>ListBucket</code> but objects work (or the reverse): bucket ARN vs <code>bucket/*</code> ARN in the policy.</li>
<li><b><code>sync --delete</code> to the wrong prefix, or in the wrong direction</b>: it deletes whatever doesn't match the source. Always run it with <code>--dryrun</code> first.</li>
<li><b>Versioned bucket keeps growing</b> after deletes: old versions and delete markers are still billed. Add <code>NoncurrentVersionExpiration</code>.</li>
<li><b>Database with public access "just to test"</b>: keep it private and connect through the app server or Session Manager port forwarding.</li>
</ul>
''' + sources(
    watch('OGYEXGy8ca4', 145, 'Static content storage'),
    watch('OGYEXGy8ca4', 1223, 'Storage options'),
    watch('OGYEXGy8ca4', 1490, 'Database services'),
    watch('ZaA0kNm18pE', 2080, 'Durability'),
)
},
{
'title': 'Costs, the free tier & the AWS CLI',
'html': '''
<p class="learn-lead">In the cloud, every resource you forget about keeps costing money, and a leaked key can cost a lot of it. This chapter explains how AWS charges, which discounts exist, what typically causes a surprise bill and how to catch one early. Then it sets up the AWS CLI properly, including profiles and <code>--query</code>, and ends with a checklist for the first hour on a new account.</p>

<h4>How AWS charges</h4>
<p>Almost everything is metered: compute by the second or hour while it runs, storage by GB-month, requests per thousand or million, and <b>data transfer</b> by GB. Data coming <i>into</i> AWS from the internet is generally free; data going <i>out</i> to the internet is charged; traffic between AZs and between regions is charged too. Prices differ by region. Most Linux EC2 instances are billed per second (with a one-minute minimum). A stopped instance costs nothing for compute, but its disks and any public IPv4 addresses still cost money. Estimate with the <b>AWS Pricing Calculator</b> and check each service's pricing page for current numbers.</p>

<h4>Pricing models</h4>
<div class="learn-table-wrap"><table class="learn-table"><thead><tr><th>Model</th><th>How it works</th><th>Best for</th></tr></thead><tbody>
<tr><td><b>On-Demand</b></td><td>Pay the list price for what runs, no commitment</td><td>Learning, new or unpredictable workloads, short experiments</td></tr>
<tr><td><b>Savings Plans</b></td><td>Commit to spending a fixed amount per hour for 1 or 3 years in return for a lower rate. <b>Compute Savings Plans</b> apply across EC2 (any family, size or region), Fargate and Lambda; <b>EC2 Instance Savings Plans</b> are tied to one instance family in one region and discount more; <b>Database Savings Plans</b> (announced late 2025) cover managed databases</td><td>Steady baseline usage you're confident will continue</td></tr>
<tr><td><b>Reserved Instances</b></td><td>Commit to specific instance attributes (type, region, platform) for 1 or 3 years. The older model; for EC2, AWS now recommends Savings Plans</td><td>Services and cases that Savings Plans don't cover</td></tr>
<tr><td><b>Spot Instances</b></td><td>Use AWS's spare EC2 capacity at a large discount; AWS can take it back with a two-minute warning</td><td>Interruption-tolerant work: CI runners, batch jobs, stateless workers in an Auto Scaling group</td></tr>
</tbody></table></div>
<p>Commitments can be paid all upfront, partially upfront or with no upfront payment; more upfront means a bigger discount. Never commit before you know your real usage: a Savings Plan is billed whether you use it or not.</p>

<h4>The free tier (read the current page)</h4>
<p>AWS changed its free tier on <b>15 July 2025</b>. Accounts created since then get sign-up credits (with more earned by trying certain services) and choose between a <b>free plan</b>, which runs for a limited period (up to six months) or until the credits are used and doesn't charge your card, and a <b>paid plan</b>, where credits are used first and normal billing follows. Accounts created before that date keep the older model: 12 months of limited free usage for certain services, such as a small instance for a set number of hours per month. On both, some services have an <b>always-free</b> monthly allowance. The details (amounts, eligible instance types, which services are excluded) change, so check the AWS Free Tier page and the <b>Free Tier</b> and <b>Credits</b> pages in the Billing console for your own account. "Free tier eligible" in the console means eligible for <i>your</i> account's plan, within its limits, not free without limit.</p>

<h4>What causes surprise bills</h4>
<ul>
<li><b>Forgotten resources</b>: an instance, a database or a load balancer from last week's tutorial, often in a <b>different region</b> from the one the console is showing.</li>
<li><b>NAT gateways</b>: an hourly charge per gateway plus a charge per GB processed, even when nothing interesting is happening. Tutorials create them readily. Add an S3 gateway endpoint so S3 traffic skips the NAT.</li>
<li><b>Data transfer out</b>: large downloads, video, or a popular file served straight from S3 or EC2. A CDN helps, but transfer is never free at scale.</li>
<li><b>Leftover storage</b>: unattached EBS volumes (status <code>available</code>), old snapshots, and AMIs (deregistering an AMI does <i>not</i> delete its snapshots).</li>
<li><b>Public IPv4 addresses</b>: every one is billed hourly, including idle Elastic IPs.</li>
<li><b>Things that restart</b>: a stopped RDS instance starts again automatically after seven days.</li>
<li><b>Logs kept forever</b>: CloudWatch Logs groups default to "Never expire". Set a retention period.</li>
<li><b>Services with a base fee</b>: EKS clusters, interface VPC endpoints, idle load balancers.</li>
<li><b>Leaked access keys</b>: attackers launch expensive instances in every region within minutes. Use roles, never commit keys, and enable MFA.</li>
</ul>

<h4>Budgets and alerts</h4>
<p>Set these up before you build anything:</p>
<ul>
<li><b>AWS Budgets</b> (Billing and Cost Management → Budgets): create a monthly <b>cost budget</b> with email alerts on <b>actual</b> spend (say at 80%) and <b>forecasted</b> spend (at 100%). The <b>zero spend budget</b> template alerts you the moment anything costs more than a cent. Budgets check a few times a day, so they warn you; they don't stop resources.</li>
<li><b>Cost Explorer</b>: charts of spend by service, region, day and tag. The first place to look when a bill surprises you.</li>
<li><b>Cost Anomaly Detection</b>: learns your normal spend and alerts on unusual jumps. Check that a monitor exists and that its alerts go to an address you read.</li>
<li><b>Billing preferences</b>: turn on free tier usage alerts, and "Receive CloudWatch billing alerts" if you want CloudWatch alarms on the <code>EstimatedCharges</code> metric (billing metrics live in <code>us-east-1</code>).</li>
</ul>
<p>A budget can also be created from the CLI:</p>
<pre><code># budget.json
{
  "BudgetName": "monthly-limit",
  "BudgetLimit": { "Amount": "10", "Unit": "USD" },
  "TimeUnit": "MONTHLY",
  "BudgetType": "COST"
}

# notifications.json
[
  {
    "Notification": { "NotificationType": "ACTUAL", "ComparisonOperator": "GREATER_THAN",
                      "Threshold": 80, "ThresholdType": "PERCENTAGE" },
    "Subscribers": [ { "SubscriptionType": "EMAIL", "Address": "you@example.com" } ]
  }
]

$ aws budgets create-budget --account-id 123456789012 \\
    --budget file://budget.json --notifications-with-subscribers file://notifications.json</code></pre>

<h4>Tagging</h4>
<p><b>Tags</b> are key-value labels on resources, such as <code>Project=practice</code>, <code>Env=dev</code>, <code>Owner=demee</code>. Tag everything from day one (Terraform's <code>default_tags</code> makes this automatic). Tags let you find and delete everything belonging to one experiment, and, once you <b>activate them as cost allocation tags</b> in the Billing console, split the bill by project in Cost Explorer. Activation isn't retroactive: only costs from after activation are grouped by tag.</p>
<pre><code>$ aws ec2 create-tags --resources i-0abc1234def567890 vol-0123456789abcdef0 \\
    --tags Key=Project,Value=practice Key=Env,Value=dev
$ aws resourcegroupstaggingapi get-resources --tag-filters Key=Project,Values=practice \\
    --query 'ResourceTagMappingList[].ResourceARN' --output text</code></pre>

<h4>Cleaning up</h4>
<p>When an experiment is over, delete it the same way you built it: <code>terraform destroy</code> for Terraform projects, deleting the stack for CloudFormation, otherwise by hand in reverse order (instances and load balancers, then NAT gateways and Elastic IPs, then volumes, snapshots and buckets, and finally the VPC). Then sweep every region for leftovers:</p>
<pre><code>$ for r in $(aws ec2 describe-regions --query 'Regions[].RegionName' --output text); do
    echo "== $r"
    aws ec2 describe-instances --region "$r" \\
      --query 'Reservations[].Instances[].[InstanceId,State.Name,InstanceType]' --output text
  done

# unattached volumes and unassociated Elastic IPs in the current region
$ aws ec2 describe-volumes --filters Name=status,Values=available \\
    --query 'Volumes[].[VolumeId,Size,CreateTime]' --output table
$ aws ec2 describe-addresses --query 'Addresses[?AssociationId==`null`].[PublicIp,AllocationId]' --output table</code></pre>
<p>The Billing console's <b>Bills</b> page, broken down by service and region, is the final check: anything still charging shows up there.</p>

<h4>Installing the AWS CLI v2</h4>
<pre><code># Linux (x86_64; use awscli-exe-linux-aarch64.zip on ARM)
$ curl "https://awscli.amazonaws.com/awscli-exe-linux-x86_64.zip" -o "awscliv2.zip"
$ unzip awscliv2.zip
$ sudo ./aws/install                 # add --update to upgrade an existing install
$ aws --version
aws-cli/2.x.x Python/3.x.x Linux/...

# macOS
$ curl "https://awscli.amazonaws.com/AWSCLIV2.pkg" -o "AWSCLIV2.pkg"
$ sudo installer -pkg AWSCLIV2.pkg -target /

# Windows (run in PowerShell or cmd)
$ msiexec.exe /i https://awscli.amazonaws.com/AWSCLIV2.msi</code></pre>
<p>Don't use <code>pip install awscli</code>: that installs the old version 1, which lacks v2 features such as <code>aws login</code>, SSO support and the <code>--cli-binary-format</code> option.</p>

<h4>Credentials and profiles</h4>
<p>The CLI needs credentials. From best to last resort:</p>
<ul>
<li><code>aws login</code> (CLI 2.32 or newer): signs you in through the browser with your normal console sign-in and gives the CLI short-lived credentials that refresh automatically. No keys stored on disk.</li>
<li><code>aws configure sso</code> then <code>aws sso login</code>: for IAM Identity Center users.</li>
<li><code>aws configure</code> with an IAM user's access key: long-lived keys in a plain-text file. If you use it, give that user only what it needs and rotate the key.</li>
</ul>
<pre><code>$ aws configure
AWS Access Key ID [None]: AKIAIOSFODNN7EXAMPLE
AWS Secret Access Key [None]: ****************************************
Default region name [None]: eu-central-1
Default output format [None]: json

# ~/.aws/config: settings per profile
[default]
region = eu-central-1
output = json

[profile practice]
region = eu-west-1
output = table

# ~/.aws/credentials: keys per profile (no "profile " prefix here)
[default]
aws_access_key_id = AKIAIOSFODNN7EXAMPLE
aws_secret_access_key = wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY

$ aws configure --profile practice       # create or edit a named profile
$ aws s3 ls --profile practice            # use it for one command
$ export AWS_PROFILE=practice             # or for the whole shell session</code></pre>
<p>Before doing anything, check <b>who and where you are</b>. Many "it doesn't work" moments are simply the wrong account or region:</p>
<pre><code>$ aws sts get-caller-identity
{
    "UserId": "AIDAEXAMPLEUSERID1234",
    "Account": "123456789012",
    "Arn": "arn:aws:iam::123456789012:user/demee"
}
$ aws configure get region</code></pre>
<p>Settings are resolved in this order: <b>command-line options</b> (<code>--region</code>, <code>--profile</code>, <code>--output</code>) beat <b>environment variables</b> (<code>AWS_PROFILE</code>, <code>AWS_REGION</code>, <code>AWS_ACCESS_KEY_ID</code>…), which beat the <b>config and credentials files</b>. A forgotten <code>AWS_ACCESS_KEY_ID</code> in your environment silently overrides your profile.</p>

<h4>Output formats and --query</h4>
<p><code>--output</code> can be <code>json</code> (default), <code>yaml</code>, <code>text</code> (tab-separated, best for shell scripts) or <code>table</code> (for humans). <code>--region eu-west-1</code> runs one command against another region. <code>--query</code> filters and reshapes the JSON response using <b>JMESPath</b>, on your machine after the response arrives; <code>--filters</code>, where a command supports it, filters on AWS's side before anything is sent.</p>
<pre><code># Running instances as a table: ID, type, AZ and the value of the Name tag
$ aws ec2 describe-instances --filters Name=instance-state-name,Values=running \\
    --query "Reservations[].Instances[].{ID: InstanceId, Type: InstanceType, AZ: Placement.AvailabilityZone, Name: Tags[?Key=='Name'] | [0].Value}" \\
    --output table

# Just the bucket names, one per line
$ aws s3api list-buckets --query 'Buckets[].Name' --output text</code></pre>
<p>Reading the first query: <code>Reservations[].Instances[]</code> flattens the nested lists into one list of instances; <code>{ID: InstanceId, …}</code> builds a new object for each with the fields you choose; <code>Tags[?Key=='Name']</code> keeps only tags whose key is <code>Name</code>, and <code>| [0].Value</code> takes the first one's value. Strings inside JMESPath go in single quotes, so wrap the whole query in double quotes in bash. Other handy settings: <code>--no-cli-pager</code> (or <code>export AWS_PAGER=""</code>) stops output opening in <code>less</code>, and <code>aws &lt;command&gt; help</code> shows every option.</p>

<h4>Your first hour on a new AWS account</h4>
<ol>
<li>Sign in as root and turn on <b>MFA</b> (a passkey or an authenticator app). Make sure root has <b>no access keys</b>.</li>
<li>Check the account email and set <b>alternate contacts</b> for billing and security, so AWS's warnings reach you.</li>
<li>Create an everyday admin identity: an IAM Identity Center user, or an IAM user with MFA in an admins group. Sign out of root and use that from now on.</li>
<li>Create a <b>zero spend budget</b> and a monthly budget with actual and forecasted alerts; turn on free tier usage alerts; check Cost Anomaly Detection is sending alerts to you.</li>
<li>Pick a <b>home region</b> close to you and use it consistently.</li>
<li>Install the CLI v2, run <code>aws login</code> (or <code>aws configure sso</code>), then <code>aws sts get-caller-identity</code>.</li>
<li>Confirm <b>S3 Block Public Access</b> is on at account level and turn on <b>EBS encryption by default</b> in your region.</li>
<li>Look at <b>CloudTrail</b> event history (the last 90 days of management events are visible by default); create a trail to S3 if you want a longer record.</li>
<li>Decide on tags (at least <code>Project</code>) and, from the second experiment on, build with Terraform so that <code>terraform destroy</code> cleans up everything.</li>
</ol>

<h4>Common CLI errors</h4>
<ul>
<li><code>Unable to locate credentials</code>: nothing configured for this profile. Run <code>aws login</code>, <code>aws sso login</code> or <code>aws configure</code>, or check <code>AWS_PROFILE</code>.</li>
<li><code>ExpiredToken</code> or "The SSO session has expired": temporary credentials ran out; log in again.</li>
<li><code>InvalidClientTokenId</code> / <code>SignatureDoesNotMatch</code>: a mistyped, deleted or deactivated access key, or a stale key in environment variables overriding the file.</li>
<li><code>Could not connect to the endpoint URL</code>: usually a misspelled region (<code>eu-central1</code> instead of <code>eu-central-1</code>).</li>
<li><b>An empty result when you know the resource exists</b>: you're in the wrong region or account. Check <code>aws sts get-caller-identity</code> and <code>--region</code>.</li>
<li><b>Output opens in a pager and a script hangs</b>: add <code>--no-cli-pager</code> or set <code>AWS_PAGER=""</code>.</li>
</ul>
''' + ''
},
]
