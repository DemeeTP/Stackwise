#!/usr/bin/env bash
# Stackwise Linux practice lab (study.demee.cc/linux)
#
# Creates one folder of sample files (logs, configs, scripts, a tiny project) to practice Linux commands on,
# so you never have to experiment on your real system. It touches nothing outside that folder, needs no sudo,
# downloads nothing and installs nothing.
#
# Read a script before you run it. That goes for every script you find online, this one included:
#   curl -fsSL https://study.demee.cc/linux-lab/setup.sh -o setup.sh
#   less setup.sh               # read it (q to quit)
#   bash setup.sh               # creates ~/linux-lab
#   bash setup.sh ~/lab2        # or another folder that doesn't exist yet
#
# Start over at any time: check the path, then remove the folder and run the script again:
#   ls ~/linux-lab && rm -rf ~/linux-lab && bash setup.sh
#
# Every file is the same on every machine, so the outputs shown in the lessons as "exact" match yours.
set -euo pipefail

LAB="${1:-$HOME/linux-lab}"
if [ -e "$LAB" ]; then
  echo "setup.sh: $LAB already exists, so nothing was changed." >&2
  echo "Pick a new folder (bash setup.sh ~/lab2) or remove the old one first (rm -rf \"$LAB\")." >&2
  exit 1
fi
mkdir -p "$LAB"
cd "$LAB"
mkdir -p logs/old config data scripts project/src project/tests docs perm

# ---------- logs/app.log: an application log with INFO, WARN and ERROR lines ----------
cat > logs/app.log <<'EOF'
2026-10-01 09:00:01 INFO  server: starting app v2.4.1 on port 8080
2026-10-01 09:00:01 INFO  db: connecting to db.internal:5432
2026-10-01 09:00:02 INFO  db: connected (pool size 10)
2026-10-01 09:00:05 INFO  http: GET /health 200 3ms
2026-10-01 09:01:12 WARN  cache: redis.internal:6379 slow response (812ms)
2026-10-01 09:02:30 ERROR payments: charge failed for order 1042: card declined
2026-10-01 09:02:31 INFO  http: POST /api/orders 402 120ms
2026-10-01 09:05:00 INFO  jobs: nightly report queued
2026-10-01 09:07:44 ERROR db: connection reset by peer (db.internal:5432)
2026-10-01 09:07:44 WARN  db: retrying in 2s (attempt 1 of 5)
2026-10-01 09:07:46 INFO  db: reconnected
2026-10-01 09:10:03 INFO  http: GET /api/products 200 45ms
2026-10-01 09:12:19 WARN  http: GET /api/search took 2310ms (slow request)
2026-10-01 09:15:00 ERROR http: GET /api/cart 500 Internal Server Error
2026-10-01 09:15:00 ERROR cart: KeyError 'user_id' in cart.py line 88
2026-10-01 09:15:02 INFO  http: GET /health 200 2ms
2026-10-01 09:20:41 WARN  disk: /var/lib/app is 91% full
2026-10-01 09:22:10 INFO  auth: user alice logged in
2026-10-01 09:22:55 INFO  auth: user bob logged in
2026-10-01 09:23:30 WARN  auth: 3 failed logins for user admin from 203.0.113.50
2026-10-01 09:25:00 ERROR mail: smtp.internal:587 connection timed out
2026-10-01 09:30:00 INFO  jobs: cleanup removed 120 temp files
2026-10-01 09:31:07 INFO  worker: worker 3 recovered from error, restarting
2026-10-01 09:35:12 INFO  http: GET /api/cart 200 51ms
2026-10-01 09:40:00 ERROR db: too many connections (max 100)
2026-10-01 09:40:01 ERROR http: POST /api/orders 500 Internal Server Error
2026-10-01 09:41:00 INFO  server: config reloaded
2026-10-01 09:45:30 INFO  http: GET /health 200 2ms
EOF

# ---------- logs/access.log: 300 web server requests in the nginx "combined" format ----------
# Made with arithmetic, not random numbers, so it is identical everywhere.
# Some clients send far more requests than others (weights), like real traffic.
ips=(203.0.113.7 203.0.113.7 203.0.113.7 203.0.113.7 203.0.113.7 203.0.113.7 203.0.113.7
     198.51.100.23 198.51.100.23 198.51.100.23 198.51.100.23 198.51.100.23
     192.0.2.44 192.0.2.44 192.0.2.44 203.0.113.50 203.0.113.50 198.51.100.8 192.0.2.10 10.0.0.5)
paths=(/ /index.html /api/products /api/cart /api/orders /login /static/app.js /health)
for ((i = 0; i < 300; i++)); do
  ip=${ips[$(((i * 7 + i / 13) % 20))]}
  p=${paths[$(((i * 3 + i / 11) % 8))]}
  # 192.0.2.44 is a scanner looking for WordPress; 203.0.113.50 keeps trying to log in
  if [ "$ip" = 192.0.2.44 ] && [ $((i % 2)) -eq 0 ]; then p=/wp-login.php; fi
  if [ "$ip" = 203.0.113.50 ]; then p=/login; fi
  method=GET
  status=200
  size=$((512 + (i * 37) % 4000))
  if [ "$p" = /api/orders ] || [ "$p" = /login ]; then method=POST; fi
  if [ "$p" = /wp-login.php ]; then status=404; size=153
  elif [ "$p" = /login ] && [ "$ip" = 203.0.113.50 ]; then status=401; size=61
  elif [ "$p" = /api/cart ] && [ $((i % 3)) -eq 0 ]; then status=500; size=88
  elif [ "$p" = /api/orders ] && [ $((i % 4)) -eq 0 ]; then status=502; size=157
  elif [ "$p" = / ] && [ $((i % 5)) -eq 0 ]; then status=301; size=169
  fi
  agent="Mozilla/5.0 (X11; Linux x86_64)"
  if [ "$ip" = 192.0.2.44 ]; then agent="curl/8.5.0"; fi
  printf '%s - - [01/Oct/2026:%02d:%02d:%02d +0000] "%s %s HTTP/1.1" %d %d "-" "%s"\n' \
    "$ip" $((9 + i / 60)) $((i % 60)) $(((i % 5) * 12)) "$method" "$p" "$status" "$size" "$agent"
done > logs/access.log

# ---------- logs/syslog: a few system log lines like /var/log/syslog on Debian/Ubuntu ----------
cat > logs/syslog <<'EOF'
Oct  1 09:00:00 web-01 systemd[1]: Starting nginx.service - A high performance web server...
Oct  1 09:00:00 web-01 nginx[812]: nginx: the configuration file /etc/nginx/nginx.conf syntax is ok
Oct  1 09:00:01 web-01 systemd[1]: Started nginx.service - A high performance web server.
Oct  1 09:05:12 web-01 sshd[1201]: Accepted publickey for deploy from 198.51.100.8 port 53122 ssh2
Oct  1 09:14:58 web-01 kernel: [ 3021.554123] Out of memory: Killed process 2210 (worker) total-vm:2048000kB
Oct  1 09:15:00 web-01 systemd[1]: app.service: Main process exited, code=killed, status=9/KILL
Oct  1 09:15:00 web-01 systemd[1]: app.service: Failed with result 'signal'.
Oct  1 09:15:05 web-01 systemd[1]: app.service: Scheduled restart job, restart counter is at 1.
Oct  1 09:15:05 web-01 systemd[1]: Started app.service - Sample web app.
Oct  1 09:23:29 web-01 sshd[1388]: Failed password for invalid user admin from 203.0.113.50 port 40112 ssh2
Oct  1 09:23:30 web-01 sshd[1388]: Failed password for invalid user admin from 203.0.113.50 port 40112 ssh2
Oct  1 09:23:31 web-01 sshd[1388]: Failed password for invalid user admin from 203.0.113.50 port 40112 ssh2
Oct  1 09:30:00 web-01 CRON[1502]: (deploy) CMD (/home/deploy/cleanup.sh)
EOF

# ---------- older logs, one of them compressed ----------
head -n 10 logs/app.log > logs/old/app.log.1
head -n 5 logs/app.log > logs/old/app.log.2
if command -v gzip > /dev/null; then gzip logs/old/app.log.2; fi
# A large debug log for "find big files" practice. It's a sparse file: it says 120M but uses almost no disk,
# which is itself a lesson (compare ls -lh with du -h on it).
truncate -s 120M logs/huge-debug.log

# ---------- config ----------
cat > config/app.conf <<'EOF'
# app.conf: settings for the sample app
port=8080
db_host=db.internal
db_port=5432
log_level=info
cache_ttl=300
# feature flags
feature_search=on
feature_beta=off
EOF
cat > config/nginx-site.conf <<'EOF'
server {
    listen 80;
    server_name shop.example.com;

    location / {
        proxy_pass http://127.0.0.1:8080;
        proxy_set_header Host $host;
    }

    location /static/ {
        root /var/www/shop;
    }
}
EOF
cat > config/app.env <<'EOF'
APP_ENV=staging
APP_PORT=8080
DB_HOST=db.internal
LOG_LEVEL=debug
EOF
cat > config/app.service <<'EOF'
[Unit]
Description=Sample web app
After=network-online.target
Wants=network-online.target

[Service]
User=app
WorkingDirectory=/opt/app
EnvironmentFile=/etc/app/app.env
ExecStart=/opt/app/venv/bin/python /opt/app/server.py
Restart=on-failure

[Install]
WantedBy=multi-user.target
EOF

# ---------- data ----------
cat > data/users.csv <<'EOF'
name,role,team,shell
alice,admin,platform,/bin/bash
bob,developer,payments,/bin/bash
carol,developer,search,/bin/zsh
dave,admin,platform,/bin/bash
erin,analyst,data,/bin/sh
frank,developer,payments,/bin/bash
grace,developer,platform,/bin/zsh
heidi,admin,security,/bin/bash
EOF
cat > data/servers.txt <<'EOF'
web-01
web-02
db-01
web-01
cache-01
web-03
db-01
web-02
web-01
EOF
cat > data/passwd <<'EOF'
root:x:0:0:root:/root:/bin/bash
daemon:x:1:1:daemon:/usr/sbin:/usr/sbin/nologin
www-data:x:33:33:www-data:/var/www:/usr/sbin/nologin
sshd:x:110:65534::/run/sshd:/usr/sbin/nologin
alice:x:1000:1000:Alice:/home/alice:/bin/bash
bob:x:1001:1001:Bob:/home/bob:/bin/bash
deploy:x:1002:1002:Deploy user:/home/deploy:/bin/bash
nginx:x:998:998:nginx user:/var/lib/nginx:/sbin/nologin
EOF
cat > data/orders.json <<'EOF'
[
  {"id": 1041, "status": "paid", "total": 25, "user": "alice"},
  {"id": 1042, "status": "failed", "total": 60, "user": "bob"},
  {"id": 1043, "status": "paid", "total": 12, "user": "carol"},
  {"id": 1044, "status": "refunded", "total": 40, "user": "alice"},
  {"id": 1045, "status": "failed", "total": 18, "user": "dave"}
]
EOF

# ---------- scripts ----------
cat > scripts/backup.sh <<'EOF'
#!/usr/bin/env bash
# backup.sh: copies the config folder into backups/ with today's date in the name.
set -euo pipefail
src="config"
dest="backups/config-$(date +%F)"
mkdir -p backups
cp -r "$src" "$dest"
echo "Backed up $src to $dest"
EOF
cat > scripts/count-errors.sh <<'EOF'
#!/usr/bin/env bash
# count-errors.sh FILE: prints how many lines of FILE contain ERROR.
set -euo pipefail
if [ $# -ne 1 ]; then
  echo "usage: $0 FILE" >&2
  exit 2
fi
if [ ! -f "$1" ]; then
  echo "$0: $1: no such file" >&2
  exit 1
fi
n=$(grep -c "ERROR" "$1" || true)
echo "$1: $n errors"
EOF
chmod +x scripts/count-errors.sh
# broken.sh was saved on Windows: every line ends in \r\n. Running it is a troubleshooting challenge.
printf '#!/usr/bin/env bash\r\necho "deploy step 1 done"\r\n' > scripts/broken.sh
chmod +x scripts/broken.sh

# ---------- a tiny project to search through ----------
cat > project/README.md <<'EOF'
# shop-api

A small sample API used in the Stackwise Linux lessons.
Run it with: python3 src/app.py
EOF
cat > project/src/app.py <<'EOF'
import os
from utils import load_config

# TODO: read the port from APP_PORT instead of the config file
config = load_config("config/app.conf")
port = int(config.get("port", "8080"))

def handle(path):
    if path == "/health":
        return 200, "ok"
    # TODO: return 404 for unknown paths
    return 500, "error: no route for " + path

print("listening on port", port)
EOF
cat > project/src/utils.py <<'EOF'
def load_config(path):
    values = {}
    with open(path) as f:
        for line in f:
            line = line.strip()
            if not line or line.startswith("#"):
                continue
            key, _, value = line.partition("=")
            values[key] = value
    return values
EOF
cat > project/tests/test_app.py <<'EOF'
from app import handle

def test_health():
    assert handle("/health") == (200, "ok")
EOF
printf '.env\n__pycache__/\n*.log\n' > project/.gitignore
printf 'APP_PORT=8080\nDB_PASSWORD=change-me\n' > project/.env.example

# ---------- docs, hidden files and names with spaces ----------
printf 'Things to remember:\n- quote file names with spaces\n- check the path before rm\n' > "docs/My Notes.txt"
printf '# Release notes\n\n## v2.4.1\n- fixed cart totals\n- faster search\n' > docs/release-notes.md
printf 'theme=dark\n' > .hidden-config

# ---------- permissions ----------
printf 'db_password=not-a-real-password\n' > perm/secret.txt
chmod 600 perm/secret.txt
printf 'read me, but you cannot change me\n' > perm/readonly.txt
chmod 444 perm/readonly.txt
printf '#!/usr/bin/env bash\necho "it runs"\n' > perm/run-me.sh
chmod 644 perm/run-me.sh

cat > README.txt <<'EOF'
Stackwise Linux practice lab
============================
logs/      app.log, access.log (300 web requests), syslog, old/ (rotated logs), huge-debug.log (sparse, 120M)
config/    app.conf, app.env, nginx-site.conf, app.service (a systemd unit to read, not to install)
data/      users.csv, servers.txt, passwd (a fake /etc/passwd), orders.json
scripts/   backup.sh (not executable yet), count-errors.sh, broken.sh (has a bug to find)
project/   a tiny Python project with TODOs to search for
docs/      "My Notes.txt" (a name with a space) and release-notes.md
perm/      secret.txt (600), readonly.txt (444), run-me.sh (644)
Everything here is fake and safe to break. Start over: cd ~ && rm -rf ~/linux-lab && bash setup.sh
EOF

echo "Lab ready in $LAB"
echo "Next: cd \"$LAB\" && ls"
