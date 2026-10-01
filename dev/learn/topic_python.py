from build import watch, sources

CHAPTERS = [
{
'title': 'Syntax, types & variables',
'html': '''
<p class="learn-lead">Python is the language DevOps engineers reach for when a shell script gets too complicated: it reads almost like English, runs everywhere, and has a library for nearly every tool and cloud. This chapter covers how a Python program runs and how it stores values.</p>

<h4>How Python runs your code</h4>
<p>Python is <b>interpreted</b>: there's no separate compile step. You write code in a <code>.py</code> file and the Python interpreter reads and runs it from the top down, line by line. You can also type <code>python3</code> on its own to get the <b>REPL</b> (the <code>&gt;&gt;&gt;</code> prompt, like the Python console on this site), which runs each line as you type it. Great for trying things out.</p>
<pre><code>$ python3 hello.py        # run a file
$ python3                 # interactive prompt
&gt;&gt;&gt; 2 + 3
5</code></pre>

<h4>Indentation is the syntax</h4>
<p>Many languages mark blocks with braces <code>{ }</code>. Python uses indentation instead: everything indented under an <code>if</code>, loop or function belongs to it, and the block ends when the indentation goes back. The convention is 4 spaces. Mixing tabs and spaces, or indenting inconsistently, gives an <code>IndentationError</code>. Comments start with <code>#</code> and are ignored.</p>

<h4>Variables are labels</h4>
<p>A variable is a name that points at a value. You don't declare a type; Python works it out from the value, which is called <b>dynamic typing</b>. The same name can later point at something of a different type.</p>
<pre><code>server = "web-01"      # str
port = 8080            # int
load = 0.75            # float
healthy = True         # bool
owner = None           # "no value yet"
print(type(port))      # &lt;class 'int'&gt;</code></pre>
<p>The core types:</p>
<ul>
<li><b>int</b>: whole numbers, any size. <b>float</b>: numbers with a decimal point.</li>
<li><b>str</b>: text, in single or double quotes. Triple quotes span several lines.</li>
<li><b>bool</b>: <code>True</code> or <code>False</code> (capitalised).</li>
<li><b>None</b>: the absence of a value, what a function returns when it returns nothing.</li>
</ul>

<h4>Converting between types</h4>
<p><code>input()</code> always gives you a string, even if the user typed a number, so you convert it before doing maths: <code>age = int(input("Age: "))</code>. <code>int()</code>, <code>float()</code>, <code>str()</code> and <code>bool()</code> convert, and they raise an error if the conversion makes no sense (<code>int("abc")</code>).</p>

<h4>Strings you'll use every day</h4>
<pre><code>name = "Demee"
print(f"Hello {name}, you have {3 * 2} alerts")   # f-string: values inside {}
"web-01".upper()              # 'WEB-01'
"  text  ".strip()            # 'text' (trim spaces/newlines)
"a,b,c".split(",")            # ['a', 'b', 'c']
"-".join(["2026", "09", "27"])  # '2026-09-27'
"error" in "fatal error"      # True
"nginx.conf".endswith(".conf")  # True
len("devops")                 # 6</code></pre>
<p>Strings are <b>immutable</b>: methods like <code>.upper()</code> return a new string and leave the original unchanged. Lists, dicts and sets are <b>mutable</b>: you can change them in place. That difference explains a lot of surprising behaviour later.</p>
''' + sources(
    watch('fWjsdhR3z3c', 25, 'Variables and data types'),
    watch('JJmcL1N2KQs', 135, 'Comments, variables and data types'),
    watch('t8pPdKYpowI', 1144, 'Strings and numbers'),
    watch('JJmcL1N2KQs', 590, 'String formatting and methods'),
)
},
{
'title': 'Operators & expressions',
'html': '''
<p class="learn-lead">Operators combine values into new ones. Most behave like school maths, but a few (division, equality versus identity, and how <code>and</code>/<code>or</code> work) trip people up in exams and in real code.</p>

<h4>Arithmetic</h4>
<pre><code>7 + 2    # 9
7 - 2    # 5
7 * 2    # 14
7 / 2    # 3.5   (/ always gives a float)
7 // 2   # 3     (floor division: drop the remainder)
7 % 2    # 1     (modulo: just the remainder)
2 ** 3   # 8     (power)</code></pre>
<p><code>%</code> is more useful than it looks: <code>n % 2 == 0</code> tests for even numbers, and <code>i % 10 == 0</code> does something every tenth time in a loop. <code>+</code> also joins strings and lists, and <code>"ab" * 3</code> repeats a string (<code>'ababab'</code>).</p>
<p>Order of operations: <code>**</code> first, then <code>* / // %</code>, then <code>+ -</code>, left to right. <code>2 + 3 * 4</code> is 14; use brackets when in doubt: <code>(2 + 3) * 4</code> is 20. Shortcuts like <code>count += 1</code> mean <code>count = count + 1</code>.</p>

<h4>Comparisons</h4>
<p><code>== != &lt; &gt; &lt;= &gt;=</code> compare values and give <code>True</code> or <code>False</code>. They can be chained: <code>1 &lt; x &lt; 10</code>. The <code>in</code> operator tests membership in strings, lists, sets and dict keys: <code>"prod" in env_name</code>, <code>port in [80, 443]</code>.</p>

<h4><code>==</code> versus <code>is</code></h4>
<p><code>==</code> asks "do these have the same value?"; <code>is</code> asks "are these the very same object in memory?".</p>
<pre><code>a = [1, 2, 3]
b = [1, 2, 3]
a == b   # True: same contents
a is b   # False: two separate lists</code></pre>
<p>Use <code>==</code> for comparing values. The one standard use of <code>is</code> is checking for None: <code>if result is None:</code>.</p>

<h4>Boolean logic and truthiness</h4>
<p><code>and</code> is true only if both sides are, <code>or</code> if either is, <code>not</code> flips a value. They <b>short-circuit</b>: Python stops as soon as the answer is known, so in <code>user and user.is_admin</code> the second part never runs if <code>user</code> is None.</p>
<p>Every value also counts as true or false in an <code>if</code>. "Falsy" values are <code>False</code>, <code>None</code>, <code>0</code>, empty strings, and empty lists/dicts/sets; everything else is "truthy". That's why <code>if errors:</code> works as "if the list has anything in it".</p>

<h4>Indexing and slicing</h4>
<p>Strings and lists are numbered from 0. Negative numbers count from the end: <code>items[-1]</code> is the last one. A slice <code>items[start:stop]</code> includes <code>start</code> but stops <i>before</i> <code>stop</code>, so <code>items[1:3]</code> gives positions 1 and 2. Leave a side empty to go to the edge: <code>items[:3]</code> is the first three, <code>items[::-1]</code> is reversed.</p>
''' + sources(
    watch('fWjsdhR3z3c', 230, 'Logic statements'),
    watch('t8pPdKYpowI', 4528, 'Conditionals and booleans'),
)
},
{
'title': 'Control flow & functions',
'html': '''
<p class="learn-lead">Control flow decides which lines run and how many times; functions package logic under a name so you can reuse it. Together they turn a list of statements into an actual program.</p>

<h4>Making decisions</h4>
<pre><code>cpu = 85
if cpu &gt; 90:
    print("critical")
elif cpu &gt; 70:
    print("warning")
else:
    print("ok")</code></pre>
<p>Python checks each condition from the top and runs only the <b>first</b> block that matches, then skips the rest. Here it prints "warning" and never looks at <code>else</code>. <code>elif</code> and <code>else</code> are optional.</p>

<h4>Loops</h4>
<p>A <code>for</code> loop runs once for each item in something iterable (a list, a string, a file, a range of numbers). A <code>while</code> loop keeps going as long as a condition stays true, which is right when you don't know in advance how many times, like retrying until a server answers.</p>
<pre><code>for host in ["web-01", "web-02", "db-01"]:
    print("checking", host)

for i in range(3):          # 0, 1, 2 (stops before 3)
    print(i)

attempts = 0
while attempts &lt; 5:
    attempts += 1           # without this the loop never ends
    if try_connect():
        break               # leave the loop early
</code></pre>
<ul>
<li><code>break</code> exits the loop immediately; <code>continue</code> skips to the next item.</li>
<li><code>range(start, stop, step)</code> produces numbers; <code>range(0, 10, 2)</code> gives 0, 2, 4, 6, 8.</li>
<li><code>pass</code> does nothing. It's a placeholder where Python needs a statement but you have nothing to write yet.</li>
</ul>

<h4>Functions</h4>
<p>A function is a named, reusable block. You define it once with <code>def</code> and call it as often as you like, passing in values (<b>arguments</b>) that fill its <b>parameters</b>.</p>
<pre><code>def disk_status(used, total=100):
    """Return a label for how full a disk is."""
    percent = used / total * 100
    if percent &gt; 90:
        return "full"
    return "ok"

disk_status(95)              # 'full' (total defaults to 100)
disk_status(40, total=500)   # 'ok'</code></pre>
<ul>
<li><code>return</code> sends a value back to whoever called the function and ends it. A function without <code>return</code> gives back <code>None</code>.</li>
<li><code>print</code> only shows something on screen; it doesn't give the value back. Mixing these up is a very common beginner bug.</li>
<li>A parameter with <code>=</code> has a <b>default</b>, which makes it optional.</li>
<li><code>*args</code> collects any extra positional arguments into a tuple, <code>**kwargs</code> collects extra named ones into a dict: <code>def total(*args): return sum(args)</code>.</li>
<li>The string right under <code>def</code> is a <b>docstring</b>, the function's built-in documentation.</li>
</ul>

<h4>Scope: where a variable exists</h4>
<p>Variables created inside a function are <b>local</b>: they exist only while that function runs and disappear afterwards. Code inside a function can read variables from outside, but to <i>reassign</i> an outer variable you'd have to declare it <code>global</code> first. Usually it's cleaner to pass values in as arguments and return results.</p>
''' + sources(
    watch('JJmcL1N2KQs', 2965, 'Conditionals'),
    watch('JJmcL1N2KQs', 3549, 'Loops'),
    watch('t8pPdKYpowI', 2373, 'Functions'),
    watch('t8pPdKYpowI', 3240, 'Scope'),
)
},
{
'title': 'Data structures & comprehensions',
'html': '''
<p class="learn-lead">Python has four built-in collections, and choosing the right one makes code simpler and faster. The question to ask is: does order matter, can it change, and do I look things up by position or by name?</p>

<h4>list: an ordered, changeable sequence</h4>
<p>Use a list when you have several items in order and might add or remove some. Items can be any type.</p>
<pre><code>servers = ["web-01", "web-02"]
servers.append("web-03")      # add to the end
servers.insert(0, "lb-01")    # add at a position
servers.remove("web-02")      # remove by value
last = servers.pop()          # remove and return the last one
servers.sort()                # sort in place
len(servers)                  # how many</code></pre>

<h4>tuple: an ordered sequence that can't change</h4>
<p>A tuple, written with brackets <code>( )</code>, is like a list you can't modify. Use it for fixed groups of values, like coordinates or a <code>(host, port)</code> pair. Because it can't change, a tuple can be a dict key; a list can't.</p>

<h4>dict: look things up by key</h4>
<p>A dictionary stores <b>key: value</b> pairs and finds a value by its key instantly, however big it gets. It's the natural shape for configuration, JSON data and counting things.</p>
<pre><code>config = {"host": "db-01", "port": 5432}
config["port"]                    # 5432
config["user"] = "app"            # add or change a key
config.get("password")            # None instead of an error if missing
config.get("timeout", 30)         # with a default
for key, value in config.items():
    print(key, "=", value)</code></pre>

<h4>set: unique items, no order</h4>
<p>A set keeps only one copy of each item and is fast at "is this in there?" checks. <code>set(ip_list)</code> removes duplicates in one step, and sets support maths: <code>a | b</code> (union), <code>a &amp; b</code> (items in both), <code>a - b</code> (in a but not b).</p>

<h4>Comprehensions: building a collection in one line</h4>
<p>A comprehension creates a new list (or dict or set) by looping over something, optionally filtering, and transforming each item. It reads as "give me <i>this</i> for each item in <i>that</i>, if <i>condition</i>":</p>
<pre><code>squares = [x * x for x in range(5)]            # [0, 1, 4, 9, 16]
evens = [x for x in range(10) if x % 2 == 0]   # [0, 2, 4, 6, 8]
names = [s.upper() for s in servers]
ports = {name: 8000 + i for i, name in enumerate(servers)}   # dict comprehension</code></pre>
{{DIAG:COMPREHENSION}}
<p><code>enumerate()</code> gives you the position and the item together (<code>for i, item in enumerate(items)</code>), and <code>zip(a, b)</code> walks two lists side by side.</p>
''' + sources(
    watch('JJmcL1N2KQs', 1060, 'Lists'),
    watch('JJmcL1N2KQs', 1455, 'Tuples and sets'),
    watch('JJmcL1N2KQs', 1989, 'Dictionaries'),
    watch('t8pPdKYpowI', 9865, 'Dictionary data type'),
)
},
{
'title': 'OOP & error handling',
'html': '''
<p class="learn-lead">Classes let you bundle data with the functions that work on it, which is how most Python libraries are organised. Error handling lets a script deal with things going wrong (a missing file, a server that doesn't answer) instead of crashing.</p>

<h4>Classes and objects</h4>
<p>A <b>class</b> is a blueprint; an <b>object</b> (or instance) is one thing built from it. The class defines what data each object holds (<b>attributes</b>) and what it can do (<b>methods</b>, functions that belong to it).</p>
<pre><code>class Server:
    def __init__(self, name, ip):
        self.name = name        # attributes stored on this object
        self.ip = ip
        self.up = False

    def start(self):
        self.up = True
        return f"{self.name} ({self.ip}) is up"

web = Server("web-01", "10.0.0.5")   # __init__ runs here
web.start()                          # 'web-01 (10.0.0.5) is up'</code></pre>
<p><code>__init__</code> runs automatically when an object is created and sets it up. <code>self</code> is the object itself: <code>self.name</code> means "this server's name", so each object keeps its own values.</p>

<h4>Inheritance</h4>
<p>A class can be based on another one and inherit all its attributes and methods, then add or <b>override</b> what's different. That avoids copying code between similar classes.</p>
<pre><code>class Dog:
    def __init__(self, name):
        self.name = name
    def bark(self):
        return f"{self.name} says woof"

class Puppy(Dog):          # Puppy inherits from Dog
    def bark(self):        # overrides one method
        return f"{self.name} says yip"</code></pre>
{{DIAG:INHERIT}}

<h4>Exceptions: when things go wrong</h4>
<p>When Python hits a problem it can't continue from, it raises an <b>exception</b>, such as <code>ZeroDivisionError</code>, <code>FileNotFoundError</code>, <code>KeyError</code> (missing dict key), <code>ValueError</code> (like <code>int("abc")</code>) or <code>TypeError</code>. If nothing handles it, the program stops and prints a traceback that shows where it happened, read from the bottom up.</p>
<pre><code>try:
    with open("config.json") as f:
        config = json.load(f)
except FileNotFoundError:
    print("no config, using defaults")
    config = {}
except json.JSONDecodeError as e:
    print("config is broken:", e)
    raise                      # re-raise: this one should stop the script
else:
    print("config loaded")     # only if nothing went wrong
finally:
    print("done")              # always runs, error or not</code></pre>
<ul>
<li>Catch <b>specific</b> exceptions. A bare <code>except:</code> also hides typos and real bugs.</li>
<li><code>raise ValueError("port must be a number")</code> raises your own error.</li>
<li><code>finally</code> is for clean-up that must happen no matter what, like closing a connection.</li>
</ul>
''' + sources(
    watch('JJmcL1N2KQs', 4552, 'Classes and objects'),
    watch('t8pPdKYpowI', 17042, 'Object-oriented programming'),
    watch('t8pPdKYpowI', 6258, 'Error handling with try/except'),
    watch('fWjsdhR3z3c', 540, 'try/except'),
)
},
{
'title': 'Modules, files & Python for DevOps',
'html': '''
<p class="learn-lead">Real scripts read files, talk to APIs and use other people's code. This chapter covers how Python pulls in libraries, how it handles files and JSON, and the kinds of automation DevOps engineers actually write with it.</p>

<h4>Modules and packages</h4>
<p>A <b>module</b> is just a <code>.py</code> file; <code>import</code> loads it so you can use what's inside. Python ships with a big <b>standard library</b> (<code>os</code>, <code>json</code>, <code>datetime</code>, <code>subprocess</code>, <code>pathlib</code>…), and thousands more third-party packages live on <b>PyPI</b>, installed with <code>pip</code>.</p>
<pre><code>import os                       # use as os.getenv(...)
from datetime import datetime   # import one name directly
import subprocess as sp         # import under a shorter alias

$ pip install requests boto3    # third-party packages from PyPI</code></pre>
<p>Different projects need different package versions, so each project should get its own <b>virtual environment</b>: <code>python3 -m venv .venv</code>, then <code>source .venv/bin/activate</code>. <code>pip freeze &gt; requirements.txt</code> records the exact versions, and <code>pip install -r requirements.txt</code> recreates them on another machine.</p>
<p>When a file is run directly, the special variable <code>__name__</code> is <code>"__main__"</code>; when it's imported it's the module's name. So code under <code>if __name__ == "__main__":</code> runs only when you execute the file, not when another script imports its functions.</p>

<h4>Reading and writing files</h4>
<pre><code>with open("hosts.txt") as f:            # "r" (read) is the default
    for line in f:
        print(line.strip())

with open("report.txt", "w") as f:      # "w" overwrites the file
    f.write("all good\\n")

with open("app.log", "a") as f:         # "a" appends to the end
    f.write("deploy finished\\n")</code></pre>
<p><code>with</code> closes the file automatically when the block ends, even if an error happens in the middle.</p>

<h4>JSON: the format APIs speak</h4>
<p>JSON maps straight onto Python: objects become dicts, arrays become lists. <code>json.load(f)</code> / <code>json.dump(data, f)</code> work with files; <code>json.loads(text)</code> / <code>json.dumps(data)</code> work with strings.</p>

<h4>What Python is used for in DevOps</h4>
<ul>
<li><b>Scripting and automation:</b> replacing long, fragile shell scripts: rotating logs, cleaning up old backups, renaming thousands of files.</li>
<li><b>Talking to APIs:</b> the <code>requests</code> library calls any REST API. The Nana course ends with a script that lists projects from the GitLab API.</li>
<li><b>Cloud automation:</b> AWS's <code>boto3</code> library creates and manages resources from code. The Cloud Champ video launches an EC2 server and rotates a database password with it.</li>
<li><b>Glue for tools:</b> Ansible is written in Python, and CI pipelines often call small Python scripts for checks and reports.</li>
<li><b>Monitoring:</b> small web apps (for example with Flask) that report CPU, memory or disk use, or send alerts.</li>
</ul>
<pre><code>import requests

resp = requests.get("https://api.github.com/repos/python/cpython", timeout=10)
resp.raise_for_status()               # error on 4xx/5xx
data = resp.json()                    # JSON body -> dict
print(data["stargazers_count"])

import boto3
ec2 = boto3.client("ec2", region_name="eu-central-1")
for r in ec2.describe_instances()["Reservations"]:
    for i in r["Instances"]:
        print(i["InstanceId"], i["State"]["Name"])</code></pre>
''' + sources(
    watch('JJmcL1N2KQs', 3906, 'Modules'),
    watch('JJmcL1N2KQs', 5177, 'Files and JSON'),
    watch('t8pPdKYpowI', 13227, 'Packages, PyPI and pip'),
    watch('t8pPdKYpowI', 18875, 'Project: API request to GitLab'),
    watch('guCFLTU-XRM', 455, 'Creating EC2 with boto3'),
)
},
]

# v172: gentler worked examples, common mistakes and "Try it yourself" for chapters 1-5 (see python_more_basics.py).
import python_more_basics as _more
for _ch in CHAPTERS:
    _x = _more.EXTRA.get(_ch['title'])
    if _x:
        _i = _ch['html'].find('<div class="learn-sources">')
        _ch['html'] = _ch['html'][:_i] + _x + _ch['html'][_i:] if _i > -1 else _ch['html'] + _x
