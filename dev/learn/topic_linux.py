from build import watch, sources

CHAPTERS = [
{
'title': 'Finding your way around',
'html': '''
<p class="learn-lead">Linux is the operating system almost every server, container and cloud machine runs on. When you do DevOps work you are mostly typing commands into a Linux shell, often on a machine with no screen at all, so being comfortable here is the foundation for everything else.</p>
<div class="learn-callout"><b>Brand new to all of this?</b> Set up a terminal, Git, Python and Docker on your computer first: <button type="button" class="linkish" data-docs-topic="Linux" data-docs-ch="10">Start here: set up your practice machine</button>. It takes about an hour, then come back to this chapter.</div>
<div class="learn-callout"><b>Want the whole picture?</b> The <a href="/linux" data-go="linux">Linux path</a> takes you from here to production troubleshooting in ten stages, with a lesson for every command, the combinations engineers use every day, incident walkthroughs and a safe practice lab.</div>

<h4>What "Linux" actually means</h4>
<p>Strictly, Linux is the <b>kernel</b>: the core program that talks to the hardware, shares out CPU time and memory, and manages files and networking. What you install is a <b>distribution</b> (distro) such as Ubuntu, Debian, Fedora or Rocky Linux, which bundles that kernel with tools, a package manager and default settings. You interact with it through a <b>shell</b> (usually <code>bash</code>), a program that reads the commands you type and runs them.</p>
<p>DevOps leans on Linux because it is free, stable enough to run for years without a reboot, easy to automate (everything can be done from a script), and it is what Docker containers and cloud images are built on.</p>

<h4>One tree, one root</h4>
<p>Windows gives each drive its own letter (C:, D:). Linux has a single tree that starts at <code>/</code> (called "root"). Extra disks, USB sticks and even information about running programs are attached somewhere inside that one tree, so every file on the system has exactly one path that starts with <code>/</code>.</p>
{{DIAG:FS_TREE}}
<p>The top-level folders each have a job, and knowing them tells you where to look:</p>
<ul>
<li><code>/etc</code> holds system-wide configuration. Nginx's settings live in <code>/etc/nginx</code>, SSH's in <code>/etc/ssh</code>.</li>
<li><code>/home</code> has one folder per user, for example <code>/home/demee</code>. The shortcut <code>~</code> always means your own home folder.</li>
<li><code>/var</code> is for data that changes while the system runs, most importantly logs in <code>/var/log</code>.</li>
<li><code>/usr</code> contains installed programs and their shared files; <code>/usr/bin</code> is where most commands live.</li>
<li><code>/tmp</code> is scratch space that gets wiped on reboot.</li>
<li><code>/dev</code> represents hardware as files (disks show up as <code>/dev/sda</code>), and <code>/proc</code> is a virtual folder where the kernel exposes live information about processes and the system.</li>
</ul>
<p><b>Swap</b> is a reserved piece of disk the kernel uses as overflow memory once RAM is full. It keeps the machine alive under memory pressure, but it is far slower than real RAM.</p>

<h4>Absolute and relative paths</h4>
<p>An <b>absolute path</b> starts at the root and works from anywhere: <code>/home/demee/projects</code>. A <b>relative path</b> starts from wherever you are right now: if you are in <code>/home/demee</code>, then <code>projects</code> means the same folder. Two special names help: <code>.</code> is the current folder and <code>..</code> is the one above it.</p>

<h4>Moving around</h4>
<pre><code>$ pwd                 # where am I?
/home/demee
$ ls                  # what's in here?
projects  notes.txt  scripts
$ cd projects         # go into a folder (relative path)
$ cd ..               # back up one level
$ cd /var/log         # jump anywhere with an absolute path
$ cd                  # no argument = straight back home
$ ls -la              # long listing, including hidden files</code></pre>
<p><code>ls -l</code> shows one file per line with its permissions, owner, size and date; adding <code>-a</code> includes hidden files, which in Linux are simply files whose names start with a dot, like <code>.bashrc</code> or <code>.git</code>.</p>

<h4>Looking inside files</h4>
<p><code>cat file</code> prints a whole file, which is fine for short ones. For long files use <code>less file</code> (scroll with arrow keys, search with <code>/word</code>, quit with <code>q</code>). <code>head -n 20 file</code> shows the first 20 lines and <code>tail -n 20 file</code> the last 20. The one you will use constantly on servers is <code>tail -f /var/log/syslog</code>: <code>-f</code> keeps the file open and prints new lines as they are written, so you can watch a log live while you reproduce a problem.</p>

<h4>Creating, copying, moving, deleting</h4>
<pre><code>$ mkdir -p app/config        # -p creates missing parent folders too
$ touch app/config/.env      # empty file (or refresh the timestamp)
$ cp notes.txt backup.txt    # copy a file
$ cp -r app app-backup       # -r copies a folder and everything in it
$ mv backup.txt old/         # move into a folder
$ mv draft.txt final.txt     # "move" in place = rename
$ rm final.txt               # delete a file
$ rm -r app-backup           # delete a folder and its contents</code></pre>
<div class="learn-callout warn">There is no recycle bin in the shell. <code>rm</code> is permanent, and <code>rm -rf</code> deletes without asking even when files are write-protected. Read the path twice before pressing Enter, especially with <code>sudo</code>.</div>
<p>A <b>symbolic link</b> (<code>ln -s target linkname</code>) is a shortcut that points to another path instead of copying it. Servers use them a lot, for example Nginx enables a site by linking a file from <code>sites-available</code> into <code>sites-enabled</code>. Delete the target and the link breaks.</p>

<h4>Finding things</h4>
<p><code>find</code> walks a folder tree and matches files by name, type, size or age: <code>find /etc -name "*.conf"</code> lists every <code>.conf</code> file under <code>/etc</code>, and <code>find . -type f -mtime -1</code> finds files changed in the last day. To locate a command rather than a file, <code>which python3</code> prints the path of the program that would run.</p>
''' + sources(
    watch('aIH72Jag4Vc', 40, 'Why Linux is so popular'),
    watch('cBokz0LTizk', 165, 'The terminal'),
    watch('CLh2ACdXNbc', 144, 'uname, pwd, cd, ls, cat'),
    watch('lCq4mYQL0WY', 71, 'Creating, copying and deleting files'),
)
},
{
'title': 'Permissions and users',
'html': '''
<p class="learn-lead">Linux is built for many users sharing one machine, so every file records who owns it and what everyone else may do with it. Most "Permission denied" errors you will hit on a server come down to the rules in this chapter.</p>

<h4>Owner, group, others</h4>
<p>Every file has an <b>owner</b> (a user) and a <b>group</b>. When someone tries to open a file, Linux checks them in order: if you are the owner, the owner permissions apply; otherwise if you are in the file's group, the group permissions apply; otherwise the "others" permissions apply. Only one set is ever used.</p>
<p>Each set is a mix of three permissions:</p>
<ul>
<li><b>r</b> (read): see the contents. For a folder, list what is inside.</li>
<li><b>w</b> (write): change the contents. For a folder, create, rename or delete files inside it.</li>
<li><b>x</b> (execute): run the file as a program. For a folder, it means you may enter it (<code>cd</code> into it) at all.</li>
</ul>

<h4>Reading <code>ls -l</code></h4>
<pre><code>$ ls -l deploy.sh
-rwxr-x--- 1 demee devs 812 Sep 27 10:14 deploy.sh</code></pre>
<p>The first character is the type (<code>-</code> file, <code>d</code> directory, <code>l</code> link). Then come three groups of three: <code>rwx</code> for the owner (demee can do everything), <code>r-x</code> for the group (members of <i>devs</i> can read and run it), and <code>---</code> for everyone else (no access at all).</p>

<h4>Changing permissions with <code>chmod</code></h4>
<p>The numeric form is the one you will see in tutorials and exams. Each permission has a value: read = 4, write = 2, execute = 1. Add them up for each of owner, group and others, and you get three digits.</p>
<pre><code>$ chmod 755 deploy.sh   # 7=rwx owner, 5=r-x group, 5=r-x others
$ chmod 644 notes.txt   # 6=rw- owner, 4=r-- group, 4=r-- others
$ chmod 600 ~/.ssh/id_ed25519   # private key: only you can read or write it
$ chmod +x script.sh    # just add execute, leave the rest alone
$ chmod -R g+w shared/  # give the group write access, recursively</code></pre>
<p><code>755</code> is the usual setting for scripts and folders, <code>644</code> for ordinary files, and <code>600</code> for secrets. Play with the calculator to see how the digits and letters line up:</p>
{{CHMOD}}

<h4>Users, groups and ownership</h4>
<p>Accounts are listed in <code>/etc/passwd</code> (name, user ID, home folder, login shell); the password hashes are kept separately in <code>/etc/shadow</code>, which only root can read. Groups let you give several people the same access without listing each one.</p>
<pre><code>$ sudo adduser deploy              # new user with a home folder
$ sudo usermod -aG sudo deploy     # add to the sudo group (-a = append, don't replace)
$ sudo chown deploy:deploy /srv/app   # new owner:group
$ sudo chown -R www-data /var/www     # recursively
$ id deploy                        # which groups is deploy in?
$ passwd                           # change your own password</code></pre>
<div class="learn-callout warn">Forgetting <code>-a</code> in <code>usermod -aG</code> replaces all the user's groups instead of adding one, which can lock them out of <code>sudo</code>.</div>

<h4>root, <code>sudo</code> and <code>su</code></h4>
<p><b>root</b> is the superuser: permissions don't apply to it, so it can read, change or delete anything. Working as root all the time is dangerous because one typo can destroy the system, which is why servers are normally set up with a regular user that borrows root powers only when needed.</p>
<p><code>sudo command</code> runs one command as root after asking for <i>your own</i> password, and it logs what you did. <code>su username</code> switches your whole shell to another user and needs <i>their</i> password. In practice you use <code>sudo</code> for everything, and on many cloud servers root login is disabled entirely.</p>
''' + sources(
    watch('CLh2ACdXNbc', 1260, 'chmod'),
    watch('7aRjGIhwyQM', 681, 'Creating a sudo user on a server'),
    watch('lCq4mYQL0WY', 2730, 'sudo and root'),
)
},
{
'title': 'Processes and services',
'html': '''
<p class="learn-lead">Every running program is a process. Servers are mostly long-running processes (web servers, databases, your app) that need to start on boot, restart when they crash and be stopped cleanly, and Linux has tools for each of those jobs.</p>

<h4>What a process is</h4>
<p>When you run a command, the kernel creates a <b>process</b>: a running copy of that program with its own memory, open files and a unique number called the <b>PID</b> (process ID). Every process is started by another one, its parent, so they form a tree. At the very top is PID 1, which on modern systems is <code>systemd</code>, the program that boots the system and supervises services.</p>
{{DIAG:PROC_TREE}}

<h4>Seeing what is running</h4>
<pre><code>$ ps aux                     # snapshot of every process
$ ps aux | grep nginx        # just the nginx ones
$ top                        # live view, sorted by CPU (q to quit)
$ htop                       # friendlier live view, if installed
$ free -h                    # memory used / free
$ uptime                     # running time + load average</code></pre>
<p>In <code>ps aux</code> the useful columns are USER, PID, %CPU, %MEM and COMMAND. The <b>load average</b> in <code>uptime</code> (three numbers: last 1, 5 and 15 minutes) is roughly how many processes were waiting for CPU. Compare it with the number of CPU cores: a load of 4 on a 4-core machine means it is fully busy.</p>

<h4>Stopping processes: signals</h4>
<p>You don't really "kill" a process, you send it a <b>signal</b>. <code>kill PID</code> sends <b>SIGTERM</b> (15), a polite request: the program can finish writing files, close connections and exit cleanly. <code>kill -9 PID</code> sends <b>SIGKILL</b>, which the kernel enforces immediately and the program can't catch, so nothing gets cleaned up. Always try the polite one first; use <code>-9</code> only for something that's stuck. <code>pkill nginx</code> signals processes by name instead of number, and Ctrl+C in a terminal sends SIGINT to whatever is running in the foreground.</p>

<h4>Foreground and background</h4>
<p>A normal command holds your terminal until it finishes. Add <code>&amp;</code> to run it in the background (<code>./long-task.sh &amp;</code>), see background jobs with <code>jobs</code> and bring one back with <code>fg</code>. Background jobs still die when you close the SSH session; <code>nohup command &amp;</code> keeps them running, but for anything that should stay up permanently you want a service.</p>

<h4>Services with systemd</h4>
<p>A <b>service</b> (or daemon) is a background program that systemd starts, watches and restarts. Each one is described by a unit file, for example <code>/etc/systemd/system/myapp.service</code>, which says which command to run, as which user, and what to do if it crashes.</p>
<pre><code>$ sudo systemctl status nginx     # running? recent log lines?
$ sudo systemctl start nginx      # start now
$ sudo systemctl stop nginx       # stop now
$ sudo systemctl restart nginx    # stop + start (after config changes)
$ sudo systemctl reload nginx     # re-read config without dropping connections
$ sudo systemctl enable nginx     # start automatically on every boot
$ sudo systemctl disable nginx    # don't start on boot
$ journalctl -u nginx -f          # that service's logs, live</code></pre>
<div class="learn-callout"><code>start</code> and <code>enable</code> are different things: <code>start</code> affects right now, <code>enable</code> affects the next boot. A fresh install usually needs both (<code>systemctl enable --now nginx</code> does both at once).</div>
<p>For Node.js apps you'll also meet <b>PM2</b>, a process manager that keeps the app running, restarts it on crash and can register itself with systemd, which is what the Traversy server-setup video uses.</p>

<h4>Scheduled jobs with cron</h4>
<p><b>cron</b> runs commands on a schedule. <code>crontab -e</code> opens your list of jobs; each line has five time fields followed by the command:</p>
<pre><code># minute  hour  day-of-month  month  day-of-week  command
0 3 * * *     /home/demee/backup.sh        # every day at 03:00
*/15 * * * *  /usr/local/bin/healthcheck   # every 15 minutes
0 9 * * 1     /home/demee/report.sh        # Mondays at 09:00</code></pre>
<p><code>*</code> means "every", and <code>*/15</code> means "every 15th". Cron jobs run with a minimal environment, so use full paths in them.</p>
''' + sources(
    watch('cBokz0LTizk', 1027, 'top'),
    watch('7aRjGIhwyQM', 1760, 'Keeping an app running with PM2'),
    watch('GzIFoJBVwh8', 183, 'Linux commands for DevOps'),
)
},
{
'title': 'Packages, disks and archives',
'html': '''
<p class="learn-lead">Setting up a server is mostly installing software, keeping an eye on disk space and moving files around in bundles. These are the everyday housekeeping commands.</p>

<h4>Package managers</h4>
<p>Instead of downloading installers from websites, Linux installs software from <b>repositories</b>: trusted online collections of packages maintained by the distro. A <b>package manager</b> downloads the package, installs its dependencies automatically, and can update or remove everything cleanly later. Which one you use depends on the distro family:</p>
<ul>
<li><code>apt</code> on Debian and Ubuntu (<code>.deb</code> packages)</li>
<li><code>dnf</code> (older: <code>yum</code>) on Fedora, Red Hat, Rocky and Amazon Linux (<code>.rpm</code> packages)</li>
</ul>
<pre><code>$ sudo apt update            # refresh the list of available versions (installs nothing)
$ sudo apt upgrade           # install newer versions of what you already have
$ sudo apt install nginx git # install packages (dependencies come along)
$ sudo apt remove nginx      # uninstall
$ apt search postgres        # look for a package
$ apt list --installed       # what's on this machine</code></pre>
<div class="learn-callout">Run <code>apt update</code> before installing on a fresh server. Without it, apt works from an old list and can fail to find packages or install outdated versions.</div>
<p>Some tools aren't in the default repositories. Then you add the vendor's repository first (Node.js and Docker both document this), or install a language's own package manager like <code>pip</code> for Python or <code>npm</code> for Node.</p>

<h4>Disk space</h4>
<p>A full disk is one of the most common causes of mysterious failures: databases stop writing, logs stop, apps crash. Two commands answer the two questions you'll have:</p>
<pre><code>$ df -h              # how full is each disk? (-h = human-readable sizes)
Filesystem  Size  Used Avail Use% Mounted on
/dev/sda1    25G   23G  2.0G  92% /

$ du -sh /var/log    # how big is this one folder?
$ du -sh /var/* | sort -h   # which folder is the culprit?</code></pre>
<p><code>df</code> looks at whole filesystems; <code>du</code> adds up the files inside a folder. Logs in <code>/var/log</code> and old Docker images are the usual suspects. Attaching a new disk means <b>mounting</b> it onto a folder (<code>mount /dev/sdb1 /mnt/data</code>); to make that permanent it goes into <code>/etc/fstab</code>.</p>

<h4>Archives and compression</h4>
<p><code>tar</code> bundles many files into one archive; add <code>z</code> and it's also compressed with gzip, giving a <code>.tar.gz</code> file. Backups and software downloads use this constantly.</p>
<pre><code>$ tar -czvf backup.tar.gz app/    # c=create, z=gzip, v=list files, f=filename
$ tar -tzvf backup.tar.gz         # t=list what's inside without extracting
$ tar -xzvf backup.tar.gz         # x=extract into the current folder
$ tar -xzvf backup.tar.gz -C /srv # extract somewhere else
$ zip -r site.zip site/ ; unzip site.zip</code></pre>
<p>A handy way to remember the letters: <b>c</b>reate, e<b>x</b>tract, lis<b>t</b>; <b>z</b> for gzip; <b>f</b> must come last because the filename follows it.</p>
''' + sources(
    watch('lCq4mYQL0WY', 1380, 'Installing packages'),
    watch('cBokz0LTizk', 1060, 'Disk space and package managers'),
    watch('7aRjGIhwyQM', 618, 'Updating a fresh server'),
)
},
{
'title': 'Text tools, pipes & redirection',
'html': '''
<p class="learn-lead">Linux commands are small tools that each do one thing well, and the real power comes from chaining them together. Logs, config files and command output are all just text, so a handful of text tools lets you answer almost any question about a server.</p>

<h4>Input, output and errors</h4>
<p>Every command has three channels: <b>stdin</b> (input, usually your keyboard), <b>stdout</b> (normal output, usually your screen) and <b>stderr</b> (error messages, also the screen, but a separate channel). Redirection reroutes them:</p>
<pre><code>$ ls > files.txt          # stdout into a file (overwrites it)
$ echo "done" >> log.txt  # append instead of overwrite
$ ./deploy.sh 2> errors.txt        # only the errors into a file
$ ./deploy.sh > all.log 2>&amp;1      # errors into the same place as output
$ ./noisy.sh > /dev/null           # throw output away</code></pre>
<p><code>2&gt;&amp;1</code> reads as "send channel 2 (errors) to wherever channel 1 (output) is going". <code>/dev/null</code> is a special file that swallows everything written to it.</p>

<h4>Pipes</h4>
<p>The pipe <code>|</code> sends one command's output straight into the next command's input, so you build answers step by step:</p>
<pre><code>$ ps aux | grep nginx                       # only nginx processes
$ cat access.log | wc -l                    # how many requests?
$ grep " 500 " access.log | wc -l           # how many were server errors?
$ cut -d' ' -f1 access.log | sort | uniq -c | sort -rn | head
#   ↑ which IP addresses hit us most often</code></pre>
<p>Read that last line left to right: take the first space-separated field (the IP) from each line, sort them so duplicates sit together, count each group with <code>uniq -c</code>, sort by that count biggest first, show the top ten.</p>

<h4>grep: finding lines</h4>
<pre><code>$ grep "error" app.log          # lines containing "error"
$ grep -i "error" app.log       # case-insensitive
$ grep -n "timeout" app.log     # show line numbers
$ grep -v "DEBUG" app.log       # lines that DON'T match
$ grep -r "DB_HOST" /etc/myapp  # search every file in a folder
$ grep -c "404" access.log      # just count matches</code></pre>

<h4>Sorting, counting, cutting</h4>
<ul>
<li><code>wc -l</code> counts lines (<code>-w</code> words, <code>-c</code> bytes).</li>
<li><code>sort</code> sorts lines; <code>-n</code> numerically, <code>-r</code> reversed, <code>-h</code> understands sizes like 2G.</li>
<li><code>uniq</code> collapses repeated neighbouring lines (so sort first); <code>-c</code> counts them.</li>
<li><code>cut -d',' -f2</code> takes the 2nd comma-separated column.</li>
<li><code>awk '{print $1, $9}'</code> prints chosen whitespace-separated columns, handy for logs.</li>
<li><code>sed 's/old/new/g' file</code> finds and replaces; <code>sed -i</code> edits the file in place.</li>
<li><code>diff a b</code> shows which lines differ between two files.</li>
<li><code>xargs</code> turns input lines into arguments: <code>find . -name "*.tmp" | xargs rm</code>.</li>
</ul>

<h4>Environment variables and PATH</h4>
<p>An <b>environment variable</b> is a named value that programs can read, which is how apps get settings like database addresses and API keys without hard-coding them. <code>export DB_HOST=10.0.0.5</code> sets one for the current shell and anything it starts; <code>echo $DB_HOST</code> reads it; <code>env</code> lists them all. Put exports in <code>~/.bashrc</code> to set them on every login.</p>
<p><code>PATH</code> is the variable listing the folders the shell searches when you type a command name. "command not found" usually means the program isn't installed or its folder isn't in <code>PATH</code>.</p>
<p>Your shell also remembers what you typed: <code>history</code> lists it, <code>!!</code> repeats the last command (<code>sudo !!</code> reruns it with sudo), and Ctrl+R searches back through it.</p>
''' + sources(
    watch('CLh2ACdXNbc', 381, 'grep'),
    watch('CLh2ACdXNbc', 610, 'wc and find'),
    watch('lCq4mYQL0WY', 2520, 'history and PATH'),
)
},
{
'title': 'Remote servers & SSH',
'html': '''
<p class="learn-lead">Real servers live in a data centre or the cloud, so you manage them remotely. This chapter follows what the Traversy "Linux Server Setup" video does step by step: create a server, log in securely with keys, lock it down, and put a web app behind Nginx with HTTPS.</p>

<h4>How SSH works</h4>
<p><b>SSH</b> (Secure Shell) gives you a terminal on another machine over an encrypted connection. The server runs an SSH daemon (<code>sshd</code>) listening on port <b>22</b>; your laptop runs the client, <code>ssh</code>. Everything you type and everything the server prints travels encrypted, so nobody in between can read it.</p>
<pre><code>$ ssh demee@203.0.113.10          # user@server-address
$ ssh -i ~/.ssh/work_key demee@server   # use a specific key
$ exit                            # leave the remote shell</code></pre>

<h4>Key pairs instead of passwords</h4>
<p>Passwords can be guessed, and servers on the internet get thousands of guessing attempts a day. SSH keys fix that. <code>ssh-keygen</code> creates a pair of matching keys:</p>
<ul>
<li>the <b>private key</b> (<code>~/.ssh/id_ed25519</code>) stays on your laptop and is never shared;</li>
<li>the <b>public key</b> (<code>~/.ssh/id_ed25519.pub</code>) is copied to every server you want to log in to, into <code>~/.ssh/authorized_keys</code>.</li>
</ul>
<p>When you connect, the server sends a challenge that only the matching private key can answer. Your private key never leaves your machine, so there is nothing to guess or steal from the network.</p>
<pre><code>$ ssh-keygen -t ed25519 -C "demee laptop"   # make the pair (Enter for defaults)
$ ssh-copy-id demee@203.0.113.10             # install the public key on the server
$ ssh demee@203.0.113.10                     # now logs in without a password</code></pre>
<p>GitHub uses exactly the same idea: you paste your <i>public</i> key into GitHub's settings so <code>git push</code> can authenticate you.</p>

<h4>First things to do on a new server</h4>
<ol>
<li><b>Update it:</b> <code>sudo apt update &amp;&amp; sudo apt upgrade</code>.</li>
<li><b>Create a normal user</b> and give it sudo, so you stop working as root: <code>adduser demee</code>, <code>usermod -aG sudo demee</code>, then copy your public key into that user's <code>~/.ssh/authorized_keys</code>.</li>
<li><b>Turn off password logins</b> and root login in <code>/etc/ssh/sshd_config</code>: set <code>PasswordAuthentication no</code> and <code>PermitRootLogin no</code>, then <code>sudo systemctl restart ssh</code>. Test a new key login in a second terminal before closing the first one, so you can't lock yourself out.</li>
<li><b>Turn on a firewall</b> that only lets in what you need:</li>
</ol>
<pre><code>$ sudo ufw allow OpenSSH     # keep SSH open first!
$ sudo ufw allow 80          # HTTP
$ sudo ufw allow 443         # HTTPS
$ sudo ufw enable
$ sudo ufw status</code></pre>

<h4>Copying files to and from servers</h4>
<pre><code>$ scp app.tar.gz demee@server:/srv/        # copy up
$ scp demee@server:/var/log/app.log .      # copy down
$ rsync -avz site/ demee@server:/var/www/  # sync a folder, only sending changes</code></pre>

<h4>Serving an app: Nginx as a reverse proxy</h4>
<p>Your app (say a Node server on port 5000) shouldn't face the internet directly. Instead <b>Nginx</b> listens on ports 80/443 and forwards requests to the app. That is a <b>reverse proxy</b>: visitors only ever talk to Nginx, which also handles HTTPS, compression and serving static files efficiently.</p>
<pre><code># /etc/nginx/sites-available/default
server {
    listen 80;
    server_name demee.cc;
    location / {
        proxy_pass http://localhost:5000;   # hand the request to the app
    }
}
$ sudo nginx -t                  # check the config for typos
$ sudo systemctl reload nginx    # apply it</code></pre>
<p>Finally point your domain's DNS <b>A record</b> at the server's IP, and get a free HTTPS certificate from Let's Encrypt with <code>sudo certbot --nginx -d demee.cc</code>. Certbot edits the Nginx config for you and renews the certificate automatically.</p>
''' + sources(
    watch('7aRjGIhwyQM', 330, 'Generating SSH keys'),
    watch('7aRjGIhwyQM', 882, 'Disabling password login'),
    watch('7aRjGIhwyQM', 1830, 'Firewall, Nginx, domain and SSL'),
    watch('lCq4mYQL0WY', 2010, 'SSH and remote login'),
)
},
{
'title': 'Debugging workflow & editing files',
'html': '''
<p class="learn-lead">The TechWorld with Nana video builds its whole lesson around one realistic problem: an app on a server can't connect to its database. Working through a problem like that uses most of the commands from this topic, in a sensible order.</p>

<h4>A step-by-step debugging routine</h4>
<ol>
<li><b>Where am I?</b> <code>uname -a</code> shows the kernel and architecture, <code>cat /etc/os-release</code> shows the distro and version, <code>hostname</code> and <code>whoami</code> confirm the machine and user. It sounds basic, but fixing the wrong server is a classic mistake.</li>
<li><b>Is it running?</b> <code>systemctl status myapp</code> or <code>ps aux | grep myapp</code>. If it keeps restarting, the status output shows the last log lines.</li>
<li><b>What do the logs say?</b> <code>journalctl -u myapp -n 50</code>, or <code>tail -n 100 /var/log/myapp/app.log</code>, then narrow it down: <code>grep -i "error\\|refused\\|timeout" app.log</code>.</li>
<li><b>Is the config right?</b> Find it with <code>find / -name "*.conf" 2&gt;/dev/null | grep myapp</code>, read it with <code>cat</code> or <code>less</code>, and compare against a known good copy with <code>diff app.conf app.conf.backup</code>. In the video the bug is a wrong database host in the config.</li>
<li><b>Can it reach what it needs?</b> <code>curl -I http://localhost:8080</code> fetches only the HTTP headers, a fast "is the web server answering?" test. <code>ping db-server</code> and <code>nc -zv db-server 5432</code> check the network path and whether the database port is open.</li>
<li><b>Fix, restart, verify.</b> Edit the file, <code>sudo systemctl restart myapp</code>, and watch the log with <code>tail -f</code> to see it recover.</li>
</ol>
<div class="learn-callout">Before editing a config, make a copy: <code>cp app.conf app.conf.bak</code>. If the change makes things worse, you can put the original back in seconds.</div>

<h4>Editing files: nano and Vim</h4>
<p>On servers there's no graphical editor, so you edit in the terminal. <b>nano</b> is the easy one: the shortcuts are listed at the bottom (Ctrl+O saves, Ctrl+X exits). <b>Vim</b> is installed almost everywhere, so it's worth knowing the survival basics. Vim has <b>modes</b>: in normal mode keys are commands, in insert mode keys type text.</p>
<ul>
<li><code>vim file</code> opens it in normal mode.</li>
<li><code>i</code> enters insert mode so you can type; <code>Esc</code> goes back to normal mode.</li>
<li><code>:w</code> saves, <code>:q</code> quits, <code>:wq</code> saves and quits, <code>:q!</code> quits and throws away changes.</li>
<li><code>/word</code> searches, <code>dd</code> deletes a line, <code>u</code> undoes.</li>
</ul>
<p>If Vim seems to ignore you, you're almost certainly in the wrong mode: press <code>Esc</code> and try again.</p>

<h4>Shell scripts: automating the routine</h4>
<p>Any commands you type more than twice belong in a script. A script is a text file of commands that runs top to bottom:</p>
<pre><code>#!/bin/bash
# backup.sh - archive a folder with today's date
set -e                      # stop at the first failing command

SOURCE="$1"                 # first argument
DEST="/backups/$(date +%F).tar.gz"

if [ -z "$SOURCE" ]; then
  echo "usage: ./backup.sh folder" &gt;&amp;2
  exit 1
fi

tar -czf "$DEST" "$SOURCE"
echo "saved $DEST"

$ chmod +x backup.sh
$ ./backup.sh /srv/app</code></pre>
<ul>
<li>The first line, the <b>shebang</b> <code>#!/bin/bash</code>, says which program runs the file.</li>
<li><code>$1</code>, <code>$2</code>… are the arguments; <code>$(command)</code> inserts a command's output.</li>
<li>Every command returns an <b>exit code</b>: 0 means success, anything else is an error. <code>$?</code> holds the last one, and <code>set -e</code> makes the script stop as soon as one command fails, instead of carrying on in a broken state.</li>
<li><code>for f in *.log; do gzip "$f"; done</code> loops over files.</li>
</ul>
''' + sources(
    watch('CLh2ACdXNbc', 144, 'The full debugging scenario'),
    watch('CLh2ACdXNbc', 929, 'diff and curl'),
    watch('CLh2ACdXNbc', 1093, 'vim'),
    watch('GzIFoJBVwh8', 3772, 'Shell scripting basics'),
)
},
]
