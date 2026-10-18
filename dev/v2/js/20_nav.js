
  // ---------- Top bar: highlight where you are; the menu opens on the matching tab ----------
  var DP_PAGE_TAB = {learn: 'docs', cheatsheets: 'practice', exam: 'practice', essay: 'practice', tools: 'practice', interview: 'practice', certs: 'practice', linux: 'practice', resources: 'sources', watch: 'sources'};
  function dpMegaTabFor(){ return DP_PAGE_TAB[dpCurrentPage] || 'docs'; }
  function dpPaintNavActive(id){
    var pb = document.getElementById('profileBtn');
    if(pb) pb.classList.toggle('active', id === 'profile' || id === 'settings');
    var home = document.getElementById('homeNavLink');
    if(home) home.classList.toggle('active', id === 'home');
    // Direct tabs (Docs, Courses, Exam, Challenges) light up for their page; Resources for the rest.
    var direct = false;
    document.querySelectorAll('.nav-link[data-nav]').forEach(function(l){ var on = (' ' + l.getAttribute('data-nav') + ' ').indexOf(' ' + id + ' ') > -1 && getComputedStyle(l).display !== 'none'; l.classList.toggle('active', on); if(on) direct = true; });
    var res = document.getElementById('resourcesNavLink');
    if(res) res.classList.toggle('active', !direct && !!DP_PAGE_TAB[id]);
    document.querySelectorAll('#profileMenu [data-go]').forEach(function(b){ b.classList.toggle('current', b.getAttribute('data-go') === id); });
  }
  // Marks the tile / card / box for the page you're on inside the open menu.
  function dpMarkMegaCurrent(){
    var mega = document.getElementById('resourcesMega');
    if(!mega) return;
    mega.querySelectorAll('.is-current').forEach(function(el){ el.classList.remove('is-current'); });
    var page = dpCurrentPage, sel = [];
    if(page === 'learn' && megaHooks.docsState){ var d = megaHooks.docsState(); if(d && d.topic) sel.push('[data-mega-open="docs"][data-topic="' + d.topic + '"]'); }
    if(page === 'cheatsheets') sel.push('[data-mega-page="cheatsheets"]');
    if(page === 'exam' || page === 'essay' || page === 'tools' || page === 'interview' || page === 'certs' || page === 'linux') sel.push('[data-mega-page="' + page + '"]');
    if(page === 'resources' || page === 'watch') sel.push('[data-mega-kind="' + (page === 'watch' ? 'youtube' : dpSrcKind) + '"]');
    sel.forEach(function(q){ var el = mega.querySelector(q); if(el) el.classList.add('is-current'); });
    var tab = mega.querySelector('.mega-side-item[data-mega-tab="' + dpMegaTabFor() + '"]');
    mega.querySelectorAll('.mega-side-item').forEach(function(b){ b.classList.toggle('here', b === tab && !!DP_PAGE_TAB[page]); });
  }

  // ---------- Practice tools menu: four boxes like the Sources ones ----------
  function dpRenderMegaPractice(){
    var box = document.getElementById('megaCards-practice');
    if(!box) return;
    var eh = dpLoad('fn-exam-history', []) || [];
    var best = 0; eh.forEach(function(x){ best = Math.max(best, Math.round(x.correct / x.total * 100)); });
    var csItems = 0; Object.keys(DP.cheats || {}).forEach(function(tp){ (DP.cheats[tp] || []).forEach(function(b){ csItems += b[1].length; }); });
    var known = Object.keys(dpLoad('fn-cs-known-v1', {}) || {}).length;
    var essays = (dpLoad('fn-essay-history', []) || []).length;
    var chDone = typeof dpChDoneCount === 'function' ? dpChDoneCount() : 0;
    var list = [
      {page: 'exam', color: '#F59E0B', title: 'Exam', icon: '<circle cx="12" cy="13" r="8"/><line x1="12" y1="13" x2="12" y2="9"/><line x1="12" y1="13" x2="15" y2="15"/><line x1="9" y1="2" x2="15" y2="2"/>',
        count: eh.length ? eh.length + ' taken · best ' + best + '%' : '30 questions', desc: 'Fresh questions from every topic. Miss one and jump to the video moment that explains it.'},
      {page: 'cheatsheets', color: '#14B8A6', title: 'Cheat sheets', icon: '<rect x="4" y="3" width="16" height="18" rx="2"/><line x1="8" y1="8" x2="16" y2="8"/><line x1="8" y1="12" x2="16" y2="12"/><line x1="8" y1="16" x2="13" y2="16"/>',
        count: csItems + ' lines' + (known ? ' · ' + known + ' known' : ''), desc: 'Every command at a glance, with flashcards, a quick quiz and one-click copy.'},
      {page: 'essay', color: '#8B5CF6', title: 'Essay', icon: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>',
        count: essays ? essays + ' written' : '20 prompts', desc: 'Write 200-250 words, get instant feedback, compare with a model answer.'},
      {page: 'tools', color: '#22C55E', title: 'Challenges', icon: '<polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/>',
        count: chDone ? chDone + ' solved' : DP_CH_TOPICS.length + ' topics', desc: 'Hands-on missions for every topic: fix crashing containers, broken pipelines, leaked secrets and more.'},
      {page: 'interview', color: '#3B82F6', title: 'Interview prep', icon: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><line x1="8" y1="9" x2="16" y2="9"/><line x1="8" y1="13" x2="13" y2="13"/>',
        count: (DP.interview || []).length + ' questions', desc: 'Real interview questions for every topic, with answers that land and links to go deeper.'},
      {page: 'certs', color: '#16A34A', title: 'Certificates', icon: '<circle cx="12" cy="9" r="6"/><path d="M8.5 14 7 22l5-3 5 3-1.5-8"/>',
        count: '8 topics', desc: 'Pass a topic\'s test and get a certificate with a public page you can share or add to LinkedIn.'},
      {page: 'linux', color: '#0EA5E9', title: 'Linux path', icon: '<polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/><path d="M14 5h6M14 9h4"/>',
        count: ((DP.linux || {}).cmds || []).length + ' commands', desc: 'Ten stages from first command to production troubleshooting, with combos, scenarios and a practice lab.'}
    ];
    box.className = 'mega-kinds four';
    box.innerHTML = list.map(function(c, k){
      return '<button type="button" class="mega-kind" data-mega-page="' + c.page + '" style="--k:' + c.color + '; animation-delay:' + (k * 0.04) + 's">' +
        '<span class="mega-kind-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + c.icon + '</svg></span>' +
        '<span class="mega-kind-title">' + c.title + '</span><span class="mega-kind-count">' + dpEsc(c.count) + '</span>' +
        '<span class="mega-kind-desc">' + c.desc + '</span><span class="mega-kind-go">Open ' + DP_ICONS.arrow + '</span></button>';
    }).join('');
  }
  document.addEventListener('click', function(e){
    var b = e.target.closest('[data-mega-page]');
    if(!b) return;
    e.preventDefault();
    closeAllNavDropdowns();
    goToPage(b.getAttribute('data-mega-page'));
  });
