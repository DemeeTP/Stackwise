
  // ---------- Profile ----------
  var PROFILE_KEY = 'fn-profile-v1';
  var AVATAR_KEY = 'fn-avatar-v1';
  var dpProfile = dpLoad(PROFILE_KEY, {});
  if(!dpProfile || typeof dpProfile !== 'object') dpProfile = {};
  var dpAvatar = null;
  try { dpAvatar = localStorage.getItem(AVATAR_KEY); } catch(e){}
  var dpLoginUser = null;

  function dpUsername(){ return dpProfile.username || dpLoginUser || 'learner'; }
  // Only the username is shown anywhere on the site (no separate display name).
  function dpDisplayName(){ return dpProfile.username || dpLoginUser || 'Learner'; }
  function dpHash(s){ var h = 2166136261; for(var i = 0; i < s.length; i++){ h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  // A symmetric 5x5 pixel avatar generated from the username (used until a photo is uploaded).
  function dpIdenticon(seed){
    var h = dpHash(seed || 'x');
    var hues = [210, 262, 170, 20, 330, 45, 190, 290];
    var hue = hues[h % hues.length];
    var bg = 'hsl(' + hue + ' 70% 38%)', fg = 'hsl(' + ((hue + 150) % 360) + ' 85% 70%)';
    var cells = '';
    for(var y = 0; y < 5; y++){
      for(var x = 0; x < 3; x++){
        var bit = (h >>> ((y * 3 + x) % 31)) & 1;
        if(bit){
          cells += '<rect x="' + (x + 1) + '" y="' + (y + 1) + '" width="1" height="1"/>';
          if(x < 2) cells += '<rect x="' + (5 - x) + '" y="' + (y + 1) + '" width="1" height="1"/>';
        }
      }
    }
    return '<svg viewBox="0 0 7 7" shape-rendering="crispEdges"><rect width="7" height="7" fill="' + bg + '"/><g fill="' + fg + '">' + cells + '</g></svg>';
  }
  function dpAvatarHtml(){
    var src = dpAvatarSrc(dpAvatar);
    return src ? '<img src="' + escapeAttr(src) + '" alt="" referrerpolicy="no-referrer">' : dpIdenticon(dpUsername());
  }
  function dpFillAvatars(){
    ['topAvatar', 'menuAvatar', 'profileAvatar', 'setAvatar'].forEach(function(id){
      var el = document.getElementById(id);
      if(el) el.innerHTML = dpAvatarHtml();
    });
  }

  // ---------- Header: XP chip + profile menu ----------
  var dpProfileBtn = document.getElementById('profileBtn');
  var dpProfileMenu = document.getElementById('profileMenu');
  function dpCloseProfileMenu(){
    if(dpProfileMenu && !dpProfileMenu.hidden){
      dpProfileMenu.hidden = true;
      if(dpProfileBtn) dpProfileBtn.setAttribute('aria-expanded', 'false');
    }
  }
  if(dpProfileBtn && dpProfileMenu){
    dpProfileBtn.addEventListener('click', function(e){
      e.stopPropagation();
      var open = dpProfileMenu.hidden;
      closeAllNavDropdowns();
      dpProfileMenu.hidden = !open;
      dpProfileBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      if(open){ var first = dpProfileMenu.querySelector('.menu-item'); if(first) first.focus({preventScroll: true}); }
    });
    document.addEventListener('click', function(e){
      if(!e.target.closest('.profile-wrap')) dpCloseProfileMenu();
    });
    document.addEventListener('keydown', function(e){
      if(e.key === 'Escape') dpCloseProfileMenu();
      if(!dpProfileMenu.hidden && (e.key === 'ArrowDown' || e.key === 'ArrowUp')){
        var items = Array.prototype.slice.call(dpProfileMenu.querySelectorAll('.menu-item'));
        var i = items.indexOf(document.activeElement);
        var next = e.key === 'ArrowDown' ? (i + 1) % items.length : (i - 1 + items.length) % items.length;
        items[next].focus(); e.preventDefault();
      }
    });
    dpProfileMenu.addEventListener('click', function(e){
      var item = e.target.closest('[data-go]');
      if(item) dpCloseProfileMenu();
    });
  }
  var dpXpChip = document.getElementById('xpChip');
  // The XP chip opens a small card (level, streak, today's XP) instead of leaving the page.
  function dpXpPopHtml(){
    var lv = dpLevelInfo(dpProg.total), streak = dpStreak(), today = dpProg.dayXp[dpDayKey()] || 0;
    var names = ['M', 'T', 'W', 'T', 'F', 'S', 'S'], dow = (dpDaysAgo(0).getDay() + 6) % 7, dots = '';
    for(var i = 0; i < 7; i++){ var d = dpDaysAgo(dow - i); dots += '<span><i class="' + (dpProg.days[dpDayKey(d)] ? 'on' : '') + (i === dow ? ' today' : '') + '"></i>' + names[i] + '</span>'; }
    return '<div class="xpp-head"><div class="ring" style="--p:' + lv.pct + '; width:52px; height:52px; margin:0;"><b style="font-size:.95rem">' + lv.level + '</b></div><div><b>' + dpEsc(lv.name) + '</b><small>' + dpProg.total + ' XP · ' + (lv.next - dpProg.total) + ' to level ' + (lv.level + 1) + '</small></div></div>' +
      '<div class="xpp-bar"><i style="width:' + lv.pct + '%"></i></div>' +
      '<div class="xpp-row"><span class="xpp-stat"><b>' + DP_ICONS.flame + streak + '</b><small>day streak</small></span><span class="xpp-stat"><b>' + DP_ICONS.bolt + '+' + today + '</b><small>XP today</small></span><span class="xpp-stat"><b>' + dpBestStreak() + '</b><small>best streak</small></span></div>' +
      '<div class="week-dots xpp-week">' + dots + '</div>' +
      '<button type="button" class="btn btn-sm xpp-go" data-go="profile">View profile ' + DP_ICONS.arrow + '</button>';
  }
  function dpXpPopOpen(){ var p = document.getElementById('xpPop'); return p && !p.hidden; }
  function dpToggleXpPop(open){
    var p = document.getElementById('xpPop');
    if(!p){ p = document.createElement('div'); p.id = 'xpPop'; p.className = 'xp-pop'; p.hidden = true; p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', 'Your level and streak'); dpXpChip.parentNode.insertBefore(p, dpXpChip.nextSibling); }
    if(open === undefined) open = p.hidden;
    if(open){ p.innerHTML = dpXpPopHtml(); closeAllNavDropdowns(); dpCloseProfileMenu(); var pr = p.parentNode.getBoundingClientRect(), cr = dpXpChip.getBoundingClientRect(); p.style.right = Math.max(0, pr.right - cr.right - 40) + 'px'; }
    p.hidden = !open;
    dpXpChip.setAttribute('aria-expanded', open ? 'true' : 'false');
  }
  if(dpXpChip){
    dpXpChip.setAttribute('aria-haspopup', 'dialog');
    dpXpChip.addEventListener('click', function(e){ e.stopPropagation(); dpToggleXpPop(); });
    document.addEventListener('click', function(e){ if(dpXpPopOpen() && (!e.target.closest('#xpPop') || e.target.closest('[data-go]'))) dpToggleXpPop(false); });
    document.addEventListener('keydown', function(e){ if(e.key === 'Escape' && dpXpPopOpen()) dpToggleXpPop(false); });
  }

  function dpRefreshChrome(){
    var lv = dpLevelInfo(dpProg.total);
    var streak = dpStreak();
    if(dpXpChip){
      dpXpChip.innerHTML = '<span class="flame" title="Day streak">' + DP_ICONS.flame + streak + '</span><span class="star" title="Total XP">' + DP_ICONS.bolt + '<b style="color:var(--ink)">' + dpProg.total + ' XP</b></span>';
    }
    var nameEl = document.getElementById('topName');
    if(nameEl) nameEl.textContent = dpDisplayName();
    var mName = document.getElementById('menuName');
    if(mName) mName.textContent = dpDisplayName();
    var mSub = document.getElementById('menuSub');
    if(mSub) mSub.textContent = 'Level ' + lv.level + ' · ' + dpProg.total + ' XP';
    var themeSwitch = document.getElementById('themeSwitchDot');
    if(themeSwitch) themeSwitch.classList.toggle('on', document.documentElement.getAttribute('data-theme') === 'dark');
    dpFillAvatars();
    if(dpCurrentPage === 'home') dpRenderHomeDynamic();
    if(dpCurrentPage === 'profile') dpRenderProfile();
  }

  // ---------- Theme: light / dark / system ----------
  function dpThemeChoice(){
    var v = null; try { v = localStorage.getItem('fn-theme'); } catch(e){}
    return v === 'light' || v === 'dark' ? v : 'system';
  }
  function dpSetTheme(choice){
    if(choice === 'system'){
      try { localStorage.removeItem('fn-theme'); } catch(e){}
      var sys = (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches) ? 'light' : 'dark';
      applyTheme(sys);
    } else {
      applyTheme(choice);
      try { localStorage.setItem('fn-theme', choice); } catch(e){}
    }
    dpSyncThemeUi();
  }
  function dpSyncThemeUi(){
    var choice = dpThemeChoice();
    document.querySelectorAll('[data-theme-choice]').forEach(function(b){
      var on = b.getAttribute('data-theme-choice') === choice;
      b.classList.toggle('on', on);
      b.setAttribute('aria-checked', on ? 'true' : 'false');
    });
    var dot = document.getElementById('themeSwitchDot');
    if(dot) dot.classList.toggle('on', document.documentElement.getAttribute('data-theme') === 'dark');
    var tt = document.getElementById('themeToggle');
    if(tt) tt.setAttribute('aria-pressed', document.documentElement.getAttribute('data-theme') === 'dark' ? 'true' : 'false');
  }
  document.querySelectorAll('[data-theme-choice]').forEach(function(b){
    b.addEventListener('click', function(){ dpSetTheme(b.getAttribute('data-theme-choice')); });
  });
  var dpThemeRow = document.getElementById('themeToggle');
  if(dpThemeRow) dpThemeRow.addEventListener('click', function(){ setTimeout(dpSyncThemeUi, 0); });

  // ---------- Profile page ----------
  function dpStatCard(label, icon, value, sub, barPct){
    return '<div class="stat-card"><div class="stat-label">' + icon + dpEsc(label) + '</div>' +
      '<div class="stat-value">' + value + '</div><div class="stat-sub">' + sub + '</div>' +
      (barPct === undefined ? '' : '<div class="bar"><i data-w="' + barPct + '"></i></div>') + '</div>';
  }
  function dpAnimateBars(root){
    requestAnimationFrame(function(){ requestAnimationFrame(function(){
      (root || document).querySelectorAll('.bar > i[data-w]').forEach(function(i){ i.style.width = i.getAttribute('data-w') + '%'; });
    }); });
  }
  function dpTestPassed(r){ return !!r && (r.best || 0) / (r.of || 5) >= 0.8; }
  function dpVideoTestStats(){
    var res = dpLoad('fn-video-tests', {});
    var passed = 0, taken = 0;
    Object.keys(res).forEach(function(v){ taken++; if(dpTestPassed(res[v])) passed++; });
    return {passed: passed, taken: taken, total: Object.keys(dpTestsByVideo).length};
  }
  var DP_BADGE_STYLE = {
    Docs: ['#6366F1', '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>'],
    Videos: ['#EF4444', '<polygon points="6 4 20 12 6 20 6 4"/>'],
    Tests: ['#0EA5E9', '<path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>'],
    Exam: ['#8B5CF6', '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M9 2h6"/>'],
    Writing: ['#EC4899', '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>'],
    'Challenges': ['#22C55E', '<polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/>'],
    Streaks: ['#F97316', '<path d="M12 2c1 3.5 4.5 5.5 4.5 10.2A4.5 4.5 0 0 1 12 17a4.5 4.5 0 0 1-4.5-4.8C7.5 9 10 8 12 2z"/><path d="M12 22a3 3 0 0 0 3-3c0-2-3-4-3-4s-3 2-3 4a3 3 0 0 0 3 3z"/>'],
    Levels: ['#F59E0B', '<polygon points="12 2 15.1 8.6 22 9.3 16.8 14 18.2 21 12 17.3 5.8 21 7.2 14 2 9.3 8.9 8.6 12 2"/>'],
    Community: ['#14B8A6', '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>'],
    Fun: ['#A855F7', '<circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><line x1="9" y1="9" x2="9.01" y2="9"/><line x1="15" y1="9" x2="15.01" y2="9"/>']
  };
  var DP_BADGE_TIERS = {bronze: 'Bronze', silver: 'Silver', gold: 'Gold', legend: 'Legendary'};
  var DP_BADGE_ART = {
    'first-chapter': ['bronze', '<path d="M2 4h6a4 4 0 0 1 4 4v13a3 3 0 0 0-3-3H2z"/><path d="M22 4h-6a4 4 0 0 0-4 4v13a3 3 0 0 1 3-3h7z"/>'],
    'ten-chapters': ['silver', '<rect x="3" y="4" width="4" height="16" rx="1"/><rect x="9" y="4" width="4" height="16" rx="1"/><path d="M15.5 5.2l3.6-1 3.4 14.6-3.6 1z"/>'],
    'chapters-25': ['gold', '<path d="M22 10L12 5 2 10l10 5 10-5z"/><path d="M6 12v5c3 2 9 2 12 0v-5"/><path d="M22 10v6"/>'],
    'topic-master': ['gold', '<path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z"/>'],
    'explorer': ['gold', '<circle cx="12" cy="12" r="10"/><polygon points="16.2 7.8 14.1 14.1 7.8 16.2 9.9 9.9 16.2 7.8"/>'],
    'librarian': ['legend', '<path d="M3 21h18M5 21V10M9.5 21V10M14.5 21V10M19 21V10M2 10l10-7 10 7z"/>'],
    'first-video': ['bronze', '<polygon points="7 4 20 12 7 20 7 4"/>'],
    'videos-5': ['silver', '<rect x="2" y="7" width="20" height="14" rx="2"/><polyline points="17 2 12 7 7 2"/>'],
    'videos-15': ['gold', '<rect x="2" y="3" width="20" height="18" rx="2"/><path d="M7 3v18M17 3v18M2 8h5M2 16h5M17 8h5M17 16h5M2 12h20"/>'],
    'course': ['silver', '<path d="M4 22V4"/><path d="M4 4h13l-2.5 4.5L17 13H4"/>'],
    'courses-5': ['gold', '<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>'],
    'first-test': ['bronze', '<rect x="5" y="4" width="14" height="18" rx="2"/><path d="M9 2h6v4H9z"/><path d="M9 14l2 2 4-4"/>'],
    'perfect-test': ['gold', '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>'],
    'tests-5': ['silver', '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>'],
    'tests-15': ['gold', '<rect x="6" y="6" width="12" height="12" rx="2"/><rect x="9.5" y="9.5" width="5" height="5"/><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/>'],
    'first-exam': ['bronze', '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h5"/>'],
    'exam-80': ['silver', '<circle cx="12" cy="8" r="6"/><path d="M15.5 13.5L17 22l-5-3-5 3 1.5-8.5"/>'],
    'exam-100': ['legend', '<path d="M6 3h12l4 6-10 12L2 9z"/><path d="M2 9h20M12 21L8 9l4-6 4 6z"/>'],
    'exams-5': ['silver', '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M9 12l2 2 4-4"/>'],
    'essay': ['bronze', '<path d="M20.2 12.2a6 6 0 0 0-8.5-8.5L5 10.5V19h8.5z"/><line x1="16" y1="8" x2="2" y2="22"/><line x1="17.5" y1="15" x2="9" y2="15"/>'],
    'essays-5': ['silver', '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/><path d="M9 7h7M9 11h5"/>'],
    'drills-10': ['bronze', '<polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/>'],
    'drills-50': ['silver', '<polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/><line x1="14" y1="4" x2="10" y2="20"/>'],
    'drills-200': ['legend', '<path d="M15 4V2M15 16v-2M8 9h2M20 9h2M17.8 11.8L19 13M17.8 6.2L19 5M3 21l9-9M12.2 6.2L11 5"/>'],
    'streak-3': ['bronze', '<path d="M12 2c1 3.5 4.5 5.5 4.5 10.2A4.5 4.5 0 0 1 12 17a4.5 4.5 0 0 1-4.5-4.8C7.5 9 10 8 12 2z"/><path d="M12 22a3 3 0 0 0 3-3c0-2-3-4-3-4s-3 2-3 4a3 3 0 0 0 3 3z"/>'],
    'streak-7': ['silver', '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/><path d="M9 16l2 2 4-4"/>'],
    'streak-14': ['gold', '<path d="M4.5 16.5c-1.5 1.3-2 5-2 5s3.7-.5 5-2c.7-.8.7-2.1-.1-2.9a2.2 2.2 0 0 0-2.9-.1z"/><path d="M12 15l-3-3a22 22 0 0 1 2-4A12.9 12.9 0 0 1 22 2c0 2.7-.8 7.5-6 11a22.4 22.4 0 0 1-4 2z"/><path d="M9 12H4s.6-3 2-4c1.6-1.1 5 0 5 0M12 15v5s3-.6 4-2c1.1-1.6 0-5 0-5"/>'],
    'streak-30': ['legend', '<path d="M8 3l4 8 5-5 5 15H2z"/>'],
    'level-3': ['bronze', '<polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/>'],
    'level-5': ['silver', '<polygon points="12 2 15.1 8.6 22 9.3 16.8 14 18.2 21 12 17.3 5.8 21 7.2 14 2 9.3 8.9 8.6 12 2"/>'],
    'level-10': ['legend', '<path d="M6 9H4a2 2 0 0 1 0-4h2M18 9h2a2 2 0 0 0 0-4h-2"/><path d="M6 3h12v7a6 6 0 0 1-12 0z"/><path d="M9 21h6M12 16v5"/>'],
    'reviewer': ['bronze', '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><path d="M12 6.5l1.1 2.2 2.4.3-1.8 1.7.5 2.4L12 12l-2.2 1.1.5-2.4-1.8-1.7 2.4-.3z"/>'],
    'reviews-5': ['silver', '<path d="M3 11v2a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/>'],
    'night-owl': ['bronze', '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>'],
    'early-bird': ['bronze', '<path d="M17 18a5 5 0 0 0-10 0"/><line x1="12" y1="2" x2="12" y2="9"/><line x1="4.2" y1="10.2" x2="5.6" y2="11.6"/><line x1="1" y1="18" x2="3" y2="18"/><line x1="21" y1="18" x2="23" y2="18"/><line x1="18.4" y1="11.6" x2="19.8" y2="10.2"/><line x1="23" y1="22" x2="1" y2="22"/><polyline points="8 6 12 2 16 6"/>'],
    'founder': ['gold', '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>']
  };
  var DP_HEX_OUT = '32,3.5 56.7,17.75 56.7,46.25 32,60.5 7.3,46.25 7.3,17.75', DP_HEX_IN = '32,10 51,21 51,43 32,54 13,43 13,21';
  var DP_BADGE_DEFS = '<svg class="bdg-defs" width="0" height="0" aria-hidden="true" focusable="false"><defs>' +
    '<linearGradient id="bdgT-bronze" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FAD2B0"/><stop offset=".45" stop-color="#C77A43"/><stop offset="1" stop-color="#7C4220"/></linearGradient>' +
    '<linearGradient id="bdgT-silver" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".45" stop-color="#C3CCD8"/><stop offset="1" stop-color="#6B7686"/></linearGradient>' +
    '<linearGradient id="bdgT-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFF6C2"/><stop offset=".45" stop-color="#F5B91E"/><stop offset="1" stop-color="#9A5B0B"/></linearGradient>' +
    '<linearGradient id="bdgT-legend" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#E0F2FE"/><stop offset=".35" stop-color="#67E8F9"/><stop offset=".7" stop-color="#A78BFA"/><stop offset="1" stop-color="#DB2777"/></linearGradient>' +
    '<linearGradient id="bdgGloss" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".42"/><stop offset=".5" stop-color="#fff" stop-opacity=".06"/><stop offset=".5" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".22"/></linearGradient>' +
    '</defs></svg>';
  function dpBadgeHtml(b){
    var st = DP_BADGE_STYLE[b.cat] || DP_BADGE_STYLE.Fun;
    var art = DP_BADGE_ART[b.id] || ['bronze', st[1]];
    var tier = art[0], pct = b.goal ? Math.round(b.cur / b.goal * 100) : 0;
    var icon = '<g class="bdg-glyph" transform="translate(19.4 19.4) scale(1.05)" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + art[1] + '</g>';
    var svg = b.ok
      ? '<polygon class="rim" points="' + DP_HEX_OUT + '" fill="url(#bdgT-' + tier + ')" stroke="url(#bdgT-' + tier + ')"/>' +
        '<polygon class="face" points="' + DP_HEX_IN + '"/><polygon points="' + DP_HEX_IN + '" fill="url(#bdgGloss)"/>' + icon
      : '<polygon class="rim" points="' + DP_HEX_OUT + '"/>' +
        (pct > 0 ? '<polygon class="prog" points="' + DP_HEX_OUT + '" pathLength="100" stroke-dasharray="' + pct + ' 100"/>' : '') +
        '<polygon class="face" points="' + DP_HEX_IN + '"/>' + icon;
    return '<button type="button" class="bdg t-' + tier + (b.ok ? ' earned' : '') + '" style="--c:' + st[0] + '" aria-label="' + escapeAttr(b.name + ': ' + b.desc + (b.ok ? ' (earned, ' + DP_BADGE_TIERS[tier] + ')' : ' (' + b.cur + ' of ' + b.goal + ')')) + '">' +
      '<svg class="bdg-art" viewBox="0 0 64 64" aria-hidden="true">' + svg + '</svg>' + (b.ok ? '<i class="bdg-shine" aria-hidden="true"></i>' : '') +
      '<span class="bdg-tip" role="tooltip"><span class="bdg-tier">' + DP_BADGE_TIERS[tier] + ' · ' + dpEsc(b.cat) + '</span><b>' + dpEsc(b.name) + '</b><span>' + dpEsc(b.desc) + '</span>' +
      (b.ok ? '<em>' + DP_ICONS.check + 'Earned</em>' : '<em>' + (b.goal > 1 ? b.cur + ' / ' + b.goal : 'Not yet') + '</em>' + (b.goal > 1 ? '<i class="bdg-bar"><i style="width:' + pct + '%"></i></i>' : '')) + '</span></button>';
  }
  // Badge tooltips are centred on the badge; on a phone the first and last badges in a row would push them off
  // the screen, so shift them back inside (8px from the edge). The CSS uses --dx and keeps the arrow on the badge.
  function dpBadgeTipFit(e){
    var b = e.target && e.target.closest && e.target.closest('.bdg');
    var tip = b && b.querySelector('.bdg-tip');
    if(!tip) return;
    // worked out from the badge and the tip's width, not the tip's own box: that may still be sliding
    var br = b.getBoundingClientRect(), w = tip.offsetWidth, vw = document.documentElement.clientWidth;
    var left = br.left + br.width / 2 - w / 2, dx = 0;
    if(left < 8) dx = 8 - left;
    else if(left + w > vw - 8) dx = vw - 8 - (left + w);
    tip.style.setProperty('--dx', Math.round(dx) + 'px');
  }
  document.addEventListener('pointerover', dpBadgeTipFit);
  document.addEventListener('focusin', dpBadgeTipFit);
  function dpRenderProfile(){
    var nameEl = document.getElementById('profileName');
    if(!nameEl) return;
    nameEl.textContent = dpUsername();
    var bioEl = document.getElementById('profileBio');
    bioEl.textContent = dpProfile.bio || 'No bio yet. Add one in Settings.';
    bioEl.style.color = dpProfile.bio ? '' : 'var(--ink-soft)';
    var meta = [];
    if(dpProfile.location) meta.push('<span>' + DP_ICONS.pin + dpEsc(dpProfile.location) + '</span>');
    if(dpProfile.github) meta.push('<a href="https://github.com/' + encodeURIComponent(dpProfile.github) + '" target="_blank" rel="noopener noreferrer">' + DP_ICONS.repo + 'github.com/' + dpEsc(dpProfile.github) + '</a>');
    if(dpProfile.linkedin) meta.push('<a href="https://www.linkedin.com/in/' + encodeURIComponent(dpProfile.linkedin) + '" target="_blank" rel="noopener noreferrer">' + DP_ICONS.link + 'linkedin.com/in/' + dpEsc(dpProfile.linkedin) + '</a>');
    meta.push('<span>' + DP_ICONS.cal + 'Joined ' + new Date(dpProg.first).toLocaleDateString(undefined, {month: 'short', day: 'numeric', year: 'numeric'}) + '</span>');
    meta.push('<span>' + DP_ICONS.clock + 'Last active ' + dpRelTime(dpProg.last || Date.now()) + '</span>');
    document.getElementById('profileMeta').innerHTML = meta.join('');
    dpFillAvatars();
    var pb = document.getElementById('profileBanner');
    if(pb && pb.getAttribute('data-b') !== dpMyBanner()){ pb.innerHTML = dpBannerSvg(dpMyBanner()); pb.setAttribute('data-b', dpMyBanner()); }
    var acts = document.getElementById('profileActions');
    if(acts){
      var extra = acts.querySelector('.profile-extra');
      if(!extra){ extra = document.createElement('span'); extra.className = 'profile-extra'; acts.insertBefore(extra, acts.firstChild); }
      extra.innerHTML = dpMe ? '<span class="pill-mini ' + (dpMe.isPublic ? 'pub' : '') + '">' + (dpMe.isPublic ? DP_ICONS.globe + 'Public' : DP_ICONS.lock + 'Private') + '</span>' : '';
    }

    var lv = dpLevelInfo(dpProg.total);
    var docs = dpDocsTotals();
    var vt = dpVideoTestStats();
    document.getElementById('profileStats').innerHTML =
      dpStatCard('Level ' + lv.level, DP_ICONS.bolt, dpProg.total + ' XP', dpEsc(lv.name) + ' · ' + (lv.next - dpProg.total) + ' XP to level ' + (lv.level + 1), lv.pct) +
      dpStatCard('Streak', DP_ICONS.flame, dpStreak() + (dpStreak() === 1 ? ' day' : ' days'), 'Best: ' + dpBestStreak() + ' · ' + Object.keys(dpProg.days).length + (Object.keys(dpProg.days).length === 1 ? ' day' : ' days') + ' studied') +
      dpStatCard('Docs read', DP_ICONS.book, docs.read + ' / ' + docs.total, 'chapters', docs.total ? Math.round(docs.read / docs.total * 100) : 0) +
      dpStatCard('Courses', DP_ICONS.course, dpCourseStats().done + ' / ' + dpCourseStats().total, 'YouTube & Udemy courses finished', dpCourseStats().total ? Math.round(dpCourseStats().done / dpCourseStats().total * 100) : 0) +
      dpStatCard('Video tests', DP_ICONS.test, vt.passed + ' / ' + vt.total, 'passed (80%+) · ' + vt.taken + ' taken · ' + (dpProg.stats.examsTaken || 0) + ' exams taken', vt.total ? Math.round(vt.passed / vt.total * 100) : 0);
    dpAnimateBars(document.getElementById('profileStats'));

    // Topic progress: chapters read, videos watched and tests passed, per topic.
    var tpEl = document.getElementById('profileTopics');
    if(tpEl){
      var L0 = currentLearn(), tres = dpLoad('fn-video-tests', {}) || {}, best = null;
      tpEl.innerHTML = DP_TOPICS.map(function(tp){
        var td = L0[tp], chN = td ? td.chapters.length : 0, chR = 0;
        if(td) td.chapters.forEach(function(c, i){ if(dpIsRead(tp, i)) chR++; });
        var vids = bookmarkRows.filter(function(r){ return dpKindOf(r) === 'youtube' && dpLibRow(r) && normalizeBookmarkTopic(r.topic) === tp; });
        var vw = vids.filter(function(r){ return r.watched; }).length;
        var tv = vids.map(function(r){ return youTubeId(r.resource); }).filter(function(v){ return v && dpTestsByVideo[v] && dpTestsByVideo[v].length >= 3; });
        var tp2 = tv.filter(function(v){ return dpTestPassed(tres[v]); }).length;
        var total = chN + vids.length + tv.length, done = chR + vw + tp2, pct = total ? Math.round(done / total * 100) : 0;
        if(pct && (!best || pct > best[1])) best = [tp, pct];
        return '<button type="button" class="tp-row" data-docs-topic="' + tp + '">' + catIcon(tp) + '<span class="tp-name">' + tp + '</span>' +
          '<span class="tp-bar"><i style="width:' + pct + '%"></i></span><b class="tp-pct">' + pct + '%</b>' +
          '<span class="tp-bits"><span title="Docs chapters read">' + DP_ICONS.book + chR + '/' + chN + '</span><span title="Videos watched">' + DP_ICONS.play + vw + '/' + vids.length + '</span><span title="Video tests passed">' + DP_ICONS.test + tp2 + '/' + tv.length + '</span></span></button>';
      }).join('');
      var sub = document.getElementById('profileTopicsSub');
      if(sub) sub.textContent = best ? 'Strongest: ' + best[0] + ' (' + best[1] + '%)' : 'Start any topic to see it fill up';
      dpAnimateBars(tpEl);
    }
    // Activity heatmap: from the week the site launched (27 Sep 2026) onwards, at least 26 weeks wide.
    var cells = '', months = '';
    var today = dpDaysAgo(0);
    var start = new Date(DP_LAUNCH); start.setDate(start.getDate() - ((start.getDay() + 6) % 7));   // Monday of launch week
    var weeksSince = Math.floor((today - start) / (7 * 86400000)) + 1;
    var weeks = Math.max(26, weeksSince);
    if(weeksSince > 52) start.setDate(start.getDate() + (weeksSince - 52) * 7), weeks = 52;
    var studied = 0, lastMonth = -1;
    for(var i = 0; i < weeks * 7; i++){
      var d = new Date(start); d.setDate(start.getDate() + i);
      if(i % 7 === 0 && d.getMonth() !== lastMonth){ lastMonth = d.getMonth(); months += '<span style="grid-column:' + (i / 7 + 1) + '">' + d.toLocaleDateString(undefined, {month: 'short'}) + '</span>'; }
      var k = dpDayKey(d);
      var before = d < DP_LAUNCH && dpDayKey(d) !== dpDayKey(DP_LAUNCH);
      var future = d > today;
      var xp = dpProg.dayXp[k] || (dpProg.days[k] ? 1 : 0);
      if(dpProg.days[k] && !future) studied++;
      var lvl = before ? 'pre' : future ? 'future' : (xp >= 60 ? 'l3' : xp >= 20 ? 'l2' : xp > 0 ? 'l1' : '');
      cells += '<i class="' + lvl + (k === dpDayKey(today) ? ' today' : '') + '" title="' + (before ? 'Before launch' : d.toLocaleDateString(undefined, {weekday: 'short', month: 'short', day: 'numeric'}) + (xp ? ' · ' + xp + ' XP' : future ? '' : ' · no study')) + '"></i>';
    }
    document.getElementById('profileHeatmap').innerHTML = '<div class="heat-months" style="grid-template-columns:repeat(' + weeks + ', 13px)">' + months + '</div><div class="heat-grid">' + cells + '</div>';
    document.getElementById('profileHeatLabel').textContent = studied + (studied === 1 ? ' day' : ' days') + ' studied';

    var badges = dpBadges();
    // Achievements: hexagon emblems. The metal rim shows the tier (bronze to legendary), the face the
    // category; locked ones are dark with their progress traced around the rim. Hover for details.
    document.getElementById('profileBadges').innerHTML = DP_BADGE_DEFS + badges.map(dpBadgeHtml).join('');
    document.getElementById('profileBadgeCount').textContent = badges.filter(function(b){ return b.ok; }).length + ' of ' + badges.length + ' earned';

    dpRenderFriendsPanel();
  }

  // ---------- Settings ----------
  function dpFillProfileForm(){
    var f = function(id, v){ var el = document.getElementById(id); if(el) el.value = v || ''; };
    f('pfUsername', dpProfile.username || dpLoginUser || '');
    f('pfBio', dpProfile.bio); f('pfLocation', dpProfile.location);
    f('pfGithub', dpProfile.github); f('pfLinkedin', dpProfile.linkedin);
    var bio = document.getElementById('pfBio');
    var cnt = document.getElementById('pfBioCount');
    if(bio && cnt) cnt.textContent = bio.value.length + ' / 160';
    dpFillAvatars();
    var sb = document.getElementById('setBanner');
    if(sb && sb.getAttribute('data-b') !== dpMyBanner()){ sb.innerHTML = dpBannerSvg(dpMyBanner()); sb.setAttribute('data-b', dpMyBanner()); }
    var where = document.getElementById('profileSaveWhere');
    if(where) where.textContent = dpMe ? '* Required. Saved to your account. Your email is never shown.' : '* Required. Saved in this browser until you sign in.';
    var vr = document.getElementById('visRow');
    if(vr){ vr.hidden = !dpMe; if(dpMe) vr.querySelectorAll('[data-vis]').forEach(function(b){ var on = (b.getAttribute('data-vis') === 'public') === !!dpMe.isPublic; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); }); }
    var er = document.getElementById('pfEmailRow');
    if(er){ er.hidden = !dpMe; var ev = document.getElementById('pfEmail'); if(ev && dpMe) ev.textContent = dpMe.email || 'No email shared'; }
    dpSyncThemeUi();
    dpPaintAccountSection();
  }
  var dpProfileForm = document.getElementById('profileForm');
  if(dpProfileForm){
    document.getElementById('pfBio').addEventListener('input', function(){
      document.getElementById('pfBioCount').textContent = this.value.length + ' / 160';
    });
    dpProfileForm.addEventListener('submit', function(e){
      e.preventDefault();
      var val = function(id){ return document.getElementById(id).value.trim(); };
      var username = val('pfUsername').replace(/^@/, '');
      var hint = document.getElementById('pfUsernameHint');
      if(!/^[A-Za-z0-9._-]{2,30}$/.test(username)){
        hint.textContent = 'Username needs 2-30 letters, numbers, dots, dashes or underscores.';
        hint.style.color = 'var(--warn)';
        document.getElementById('pfUsername').focus();
        return;
      }
      hint.textContent = 'Letters, numbers, dots, dashes and underscores.';
      hint.style.color = '';
      var next = {
        username: username, name: '', bio: val('pfBio').slice(0, 160), location: val('pfLocation'),
        website: '', github: val('pfGithub').replace(/^@/, '').replace(/^https?:\/\/(www\.)?github\.com\//i, '').replace(/\/.*$/, ''),
        linkedin: val('pfLinkedin').replace(/^https?:\/\/(www\.)?linkedin\.com\/in\//i, '').replace(/\/.*$/, '')
      };
      var st = document.getElementById('profileSaveStatus');
      var done = function(){
        dpFillProfileForm();
        st.textContent = 'Saved'; st.style.color = 'var(--correct)';
        setTimeout(function(){ st.textContent = ''; }, 2200);
        if(dpProfile.bio) dpAwardXp(10, 'Completed your profile', 'profile-complete');
        dpRefreshChrome();
      };
      if(dpMe){
        var btn = document.getElementById('profileSaveBtn');
        btn.disabled = true; st.textContent = 'Saving…'; st.style.color = 'var(--ink-soft)';
        dpApi('PUT', '/api/profile', next).then(function(r){
          btn.disabled = false;
          if(!r.ok){
            st.textContent = ''; 
            var msg = (r.data && r.data.error) || 'Could not save. Try again.';
            if(r.status === 409 || /username/i.test(msg)){ hint.textContent = msg; hint.style.color = 'var(--warn)'; document.getElementById('pfUsername').focus(); }
            else { st.textContent = msg; st.style.color = 'var(--warn)'; }
            return;
          }
          dpApplyServerUser(r.data.user);
          done();
        });
        return;
      }
      dpProfile = next;
      dpSave(PROFILE_KEY, dpProfile);
      done();
    });
  }
  // Avatar upload: center-crop to a square, resize to 256px, store as a JPEG data URL.
  var dpAvatarFile = document.getElementById('avatarFile');
  var dpAvatarStatus = document.getElementById('avatarStatus');
  function dpSetAvatarStatus(t0, ok){
    if(!dpAvatarStatus) return;
    dpAvatarStatus.textContent = t0;
    dpAvatarStatus.style.color = ok ? 'var(--correct)' : 'var(--warn)';
  }
  if(dpAvatarFile){
    dpAvatarFile.addEventListener('change', function(){
      var file = dpAvatarFile.files && dpAvatarFile.files[0];
      dpAvatarFile.value = '';
      if(!file) return;
      if(!/^image\//.test(file.type)){ dpSetAvatarStatus('That file is not an image.', false); return; }
      if(file.size > 15 * 1024 * 1024){ dpSetAvatarStatus('That image is over 15 MB.', false); return; }
      var reader = new FileReader();
      reader.onload = function(){
        var img = new Image();
        img.onload = function(){
          var side = Math.min(img.naturalWidth, img.naturalHeight);
          var sx = (img.naturalWidth - side) / 2, sy = (img.naturalHeight - side) / 2;
          var canvas = document.createElement('canvas');
          canvas.width = canvas.height = 256;
          var ctx = canvas.getContext('2d');
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(img, sx, sy, side, side, 0, 0, 256, 256);
          var url = canvas.toDataURL('image/jpeg', 0.85);
          dpSetMyAvatar(url, 'Photo updated');
          dpAwardXp(5, 'Added a profile photo', 'avatar');
        };
        img.onerror = function(){ dpSetAvatarStatus('Could not read that image.', false); };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }
  // Settings side nav scrolls to a section
  document.querySelectorAll('.settings-nav [data-jump]').forEach(function(b){
    b.addEventListener('click', function(){
      document.querySelectorAll('.settings-nav button').forEach(function(x){ x.classList.remove('on'); });
      b.classList.add('on');
      var el = document.getElementById(b.getAttribute('data-jump'));
      if(el) window.scrollTo({top: el.getBoundingClientRect().top + window.scrollY - 84, behavior: 'smooth'});
    });
  });
  // Your data
  function dpDownload(filename, text, type){
    var blob = new Blob([text], {type: type || 'application/json'});
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a); a.click();
    setTimeout(function(){ URL.revokeObjectURL(a.href); a.remove(); }, 800);
  }
  function dpDataStatus(msg, ok){
    var el = document.getElementById('dataStatus');
    if(!el) return;
    el.textContent = msg; el.style.color = ok ? 'var(--correct)' : 'var(--warn)';
    setTimeout(function(){ if(el.textContent === msg) el.textContent = ''; }, 4000);
  }
  var dpResetBtn = document.getElementById('resetProgressBtn');
  if(dpResetBtn) dpResetBtn.addEventListener('click', function(){
    dpOpenModal('<h3 id="appModalTitle">Reset your progress?</h3><p class="modal-sub">This clears XP, streak, chapters read, watched videos and courses, test scores, exam and essay history and challenges. Your profile, photo, notes and reviews stay. It can\'t be undone' + (dpMe ? ', and it clears your account\'s copy too' : '') + '.</p>' +
      '<div class="modal-actions"><button type="button" class="btn" id="resetCancel">Cancel</button><button type="button" class="btn btn-danger" id="resetConfirm">Reset progress</button></div>');
    document.getElementById('resetCancel').addEventListener('click', dpCloseModal);
    document.getElementById('resetConfirm').addEventListener('click', function(){
      ['fn-xp-v1', 'fn-docs-read', 'fn-video-tests', 'fn-video-test-seen', 'fn-exam-history', 'fn-essay-history', 'fn-drills-v1', 'fn-challenges-v1', 'fn-exam-seen', 'fn-udemy-v1', 'fn-watch-v1'].forEach(function(k){ try { localStorage.removeItem(k); } catch(e){} });
      try { var rows = JSON.parse(localStorage.getItem(BOOKMARKS_KEY) || '[]'); rows.forEach(function(r){ r.watched = false; }); localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(rows)); } catch(e){}
      dpSyncFlush().then(function(){ location.reload(); });
    });
  });
