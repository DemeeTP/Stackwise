
  // ---------- Accounts: sign in with Google or GitHub (server: /auth/*, /api/*) ----------
  // Without an account everything still works and is kept in this browser. Signing in
  // saves it to the account (see 17_sync.js) and unlocks public reviews, profiles and friends.
  var dpMe = null;                                  // the signed-in user, or null
  var dpAuth = {checked: false, available: false, db: false, providers: {}};
  var dpMeWaiters = [];

  function dpApi(method, path, body){
    if(typeof fetch !== 'function' || !/^https?:$/.test(location.protocol)) return Promise.resolve({ok: false, status: 0, data: {error: 'offline'}});
    var opts = {method: method, credentials: 'same-origin', cache: 'no-store', headers: {}};
    if(body !== undefined){ opts.headers['Content-Type'] = 'application/json'; opts.body = JSON.stringify(body); }
    return fetch(path, opts).then(function(r){
      var ct = r.headers.get('content-type') || '';
      return (ct.indexOf('application/json') > -1 ? r.json() : Promise.resolve({})).then(function(d){ return {ok: r.ok, status: r.status, data: d || {}}; });
    }).catch(function(){ return {ok: false, status: 0, data: {error: 'Could not reach the server. Check your connection.'}}; });
  }
  function dpSignedIn(){ return !!dpMe; }
  function dpWhenMe(fn){ if(dpAuth.checked) fn(dpMe); else dpMeWaiters.push(fn); }

  // Profile pictures: '' | 'preset:<id>' | https URL (Google/GitHub photo) | data:image (uploaded)
  function dpAvatarSrc(v){
    v = String(v || '');
    if(!v) return '';
    if(v.indexOf('preset:') === 0){
      var id = v.slice(7);
      var a = (typeof DP_AVATARS !== 'undefined' && DP_AVATARS) ? DP_AVATARS.filter(function(x){ return x.id === id; })[0] : null;
      return a ? a.url : '';
    }
    if(/^https:\/\//.test(v) || /^data:image\//.test(v)) return v;
    return '';
  }
  // Older versions stored the drawn avatars as data: URLs. Keep them, as preset ids.
  (function(){
    if(dpAvatar && dpAvatar.indexOf('data:image/svg+xml') === 0 && typeof DP_AVATARS !== 'undefined'){
      var hit = DP_AVATARS.filter(function(a){ return a.url === dpAvatar; })[0];
      if(hit){ dpAvatar = 'preset:' + hit.id; try { localStorage.setItem(AVATAR_KEY, dpAvatar); } catch(e){} }
    }
  })();

  function dpApplyServerUser(u){
    if(!u) return;
    dpProfile = {username: u.username, name: u.name || '', bio: u.bio || '', location: u.location || '', website: u.website || '', github: u.github || '', linkedin: u.linkedin || ''};
    dpSave(PROFILE_KEY, dpProfile);
    dpAvatar = u.avatar || null;
    try { if(dpAvatar) localStorage.setItem(AVATAR_KEY, dpAvatar); else localStorage.removeItem(AVATAR_KEY); } catch(e){}
    try { localStorage.setItem(BANNER_KEY, u.banner || 'pipeline'); } catch(e){}
    if(dpMe){ dpMe.username = u.username; dpMe.name = u.name; dpMe.avatar = u.avatar; dpMe.banner = u.banner; dpMe.isPublic = u.isPublic; dpMe.bio = u.bio; }
  }

  function dpLoadMe(){
    return dpApi('GET', '/api/me').then(function(res){
      dpAuth.checked = true;
      dpAuth.available = !!(res.ok && res.data && typeof res.data.providers === 'object');
      dpAuth.db = !!(res.data && res.data.db);
      dpAuth.providers = (res.data && res.data.providers) || {};
      dpMe = dpAuth.available && res.data.user ? res.data.user : null;
      if(dpMe){
        // Keep the account's picture, banner and details, unless this browser has
        // local ones and the account has none yet (first sign-in): then send ours up.
        var local = dpLoad(PROFILE_KEY, {}) || {};
        var fill = {};
        if(!dpMe.bio && local.bio) fill.bio = local.bio;
        if(!dpMe.location && local.location) fill.location = local.location;
        if(!dpMe.website && local.website) fill.website = local.website;
        if(!dpMe.github && local.github) fill.github = local.github;
        if(!dpMe.linkedin && local.linkedin) fill.linkedin = local.linkedin;
        var localBanner = null; try { localBanner = localStorage.getItem(BANNER_KEY); } catch(e){}
        if(dpMe.banner === 'pipeline' && localBanner && localBanner !== 'pipeline' && dpBannerById(localBanner).id === localBanner) fill.banner = localBanner;
        if(!dpMe.avatar && dpAvatar && (dpAvatar.indexOf('preset:') === 0 || /^data:image\/(jpeg|png|webp)/.test(dpAvatar))) fill.avatar = dpAvatar;
        dpApplyServerUser(dpMe);
        if(Object.keys(fill).length){
          dpApi('PUT', '/api/profile', fill).then(function(r){ if(r.ok && r.data.user){ dpApplyServerUser(r.data.user); dpRefreshChrome(); } });
        }
      }
      dpPaintAuthUi();
      dpRefreshChrome();
      var ws = dpMeWaiters; dpMeWaiters = [];
      ws.forEach(function(fn){ try { fn(dpMe); } catch(e){ if(window.console) console.error(e); } });
      if(dpCurrentPage === 'settings') dpFillProfileForm();
      if(dpCurrentPage === 'profile') dpRenderProfile();
      return dpMe;
    });
  }

  function dpPaintAuthUi(){
    var btn = document.getElementById('signInBtn');
    if(btn) btn.hidden = !(dpAuth.available && !dpMe);
    var item = document.querySelector('#profileMenu [data-action="logout"], #profileMenu [data-action="signin"]');
    if(item){
      if(!dpAuth.available){ item.hidden = true; }
      else {
        item.hidden = false;
        item.setAttribute('data-action', dpMe ? 'logout' : 'signin');
        item.innerHTML = dpMe ? DP_ICONS.logout + 'Log out' : DP_ICONS.user + 'Sign in';
      }
    }
    var fa = document.getElementById('footerAuth');
    if(fa){ fa.hidden = !dpAuth.available; fa.setAttribute('data-action', dpMe ? 'logout' : 'signin'); fa.textContent = dpMe ? 'Log out' : 'Sign in'; }
    var sep = item && item.previousElementSibling;
    if(sep && sep.classList.contains('menu-sep')) sep.hidden = !dpAuth.available;
    document.body.classList.toggle('signed-in', !!dpMe);
    if(typeof dpPaintAccountSection === 'function') dpPaintAccountSection();
  }

  var DP_PROVIDER_ICON = {
    google: '<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>',
    github: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-3.16 19.49c.5.09.68-.22.68-.48v-1.7c-2.78.6-3.37-1.34-3.37-1.34-.45-1.16-1.11-1.47-1.11-1.47-.91-.62.07-.61.07-.61 1 .07 1.53 1.03 1.53 1.03.9 1.52 2.34 1.08 2.91.83.09-.65.35-1.09.63-1.34-2.22-.25-4.55-1.11-4.55-4.94 0-1.09.39-1.98 1.03-2.68-.1-.25-.45-1.27.1-2.64 0 0 .84-.27 2.75 1.02a9.5 9.5 0 0 1 5 0c1.91-1.29 2.75-1.02 2.75-1.02.55 1.37.2 2.39.1 2.64.64.7 1.03 1.59 1.03 2.68 0 3.84-2.34 4.68-4.57 4.93.36.31.68.92.68 1.85v2.74c0 .27.18.58.69.48A10 10 0 0 0 12 2z"/></svg>'
  };
  function dpSignInButtonsHtml(){
    var next = (typeof dpCurrentPath === 'function' && DP_ROUTING) ? dpCurrentPath() : '/';
    return ['google', 'github'].map(function(p){
      var ready = !!dpAuth.providers[p];
      var label = p === 'google' ? 'Continue with Google' : 'Continue with GitHub';
      return ready ? '<a class="oauth-btn oauth-' + p + '" href="/auth/' + p + '?next=' + encodeURIComponent(next) + '">' + DP_PROVIDER_ICON[p] + '<span>' + label + '</span></a>'
        : '<span class="oauth-btn oauth-' + p + ' off" title="Not set up on the server yet">' + DP_PROVIDER_ICON[p] + '<span>' + label + '</span><small>not set up yet</small></span>';
    }).join('');
  }
  function dpOpenSignIn(why){
    if(!dpAuth.available){ dpToast('<span>Sign-in works on study.demee.cc.</span>', 3200); return; }
    dpOpenModal('<div class="signin-modal"><div class="signin-art">' + dpBannerSvg('constellation') + '<span class="signin-logo">' + (document.querySelector('#brandHomeBtn img') ? '<img src="' + document.querySelector('#brandHomeBtn img').src + '" alt="">' : '') + '</span></div>' +
      '<h3 id="appModalTitle">Sign in to DevOps practice</h3>' +
      '<p class="modal-sub">' + dpEsc(why || 'Save your progress to your account, post reviews, and add friends.') + '</p>' +
      '<div class="oauth-list">' + dpSignInButtonsHtml() + '</div>' +
      '<ul class="signin-points"><li>' + DP_ICONS.check + 'Your XP, notes and scores follow you to any device</li><li>' + DP_ICONS.check + 'What you did in this browser is kept and added to the account</li><li>' + DP_ICONS.check + 'Your notes stay private. Only your reviews and public profile are seen by others</li></ul>' +
      '<p class="signin-legal">By continuing you agree to the <button type="button" class="linkish" data-go="terms">Terms</button> and <button type="button" class="linkish" data-go="privacy">Privacy Policy</button>.</p></div>');
    var body = document.getElementById('appModalBody');
    if(body) body.addEventListener('click', function(e){ if(e.target.closest('[data-go]')) dpCloseModal(); });
  }

  function dpClearLocalData(){
    try {
      var keep = {'fn-theme': 1};
      var keys = [];
      for(var i = 0; i < localStorage.length; i++){ var k = localStorage.key(i); if(k && k.indexOf('fn-') === 0 && !keep[k]) keys.push(k); }
      keys.forEach(function(k){ localStorage.removeItem(k); });
    } catch(e){}
  }
  function dpLogout(){
    if(!dpMe){ dpOpenSignIn(); return; }
    dpToast('<span>Saving and signing out…</span>', 1600);
    var flush = typeof dpSyncFlush === 'function' ? dpSyncFlush() : Promise.resolve();
    flush.then(function(){ return dpApi('POST', '/auth/logout', {}); }).then(function(){
      // The account keeps everything; this browser forgets it so the next person starts clean.
      dpSyncStop();
      dpClearLocalData();
      location.href = '/';
    });
  }
  function dpDeleteAccount(){
    if(!dpMe) return;
    dpOpenModal('<h3 id="appModalTitle">Delete your account?</h3><p class="modal-sub">This permanently deletes your account, synced progress and notes, your reviews, replies, votes and friends. It can\'t be undone.</p>' +
      '<div class="field"><label for="delConfirm">Type your username, <b>' + dpEsc(dpMe.username) + '</b>, to confirm</label><input id="delConfirm" autocomplete="off"></div>' +
      '<div class="modal-actions"><button type="button" class="btn" id="delCancel">Cancel</button><button type="button" class="btn btn-danger" id="delOk" disabled>Delete account</button></div><p class="hint" id="delStatus"></p>');
    var inp = document.getElementById('delConfirm'), ok = document.getElementById('delOk');
    inp.addEventListener('input', function(){ ok.disabled = inp.value.trim().toLowerCase() !== String(dpMe.username).toLowerCase(); });
    document.getElementById('delCancel').addEventListener('click', dpCloseModal);
    ok.addEventListener('click', function(){
      ok.disabled = true;
      dpApi('DELETE', '/api/account', {}).then(function(r){
        if(!r.ok){ document.getElementById('delStatus').textContent = (r.data && r.data.error) || 'Could not delete the account.'; ok.disabled = false; return; }
        dpSyncStop();
        dpClearLocalData();
        location.href = '/';
      });
    });
  }

  document.addEventListener('click', function(e){
    var s = e.target.closest('[data-action="signin"], #signInBtn');
    if(s){ e.preventDefault(); dpCloseProfileMenu(); dpOpenSignIn(); }
  });

  // ?signin=... after a sign-in that didn't work
  (function(){
    var m = /[?&]signin=(\w+)/.exec(location.search);
    if(!m) return;
    var msg = {setup: 'Sign-in isn\'t set up on the server yet.', cancelled: 'Sign-in was cancelled.', state: 'That sign-in link expired. Please try again.', failed: 'Couldn\'t sign you in. Please try again.'}[m[1]];
    if(msg) setTimeout(function(){ dpToast('<span>' + dpEsc(msg) + '</span>', 4200); }, 400);
    try { history.replaceState(history.state, '', location.pathname + location.search.replace(/([?&])signin=\w+&?/, '$1').replace(/[?&]$/, '') + location.hash); } catch(e){}
  })();
