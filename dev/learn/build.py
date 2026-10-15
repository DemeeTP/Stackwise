"""Builds the new LEARN_EN block from the topic modules and splices it into the site.

Chapter html may contain:
  {{DIAG:NAME}}   -> the existing learnDiagramHtml(LEARN_DIAG_NAME, ...) call, unchanged
  {{CHMOD}}       -> the existing chmod calculator markup
Use watch(...) / sources(...) from here to add "Go deeper" video links.
"""
import json, re, sys, os, importlib

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.join(HERE, '..', 'devops-practice-site.html')

VIDEOS = {
    # Linux
    '7aRjGIhwyQM': 'Traversy Media · Linux Server Setup & MERN Deployment',
    'CLh2ACdXNbc': "TechWorld with Nana · 20% of Linux Commands You'll Use 80% of the Time",
    'GzIFoJBVwh8': 'edureka! · Linux Commands for DevOps',
    'cBokz0LTizk': 'Traversy Media · Linux Tutorial - Basic Command Line',
    'aIH72Jag4Vc': 'Cloud Champ · How Linux is used in DevOps',
    'lCq4mYQL0WY': 'Cloud Champ · Linux commands for Cloud and DevOps engineers',
    # Python
    'JJmcL1N2KQs': 'Traversy Media · Python Crash Course For Beginners',
    'fWjsdhR3z3c': 'Indently · Learn Python in Less than 10 Minutes',
    't8pPdKYpowI': 'TechWorld with Nana · Python Tutorial for Beginners (5 hours)',
    'guCFLTU-XRM': 'Cloud Champ · How I use Python as a DevOps Engineer',
    # Networking
    'iYM2zFP3Zn0': 'Traversy Media · HTTP Crash Course & Exploration',
    'xj_GjnD4uyI': 'TechWorld with Nana · Every Networking Concept Explained In 20 Minutes',
    'gyXfooY7MqU': "DevOps For Developers · The 20% of networking you'll use 80% of the time",
    'bEFAFHIahXk': 'Vishakha Sadhwani · Learn Networking In 25 Minutes',
    'w0SQGCt-6Ro': 'TechWorld with Nana · Networking Concepts Every DevOps Engineer Must Know',
    'bdeV_TjNfFA': 'Tech With Diego · Every Networking Concept Explained (Networking 101)',
    'M9Kex1ID7GY': 'Cloud Champ · Networking Fundamentals for DevOps Engineers',
    # Git
    'vA5TTz6BXhY': 'Traversy Media · Git & GitHub Crash Course 2025',
    'SWYqp7iY_Tc': 'Traversy Media · Git & GitHub Crash Course For Beginners',
    'mAFoROnOfHs': 'freeCodeCamp.org · Git & GitHub Crash Course for Beginners',
    'Ez8F0nW6S-w': 'Apna College · Complete Git and GitHub Tutorial',
    'R8_veQiYBjI': 'TechWorld with Nana · GitHub Actions Tutorial',
    'qP8kir2GUgo': 'TechWorld with Nana · GitLab CI/CD Tutorial',
    # DevOps
    'ZaA0kNm18pE': 'Be A Better Dev · Cloud Computing Explained',
    'MIWH2CpVyXs': 'TechWorld with Nana · The ONLY Continuous Integration (CI) Tutorial',
    'H_a5DTKSEjY': "Vishakha Sadhwani · The ONLY Kubernetes Course You'll Ever Need",
    's_o8dwzRlu4': 'TechWorld with Nana · Kubernetes Crash Course',
    'pg19Z8LL06w': 'TechWorld with Nana · Docker Crash Course',
    'H8Lyj2D_cWo': 'Apna College · What is Docker? Simply Explained',
    'DQdB7wFEygo': 'The Coding Sloth · The Only Docker Tutorial You Need',
    'FhLu0ASUrzA': 'edureka! · AWS DevOps Tutorial For Beginners',
    'OGYEXGy8ca4': 'Be A Better Dev · AWS Explained',
    # v180
    '7xngnjfIlK4': 'DevOps Directive · Complete Terraform Course, beginner to pro',
    'l5k1ai_GBDE': 'TechWorld with Nana · Terraform explained in 15 mins',
}


def _ts(sec):
    h, rem = divmod(sec, 3600)
    m, s = divmod(rem, 60)
    return f'{h}:{m:02d}:{s:02d}' if h else f'{m}:{s:02d}'


def watch(vid, at=0, part=''):
    """One 'go deeper' link. at = start time in seconds, part = which section of the video."""
    assert vid in VIDEOS, vid
    url = f'https://www.youtube.com/watch?v={vid}' + (f'&amp;t={at}s' if at else '')
    label = VIDEOS[vid] + (f' <span class="learn-sources-part">· {part} ({_ts(at)})</span>' if part else '')
    return f'<a href="{url}" target="_blank" rel="noopener noreferrer">{label}</a>'


def sources(*links):
    return ('<div class="learn-sources"><span class="learn-sources-title">Go deeper in your Resources</span>'
            + ''.join(links) + '</div>')


def _diag_calls():
    txt = open(os.path.join(HERE, '..', 'learn_diagram_calls.txt')).read()
    calls = {}
    for call in txt.split('\n\nlearnDiagramHtml('):
        call = call if call.startswith('learnDiagramHtml(') else 'learnDiagramHtml(' + call
        name = re.match(r'learnDiagramHtml\(LEARN_DIAG_([A-Z_]+),', call).group(1)
        calls[name] = call.strip()
    return calls


def to_js(html, diags, chmod):
    html = html.replace('{{CHMOD}}', chmod)
    parts = re.split(r'\{\{DIAG:([A-Z_]+)\}\}', html)
    out = []
    for i, p in enumerate(parts):
        if i % 2 == 0:
            if p:
                out.append(json.dumps(p, ensure_ascii=False))
        else:
            out.append(diags[p])
    return ' +\n            '.join(out) if out else '""'


def chapter_ids():
    """{"Linux:0": "linux/finding-your-way-around", ...}: how old position-based read marks map to chapter ids."""
    sys.path.insert(0, HERE)
    out = {}
    for topic in ['Linux', 'Python', 'Networking', 'Git', 'Docker', 'Kubernetes', 'Cloud', 'DevOps']:
        chapters = list(importlib.import_module('topic_' + topic.lower()).CHAPTERS)
        for extra, attr in (('new_', 'NEW_CHAPTERS'), ('more_', 'MORE_CHAPTERS')):
            try:
                chapters += getattr(importlib.import_module(extra + topic.lower()), attr)
            except ImportError:
                pass
        for i, ch in enumerate(chapters):
            out[topic + ':' + str(i)] = ch.get('id') or topic.lower() + '/' + re.sub(r'[^a-z0-9]+', '-', ch['title'].lower()).strip('-')
    return out


# v174: chapter text no longer sits inside the page. It goes to a separate file (DOCS: id -> html, with
# {{DIAG:NAME}} markers left in), which the site loads after the page is up and browsers cache between
# deploys. In the page each chapter keeps its id and title, and its html is read through a getter that fills
# the diagrams in on first use.
DOCS = {}
INDEX = {}      # topic -> [{id, title}], for the server's /docs pages (search engines)


def build():
    sys.path.insert(0, HERE)
    diags = _diag_calls()
    chmod = open(os.path.join(HERE, 'chmod_calc.html')).read()
    topics = ['Linux', 'Python', 'Networking', 'Git', 'Docker', 'Kubernetes', 'Cloud', 'DevOps']
    DOCS.clear(); INDEX.clear()
    used = set()
    import figures   # v176: build-time SVG diagrams (figs_*.py), placed under their section headings
    figs, placed = figures.all_figs(), set()
    js = ['  var LEARN_EN = {']
    for ti, topic in enumerate(topics):
        mod = importlib.import_module('topic_' + topic.lower())
        chapters = list(mod.CHAPTERS)
        try:
            chapters += importlib.import_module('new_' + topic.lower()).NEW_CHAPTERS
        except ImportError:
            pass
        try:   # v167: chapters for learning from zero (setup, a first cluster, Helm, YAML, CI/CD, capstone)
            chapters += importlib.import_module('more_' + topic.lower()).MORE_CHAPTERS
        except ImportError:
            pass
        chs, seen = [], set()
        INDEX[topic] = []
        for ch in chapters:
            # A permanent id: reading progress is saved under it, so it must never change. It comes from the
            # title; if you ever rename a chapter, give it 'id': '<the old id>' so nobody loses their ticks.
            cid = ch.get('id') or topic.lower() + '/' + re.sub(r'[^a-z0-9]+', '-', ch['title'].lower()).strip('-')
            assert cid not in seen, 'duplicate chapter id ' + cid
            seen.add(cid)
            html = ch['html'].replace('{{CHMOD}}', chmod)
            html = figures.place(cid, html, figs, placed)
            for name in re.findall(r'\{\{DIAG:([A-Z_]+)\}\}', html):
                assert name in diags, 'unknown diagram ' + name
                used.add(name)
            DOCS[cid] = html
            INDEX[topic].append({'id': cid, 'title': ch['title']})
            chs.append('        {id: ' + json.dumps(cid) + ', title: ' + json.dumps(ch['title'], ensure_ascii=False) +
                       ', get html(){ return dpLearnHtml(' + json.dumps(cid) + '); }}')
        js.append('    ' + topic + ': {\n      chapters: [\n' + ',\n'.join(chs) + '\n      ]\n    }' + (',' if ti < len(topics) - 1 else ''))
    js.append('  };')
    missing = [figs[i][0] + ' / ' + figs[i][1] for i in range(len(figs)) if i not in placed]
    assert not missing, 'diagrams for unknown chapters: ' + ', '.join(missing)
    # Diagrams are drawn by the page's own code, so they stay here as small functions.
    js.insert(0, '  var LEARN_DIAG_FNS = {\n' + ',\n'.join('    ' + n + ': function(){ return ' + diags[n] + '; }' for n in sorted(used)) + '\n  };')
    js.insert(1, LEARN_HTML_FN)
    return '\n'.join(js) + '\n'


LEARN_HTML_FN = r'''  var LEARN_HTML_CACHE = {};
  function dpLearnHtml(id){
    if(LEARN_HTML_CACHE[id]) return LEARN_HTML_CACHE[id];
    var raw = window.__LEARN_HTML && window.__LEARN_HTML[id];
    if(raw == null) return window.__LEARN_HTML_FAILED ? '<p class="learn-loading">This chapter did not load. Check your connection and reload the page.</p>' : '<p class="learn-loading">Loading this chapter...</p>';
    var out = raw.replace(/\{\{DIAG:([A-Z_]+)\}\}/g, function(m, n){ try { return LEARN_DIAG_FNS[n](); } catch(e){ return ''; } });
    return (LEARN_HTML_CACHE[id] = out);
  }'''


def splice(s):
    block = build()
    a = s.index('  var LEARN_EN = {')
    b = s.index('var LEARN_KA = {')
    s = s[:a] + block + s[b:]
    import cheats
    a = s.index('    <section id="cheatsheetsSourceEn"')
    b = s.index('</section>', a)
    return s[:a] + cheats.build_source() + s[b:]


if __name__ == '__main__':
    block = build()
    s = open(SITE, encoding='utf-8').read()
    a = s.index('  var LEARN_EN = {')
    b = s.index('var LEARN_KA = {')
    s = s[:a] + block + s[b:]
    open(SITE, 'w', encoding='utf-8').write(s)
    print('LEARN_EN rebuilt:', len(block), 'chars')
