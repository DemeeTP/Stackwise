from build import watch, sources

# Chapters added in v180. They go after the existing ones, so links to chapter numbers stay put.
MORE_CHAPTERS = [
{
'title': 'Registries and image security',
'html': r'''
<p class="learn-lead">Building an image is half the job. It has to live somewhere every machine can pull it from, you need to know exactly which version is running, and it shouldn't ship with known holes or secrets baked in. This chapter covers registries, tags versus digests, scanning, and the habits that make an image hard to attack.</p>

<h4>What a registry holds</h4>
<p>A <b>registry</b> is a server that stores images: Docker Hub, GitHub Container Registry (<b>GHCR</b>), Amazon <b>ECR</b>, Google Artifact Registry, or one you run yourself. Inside it, each <b>repository</b> holds the versions of one image. The full name of an image tells Docker where to find it:</p>
<pre><code>ghcr.io/demee/shop-api:1.4.0
└──┬──┘ └─┬─┘ └──┬───┘ └─┬─┘
registry  owner  repository  tag

nginx:1.27          # no registry part means Docker Hub, and the owner "library" (official images)</code></pre>
<p>Every image also has a <b>digest</b>: <code>sha256:</code> followed by a hash of its contents. The tag is a name you choose; the digest is calculated from what's inside.</p>

<h4>Tags move, digests don't</h4>
<p>A tag is just a label pointing at a digest, and anyone who can push can move it. <code>nginx:1.27</code> today and <code>nginx:1.27</code> next month are usually different images, because the maintainers rebuild it with security fixes. <code>latest</code> moves all the time. A digest can never point at anything else.</p>
<pre><code>$ docker buildx imagetools inspect nginx:1.27      # shows the digest the tag points at right now
Name:      docker.io/library/nginx:1.27
Digest:    sha256:4ff1...c39e
$ docker pull nginx@sha256:4ff1...c39e             # pull exactly that image, forever
$ docker images --digests                          # digests of what you already have</code></pre>
<p>In a <code>FROM</code> line you can pin both, so the file stays readable and the build stays repeatable: <code>FROM python:3.12-slim@sha256:...</code>. Tools like Dependabot can bump the digest for you when a new base image comes out.</p>

<h4>Pushing to a registry</h4>
<p>Tag the image with the registry's name, log in, push. The three you'll meet most:</p>
<pre><code># Docker Hub
$ docker login                                     # opens a browser or asks for an access token
$ docker tag shop-api:dev demee/shop-api:1.4.0
$ docker push demee/shop-api:1.4.0

# GitHub Container Registry: log in with a personal access token that has write:packages
$ echo "$GHCR_TOKEN" | docker login ghcr.io -u demee --password-stdin
$ docker tag shop-api:dev ghcr.io/demee/shop-api:1.4.0
$ docker push ghcr.io/demee/shop-api:1.4.0

# Amazon ECR: the repository must exist, and the password comes from the AWS CLI
$ aws ecr create-repository --repository-name shop-api
$ aws ecr get-login-password --region eu-central-1 \
    | docker login --username AWS --password-stdin 123456789012.dkr.ecr.eu-central-1.amazonaws.com
$ docker tag shop-api:dev 123456789012.dkr.ecr.eu-central-1.amazonaws.com/shop-api:1.4.0
$ docker push 123456789012.dkr.ecr.eu-central-1.amazonaws.com/shop-api:1.4.0</code></pre>
<p>Use <code>--password-stdin</code> so the token never lands in your shell history. In GitHub Actions you don't need a personal token for GHCR at all: the built-in <code>GITHUB_TOKEN</code> works once the workflow has <code>permissions: packages: write</code> (the CI/CD pipeline chapter shows the whole job). Docker Hub limits how often anonymous users can pull, so log in on CI machines and servers too.</p>

<h4>A tagging scheme that tells you what's running</h4>
<ul>
<li><b>The commit SHA</b> on every image CI builds: <code>shop-api:3f9c2a1</code>. You can always trace a running container back to the exact code.</li>
<li><b>A version</b> for releases: <code>shop-api:1.4.0</code>, plus <code>1.4</code> and <code>1</code> if people pull you by major version.</li>
<li><b>Never deploy <code>latest</code></b>. It says nothing about what's inside, two servers can end up running different things under the same name, and rolling back to "the previous latest" is impossible.</li>
</ul>

<h4>Scanning for known vulnerabilities</h4>
<p>Every package in an image (the OS packages from the base image and your app's libraries) might have published security holes, called <b>CVEs</b>. A scanner reads what's installed and checks it against vulnerability databases. Two common ones are <b>Trivy</b> (open source) and <b>Docker Scout</b> (built into Docker Desktop and the CLI):</p>
<pre><code>$ trivy image shop-api:1.4.0
shop-api:1.4.0 (debian 12.7)
Total: 23 (UNKNOWN: 0, LOW: 14, MEDIUM: 6, HIGH: 3, CRITICAL: 0)

│ Library  │ Vulnerability  │ Severity │ Installed │ Fixed Version │
│ libssl3  │ CVE-2024-XXXXX │ HIGH     │ 3.0.14-1  │ 3.0.15-1      │

$ docker scout cves shop-api:1.4.0                 # the same idea with Docker Scout

# No Trivy installed? Run it as a container:
$ docker run --rm -v /var/run/docker.sock:/var/run/docker.sock aquasec/trivy image shop-api:1.4.0</code></pre>
<p>Read the report by the <b>Fixed Version</b> column. A HIGH with a fix available usually just means "rebuild on a newer base image"; one with no fix yet is something to know about, not something you can patch today. In CI, fail the build only on what you can act on:</p>
<pre><code>$ trivy image --severity HIGH,CRITICAL --ignore-unfixed --exit-code 1 shop-api:1.4.0</code></pre>
<p>Scan again on a schedule too. An image that was clean when you built it collects new CVEs as they're discovered, even though nothing in it changed.</p>

<h4>Give attackers less to work with</h4>
<ul>
<li><b>Small base images.</b> <code>-slim</code>, <code>alpine</code> or distroless images contain fewer packages, so fewer CVEs and fewer tools an attacker can use after breaking in. Multi-stage builds (Docker chapter 3) keep compilers out of the final image.</li>
<li><b>Don't run as root.</b> Add a user and switch to it with <code>USER</code>, as in Docker chapter 3.</li>
<li><b>Lock the container down at run time</b> when the app allows it:
<pre><code>$ docker run --read-only --tmpfs /tmp \
    --cap-drop ALL --security-opt no-new-privileges:true \
    shop-api:1.4.0</code></pre>
A read-only filesystem means a break-in can't drop files; dropping Linux capabilities and blocking privilege escalation stops root-only tricks.</li>
<li><b>Never put secrets in an image.</b> Anything you <code>COPY</code> or <code>ENV</code> into a layer can be read by anyone who can pull the image, even if a later layer deletes it. Pass secrets at run time (environment variables, mounted files, a secrets manager). If the build itself needs one, for example a token for a private package registry, use a BuildKit secret, which is never stored in a layer:
<pre><code># Dockerfile
RUN --mount=type=secret,id=npmrc,target=/root/.npmrc npm ci

$ docker build --secret id=npmrc,src=$HOME/.npmrc -t shop-api:dev .</code></pre></li>
</ul>

<h4>SBOMs and signatures, briefly</h4>
<p>A <b>software bill of materials</b> (SBOM) is a list of every package in an image, so that when the next big vulnerability is announced you can search your SBOMs instead of rescanning everything: <code>docker scout sbom shop-api:1.4.0</code> or <code>trivy image --format cyclonedx --output sbom.json shop-api:1.4.0</code>.</p>
<p><b>Signing</b> proves an image came from your pipeline and wasn't swapped. <b>Cosign</b> (from the Sigstore project) can sign images in CI using the workflow's own identity, with no long-lived key to guard, and a cluster can be set up to refuse unsigned images. You won't need it on day one, but you'll hear about it in interviews.</p>

<h4>Common mistakes</h4>
<ul>
<li><b>"denied: requested access to the resource is denied"</b> on push: not logged in to that registry, the image isn't tagged with your namespace (<code>docker push shop-api:1.4.0</code> tries Docker Hub's <code>library</code>), or the token lacks write permission.</li>
<li><b>"no basic auth credentials"</b> with ECR: the login expired. ECR passwords last 12 hours, so log in again.</li>
<li><b>Pulled an old image without noticing</b>: a server already had <code>app:latest</code> cached. Deploy by SHA or version tag, or pass <code>--pull always</code> / <code>docker compose pull</code> first.</li>
<li><b>A secret in an old layer</b>: deleting the file in a later layer doesn't help. Remove it from the build, rebuild, and rotate the secret, because it's already out.</li>
<li><b>Ignoring the scanner because the list is long</b>: filter to HIGH and CRITICAL with a fix available, fix those by updating the base image, and work down from there.</li>
</ul>
''' + sources(
    watch('pg19Z8LL06w', 1592, 'Docker registries'),
    watch('pg19Z8LL06w', 1778, 'Image versions and tags'),
    watch('pg19Z8LL06w', 2814, 'Private registries'),
) + '''
'''
},
]
