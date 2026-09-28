
  // ---------- The sign-in page (/signin) + first-time "pick your username" ----------
  function dpCountUp(root){
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    root.querySelectorAll('[data-count-to]').forEach(function(el){
      var to = parseInt(el.getAttribute('data-count-to'), 10) || 0;
      if(reduce){ el.textContent = to; return; }
      var t0 = null;
      var step = function(ts){ if(!t0) t0 = ts; var p = Math.min(1, (ts - t0) / 1100); el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))); if(p < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    });
  }
  // The sign-in card drops down under the Sign in button.
  function dpRenderSignIn(){
    var box = document.getElementById('signinDrop');
    if(!box) return;
    var logo = document.querySelector('#brandHomeBtn img');
    box.innerHTML = '<div class="si-card">' +
      (dpSignInFor && DP_PAGE_LABEL[dpSignInFor] ? '<div class="si-for">' + DP_ICONS.lock + '<span>Sign in to open ' + dpEsc(DP_PAGE_LABEL[dpSignInFor]) + '</span></div>' : '') +
      '<div class="si-logo">' + (logo ? '<img src="' + logo.src + '" alt="">' : '') + '</div>' +
      '<h2>Start learning for free</h2>' +
      '<p class="si-sub">Create your account or sign back in. One click, no password to remember.</p>' +
      (dpAuth.available ? '<div class="oauth-list si-oauth">' + dpSignInButtonsHtml() + '</div>' : '<p class="si-note">Sign-in works on study.demee.cc.</p>') +
      '<div class="si-divider"><span>What you get</span></div>' +
      '<ul class="si-perks">' +
        '<li>' + DP_ICONS.check + '<span>Every chapter, video, test, drill and the exam</span></li>' +
        '<li>' + DP_ICONS.check + '<span>XP, streaks and progress that follow you to any device</span></li>' +
        '<li>' + DP_ICONS.check + '<span>A profile, reviews and friends to learn with</span></li>' +
        '<li>' + DP_ICONS.check + '<span>Private notes that only you can see</span></li>' +
      '</ul>' +
      '<p class="si-legal">By continuing you agree to the <button type="button" class="linkish" data-go="terms">Terms</button> and <button type="button" class="linkish" data-go="privacy">Privacy Policy</button>. We never post anything for you.</p></div>';
  }
  function dpSignInOpen(){ var d = document.getElementById('signinDrop'); return d && !d.hidden; }
  function dpShowSignIn(highlight){
    var d = document.getElementById('signinDrop'), b = document.getElementById('signInBtn');
    if(!d) return;
    dpRenderSignIn();
    d.hidden = false;
    if(b) b.setAttribute('aria-expanded', 'true');
    window.scrollTo({top: 0, behavior: 'smooth'});
    if(highlight){
      var g = d.querySelector('.oauth-google');
      if(g){ g.classList.remove('pulse'); void g.offsetWidth; g.classList.add('pulse'); try { g.focus({preventScroll: true}); } catch(e){} }
    }
  }
  function dpHideSignIn(){
    var d = document.getElementById('signinDrop'), b = document.getElementById('signInBtn');
    if(d) d.hidden = true;
    if(b) b.setAttribute('aria-expanded', 'false');
  }
  document.addEventListener('click', function(e){
    if(!dpSignInOpen()) return;
    if(e.target.closest('#signinDrop')){ if(e.target.closest('[data-go]')) dpHideSignIn(); return; }
    if(e.target.closest('#signInBtn, [data-action="signin"]')) return;
    dpHideSignIn();
  });
  document.addEventListener('keydown', function(e){ if(e.key === 'Escape' && dpSignInOpen()) dpHideSignIn(); });

  function dpMaybeWelcome(){
    var pre = null; try { pre = sessionStorage.getItem('dp-welcome'); sessionStorage.removeItem('dp-welcome'); } catch(e){}
    if(pre === null || !dpMe) return;
    try { dpPreSignInProfile = JSON.parse(pre) || {}; } catch(e){}
    setTimeout(dpWelcome, 300);
  }
  // First sign-in: let them choose their @username (instead of the one made from their email).
  function dpWelcome(){
    if(!dpMe) return;
    var pre = dpPreSignInProfile || {};
    var suggest = /^[A-Za-z0-9._-]{2,30}$/.test(pre.username || '') ? pre.username : dpMe.username;
    var name = pre.name || dpMe.name || '';
    dpOpenModal('<div class="welcome-modal"><div class="signin-art">' + dpBannerSvg('pipeline') + '</div>' +
      '<h3 id="appModalTitle">Welcome' + (name ? ', ' + dpEsc(String(name).split(' ')[0]) : '') + '!</h3>' +
      '<p class="modal-sub">Pick the name people will see on your reviews and profile.</p>' +
      '<div class="field"><label for="wlUser">Username</label><div class="handle-input"><span>@</span><input id="wlUser" maxlength="30" autocomplete="off" value="' + escapeAttr(suggest) + '"></div><span class="hint" id="wlHint">Letters, numbers, dots, dashes and underscores. You can change it later in Settings.</span></div>' +
      '<div class="field"><label for="wlName">Display name</label><input id="wlName" maxlength="60" value="' + escapeAttr(name) + '"></div>' +
      '<div class="field"><label>Email</label><div class="email-ro">' + DP_ICONS.lock + '<span>' + dpEsc(dpMe.email || 'no email shared') + '</span><small>Private: only used to sign you in</small></div></div>' +
      '<div class="modal-actions"><button type="button" class="btn btn-grad" id="wlSave">Let\'s go ' + DP_ICONS.arrow + '</button></div></div>');
    var save = document.getElementById('wlSave');
    save.addEventListener('click', function(){
      var u = document.getElementById('wlUser').value.trim().replace(/^@/, '');
      var hint = document.getElementById('wlHint');
      if(!/^[A-Za-z0-9._-]{2,30}$/.test(u)){ hint.textContent = 'Use 2-30 letters, numbers, dots, dashes or underscores.'; hint.style.color = 'var(--warn)'; return; }
      save.disabled = true;
      dpApi('PUT', '/api/profile', {username: u, name: document.getElementById('wlName').value.trim()}).then(function(r){
        save.disabled = false;
        if(!r.ok){ hint.textContent = (r.data && r.data.error) || 'Could not save that.'; hint.style.color = 'var(--warn)'; return; }
        dpApplyServerUser(r.data.user);
        dpCloseModal();
        dpRefreshChrome();
        dpToast('<span>' + DP_ICONS.check + ' You\'re @' + dpEsc(r.data.user.username) + '. Enjoy!</span>', 3000);
      });
    });
  }
