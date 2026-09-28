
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
    var up = dpSignInMode !== 'login';
    box.innerHTML = '<div class="si-card">' +
      '<div class="si-tabs" role="tablist"><button type="button" role="tab" data-si-mode="signup" aria-selected="' + up + '" class="' + (up ? 'on' : '') + '">Sign up</button><button type="button" role="tab" data-si-mode="login" aria-selected="' + !up + '" class="' + (up ? '' : 'on') + '">Log in</button><i class="si-tab-ink"></i></div>' +
      (dpSignInNotice ? '<div class="si-notice">' + DP_ICONS.lock + '<span>' + dpEsc(dpSignInNotice) + '</span></div>' :
        dpSignInFor && DP_PAGE_LABEL[dpSignInFor] ? '<div class="si-for">' + DP_ICONS.lock + '<span>' + (up ? 'Sign up' : 'Log in') + ' to open ' + dpEsc(DP_PAGE_LABEL[dpSignInFor]) + '</span></div>' : '') +
      '<h2>' + (up ? 'Create your free account' : 'Welcome back') + '</h2>' +
      '<p class="si-sub">' + (up ? 'One click with Google or GitHub. Then pick your username.' : 'Log in to the account you signed up with.') + '</p>' +
      (dpAuth.available ? '<div class="oauth-list si-oauth">' + dpSignInButtonsHtml() + '</div>' : '<p class="si-note">Sign-in works on study.demee.cc.</p>') +
      (up ? '<div class="si-divider"><span>Free, forever</span></div>' +
      '<ul class="si-perks">' +
        '<li>' + DP_ICONS.book + '<span><b>' + dpDocsTotals().total + ' Docs chapters</b> from Linux to Kubernetes</span></li>' +
        '<li>' + DP_ICONS.play + '<span><b>Videos &amp; free courses</b> that remember where you stopped</span></li>' +
        '<li>' + DP_ICONS.test + '<span><b>Tests, the exam</b> and Terminal Labs</span></li>' +
        '<li>' + DP_ICONS.bolt + '<span><b>XP and streaks</b> saved to your account</span></li>' +
      '</ul>' : '<p class="si-switch">New here? <button type="button" class="linkish" data-si-mode="signup">Create an account</button></p>') +
      '<p class="si-legal">' + (up ? 'By signing up you agree to the ' : 'By continuing you agree to the ') + '<button type="button" class="linkish" data-go="terms">Terms</button> and <button type="button" class="linkish" data-go="privacy">Privacy Policy</button>.</p></div>';
    var b1 = document.getElementById('signInBtn'), b2 = document.getElementById('logInBtn');
    if(b1) b1.setAttribute('aria-expanded', up ? 'true' : 'false');
    if(b2) b2.setAttribute('aria-expanded', up ? 'false' : 'true');
  }
  // Switching tabs inside the dropdown
  document.addEventListener('click', function(e){
    var t = e.target.closest('#signinDrop [data-si-mode]');
    if(!t) return;
    e.preventDefault();
    dpSignInMode = t.getAttribute('data-si-mode');
    dpSignInNotice = '';
    dpRenderSignIn();
  });
  function dpSignInOpen(){ var d = document.getElementById('signinDrop'); return d && !d.hidden; }
  function dpShowSignIn(highlight){
    var d = document.getElementById('signinDrop'), b = document.getElementById('signInBtn');
    if(!d) return;
    dpRenderSignIn();
    d.hidden = false;
    // The top bar is sticky, so the dropdown is always in view: no scrolling the page.
    if(highlight){
      var g = d.querySelector('.oauth-google');
      if(g){ g.classList.remove('pulse'); void g.offsetWidth; g.classList.add('pulse'); try { g.focus({preventScroll: true}); } catch(e){} }
    }
  }
  function dpHideSignIn(){
    var d = document.getElementById('signinDrop'), b = document.getElementById('signInBtn');
    if(d) d.hidden = true;
    if(b) b.setAttribute('aria-expanded', 'false');
    var b2 = document.getElementById('logInBtn'); if(b2) b2.setAttribute('aria-expanded', 'false');
    dpSignInFor = ''; dpSignInNext = '';
  }
  // Where the press started: a drag that starts inside the dropdown and ends outside it
  // (or a click on a tab that redraws the card) must not close it.
  var dpSiDownInside = false;
  document.addEventListener('pointerdown', function(e){ dpSiDownInside = !!(e.target.closest && e.target.closest('#signinDrop')); }, true);
  document.addEventListener('click', function(e){
    if(!dpSignInOpen()) return;
    if(e.target.isConnected && e.target.closest('#signinDrop')){ dpSiDownInside = false; if(e.target.closest('[data-go]')) dpHideSignIn(); return; }
    if(!e.target.isConnected || dpSiDownInside){ dpSiDownInside = false; return; }
    if(e.target.closest('#signInBtn, #logInBtn, [data-action="signin"], #siteSearch')) return;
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
      '<div class="field"><label>Email</label><div class="email-ro">' + DP_ICONS.lock + '<span>' + dpEsc(dpMe.email || 'no email shared') + '</span><small>Private: only used to sign you in</small></div></div>' +
      '<div class="modal-actions"><button type="button" class="btn btn-grad" id="wlSave">Let\'s go ' + DP_ICONS.arrow + '</button></div></div>');
    var save = document.getElementById('wlSave');
    save.addEventListener('click', function(){
      var u = document.getElementById('wlUser').value.trim().replace(/^@/, '');
      var hint = document.getElementById('wlHint');
      if(!/^[A-Za-z0-9._-]{2,30}$/.test(u)){ hint.textContent = 'Use 2-30 letters, numbers, dots, dashes or underscores.'; hint.style.color = 'var(--warn)'; return; }
      save.disabled = true;
      dpApi('PUT', '/api/profile', {username: u, name: ''}).then(function(r){
        save.disabled = false;
        if(!r.ok){ hint.textContent = (r.data && r.data.error) || 'Could not save that.'; hint.style.color = 'var(--warn)'; return; }
        dpApplyServerUser(r.data.user);
        dpCloseModal();
        dpRefreshChrome();
        dpToast('<span>' + DP_ICONS.check + ' You\'re @' + dpEsc(r.data.user.username) + '. Enjoy!</span>', 3000);
      });
    });
  }
