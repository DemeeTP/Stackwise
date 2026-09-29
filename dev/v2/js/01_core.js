
  // =====================================================================
  // v2 app layer: runs at the end of the main script, so it can use every
  // helper above (showPage, catIcon, bookmarkRows, Q, setEditMode, ...).
  // =====================================================================
  var DP = window.__DP_DATA || {videos: {}, tests: [], drills: [], essays: []};
  var DP_TOPICS = ['Linux', 'Python', 'Networking', 'Git', 'Docker', 'Kubernetes', 'Cloud', 'DevOps'];
  var DP_TOPIC_BLURB = {
    Linux: 'The operating system under almost every server. Files, permissions, processes, SSH and the commands you will type every day.',
    Python: 'The glue language of DevOps. Syntax, data structures, functions, classes and the scripts that automate the boring parts.',
    Networking: 'How machines find and talk to each other: IPs, ports, DNS, HTTP, subnets, firewalls and cloud networks.',
    Git: 'Version control for everything. Commits, branches, merges, remotes and the CI pipelines that start with a push.',
    Docker: 'Package an app with everything it needs and run it the same way everywhere. Images, containers, Dockerfiles and Compose.',
    Kubernetes: 'Run many containers across many machines and keep them healthy. Pods, Deployments, Services and kubectl.',
    Cloud: 'Renting servers, storage and networks by the hour. AWS, Azure and Google Cloud, IAM, VPCs, S3 and keeping the bill small.',
    DevOps: 'How it all fits together: CI/CD, infrastructure as code, configuration, monitoring and the culture behind it.'
  };
  var DP_ICONS = {
    arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="13 6 19 12 13 18"/></svg>',
    ext: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17L17 7"/><polyline points="8 7 17 7 17 16"/></svg>',
    play: '<svg viewBox="0 0 24 24" fill="currentColor"><polygon points="7 4 20 12 7 20 7 4"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>',
    test: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>',
    chat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>',
    more: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>',
    star: '<svg viewBox="0 0 24 24" fill="currentColor"><polygon points="12 2 15.1 8.6 22 9.3 16.8 14 18.2 21 12 17.5 5.8 21 7.2 14 2 9.3 8.9 8.6 12 2"/></svg>',
    flame: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2c1 3.5 4.5 5.5 4.5 10.2A4.5 4.5 0 0 1 12 16.7a4.5 4.5 0 0 1-4.5-4.5c0-1.6.6-2.9 1.5-4 .1 1.5 1 2.6 2.1 2.6C12.7 10.8 11 6 12 2z"/><path d="M5 13.5C5 18 8.1 22 12 22s7-4 7-8.5c0 2.9-3.1 5.4-7 5.4s-7-2.5-7-5.4z" opacity=".55"/></svg>',
    bolt: '<svg viewBox="0 0 24 24" fill="currentColor"><polygon points="13 2 4 14 11 14 10 22 19 10 12 10 13 2"/></svg>',
    book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>',
    trophy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/></svg>',
    eye: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>',
    eyeOff: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><path d="M14.12 14.12a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>',
    user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/></svg>',
    gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.6 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.6a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
    moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z"/></svg>',
    logout: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>',
    pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13S3 17 3 10a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>',
    link: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>',
    cal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>',
    clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>',
    repo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4.5A2.5 2.5 0 0 1 6.5 2H20v16H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5"/><line x1="9" y1="7" x2="15" y2="7"/></svg>',
    course: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10L12 5 2 10l10 5 10-5z"/><path d="M6 12v5c3 2 9 2 12 0v-5"/></svg>',
    terminal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/></svg>',
    grid: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>',
    thumbUp: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 10v11H4a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1z"/><path d="M7 10l4-8a3 3 0 0 1 3 3v4h5.5a2 2 0 0 1 2 2.3l-1.4 8A2 2 0 0 1 18.1 21H7"/></svg>',
    thumbDown: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 14V3h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1z"/><path d="M17 14l-4 8a3 3 0 0 1-3-3v-4H4.5a2 2 0 0 1-2-2.3l1.4-8A2 2 0 0 1 5.9 3H17"/></svg>',
    userPlus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="4"/><path d="M2 21c0-4 3-6 7-6s7 2 7 6"/><line x1="19" y1="8" x2="19" y2="14"/><line x1="16" y1="11" x2="22" y2="11"/></svg>',
    lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>',
    globe: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15 15 0 0 1 0 20a15 15 0 0 1 0-20z"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>',
    copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/></svg>',
    cards: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="6" width="14" height="14" rx="2"/><path d="M8 2h12a2 2 0 0 1 2 2v12"/></svg>',
    download: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>',
    printer: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>',
    shuffle: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 3 21 3 21 8"/><line x1="4" y1="20" x2="21" y2="3"/><polyline points="21 16 21 21 16 21"/><line x1="15" y1="15" x2="21" y2="21"/><line x1="4" y1="4" x2="9" y2="9"/></svg>',
    sort: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h13M3 12h9M3 18h5"/><polyline points="17 15 20 18 23 15"/><line x1="20" y1="6" x2="20" y2="18"/></svg>',
    image: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>',
    minus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><line x1="5" y1="12" x2="19" y2="12"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>',
    medal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="6"/><path d="M15.5 13.5L17 22l-5-3-5 3 1.5-8.5"/></svg>'
  };

  function dpLoad(key, fallback){
    try { var v = JSON.parse(localStorage.getItem(key) || 'null'); return v === null ? fallback : v; } catch(e){ return fallback; }
  }
  function dpSave(key, value){
    try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch(e){ return false; }
  }
  function dpEsc(s){ return escapeHtml(String(s == null ? '' : s)); }
  function dpDayKey(d){
    d = d || new Date();
    var m = d.getMonth() + 1, day = d.getDate();
    return d.getFullYear() + '-' + (m < 10 ? '0' : '') + m + '-' + (day < 10 ? '0' : '') + day;
  }
  function dpDaysAgo(n){ var d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - n); return d; }
  function dpClock(sec){
    sec = Math.max(0, Math.round(sec || 0));
    var h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    return (h ? h + ':' + (m < 10 ? '0' : '') + m : m) + ':' + (s < 10 ? '0' : '') + s;
  }
  function dpRelTime(ts){
    var diff = (Date.now() - ts) / 1000;
    if(diff < 60) return 'just now';
    if(diff < 3600) return Math.floor(diff / 60) + 'm ago';
    if(diff < 86400) return Math.floor(diff / 3600) + 'h ago';
    if(diff < 86400 * 7) return Math.floor(diff / 86400) + 'd ago';
    try { return new Date(ts).toLocaleDateString(undefined, {month: 'short', day: 'numeric'}); } catch(e){ return ''; }
  }
  function dpShuffle(arr){
    var a = arr.slice();
    for(var i = a.length - 1; i > 0; i--){ var j = Math.floor(Math.random() * (i + 1)); var t0 = a[i]; a[i] = a[j]; a[j] = t0; }
    return a;
  }
  function dpYtUrl(id, t){ return 'https://www.youtube.com/watch?v=' + id + (t ? '&t=' + t + 's' : ''); }

  // ---------- Toasts ----------
  // At most 2 on screen; the same message again just stays up longer; in the first few seconds
  // after a page load (sign in, sign out, sync) only one shows, so you don't get a pile of them.
  var DP_TOAST_MAX = 2, dpToastBoot = Date.now(), dpToastBootShown = 0;
  function dpToastDismiss(el){
    if(!el || el._gone) return;
    el._gone = true; clearTimeout(el._t);
    el.style.height = el.offsetHeight + 'px';
    el.classList.add('out');
    setTimeout(function(){ el.style.height = '0px'; el.style.marginTop = '-8px'; el.style.paddingTop = el.style.paddingBottom = '0px'; }, 180);
    setTimeout(function(){ el.remove(); }, 480);
  }
  // Only "+N XP" pop-ups are shown; everything else stays quiet (by request).
  function dpToast(html, ms){
    var stack = document.getElementById('toastStack');
    if(!stack) return;
    if(!/class="xp">\+\d+ XP</.test(String(html))) return;
    if(Date.now() - dpToastBoot < 4000){ if(dpToastBootShown >= 1) return; dpToastBootShown++; }
    var live = Array.prototype.filter.call(stack.children, function(t){ return !t._gone; });
    for(var i = 0; i < live.length; i++){
      if(live[i]._html === html){ clearTimeout(live[i]._t); live[i]._t = setTimeout(function(t){ return function(){ dpToastDismiss(t); }; }(live[i]), ms || 2600); return; }
    }
    while(live.length >= DP_TOAST_MAX) dpToastDismiss(live.shift());
    var el = document.createElement('div');
    el.className = 'toast';
    el.innerHTML = html;
    el._html = html;
    el.addEventListener('click', function(){ dpToastDismiss(el); });
    stack.appendChild(el);
    el._t = setTimeout(function(){ dpToastDismiss(el); }, ms || 2600);
  }

  // ---------- Modal ----------
  var dpModalEl = document.getElementById('appModal');
  var dpModalBody = document.getElementById('appModalBody');
  var dpModalOnClose = null;
  var dpModalLastFocus = null;
  function dpOpenModal(html, opts){
    if(!dpModalEl) return;
    opts = opts || {};
    dpModalLastFocus = document.activeElement;
    dpModalBody.innerHTML = html;
    dpModalOnClose = opts.onClose || null;
    dpModalEl.querySelector('.modal').style.width = opts.wide ? 'min(820px, 100%)' : '';
    dpModalEl.hidden = false;
    document.body.style.overflow = 'hidden';
    var focusEl = dpModalBody.querySelector('[autofocus], input, textarea, button, a');
    if(focusEl) setTimeout(function(){ try { focusEl.focus({preventScroll: true}); } catch(e){} }, 40);
  }
  function dpCloseModal(){
    if(!dpModalEl || dpModalEl.hidden) return;
    dpModalEl.hidden = true;
    dpModalBody.innerHTML = '';
    document.body.style.overflow = '';
    var cb = dpModalOnClose; dpModalOnClose = null;
    if(cb) cb();
    if(dpModalLastFocus && dpModalLastFocus.focus) try { dpModalLastFocus.focus({preventScroll: true}); } catch(e){}
  }
  if(dpModalEl){
    document.getElementById('appModalClose').addEventListener('click', dpCloseModal);
    dpModalEl.addEventListener('mousedown', function(e){ if(e.target === dpModalEl) dpCloseModal(); });
    document.addEventListener('keydown', function(e){ if(e.key === 'Escape' && !dpModalEl.hidden) dpCloseModal(); });
  }

  // ---------- Page routing helpers ----------
  var DP_PAGE_RENDERERS = {};
  function dpGo(target){
    if(!target) return;
    closeAllNavDropdowns();
    dpCloseProfileMenu();
    goToPage(target);
    if(target === 'practice' || target === 'exam'){ /* nothing extra */ }
  }
  document.addEventListener('click', function(e){
    var go = e.target.closest('[data-go]');
    if(go && !go.closest('.mega-menu')){
      if(go.tagName === 'A' && go.getAttribute('href') && (e.metaKey || e.ctrlKey || e.shiftKey || e.button > 0)) return;
      e.preventDefault();
      dpGo(go.getAttribute('data-go'));
      return;
    }
    var dt = e.target.closest('[data-docs-topic]');
    if(dt){
      e.preventDefault();
      var dch = dt.getAttribute('data-docs-ch');
      if(dch !== null && megaHooks.openDocsAt) megaHooks.openDocsAt(dt.getAttribute('data-docs-topic'), parseInt(dch, 10));
      else if(megaHooks.openDocs) megaHooks.openDocs(dt.getAttribute('data-docs-topic'));
      return;
    }
    var act = e.target.closest('[data-action="logout"]');
    if(act){ e.preventDefault(); dpLogout(); }
  });
