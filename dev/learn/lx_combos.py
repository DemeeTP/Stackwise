# Command combinations: workflows that use several commands together. Format: see linux_path.py.
# lab=True: the command block runs in a fresh practice lab and its output is recorded (lx_lab_outputs.json).
COMBOS = [
dict(
    id='search-app-logs', title='Searching application logs', stage=5, level='beginner',
    cmd='grep -i "error" logs/app.log | tail -n 5', lab=True,
    problem="""Something failed and you want the most recent errors from a log that has thousands of lines, without scrolling through all of it. (On a server the file is something like `/var/log/app/application.log`; here it's the lab's `logs/app.log`.)""",
    why="""`grep` is good at finding matching lines, `tail` is good at keeping the last ones. Because logs are written oldest-first, "matching lines, then the last N" means "the latest N errors".""",
    steps=[('grep', 'Read the file line by line and print the lines that match the pattern.'),
           ('-i', 'Ignore case, so ERROR, Error and error all match. Apps aren\'t consistent about it.'),
           ('"error"', 'The pattern. Quoted so the shell passes it to grep unchanged (it matters once patterns contain spaces or special characters).'),
           ('logs/app.log', 'The file to search. A relative path, read from the folder you\'re in (the lab root).'),
           ('|', 'A pipe: the output of `grep` becomes the input of `tail`. Nothing is written to disk.'),
           ('tail -n 5', 'Keep only the last 5 lines of what came through the pipe. Use 20 or 50 on a real server.')],
    flow="""`app.log` (28 lines) → `grep -i "error"` (8 matching lines, oldest first) → `tail -n 5` (the 5 newest of those) → your screen.""",
    outNote="""The last two lines are the most recent problems: the database ran out of connections, then an order request failed with 500. Notice line 3: "recovered from error" is an INFO line that matched only because of `-i`, a reminder to read what you match.""",
    alts=["""`grep -in "error" logs/app.log | tail -n 5` adds line numbers, so you can open the file at that spot (`less +23 logs/app.log`).""",
          """`grep -E "ERROR|FATAL" logs/app.log | tail -n 20` matches the level exactly (case-sensitive) and avoids INFO lines that merely mention errors.""",
          """For services that log to the journal: `journalctl -u app -p err -n 20 --no-pager`.""",
          """For rotated logs: `zgrep -i error /var/log/app/app.log*.gz`."""],
    mistakes=[("""Nothing found because of case.""", """Without `-i`, `error` doesn't match `ERROR`."""),
              ("""Using `head` instead of `tail`.""", """`head` gives the OLDEST matches, which are usually not the ones you care about."""),
              ("""`Permission denied` on `/var/log/...`.""", """Use `sudo grep ...`, or join the `adm` group (Debian/Ubuntu) to read logs.""")],
    scen="""Users report checkout errors. You SSH in, run `grep -i error /var/log/shop/app.log | tail -n 20`, and see the database "too many connections" error that started at 09:40, which points you at the connection pool, not the checkout code.""",
    avoid="""Not for logs bigger than a few GB that you search repeatedly (it rereads everything each time; use a log platform like Loki or Elasticsearch), and not for structured JSON logs where `jq` gives exact field matches. On busy servers prefer a narrower pattern so you don't read huge files for little gain.""",
    cmds=['grep', 'tail'],
),
dict(
    id='find-large-files', title='Finding large files', stage=7, level='beginner',
    cmd='find logs -type f -size +100M', lab=True,
    problem="""A disk is filling up and you want to know which individual files are huge. On a server: `find /var/log -type f -size +100M`.""",
    why="""`find` walks every folder under the start point and tests each file, so you don't need to know where the big file is. Combining `-type f` and `-size` narrows it to exactly what you want.""",
    steps=[('find', 'Walk a folder tree.'), ('logs', 'Where to start (on a server, `/var/log` or `/var`). Only this folder and below are searched.'),
           ('-type f', 'Only regular files, not folders or links.'), ('-size +100M', 'Bigger than 100 MiB. `+` means "more than"; `M` is mebibytes (`k` and `G` also work).'),
           ('(default action)', 'Print each matching path.')],
    flow="""`find` visits every entry under `logs/` → keeps files → keeps those over 100M → prints their paths.""",
    outNote="""One file matches: the 120M debug log. (It's a sparse file, so it uses almost no real disk; on a real server a 120M log really is 120M.)""",
    alts=["""With sizes, biggest first: `sudo find /var -xdev -type f -size +100M -exec du -h {} + | sort -rh | head`. `-xdev` stays on one filesystem.""",
          """Folder totals instead of single files: `sudo du -xh --max-depth=1 /var | sort -rh | head`.""",
          """Interactive: `ncdu /var` (install `ncdu`) lets you browse sizes and is great for exploring."""],
    mistakes=[("""Pages of "Permission denied".""", """Add `sudo`, or hide errors with `2>/dev/null` (but remember you're then missing folders)."""),
              ("""Searching from `/`.""", """It includes `/proc` and every mounted disk and takes ages. Start at the full mount point and add `-xdev`."""),
              ("""Deleting the big file and the space doesn't come back.""", """A process still has it open. Check `sudo lsof +L1`.""")],
    scen="""Monitoring alerts at 92% on `/`. `df -h` confirms `/`, `find /var -xdev -type f -size +500M` lists a 9 GB `debug.log` that someone left at DEBUG level. You empty it with `truncate -s 0`, set the level back, and add a logrotate rule.""",
    avoid="""On huge filesystems with millions of files, a full `find` adds real disk load during an incident; target the likely folder first. On network mounts (NFS) it can be very slow.""",
    cmds=['find', 'du', 'sort', 'lsof'],
),
dict(
    id='follow-logs', title='Monitoring logs in real time', stage=4, level='beginner',
    cmd='sudo tail -F /var/log/syslog\n# only the interesting lines, as they arrive:\nsudo tail -F /var/log/syslog | grep --line-buffered -iE "error|fail"',
    out="""Oct  1 10:05:12 web-01 systemd[1]: app.service: Main process exited, code=exited, status=1/FAILURE
Oct  1 10:05:12 web-01 systemd[1]: app.service: Failed with result 'exit-code'.
(keeps waiting for new lines until you press Ctrl+C)""",
    outNote="""Illustrative. New lines appear the moment they are written, which is exactly what you want while you reproduce a problem.""",
    problem="""You want to watch what a system or app logs right now, while you restart a service or click through the site, instead of searching afterwards.""",
    why="""`tail -F` keeps the file open and prints new lines as they're written; piping into `grep` filters the stream live. Together they turn a noisy log into a focused live feed.""",
    steps=[('sudo', 'System logs are readable by root and (on Debian/Ubuntu) the `adm` group.'), ('tail -F', 'Follow the file by name: keep printing new lines, and keep working when log rotation replaces the file (`-f` would silently stop).'),
           ('/var/log/syslog', 'The main system log on Debian/Ubuntu. On RHEL/Fedora it\'s `/var/log/messages`, and many services log only to the journal.'),
           ('| grep', 'Filter the live stream.'), ('--line-buffered', 'Make grep print each match immediately. Without it, grep in a pipeline may hold output in a buffer and you see nothing for a while.'),
           ('-iE "error|fail"', 'Case-insensitive, extended regex: lines containing error OR fail.')],
    flow="""The service writes a line → the file grows → `tail -F` notices and prints it → `grep` lets it through only if it matches → your screen.""",
    alts=["""For systemd services: `journalctl -u nginx -f` (or `-f -p err` for errors only). This works even when there's no log file at all.""",
          """Inside `less`: `less +F file`, press Ctrl+C to stop following and search, `F` to follow again.""",
          """Several files at once: `tail -F /var/log/nginx/access.log /var/log/nginx/error.log`."""],
    mistakes=[("""Nothing appears with `tail -f | grep | grep`.""", """Buffering. Add `--line-buffered` to every grep except the last."""),
              ("""Following stops after the nightly rotation.""", """Use `-F`, not `-f`."""),
              ("""Watching a file the service doesn't write to.""", """Check where it really logs: `systemctl cat app`, its config, or `sudo lsof -p PID | grep log`.""")],
    scen="""You deploy a fix and keep `sudo journalctl -u app -f` open in one terminal while running the failing request with `curl` in another; the stack trace shows up immediately, with the exact time.""",
    avoid="""Not a monitoring system: nobody watches your terminal at 3 a.m. For alerts use proper log monitoring. Avoid leaving `tail -f` running for days on shared servers.""",
    cmds=['tail', 'grep', 'journalctl', 'less'],
),
dict(
    id='port-owner', title='Finding the process using a port', stage=6, level='beginner',
    cmd='sudo ss -ltnp\n# just one port:\nsudo ss -ltnp \'sport = :80\'\n# then look at that process:\nps -o pid,user,etime,cmd -p 812',
    out="""State  Recv-Q Send-Q Local Address:Port Peer Address:Port Process
LISTEN 0      511          0.0.0.0:80        0.0.0.0:*     users:(("apache2",pid=812,fd=4))
    PID USER         ELAPSED CMD
    812 root      2-03:10:44 /usr/sbin/apache2 -k start""",
    outNote="""Illustrative. Apache, started two days ago, holds port 80, which is why nginx can't bind to it.""",
    problem="""A service won't start because "Address already in use", or you need to know what is listening on a port before opening it in the firewall.""",
    why="""`ss` knows every socket and, with `-p` and root, which process owns it. `ps` then tells you what that process is, who runs it and since when, so you can decide how to stop it properly.""",
    steps=[('sudo', 'Needed to see processes of other users (most services).'), ('ss', 'Socket statistics.'), ('-l', 'Only listening sockets.'), ('-t', 'Only TCP. Add `-u` for UDP.'),
           ('-n', 'Numeric ports and addresses: `:80`, not `:http`.'), ('-p', 'Show the owning process name, PID and file descriptor.'),
           ("'sport = :80'", 'A filter: source (local) port 80. Quoted because it contains spaces.'), ('ps -o ... -p 812', 'Columns PID, user, elapsed time and full command for that PID.')],
    flow="""Kernel socket table → `ss` filters to listening TCP on port 80 → shows PID 812 → `ps` looks up PID 812 in the process table.""",
    alts=["""`sudo lsof -nP -i :80` gives the same answer from the process side.""",
          """`sudo fuser -v 80/tcp` (package psmisc) is short and also shows the user.""",
          """Old servers: `sudo netstat -tlnp` (package net-tools)."""],
    mistakes=[("""No process column.""", """You forgot `sudo` or `-p`."""),
              ("""Killing the PID right away.""", """If it's a service, stop it with `systemctl stop apache2` (and `disable` it if it shouldn't come back), or systemd may restart it."""),
              ("""Port free but the app still fails to bind.""", """It may try a privileged port (<1024) as a normal user, or SELinux blocks it (`ausearch -m avc` on RHEL).""")],
    scen="""After installing nginx on a server that used to run Apache, `systemctl status nginx` shows "bind() to 0.0.0.0:80 failed (98: Address already in use)". `sudo ss -ltnp 'sport = :80'` shows apache2; `sudo systemctl disable --now apache2` and then `sudo systemctl restart nginx` fixes it.""",
    avoid="""Inside a container `ss` may be missing and only shows the container's own sockets. On a Kubernetes node, ports used by pods often aren't bound on the host at all (they're in the pod's network namespace).""",
    cmds=['ss', 'ps', 'lsof', 'systemctl', 'netstat'],
),
dict(
    id='service-and-logs', title='Checking a service and its logs', stage=4, level='beginner',
    cmd='systemctl status nginx\njournalctl -u nginx -n 50 --no-pager',
    out="""× nginx.service - A high performance web server and a reverse proxy server
     Loaded: loaded (/usr/lib/systemd/system/nginx.service; enabled; preset: enabled)
     Active: failed (Result: exit-code) since Wed 2026-10-01 10:05:12 UTC; 8s ago
    Process: 4321 ExecStartPre=/usr/sbin/nginx -t -q -g daemon on; master_process on; (code=exited, status=1/FAILURE)

Oct 01 10:05:12 web-01 nginx[4321]: nginx: [emerg] unknown directive "proxy_pas" in /etc/nginx/sites-enabled/shop:7
Oct 01 10:05:12 web-01 nginx[4321]: nginx: configuration file /etc/nginx/nginx.conf test failed
Oct 01 10:05:12 web-01 systemd[1]: nginx.service: Control process exited, code=exited, status=1/FAILURE
Oct 01 10:05:12 web-01 systemd[1]: nginx.service: Failed with result 'exit-code'.""",
    outNote="""Illustrative. `status` says WHAT happened (failed, exit code 1, during the config test); the journal says WHY (a typo, `proxy_pas`, on line 7 of the shop site config).""",
    problem="""A service is down or misbehaving and you need to know its state and the reason, fast.""",
    why="""`systemctl status` gives the summary (state, PID, when it changed, last few lines). `journalctl -u` gives the full recent history for that unit only. One tells you where you are, the other how you got there.""",
    steps=[('systemctl status nginx', 'State of the unit: `active (running)`, `failed`, `activating (auto-restart)` (crash loop); whether it\'s enabled at boot; main PID; the last log lines. No sudo needed to read it.'),
           ('journalctl', 'Read the systemd journal.'), ('-u nginx', 'Only messages from the nginx unit.'), ('-n 50', 'The last 50 lines.'),
           ('--no-pager', 'Print directly instead of opening `less`, so the output stays in your terminal (and can be piped or pasted).')],
    flow="""systemd tracks the unit's state and captures everything it prints → `status` reads the state plus a few lines → `journalctl -u` reads the full captured output for that unit.""",
    alts=["""`journalctl -u nginx --since "10 min ago"` for a time window; `-f` to follow while you restart.""",
          """`systemctl list-units --failed` to see every failed unit first.""",
          """For nginx specifically, `sudo nginx -t` tests the config and names the file and line, and `/var/log/nginx/error.log` has runtime errors."""],
    mistakes=[("""Only reading `status`.""", """Its few log lines are often cut off. Read the journal."""),
              ("""Restarting again and again.""", """If it fails on start, it will fail again. Read the error, fix the cause, test the config, then start."""),
              ("""Looking at the wrong service name.""", """`ssh` vs `sshd`, `apache2` vs `httpd`: `systemctl list-units --type=service | grep -i name`.""")],
    scen="""After someone edited the site config, nginx is down. `status` shows it failed in `ExecStartPre` (the config test); the journal names the typo and line; you fix it, run `sudo nginx -t`, then `sudo systemctl start nginx`.""",
    avoid="""Doesn't apply to containers without systemd (use `docker logs` / `kubectl logs`) or to apps that write only to their own files (then read those). On systems where the journal isn't persistent, history before the last reboot is gone.""",
    cmds=['systemctl', 'journalctl'],
),
dict(
    id='disk-usage', title='Inspecting disk usage', stage=7, level='beginner',
    cmd='df -h\nsudo du -sh /var/log\nsudo du -xh --max-depth=1 /var | sort -rh | head -n 5',
    out="""Filesystem      Size  Used Avail Use% Mounted on
/dev/root        30G   28G  1.6G  95% /
/dev/nvme1n1     98G   41G   53G  44% /data
2.4G	/var/log
7.9G	/var
5.1G	/var/lib
2.4G	/var/log
310M	/var/cache
12M	/var/backups""",
    outNote="""Illustrative. `/` is 95% full; `/var/lib` is the biggest part of `/var`, so that's the next folder to drill into (often Docker images or a database).""",
    problem="""A disk is (nearly) full. You need to know which filesystem, then which folder, then which files.""",
    why="""`df` works on whole filesystems (fast, from the kernel's counters); `du` adds up actual files (slower, walks folders). Start wide with `df`, then go deep with `du`, one level at a time.""",
    steps=[('df -h', 'Every mounted filesystem with human-readable sizes. Find the one at a high Use%.'), ('du -sh /var/log', 'Total size of one folder (`-s` summary, `-h` human).'),
           ('du -xh --max-depth=1 /var', 'Size of each folder directly under /var, staying on the same filesystem (`-x`).'), ('| sort -rh', 'Sort by human sizes, biggest first (`-h` understands K/M/G, `-r` reverses).'),
           ('| head -n 5', 'The top five. The first line is the total of /var itself.'), ('sudo', 'Without it, folders you can\'t read are skipped and totals are too small.')],
    flow="""`df` (which filesystem?) → `du --max-depth=1` (which folder?) → repeat on the biggest folder → `find -size` or `ls -lhS` (which files?).""",
    alts=["""`df -i` for inodes: "No space left" with free space means you ran out of inodes (millions of small files).""",
          """`ncdu -x /` for an interactive, browsable view (needs installing).""",
          """Docker: `docker system df`. The journal: `journalctl --disk-usage`."""],
    mistakes=[("""`du` total doesn't explain what `df` shows.""", """Deleted files held open by a process: `sudo lsof +L1`. Or files hidden under a mount point."""),
              ("""Deleting random big files.""", """Know what they are first. Database files, Docker layers and active logs need their own cleanup tools."""),
              ("""Running `du -sh /*` from the root.""", """Crosses into `/proc` and other disks. Use `-x` and start at the full mount point.""")],
    scen="""`/` at 95%. `du` shows `/var/lib/docker` at 18 GB: old images from every deploy. `docker image prune -a` (after checking nothing running needs them) frees 14 GB, and a weekly prune job keeps it in check.""",
    avoid="""`du` over network filesystems or huge trees on a struggling server adds IO load; target the suspected folder. In containers, `df` shows the host's disks, which is rarely what you want.""",
    cmds=['df', 'du', 'sort', 'head', 'lsof'],
),
dict(
    id='find-then-grep', title='Finding files and searching their contents', stage=5, level='intermediate',
    cmd='find . -type f -name "*.log" -exec grep -nH "error" {} +', lab=True,
    problem="""You want to search for text, but only inside certain files (all `.log` files under a folder tree), and see exactly which file and line matched.""",
    why="""`find` is good at choosing files by name, type, age or size; `grep` is good at searching inside them. `-exec ... {} +` hands the files found to grep in batches, safely, even with spaces in names.""",
    steps=[('find .', 'Walk the tree from the current folder.'), ('-type f', 'Regular files only.'), ('-name "*.log"', 'Names ending in `.log`. Quoted so the shell doesn\'t expand `*` itself.'),
           ('-exec grep -nH "error" {} +', 'Run grep on the found files. `{}` is replaced by the file names; `+` passes many names to one grep run (fast). `\\;` instead of `+` would run grep once per file.'),
           ('-n', 'Line numbers.'), ('-H', 'Always print the file name, even if only one file is searched.'), ('"error"', 'Case-sensitive here, so only lowercase "error" matches.')],
    flow="""`find` produces a list of .log files → grep receives them as arguments → grep prints `file:line:text` for each match.""",
    outNote="""Only one lowercase "error" exists in the lab's .log files. Add `-i` to match ERROR too. (The 120M sparse log is searched as well, and grep finds nothing in it.)""",
    alts=["""`grep -rnH --include="*.log" "error" .` does the same with grep alone, and is often simpler.""",
          """`find . -name "*.log" -mtime -1 -exec grep -l error {} +` only searches files changed in the last day and lists only file names (`-l`).""",
          """`find ... -print0 | xargs -0 grep -nH error` is the xargs version."""],
    mistakes=[("""`find . -name *.log` without quotes.""", """The shell expands `*.log` in the current folder first and find gets the wrong arguments."""),
              ("""`-exec grep ... {} \\;` on 100,000 files is slow.""", """Use `+` so grep runs a few times, not once per file."""),
              ("""Binary files print "binary file matches".""", """Add `-I` to grep to skip binary files.""")],
    scen="""After a release, you need every file under `/var/log/app` (including rotated ones) changed today that mentions a certain order ID: `find /var/log/app -type f -mtime -1 -exec grep -nH "order 1042" {} +`.""",
    avoid="""Very large trees on slow disks: use an index (`locate`) or a log platform. For compressed logs use `zgrep`.""",
    cmds=['find', 'grep', 'xargs'],
),
dict(
    id='failed-requests', title='Checking recent failed requests in an access log', stage=5, level='intermediate',
    cmd="""# which error statuses, how often?
awk '$9 >= 400 {print $9}' logs/access.log | sort | uniq -c | sort -rn
# which clients cause the errors?
awk '$9 >= 400 {print $1}' logs/access.log | sort | uniq -c | sort -rn | head -n 3""", lab=True,
    problem="""A web server's access log has thousands of requests. You want a quick table of which error codes happen and which client addresses cause most of them.""",
    why="""`awk` can filter by the status column and print one field; `sort | uniq -c` turns a list into counts; `sort -rn | head` ranks them. Each tool does one job and the pipe connects them.""",
    steps=[("awk '$9 >= 400 {print $9}'", 'For each line, if field 9 (the HTTP status in the nginx/Apache combined format) is 400 or more, print field 9.'),
           ('logs/access.log', 'The lab\'s access log (on a server: `/var/log/nginx/access.log`).'),
           ('sort', 'Put identical values next to each other (uniq needs that).'), ('uniq -c', 'Collapse repeats into one line with a count in front.'),
           ('sort -rn', 'Sort by that count, numerically (`-n`), largest first (`-r`).'), ("{print $1}", 'In the second line, print field 1 instead: the client IP.'), ('head -n 3', 'Only the top 3.')],
    flow="""access.log → awk keeps error lines and prints one field → sort groups → uniq -c counts → sort -rn ranks → head trims.""",
    outNote="""401 is the most common error and one client causes most errors: 203.0.113.50 (33 failed logins, a brute-force attempt), followed by 192.0.2.44 (a scanner looking for `/wp-login.php`). The 500s and 502s are rarer but matter more: they are your own bugs.""",
    alts=["""Only server errors: `awk '$9 >= 500'`. Per path: `awk '$9 >= 500 {print $7}' ... | sort | uniq -c | sort -rn`.""",
          """Errors per hour: `awk '$9 >= 500 {print substr($4, 14, 2)}' logs/access.log | sort | uniq -c`.""",
          """For big or many logs, a tool like GoAccess, or your log platform (Loki, Elasticsearch, CloudWatch Logs Insights)."""],
    mistakes=[("""`uniq -c` without `sort` first.""", """Counts are split into many small groups."""),
              ("""Wrong field number.""", """Formats differ. Check with `head -n 1 access.log | awk '{for (i=1;i<=NF;i++) print i, $i}'`."""),
              ("""`sort -r` instead of `sort -rn`.""", """Counts sort as text, so 9 lands above 33.""")],
    scen="""During an incident you see 502s in monitoring. `awk '$9 == 502 {print $7}' access.log | sort | uniq -c | sort -rn` shows they're all on `/api/orders`, which points at the orders backend, not nginx.""",
    avoid="""If your logs are JSON, use `jq`. If the file is huge and rotated across many servers, centralised logging gives faster and more complete answers. IPs behind a load balancer may all be the balancer's unless the real client IP is logged (X-Forwarded-For).""",
    cmds=['awk', 'sort', 'uniq', 'head', 'grep'],
),
dict(
    id='failed-web-app', title='Investigating a failed web application', stage=9, level='intermediate',
    cmd="""systemctl status app                      # 1. is it running?
journalctl -u app -n 50 --no-pager        # 2. what did it say last?
sudo ss -ltnp 'sport = :8080'             # 3. is anything listening on its port?
ps -eo pid,user,etime,cmd | grep [a]pp    # 4. which process, since when, as whom?
curl -sv http://127.0.0.1:8080/health     # 5. does it answer locally?
sudo tail -n 30 /var/log/nginx/error.log  # 6. what does the proxy in front say?""",
    out="""● app.service - Sample web app
     Active: active (running) since Wed 2026-10-01 10:01:02 UTC; 4min ago
...
Oct 01 10:01:03 web-01 python[5120]: listening on port 8081
...
State  Recv-Q Send-Q Local Address:Port Peer Address:Port Process
(nothing on 8080)
...
* connect to 127.0.0.1 port 8080 failed: Connection refused
...
2026/10/01 10:05:12 [error] 813#813: *51 connect() failed (111: Connection refused) while connecting to upstream, upstream: "http://127.0.0.1:8080/", host: "shop.example.com"
""",
    outNote="""Illustrative. The app is "running" but on port 8081, while nginx sends traffic to 8080. The service is healthy; the configuration between them isn't.""",
    problem="""Users get 502 Bad Gateway (or a timeout) from a site with nginx in front of an app. You need to find which layer is broken: the app, its port, the proxy or something else.""",
    why="""Each command checks one layer, from the inside out: the process manager (`systemctl`), the app's own words (`journalctl`), the network socket (`ss`), the process itself (`ps`), a real request bypassing the proxy (`curl`), and the proxy's view (`error.log`). The first layer that disagrees with the one before it is where the problem is.""",
    steps=[('systemctl status app', 'Running, failed, or restarting in a loop? When did it last change?'), ('journalctl -u app -n 50 --no-pager', 'The app\'s last messages: tracebacks, "listening on", config errors.'),
           ("ss -ltnp 'sport = :8080'", 'Is something listening on the port the proxy expects, and on which address (127.0.0.1 or 0.0.0.0)?'), ('ps -eo pid,user,etime,cmd | grep [a]pp', 'The process, its user and uptime. `[a]pp` stops grep matching itself.'),
           ('curl -sv http://127.0.0.1:8080/health', 'Talk to the app directly, without nginx. `-v` shows connect errors and response headers; `-s` hides the progress bar.'), ('tail -n 30 /var/log/nginx/error.log', 'nginx\'s explanation: "connection refused" (nothing listening), "timed out" (app too slow), "no live upstreams".')],
    flow="""You go layer by layer: systemd → app output → socket → process → direct HTTP → proxy log. Each answer decides the next question.""",
    alts=["""In Kubernetes the same layers are `kubectl get pods`, `kubectl logs`, `kubectl describe pod`, `kubectl port-forward` + `curl`, and the Ingress controller's logs.""",
          """In Docker: `docker ps`, `docker logs`, `docker port`, `curl` from the host, `docker exec ... ss -ltn` (or `nsenter`)."""],
    mistakes=[("""Restarting before looking.""", """A restart can hide the evidence (the error disappears for a minute). Collect status and logs first."""),
              ("""Stopping at "the service is active".""", """Active means the process exists, not that it works. Always make a real request."""),
              ("""Testing through the public URL only.""", """You can't tell if DNS, the load balancer, nginx or the app failed. Test each hop.""")],
    scen="""After a deploy, the site returns 502. The checks show the new release reads `PORT=8081` from a changed env file. You set it back to 8080 in `/etc/app/app.env`, restart the app, confirm with `curl` locally and through nginx, and add a health check to the deploy pipeline so it fails next time instead of going live.""",
    avoid="""If the site is down for everyone and the cause isn't obvious within minutes, roll back first and investigate after. In managed platforms (Heroku, Cloud Run, ECS) you won't have SSH: use the platform's logs and health checks.""",
    cmds=['systemctl', 'journalctl', 'ss', 'ps', 'curl', 'tail'],
),
dict(
    id='remote-admin', title='Remote server administration with ssh, scp and rsync', stage=6, level='intermediate',
    cmd="""ssh web-01 'df -h / && systemctl is-active app'          # check without logging in
scp web-01:/var/log/app/app.log ./web-01-app.log         # fetch one file to analyse locally
rsync -avzn --delete ./dist/ web-01:/srv/site/           # dry run: what would a deploy change?
rsync -avz  --delete ./dist/ web-01:/srv/site/           # the real deploy
ssh -t web-01 'sudo systemctl reload nginx'              # -t: a terminal, so sudo can ask for a password""",
    out="""Filesystem      Size  Used Avail Use% Mounted on
/dev/root        30G   21G  8.6G  71% /
active
app.log                                   100%  512KB   4.1MB/s   00:00
sending incremental file list
deleting old.html
index.html
...
total size is 1,204,512  speedup is 52.30 (DRY RUN)""",
    outNote="""Illustrative. `web-01` is a `Host` alias from `~/.ssh/config`.""",
    problem="""You manage a few servers by hand: check their health, pull logs, push files and reload services, without copying things around insecurely or deploying blind.""",
    why="""They all use SSH: same keys, same `~/.ssh/config` aliases, same encryption. `ssh host 'cmd'` runs a check, `scp` moves a single file, and `rsync` syncs whole folders, sending only changes and showing a dry run first.""",
    steps=[("ssh web-01 '...'", 'Run commands remotely and return. Quote them so `&&` runs on the server, not locally.'),
           ('scp web-01:/path ./local', 'Copy one file down (swap the arguments to copy up).'),
           ('rsync -avzn --delete ./dist/ web-01:/srv/site/', '`-a` keep permissions and times, `-v` list files, `-z` compress, `-n` dry run, `--delete` remove files that no longer exist locally. The trailing `/` on `dist/` means "the contents of dist".'),
           ('rsync -avz --delete ...', 'The same without `-n`, after you have read the dry run.'), ("ssh -t web-01 'sudo ...'", '`-t` allocates a terminal so sudo can prompt for a password.')],
    flow="""Your machine → SSH (encrypted, key-authenticated) → the server's shell or file system → output back over the same connection.""",
    alts=["""For more than a handful of servers or anything repeated: Ansible (it uses SSH under the hood), or a CI/CD pipeline.""",
          """`ssh -J bastion private-host` to reach servers without public IPs.""",
          """Cloud-native options: AWS SSM Session Manager or `gcloud compute ssh` with IAP, which avoid open SSH ports."""],
    mistakes=[("""`rsync --delete` with the wrong side first.""", """It deletes on the DESTINATION to match the source. Swapped arguments wipe the good copy. Always dry-run."""),
              ("""Forgetting the trailing slash.""", """`rsync dist web:/srv/site/` creates `/srv/site/dist/`."""),
              ("""Editing files on servers by hand and forgetting.""", """The next deploy or config run overwrites it, or worse, servers drift apart. Put changes in Git/config management.""")],
    scen="""A static marketing site lives on two servers. A small script runs the rsync dry run, shows it, asks for confirmation, then syncs both servers and reloads nginx over SSH. Later the same steps move into a CI job.""",
    avoid="""Don't use hand-run SSH as your deployment process for important production systems: it isn't reviewed, repeatable or audited. And never `scp` secrets into world-readable places like `/tmp` on shared servers.""",
    cmds=['ssh', 'scp', 'rsync', 'systemctl'],
),
dict(
    id='resource-check', title='Resource troubleshooting: CPU, memory and disk', stage=7, level='intermediate',
    cmd="""uptime; nproc                                      # load vs number of CPUs
top -b -n 1 | head -n 15                           # snapshot: what is busy?
ps -eo pid,user,%cpu,%mem,rss,etime,cmd --sort=-%cpu | head -n 5
free -h                                            # memory: look at "available"
vmstat 1 5                                         # r, si/so, wa over 5 seconds
df -h; df -i                                       # space and inodes
sudo du -xh --max-depth=1 /var | sort -rh | head -n 5""",
    out=""" 10:05:01 up 3 days,  2:11,  1 user,  load average: 7.92, 6.10, 3.05
4
...
    PID USER     %CPU %MEM    RSS     ELAPSED CMD
   2210 app       388 37.5 3051220      42:10 /opt/app/venv/bin/python /opt/app/server.py
...
               total        used        free      shared  buff/cache   available
Mem:           7.8Gi       6.0Gi       305Mi        12Mi       1.5Gi       1.5Gi
...
 r  b   swpd   free   buff  cache   si   so    bi    bo   in   cs us sy id wa st
 8  0  58000 305000  48000 1450000   0    0     0    10 1010 2100 97  3  0  0  0""",
    outNote="""Illustrative. Load ~8 on 4 CPUs, one process at 388% CPU, no swapping, no IO wait: a CPU problem in one app, not memory or disk.""",
    problem=""""The server is slow." You need to find out which resource is exhausted (CPU, memory, disk IO or disk space) and which process is responsible, quickly and without guessing.""",
    why="""Each command looks at one resource from a different angle. Together they rule things out: high load + high `us` = CPU; low `available` + `si/so` = memory; high `wa` + `b` = disk IO; `Use%` 100 = space. Then `ps --sort` names the culprit.""",
    steps=[('uptime; nproc', 'Load averages (1, 5, 15 min) next to the CPU count. Rising 1-minute value = getting worse now.'), ('top -b -n 1 | head -n 15', 'One snapshot of the summary and busiest processes, as plain text you can paste.'),
           ('ps ... --sort=-%cpu | head', 'Top CPU users with memory, uptime and full command. Swap to `--sort=-rss` for memory.'), ('free -h', 'Memory; the `available` column is what matters.'),
           ('vmstat 1 5', 'Five one-second samples: `r` run queue, `si/so` swap, `wa` IO wait, `st` steal. Ignore the first line.'), ('df -h; df -i', 'Space and inodes per filesystem.'), ('du ... | sort -rh | head', 'Which folder grew.')],
    flow="""Broad (load) → per resource (CPU, memory, IO, space) → per process (ps) → per file or folder (du). Stop going wide once one resource clearly stands out.""",
    alts=["""`htop` for an interactive version; `iostat -xz 1` when `wa` is high; `pidstat 1` (sysstat) for per-process CPU over time; `sar` for what happened earlier.""",
          """With monitoring (Prometheus + node_exporter, CloudWatch, Datadog) you look at the same signals as graphs over time first."""],
    mistakes=[("""Treating low "free" memory as the problem.""", """Linux uses free RAM as cache. Look at `available` and swap activity."""),
              ("""Killing the busiest process immediately.""", """It may be the database doing exactly its job. Understand what it is and why it's busy; collect evidence first."""),
              ("""Only looking at CPU.""", """High load with idle CPU means processes waiting on disk or network storage.""")],
    scen="""API latency triples. `uptime` shows load 8 on 4 cores, `ps` shows the API workers at full CPU, and `journalctl` shows a new feature flag enabled at the same time. Turning the flag off brings the load down; developers get the `ps`/`top` snapshots for their fix.""",
    avoid="""Inside containers these tools show the host's totals, not the container's limits: check cgroup limits and `docker stats`/`kubectl top`. On a server that is barely responsive, run the cheapest commands first (`uptime`, `free`, `top -b -n1`) and avoid heavy ones like `du /`.""",
    cmds=['uptime', 'top', 'ps', 'free', 'vmstat', 'df', 'du', 'sort'],
),
dict(
    id='chaining', title='Command chaining: &&, ||, ; and |', stage=5, level='beginner',
    cmd="""cd logs && echo "1. && ran, because cd worked"
cd nope 2>/dev/null || echo "2. || ran, because cd failed"
false; echo "3. ; runs the next command no matter what"
grep -c ERROR app.log | sed 's/^/4. the pipe handed this ERROR count to sed: /'""", lab=True,
    problem="""You want to run several commands in a row, but control what happens when one fails, and sometimes feed one command's output into the next.""",
    why="""Every command ends with an exit code (0 = success). `&&` and `||` look at that code; `;` ignores it; `|` connects output to input. Picking the right one is the difference between a safe one-liner and one that deletes files after a failed `cd`.""",
    steps=[('A && B', 'Run B only if A succeeded (exit code 0). Use it for steps that depend on each other: `cd dir && rm -r build`.'),
           ('A || B', 'Run B only if A failed. Use it for fallbacks and error messages: `cd dir || exit 1`.'),
           ('A ; B', 'Run A, then B, whatever happened. Fine for independent commands; dangerous when B depends on A.'),
           ('A | B', 'Run both at the same time; A\'s standard output becomes B\'s standard input. The exit code is B\'s (unless `set -o pipefail`).'),
           ('2>/dev/null', 'Throw away the error message of `cd nope`, so only our own message shows.'), ('false', 'A command that does nothing and always fails (exit code 1). Its partner `true` always succeeds.')],
    flow="""Each line is independent here. Within a line, the shell runs the first command, checks `$?`, and decides whether to run the next (`&&`, `||`) or just runs it (`;`). With `|` both run together, connected by a pipe.""",
    outNote="""Line 1 changed into `logs`, so line 4 finds `app.log` there (the folder stays changed for the following lines). `cd nope` failed quietly and triggered the `||`.""",
    alts=["""`if cd dir; then ...; else ...; fi` for anything more than one step; it's clearer than long `&& ... || ...` chains.""",
          """In scripts: `set -e` makes every failing command stop the script, like putting `&&` between all lines (with exceptions; see the `set` lesson)."""],
    mistakes=[("""`cd /some/dir; rm -rf *`.""", """If `cd` fails, `rm` runs in the folder you were in. Use `&&`, or `cd /some/dir || exit`."""),
              ("""`A && B || C` treated as if/else.""", """If B fails, C runs too. Use a real `if` when that matters."""),
              ("""Expecting `|` to pass the exit code of the first command.""", """Only the last command's code counts, unless you `set -o pipefail`.""")],
    scen="""A deploy one-liner `cd /opt/app && git pull --ff-only && sudo systemctl restart app` stops at the first failure, so a failed pull never restarts the app on a half-updated folder.""",
    avoid="""Long chains of `&&`, `||` and `;` on one line are hard to read and review. Past two or three steps, write a small script with `set -euo pipefail` and clear messages.""",
    cmds=['bash', 'test', 'set', 'grep', 'sed'],
),
dict(
    id='redirection', title='Redirection: stdout, stderr, files and 2>&1', stage=5, level='beginner',
    cmd="""ls config nope > out.txt 2> err.txt; echo "exit $?"
echo "--- out.txt:"; cat out.txt
echo "--- err.txt:"; cat err.txt
ls nope > all.txt 2>&1; echo "--- all.txt:"; cat all.txt
echo first > notes.txt; echo second >> notes.txt; echo "--- notes.txt:"; cat notes.txt
wc -l < logs/app.log""", lab=True,
    problem="""You need to save a command's output to a file, keep errors separate (or together), append instead of overwrite, or feed a file into a command.""",
    why="""Every program has three standard streams: input (0, stdin), output (1, stdout) and errors (2, stderr). Redirection connects them to files. Keeping them apart means a script can log errors separately; joining them (`2>&1`) captures everything in one log.""",
    steps=[('> FILE', 'Send stdout to FILE, replacing what was there (it empties the file first).'), ('>> FILE', 'Append stdout to FILE.'), ('2> FILE', 'Send stderr (file descriptor 2) to FILE.'),
           ('2>&1', 'Send stderr to wherever stdout goes right now. Order matters: put it AFTER `> file`.'), ('< FILE', 'Use FILE as stdin. `wc -l < file` prints only the number because wc doesn\'t see a file name.'),
           ('/dev/null', 'A special file that throws away everything written to it: `cmd > /dev/null 2>&1` silences a command.'), ('echo "exit $?"', '`ls` returns 2 because one of its arguments failed, even though it listed the other.')],
    flow="""The shell sets up the files BEFORE the command starts: stdout → out.txt, stderr → err.txt. The command just writes to "1" and "2" without knowing they're files.""",
    outNote="""Normal output and the error ended up in different files; with `2>&1` both went into `all.txt`. `>>` added a line instead of replacing it.""",
    alts=["""Bash shortcut: `&> file` is the same as `> file 2>&1`.""",
          """`cmd 2>&1 | tee log.txt` to see the output AND save it.""",
          """`exec > >(tee -a script.log) 2>&1` at the top of a script logs everything the script prints."""],
    mistakes=[("""`cmd 2>&1 > file` sends errors to the screen, not the file.""", """Redirections are processed left to right: at the moment `2>&1` runs, stdout is still the screen. Write `> file 2>&1`."""),
              ("""`sort file > file` leaves the file empty.""", """The shell empties `file` before `sort` reads it. Write to a new file, then `mv`, or use `sort -o file file`."""),
              ("""`sudo cmd > /etc/file` says "Permission denied".""", """The redirection is done by your shell, not by sudo. Use `cmd | sudo tee /etc/file`.""")],
    scen="""A nightly cron job runs `/opt/backup/run.sh >> /var/log/backup.log 2>&1`, so both progress and errors are kept, and logrotate rotates the file. Before, its output was mailed to nobody and failures went unnoticed for weeks.""",
    avoid="""Don't redirect secrets to world-readable files, and don't silence errors (`2>/dev/null`) in scripts unless you've decided they really don't matter.""",
    cmds=['ls', 'echo', 'cat', 'wc', 'tee'],
),
dict(
    id='brute-force-ips', title='Who is trying to break in? Failed SSH logins by IP', stage=6, level='intermediate',
    cmd="""grep "Failed password" logs/syslog | awk '{print $(NF-3)}' | sort | uniq -c | sort -rn""", lab=True,
    problem="""You suspect someone is guessing passwords over SSH and want to know which addresses are trying, and how often.""",
    why="""sshd logs every failed login with the source IP. `grep` keeps those lines, `awk` extracts the IP (it's always 4th from the end), and the `sort | uniq -c | sort -rn` pattern turns them into a ranking.""",
    steps=[('grep "Failed password"', 'Only failed password attempts.'), ('logs/syslog', 'The lab copy. On Debian/Ubuntu servers: `/var/log/auth.log`; on RHEL: `/var/log/secure`; or `journalctl -u ssh` (`sshd` on RHEL).'),
           ("awk '{print $(NF-3)}'", '`NF` is the number of fields, so `$(NF-3)` is the 4th field from the end: in "... from 203.0.113.50 port 40112 ssh2" that\'s the IP.'),
           ('sort | uniq -c | sort -rn', 'Group, count and rank.')],
    flow="""log lines → only failures → only the IP column → grouped → counted → biggest first.""",
    outNote="""Three attempts from one address for a user that doesn't even exist ("invalid user admin"): classic automated scanning.""",
    alts=["""`journalctl -u ssh --since today | grep "Failed password" | ...` on systemd systems.""",
          """`sudo lastb | head` shows failed logins from `/var/log/btmp`.""",
          """Prevention instead of counting: key-only SSH (`PasswordAuthentication no`), `fail2ban`, and limiting port 22 to known IPs in the firewall/security group."""],
    mistakes=[("""Assuming field positions in every log format.""", """Messages vary ("Invalid user", "Connection closed by authenticating user"). Check a few lines first."""),
              ("""Blocking IPs one by one by hand.""", """They change constantly. Fix the exposure (keys only, restricted port, fail2ban).""")],
    scen="""A new server gets thousands of failed logins a day. The ranking shows hundreds of different IPs, so blocking them one by one is pointless: you disable password logins, allow SSH only from the VPN range, and the noise disappears.""",
    avoid="""On machines behind a bastion or load balancer, the logged IP may be the bastion's. Don't treat a few failed logins from your own team as an attack.""",
    cmds=['grep', 'awk', 'sort', 'uniq'],
),
dict(
    id='errors-per-hour', title='Server errors per hour (did the fix work?)', stage=5, level='intermediate',
    cmd="""awk '$9 >= 500 {print substr($4, 14, 2) ":00"}' logs/access.log | sort | uniq -c""", lab=True,
    problem="""You changed something at a certain time and want to see whether 5xx errors went down afterwards, without any monitoring tools.""",
    why="""The time is in field 4 of each access log line; `substr` cuts out the hour. Counting errors per hour (or per minute) shows a trend that a raw `grep -c` can't.""",
    steps=[("$9 >= 500", 'Only server errors (500-599).'), ('substr($4, 14, 2)', 'Field 4 looks like `[01/Oct/2026:09:42:24`; characters 14 and 15 are the hour. Use `substr($4, 14, 5)` for hour:minute.'),
           ('":00"', 'Just makes the output read like a time.'), ('sort | uniq -c', 'Count per hour. Times sort correctly as text because they are zero-padded.')],
    flow="""access.log → error lines → their hour → grouped and counted, in time order.""",
    outNote="""Errors are spread over every hour in the lab log. On a real incident you'd see a jump at the bad deploy and a drop after the fix.""",
    alts=["""Per minute: `substr($4, 14, 5)`. Per status and hour: `print substr($4,14,2), $9`.""",
          """With a metrics system, this is a graph of `rate(http_requests_total{status=~"5.."}[5m])`."""],
    mistakes=[("""Different log formats put the time elsewhere.""", """Check the field first; ISO timestamps (`2026-10-01T09:42:24Z`) need a different `substr`."""),
              ("""Time zones.""", """Logs are often in UTC, your memory of "when I deployed" may not be.""")],
    scen="""You roll back a release at 10:12. Five minutes later `awk ... substr($4,14,5) ...` shows the 502s per minute dropping from 40 to 0 at 10:13: the rollback worked, and you post the numbers in the incident channel.""",
    avoid="""For more than a quick check during an incident, use real metrics: logs can be sampled, rotated or split across servers.""",
    cmds=['awk', 'sort', 'uniq'],
),
dict(
    id='unique-clients', title='How many different clients? (sort -u | wc -l)', stage=5, level='beginner',
    cmd="""awk '{print $1}' logs/access.log | sort -u | wc -l""", lab=True,
    problem="""You want the number of distinct values in a column: unique visitors (IPs), unique users, unique error messages.""",
    why="""`awk` extracts the column, `sort -u` keeps one of each, `wc -l` counts lines. Three small tools, one clear answer.""",
    steps=[("awk '{print $1}'", 'Field 1: the client IP.'), ('sort -u', 'Sort and drop duplicates (same as `sort | uniq`).'), ('wc -l', 'Count the lines that are left.')],
    flow="""300 lines → 300 IPs → 7 unique IPs → the number 7.""",
    outNote="""Seven different client addresses made the 300 requests.""",
    alts=["""`awk '!seen[$1]++' file | wc -l` does it without sorting (faster on huge files, keeps first-seen order).""", """`cut -d' ' -f1 file | sort -u | wc -l` when the separator is a single space."""],
    mistakes=[("""`uniq | wc -l` without sorting.""", """Counts runs, not unique values.""")],
    scen="""A product manager asks how many different clients hit the new API endpoint yesterday: `grep "GET /api/v2" access.log.1 | awk '{print $1}' | sort -u | wc -l`.""",
    avoid="""Many users share an IP (offices, mobile carriers) and one user can have many; for real visitor numbers use application analytics.""",
    cmds=['awk', 'sort', 'wc'],
),
dict(
    id='error-sources', title='Which component logs the most errors?', stage=5, level='beginner',
    cmd="""grep "ERROR" logs/app.log | awk '{print $4}' | sort | uniq -c | sort -rn""", lab=True,
    problem="""An app log has errors from many parts of the system. You want to know which part complains most, to know where to look first.""",
    why="""Most logs follow a fixed layout (date, time, level, component, message), so the component is always the same field. Counting it shows hot spots.""",
    steps=[('grep "ERROR"', 'Only error lines (case-sensitive, so INFO lines mentioning "error" don\'t count).'), ("awk '{print $4}'", 'The 4th field: the component name, like `db:` or `http:`.'), ('sort | uniq -c | sort -rn', 'Count and rank.')],
    flow="""log → error lines → component column → counted, most first.""",
    outNote="""`db:` and `http:` errors lead, two each; the HTTP 500s often follow database problems, so the database is the first place to look.""",
    alts=["""The whole message without timestamps: `cut -d' ' -f4- | sort | uniq -c | sort -rn` groups identical errors.""", """JSON logs: `jq -r 'select(.level=="error") | .component' app.json | sort | uniq -c | sort -rn`."""],
    mistakes=[("""Lines with different spacing shift the fields.""", """awk's default splitting handles runs of spaces, but different formats (or multi-line stack traces) don't fit. Check with `head`.""")],
    scen="""On-call handover: "47 errors overnight" becomes "41 from the mail component, all smtp timeouts", which goes straight to the team that owns the mail relay.""",
    avoid="""Counting tells you frequency, not severity: one payments error may matter more than 100 cache warnings.""",
    cmds=['grep', 'awk', 'sort', 'uniq'],
),
dict(
    id='safe-config-change', title='Changing a config safely: back up, edit, validate, reload, roll back', stage=9, level='intermediate',
    cmd="""sudo cp -a /etc/nginx/sites-available/shop /etc/nginx/sites-available/shop.bak.$(date +%F-%H%M)
sudo sed -i 's/proxy_pass http:\\/\\/127.0.0.1:8080;/proxy_pass http:\\/\\/127.0.0.1:8081;/' /etc/nginx/sites-available/shop
sudo diff -u /etc/nginx/sites-available/shop.bak.* /etc/nginx/sites-available/shop
sudo nginx -t && sudo systemctl reload nginx
curl -fsS -o /dev/null -w "%{http_code}\\n" https://shop.example.com/health
# if anything looks wrong:
# sudo cp -a /etc/nginx/sites-available/shop.bak.<time> /etc/nginx/sites-available/shop && sudo nginx -t && sudo systemctl reload nginx""",
    out="""--- /etc/nginx/sites-available/shop.bak.2026-10-01-1002
+++ /etc/nginx/sites-available/shop
@@ -4,7 +4,7 @@
     location / {
-        proxy_pass http://127.0.0.1:8080;
+        proxy_pass http://127.0.0.1:8081;
         proxy_set_header Host $host;
nginx: the configuration file /etc/nginx/nginx.conf syntax is ok
nginx: configuration file /etc/nginx/nginx.conf test is successful
200""",
    outNote="""Illustrative. The diff proves exactly one line changed, the test passed, the reload kept connections open, and the health check is 200.""",
    problem="""You must change a production config file (nginx, sshd, an app) and want to be able to prove what changed, never take the service down with a typo, and undo it quickly.""",
    why="""Each step covers one risk: the backup covers "undo", `diff` covers "did I change what I meant?", the config test covers "will it start?", `reload` covers "don't drop connections", and the request covers "does it actually work?".""",
    steps=[('cp -a FILE FILE.bak.$(date +%F-%H%M)', 'A dated copy with the same owner and permissions (`-a`). `$(date +%F-%H%M)` adds e.g. 2026-10-01-1002.'),
           ("sed -i 's/old/new/' FILE", 'The edit itself. Slashes inside the pattern are escaped as `\\/` (or use another delimiter like `s|old|new|`).'),
           ('diff -u BACKUP FILE', 'Show the change. Exactly the lines you meant, nothing else.'), ('nginx -t &&', 'Validate the full config. `&&` means the reload only happens if the test passed.'),
           ('systemctl reload nginx', 'Apply the new config without dropping open connections (restart would).'), ('curl -fsS -o /dev/null -w "%{http_code}\\n"', 'A real request. `-f` fails on HTTP errors; `-w` prints the status code.'),
           ('(rollback line)', 'Copy the backup back, test, reload. Have it ready before you start.')],
    flow="""backup → edit → review (diff) → validate (-t) → apply (reload) → verify (curl) → keep or roll back.""",
    alts=["""Other validators: `sudo sshd -t`, `sudo apachectl configtest`, `sudo visudo -c`, `promtool check config`, `haproxy -c -f`.""",
          """Better than editing on the server: keep the config in Git and deploy it with Ansible or your pipeline, which gives review, history and the same change on every server."""],
    mistakes=[("""Restarting instead of reloading.""", """A restart with a broken config leaves the service down. Test first, reload."""),
              ("""Backups that end up being read as config.""", """nginx includes `sites-enabled/*`; a `.bak` file in that folder is loaded too. Keep backups in `sites-available` or elsewhere."""),
              ("""Changing sshd config and logging out.""", """Keep the current session open until a NEW session logs in fine.""")],
    scen="""Moving the app to port 8081 for a blue/green switch: the change goes through these steps in a maintenance channel, with the diff and the curl result pasted for the record.""",
    avoid="""If the same file is managed by config management (Ansible, Puppet, Chef), editing by hand will be overwritten at the next run: change it in the repository instead.""",
    cmds=['cp', 'sed', 'diff', 'systemctl', 'curl'],
),
dict(
    id='cleanup-old-files', title='Cleaning up old files safely (find -mtime, preview, then delete)', stage=7, level='intermediate',
    cmd="""mkdir -p tmp/cache
touch -d "10 days ago" tmp/cache/old-1.tmp tmp/cache/old-2.tmp
touch tmp/cache/new.tmp
find tmp/cache -type f -name "*.tmp" -mtime +7 -print | sort    # 1. preview
find tmp/cache -type f -name "*.tmp" -mtime +7 -delete          # 2. delete the same set
ls tmp/cache""", lab=True,
    problem="""A folder of temp files, old backups or old releases keeps growing. You want to delete only files older than N days, without risking anything newer.""",
    why="""`find` selects by age (`-mtime`), name and type, and the same expression can first `-print` and then `-delete`. Reading the preview is your safety net.""",
    steps=[('touch -d "10 days ago"', 'Only for the lab: creates files with an old modification time.'), ('-type f -name "*.tmp"', 'Only regular files with that extension.'),
           ('-mtime +7', 'Modified MORE than 7 full days ago. `-mtime -1` would be "less than a day ago".'), ('-print | sort', 'Preview: list what matches.'),
           ('-delete', 'Delete exactly what the same tests matched. Keep it LAST in the expression.'), ('ls tmp/cache', 'Check that only the new file is left.')],
    flow="""find walks the folder → applies tests (type, name, age) → prints (step 1) or deletes (step 2) each match.""",
    outNote="""The preview lists the two old files; after `-delete` only `new.tmp` is left.""",
    alts=["""For logs, use logrotate's `rotate N` instead of your own delete job.""",
          """Keep the newest N releases instead of by age: `ls -1t releases | tail -n +6 | xargs -r -I{} rm -rf "releases/{}"` (preview with `echo` first).""",
          """systemd-tmpfiles (`/etc/tmpfiles.d/*.conf`) cleans temp folders by age, declaratively."""],
    mistakes=[("""`-delete` before the other tests.""", """`find dir -delete -name "*.tmp"` deletes everything first. `-delete` goes last."""),
              ("""Wrong start folder or a variable that's empty.""", """`find "$DIR" ...` with `DIR` empty searches the current folder. Check variables (`${DIR:?}`) and print first."""),
              ("""Using `-mtime +7` and expecting 7-day-old files to match.""", """`+7` means more than 7 whole days (8 or more, counting full days).""")],
    scen="""A cron job runs `find /var/tmp/app -type f -mtime +3 -delete` nightly, written after testing the `-print` version for a week and comparing the list with what the app still uses.""",
    avoid="""Never on folders where an app keeps state it still needs (databases, queues, upload folders without a retention policy). Never as root from `/`.""",
    cmds=['find', 'touch', 'rm', 'ls'],
),
dict(
    id='deleted-open-files', title='Disk full but du finds nothing: deleted files still open', stage=10, level='advanced',
    cmd="""df -h /var                       # says 100%
sudo du -xsh /var                  # says much less
sudo lsof -nP +L1 | head           # deleted files still held open
sudo systemctl restart app         # the holder closes them: space comes back
df -h /var""",
    out="""Filesystem      Size  Used Avail Use% Mounted on
/dev/root        30G   30G     0 100% /
9.1G	/var
COMMAND  PID USER   FD   TYPE DEVICE    SIZE/OFF NLINK    NODE NAME
python  2210  app    3w   REG  259,1 21474836480     0  131090 /var/log/app/debug.log (deleted)
Filesystem      Size  Used Avail Use% Mounted on
/dev/root        30G   10G   20G  34% /""",
    outNote="""Illustrative. Someone deleted a 20 GB log while the app still wrote to it; the space was only freed when the app closed the file.""",
    problem="""`df` says the disk is full, but `du` can't find what's using the space.""",
    why="""Deleting a file only removes its name. If a process still has it open, the data stays on disk until the process closes it. `df` counts that space; `du` can't see it, because there's no name to walk to. `lsof +L1` lists exactly those files.""",
    steps=[('df -h /var', 'The filesystem view: used blocks, including deleted-but-open files.'), ('du -xsh /var', 'The files you can still see by name.'),
           ('lsof -nP +L1', 'Open files with fewer than 1 link (deleted). `-nP` skips slow name lookups.'), ('systemctl restart app', 'Make the holder close and reopen its files. A reload (if the app reopens logs on reload/HUP) can be enough.')],
    flow="""Mismatch between df and du → suspect deleted-open files → lsof names the process → restarting it frees the space → df confirms.""",
    alts=["""If you can't restart now: empty the file through the process's descriptor: `sudo truncate -s 0 /proc/2210/fd/3` (the FD from lsof). This frees the space while the app keeps running.""",
          """Prevention: rotate logs with logrotate (`copytruncate` or `postrotate` reload) instead of `rm`."""],
    mistakes=[("""Deleting more files to "make room".""", """It makes things worse if they're also held open. Find the holder."""),
              ("""Forgetting other causes of df/du mismatch.""", """Files hidden under a mount point (mounted over a non-empty folder) and reserved blocks also explain differences.""")],
    scen="""At 02:00 the database server fills up; earlier someone ran `rm` on a 20 GB query log. `lsof +L1` shows postgres holding it; truncating via `/proc/PID/fd` frees the space without restarting the database.""",
    avoid="""Truncating through `/proc` destroys the file's content; only do it for logs you don't need. Restarting a database in the middle of the day has its own risk: choose the least disruptive fix.""",
    cmds=['df', 'du', 'lsof', 'systemctl', 'rm'],
),
dict(
    id='connectivity-layers', title='Can the app reach the database? DNS, route, port, service', stage=6, level='intermediate',
    cmd="""getent hosts db.internal              # 1. does the name resolve the way the app resolves it?
ip route get 10.0.3.7                  # 2. which way would packets go?
nc -zv -w 3 db.internal 5432           # 3. is the port reachable?
ping -c 3 db.internal                  # 4. (extra) ICMP, often blocked
# and on the database server:
sudo ss -ltnp 'sport = :5432'          # 5. listening, and on which address?""",
    out="""10.0.3.7        db.internal
10.0.3.7 via 10.0.1.1 dev ens5 src 10.0.1.23 uid 1000
nc: connect to db.internal (10.0.3.7) port 5432 (tcp) timed out: Operation now in progress
...
LISTEN 0  244  127.0.0.1:5432  0.0.0.0:*  users:(("postgres",pid=1022,fd=6))""",
    outNote="""Illustrative. The name resolves and the route is sane, but the port times out, and on the DB server Postgres only listens on 127.0.0.1. Two fixes needed: `listen_addresses` in postgresql.conf and the firewall/security group.""",
    problem="""An application says "could not connect to server" or "connection timed out" when talking to a database or another service. You need to find out which layer is broken.""",
    why="""A connection needs, in order: a name that resolves, a route to the IP, a path through firewalls to the port, and a process listening on that port and address. Testing each layer separately tells you exactly where it breaks instead of guessing.""",
    steps=[('getent hosts NAME', 'Resolves through `/etc/hosts` and DNS exactly like the app. `dig` would only ask DNS.'), ('ip route get IP', 'The interface and gateway the kernel would use.'),
           ('nc -zv -w 3 HOST PORT', '"succeeded" = reachable; "refused" = host reached, nothing listening; "timed out" = something drops packets (firewall, security group, routing).'),
           ('ping', 'ICMP only; a failed ping proves little in the cloud.'), ('ss -ltnp (on the server)', 'Is the service listening, and on 0.0.0.0/the right IP rather than 127.0.0.1?')],
    flow="""Name → IP → route → port (through firewalls) → listening process. The first failing step is the layer to fix.""",
    alts=["""No nc: `timeout 3 bash -c '</dev/tcp/db.internal/5432' && echo open`.""",
          """In Kubernetes: run the same tests from a debug pod in the same namespace (`kubectl run -it --rm debug --image=busybox -- sh`), since NetworkPolicies apply per pod.""",
          """`curl -v telnet://db.internal:5432` also shows connect success or failure."""],
    mistakes=[("""Testing from your laptop instead of from the app server.""", """Firewalls and routes differ. Test from where the app runs (same host, container or pod)."""),
              ("""Reading "refused" and "timed out" as the same thing.""", """Refused means you got there; timed out means you didn't. They point at different fixes.""")],
    scen="""A new app server can't reach Redis. `nc -zv redis 6379` times out from the new server but works from the old one: the new server's security group isn't in Redis's allowed list. Adding it fixes the issue without touching the app.""",
    avoid="""Don't scan ports on networks you don't own or aren't allowed to test. For TLS services, a successful TCP connect doesn't mean TLS or auth will work; test with the real client next (`psql`, `redis-cli`, `openssl s_client`).""",
    cmds=['getent', 'ip', 'nc', 'ping', 'ss', 'dig'],
),
dict(
    id='loop-over-servers', title='Running the same check on many servers', stage=8, level='intermediate',
    cmd="""printf '%s\\n' web-01 web-02 db-01 > hosts.txt
while read -r h; do
  printf '%-8s ' "$h"
  ssh -n -o ConnectTimeout=5 "$h" 'df --output=pcent / | tail -n 1' || echo "unreachable"
done < hosts.txt""",
    out="""web-01     71%
web-02     93%
db-01    unreachable""",
    outNote="""Illustrative. One loop gives you a tiny fleet report: web-02 needs attention and db-01 needs to be checked.""",
    problem="""You have a handful of servers and want the same answer from each (disk use, a version, whether a service is active), as one readable list.""",
    why="""A `while read` loop goes through a list of hosts, `ssh` runs the check on each, and `printf` lines up the output. Small, transparent and good enough until you outgrow it.""",
    steps=[('while read -r h; do ... done < hosts.txt', 'Read one host name per line into `$h`.'), ("printf '%-8s ' \"$h\"", 'Print the name left-aligned in 8 characters, no newline yet.'),
           ('ssh -n', '`-n` stops ssh from reading stdin, which would otherwise swallow the rest of `hosts.txt` and end the loop after the first host.'),
           ('-o ConnectTimeout=5', 'Don\'t hang for minutes on a dead host.'), ("'df --output=pcent / | tail -n 1'", 'The remote command: only the Use% of `/`.'), ('|| echo "unreachable"', 'If ssh failed, say so.')],
    flow="""hosts.txt → one name at a time → ssh runs the check remotely → result printed next to the name.""",
    alts=["""Ansible ad-hoc: `ansible all -i hosts.txt -m shell -a "df -h /"`, in parallel and with inventory groups.""",
          """Parallel with xargs: `xargs -P 10 -I{} ssh -n {} uptime < hosts.txt`.""",
          """Cloud fleets: AWS SSM Run Command, `gcloud compute ssh --command`."""],
    mistakes=[("""Loop stops after the first host.""", """ssh read the remaining lines from stdin. Use `ssh -n` (or `< /dev/null`)."""),
              ("""Running changing commands (restarts, deletes) across all servers at once.""", """Do one first, check, then the rest. Better: a tool with rolling updates.""")],
    scen="""Before a release, you check free disk on all eight app servers with this loop and find one at 93%, which you clean up before the deploy would fail there.""",
    avoid="""For more than ~10 servers, anything that changes state, or anything repeated weekly: use Ansible or your platform's tooling, which give parallelism, logging and inventories.""",
    cmds=['read', 'printf', 'ssh', 'df'],
),
dict(
    id='api-json', title='Calling an API and using the result in a script', stage=9, level='intermediate',
    cmd="""resp=$(curl -fsS --max-time 10 -H "Authorization: Bearer $API_TOKEN" https://api.example.com/v1/deployments?limit=5) || { echo "API call failed" >&2; exit 1; }
echo "$resp" | jq -r '.[] | select(.status == "failed") | "\\(.id) \\(.service) \\(.finished_at)"'""",
    out="""d-8812 checkout 2026-10-01T09:58:11Z
d-8807 search 2026-09-30T17:20:43Z""",
    outNote="""Illustrative. The token comes from an environment variable, not the command line.""",
    problem="""A script needs data from an HTTP API (deployments, instances, alerts) and must use specific fields from the JSON, and fail clearly if the call fails.""",
    why="""`curl -f` turns HTTP errors into a failing exit code so the script can react; `jq` picks fields from JSON reliably, unlike `grep` on JSON text.""",
    steps=[('resp=$( ... )', 'Command substitution: store curl\'s output in a variable.'), ('-fsS', 'Fail on HTTP errors, no progress bar, but still print error messages.'),
           ('--max-time 10', 'Never hang a script on a slow API.'), ('-H "Authorization: Bearer $API_TOKEN"', 'The token from the environment (set by CI secrets), not typed into the command.'),
           ('|| { ...; exit 1; }', 'If curl failed, print to stderr and stop.'), ("jq -r '.[] | select(...) | \"...\"'", 'For each item, keep failed ones, print a formatted line. `\\(.field)` inserts a value into a string.')],
    flow="""API → curl (HTTP + error check) → variable → jq (filter + format) → lines your script can loop over.""",
    alts=["""Python with `requests` for anything bigger than a few lines (see the Python Docs).""", """Official CLIs (`aws`, `gh`, `kubectl`) with `--output json` / `-o json` plus `jq`."""],
    mistakes=[("""`curl` without `-f` "succeeds" on a 401 and jq fails with a parse error.""", """Use `-f`, or check `-w "%{http_code}"`."""),
              ("""Token on the command line.""", """It shows up in `ps` and shell history. Use environment variables or `-H @file`.""")],
    scen="""A CI job blocks a release if the last deployment of a dependency failed: it queries the deploy API, and `jq -e` (exit code from the result) fails the job.""",
    avoid="""For APIs with paging, retries and auth refresh, a small program in Python or Go is more robust than a growing shell one-liner.""",
    cmds=['curl', 'jq', 'set'],
),
dict(
    id='collect-logs', title='Collecting logs from a server for an incident', stage=9, level='intermediate',
    cmd="""ssh web-01 'sudo journalctl -u app --since "2026-10-01 09:00" --until "2026-10-01 10:00" --no-pager > /tmp/app-journal.log
  && sudo tar -czf /tmp/incident-web-01.tgz /tmp/app-journal.log /var/log/nginx/error.log
  && sudo chown "$USER" /tmp/incident-web-01.tgz'
scp web-01:/tmp/incident-web-01.tgz .
tar -tzf incident-web-01.tgz
ssh web-01 'rm -f /tmp/app-journal.log /tmp/incident-web-01.tgz'""",
    out="""incident-web-01.tgz                       100%  812KB   5.0MB/s   00:00
tmp/app-journal.log
var/log/nginx/error.log""",
    outNote="""Illustrative. One archive with exactly the hour that matters, copied to your machine, and the server cleaned up afterwards.""",
    problem="""After (or during) an incident you need the relevant logs from a server in one place, for analysis or to attach to the post-mortem, without leaving copies of sensitive data around.""",
    why="""`journalctl --since/--until` exports only the incident window, `tar -czf` bundles and compresses it with other logs, `scp` brings it home, and a final `rm` cleans up.""",
    steps=[('journalctl --since ... --until ...', 'Only the time window that matters, as plain text.'), ('tar -czf ... FILES', 'One compressed archive.'), ('chown "$USER"', 'So your normal SSH user can copy the root-created file.'),
           ('scp', 'Copy it to your machine.'), ('tar -tzf', 'Check what\'s inside before you share it.'), ("ssh ... 'rm -f ...'", 'Clean up: logs can contain personal data and tokens.')],
    flow="""server logs → filtered export → archive → your machine → shared (redacted if needed) → server cleaned.""",
    alts=["""Centralised logging (Loki, ELK, CloudWatch) makes this a query instead of a copy.""", """`sosreport` (RHEL) and `sos report` (Ubuntu) collect a full support bundle."""],
    mistakes=[("""Copying the whole `/var/log`.""", """Huge, slow and full of unrelated personal data. Export only the window and services you need."""),
              ("""Leaving archives in `/tmp` on the server.""", """Clean up; other users may be able to read `/tmp`.""")],
    scen="""The post-mortem template asks for "evidence": you attach the journal export and nginx error log for 09:00 to 10:00 from both web servers, collected with this sequence.""",
    avoid="""Don't email or paste raw logs into public tickets; check for tokens, passwords and personal data first and follow your company's data rules.""",
    cmds=['journalctl', 'tar', 'scp', 'ssh', 'rm'],
),
]
