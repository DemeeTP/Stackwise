"""Cloud topic. Chapter 2 ("Cloud computing & AWS") moved here from DevOps in v120;
the rest are in cloud_parts.py."""
from build import watch, sources
import cloud_parts as _parts

_MOVED = {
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

<h4>CI/CD on AWS</h4>
<p>The edureka AWS DevOps tutorial builds the same pipeline with AWS's own services: <b>CodeCommit</b> (Git hosting), <b>CodeBuild</b> (build and test), <b>CodeDeploy</b> (deploy to EC2 or other targets) and <b>CodePipeline</b>, which chains them together and triggers on every change. Jenkins, GitHub Actions and GitLab CI do the same job; the choice is mostly about where your code already lives.</p>
''' + sources(
    watch('FhLu0ASUrzA', 597, 'CI/CD pipeline on AWS'),
    watch('ZaA0kNm18pE', 18, 'Scaling, load balancing, autoscaling'),
    watch('ZaA0kNm18pE', 651, 'Serverless and event-driven architecture'),
    watch('ZaA0kNm18pE', 1631, 'Storage, availability, durability'),
    watch('OGYEXGy8ca4', 792, 'Compute, containers and serverless on AWS'),
    watch('OGYEXGy8ca4', 1490, 'Databases and caching'),
    watch('OGYEXGy8ca4', 3554, 'IAM and networking'),
)
}

CHAPTERS = [_parts.NEW_CHAPTERS[0], _MOVED] + list(_parts.NEW_CHAPTERS[1:])
