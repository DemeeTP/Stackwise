"""Builds devops-practice-site.html from base_v117.html + the v2 sources in this folder.
Always starts from the pristine base, so it can be re-run after any edit."""
import json, os, re, glob, builtins
# Always read and write UTF-8 with \n line endings (Windows would otherwise use cp1252 and \r\n).
_open0 = builtins.open
def _open_utf8(file, mode='r', *a, **k):
    if 'b' not in mode and not a:
        k.setdefault('encoding', 'utf-8')
        if any(c in mode for c in 'wax'): k.setdefault('newline', '\n')
    return _open0(file, mode, *a, **k)
builtins.open = _open_utf8

HERE = os.path.dirname(os.path.abspath(__file__))
WORK = os.path.join(HERE, '..')
BASE = os.path.join(WORK, 'base_v117.html')
OUT = os.path.join(WORK, 'devops-practice-site.html')
# Folder names differ between the repo (dev/content, dev/learn) and the old flat work folder (tests_v1, learn_v2).
def _pick(*names):
    for n in names:
        if os.path.isdir(os.path.join(WORK, n)): return os.path.join(WORK, n)
    return os.path.join(WORK, names[0])
T = _pick('content', 'tests_v1')
LEARN = _pick('learn', 'learn_v2')

s = open(BASE, encoding='utf-8').read()


def rep(old, new, count=1):
    global s
    n = s.count(old)
    assert n >= 1, ('MISSING', old[:120])
    if count == 1:
        assert n == 1, ('NOT UNIQUE', n, old[:120])
    s = s.replace(old, new) if count == 0 else s.replace(old, new, count)


def cut_section(sec_id, new_html):
    """Replace <section id="sec_id" ...> ... its matching </section> (sections never nest here)."""
    global s
    a = s.index('    <section id="%s"' % sec_id)
    b = s.index('    </section>\n', a) + len('    </section>\n')
    s = s[:a] + new_html.rstrip('\n') + '\n' + s[b:]


read = lambda p: open(os.path.join(HERE, p), encoding='utf-8').read()

# ---------------- data ----------------
tests = []
for f in ['q_linux', 'q_networking', 'q_git', 'q_python', 'q_devops']:
    tests += json.load(open(os.path.join(T, f + '.json')))
data = {
    'videos': {k: {'t': v['t'], 'a': v['a'], 'len': v['len'], 'ch': v.get('ch', [])} for k, v in json.load(open(os.path.join(T, 'videos.json'))).items()},
    'channels': json.load(open(os.path.join(T, 'channels.json'))),
    'tests': tests,
    'drills': json.load(open(os.path.join(T, 'drills.json'))),
    'essays': json.load(open(os.path.join(T, 'essays.json'))),
}
import sys as _sys0
_sys0.path.insert(0, LEARN)
import cheats as _cheats
data['cheats'] = {tp: [[title, [[a, b] for a, b in items]] for title, items in blocks] for tp, blocks in _cheats.C.items()}
import interview as _interview
data['interview'] = _interview.build()
# v184: the Linux command path (/linux). The full lessons are a cached file loaded on demand (like the Docs);
# the page only carries a small index for search, the menus and the command reference grid.
import linux_path as _lx
import build as _lxb
_lx_missions = set(re.findall(r"\{id: '([a-z0-9-]+)', title:", open(os.path.join(HERE, 'js', '10c_linux.js'), encoding='utf-8').read()))
LX_FULL, data['linux'] = _lx.build(set(_lxb.chapter_ids().values()), _lx_missions)
data_js = json.dumps(data, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')

# ---------------- CSS ----------------
css = read('app.css') + """
  .linkish{background:none; border:none; padding:0; color:var(--accent); text-decoration:underline; cursor:pointer; font:inherit;}
  .loop-node{transition:none;}
"""
rep('</style>', css + '</style>')
# v146: Stackwise brand (owl logo + wordmark, favicons, titles)
SW_OWL = ('<svg class="brand-logo" viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="swOwlG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6366F1"/><stop offset=".55" stop-color="#8B5CF6"/><stop offset="1" stop-color="#14B8A6"/></linearGradient></defs>'
  '<path d="M9 16 L16 5 L23 13 Z M55 16 L48 5 L41 13 Z" fill="url(#swOwlG)" stroke="url(#swOwlG)" stroke-width="2" stroke-linejoin="round"/>'
  '<rect x="7" y="11" width="50" height="24" rx="12" fill="url(#swOwlG)"/>'
  '<circle cx="21.5" cy="23" r="7.5" fill="#fff"/><circle cx="42.5" cy="23" r="7.5" fill="#fff"/>'
  '<circle cx="23" cy="23.5" r="3.4" fill="#0F172A"/><circle cx="41" cy="23.5" r="3.4" fill="#0F172A"/>'
  '<circle cx="24.2" cy="22.2" r="1.1" fill="#fff"/><circle cx="42.2" cy="22.2" r="1.1" fill="#fff"/>'
  '<path d="M28.5 30.5 L35.5 30.5 L32 36 Z" fill="#F59E0B" stroke="#F59E0B" stroke-width="1.2" stroke-linejoin="round"/>'
  '<rect x="13" y="39" width="38" height="9" rx="4.5" fill="#8B5CF6"/><rect x="20" y="52" width="24" height="8" rx="4" fill="#14B8A6"/></svg>')
s, _n = re.subn(r'<img class="brand-logo" src="data:image/png;base64,[^"]*" alt="" width="28" height="28"><span>DevOps practice</span>',
    lambda m: SW_OWL + '<span class="brand-word">stack<em>wise</em></span>', s)
assert _n == 1, 'brand img'
s, _n = re.subn(r'<link rel="icon" type="image/png" href="data:image/png;base64,[^"]*">',
    lambda m: '<link rel="icon" type="image/svg+xml" href="/favicon.svg">\n<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png">\n<link rel="apple-touch-icon" href="/apple-touch-icon.png">', s)
assert _n == 1, 'favicon'
rep("home_title: 'DevOps practice',", "home_title: 'Stackwise',", 2)
rep('<h2 data-i18n="home_title">DevOps practice</h2>', '<h2 data-i18n="home_title">Stackwise</h2>')
rep('.brand-logo{width:28px; height:28px; flex:0 0 auto; display:block;}', """.brand-logo{width:30px; height:30px; flex:0 0 auto; display:block;}
  .brand-word{font-family:'Inter', -apple-system, 'Segoe UI', sans-serif; font-size:1.18rem; font-weight:800; letter-spacing:-.035em; color:var(--ink);}
  .brand-word em{font-style:normal; font-weight:500; color:#4F46E5;}
  :root[data-theme="dark"] .brand-word em{color:#5EEAD4;}
  .brand:hover .brand-word{color:var(--ink);} .brand:hover .brand-logo{transform:rotate(-6deg);} .brand-logo{transition:transform .2s ease;}""")
# v145: Python fixes: splitlines() drops the trailing empty line; len() works on range()
rep("case 'splitlines': return bfn(function(){ return pList(obj.v.split('\\n').map(pStr)); });",
    "case 'splitlines': return bfn(function(){ var sl = obj.v.split('\\n'); if(sl.length && sl[sl.length - 1] === '') sl.pop(); return pList(sl.map(pStr)); });")
rep("if(v.t==='list'||v.t==='tuple'||v.t==='set') return pInt(v.v.length);", "if(v.t==='list'||v.t==='tuple'||v.t==='set'||v.t==='range') return pInt(v.v.length);")
# v145: hand the Python interpreter to the Challenges code (it lives in an inner scope)
rep("// ===================== Top-level driver =====================", """// Used by the Python challenges (v2/js/10c_python.js).
megaHooks.py = {run: function(src, env, fn){ return pyRunSource(src, env, fn); }, newEnv: newEnv, bfn: bfn, pStr: pStr, pList: pList, pyStrOf: pyStrOf, pyThrow: pyThrow, NONE: PY_NONE,
  guard: function(tick){ var o = execStmt; execStmt = function(n, e){ tick(); return o(n, e); }; },
  iter: function(hook){ var o = pyIterate; pyIterate = function(v){ var r = hook(v); return r || o(v); }; }};
// ===================== Top-level driver =====================""")

# Coming back from Google/GitHub: hide the page before its first paint (see 17_sync), so the load
# and the one-time progress reload after it don't flash the header and footer on an empty page.
rep('</head>', """<style>html.dp-sync-cover main, html.dp-sync-cover .site-footer{visibility:hidden;}
html.dp-sync-cover body::after{content:"Loading your progress"; position:fixed; left:0; right:0; top:50%; text-align:center; font:600 15px/1.4 system-ui, sans-serif; color:#9CA3AF; pointer-events:none;}</style>
<script>try { if(sessionStorage.getItem('dp-signing-in') === '1') document.documentElement.classList.add('dp-sync-cover'); } catch(e){}</script>
<script>
""" + read('early_errors.js') + """</script>
<script>window.DP_CH_IDS = """ + json.dumps(__import__('build').chapter_ids()) + """;</script>
<script>
""" + read('early_sync.js') + """</script>
</head>""")

# ---------------- header ----------------
rep('''      <div class="nav-item" id="resourcesNavItem">''',
    '''      <a class="nav-link" data-target="home" id="homeNavLink"><span>Home</span></a>
      <a class="nav-link nav-extra" data-target="learn" data-nav="learn"><span>Docs</span></a>
      <a class="nav-link nav-extra" data-target="resources" data-nav="resources watch"><span>Courses</span></a>
      <a class="nav-link nav-extra" data-target="exam" data-nav="exam"><span>Exam</span></a>
      <a class="nav-link nav-extra" data-target="tools" data-nav="tools"><span>Challenges</span></a>
      <div class="nav-item" id="resourcesNavItem">''')
exam_link = re.search(r'      <a class="nav-link" data-target="exam">.*?</a>\n', s).group(0)
rep(exam_link, '')
rep('data-active-for="learn practice cheatsheets essay tools resources"', 'data-active-for="learn practice cheatsheets essay tools resources exam watch interview certs linux"')
CHEV = '<svg class="nav-chevron" viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>'
ICON = lambda name: {
    'user': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/></svg>',
    'gear': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.6 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.6a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
    'moon': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z"/></svg>',
    'logout': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>',
}[name]
right = '''    <div class="topbar-right">
      <div class="site-search" id="siteSearch" role="search">
        <svg class="ss-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
        <input type="text" id="siteSearchInput" placeholder="Search docs, commands, videos" aria-label="Search the site" autocomplete="off" spellcheck="false" role="combobox" aria-expanded="false" aria-controls="searchResults" aria-autocomplete="list">
        <kbd class="ss-kbd" aria-hidden="true">/</kbd>
        <button type="button" class="ss-clear" aria-label="Clear search"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><line x1="6" y1="6" x2="18" y2="18"/><line x1="18" y1="6" x2="6" y2="18"/></svg></button>
        <div class="search-results" id="searchResults" role="listbox" aria-label="Search results" hidden></div>
      </div>
      <button type="button" class="xp-chip" id="xpChip" title="Your streak and XP"></button>
      <button type="button" class="icon-btn guest-theme-btn" id="guestThemeBtn" title="Dark mode" aria-label="Toggle dark mode">''' + ICON('moon') + '''</button>
      <div class="notif-wrap" id="notifWrap" hidden>
        <button type="button" class="notif-btn" id="notifBtn" aria-haspopup="true" aria-expanded="false" aria-label="Notifications"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg><span class="notif-count" id="notifCount" hidden></span></button>
        <div class="notif-panel" id="notifPanel" hidden></div>
      </div>
      <div class="signin-wrap">
        <button type="button" class="btn btn-sm btn-grad signin-btn" id="signInBtn" data-signin-mode="signup" hidden aria-haspopup="dialog" aria-expanded="false">Sign up</button>
        <div class="signin-drop" id="signinDrop" hidden role="dialog" aria-label="Sign in"></div>
      </div>
      <div class="profile-wrap">
        <button type="button" class="profile-btn" id="profileBtn" aria-label="Account menu" aria-haspopup="menu" aria-expanded="false" aria-controls="profileMenu">
          <span class="avatar avatar-sm" id="topAvatar"></span><span class="profile-btn-name" id="topName"></span>''' + CHEV + '''
        </button>
        <div class="profile-menu" id="profileMenu" role="menu" hidden>
          <div class="profile-menu-head"><span class="avatar avatar-md" id="menuAvatar"></span><div><b id="menuName"></b><small id="menuSub"></small></div></div>
          <button type="button" class="menu-item" role="menuitem" data-go="profile">''' + ICON('user') + '''Profile</button>
          <button type="button" class="menu-item" role="menuitem" data-go="settings">''' + ICON('gear') + '''Settings</button>
          <button type="button" class="menu-item" role="menuitem" data-go="notes" id="menuNotes"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M8 13h8M8 17h5"/></svg>My notes</button>
          <button type="button" class="menu-item" role="menuitem" data-go="admin" id="menuAdmin" hidden><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/></svg>Dashboard</button>
          <button type="button" class="menu-item" role="menuitem" id="themeToggle" aria-pressed="false">''' + ICON('moon') + '''Dark mode<span class="switch" id="themeSwitchDot"></span></button>
          <button type="button" class="menu-item" role="menuitem" data-go="help"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>Help center</button>
          <div class="menu-sep"></div>
          <button type="button" class="menu-item" role="menuitem" data-action="logout">''' + ICON('logout') + '''Log out</button>
        </div>
      </div>
    </div>
'''
rep('    </nav>\n  </div>\n  <div class="mega-menu"', '    </nav>\n' + right + '  </div>\n  <div class="mega-menu"')
# remove old pen + moon buttons
m = re.search(r'  <button type="button" id="editModeToggle" class="edit-mode-btn".*?</button>\n  <button type="button" id="themeToggle" class="theme-toggle-btn".*?</button>\n', s, re.S)
assert m
s = s[:m.start()] + s[m.end():]

# Practice tools cards: Exam, Cheat sheets, Essay, Terminal Labs
a = s.index('      <div class="mega-cards" id="megaCards-practice">')
b = s.index('      </div>\n    </div>\n', a)
cards_old = s[a:b]
def card(target, title, icon_inner, desc):
    return ('        <button type="button" class="mega-card" data-open-page="%s">\n'
            '          <span class="mega-card-head"><span class="mega-card-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">%s</svg></span><span class="mega-card-title">%s</span></span>\n'
            '          <span class="mega-card-desc">%s</span>\n'
            '        </button>\n') % (target, icon_inner, title, desc)
cards_new = ('      <div class="mega-cards" id="megaCards-practice">\n' +
    card('exam', 'Exam', '<circle cx="12" cy="13" r="8"/><line x1="12" y1="13" x2="12" y2="9"/><line x1="12" y1="13" x2="15" y2="15"/><line x1="9" y1="2" x2="15" y2="2"/>',
         '30 fresh questions, 5 from every topic. Miss one and jump to the video moment that explains it.') +
    card('cheatsheets', 'Cheat sheets', '<rect x="4" y="3" width="16" height="18" rx="2"/><line x1="8" y1="8" x2="16" y2="8"/><line x1="8" y1="12" x2="16" y2="12"/><line x1="8" y1="16" x2="13" y2="16"/>',
         'Every command and term in one line. Search a topic or download it for later.') +
    card('essay', 'Essay', '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>',
         'Write 200-250 words on a tech topic, get instant feedback, and compare with a model answer.') +
    card('tools', 'Challenges', '<polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/>',
         'Missions on a pretend Linux server: dig through logs, fix permissions, clean up. Three levels.'))
s = s[:a] + cards_new + s[b:]
rep('<p class="mega-desc">Build confidence and lock in what you read in the Docs: drill questions, skim the one-liners, explain a topic in your own words, and sort the tools.</p>',
    '<p class="mega-desc">Build confidence and lock in what you read in the Docs: sit the exam, skim the one-liners, write an essay, solve missions in a terminal, and earn certificates.</p>')

# ---------------- pages ----------------
cut_section('home', read('home.html'))
cut_section('resources', read('sources.html'))
cut_section('tools', read('drills.html'))
cut_section('cheatsheets', read('cheats.html'))
rep('  </main>\n', read('watch.html') + read('pages.html') + '  </main>\n' + read('footer.html'))

# exam markup: close button, eye toggle on the history head
cut_section('exam', read('exam.html'))
rep("exam_intro: '30 questions, 5 pulled at random from every topic, shuffled together with no labels showing which topic each one is from - answer them all, then submit to see your score.',",
    "exam_intro: '30 fresh questions, 5 from each of Linux, Python, Networking, Git, DevOps and Grammar, shuffled together. Answer them all, then submit: every mistake shows why, and a link to the moment in the video that explains it.',")

# data script before the main script
rep('\n<script>\n(function(){\n', '\n<script>window.__DP_DATA = ' + data_js + ';</script>\n<script>\n(function(){\n')

# ---------------- JS patches ----------------
rep("    document.body.classList.toggle('page-learn', id === 'learn');\n    window.scrollTo({top:0, behavior:'instant' in window ? 'instant' : 'auto'});\n  }",
    "    document.body.classList.toggle('page-learn', id === 'learn');\n    window.scrollTo({top:0, behavior:'instant' in window ? 'instant' : 'auto'});\n    if(typeof dpOnPage === 'function') dpOnPage(id);\n  }")
rep("  var validPageTargets = ['home', 'learn', 'cheatsheets', 'resources', 'practice', 'essay', 'tools', 'exam'];",
    "  var validPageTargets = ['home', 'learn', 'cheatsheets', 'resources', 'essay', 'tools', 'exam', 'profile', 'settings', 'privacy', 'cookies', 'terms'];")
rep("  showPage(startPage && validPageTargets.indexOf(startPage) > -1 ? startPage : 'learn');",
    "  showPage(startPage && validPageTargets.indexOf(startPage) > -1 ? startPage : 'home');")

# Docs sidebar: click the open topic to fold/unfold its chapters; read marks
rep("""        btn.innerHTML = catIcon(topic) + '<span>' + topic + '</span>';
        if(isActive) btn.setAttribute('aria-current', 'true');
        btn.addEventListener('click', function(){
          if(learnState.topic === topic) return;
          goTo(topic, lastChapterFor(topic));
        });
        topicsEl.appendChild(btn);
        if(isActive){""",
"""        var folded = isActive && dpDocsCollapsed(topic);
        if(folded) btn.className += ' collapsed';
        btn.innerHTML = catIcon(topic) + '<span>' + topic + '</span>' + (isActive ? '<svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>' : '');
        if(isActive){ btn.setAttribute('aria-current', 'true'); btn.setAttribute('aria-expanded', folded ? 'false' : 'true'); }
        btn.addEventListener('click', function(){
          if(learnState.topic === topic){
            dpSetDocsCollapsed(topic, !dpDocsCollapsed(topic));
            renderLearnTopics();
            return;
          }
          dpSetDocsCollapsed(topic, false);
          goTo(topic, lastChapterFor(topic));
        });
        topicsEl.appendChild(btn);
        if(isActive && !folded){""")
rep("""            item.innerHTML = '<span class="learn-chapter-num">' + (i + 1) + '</span><span>' + ch.title + '</span>';
            item.addEventListener('click', function(){
              goTo(learnState.topic, i);""",
"""            item.innerHTML = '<span class="learn-chapter-num">' + (i + 1) + '</span><span>' + ch.title + '</span>' +
              (dpIsRead(topic, i) ? '<svg class="read-mark" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><title>Read</title><polyline points="20 6 9 17 4 12"/></svg>' : '');
            item.addEventListener('click', function(){
              goTo(learnState.topic, i);""")
rep("""      setupChmodCalc();
      applyUIStrings();
    }""", """      setupChmodCalc();
      applyUIStrings();
      if(dpReady) dpAfterLearnRender(contentEl, learnState);
    }""")
rep("    megaHooks.docsCount = function(topic){", "    megaHooks.learnRerender = renderLearnAll;\n    megaHooks.docsCount = function(topic){")

# Exam: bigger pool + fresh picks + sources + history eyes + close + XP
rep("""      base = base.filter(function(it){ return it.cat !== cat; }).concat(catOverrides[cat]);
    });
    return base;
  }""", """      base = base.filter(function(it){ return it.cat !== cat; }).concat(catOverrides[cat]);
    });
    return base.concat(dpVideoBankItems());
  }""")
a = s.index('  function pickExamSet(){')
b = s.index('\n  }\n', a) + 4
s = s[:a] + '  function pickExamSet(){ return dpPickExamSet(); }\n' + s[b:]
rep("""          (examEwKey ? explainWhyAreaHtml(examEwKey) : '') + '</div>';""", """          dpExamSourceHtml(item) + '</div>';""")
rep("""        missed.push({
          q: eq.item.q,""", """        missed.push({
          src: eq.item.src || null,
          q: eq.item.q,""")
rep("""              '<div class="exam-history-miss-line right"><span class="exam-history-miss-label">' + t('exam_correct_label') + '</span>' + m.correctText + '</div>' +
            '</div>';""", """              '<div class="exam-history-miss-line right"><span class="exam-history-miss-label">' + t('exam_correct_label') + '</span>' + m.correctText + '</div>' +
              (m.src ? dpWatchAtHtml(m.src) : '') +
            '</div>';""")
rep("""          '<button type="button" class="exam-history-toggle" data-idx="' + idx + '">' + t('exam_sneak_peek') + '</button>' +""",
    """          '<span class="exam-history-toggle" data-idx="' + idx + '">' + dpEyeBtn(false, 'this exam') + '</span>' +""")
rep("""        var detail = document.getElementById('examHistoryDetail' + btn.dataset.idx);
        if(!detail) return;
        var isHidden = detail.hasAttribute('hidden');
        if(isHidden){ detail.removeAttribute('hidden'); btn.textContent = t('exam_hide'); }
        else { detail.setAttribute('hidden', ''); btn.textContent = t('exam_sneak_peek'); }""",
"""        var detail = document.getElementById('examHistoryDetail' + btn.dataset.idx);
        if(!detail) return;
        var isHidden = detail.hasAttribute('hidden');
        if(isHidden) detail.removeAttribute('hidden'); else detail.setAttribute('hidden', '');
        btn.innerHTML = dpEyeBtn(isHidden, 'this exam');""")
rep("""    recordExamAttempt(correct, total);
    renderExam();""", """    recordExamAttempt(correct, total);
    dpExamFinished(correct, total);
    renderExam();""")
rep("""    examSubmitBtn.style.display = examSubmitted ? 'none' : '';
    examQuestions.forEach(function(eq, i){""", """    examSubmitBtn.style.display = examSubmitted ? 'none' : '';
    var dpClose = document.getElementById('examCloseBtn');
    if(dpClose) dpClose.style.display = examSubmitted ? '' : 'none';
    examQuestions.forEach(function(eq, i){""")
rep("""    if(!examQuestions.length){
      examBank.innerHTML = '<p style="color:var(--ink-soft);">' + t('exam_click_start') + '</p>';""",
"""    if(!examQuestions.length){
      var dpClose0 = document.getElementById('examCloseBtn');
      if(dpClose0) dpClose0.style.display = 'none';
      examBank.innerHTML = '<p style="color:var(--ink-soft);">' + t('exam_click_start') + '</p>';""")

# Essay: 20 prompts with written samples, local respin, offline grading, eyes
rep("""  var ESSAY_THEMES = [""", """  if(window.__DP_DATA && window.__DP_DATA.essays && window.__DP_DATA.essays.length){
    ESSAY_TOPICS = window.__DP_DATA.essays.map(function(e){ return e.q; });
  }
  var ESSAY_THEMES = [""")
rep("""        : { q: ESSAY_TOPICS[Math.floor(Math.random() * ESSAY_TOPICS.length)] };""",
    """        : { q: ESSAY_TOPICS[Math.floor(Math.random() * ESSAY_TOPICS.length)] };
      if(ESSAY_TOPICS.indexOf(essayTopic.q) < 0) essayTopic = { q: ESSAY_TOPICS[Math.floor(Math.random() * ESSAY_TOPICS.length)] };""")
rep("""    function fetchEssaySample(topicText){
""", """    function fetchEssaySample(topicText){
      var written = dpEssayEntry(topicText);
      if(written){
        essaySampleCache = {topic: topicText, sample: written.sample};
        renderEssaySample(essaySampleCache);
        return;
      }
""")
rep("""      var paras = state.sample.split(/\\n{2,}/).map(function(p){ return p.trim(); }).filter(Boolean);
      var html = paras.map(function(p){ return '<p>' + escapeHtml(p) + '</p>'; }).join('');
      essaySampleBodyEl.innerHTML = html + '<div class="essay-sample-note">' + escapeHtml(t('essay_sample_note')) + '</div>';""",
"""      essaySampleBodyEl.innerHTML = dpEssaySampleHtml(state.sample) + '<div class="essay-sample-note">' + escapeHtml(t('essay_sample_note')) + '</div>';""")
a = s.index("      if(essayAiReady()){\n        var theme = pickEssayTheme();")
b = s.index("      } else {\n        setTimeout(function(){ finishEssayRespin(pickDifferentStaticTopic()); }, 260);\n      }\n", a)
b_end = b + len("      } else {\n        setTimeout(function(){ finishEssayRespin(pickDifferentStaticTopic()); }, 260);\n      }\n")
s = s[:a] + "      // Always local: 20 prompts, each with a written sample answer.\n      setTimeout(function(){ finishEssayRespin(pickDifferentStaticTopic()); }, 320);\n" + s[b_end:]
rep("""      if(!essayAiReady()){
        essayStatusEl.textContent = t('essay_gen_unavailable');
        return;
      }""", """      if(!essayAiReady()){
        var localText = essayInput.value.trim();
        essayLastResult = dpLocalGradeEssay(essayTopic.q, localText);
        renderEssayResult(essayLastResult);
        saveEssayState();
        recordEssayAttempt(essayTopic.q, localText, essayLastResult);
        dpEssayDone(essayLastResult);
        essayStatusEl.textContent = '';
        return;
      }""")
rep("""        if(essayLastResult) recordEssayAttempt(topicText, essayText, essayLastResult);""",
    """        if(essayLastResult){ recordEssayAttempt(topicText, essayText, essayLastResult); dpEssayDone(essayLastResult); }""")
rep("""          (overall ? '<div class="essay-overall"><b>' + escapeHtml(t('essay_overall_label')) + ':</b> ' + escapeHtml(overall) + '</div>' : '')""",
    """          (overall ? '<div class="essay-overall"><b>' + escapeHtml(t('essay_overall_label')) + ':</b> ' + escapeHtml(overall) + '</div>' : '') +
          (result.local ? '<div class="essay-local-note">Checked in your browser with a writing checklist (task coverage, structure, linking words, vocabulary range and common errors), not by a person or an AI. Treat the score as a guide.</div>' : '')""")
rep("""            '<button type="button" class="exam-history-toggle" data-idx="' + idx + '">' + t('essay_view') + '</button>' +""",
    """            '<span class="exam-history-toggle" data-idx="' + idx + '">' + dpEyeBtn(false, 'this essay') + '</span>' +""")
rep("""          if(isHidden){ detail.removeAttribute('hidden'); btn.textContent = t('essay_hide'); }
          else { detail.setAttribute('hidden', ''); btn.textContent = t('essay_view'); }""",
"""          if(isHidden) detail.removeAttribute('hidden'); else detail.setAttribute('hidden', '');
          btn.innerHTML = dpEyeBtn(isHidden, 'this essay');""")

rep("""  function renderBookmarks(){
    if(!bookmarksTable) return;""", """  function renderBookmarks(){
    if(dpReady) renderSources();
    if(!bookmarksTable) return;""")
# ---------------- app layer ----------------
app_js = ''.join(open(p, encoding='utf-8').read() for p in sorted(glob.glob(os.path.join(HERE, 'js', '*.js'))))
app_js += '''
  // exam + essay glue that needs the exam/essay scope above
  function dpExamFinished(correct, total){
    var pct = Math.round(correct / total * 100);
    dpStat('examsTaken');
    if(pct > (dpProg.stats.bestExamPct || 0)){ dpProg.stats.bestExamPct = pct; dpSaveProg(); }
    var xp = dpAwardXp(correct, 'Exam: ' + correct + '/' + total, null, true);
    if(pct >= 80) xp += dpAwardXp(25, 'Exam score of ' + pct + '%', null, true);
    if(xp) dpToast('<span class="xp">+' + xp + ' XP</span><span>Exam submitted</span>');
  }
  function dpEssayDone(result){
    dpStat('essays');
    var today = dpDayKey();
    var n = (dpProg.stats['essays:' + today] || 0);
    dpProg.stats['essays:' + today] = n + 1; dpSaveProg();
    if(n < 3) dpAwardXp(15, 'Submitted an essay');
  }
  (function(){
    var closeBtn = document.getElementById('examCloseBtn');
    if(closeBtn) closeBtn.addEventListener('click', function(){
      examQuestions = []; examAnswers = {}; examSubmitted = false;
      examScore.textContent = ''; examStartBtn.textContent = t('exam_start');
      renderExam();
      window.scrollTo({top: 0, behavior: 'smooth'});
    });
    // one eye on the History heading hides or shows the whole list of past exams / essays
    [['examHistory', 'past exams', 'fn-exam-history-open'], ['essayHistory', 'past essays', 'fn-essay-history-open']].forEach(function(cfg){
      var list = document.getElementById(cfg[0]);
      if(!list) return;
      var head = list.parentElement.querySelector('.exam-history-head');
      if(!head) return;
      var open = true;
      try { open = localStorage.getItem(cfg[2]) !== '0'; } catch(e){}
      var holder = document.createElement('span');
      head.appendChild(holder);
      var paint = function(){ holder.innerHTML = dpEyeBtn(open, cfg[1]); list.hidden = !open; };
      holder.addEventListener('click', function(){ open = !open; try { localStorage.setItem(cfg[2], open ? '1' : '0'); } catch(e){} paint(); });
      paint();
    });
  })();
'''
tail = '\n})();\n</script>'
idx = s.rindex(tail)
s = s[:idx] + '\n' + app_js + s[idx:]

# ---------------- v119 patches ----------------
rep("""    megaHooks.openDocs = function(topic){
      if(!currentLearn()[topic]) return;
      goTo(topic, lastChapterFor(topic));
      goToPage('learn');
    };""", """    megaHooks.openDocs = function(topic){
      if(!currentLearn()[topic]) return;
      goTo(topic, lastChapterFor(topic));
      goToPage('learn');
    };
    megaHooks.openDocsAt = function(topic, ch){
      if(!currentLearn()[topic]) return;
      var n = currentLearn()[topic].chapters.length;
      goTo(topic, (ch === null || ch === undefined || isNaN(ch)) ? lastChapterFor(topic) : Math.max(0, Math.min(ch, n - 1)));
      goToPage('learn');
    };
    megaHooks.docsState = function(){ return {topic: learnState.topic, chapter: learnState.chapter}; };""")
rep("  var SITE_EDITS_URL = 'edits.json';", "  var SITE_EDITS_URL = (/^https?:$/.test(location.protocol) ? '/' : '') + 'edits.json';")
rep("  var BOOKMARKS_LIBRARY_URL = 'bookmarks.json';", "  var BOOKMARKS_LIBRARY_URL = (/^https?:$/.test(location.protocol) ? '/' : '') + 'bookmarks.json';")
rep("    renderMegaGrid('sources', megaHooks.sourcesCount, 'video');", "    if(!(typeof dpRenderMegaSources === 'function' && dpReady && dpRenderMegaSources())) renderMegaGrid('sources', megaHooks.sourcesCount, 'video');")
rep("""      examBank.appendChild(card);
    });
    updateExamStatus();
  }""", """      examBank.appendChild(card);
    });
    updateExamStatus();
    if(typeof dpExamAfterRender === 'function' && dpReady) dpExamAfterRender();
  }""")
rep("""      examScore.textContent = '';
      return;
    }
    examSubmitBtn.style.display""", """      examScore.textContent = '';
      if(typeof dpExamAfterRender === 'function' && dpReady) dpExamAfterRender();
      return;
    }
    examSubmitBtn.style.display""")
rep("  renderExam();\n  renderExamHistory();\n\n  onLangChange", "  try { renderExam(); renderExamHistory(); } catch(e){ if(window.console) console.error(e); }\n\n  onLangChange")
rep("    history.unshift({ ts: Date.now(), correct: correct, total: total, missed: missed });",
    "    history.unshift({ ts: Date.now(), correct: correct, total: total, missed: missed, cats: dpExamCats(), secs: dpExamSecs() });")

# ---------- v120: Cloud topic ----------
for old in ["  var MEGA_TOPICS = ['Linux','Python','Networking','Git','Docker','Kubernetes','DevOps'];",
            "  var CHEATSHEETS_TOPICS = ['Linux', 'Python', 'Networking', 'Git', 'Docker', 'Kubernetes', 'DevOps'];",
            "  var LEARN_TOPICS_ORDER = ['Linux','Python','Networking','Git','Docker','Kubernetes','DevOps'];",
            "  var CAT_LOGOS = ['Linux','Python','Networking','Git','Docker','Kubernetes','DevOps'];"]:
    rep(old, old.replace("'Kubernetes', 'DevOps'", "'Kubernetes', 'Cloud', 'DevOps'").replace("'Kubernetes','DevOps'", "'Kubernetes','Cloud','DevOps'"))
rep("  var LEARN_CONTENT_VERSION = '3';", "  var LEARN_CONTENT_VERSION = '4';")
rep("""        if(Object.keys(movedLearnEdits).length) localStorage.setItem('fn-content-overrides-learn-v2-backup', JSON.stringify(movedLearnEdits));
      } else {""", """        if(Object.keys(movedLearnEdits).length) localStorage.setItem('fn-content-overrides-learn-v2-backup', JSON.stringify(movedLearnEdits));
      } else if(learnVer !== '3') {""")
rep("""      localStorage.setItem(CONTENT_OVERRIDES_KEY, JSON.stringify(contentOverrides));
      localStorage.setItem('fn-learn-content-version', LEARN_CONTENT_VERSION);""", """      if(learnVer === '2' || learnVer === '3'){
        // v3 -> v4: "Cloud computing & AWS" (DevOps chapter 3) became chapter 2 of the new
        // Cloud topic; the DevOps chapters after it move up one. Pen edits, read ticks and
        // the open chapter all follow.
        var dpMapDevOps = function(n){ n = parseInt(n, 10); return n === 2 ? ['Cloud', 1] : ['DevOps', n > 2 ? n - 1 : n]; };
        var prevOverrides = contentOverrides;
        contentOverrides = {};
        Object.keys(prevOverrides).forEach(function(k){
          var m = /^learn:DevOps:(\\d+):(.*)$/.exec(k);
          if(m){ var to = dpMapDevOps(m[1]); contentOverrides['learn:' + to[0] + ':' + to[1] + ':' + m[2]] = prevOverrides[k]; }
          else if(!contentOverrides.hasOwnProperty(k)) contentOverrides[k] = prevOverrides[k];
        });
        try {
          var readMarks = JSON.parse(localStorage.getItem('fn-docs-read') || 'null');
          if(readMarks){
            var newMarks = {};
            Object.keys(readMarks).forEach(function(k){
              var m = /^DevOps:(\\d+)$/.exec(k);
              if(m){ var to = dpMapDevOps(m[1]); newMarks[to[0] + ':' + to[1]] = readMarks[k]; } else newMarks[k] = readMarks[k];
            });
            localStorage.setItem('fn-docs-read', JSON.stringify(newMarks));
          }
          var ls = JSON.parse(localStorage.getItem('fn-learn-state') || 'null');
          if(ls){
            if(ls.topic === 'DevOps'){ var cur = dpMapDevOps(ls.chapter); ls.topic = cur[0]; ls.chapter = cur[1]; }
            if(ls.last && ls.last.DevOps !== undefined){
              var lastTo = dpMapDevOps(ls.last.DevOps);
              if(lastTo[0] === 'Cloud'){ ls.last.Cloud = 1; ls.last.DevOps = 0; } else ls.last.DevOps = lastTo[1];
            }
            localStorage.setItem('fn-learn-state', JSON.stringify(ls));
          }
        } catch(e2){}
      }
      localStorage.setItem(CONTENT_OVERRIDES_KEY, JSON.stringify(contentOverrides));
      localStorage.setItem('fn-learn-content-version', LEARN_CONTENT_VERSION);""")


# ---------- v121 patches ----------
# page editing is gone (the published edits.json still applies)
m = re.search(r'<div class="edit-mode-bar" id="editModeBar" hidden>.*?</div>\n', s, re.S)
assert m
s = s[:m.start()] + s[m.end():]
rep("  try { EDIT_MODE = localStorage.getItem('fn-edit-mode') === '1'; } catch(e){}", "  try { localStorage.removeItem('fn-edit-mode'); localStorage.removeItem('fn-edit-undo-stack'); } catch(e){}")
# the Resources menu opens on the tab for the page you're on, with the current item marked
rep("""    if(open && resourcesMegaEl.hidden){
      renderMegaGrids();
      setMegaTab('docs');
    }""", """    if(open && resourcesMegaEl.hidden){
      renderMegaGrids();
      if(typeof dpRenderMegaPractice === 'function' && dpReady) dpRenderMegaPractice();
      setMegaTab(typeof dpMegaTabFor === 'function' && dpReady ? dpMegaTabFor() : 'docs');
      if(typeof dpMarkMegaCurrent === 'function' && dpReady) dpMarkMegaCurrent();
    }""")
# library rows keep their level and lecture count; every library item shows (no more "removed")
rep("""          libKey: typeof row.libKey === 'string' ? row.libKey : '',""", """          libKey: typeof row.libKey === 'string' ? row.libKey : '',
          level: typeof row.level === 'string' ? row.level : '', lectures: parseInt(row.lectures, 10) || 0,""")
rep("""    var dismissed = loadDismissed();
    var changed = false;""", """    var dismissed = [];
    var changed = false;
    var dpKeysNow = {};""")
rep("""      var key = libraryKey(item.url);
      if(!key || dismissed.indexOf(key) > -1) return;""", """      var key = libraryKey(item.url);
      if(!key || dismissed.indexOf(key) > -1) return;
      dpKeysNow[key] = true;
      var dpLvl = String(item.level || ''), dpLec = parseInt(item.lectures, 10) || 0;""")
rep("""        if(row.libKey !== key){ row.libKey = key; changed = true; }""", """        if(row.libKey !== key){ row.libKey = key; changed = true; }
        if(row.level !== dpLvl || (row.lectures || 0) !== dpLec){ row.level = dpLvl; row.lectures = dpLec; changed = true; }""")
rep("""          auto: {}, libKey: key, fileVals: fv
        });""", """          auto: {}, libKey: key, fileVals: fv, level: dpLvl, lectures: dpLec
        });""")
rep("""    if(changed){ renderBookmarks(); saveBookmarks(); }
    return changed;""", """    if(typeof dpLibKeys !== 'undefined') dpLibKeys = dpKeysNow;
    if(changed) saveBookmarks();
    renderBookmarks();
    return changed;""")
# Docs notes are private
rep('          <textarea class="learn-notes-textarea" id="learnNotesTextarea"></textarea>',
    '          <textarea class="learn-notes-textarea" id="learnNotesTextarea"></textarea>\n          <p class="learn-notes-private"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg><span>Private. Only you can see your notes: they sync to your account when you are signed in and are never shown on your profile.</span></p>')

# Link previews (Discord, WhatsApp, X, Slack...): Open Graph + Twitter card tags and a 1200x630 image (public/og-v3.png)
_desc = 'Free docs, video courses and hands-on labs. Track your progress, earn XP and keep your streak going.'
rep('<title>DevOps</title>', '<title>Stackwise: learn DevOps, one command at a time</title>\n'
    '<meta name="description" content="' + _desc + '">\n'
    '<meta name="theme-color" content="#8B5CF6">\n'
    '<meta property="og:type" content="website">\n'
    '<meta property="og:site_name" content="Stackwise">\n'
    '<meta property="og:title" content="Learn DevOps, one command at a time">\n'
    '<meta property="og:description" content="' + _desc + '">\n'
    '<meta property="og:url" content="https://study.demee.cc/">\n'
    '<meta property="og:image" content="https://study.demee.cc/og-v3.png">\n'
    '<meta property="og:image:type" content="image/png">\n'
    '<meta property="og:image:width" content="1200">\n'
    '<meta property="og:image:height" content="630">\n'
    '<meta property="og:image:alt" content="Stackwise">\n'
    '<meta name="twitter:card" content="summary_large_image">\n'
    '<meta name="twitter:title" content="Learn DevOps, one command at a time">\n'
    '<meta name="twitter:description" content="' + _desc + '">\n'
    '<meta name="twitter:image" content="https://study.demee.cc/og-v3.png">')

# v181: edit mode has no button any more (removed above) and edits.json is empty, so with no stored edits the
# editable-text pass has nothing to do. It ran after every practice card was drawn, walking every editable element
# each time, and cost about a second of start-up on a phone.
rep("""  function refreshEditableEls(){
    document.querySelectorAll('[data-edit-id]').forEach(wireEditable);
  }""", """  function refreshEditableEls(){
    if(!EDIT_MODE && !dpEditsExist()) return;
    document.querySelectorAll('[data-edit-id]').forEach(wireEditable);
  }
  function dpEditsExist(){
    for(var k in contentOverrides) if(hasOwn(contentOverrides, k)) return true;
    for(var j in siteEdits) if(hasOwn(siteEdits, j)) return true;
    return false;
  }""")

# v182: installable app. The manifest and icons live in public/; the service worker is built below from v2/sw.js.
rep('<link rel="apple-touch-icon" href="/apple-touch-icon.png">', '<link rel="apple-touch-icon" href="/apple-touch-icon.png">\n<link rel="manifest" href="/manifest.webmanifest">\n<meta name="apple-mobile-web-app-title" content="Stackwise">')

# Docs chapters (topic_*.py + new_*.py)
import sys as _sys
_sys.path.insert(0, LEARN)
import build as _learn
s = _learn.splice(s)
# v174: the chapter text is its own file, named after its content: the page loads it after it's up, and
# browsers keep it until the Docs actually change (see public/_headers), instead of on every deploy.
import hashlib as _hashlib
_docs_json = json.dumps(_learn.DOCS, ensure_ascii=False, separators=(',', ':'))
DOCS_ASSET = '/assets/docs.' + _hashlib.sha256(_docs_json.encode('utf-8')).hexdigest()[:12] + '.json'
rep('</head>', '<link rel="preload" href="' + DOCS_ASSET + '" as="fetch" crossorigin="anonymous">\n<script>window.DP_DOCS_URL = "' + DOCS_ASSET + '";</script>\n</head>')
_lx_json = json.dumps(LX_FULL, ensure_ascii=False, separators=(',', ':'))
LX_ASSET = '/assets/linux.' + _hashlib.sha256(_lx_json.encode('utf-8')).hexdigest()[:12] + '.json'
rep('</head>', '<script>window.DP_LX_URL = "' + LX_ASSET + '";</script>\n</head>')

# Drop the old Georgian translation (UI strings, cheat sheets, Docs chapters, questions,
# tool blurbs, AI prompt lines). The site is English only. LANG stays 'en' so saved keys
# that include it (explain-why cache) don't change.
def cut_between(start, end, keep_end=True):
    global s
    assert s.count(start) == 1, ('NOT UNIQUE', start[:80])
    a = s.index(start)
    b = s.index(end, a)
    s = s[:a] + s[b if keep_end else b + len(end):]

cut_between(',\n    ka: {\n', '\n  };\n  // ---------- Site-wide "Edit mode"')
rep(",\n      lang_toggle_label: 'ქარ', lang_toggle_title: 'Switch to Georgian'", '')
rep("""  // Georgian is switched off until the site is finished (the translations are kept
  // in UI_STRINGS.ka for later). Always English, and forget any saved 'ka' choice.
""", "  // English only. Forget any old saved language choice.\n")
cut_between("    var langBtn = document.getElementById('langToggle');", '    refreshEditableEls();')
rep("document.documentElement.setAttribute('lang', LANG === 'ka' ? 'ka' : 'en');", "document.documentElement.setAttribute('lang', 'en');")
cut_between('  function setLang(l){', '  applyUIStrings();\n  setEditMode(EDIT_MODE);')
cut_between("  var langToggleBtn = document.getElementById('langToggle');", "  var editModeToggleBtn")
cut_between('    <section id="cheatsheetsSourceKa"', '    </section>\n', keep_end=False)
rep("  var CHEATSHEETS_KA_GROUPS = parseCheatSource('cheatsheetsSourceKa');\n", '')
rep("return LANG === 'ka' ? CHEATSHEETS_KA_GROUPS : CHEATSHEETS_EN_GROUPS;", 'return CHEATSHEETS_EN_GROUPS;')
cut_between('  var LEARN_DIAG_TOOL_LIFECYCLE_KA = ', '\n', keep_end=False)
cut_between('  var LEARN_DIAG_CICD_GATE_KA = ', '\n', keep_end=False)
cut_between('var LEARN_KA = {', '  function currentLearn(){')
rep("function currentLearn(){ return LANG === 'ka' ? LEARN_KA : LEARN_EN; }", 'function currentLearn(){ return LEARN_EN; }')
cut_between('  var STATIC_Q_KA_ONLY = [', '  var qbank = ')
rep("""    if(LANG !== 'ka') return STATIC_Q;
    var grammar = STATIC_Q.filter(function(it){ return it.cat === 'Grammar'; });
    return STATIC_Q_KA_ONLY.concat(grammar);
""", '    return STATIC_Q;\n')
_n = len(re.findall(r",\s*descKa:'(?:[^'\\]|\\.)*'", s))
assert _n > 20, ('descKa', _n)
s = re.sub(r",\s*descKa:'(?:[^'\\]|\\.)*'", '', s)
rep("chip.title = (LANG === 'ka' ? item.descKa : item.descEn) || item.name;", 'chip.title = item.descEn || item.name;')
rep("""    var langRule = (LANG === 'ka' && cat !== 'Grammar')
      ? ' Write "q" and "a" in Georgian (ქართული ენა), but keep any command names, code, and technical terms in their original Latin-script form.'
      : '';
""", "    var langRule = '';\n")
rep("""    var langLine = LANG === 'ka'
      ? ' Reply in Georgian (ქართული ენა), but keep command names, code, and technical terms in their original Latin-script form.'
      : '';
""", "    var langLine = '';\n")
_geo = re.search(r'[Ⴀ-ჿᲐ-Ჿⴀ-⴯]', s)
assert not _geo, ('Georgian text left', s[max(0, _geo.start() - 80):_geo.start() + 40])
assert "'ka'" not in s and '_KA' not in s, 'Georgian code path left'

# The local copy (dev/devops-practice-site.html, opened straight from disk by some tests) has the Docs text
# inline, since there's no server to fetch /assets/ from. The published page stays lean.
open(OUT, 'w', encoding='utf-8').write(s.replace('</head>', '<script>window.__LEARN_HTML = ' + _docs_json.replace('</', '<' + chr(92) + '/') + ';</script>' + chr(10) +
    '<script>window.__LX_DATA = ' + _lx_json.replace('</', '<' + chr(92) + '/') + ';</script>' + chr(10) + '</head>', 1))
print('built', OUT, len(s), 'bytes; tests', len(tests), 'drills', len(data['drills']), 'essays', len(data['essays']))
# In the repo (dev/ next to public/), also publish it as public/index.html.
_pub = os.path.join(WORK, '..', 'public')
if os.path.isdir(_pub) and os.path.isfile(os.path.join(WORK, '..', 'schema.sql')):
    open(os.path.join(_pub, 'index.html'), 'w', encoding='utf-8').write(s)
    print('copied to', os.path.normpath(os.path.join(_pub, 'index.html')))
    # v174: the Docs text file (old versions removed), the index the server's /docs pages use, and the
    # files search engines read.
    _assets = os.path.join(_pub, 'assets')
    os.makedirs(_assets, exist_ok=True)
    for _f in os.listdir(_assets):
        if (_f.startswith('docs.') and _f.endswith('.json') and '/assets/' + _f != DOCS_ASSET) or (_f.startswith('linux.') and _f.endswith('.json') and '/assets/' + _f != LX_ASSET):
            os.remove(os.path.join(_assets, _f))
    open(os.path.join(_pub, DOCS_ASSET.lstrip('/')), 'w', encoding='utf-8').write(_docs_json)
    open(os.path.join(_pub, LX_ASSET.lstrip('/')), 'w', encoding='utf-8').write(_lx_json)
    NL = chr(10)
    # v183: certificate questions go to the server only, never into the page.
    import cert_bank as _cert_bank
    open(os.path.join(WORK, '..', 'lib', 'cert_bank.js'), 'w', encoding='utf-8', newline=NL).write(_cert_bank.build(set(_learn.DOCS)))
    for _t, _qs in _cert_bank.BANK.items():
        for _q in _qs:
            assert _q[0] not in s and json.dumps(_q[0])[1:-1] not in s and _q[0] not in _docs_json, 'certificate question leaked into the page: ' + _q[0]
    open(os.path.join(WORK, '..', 'lib', 'docs_asset.js'), 'w', encoding='utf-8', newline=NL).write(
        '// Written by dev/v2/build_v2.py. Do not edit: rebuild instead.' + NL +
        'export const DOCS_ASSET = ' + json.dumps(DOCS_ASSET) + ';' + NL +
        'export const DOCS_INDEX = ' + json.dumps(_learn.INDEX, ensure_ascii=False) + ';' + NL)
    SITE = 'https://study.demee.cc'
    import datetime as _dt
    _today = _dt.date.today().isoformat()
    _urls = ['/', '/sources', '/exam', '/challenges', '/interview', '/certificates', '/cheat-sheets']
    # v184: the Linux path: roadmap, stages, the command reference and every lesson page
    _urls += ['/linux', '/linux/commands', '/linux/combos', '/linux/scenarios', '/linux/compare']
    _urls += ['/linux/stage/' + str(st[0]) for st in data['linux']['stages']]
    _urls += ['/linux/commands/' + c[0] for c in data['linux']['cmds']]
    _urls += ['/linux/combos/' + k[0] for k in data['linux']['combos']] + ['/linux/scenarios/' + k[0] for k in data['linux']['scenarios']]
    open(os.path.join(WORK, '..', 'lib', 'linux_index.js'), 'w', encoding='utf-8', newline=NL).write(
        '// Written by dev/v2/build_v2.py from dev/learn/lx_*.py. Do not edit: rebuild instead.' + NL +
        'export const LINUX_INDEX = ' + json.dumps({'stages': data['linux']['stages'], 'cmds': [c[:2] for c in data['linux']['cmds']],
                                                    'combos': data['linux']['combos'], 'scenarios': data['linux']['scenarios']}, ensure_ascii=False) + ';' + NL)
    _urls += ['/cheat-sheets/' + t.lower() for t in _learn.INDEX]
    _urls += ['/challenges/' + t.lower() for t in _learn.INDEX]   # v178: each has its own title and preview
    for _t, _chs in _learn.INDEX.items():
        _urls += ['/docs/' + _t.lower() + '/' + str(_i + 1) for _i in range(len(_chs))]
    open(os.path.join(_pub, 'sitemap.xml'), 'w', encoding='utf-8', newline=NL).write(
        '<?xml version="1.0" encoding="UTF-8"?>' + NL + '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + NL +
        ''.join('  <url><loc>' + SITE + u + '</loc><lastmod>' + _today + '</lastmod></url>' + NL for u in _urls) + '</urlset>' + NL)
    open(os.path.join(_pub, 'robots.txt'), 'w', encoding='utf-8', newline=NL).write(NL.join([
        'User-agent: *', 'Allow: /', 'Disallow: /api/', 'Disallow: /auth/', 'Disallow: /admin', '', 'Sitemap: ' + SITE + '/sitemap.xml', '']))
    open(os.path.join(_pub, '_headers'), 'w', encoding='utf-8', newline=NL).write(NL.join([
        '# Files under /assets/ are named after their content, so they can be cached for good.',
        '/assets/*', '  Cache-Control: public, max-age=31536000, immutable',
        '# v182: browsers must always check for a new service worker and manifest.',
        '/sw.js', '  Cache-Control: no-cache',
        '/manifest.webmanifest', '  Cache-Control: no-cache', '  Content-Type: application/manifest+json', '']))
    # v182: the service worker. Its version changes with the page, so each deploy installs a fresh one.
    _sw_version = _hashlib.sha256((s + DOCS_ASSET + LX_ASSET).encode('utf-8')).hexdigest()[:12]
    _precache = ['/', '/bookmarks.json', '/edits.json', '/favicon.svg', '/manifest.webmanifest', '/icons/icon-192.png', DOCS_ASSET, LX_ASSET]
    _sw = open(os.path.join(HERE, 'sw.js'), encoding='utf-8').read()
    assert '__VERSION__' in _sw and '__PRECACHE__' in _sw
    open(os.path.join(_pub, 'sw.js'), 'w', encoding='utf-8', newline=NL).write(
        '// Built from dev/v2/sw.js by build_v2.py. Do not edit: rebuild instead.' + NL +
        _sw.replace("'__VERSION__'", json.dumps(_sw_version)).replace('__PRECACHE__', json.dumps(_precache)))
    print('docs', DOCS_ASSET, len(_docs_json) // 1024, 'KB; linux', LX_ASSET, len(_lx_json) // 1024, 'KB;', len(_urls), 'urls in sitemap.xml')
