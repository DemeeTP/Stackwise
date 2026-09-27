from build import watch, sources

NEW_CHAPTERS = [
{
'title': 'Shell scripting',
'html': r'''
<p class="learn-lead">The debugging chapter showed a tiny backup script. This chapter goes properly into bash scripting: how variables and quoting really work, how scripts make decisions and loop, and how to write scripts that stop loudly when something breaks instead of carrying on and doing damage.</p>

<h4>Running a script</h4>
<p>The first line, the <b>shebang</b>, tells Linux which program should run the file. <code>#!/bin/bash</code> points straight at bash; <code>#!/usr/bin/env bash</code> asks <code>env</code> to find bash in your <code>PATH</code>, which also works on systems where bash lives somewhere else (macOS with a newer bash, for example).</p>
<pre><code>$ ./backup.sh              # needs the execute bit and uses the shebang
bash: ./backup.sh: Permission denied
$ chmod +x backup.sh       # fix: make it executable
$ ./backup.sh              # runs in a new bash process
$ bash backup.sh           # also works without +x (bash is the program, the file is its input)
$ source backup.sh         # runs inside YOUR current shell (used for config files, not scripts)</code></pre>
<p>The <code>./</code> is needed because the current folder is not in <code>PATH</code>. Avoid <code>sh backup.sh</code> on Ubuntu: <code>sh</code> is <b>dash</b>, a smaller shell that ignores the shebang and doesn't understand bash features like <code>[[ ]]</code>, so you get errors such as <code>[[: not found</code>.</p>

<h4>Variables and quoting</h4>
<pre><code>name="web-01"                 # no spaces around = (name = x runs a command called "name")
today=$(date +%F)             # command substitution: 2026-09-27
count=$((3 + 4))              # arithmetic: 7
echo "Server $name on $today" # double quotes: variables ARE expanded
echo 'Server $name'           # single quotes: printed literally -&gt; Server $name
echo "${name}-backup.tar.gz"  # braces mark where the name ends
echo "${ENVIRONMENT:-dev}"    # use "dev" if ENVIRONMENT is unset or empty
: "${API_KEY:?API_KEY must be set}"   # stop the script with this message if it's missing</code></pre>
<p><b>Always put variables in double quotes.</b> Unquoted, bash splits the value on spaces and expands wildcards, so a file called <code>my notes.txt</code> becomes two arguments:</p>
<pre><code>file="my notes.txt"
rm $file      # tries to delete "my" and "notes.txt"
rm "$file"    # deletes the one file you meant</code></pre>

<h4>Arguments</h4>
<div class="learn-table-wrap"><table class="learn-table"><thead><tr><th>Variable</th><th>Meaning</th></tr></thead><tbody>
<tr><td><code>$0</code></td><td>the script's own name, as it was called</td></tr>
<tr><td><code>$1</code>, <code>$2</code>…</td><td>the first, second… argument (<code>${10}</code> from ten on)</td></tr>
<tr><td><code>$#</code></td><td>how many arguments were given</td></tr>
<tr><td><code>"$@"</code></td><td>all arguments, each kept as a separate word. Use this form to pass them on or loop over them</td></tr>
<tr><td><code>$?</code></td><td>exit code of the last command</td></tr>
</tbody></table></div>

<h4>Exit codes, <code>&amp;&amp;</code> and <code>||</code></h4>
<p>Every command ends with an exit code: <b>0 means success</b>, 1–255 mean some kind of failure, and each program documents its own codes. <code>grep</code>, for example, returns 0 if it found a match, 1 if it didn't and 2 on an error.</p>
<pre><code>$ ls /nope
ls: cannot access '/nope': No such file or directory
$ echo $?
2
$ mkdir -p /tmp/build &amp;&amp; cd /tmp/build     # &amp;&amp; runs the second only if the first succeeded
$ ping -c1 db-01 || echo "db-01 is down"     # || runs the second only if the first failed</code></pre>
<p>Your own script sets its exit code with <code>exit 0</code> or <code>exit 1</code>. Cron, CI pipelines and monitoring tools look only at this number to decide whether your script worked.</p>

<h4>Conditions: <code>if</code>, <code>[ ]</code> and <code>[[ ]]</code></h4>
<p><code>if</code> runs a command and checks its exit code. <code>[ ... ]</code> (also called <code>test</code>) and bash's improved <code>[[ ... ]]</code> are just commands that succeed or fail. The spaces inside the brackets are required: <code>[$x -gt 3]</code> fails with <code>[5: command not found</code>.</p>
<pre><code>if [[ -f /etc/nginx/nginx.conf ]]; then
  echo "nginx config found"
elif [[ -d /etc/apache2 ]]; then
  echo "looks like apache"
else
  echo "no web server config" &gt;&amp;2
fi

if grep -q "ERROR" app.log; then     # any command works as a condition
  echo "errors in the log"
fi

if (( disk_used &gt;= 90 )); then echo "disk almost full"; fi   # (( )) for numbers</code></pre>
<div class="learn-table-wrap"><table class="learn-table"><thead><tr><th>Test</th><th>True when</th></tr></thead><tbody>
<tr><td><code>-f path</code> / <code>-d path</code> / <code>-e path</code></td><td>is a file / is a directory / exists at all</td></tr>
<tr><td><code>-z "$s"</code> / <code>-n "$s"</code></td><td>string is empty / not empty</td></tr>
<tr><td><code>"$a" == "$b"</code>, <code>!=</code></td><td>strings equal / different</td></tr>
<tr><td><code>-eq -ne -lt -le -gt -ge</code></td><td>number comparisons (<code>&lt;</code> inside <code>[[ ]]</code> compares text, not numbers)</td></tr>
<tr><td><code>[[ $f == *.log ]]</code></td><td>pattern match (only in <code>[[ ]]</code>)</td></tr>
<tr><td><code>! test</code>, <code>&amp;&amp;</code>, <code>||</code></td><td>not, and, or</td></tr>
</tbody></table></div>

<h4>Loops</h4>
<pre><code>for host in web-01 web-02 db-01; do        # over a list of words
  ssh "$host" uptime
done

for f in /var/log/myapp/*.log; do          # over files (quote "$f"!)
  gzip "$f"
done

for i in {1..5}; do echo "attempt $i"; done

while IFS= read -r line; do                # a file line by line
  echo "host: $line"
done &lt; hosts.txt

until curl -fs http://localhost:8080/health &gt; /dev/null; do   # retry until it works
  sleep 2
done</code></pre>
<p><code>IFS= read -r</code> is the safe way to read lines: it keeps leading spaces and backslashes exactly as they are in the file.</p>

<h4>Functions and reading input</h4>
<pre><code>greet() {
  local who="$1"            # local: the variable disappears when the function ends
  echo "hello $who"
}
greet "Demee"

read -rp "Deploy to production? [y/N] " answer
if [[ "$answer" == "y" ]]; then echo "deploying..."; fi
read -rsp "Password: " pw; echo   # -s hides what you type</code></pre>
<p>Arguments inside a function are <code>$1</code>, <code>$2</code>… of that call, not of the script. A function's <code>return</code> sets its exit code (0–255); to hand back text, <code>echo</code> it and capture it with <code>result=$(myfunc)</code>.</p>

<h4>Strict mode: <code>set -euo pipefail</code></h4>
<p>By default bash ignores failures and keeps going. Put this line under the shebang of every serious script:</p>
<ul>
<li><code>-e</code>: exit as soon as a command fails (except inside <code>if</code> conditions and <code>&amp;&amp;</code>/<code>||</code> chains, where failure is expected).</li>
<li><code>-u</code>: using a variable that was never set is an error (<code>unbound variable</code>) instead of silently being empty. That stops <code>rm -rf "$DIR/"</code> turning into <code>rm -rf /</code> because of a typo in the name.</li>
<li><code>-o pipefail</code>: a pipeline fails if <i>any</i> part fails, not just the last. Without it, <code>false | true</code> counts as success.</li>
</ul>
<p><code>trap cleanup EXIT</code> runs a function called <code>cleanup</code> whenever the script ends, even after an error, which is the place to delete temp files.</p>

<h4>A complete example: health check</h4>
<pre><code>#!/usr/bin/env bash
# healthcheck.sh - check free disk space and that some URLs answer
set -euo pipefail

THRESHOLD="${THRESHOLD:-90}"        # override: THRESHOLD=80 ./healthcheck.sh ...
LOG_FILE="${LOG_FILE:-/tmp/healthcheck.log}"
failures=0

log() {
  echo "$(date '+%F %T') $*" | tee -a "$LOG_FILE"
}

check_disk() {
  local mount="$1" used
  used=$(df --output=pcent "$mount" | tail -n 1 | tr -dc '0-9')
  if (( used &gt;= THRESHOLD )); then
    log "FAIL disk $mount is ${used}% full"
    return 1
  fi
  log "ok   disk $mount is ${used}% full"
}

check_url() {
  local url="$1" code=0
  curl -fs -o /dev/null --max-time 5 "$url" || code=$?
  if (( code != 0 )); then
    log "FAIL $url (curl exit code $code)"
    return 1
  fi
  log "ok   $url"
}

if [[ $# -eq 0 ]]; then
  echo "usage: $0 URL [URL...]" &gt;&amp;2
  exit 2
fi

check_disk / || failures=$((failures + 1))
for url in "$@"; do
  check_url "$url" || failures=$((failures + 1))
done

if (( failures &gt; 0 )); then
  log "$failures check(s) failed"
  exit 1
fi
log "all checks passed"</code></pre>
<pre><code>$ chmod +x healthcheck.sh
$ ./healthcheck.sh http://localhost:8080/ http://localhost:9000/health
2026-09-27 10:15:02 ok   disk / is 29% full
2026-09-27 10:15:02 ok   http://localhost:8080/
2026-09-27 10:15:02 FAIL http://localhost:9000/health (curl exit code 7)
2026-09-27 10:15:02 1 check(s) failed
$ echo $?
1</code></pre>
<p><code>curl -f</code> makes HTTP errors (4xx/5xx) count as failures. Its exit code tells you why: 6 = couldn't resolve the host name, 7 = couldn't connect, 22 = the server answered with an HTTP error, 28 = timed out. The next chapter shows how to run this every few minutes with cron.</p>

<h4>Common mistakes</h4>
<ul>
<li><code>name = value</code> gives <code>name: command not found</code>. Remove the spaces around <code>=</code>.</li>
<li><code>((count++))</code> under <code>set -e</code> kills the script when <code>count</code> is 0, because <code>(( ))</code> returns failure when the result is 0. Use <code>count=$((count + 1))</code>.</li>
<li>A script written on Windows has CRLF line endings; bash then reports <code>cannot execute: required file not found</code> (older versions: <code>/bin/bash^M: bad interpreter</code>). Fix with <code>sed -i 's/\r$//' script.sh</code> or <code>dos2unix</code>.</li>
<li>Unquoted <code>$var</code> or <code>$@</code> break on spaces. Quote them.</li>
<li>Install <code>shellcheck</code> (<code>sudo apt install shellcheck</code>) and run <code>shellcheck script.sh</code>: it catches most of these before you run anything.</li>
</ul>
''' + sources(
    watch('GzIFoJBVwh8', 3772, 'Shell scripting basics'),
)
},
{
'title': 'Scheduling jobs & reading logs',
'html': r'''
<p class="learn-lead">A server does a lot of work when nobody is logged in: backups at night, cleanup every hour, health checks every few minutes. You schedule that work with cron or systemd timers, and you find out whether it worked by reading logs.</p>

<h4>The crontab format</h4>
<p>Each user has a <b>crontab</b>, a list of jobs. Every line is five time fields followed by the command to run:</p>
<div class="learn-table-wrap"><table class="learn-table"><thead><tr><th>Field</th><th>Allowed values</th></tr></thead><tbody>
<tr><td>minute</td><td>0–59</td></tr>
<tr><td>hour</td><td>0–23</td></tr>
<tr><td>day of month</td><td>1–31</td></tr>
<tr><td>month</td><td>1–12 (or <code>jan</code>–<code>dec</code>)</td></tr>
<tr><td>day of week</td><td>0–7, where 0 and 7 are both Sunday (or <code>sun</code>–<code>sat</code>)</td></tr>
</tbody></table></div>
<p>In each field <code>*</code> means every value, <code>1,15</code> is a list, <code>1-5</code> a range and <code>*/10</code> a step ("every 10th").</p>
<pre><code>*/5 * * * *    every 5 minutes
0 * * * *      at the start of every hour
30 2 * * *     every day at 02:30
0 9 * * 1-5    09:00 Monday to Friday
0 0 1 * *      midnight on the 1st of every month
0 */6 * * *    every 6 hours (00:00, 06:00, 12:00, 18:00)
@reboot        once, when cron starts after a boot
@daily         same as 0 0 * * *   (also @hourly, @weekly, @monthly)</code></pre>
<p>Times are in the server's time zone (check with <code>timedatectl</code>), which on cloud servers is often UTC. One oddity: if you restrict <i>both</i> day of month and day of week, the job runs when <i>either</i> matches, so <code>0 0 13 * 5</code> means every 13th and also every Friday.</p>

<h4>Editing crontabs</h4>
<pre><code>$ crontab -e          # edit your jobs (opens an editor, installs on save)
$ crontab -l          # list your jobs
$ sudo crontab -u deploy -l   # another user's jobs
$ crontab -r          # DELETES your whole crontab without asking. Careful: -r is next to -e</code></pre>
<p>There are also system-wide places: <code>/etc/crontab</code> and files in <code>/etc/cron.d/</code> have an extra field for the <b>user</b> to run as (<code>0 3 * * * root /usr/local/bin/backup</code>). Scripts dropped into <code>/etc/cron.daily/</code>, <code>cron.hourly</code>, <code>cron.weekly</code> or <code>cron.monthly</code> run on that schedule with no time fields at all, but on Debian and Ubuntu their file names may only contain letters, digits, <code>-</code> and <code>_</code>: <b>a file called <code>backup.sh</code> there is silently skipped</b>.</p>

<h4>Cron's environment: why jobs work in the terminal but not in cron</h4>
<p>Cron does not load your <code>~/.bashrc</code> or <code>~/.profile</code>. Jobs run with a tiny environment:</p>
<ul>
<li><code>PATH</code> is only <code>/usr/bin:/bin</code>, so anything in <code>/usr/local/bin</code>, <code>~/.local/bin</code> or a virtual environment is "not found". Use full paths, or set <code>PATH=...</code> on a line at the top of the crontab.</li>
<li>The shell is <code>/bin/sh</code> (dash on Ubuntu), not bash. Put bash syntax in a script with a bash shebang and call the script.</li>
<li>Your exported variables (API keys and so on) don't exist. Set them in the crontab, or have the script load them from a file.</li>
<li>The working directory is your home folder, so relative paths in the script point there. Use absolute paths or <code>cd</code> first.</li>
<li><code>%</code> is special in a crontab line (it means "newline"). <code>date +%F</code> must be written <code>date +\%F</code>.</li>
</ul>
<p><b>Output</b> of a job is emailed to you, but only if the server has a mail program; on a typical Ubuntu server it isn't installed and the output is thrown away. Always redirect it to a log file so you can see what happened:</p>
<pre><code>PATH=/usr/local/bin:/usr/bin:/bin
MAILTO=""

# every 5 minutes, keep both output and errors
*/5 * * * * /home/demee/bin/healthcheck.sh https://demee.cc &gt;&gt; /home/demee/logs/health.log 2&gt;&amp;1

# nightly backup; flock -n skips this run if the previous one is still going
0 3 * * * flock -n /tmp/backup.lock /home/demee/bin/backup.sh /srv/app &gt;&gt; /home/demee/logs/backup.log 2&gt;&amp;1</code></pre>
<p>To check whether cron ran a job at all, look for its <code>CMD</code> lines: <code>journalctl -u cron --since today</code> or <code>grep CRON /var/log/syslog</code>.</p>

<h4>systemd timers, briefly</h4>
<p>A <b>timer</b> is systemd's alternative to cron. You write two small unit files: a <code>.service</code> that says what to run and a <code>.timer</code> that says when.</p>
<pre><code># /etc/systemd/system/backup.service
[Unit]
Description=Nightly backup

[Service]
Type=oneshot
User=demee
ExecStart=/home/demee/bin/backup.sh /srv/app

# /etc/systemd/system/backup.timer
[Unit]
Description=Run backup every night

[Timer]
OnCalendar=*-*-* 03:00:00
Persistent=true

[Install]
WantedBy=timers.target

$ sudo systemctl daemon-reload
$ sudo systemctl enable --now backup.timer
$ systemctl list-timers                    # all timers, with next and last run
$ systemd-analyze calendar "Mon..Fri *-*-* 09:00"   # check an OnCalendar expression</code></pre>
<p>Compared with cron, the output lands in the journal automatically (<code>journalctl -u backup</code>), <code>Persistent=true</code> runs a missed job after the machine was off, and <code>systemctl start backup.service</code> runs it on demand for testing. Ubuntu itself uses timers for jobs like log rotation.</p>

<h4>Reading logs with journalctl</h4>
<p>systemd collects the output of every service, plus kernel and system messages, in the <b>journal</b>. <code>journalctl</code> reads it; newest entries are at the bottom.</p>
<pre><code>$ journalctl -u nginx                  # one service (-u = unit)
$ journalctl -u nginx -n 50            # just the last 50 lines
$ journalctl -u nginx -f               # follow live, like tail -f
$ journalctl -u nginx --since "1 hour ago"
$ journalctl --since "2026-09-27 09:00" --until "2026-09-27 10:00"
$ journalctl -p err -b                 # errors and worse, since this boot
$ journalctl -u myapp -g "timeout"     # only lines matching a pattern
$ journalctl -k                        # kernel messages (disks, out-of-memory kills)
$ journalctl --disk-usage              # how much space the journal uses
$ sudo journalctl --vacuum-time=14d    # delete journal data older than 14 days</code></pre>
<p>Priorities from most to least severe: <code>emerg</code> (0), <code>alert</code>, <code>crit</code>, <code>err</code>, <code>warning</code>, <code>notice</code>, <code>info</code>, <code>debug</code> (7). <code>-p warning</code> shows warning <i>and everything more severe</i>. If you only see your own messages, use <code>sudo</code> or join the <code>adm</code> or <code>systemd-journal</code> group.</p>

<h4>Classic log files in <code>/var/log</code></h4>
<div class="learn-table-wrap"><table class="learn-table"><thead><tr><th>File</th><th>What's in it</th></tr></thead><tbody>
<tr><td><code>/var/log/syslog</code></td><td>general system messages (Debian/Ubuntu; <code>/var/log/messages</code> on Red Hat family)</td></tr>
<tr><td><code>/var/log/auth.log</code></td><td>logins, SSH, <code>sudo</code> use (<code>/var/log/secure</code> on Red Hat family)</td></tr>
<tr><td><code>/var/log/kern.log</code></td><td>kernel messages</td></tr>
<tr><td><code>/var/log/apt/history.log</code>, <code>dpkg.log</code></td><td>what was installed or upgraded, and when</td></tr>
<tr><td><code>/var/log/nginx/access.log</code>, <code>error.log</code></td><td>each web request, and web server errors</td></tr>
</tbody></table></div>
<pre><code>$ sudo tail -f /var/log/auth.log                  # watch logins live
$ sudo grep "Failed password" /var/log/auth.log | tail
$ ls /var/log/syslog*
/var/log/syslog  /var/log/syslog.1  /var/log/syslog.2.gz  ...
$ zgrep -i "error" /var/log/syslog.2.gz           # grep inside a compressed old log
$ zless /var/log/syslog.2.gz</code></pre>

<h4>logrotate: stopping logs from filling the disk</h4>
<p>Those <code>.1</code> and <code>.gz</code> files come from <b>logrotate</b>, which runs once a day (on Ubuntu via <code>logrotate.timer</code>). It renames the current log, starts a fresh one, compresses old ones and deletes the oldest. Packages put their rules in <code>/etc/logrotate.d/</code>; add one for your own app:</p>
<pre><code># /etc/logrotate.d/myapp
/var/log/myapp/*.log {
    daily
    rotate 14
    compress
    delaycompress
    missingok
    notifempty
    copytruncate
}

$ sudo logrotate -d /etc/logrotate.d/myapp   # dry run: show what would happen
$ sudo logrotate -f /etc/logrotate.d/myapp   # force a rotation now to test</code></pre>
<ul>
<li><code>daily</code>: rotate every day (or <code>weekly</code>, <code>monthly</code>, <code>size 100M</code>).</li>
<li><code>rotate 14</code>: keep 14 old files and delete anything older.</li>
<li><code>compress</code> gzips old files; <code>delaycompress</code> leaves the newest old one (<code>.1</code>) uncompressed for one more round.</li>
<li><code>missingok</code>: no error if the log doesn't exist; <code>notifempty</code>: don't rotate an empty file.</li>
<li><code>copytruncate</code>: copy the log, then empty the original, for apps that keep the file open.</li>
</ul>
<p>Comments in logrotate files must be on their own line: <code>rotate 14  # keep two weeks</code> is an error ("bad rotation count"). <code>copytruncate</code> is the simple choice when the app can't be told to reopen its log file; a few lines written during the copy can be lost. The alternative is <code>create</code> plus a <code>postrotate</code> script that tells the app to reopen its log. If logrotate complains that a directory has "insecure permissions", add a line like <code>su myapp myapp</code> to the rule so it knows which user to rotate as.</p>
''' + ''
},
{
'title': 'Environment & shell setup',
'html': r'''
<p class="learn-lead">Why does a command work in one terminal but not another, or on your laptop but not in cron or with <code>sudo</code>? Almost always the answer is the environment: which variables are set, what <code>PATH</code> contains, and which startup files your shell read. This chapter explains all three, plus the aliases and shortcuts that make the shell pleasant to use.</p>

<h4>Shell variables vs environment variables</h4>
<p>A plain assignment creates a <b>shell variable</b>: only the current shell can see it. <code>export</code> turns it into an <b>environment variable</b>, which is copied into every program the shell starts from then on.</p>
<pre><code>$ GREETING=hello
$ bash -c 'echo "child sees: [$GREETING]"'
child sees: []
$ export GREETING
$ bash -c 'echo "child sees: [$GREETING]"'
child sees: [hello]
$ declare -p GREETING          # -x means exported
declare -x GREETING="hello"
$ unset GREETING               # remove it again</code></pre>
<p>Two more rules explain a lot of confusion:</p>
<ul>
<li><code>DEBUG=1 ./app.sh</code> sets the variable <b>for that one command only</b>, without changing your shell.</li>
<li>The copy only goes downwards. A child process can never change its parent's variables, which is why a script that runs <code>export</code> or <code>cd</code> has no effect on your terminal after it finishes. To change the current shell, you <b>source</b> the file instead (see below).</li>
</ul>

<h4>Seeing the environment</h4>
<pre><code>$ printenv PATH               # one variable
$ printenv | sort | less      # all exported variables
$ env | grep -i proxy         # env with no arguments also lists them
$ env -i bash --norc          # a shell with an (almost) empty environment, for testing
$ set | less                  # shell variables AND functions too, not just exported ones</code></pre>
<p>Variables you'll meet constantly: <code>HOME</code> (your home folder), <code>USER</code>, <code>PWD</code> (current folder), <code>SHELL</code> (your login shell), <code>EDITOR</code> (used by <code>crontab -e</code> and <code>git commit</code>), <code>LANG</code> (language and character encoding) and <code>PATH</code>.</p>

<h4>PATH and how a command is found</h4>
<p>When you type <code>python3</code>, bash checks in this order: is it an <b>alias</b>? a shell <b>keyword</b> (<code>if</code>, <code>for</code>)? a <b>function</b>? a <b>builtin</b> (<code>cd</code>, <code>echo</code>, <code>export</code>)? Only then does it search the folders in <code>PATH</code> from left to right and run the <b>first</b> match. If nothing matches: <code>command not found</code>.</p>
<pre><code>$ echo "$PATH"
/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
$ type ls
ls is aliased to `ls --color=auto'
$ type cd
cd is a shell builtin
$ type python3
python3 is /usr/bin/python3
$ type -a python3        # every match, in PATH order
$ which python3          # searches PATH only
/usr/bin/python3
$ which cd               # prints nothing: cd isn't a file, it's built into bash
$ command -v docker      # script-friendly "is it installed?" check</code></pre>
<p>Prefer <code>type</code> when debugging "why is the wrong version running?", because it also sees aliases and functions that <code>which</code> can't. Because the first match wins, the order matters: to use your own tools ahead of the system's, add their folder to the <b>front</b>:</p>
<pre><code>export PATH="$HOME/.local/bin:$PATH"    # prepend, keep everything that was there</code></pre>
<div class="learn-callout warn">Writing <code>export PATH=~/bin</code> (without <code>:$PATH</code>) replaces the whole list, and suddenly even <code>ls</code> is "command not found". Just open a new terminal, or run <code>export PATH=/usr/local/bin:/usr/bin:/bin</code> to get going again, then fix the line in your startup file.</div>
<p>Bash also remembers where it found each command. If you install a new version in a different folder and the old one still runs, <code>hash -r</code> clears that memory. And note that <code>sudo</code> resets most variables and uses its own fixed <code>PATH</code> (<code>secure_path</code> in <code>/etc/sudoers</code>), so tools in <code>~/.local/bin</code> are "not found" under <code>sudo</code> unless you give the full path.</p>

<h4>Startup files: <code>~/.bashrc</code> vs <code>~/.profile</code></h4>
<p>Which files bash reads depends on how it was started:</p>
<div class="learn-table-wrap"><table class="learn-table"><thead><tr><th>File</th><th>Read by</th><th>Put here</th></tr></thead><tbody>
<tr><td><code>~/.profile</code></td><td><b>login</b> shells: SSH sessions and console logins (Ubuntu's graphical login reads it too)</td><td>environment variables and <code>PATH</code> changes</td></tr>
<tr><td><code>~/.bashrc</code></td><td>every <b>interactive</b> bash that isn't a login shell, like a new terminal window on a desktop</td><td>aliases, functions, prompt, history settings</td></tr>
<tr><td><code>/etc/profile</code>, <code>/etc/bash.bashrc</code></td><td>the system-wide versions, read before yours</td><td>settings for all users (needs sudo)</td></tr>
</tbody></table></div>
<p>On Ubuntu the default <code>~/.profile</code> also sources <code>~/.bashrc</code>, so SSH logins get your aliases too, and it already adds <code>~/bin</code> and <code>~/.local/bin</code> to <code>PATH</code> if those folders exist. Scripts (non-interactive shells) read <b>neither</b> file, and Ubuntu's <code>~/.bashrc</code> stops at its first lines when the shell isn't interactive.</p>
<div class="learn-callout">If a <code>~/.bash_profile</code> exists, login shells read it <b>instead of</b> <code>~/.profile</code>. Creating one "to add a PATH line" silently disables everything in <code>~/.profile</code>. On macOS the default shell is zsh, whose files are <code>~/.zprofile</code> and <code>~/.zshrc</code>.</div>

<h4>Sourcing: apply changes now</h4>
<p>Editing <code>~/.bashrc</code> changes nothing in terminals that are already open, because they read it when they started. Re-read it in the current shell with <code>source</code> (or its short form, a dot):</p>
<pre><code>$ source ~/.bashrc
$ . ~/.bashrc            # exactly the same thing</code></pre>
<p>Running <code>bash ~/.bashrc</code> or <code>./file</code> would execute it in a child process, which then exits and takes its settings with it.</p>

<h4>Aliases and small functions</h4>
<pre><code>alias ll='ls -alF'                       # Ubuntu's .bashrc already defines ll, la and l
alias k='kubectl'
alias gs='git status'
alias ports='sudo ss -tulpn'

mkcd() { mkdir -p "$1" &amp;&amp; cd "$1"; }     # functions can take arguments

$ alias                  # list all aliases
$ unalias k              # remove one
$ \ls                    # run the real ls, skipping the alias</code></pre>
<p>Put them in <code>~/.bashrc</code>, or in <code>~/.bash_aliases</code>, which Ubuntu's <code>.bashrc</code> loads automatically if it exists. Aliases are not expanded in scripts, so use full commands (or functions) there.</p>

<h4><code>.env</code> files</h4>
<p>Apps usually read secrets and settings from environment variables, and a <code>.env</code> file is a simple list of them kept next to a project:</p>
<pre><code># .env
DB_HOST=localhost
DB_PORT=5432
API_KEY=change-me</code></pre>
<p>Docker Compose reads a <code>.env</code> file in the project folder automatically, Python has <code>python-dotenv</code>, Node has <code>dotenv</code>, and systemd services can load one with <code>EnvironmentFile=</code>. To load one into your current shell:</p>
<pre><code>$ set -a            # auto-export every variable assigned from now on
$ source .env
$ set +a            # back to normal
$ echo "$DB_HOST"
localhost</code></pre>
<div class="learn-callout warn">A <code>.env</code> file usually contains secrets: add it to <code>.gitignore</code>, give it <code>chmod 600</code>, and commit a <code>.env.example</code> with dummy values instead so others know which variables exist.</div>

<h4>History tricks and shortcuts</h4>
<pre><code>$ history 20         # last 20 commands, numbered
$ !42                # rerun command number 42
$ !!                 # rerun the last command (sudo !! = again, with sudo)
$ vim /etc/nginx/nginx.conf
$ sudo nginx -t -c !$      # !$ = last argument of the previous command</code></pre>
<p>Ubuntu's <code>.bashrc</code> sets <code>HISTCONTROL=ignoreboth</code>, which skips duplicate lines and any command that starts with a <b>space</b>. Typing a space first is a handy way to keep a command with a password in it out of <code>~/.bash_history</code>.</p>
<div class="learn-table-wrap"><table class="learn-table"><thead><tr><th>Keys</th><th>Does</th></tr></thead><tbody>
<tr><td>Ctrl+R</td><td>search history backwards as you type; Ctrl+R again for older matches, Enter runs it, Ctrl+G cancels</td></tr>
<tr><td>Tab / Tab Tab</td><td>complete a command or path / list the possibilities</td></tr>
<tr><td>Ctrl+A / Ctrl+E</td><td>jump to start / end of the line</td></tr>
<tr><td>Ctrl+W / Ctrl+U / Ctrl+K</td><td>delete the previous word / everything before the cursor / everything after it</td></tr>
<tr><td>Ctrl+Y</td><td>paste back what the last delete removed</td></tr>
<tr><td>Alt+.</td><td>insert the last argument of the previous command</td></tr>
<tr><td>Ctrl+L</td><td>clear the screen</td></tr>
<tr><td>Ctrl+C / Ctrl+D</td><td>cancel the current command / log out (on an empty line)</td></tr>
</tbody></table></div>
<p><code>cd -</code> jumps back to the previous folder, which pairs nicely with all of the above.</p>
''' + sources(
    watch('lCq4mYQL0WY', 2520, 'history command'),
    watch('lCq4mYQL0WY', 2770, 'Checking where a file or package lives'),
    watch('7aRjGIhwyQM', 1491, 'Environment setup for the app'),
)
},
]
