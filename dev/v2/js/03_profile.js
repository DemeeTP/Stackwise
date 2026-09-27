
  // ---------- Profile ----------
  var PROFILE_KEY = 'fn-profile-v1';
  var AVATAR_KEY = 'fn-avatar-v1';
  var dpProfile = dpLoad(PROFILE_KEY, {});
  if(!dpProfile || typeof dpProfile !== 'object') dpProfile = {};
  var dpAvatar = null;
  try { dpAvatar = localStorage.getItem(AVATAR_KEY); } catch(e){}
  var dpLoginUser = null; // set from /__me on the real site

  function dpUsername(){ return dpProfile.username || dpLoginUser || 'learner'; }
  function dpDisplayName(){ return dpProfile.name || dpProfile.username || dpLoginUser || 'Learner'; }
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
    return dpAvatar ? '<img src="' + escapeAttr(dpAvatar) + '" alt="">' : dpIdenticon(dpUsername());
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
  if(dpXpChip) dpXpChip.addEventListener('click', function(){ dpGo('profile'); });

  function dpRefreshChrome(){
    if(typeof dpRenderAvatarGallery === 'function' && DP_AVATARS) dpRenderAvatarGallery();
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
    if(mSub) mSub.textContent = '@' + dpUsername() + ' · Level ' + lv.level;
    var themeSwitch = document.getElementById('themeSwitchDot');
    if(themeSwitch) themeSwitch.classList.toggle('on', document.documentElement.getAttribute('data-theme') === 'dark');
    dpFillAvatars();
    if(dpCurrentPage === 'home') dpRenderHomeDynamic();
    if(dpCurrentPage === 'profile') dpRenderProfile();
  }

  function dpLogout(){
    var onRealSite = !!dpLoginUser || /(^|\.)demee\.cc$/.test(location.hostname);
    if(onRealSite){
      location.href = '/__logout';
    } else {
      dpToast('<span>Log out works on study.demee.cc. There is no sign-in in this preview.</span>', 3600);
    }
  }
  // The login middleware answers /__me with the signed-in username (real site only).
  (function(){
    if(typeof fetch !== 'function' || location.protocol === 'file:') return;
    fetch('/__me', {cache: 'no-store', credentials: 'same-origin'}).then(function(r){
      if(!r.ok) return null;
      var ct = r.headers.get('content-type') || '';
      return ct.indexOf('application/json') > -1 ? r.json() : null;
    }).then(function(data){
      if(data && typeof data.user === 'string' && data.user){
        dpLoginUser = data.user;
        var line = document.getElementById('accountLine');
        if(line) line.textContent = 'Signed in as ' + data.user + '.';
        dpRefreshChrome();
        var uf = document.getElementById('pfUsername');
        if(uf && !uf.value && !dpProfile.username) uf.value = data.user;
      }
    }).catch(function(){});
  })();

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
  function dpVideoTestStats(){
    var res = dpLoad('fn-video-tests', {});
    var passed = 0, taken = 0;
    Object.keys(res).forEach(function(v){ taken++; if(res[v].best >= 4) passed++; });
    return {passed: passed, taken: taken, total: Object.keys(dpTestsByVideo).length};
  }
  function dpRenderProfile(){
    var nameEl = document.getElementById('profileName');
    if(!nameEl) return;
    nameEl.textContent = dpDisplayName();
    document.getElementById('profileHandle').textContent = '@' + dpUsername();
    var bioEl = document.getElementById('profileBio');
    bioEl.textContent = dpProfile.bio || 'No bio yet. Add one in Settings.';
    bioEl.style.color = dpProfile.bio ? '' : 'var(--ink-soft)';
    var meta = [];
    if(dpProfile.location) meta.push('<span>' + DP_ICONS.pin + dpEsc(dpProfile.location) + '</span>');
    if(dpProfile.github) meta.push('<a href="https://github.com/' + encodeURIComponent(dpProfile.github) + '" target="_blank" rel="noopener noreferrer">' + DP_ICONS.repo + 'github.com/' + dpEsc(dpProfile.github) + '</a>');
    if(dpProfile.linkedin) meta.push('<a href="https://www.linkedin.com/in/' + encodeURIComponent(dpProfile.linkedin) + '" target="_blank" rel="noopener noreferrer">' + DP_ICONS.link + 'linkedin.com/in/' + dpEsc(dpProfile.linkedin) + '</a>');
    if(dpProfile.website && /^https?:\/\//i.test(dpProfile.website)) meta.push('<a href="' + escapeAttr(dpProfile.website) + '" target="_blank" rel="noopener noreferrer">' + DP_ICONS.link + dpEsc(dpProfile.website.replace(/^https?:\/\//i, '').replace(/\/$/, '')) + '</a>');
    meta.push('<span>' + DP_ICONS.cal + 'Joined ' + new Date(dpProg.first).toLocaleDateString(undefined, {month: 'short', day: 'numeric', year: 'numeric'}) + '</span>');
    meta.push('<span>' + DP_ICONS.clock + 'Last active ' + dpRelTime(dpProg.last || Date.now()) + '</span>');
    document.getElementById('profileMeta').innerHTML = meta.join('');
    dpFillAvatars();

    var lv = dpLevelInfo(dpProg.total);
    var docs = dpDocsTotals();
    var vt = dpVideoTestStats();
    document.getElementById('profileStats').innerHTML =
      dpStatCard('Level ' + lv.level, DP_ICONS.bolt, dpProg.total + ' XP', dpEsc(lv.name) + ' · ' + (lv.next - dpProg.total) + ' XP to level ' + (lv.level + 1), lv.pct) +
      dpStatCard('Streak', DP_ICONS.flame, dpStreak() + (dpStreak() === 1 ? ' day' : ' days'), 'Best: ' + dpBestStreak() + ' · ' + Object.keys(dpProg.days).length + (Object.keys(dpProg.days).length === 1 ? ' day' : ' days') + ' studied') +
      dpStatCard('Docs read', DP_ICONS.book, docs.read + ' / ' + docs.total, 'chapters', docs.total ? Math.round(docs.read / docs.total * 100) : 0) +
      dpStatCard('Video tests', DP_ICONS.test, vt.passed + ' / ' + vt.total, 'passed (4/5 or better) · ' + (dpProg.stats.examsTaken || 0) + ' exams taken', vt.total ? Math.round(vt.passed / vt.total * 100) : 0);
    dpAnimateBars(document.getElementById('profileStats'));

    // heatmap: 18 weeks, columns are weeks (Mon..Sun rows)
    var cells = '', weeks = 18;
    var today = dpDaysAgo(0);
    var dow = (today.getDay() + 6) % 7; // Mon=0
    var start = dpDaysAgo(weeks * 7 - 1 - (6 - dow));
    var studied = 0;
    for(var i = 0; i < weeks * 7; i++){
      var d = new Date(start); d.setDate(start.getDate() + i);
      var k = dpDayKey(d);
      var future = d > today;
      var xp = dpProg.dayXp[k] || (dpProg.days[k] ? 1 : 0);
      if(dpProg.days[k] && !future) studied++;
      var lvl = future ? 'future' : (xp >= 60 ? 'l3' : xp >= 20 ? 'l2' : xp > 0 ? 'l1' : '');
      cells += '<i class="' + lvl + '" title="' + k + (xp ? ' · ' + xp + ' XP' : '') + '"></i>';
    }
    document.getElementById('profileHeatmap').innerHTML = cells;
    document.getElementById('profileHeatLabel').textContent = studied + (studied === 1 ? ' day' : ' days') + ' in the last ' + weeks + ' weeks';

    var badges = dpBadges();
    document.getElementById('profileBadges').innerHTML = badges.map(function(b){
      return '<div class="badge' + (b.ok ? ' earned' : '') + '"><span class="medal">' + (b.ok ? DP_ICONS.trophy : DP_ICONS.medal) + '</span><span><b>' + dpEsc(b.name) + '</b>' + dpEsc(b.desc) + '</span></div>';
    }).join('');
    document.getElementById('profileBadgeCount').textContent = badges.filter(function(b){ return b.ok; }).length + ' of ' + badges.length + ' earned';

    var log = dpProg.log.slice(0, 12);
    document.getElementById('profileActivity').innerHTML = log.length ? log.map(function(l){
      return '<div class="activity-row"><span class="amt">+' + l.n + ' XP</span><span>' + dpEsc(l.why) + '</span><span class="when">' + dpRelTime(l.ts) + '</span></div>';
    }).join('') : '<p class="stat-sub">No XP yet. Read a chapter or take a test to earn some.</p>';
  }

  // ---------- Settings ----------
  function dpFillProfileForm(){
    var f = function(id, v){ var el = document.getElementById(id); if(el) el.value = v || ''; };
    f('pfUsername', dpProfile.username || dpLoginUser || '');
    f('pfName', dpProfile.name); f('pfBio', dpProfile.bio); f('pfLocation', dpProfile.location);
    f('pfWebsite', dpProfile.website); f('pfGithub', dpProfile.github); f('pfLinkedin', dpProfile.linkedin);
    var bio = document.getElementById('pfBio');
    var cnt = document.getElementById('pfBioCount');
    if(bio && cnt) cnt.textContent = bio.value.length + ' / 160';
    dpFillAvatars();
    dpSyncThemeUi();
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
      var website = val('pfWebsite');
      if(website && !/^https?:\/\//i.test(website)) website = 'https://' + website;
      dpProfile = {
        username: username, name: val('pfName'), bio: val('pfBio').slice(0, 160), location: val('pfLocation'),
        website: website, github: val('pfGithub').replace(/^@/, '').replace(/^https?:\/\/(www\.)?github\.com\//i, '').replace(/\/.*$/, ''),
        linkedin: val('pfLinkedin').replace(/^https?:\/\/(www\.)?linkedin\.com\/in\//i, '').replace(/\/.*$/, '')
      };
      dpSave(PROFILE_KEY, dpProfile);
      dpFillProfileForm();
      var st = document.getElementById('profileSaveStatus');
      st.textContent = 'Saved';
      setTimeout(function(){ st.textContent = ''; }, 2200);
      if(dpProfile.bio) dpAwardXp(10, 'Completed your profile', 'profile-complete');
      dpRefreshChrome();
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
    document.getElementById('avatarChooseBtn').addEventListener('click', function(){ dpAvatarFile.click(); });
    document.getElementById('avatarRemoveBtn').addEventListener('click', function(){
      dpAvatar = null;
      try { localStorage.removeItem(AVATAR_KEY); } catch(e){}
      dpSetAvatarStatus('Photo removed', true);
      dpRefreshChrome();
    });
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
          var url = canvas.toDataURL('image/jpeg', 0.88);
          try {
            localStorage.setItem(AVATAR_KEY, url);
            dpAvatar = url;
            dpSetAvatarStatus('Photo updated', true);
            dpAwardXp(5, 'Added a profile photo', 'avatar');
            dpRefreshChrome();
          } catch(e){ dpSetAvatarStatus('Could not save the photo (browser storage is full or blocked).', false); }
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
  var dpExportBtn = document.getElementById('exportProgressBtn');
  if(dpExportBtn) dpExportBtn.addEventListener('click', function(){
    var out = {exportedAt: new Date().toISOString(), site: 'study.demee.cc', data: {}};
    try {
      for(var i = 0; i < localStorage.length; i++){
        var k = localStorage.key(i);
        if(k && k.indexOf('fn-') === 0) out.data[k] = localStorage.getItem(k);
      }
    } catch(e){}
    dpDownload('devops-progress-' + dpDayKey() + '.json', JSON.stringify(out, null, 1));
    dpDataStatus('Downloaded', true);
  });
  var dpImportBtn = document.getElementById('importProgressBtn');
  var dpImportFile = document.getElementById('importProgressFile');
  if(dpImportBtn && dpImportFile){
    dpImportBtn.addEventListener('click', function(){ dpImportFile.click(); });
    dpImportFile.addEventListener('change', function(){
      var f = dpImportFile.files && dpImportFile.files[0];
      dpImportFile.value = '';
      if(!f) return;
      var r = new FileReader();
      r.onload = function(){
        try {
          var parsed = JSON.parse(r.result);
          var data = parsed && parsed.data;
          if(!data || typeof data !== 'object') throw new Error('bad');
          var n = 0;
          Object.keys(data).forEach(function(k){ if(k.indexOf('fn-') === 0 && typeof data[k] === 'string'){ localStorage.setItem(k, data[k]); n++; } });
          dpDataStatus('Restored ' + n + ' items. Reloading…', true);
          setTimeout(function(){ location.reload(); }, 900);
        } catch(e){ dpDataStatus('That file is not a progress export from this site.', false); }
      };
      r.readAsText(f);
    });
  }
  var dpResetBtn = document.getElementById('resetProgressBtn');
  if(dpResetBtn) dpResetBtn.addEventListener('click', function(){
    dpOpenModal('<h3 id="appModalTitle">Reset your progress?</h3><p class="modal-sub">This clears XP, streak, chapters read, video test scores, exam and essay history and drill stats in this browser. Your profile, photo, notes and reviews stay. It can\'t be undone (export a backup first if you want one).</p>' +
      '<div class="modal-actions"><button type="button" class="btn" id="resetCancel">Cancel</button><button type="button" class="btn btn-danger" id="resetConfirm">Reset progress</button></div>');
    document.getElementById('resetCancel').addEventListener('click', dpCloseModal);
    document.getElementById('resetConfirm').addEventListener('click', function(){
      ['fn-xp-v1', 'fn-docs-read', 'fn-video-tests', 'fn-video-test-seen', 'fn-exam-history', 'fn-essay-history', 'fn-drills-v1', 'fn-exam-seen'].forEach(function(k){ try { localStorage.removeItem(k); } catch(e){} });
      location.reload();
    });
  });
