# v172: extra sections for Python chapters 1-5, for people who have never programmed.
# Inserted before each chapter's "Go deeper" links by topic_python.py. Titles don't change, so chapter ids
# (and everyone's read ticks) stay the same.

def tryit(*items):
    """A 'Try it yourself' box: (task_html, answer_html) pairs; answers stay hidden until opened."""
    out = '<div class="learn-try"><h4>Try it yourself</h4><ol>'
    for task, answer in items:
        out += '<li><p>' + task + '</p><details><summary>Show an answer</summary>' + answer + '</details></li>'
    return out + '</ol></div>'


CH1 = r'''
<h4>Your first program, step by step</h4>
<p>Make a file called <code>hello.py</code> (in VS Code, or <code>nano hello.py</code> in the terminal) and type this in:</p>
<pre><code># hello.py: my first script
name = input("What's your name? ")
servers = 3
print(f"Hi {name}! You look after {servers} servers.")</code></pre>
<pre><code>$ python3 hello.py
What's your name? Demee
Hi Demee! You look after 3 servers.</code></pre>
<p>Line by line: the first line is a <b>comment</b>, ignored by Python. <code>input()</code> prints the question, waits for you to type and press Enter, and gives back what you typed as a string, which is stored in <code>name</code>. <code>servers = 3</code> stores a number. The last line builds a sentence with an f-string and prints it. Python ran the lines from top to bottom, exactly once each; everything else in programming is about changing that order (decisions and loops, chapter 3).</p>

<h4>Reading error messages</h4>
<p>Errors aren't failure, they're Python telling you exactly what's wrong. Change <code>{name}</code> to <code>{nme}</code> and run it again:</p>
<pre><code>Traceback (most recent call last):
  File "hello.py", line 4, in &lt;module&gt;
    print(f"Hi {nme}! You look after {servers} servers.")
NameError: name 'nme' is not defined. Did you mean: 'name'?</code></pre>
<p>Read it <b>from the bottom up</b>. The last line says what went wrong (<code>NameError</code>: a name Python doesn't know), and the lines above say where (<code>line 4</code>). The errors you'll meet most at the start:</p>
<ul>
<li><b><code>SyntaxError</code></b>: Python can't even read the line. Usually a missing quote, bracket or colon. Look at the line it names <i>and the one before it</i>.</li>
<li><b><code>IndentationError</code></b>: a block isn't lined up, or tabs and spaces are mixed.</li>
<li><b><code>NameError</code></b>: a typo in a name, or using a variable before giving it a value.</li>
<li><b><code>TypeError: can only concatenate str (not "int") to str</code></b>: you tried <code>"Total: " + 5</code>. Text and numbers don't add; use an f-string (<code>f"Total: {5}"</code>) or <code>str(5)</code>.</li>
<li><b><code>ValueError: invalid literal for int()</code></b>: <code>int("abc")</code>, converting text that isn't a number.</li>
</ul>

<h4>Naming things</h4>
<p>Names may contain letters, digits and underscores but can't start with a digit, and they're case-sensitive (<code>Port</code> and <code>port</code> are different). Python style is <b>snake_case</b>: <code>max_retries</code>, <code>server_name</code>. Values that never change are written in capitals by convention, <code>TIMEOUT = 30</code>. Good names make code read like a sentence; <code>x</code> and <code>data2</code> make you guess.</p>
''' + tryit(
    ('Ask for a server name and a port, then print a line like <code>web-01 listens on 8080</code>.',
     '<pre><code>server = input("Server: ")\nport = input("Port: ")\nprint(f"{server} listens on {port}")</code></pre>'),
    ('Ask how many servers there are and what one costs per month (it can have cents), then print the total cost. Remember <code>input()</code> always gives text.',
     '<pre><code>count = int(input("How many servers? "))\nprice = float(input("Price per server: "))\nprint(f"Total: {count * price}")</code></pre>'),
    ('This line crashes. Why, and how do you fix it? <code>print("You have " + 3 + " alerts")</code>',
     '<p>It\'s a <code>TypeError</code>: <code>+</code> can\'t join text and a number. Use <code>print(f"You have {3} alerts")</code> or <code>print("You have " + str(3) + " alerts")</code>.</p>'),
)

CH2 = r'''
<h4>Operators at work</h4>
<p>Here's a small, realistic calculation: how full is a disk, as a percentage with one decimal?</p>
<pre><code>used_gb = 412
total_gb = 500
percent = used_gb / total_gb * 100        # 82.39999999999999
print(f"Disk is {round(percent, 1)}% full")   # Disk is 82.4% full
print("warning" if percent &gt; 80 else "ok")   # warning: a one-line if/else</code></pre>
<p>A few built-in functions do a lot of everyday maths for you: <code>round(x, 1)</code>, <code>min(a, b)</code>, <code>max(list)</code>, <code>sum(list)</code> and <code>abs(-5)</code>.</p>

<h4>Common mistakes</h4>
<ul>
<li><b><code>=</code> versus <code>==</code></b>: one equals sign <i>stores</i> a value, two <i>compare</i>. <code>if status = "ok":</code> is a <code>SyntaxError</code>; you meant <code>==</code>.</li>
<li><b>Decimals aren't exact</b>: <code>0.1 + 0.2</code> gives <code>0.30000000000000004</code>, because computers store decimals in binary. Round before you display, and don't test floats with <code>==</code>; use <code>abs(a - b) &lt; 0.0001</code>.</li>
<li><b>Text that looks like a number</b>: <code>"10" == 10</code> is <code>False</code>, and <code>"10" &lt; 5</code> is a <code>TypeError</code>. Values from files, <code>input()</code> and command arguments are text until you convert them.</li>
<li><b>Floor division with negatives</b>: <code>-7 // 2</code> is <code>-4</code>, not <code>-3</code>. It rounds down, towards minus infinity.</li>
</ul>
''' + tryit(
    ('Write one line that is <code>True</code> only when <code>port</code> is a valid port number (1 to 65535).',
     '<pre><code>1 &lt;= port &lt;= 65535</code></pre><p>Chained comparisons read just like maths.</p>'),
    ('<code>filename = "backup-2026-09-30.tar.gz"</code>. Use slicing to get the date part <code>2026-09-30</code>.',
     '<pre><code>filename[7:17]</code></pre><p>Count from 0: the date starts at position 7 and the slice stops before 17.</p>'),
    ('Without running it, what do these give: <code>7 // 2</code>, <code>7 % 2</code>, <code>2 ** 10</code>, <code>bool("")</code>?',
     '<p><code>3</code>, <code>1</code>, <code>1024</code> and <code>False</code> (an empty string is falsy).</p>'),
)

CH3 = r'''
<h4>Tracing a loop by hand</h4>
<p>When a loop confuses you, play computer: write down each variable after every step. Here's a loop that adds up response times:</p>
<pre><code>times = [120, 80, 200]
total = 0
for t in times:
    total = total + t
print(total)   # 400</code></pre>
<div class="learn-table-wrap"><table class="learn-table"><thead><tr><th>Step</th><th><code>t</code></th><th><code>total</code> after the step</th></tr></thead>
<tbody><tr><td>before the loop</td><td>(none)</td><td>0</td></tr><tr><td>1st time round</td><td>120</td><td>120</td></tr><tr><td>2nd time round</td><td>80</td><td>200</td></tr><tr><td>3rd time round</td><td>200</td><td>400</td></tr></tbody></table></div>
<p>Most loops follow one of a few patterns, and recognising them makes code much easier to write:</p>
<pre><code># count: how many match?
down = 0
for s in statuses:
    if s != "up":
        down += 1

# find: stop at the first match
first_error = None
for line in lines:
    if "ERROR" in line:
        first_error = line
        break

# collect: build a new list
big = []
for f in files:
    if f["size_mb"] &gt; 100:
        big.append(f["name"])</code></pre>

<h4>Why functions are worth it</h4>
<p>The moment you copy and paste a block of code, it's time for a function. Copied code means every fix has to be made twice, and one copy always gets forgotten. A function also gives the logic a name, so the rest of the script reads like a description of what it does:</p>
<pre><code>def is_valid_port(port):
    return 1 &lt;= port &lt;= 65535

def parse_address(text):
    host, port = text.split(":")       # "db-01:5432" -&gt; "db-01", "5432"
    return host, int(port)             # a function can return several values

host, port = parse_address("db-01:5432")
if not is_valid_port(port):
    print("bad port")</code></pre>
<p>Small functions that each do one job, with clear names, are the main difference between a script that's easy to change and one nobody wants to touch.</p>
''' + tryit(
    ('Print the numbers 1 to 20, but print <code>check</code> instead of every multiple of 5.',
     '<pre><code>for n in range(1, 21):\n    if n % 5 == 0:\n        print("check")\n    else:\n        print(n)</code></pre>'),
    ('Write a function <code>status(cpu)</code> that returns <code>"critical"</code> above 90, <code>"warning"</code> above 70, and <code>"ok"</code> otherwise.',
     '<pre><code>def status(cpu):\n    if cpu &gt; 90:\n        return "critical"\n    if cpu &gt; 70:\n        return "warning"\n    return "ok"</code></pre><p>Each <code>return</code> ends the function, so no <code>elif</code> is needed.</p>'),
    ('Use a <code>while</code> loop to count down from 5 to 1, then print <code>go!</code>.',
     '<pre><code>n = 5\nwhile n &gt; 0:\n    print(n)\n    n -= 1\nprint("go!")</code></pre>'),
)

CH4 = r'''
<h4>Nested data: what APIs and configs really look like</h4>
<p>Real data is collections inside collections. A list of servers from an API, a JSON file or a YAML config usually looks like this, a <b>list of dicts</b>:</p>
<pre><code>servers = [
    {"name": "web-01", "env": "prod", "cpu": 35, "tags": ["nginx"]},
    {"name": "web-02", "env": "prod", "cpu": 91, "tags": ["nginx", "canary"]},
    {"name": "db-01",  "env": "dev",  "cpu": 12, "tags": []},
]

servers[1]["name"]            # 'web-02': position 1 in the list, then the "name" key
servers[1]["tags"][0]         # 'nginx'

for s in servers:
    if s["cpu"] &gt; 80:
        print(s["name"], "is busy")

prod = [s["name"] for s in servers if s["env"] == "prod"]   # ['web-01', 'web-02']</code></pre>
<p>Read access paths left to right, one step at a time: <code>servers[1]</code> is a dict, so <code>["tags"]</code> is a list, so <code>[0]</code> is its first item. When a key might be missing, <code>s.get("owner", "nobody")</code> avoids a <code>KeyError</code>.</p>

<h4>Copying versus sharing</h4>
<p>Assigning a list to another name doesn't copy it; both names point at the same list:</p>
<pre><code>a = ["web-01"]
b = a
b.append("web-02")
print(a)          # ['web-01', 'web-02']: a changed too!
c = a.copy()      # a real, separate copy (or list(a))</code></pre>
<p>This surprises everyone once. If a function changes a list you passed in, the caller sees the change.</p>

<h4>Sorting and counting</h4>
<pre><code>by_cpu = sorted(servers, key=lambda s: s["cpu"], reverse=True)   # busiest first
by_cpu[0]["name"]                                                # 'web-02'

from collections import Counter
levels = ["INFO", "ERROR", "INFO", "WARN", "ERROR", "ERROR"]
Counter(levels)                    # Counter({'ERROR': 3, 'INFO': 2, 'WARN': 1})
Counter(levels).most_common(1)     # [('ERROR', 3)]</code></pre>
<p><code>sorted()</code> returns a new list and leaves the original alone; <code>list.sort()</code> sorts in place and returns <code>None</code>. The <code>key</code> is a small function that says what to sort by; <code>lambda s: s["cpu"]</code> is a one-line function that takes a server and returns its CPU.</p>
''' + tryit(
    ('From the <code>servers</code> list above, make a list of the names of servers that have the tag <code>"nginx"</code>.',
     '<pre><code>[s["name"] for s in servers if "nginx" in s["tags"]]</code></pre>'),
    ('Count how many lines in <code>lines</code> contain <code>"ERROR"</code>, without using <code>Counter</code>.',
     '<pre><code>errors = 0\nfor line in lines:\n    if "ERROR" in line:\n        errors += 1</code></pre><p>Or in one line: <code>sum(1 for line in lines if "ERROR" in line)</code>.</p>'),
    ('Remove duplicate IP addresses from a list but keep the order they first appeared in.',
     '<pre><code>unique = list(dict.fromkeys(ips))</code></pre><p>A <code>set</code> would remove duplicates too, but forgets the order. Dict keys keep it.</p>'),
)

CH5 = r'''
<h4>A class you'd actually write</h4>
<p>Use a class when some data and the functions that work on it belong together, and you'll have several of them. A health check for a list of URLs is a good fit: each check has a URL, remembers its last result, and knows how to run itself.</p>
<pre><code>import urllib.request

class HealthCheck:
    def __init__(self, url, timeout=5):
        self.url = url
        self.timeout = timeout
        self.last_status = None

    def run(self):
        try:
            with urllib.request.urlopen(self.url, timeout=self.timeout) as r:
                self.last_status = r.status
        except Exception as e:
            self.last_status = f"failed: {e}"
        return self.last_status

    def __repr__(self):                       # how it looks when printed
        return f"HealthCheck({self.url!r}, last={self.last_status})"

checks = [HealthCheck("https://example.com"), HealthCheck("https://example.org")]
for c in checks:
    c.run()
print(checks)</code></pre>
<p>If there's no state to remember and you only need one action, a plain function is simpler. Plenty of good DevOps scripts never define a class at all.</p>

<h4>with: clean-up that always happens</h4>
<p><code>with open(...) as f:</code> opens a file and guarantees it's closed when the block ends, even if an error happens inside it. The same pattern is used for network connections, locks and temporary folders, so whenever a library offers <code>with</code>, use it.</p>
<pre><code>with open("hosts.txt") as f:
    hosts = [line.strip() for line in f if line.strip()]
# the file is closed here, whatever happened above</code></pre>

<h4>Your own exceptions</h4>
<p>For problems specific to your script, define your own exception type. Code calling yours can then catch exactly that problem and nothing else:</p>
<pre><code>class ConfigError(Exception):
    pass

def load_port(config):
    if "port" not in config:
        raise ConfigError("config has no 'port'")
    return int(config["port"])

try:
    port = load_port({})
except ConfigError as e:
    print("Fix your config:", e)</code></pre>
''' + tryit(
    ('Write a class <code>Counter</code> with an <code>add()</code> method that adds one, and a <code>value</code> attribute that starts at 0.',
     '<pre><code>class Counter:\n    def __init__(self):\n        self.value = 0\n    def add(self):\n        self.value += 1\n\nc = Counter()\nc.add(); c.add()\nprint(c.value)   # 2</code></pre>'),
    ('Write <code>safe_int(text, default=0)</code> that returns the number in <code>text</code>, or <code>default</code> if it isn\'t a number.',
     '<pre><code>def safe_int(text, default=0):\n    try:\n        return int(text)\n    except ValueError:\n        return default</code></pre>'),
    ('Read <code>servers.txt</code> and print how many lines it has, but print <code>no servers.txt yet</code> instead of crashing if it doesn\'t exist.',
     '<pre><code>try:\n    with open("servers.txt") as f:\n        print(len(f.readlines()))\nexcept FileNotFoundError:\n    print("no servers.txt yet")</code></pre>'),
)

EXTRA = {
    'Syntax, types & variables': CH1,
    'Operators & expressions': CH2,
    'Control flow & functions': CH3,
    'Data structures & comprehensions': CH4,
    'OOP & error handling': CH5,
}
