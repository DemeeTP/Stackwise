from build import watch, sources

CHAPTERS = [
{
'title': 'Basics & concepts',
'html': '''
<p class="learn-lead">Git records the history of a project so you can see who changed what, go back to any earlier version, and let many people work on the same code without overwriting each other. Every DevOps pipeline starts with a <code>git push</code>.</p>

<h4>Why version control exists</h4>
<p>Without it, projects end up as folders named <code>final</code>, <code>final2</code>, <code>final-really</code>, and nobody knows which change broke what. <b>Version control</b> keeps every saved state of the project with a message explaining it. Git was created by Linus Torvalds in 2005 to manage the Linux kernel, and today it's used for nearly all code.</p>

<h4>Git versus GitHub</h4>
<p><b>Git</b> is the tool: a program on your computer that tracks history and works completely offline. <b>GitHub</b> (like GitLab and Bitbucket) is a website that hosts Git repositories online, so a team can share them, plus extras like pull requests, issues and CI/CD. You can use Git without GitHub, but not GitHub without Git.</p>
<p>Git is <b>distributed</b>: every copy (clone) of a repository contains the entire history, not just the latest files. You can commit, branch and look at old versions with no internet, and if the server disappeared, any clone could replace it.</p>

<h4>Commits are snapshots</h4>
<p>A <b>commit</b> is a saved snapshot of the whole project at one moment, plus the author, the time, a message, and a link to the commit before it. That chain of links is the history. Each commit is identified by a <b>hash</b>, a long ID like <code>3955422a1f…</code> calculated from its contents, which is why history can't be quietly altered: change anything and the hash changes.</p>

<h4>The three areas</h4>
<p>This is the idea that makes Git click. Every change passes through three places:</p>
<ol>
<li><b>Working directory</b>: the actual files on your disk that you edit.</li>
<li><b>Staging area</b> (also called the index): the changes you've picked to go into the next commit. <code>git add</code> puts them there.</li>
<li><b>Repository</b>: the committed history, stored in the hidden <code>.git</code> folder. <code>git commit</code> saves whatever is staged.</li>
</ol>
<p>Staging exists so a commit can contain exactly one logical change, even if you edited five things at once: you add only the files that belong together, commit, then add the next batch.</p>

<h4>Setting Git up</h4>
<pre><code>$ git --version
$ git config --global user.name "Demetre Topuria"
$ git config --global user.email "you@example.com"
$ git config --global init.defaultBranch main</code></pre>
<p>The name and email are stamped on every commit you make. <code>--global</code> saves them once for all your projects.</p>

<h4>.gitignore</h4>
<p>Some files should never be committed: dependencies you can reinstall (<code>node_modules/</code>, <code>.venv/</code>), build output, logs, OS junk (<code>desktop.ini</code>, <code>.DS_Store</code>) and above all <b>secrets</b> (<code>.env</code> files, keys). List them, or patterns like <code>*.log</code>, in a <code>.gitignore</code> file at the top of the repo and Git will pretend they don't exist.</p>
<div class="learn-callout warn">A password committed once stays in the history even after you delete the file. If a secret is ever pushed, treat it as leaked and change it.</div>
''' + sources(
    watch('mAFoROnOfHs', 64, 'What is Git and version control'),
    watch('mAFoROnOfHs', 241, 'Git vs GitHub, local vs remote'),
    watch('vA5TTz6BXhY', 456, 'Git workflow overview'),
    watch('SWYqp7iY_Tc', 25, 'Git concepts'),
)
},
{
'title': 'Core workflow',
'html': '''
<p class="learn-lead">Day to day, Git is a short loop: change files, check what changed, stage, commit, push. This chapter goes through that loop command by command.</p>

<h4>Getting a repository</h4>
<p>There are two ways to start:</p>
<ul>
<li><code>git init</code> turns the current folder into a new, empty repository. Use it for a brand-new project.</li>
<li><code>git clone &lt;url&gt;</code> downloads a full copy of an existing repository, all of its history included, and sets it up to sync with where it came from.</li>
</ul>
<pre><code>$ mkdir devops-site &amp;&amp; cd devops-site
$ git init

$ git clone https://github.com/DemeeTP/Devops-site.git</code></pre>

<h4>The everyday loop</h4>
<pre><code>$ git status                    # what changed? what's staged?
$ git diff                      # show the exact lines changed (not yet staged)
$ git add index.html            # stage one file
$ git add .                     # stage everything changed in this folder
$ git diff --staged             # review what you're about to commit
$ git commit -m "Add logo to header"
$ git log --oneline             # the history, one line per commit
$ git push                      # upload new commits to GitHub</code></pre>
{{DIAG:GIT_FLOW}}
<p><code>git status</code> is the command to run whenever you're unsure: it tells you which branch you're on, what's modified, what's staged and what Git isn't tracking yet, and it usually suggests the next command.</p>

<h4>Writing good commits</h4>
<p>A commit should be one logical change with a message that says <i>what</i> and <i>why</i> in a short line, like "Fix login redirect loop" rather than "update". Small, focused commits make history readable and make it easy to undo one change without undoing others. <code>git commit -am "msg"</code> stages and commits all tracked files in one step, but it skips new files.</p>

<h4>Seeing history</h4>
<pre><code>$ git log                       # full history, newest first
$ git log --oneline --graph     # compact, with branch lines drawn
$ git log -p app.py             # every change ever made to one file
$ git show 3955422              # one commit in full</code></pre>

<h4>Removing and untracking</h4>
<p><code>git rm file</code> deletes a file and stages the deletion. <code>git rm --cached file</code> stops tracking a file but leaves it on disk, which is what you do when you realise you committed something that should have been in <code>.gitignore</code>.</p>
''' + sources(
    watch('mAFoROnOfHs', 881, 'init, clone, status, add, commit'),
    watch('mAFoROnOfHs', 2390, 'git log'),
    watch('vA5TTz6BXhY', 889, 'init to push, step by step'),
    watch('Ez8F0nW6S-w', 0, 'Complete tutorial'),
)
},
{
'title': 'Branching & merging',
'html': '''
<p class="learn-lead">Branches let you work on a feature or a fix without touching the working version, then bring the work back in when it's ready. They're cheap in Git, so teams create one for almost every change.</p>

<h4>What a branch really is</h4>
<p>A branch is just a movable label pointing at a commit. When you commit on a branch, the label moves forward to the new commit. <b>HEAD</b> is Git's pointer to "where you are now", normally the branch you have checked out. <code>main</code> is simply the branch everyone agrees holds the official version.</p>
<pre><code>$ git branch                    # list branches (* marks the current one)
$ git switch -c feature/login   # create a branch and move onto it
$ git switch main               # go back to main
$ git branch -d feature/login   # delete a branch that's been merged
# older equivalent of switch: git checkout -b feature/login / git checkout main</code></pre>

<h4>Merging</h4>
<p>To bring a branch's work into <code>main</code>, switch to main and merge:</p>
<pre><code>$ git switch main
$ git merge feature/login</code></pre>
<p>There are two outcomes. If <code>main</code> hasn't moved since you branched, Git does a <b>fast-forward</b>: it just slides the main label up to your latest commit. If both branches have new commits, Git creates a <b>merge commit</b> that has two parents and combines both lines of work.</p>
{{DIAG:GIT_BRANCH}}

<h4>Merge conflicts</h4>
<p>If both branches changed the <i>same lines</i> of the same file, Git can't know which version is right, so it stops and asks you. The file will contain both versions between markers:</p>
<pre><code>&lt;&lt;&lt;&lt;&lt;&lt;&lt; HEAD
&lt;h1&gt;DevOps practice&lt;/h1&gt;
=======
&lt;h1&gt;DevOps&lt;/h1&gt;
&gt;&gt;&gt;&gt;&gt;&gt;&gt; feature/rename</code></pre>
<ol>
<li>Open the file and decide what the final version should be. Keep one side, the other, or a mix.</li>
<li>Delete the <code>&lt;&lt;&lt;&lt;&lt;&lt;&lt;</code>, <code>=======</code> and <code>&gt;&gt;&gt;&gt;&gt;&gt;&gt;</code> lines.</li>
<li><code>git add</code> the file to mark it resolved, then <code>git commit</code> to finish the merge.</li>
</ol>
<p>Conflicts aren't errors; they're Git being careful. Pulling often and keeping branches short-lived keeps them small.</p>

<h4>Rebase</h4>
<p><code>git rebase main</code> (run on your feature branch) takes your commits and replays them on top of the latest <code>main</code>, as if you'd started from there. The history stays in a straight line with no merge commits. Because it rewrites your commits into new ones, the rule is: <b>only rebase commits that you haven't shared yet</b>. Rebasing a branch other people have pulled causes a mess for them.</p>

<h4>Detached HEAD</h4>
<p><code>git switch --detach 3955422</code> (or <code>git checkout 3955422</code>) lets you look at an old commit. You're then in "detached HEAD" state: you aren't on any branch, so new commits made there aren't saved to one and can get lost. To keep them, create a branch right there with <code>git switch -c rescue</code>.</p>
''' + sources(
    watch('mAFoROnOfHs', 2458, 'Branching, checkout, merge, conflicts'),
    watch('mAFoROnOfHs', 4338, 'git rebase'),
    watch('vA5TTz6BXhY', 2340, 'Branching and merging'),
    watch('SWYqp7iY_Tc', 1307, 'Branching and merging'),
)
},
{
'title': 'Undoing & inspecting',
'html': '''
<p class="learn-lead">Almost nothing in Git is truly lost once committed, and there's a safe way back from most mistakes. The skill is picking the right undo for where the change is: not yet staged, staged, committed locally, or already pushed.</p>

<h4>Pick the undo by where the change is</h4>
<div class="learn-table-wrap"><table class="learn-table">
<tr><th>Situation</th><th>Command</th></tr>
<tr><td>Throw away edits to a file (not staged)</td><td><code>git restore file</code></td></tr>
<tr><td>Unstage a file, keep the edits</td><td><code>git restore --staged file</code></td></tr>
<tr><td>Fix the message of the last commit, or add a forgotten file</td><td><code>git commit --amend</code></td></tr>
<tr><td>Undo the last local commit, keep the changes</td><td><code>git reset --soft HEAD~1</code></td></tr>
<tr><td>Undo a commit that's already pushed</td><td><code>git revert &lt;hash&gt;</code></td></tr>
<tr><td>Park unfinished work for a moment</td><td><code>git stash</code></td></tr>
</table></div>

<h4>reset versus revert</h4>
<p><code>git reset</code> moves your branch pointer backwards, so the commits after it drop out of the branch's history. It has three strengths:</p>
<ul>
<li><code>--soft</code>: undo the commit, keep the changes staged.</li>
<li><code>--mixed</code> (the default): undo the commit and unstage, but keep the changes in your files.</li>
<li><code>--hard</code>: undo the commit <i>and throw the changes away</i>. The dangerous one.</li>
</ul>
<p><code>git revert</code> does the opposite kind of undo: it creates a <b>new</b> commit that reverses an old one. History only grows, nothing is rewritten, so it's the safe choice on shared branches like <code>main</code>. Rule of thumb: <b>reset for local commits nobody else has, revert for anything already pushed.</b></p>
<div class="learn-callout warn">Resetting commits that were already pushed rewrites shared history. Pushing it needs <code>--force</code> and breaks everyone else's copy. On shared branches, use revert.</div>

<h4>Stash: a shelf for unfinished work</h4>
<p>You're halfway through something and need to switch branches to fix a bug. <code>git stash</code> saves your uncommitted changes and gives you a clean working folder; <code>git stash pop</code> brings them back later. <code>git stash list</code> shows everything on the shelf.</p>

<h4>Inspecting</h4>
<ul>
<li><code>git diff</code>: unstaged changes. <code>git diff --staged</code>: what's about to be committed. <code>git diff main..feature</code>: what a branch changes.</li>
<li><code>git show &lt;hash&gt;</code>: one commit's message and full diff.</li>
<li><code>git blame file</code>: who last changed each line, and in which commit.</li>
<li><code>git reflog</code>: every place HEAD has pointed recently, even commits no branch points to any more. It's the safety net for "I reset too far".</li>
</ul>
''' + sources(
    watch('mAFoROnOfHs', 3624, 'restore, stash, revert'),
    watch('mAFoROnOfHs', 1470, 'reset: unstaging and undoing commits'),
    watch('mAFoROnOfHs', 3266, 'git diff'),
)
},
{
'title': 'Remotes & collaboration',
'html': '''
<p class="learn-lead">A remote is a copy of the repository somewhere else, usually GitHub. Working with a team is mostly keeping your local copy and the remote in sync, and proposing changes through pull requests.</p>

<h4>Remotes, push, fetch and pull</h4>
<p>When you clone, Git names the source <code>origin</code>. For a repo you created locally, you add it yourself:</p>
<pre><code>$ git remote add origin https://github.com/DemeeTP/Devops-site.git
$ git remote -v                    # list remotes
$ git push -u origin main          # first push; -u remembers the pairing
$ git push                         # afterwards, just this</code></pre>
<ul>
<li><code>git push</code> uploads your new commits. It's refused if the remote has commits you don't have yet, so you pull first.</li>
<li><code>git fetch</code> downloads new commits from the remote but <b>doesn't change your files</b>. It's a safe way to look first.</li>
<li><code>git pull</code> is <code>fetch</code> plus <code>merge</code>: download, then merge into your current branch.</li>
</ul>

<h4>Authentication</h4>
<p>GitHub doesn't accept your account password for Git operations. Over HTTPS you sign in through a browser popup (Git Credential Manager) or use a personal access token; over SSH you add your <b>public key</b> to GitHub once and use URLs like <code>git@github.com:DemeeTP/Devops-site.git</code>. Same key pair idea as logging in to a server.</p>

<h4>Pull requests</h4>
<p>On a team you rarely push straight to <code>main</code>. Instead:</p>
<ol>
<li>Create a branch, commit your work, and push the branch.</li>
<li>Open a <b>pull request</b> (GitLab calls it a <b>merge request</b>) asking to merge it into <code>main</code>.</li>
<li>Teammates review the changes and comment, and automated CI checks run the tests.</li>
<li>Once approved and green, it's merged, and the branch is deleted.</li>
</ol>
<p>Pull requests aren't a Git feature; they're a workflow the hosting platforms build on top. Many teams add <b>branch protection</b> so <code>main</code> can only change through a reviewed PR with passing checks.</p>

<h4>Forks</h4>
<p>A <b>clone</b> is a copy on your computer. A <b>fork</b> is a copy on GitHub under your own account. You fork projects you can't push to (open source), push to your fork, then open a pull request from your fork to the original.</p>

<h4>Tags and releases</h4>
<p><code>git tag v1.0</code> puts a permanent name on a commit, usually a release. Unlike a branch, a tag never moves. Push tags with <code>git push --tags</code>; CI pipelines often deploy to production only when a new tag appears.</p>
''' + sources(
    watch('mAFoROnOfHs', 3350, 'Push, fetch and pull'),
    watch('mAFoROnOfHs', 4608, 'Pull requests and collaboration'),
    watch('vA5TTz6BXhY', 2040, 'SSH keys for GitHub'),
    watch('SWYqp7iY_Tc', 1548, 'Remote repositories'),
)
},
{
'title': 'Automating with GitHub Actions & GitLab CI',
'html': '''
<p class="learn-lead">Hosting platforms don't just store code, they can run it. Every push or pull request can automatically trigger tests, builds and deployments. Nana's two videos build the same kind of pipeline on GitHub Actions and on GitLab CI/CD; the ideas are identical, only the file names and keywords differ.</p>

<h4>GitHub Actions: the pieces</h4>
<ul>
<li>An <b>event</b> starts everything: a push, a pull request, a new tag, a schedule, or a manual button.</li>
<li>A <b>workflow</b> is a YAML file in <code>.github/workflows/</code> describing what should happen for which events.</li>
<li>A workflow has one or more <b>jobs</b>. Jobs run in parallel unless one <code>needs</code> another.</li>
<li>Each job is a list of <b>steps</b>: either a shell command (<code>run:</code>) or a ready-made <b>action</b> from the marketplace (<code>uses:</code>), like checking out the code or logging in to Docker Hub.</li>
<li>Jobs run on a <b>runner</b>: a fresh virtual machine GitHub starts for you (<code>ubuntu-latest</code>), or your own self-hosted server.</li>
<li><b>Secrets</b> (passwords, tokens) are stored in the repo's settings and injected as <code>${{ secrets.NAME }}</code>, never written in the file.</li>
</ul>
<pre><code># .github/workflows/ci.yml
name: CI
on:
  push:
    branches: [main]
  pull_request:

jobs:
  test-and-build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4            # get the code
      - uses: actions/setup-python@v5
        with:
          python-version: "3.12"
      - run: pip install -r requirements.txt
      - run: pytest                          # a failing test stops the job here
      - uses: docker/login-action@v3
        with:
          username: ${{ secrets.DOCKERHUB_USER }}
          password: ${{ secrets.DOCKERHUB_TOKEN }}
      - run: |
          docker build -t demee/app:${{ github.sha }} .
          docker push demee/app:${{ github.sha }}</code></pre>

<h4>GitLab CI/CD: the same ideas</h4>
<p>GitLab keeps the pipeline in one file at the top of the repo, <code>.gitlab-ci.yml</code>. Jobs are grouped into <b>stages</b> that run in order (all test jobs, then all build jobs, then deploy); a failure in one stage stops the later ones. Jobs are picked up by <b>GitLab Runners</b>, which use an <b>executor</b> (shell, Docker…) to run them. <b>CI/CD variables</b> in the project settings hold secrets, either as plain values or as files (handy for SSH keys).</p>
<pre><code># .gitlab-ci.yml
stages: [test, build, deploy]

run_tests:
  stage: test
  image: python:3.12
  script:
    - pip install -r requirements.txt
    - pytest

build_image:
  stage: build
  image: docker:24
  services: [docker:24-dind]      # "Docker in Docker" so the job can build images
  script:
    - docker login -u $REGISTRY_USER -p $REGISTRY_PASS
    - docker build -t demee/app:$CI_COMMIT_SHORT_SHA .
    - docker push demee/app:$CI_COMMIT_SHORT_SHA

deploy:
  stage: deploy
  script:
    - ssh -o StrictHostKeyChecking=no deploy@$SERVER_IP "docker pull demee/app:$CI_COMMIT_SHORT_SHA &amp;&amp; docker compose up -d"
  only: [main]</code></pre>
<p>Both pipelines follow the same shape: test the code, build it into a Docker image tagged with the commit ID, push the image to a registry, and deploy it to a server. The next topic, DevOps, explains why pipelines are organised that way.</p>
''' + sources(
    watch('R8_veQiYBjI', 290, 'Events, actions and workflows'),
    watch('R8_veQiYBjI', 784, 'Workflow file syntax'),
    watch('R8_veQiYBjI', 1240, 'Runners, then build and push a Docker image'),
    watch('qP8kir2GUgo', 268, 'GitLab architecture'),
    watch('qP8kir2GUgo', 767, 'The .gitlab-ci.yml pipeline'),
)
},
]
