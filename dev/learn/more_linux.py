from build import watch, sources

# Chapters added in v167. They go after the existing ones so everyone's read ticks (stored by position) stay put.
MORE_CHAPTERS = [
{
'title': 'Start here: set up your practice machine',
'html': r'''
<p class="learn-lead">Everything in these Docs is learned by typing it, so before chapter 1 you need a Linux terminal and the core tools on your own computer. It takes about an hour, it's free, and you only do it once. If you already have a working terminal with Git, Python and Docker, skip to the checklist near the end.</p>

<h4>What you're setting up</h4>
<ul>
<li>A <b>Linux shell</b> (bash), where you'll type almost every command in these Docs.</li>
<li><b>Git</b>, to save and share your work (the Git topic).</li>
<li><b>Python 3</b>, for scripting and automation (the Python topic).</li>
<li><b>Docker</b>, to build and run containers (the Docker topic, and everything after it).</li>
<li>A <b>code editor</b>. VS Code is free and works the same on every system.</li>
</ul>
<p>Later topics add a few more tools (kubectl and kind for Kubernetes, the AWS CLI for Cloud); their chapters show how to install them when you get there.</p>

<h4>Windows: WSL 2 gives you real Linux</h4>
<p><b>WSL</b> (Windows Subsystem for Linux) runs a real Ubuntu next to Windows, with no separate virtual machine to manage. Open <b>PowerShell as Administrator</b> and run:</p>
<pre><code>PS&gt; wsl --install          # installs WSL 2 and Ubuntu, then asks you to restart
PS&gt; wsl -l -v               # after the restart: check it
  NAME      STATE           VERSION
* Ubuntu    Running         2</code></pre>
<p>After the restart, Ubuntu opens and asks you to create a username and password. That's your Linux user, separate from your Windows account. The password is what <code>sudo</code> asks for later, and nothing appears on screen while you type it; that's normal.</p>
<p>Two habits save a lot of pain:</p>
<ul>
<li>Keep your projects <b>inside Linux</b>, in your home folder (<code>~/projects</code>), not under <code>/mnt/c/...</code>. Files across that border are much slower and their permissions behave strangely.</li>
<li>Use <b>Windows Terminal</b> (from the Microsoft Store) to open Ubuntu tabs. To see your Linux files in Explorer, run <code>explorer.exe .</code> from any folder.</li>
</ul>

<h4>macOS: Terminal and Homebrew</h4>
<p>macOS is Unix underneath, so the built-in <b>Terminal</b> app already gives you a shell (zsh by default; the commands in these Docs work the same unless a chapter says otherwise). Install the developer tools, then <b>Homebrew</b>, the package manager most Mac developers use. Run the one-line installer shown on brew.sh, then:</p>
<pre><code>$ xcode-select --install       # compilers and git
$ brew install git python</code></pre>
<p>One thing to know: macOS ships the BSD versions of some classic tools (<code>sed</code>, <code>date</code>, <code>grep</code>), which have slightly different options from the GNU versions on Linux servers. If a command from these Docs behaves oddly on a Mac, that's usually why; practising on a Linux VM or cloud server removes the difference.</p>

<h4>Linux, or a small cloud server</h4>
<p>On Ubuntu or Debian you already have the shell. Install the basics with the package manager (Linux chapter 4 explains how it works):</p>
<pre><code>$ sudo apt update
$ sudo apt install -y git python3 python3-venv python3-pip curl</code></pre>
<p>Another option is a small cloud server: the Cloud topic shows how to start one on the free tier, and Linux chapter 6 shows how to connect to it over SSH.</p>

<h4>Git: install it and introduce yourself</h4>
<p>Git stamps every commit with a name and email, so set them once:</p>
<pre><code>$ git --version
$ git config --global user.name "Your Name"
$ git config --global user.email "you@example.com"
$ git config --global init.defaultBranch main</code></pre>
<p>GitHub no longer accepts account passwords for Git, so give it an <b>SSH key</b> instead. Create one, then paste the <b>public</b> half into GitHub under Settings, then SSH and GPG keys, then New SSH key:</p>
<pre><code>$ ssh-keygen -t ed25519 -C "you@example.com"   # press Enter to accept the default file
$ cat ~/.ssh/id_ed25519.pub                       # copy this line into GitHub
$ ssh -T git@github.com                           # test it
Hi yourname! You've successfully authenticated, but GitHub does not provide shell access.</code></pre>
<p>The file without <code>.pub</code> is your <b>private</b> key. It never leaves your machine and never goes into a repository.</p>

<h4>Python</h4>
<pre><code>$ python3 --version           # 3.10 or newer is fine
$ python3 -m venv .venv &amp;&amp; source .venv/bin/activate
(.venv) $ python --version</code></pre>
<p>If <code>venv</code> complains it isn't available on Ubuntu, install <code>python3-venv</code> (above). Python chapter 7 explains what a virtual environment is and why every project gets its own.</p>

<h4>Docker</h4>
<p>On <b>Windows and Mac</b>, install <b>Docker Desktop</b> from docker.com. On Windows, keep "Use the WSL 2 based engine" switched on, and under Settings, Resources, WSL Integration, enable your Ubuntu, so the <code>docker</code> command works inside Ubuntu. On <b>Linux</b>, install Docker Engine by following the page for your distribution on docs.docker.com, then let your user run it without <code>sudo</code>:</p>
<pre><code>$ sudo usermod -aG docker $USER   # then log out and back in
$ docker run hello-world
Hello from Docker!
This message shows that your installation appears to be working correctly.</code></pre>
<p>Being in the <code>docker</code> group is equal to having root on that machine, which is fine on your own laptop but worth remembering on shared servers.</p>

<h4>An editor: VS Code</h4>
<p>Install VS Code from code.visualstudio.com. On Windows, add the <b>WSL</b> extension, then open projects from the Ubuntu terminal with <code>code .</code>: the editor runs on Windows but works directly on your Linux files and uses the Linux terminal. The Python, Docker and YAML extensions are worth adding too; they catch typos in Dockerfiles and YAML before you run anything.</p>

<h4>The checklist</h4>
<p>Run these in your terminal. Every line should print a version, not an error:</p>
<pre><code>$ bash --version | head -1
$ git --version
$ python3 --version
$ docker --version
$ docker compose version
$ code --version            # optional</code></pre>

<h4>How to use these Docs</h4>
<ul>
<li>Go through the topics <b>in order</b>: Linux, Python, Networking, Git, Docker, Kubernetes, Cloud, then DevOps. Each one assumes the ones before it.</li>
<li><b>Type every command yourself</b>, don't copy and paste. Change things, break them on purpose, and read the errors; that's where most of the learning happens.</li>
<li>After a chapter, watch the "Go deeper" part of its video, then take that video's test. When a topic is done, try its Challenges.</li>
<li>Finish with the <b>capstone</b> at the end of the DevOps topic, which builds and ships one app using everything.</li>
</ul>

<h4>Common setup problems</h4>
<ul>
<li><b><code>wsl --install</code> says virtualization isn't enabled</b>: turn on Intel VT-x or AMD-V (sometimes called SVM) in your computer's BIOS/UEFI settings, then try again.</li>
<li><b><code>permission denied while trying to connect to the Docker daemon socket</code></b>: either Docker isn't running (start Docker Desktop), or you were added to the <code>docker</code> group but haven't logged out and back in yet.</li>
<li><b><code>python: command not found</code></b>: use <code>python3</code>. Inside an activated virtual environment, plain <code>python</code> works.</li>
<li><b>Git asks for a password when you push</b>: the remote uses HTTPS. Switch it to SSH with <code>git remote set-url origin git@github.com:you/repo.git</code>.</li>
<li><b><code>docker</code> works in PowerShell but not in Ubuntu</b>: WSL Integration for Ubuntu is switched off in Docker Desktop's settings.</li>
</ul>
''' + sources(
    watch('cBokz0LTizk', 165, 'The terminal'),
    watch('vA5TTz6BXhY', 685, 'Installation & config'),
    watch('pg19Z8LL06w', 1039, 'Install Docker'),
)
},
]
