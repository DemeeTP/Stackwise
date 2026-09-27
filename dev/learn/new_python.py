from build import watch, sources

NEW_CHAPTERS = [
{
'title': 'Virtual environments & packages',
'html': r'''
<p class="learn-lead">Almost every real Python project uses packages from PyPI, and every project needs its own versions of them. A virtual environment is the standard way to keep those packages separate per project, and on Ubuntu 24.04 it's no longer optional: plain <code>pip install</code> outside one is refused.</p>

<h4>Why virtual environments exist</h4>
<p>Without one, <code>pip install</code> puts packages into the Python that came with the operating system. That causes three problems:</p>
<ul>
<li><b>Version clashes:</b> project A needs <code>requests</code> 2.28, project B needs 2.32. One Python can only have one version installed.</li>
<li><b>Breaking the OS:</b> Ubuntu's own tools are written in Python and installed with <code>apt</code>. Upgrading a library under them with pip can break them.</li>
<li><b>No record:</b> nobody knows which packages the project actually needs, so it won't run on the next machine.</li>
</ul>
<p>A <b>virtual environment</b> (venv) is a folder containing its own <code>python</code>, its own <code>pip</code> and its own <code>site-packages</code> folder where installs go. Each project gets one, usually called <code>.venv</code> inside the project.</p>

<h4>Create, activate, deactivate</h4>
<pre><code>$ cd ~/projects/monitor
$ python3 -m venv .venv                # create it (once per project)
$ source .venv/bin/activate            # Linux / macOS
(.venv) $ which python
/home/demee/projects/monitor/.venv/bin/python
(.venv) $ python -m pip install requests
(.venv) $ deactivate                   # back to the system Python</code></pre>
<p>On Windows the folder is called <code>Scripts</code> instead of <code>bin</code>:</p>
<pre><code>C:\monitor&gt; py -m venv .venv
C:\monitor&gt; .venv\Scripts\activate            &lt;- cmd.exe
PS C:\monitor&gt; .venv\Scripts\Activate.ps1     &lt;- PowerShell</code></pre>
<p>If PowerShell says running scripts is disabled, allow it for your user once with <code>Set-ExecutionPolicy -Scope CurrentUser RemoteSigned</code>.</p>
<p>"Activating" does nothing magic: it puts <code>.venv/bin</code> at the front of your <code>PATH</code> (see the Linux chapter on environment) and adds <code>(.venv)</code> to the prompt. That also means you can skip activation and call the venv's Python directly, which is exactly what you do in cron jobs, systemd services and Dockerfiles:</p>
<pre><code>$ /home/demee/projects/monitor/.venv/bin/python check.py</code></pre>
<p>Add <code>.venv/</code> to <code>.gitignore</code>: it's big, contains machine-specific paths and can always be recreated. For the same reason you can't move or rename a venv folder; delete it and create a new one.</p>

<h4>pip: installing and inspecting</h4>
<pre><code>(.venv) $ pip install requests                 # latest version
(.venv) $ pip install "requests==2.32.3"       # exact version
(.venv) $ pip install "requests&gt;=2.31,&lt;3"     # any version in a range
(.venv) $ pip install --upgrade requests       # newer version of an installed package
(.venv) $ pip uninstall requests
(.venv) $ pip list                             # everything installed
(.venv) $ pip show requests                    # version, location, dependencies</code></pre>
<p>Quote version specifiers: an unquoted <code>&gt;</code> or <code>&lt;</code> is shell redirection. <code>python -m pip</code> is the same as <code>pip</code> but guarantees you're using the pip that belongs to that exact <code>python</code>, which avoids a whole class of "I installed it but it's not found" problems.</p>

<h4>requirements.txt: recording what the project needs</h4>
<pre><code>(.venv) $ pip freeze &gt; requirements.txt
(.venv) $ cat requirements.txt
certifi==2026.7.22
charset-normalizer==3.5.1
idna==3.20
PyYAML==6.0.2
requests==2.32.3
urllib3==2.8.0

# on another machine, or in CI / a Dockerfile:
$ python3 -m venv .venv &amp;&amp; source .venv/bin/activate
(.venv) $ pip install -r requirements.txt</code></pre>
<p><code>pip freeze</code> lists <i>every</i> installed package with its exact version, including dependencies you never asked for (<code>certifi</code>, <code>idna</code> and friends come with <code>requests</code>). Your version numbers will differ from these. Pinning exact versions (<code>==</code>) means the server gets exactly what you tested; without pins, a new release published tomorrow can break a deploy that worked today. You can also write the file by hand with only your direct dependencies:</p>
<pre><code># requirements.txt
requests~=2.32.0      # 2.32.x only: bug fixes yes, new minor version no
PyYAML==6.0.2
# comments and blank lines are allowed</code></pre>
<p>Tools like Poetry and uv add lock files and speed on top of this, but they're built on the same ideas: one isolated environment per project and a recorded list of versions.</p>

<h4>pipx: Python command-line tools</h4>
<p>Some packages are really <i>applications</i> you want as a command everywhere (linters, formatters, <code>httpie</code>), not libraries for one project. <b>pipx</b> installs each one into its own hidden venv and puts just the command on your <code>PATH</code>:</p>
<pre><code>$ sudo apt install pipx
$ pipx ensurepath          # adds ~/.local/bin to PATH (open a new terminal after)
$ pipx install black
$ black --version
$ pipx list                # what's installed
$ pipx upgrade black
$ pipx uninstall black</code></pre>

<h4>Errors you will meet (and how to fix them)</h4>
<p><b>externally-managed-environment</b> on Ubuntu 23.04+ and Debian 12+, when you <code>pip install</code> outside a venv:</p>
<pre><code>$ pip install requests
error: externally-managed-environment

× This environment is externally managed
╰─&gt; To install Python packages system-wide, try apt install
    python3-xyz, where xyz is the package you are trying to
    install.
    ...</code></pre>
<p>This is deliberate (PEP 668): the system Python belongs to <code>apt</code>. Fixes, best first: use a venv; for a library a system tool needs, <code>sudo apt install python3-requests</code>; for a command-line app, <code>pipx install</code>. The flag <code>--break-system-packages</code> exists, but its name is an honest description of what it can do.</p>
<p><b>No venv module</b> on a fresh Ubuntu:</p>
<pre><code>$ python3 -m venv .venv
The virtual environment was not created successfully because ensurepip is not
available.  On Debian/Ubuntu systems, you need to install the python3-venv
package using the following command.

    apt install python3.12-venv
...
$ sudo apt install python3-venv      # installs the right python3.X-venv, then create the venv again</code></pre>
<p>Similarly, <code>pip: command not found</code> or <code>python: command not found</code> outside a venv is normal on Ubuntu 24.04: the command is <code>python3</code>, and pip comes from <code>sudo apt install python3-pip</code>. Inside an activated venv both <code>python</code> and <code>pip</code> exist.</p>
<p><b>ModuleNotFoundError: No module named 'requests'</b> almost always means the package was installed into a <i>different</i> Python from the one running your script: the venv isn't activated, the script runs under <code>sudo</code> or cron (both use the system Python), or your editor picked another interpreter. Ask Python which one it is:</p>
<pre><code>$ python -c "import sys; print(sys.executable)"
$ python -m pip --version    # shows which Python this pip installs into</code></pre>
<p>Also check the <b>import name</b>, which isn't always the package name: <code>pip install PyYAML</code> gives <code>import yaml</code>, <code>pip install python-dotenv</code> gives <code>import dotenv</code>, <code>pip install beautifulsoup4</code> gives <code>import bs4</code>.</p>
''' + sources(
    watch('t8pPdKYpowI', 13227, 'Packages, PyPI and pip'),
    watch('JJmcL1N2KQs', 3906, 'Modules'),
)
},
{
'title': 'JSON, YAML & calling APIs',
'html': r'''
<p class="learn-lead">DevOps is full of structured data: API responses are JSON, Kubernetes manifests and CI pipelines are YAML, and tools talk to each other over HTTP. This chapter goes beyond the quick JSON example from earlier: reading and writing both formats safely, and calling web APIs without your script hanging or crashing on the first network hiccup.</p>

<h4>JSON in and out</h4>
<p>JSON types map directly onto Python types:</p>
<div class="learn-table-wrap"><table class="learn-table"><thead><tr><th>JSON</th><th>Python</th></tr></thead><tbody>
<tr><td>object <code>{"a": 1}</code></td><td><code>dict</code></td></tr>
<tr><td>array <code>[1, 2]</code></td><td><code>list</code> (tuples are written as arrays too)</td></tr>
<tr><td>string, number</td><td><code>str</code>, <code>int</code> / <code>float</code></td></tr>
<tr><td><code>true</code> / <code>false</code> / <code>null</code></td><td><code>True</code> / <code>False</code> / <code>None</code></td></tr>
</tbody></table></div>
<p>The four functions: <code>loads</code>/<code>dumps</code> work with <b>s</b>trings, <code>load</code>/<code>dump</code> work with open files.</p>
<pre><code>import json

text = '{"service": "api", "replicas": 3, "debug": false}'
data = json.loads(text)          # str -&gt; dict
data["debug"]                    # False
data["replicas"] = 5

json.dumps(data)                 # '{"service": "api", "replicas": 5, "debug": false}'
print(json.dumps(data, indent=2, sort_keys=True))
# {
#   "debug": false,
#   "replicas": 5,
#   "service": "api"
# }

json.dumps({"name": "café"})                      # '{"name": "caf\u00e9"}'
json.dumps({"name": "café"}, ensure_ascii=False)  # '{"name": "café"}'</code></pre>
<p><code>indent</code> makes output readable, <code>sort_keys=True</code> keeps key order stable (nice for diffs in git), and <code>ensure_ascii=False</code> keeps non-English letters readable instead of <code>\u</code> codes.</p>

<h4>A config file with defaults</h4>
<pre><code>import json

DEFAULTS = {"port": 8080, "log_level": "INFO", "timeout": 5}

def load_config(path):
    try:
        with open(path, encoding="utf-8") as f:
            user = json.load(f)
    except FileNotFoundError:
        user = {}
    return {**DEFAULTS, **user}    # values from the file win over the defaults

config = load_config("config.json")

with open("config.json", "w", encoding="utf-8") as f:
    json.dump(config, f, indent=2)</code></pre>
<p>From the shell, <code>python3 -m json.tool config.json</code> pretty-prints a file and reports exactly where it's broken, and <code>curl -s URL | python3 -m json.tool</code> does the same for an API response.</p>
<p>Errors you'll see:</p>
<ul>
<li><code>Expecting property name enclosed in double quotes: line 1 column 2 (char 1)</code>: JSON needs double quotes, so <code>{'a': 1}</code> (Python style) is invalid. A trailing comma gives the same message in Python 3.12 (3.13 and newer say <code>Illegal trailing comma</code>).</li>
<li><code>Expecting value: line 1 column 1 (char 0)</code>: the text is empty or isn't JSON at all, typically an HTML error page from an API.</li>
<li><code>TypeError: Object of type datetime is not JSON serializable</code>: convert it first, or pass <code>default=str</code> to <code>dumps</code>.</li>
</ul>

<h4>YAML with PyYAML</h4>
<p>YAML is what humans write config in: CI pipelines, Docker Compose, Kubernetes, Ansible. Install with <code>pip install PyYAML</code>, import as <code>yaml</code>.</p>
<pre><code># services.yaml
timeout: 5
services:
  - name: api
    url: http://localhost:8000/health
  - name: website
    url: https://demee.cc</code></pre>
<pre><code>import yaml

with open("services.yaml", encoding="utf-8") as f:
    config = yaml.safe_load(f)     # -&gt; {'timeout': 5, 'services': [{...}, {...}]}

for svc in config["services"]:
    print(svc["name"], svc["url"])

print(yaml.safe_dump(config, sort_keys=False))   # dict -&gt; YAML text</code></pre>
<ul>
<li>Always use <b><code>safe_load</code></b>. Full <code>yaml.load</code> can build arbitrary Python objects from a file, which is dangerous with untrusted input; in PyYAML 6 it won't even run without an explicit <code>Loader</code>.</li>
<li>Files with several documents separated by <code>---</code> (common in Kubernetes) need <code>yaml.safe_load_all(f)</code>, which yields one dict per document.</li>
<li>YAML indentation must be spaces; a tab gives a <code>ScannerError</code>.</li>
<li>YAML guesses types. <code>country: NO</code> loads as <code>False</code>, <code>yes</code>/<code>on</code> as <code>True</code>, and <code>version: 3.10</code> as the number <code>3.1</code>. Quote anything that must stay text: <code>version: "3.10"</code>.</li>
</ul>

<h4>Calling APIs with requests</h4>
<p><code>requests</code> (<code>pip install requests</code>) is the standard HTTP library. A request has a method (<code>GET</code> to read, <code>POST</code> to create or send), a URL, optional headers and optionally a body; the response has a status code, headers and a body.</p>
<pre><code>import requests

resp = requests.get(
    "https://api.github.com/search/repositories",
    params={"q": "topic:devops", "sort": "stars", "per_page": 5},   # the ?query=string
    headers={"Accept": "application/vnd.github+json"},
    timeout=10,
)
print(resp.url)          # https://api.github.com/search/repositories?q=topic%3Adevops&amp;sort=stars&amp;per_page=5
print(resp.status_code)  # 200
resp.raise_for_status()  # raises HTTPError for any 4xx / 5xx
for repo in resp.json()["items"]:      # .json() parses the body into a dict
    print(repo["full_name"], repo["stargazers_count"])</code></pre>
<ul>
<li><code>params=</code> builds and URL-encodes the query string for you.</li>
<li><b>Always pass <code>timeout=</code></b>. requests has no default timeout, so a server that never answers makes your script wait forever.</li>
<li><code>raise_for_status()</code> turns error status codes into exceptions. Without it, a 404 or 500 looks like a normal response.</li>
<li><code>resp.text</code> is the raw body, <code>resp.headers</code> the response headers (case-insensitive dict).</li>
</ul>
<p>Sending data: <code>json=</code> encodes a dict as JSON and sets <code>Content-Type: application/json</code>, which is what most APIs and chat webhooks expect. <code>data=</code> sends it as an HTML form instead. Secrets come from the environment, never from the code:</p>
<pre><code>import os
import requests

resp = requests.post(
    os.environ["WEBHOOK_URL"],
    json={"text": "Deploy of api finished"},   # Slack uses "text"; Discord uses "content"
    headers={"Authorization": f"Bearer {os.environ['API_TOKEN']}"},
    timeout=10,
)
resp.raise_for_status()</code></pre>

<h4>Handling network errors</h4>
<p>All requests errors inherit from <code>requests.exceptions.RequestException</code>, so you can catch specific ones first and everything else at the end:</p>
<pre><code>import requests

def get_json(url):
    try:
        resp = requests.get(url, timeout=5)
        resp.raise_for_status()
        return resp.json()
    except requests.exceptions.Timeout:
        print(f"{url}: timed out")
    except requests.exceptions.ConnectionError:
        print(f"{url}: could not connect (DNS, refused, network down)")
    except requests.exceptions.HTTPError as e:
        print(f"{url}: HTTP {e.response.status_code}")
    except requests.exceptions.JSONDecodeError:
        print(f"{url}: answered, but not with JSON")
    return None</code></pre>
<p>The GitHub API is a good one to practise on: public data needs no token, but unauthenticated requests are limited to 60 per hour per IP address. Send a token in the <code>Authorization</code> header to get a higher limit, and read <code>resp.headers["X-RateLimit-Remaining"]</code> to see how many calls you have left.</p>

<h4>A realistic script: check every health endpoint</h4>
<p>This reads the <code>services.yaml</code> from above, checks each URL with a couple of retries for network blips, prints a summary and exits non-zero if anything is down, so cron or a CI job can react.</p>
<pre><code>#!/usr/bin/env python3
"""check_services.py - hit every health endpoint listed in services.yaml."""
import sys
import time

import requests
import yaml


def check(url, timeout, retries=2):
    """Return (ok, detail). Retries only connection problems, not HTTP errors."""
    for attempt in range(1, retries + 2):
        try:
            resp = requests.get(url, timeout=timeout)
            resp.raise_for_status()
            ms = resp.elapsed.total_seconds() * 1000
            return True, f"{resp.status_code} in {ms:.0f} ms"
        except requests.exceptions.HTTPError as e:
            return False, f"HTTP {e.response.status_code}"    # it answered: don't retry
        except requests.exceptions.RequestException as e:
            if attempt &gt; retries:
                return False, type(e).__name__
            time.sleep(2 ** attempt)                           # wait 2 s, then 4 s


def main():
    with open("services.yaml", encoding="utf-8") as f:
        config = yaml.safe_load(f)

    timeout = config.get("timeout", 5)
    failed = 0
    for svc in config["services"]:
        ok, detail = check(svc["url"], timeout)
        print(f"{'OK ' if ok else 'BAD'}  {svc['name']:&lt;10} {detail}")
        if not ok:
            failed += 1
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())</code></pre>
<pre><code>$ python check_services.py
OK   api        200 in 3 ms
BAD  website    HTTP 503
BAD  admin      ConnectionError
$ echo $?
1</code></pre>
''' + sources(
    watch('JJmcL1N2KQs', 5457, 'Working with JSON'),
    watch('iYM2zFP3Zn0', 218, 'HTTP request methods'),
    watch('t8pPdKYpowI', 18875, 'Project: API request to GitLab'),
)
},
{
'title': 'Automating the system',
'html': r'''
<p class="learn-lead">Once a shell script needs real error handling, options and logic, Python is usually the better tool. This chapter covers the standard-library modules that replace everyday shell work (files, environment variables, running commands, copying and archiving) and how to wrap them into a proper command-line tool with options, logs and exit codes.</p>

<h4>pathlib: paths as objects</h4>
<p><code>pathlib.Path</code> replaces string juggling with <code>os.path</code>. The <code>/</code> operator joins path parts, and methods do the file work:</p>
<pre><code>from pathlib import Path

logs = Path("/var/log/myapp")
report = Path.home() / "reports" / "daily.txt"      # /home/demee/reports/daily.txt
report.parent.mkdir(parents=True, exist_ok=True)     # like mkdir -p

for f in sorted(logs.glob("*.log")):                 # rglob() searches subfolders too
    print(f"{f.name:&lt;20} {f.stat().st_size / 1024:8.1f} KB")

report.write_text("all good\n")                      # create / overwrite
text = report.read_text()

p = Path("/etc/nginx/sites-available/site.conf")
p.name, p.stem, p.suffix    # ('site.conf', 'site', '.conf')
p.parent                    # PosixPath('/etc/nginx/sites-available')
p.exists(), p.is_file(), p.is_dir()
p.with_suffix(".bak")       # PosixPath('/etc/nginx/sites-available/site.bak')
Path("old.tmp").unlink(missing_ok=True)              # delete, no error if already gone</code></pre>
<p><code>f.stat()</code> gives file details: <code>st_size</code> in bytes and <code>st_mtime</code>, the last-modified time in seconds since 1970, which you compare with <code>time.time()</code> to find old files.</p>

<h4>Environment variables</h4>
<pre><code>import os

db_host = os.environ["DB_HOST"]                    # KeyError if missing: fail early and loudly
port = int(os.environ.get("PORT", "8080"))         # default if missing; values are ALWAYS strings
debug = os.environ.get("DEBUG", "").lower() in ("1", "true", "yes")</code></pre>
<p>Watch the last line: <code>bool("false")</code> is <code>True</code>, because any non-empty string is truthy, so compare the text explicitly. Assigning <code>os.environ["X"] = "1"</code> affects your script and the commands it starts, never the shell that ran it.</p>

<h4>Running commands with subprocess</h4>
<pre><code>import subprocess

result = subprocess.run(
    ["systemctl", "is-active", "nginx"],   # a list: program, then each argument
    capture_output=True,                   # collect stdout/stderr instead of printing them
    text=True,                             # give str, not bytes
)
result.returncode          # 0 if active, non-zero otherwise
result.stdout.strip()      # 'active', 'inactive', 'failed'...

try:
    commit = subprocess.run(
        ["git", "rev-parse", "--short", "HEAD"],
        capture_output=True, text=True, check=True, timeout=30,
    ).stdout.strip()
except FileNotFoundError:
    print("git is not installed")
except subprocess.CalledProcessError as e:     # raised by check=True on a non-zero exit
    print(f"git failed ({e.returncode}): {e.stderr.strip()}")
except subprocess.TimeoutExpired:
    print("git took too long")</code></pre>
<ul>
<li>Without <code>check=True</code> a failing command is silently ignored unless you look at <code>returncode</code> yourself. It's the Python version of <code>set -e</code>.</li>
<li>Pass arguments as a <b>list</b>. <code>shell=True</code> with a string lets the shell interpret it, so a file name like <code>x; rm -rf ~</code> coming from user input would run as a command. Only use it for fixed strings where you really need pipes or wildcards.</li>
<li><code>shutil.which("docker")</code> returns the path of a command or <code>None</code>, handy to check before calling it.</li>
</ul>

<h4>shutil: copying, moving, archiving, disk space</h4>
<pre><code>import shutil

shutil.copy2("app.conf", "app.conf.bak")                  # copy a file, keeping timestamps
shutil.copytree("site", "site-backup", dirs_exist_ok=True) # copy a whole folder
shutil.move("report.txt", "archive/")                     # move or rename
shutil.make_archive("backup-2026-09-27", "gztar", root_dir="app")
#   -&gt; backup-2026-09-27.tar.gz with the contents of app/
usage = shutil.disk_usage("/")                            # total, used, free (bytes)
print(f"{usage.free / 1e9:.1f} GB free")
shutil.rmtree("build")                                    # rm -r: no confirmation, no undo</code></pre>

<h4>argparse: a real command-line interface</h4>
<p><code>sys.argv</code> is the raw list of arguments; <code>argparse</code> turns it into named options with types, defaults, validation and an automatic <code>--help</code>. The full script at the end of this chapter uses it; the core is:</p>
<pre><code>import argparse
from pathlib import Path

p = argparse.ArgumentParser(description="Delete old log files.")
p.add_argument("directory", type=Path)                   # positional, required
p.add_argument("--days", type=int, default=14)           # optional, converted to int
p.add_argument("--dry-run", action="store_true")         # flag: False unless given
args = p.parse_args()                                    # --dry-run becomes args.dry_run</code></pre>
<p>Bad input is handled for you: <code>--days abc</code> prints <code>error: argument --days: invalid int value: 'abc'</code> and exits with code 2. One quirk: help texts are %-formatted, so a literal percent sign must be written <code>%%</code>.</p>

<h4>logging instead of print</h4>
<pre><code>import logging

logging.basicConfig(level=logging.INFO,
                    format="%(asctime)s %(levelname)s %(message)s")
log = logging.getLogger("backup")

log.debug("hidden: DEBUG is below the INFO level")
log.info("backing up %s", "/srv/app")        # values passed separately, formatted by logging
log.warning("disk is %d%% full", 85)
try:
    1 / 0
except ZeroDivisionError:
    log.exception("backup failed")           # ERROR level plus the full traceback</code></pre>
<pre><code>2026-09-27 10:15:02,114 INFO backing up /srv/app
2026-09-27 10:15:02,114 WARNING disk is 85% full
2026-09-27 10:15:02,114 ERROR backup failed
Traceback (most recent call last):
  ...
ZeroDivisionError: division by zero</code></pre>
<p>Levels from least to most serious: DEBUG, INFO, WARNING, ERROR, CRITICAL. Only messages at or above the configured level appear, so you can turn on detail with <code>level=logging.DEBUG</code> without touching the rest of the code. Without <code>basicConfig</code> only warnings and above are shown. Logging writes to <b>stderr</b> by default, which systemd captures into the journal and cron sends wherever you redirected <code>2&gt;&amp;1</code>; add <code>filename="app.log"</code> to write to a file instead.</p>

<h4>Exit codes with sys.exit</h4>
<p>Like a shell script, a Python script tells the caller whether it worked through its exit code. <code>sys.exit(0)</code> is success, <code>sys.exit(1)</code> (or any other number) is failure, and <code>sys.exit("message")</code> prints the message to stderr and exits with 1. An unhandled exception also exits with 1. The clean pattern is a <code>main()</code> that <i>returns</i> the code.</p>

<h4>Putting it together: log cleanup with a disk alert</h4>
<pre><code>#!/usr/bin/env python3
"""Delete old rotated log files, then warn if the disk is still too full."""
import argparse
import logging
import shutil
import sys
import time
from pathlib import Path

log = logging.getLogger("cleanup")


def parse_args():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("directory", type=Path, help="folder to clean, e.g. /var/log/myapp")
    p.add_argument("--days", type=int, default=14,
                   help="delete files older than this many days (default: 14)")
    p.add_argument("--pattern", default="*.gz",
                   help="which files may be deleted (default: *.gz)")
    p.add_argument("--threshold", type=int, default=90,
                   help="disk usage %% that counts as a problem (default: 90)")
    p.add_argument("--dry-run", action="store_true",
                   help="only show what would be deleted")
    return p.parse_args()


def old_files(directory, pattern, days):
    cutoff = time.time() - days * 24 * 60 * 60
    for path in directory.glob(pattern):
        if path.is_file() and path.stat().st_mtime &lt; cutoff:
            yield path


def main():
    args = parse_args()
    logging.basicConfig(level=logging.INFO,
                        format="%(asctime)s %(levelname)s %(message)s")

    if not args.directory.is_dir():
        log.error("%s is not a directory", args.directory)
        return 2

    freed = 0
    for path in old_files(args.directory, args.pattern, args.days):
        size = path.stat().st_size
        if args.dry_run:
            log.info("would delete %s (%d KB)", path, size // 1024)
        else:
            try:
                path.unlink()
            except PermissionError:
                log.warning("no permission to delete %s", path)
                continue
            log.info("deleted %s", path)
        freed += size
    log.info("%s %.1f MB", "would free" if args.dry_run else "freed", freed / 1_000_000)

    usage = shutil.disk_usage(args.directory)
    percent = usage.used / (usage.used + usage.free) * 100   # same formula as df
    if percent &gt;= args.threshold:
        log.error("disk is %.0f%% full (threshold %d%%)", percent, args.threshold)
        return 1
    log.info("disk is %.0f%% full, ok", percent)
    return 0


if __name__ == "__main__":
    sys.exit(main())</code></pre>
<pre><code>$ python3 cleanup_logs.py /var/log/myapp --days 30 --dry-run
2026-09-27 10:20:11,482 INFO would delete /var/log/myapp/app.log.5.gz (292 KB)
2026-09-27 10:20:11,482 INFO would delete /var/log/myapp/app.log.6.gz (288 KB)
2026-09-27 10:20:11,483 INFO would free 0.6 MB
2026-09-27 10:20:11,483 INFO disk is 29% full, ok

# happy with the list? schedule it (crontab -e) and keep its log:
30 4 * * * /usr/bin/python3 /opt/scripts/cleanup_logs.py /var/log/myapp --days 30 &gt;&gt; /var/log/cleanup.log 2&gt;&amp;1</code></pre>
<p>Design choices worth copying: a <code>--dry-run</code> flag for anything that deletes, one exit code per outcome (0 fine, 1 disk still full, 2 bad input, the same code argparse uses), a permission problem on one file logged instead of crashing the whole run, and only the standard library, so it runs with the system <code>python3</code> and needs no virtual environment on the server. The disk percentage uses <code>used / (used + free)</code> because that's how <code>df</code> computes <code>Use%</code>: part of the disk is reserved for root, so <code>used / total</code> would look lower than what <code>df</code> shows.</p>
''' + sources(
    watch('guCFLTU-XRM', 95, 'Use case: scripting and automation'),
    watch('guCFLTU-XRM', 305, 'Use case: monitoring and alerting'),
    watch('JJmcL1N2KQs', 5177, 'Working with files'),
)
},
]
