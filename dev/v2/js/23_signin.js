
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
  function dpRenderSignIn(){
    var box = document.getElementById('signinPage');
    if(!box) return;
    var docs = dpDocsTotals().total;
    var lib = bookmarkRows.filter(function(r){ return dpLibRow(r); });
    var vids = lib.filter(function(r){ return dpKindOf(r) === 'youtube'; }).length;
    var courses = lib.filter(function(r){ return dpKindOf(r) === 'udemy'; }).length;
    var qs = (DP.tests || []).length;
    var cs = 0; Object.keys(DP.cheats || {}).forEach(function(tp){ (DP.cheats[tp] || []).forEach(function(b){ cs += b[1].length; }); });
    var logo = document.querySelector('#brandHomeBtn img');
    var feat = function(color, icon, title, text){ return '<div class="si-feat" style="--c:' + color + '"><span class="si-feat-icon">' + icon + '</span><div><b>' + title + '</b><span>' + text + '</span></div></div>'; };
    var card;
    if(dpMe){
      card = '<div class="si-card"><div class="si-logo">' + (logo ? '<img src="' + logo.src + '" alt="">' : '') + '</div><h2>You\'re signed in</h2><p class="si-sub">as @' + dpEsc(dpMe.username) + '</p><button type="button" class="btn btn-grad btn-lg si-wide" data-go="home">Go to the site ' + DP_ICONS.arrow + '</button></div>';
    } else {
      card = '<div class="si-card">' +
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
    box.innerHTML = '<div class="si-wrap">' +
      '<div class="si-bg" aria-hidden="true">' + dpBannerSvg('aurora') + '<div class="si-gridlines"></div></div>' +
      '<div class="si-grid">' +
        '<div class="si-pitch">' +
          '<span class="si-eyebrow"><span class="dot"></span>Free forever · no credit card</span>' +
          '<h1>Learn DevOps by <span class="grad">actually doing it.</span></h1>' +
          '<p class="si-lead">Docs that explain how things really work, videos that remember where you stopped, a test under every video and an exam that never repeats. Linux to Kubernetes, in one place.</p>' +
          '<div class="si-stats">' +
            '<div><b data-count-to="' + docs + '">0</b><span>Docs chapters</span></div>' +
            '<div><b data-count-to="' + (vids + courses) + '">0</b><span>videos &amp; courses</span></div>' +
            '<div><b data-count-to="' + qs + '">0</b><span>test questions</span></div>' +
            '<div><b data-count-to="' + cs + '">0</b><span>cheat sheet lines</span></div>' +
          '</div>' +
          '<div class="si-feats">' +
            feat('#6366F1', DP_ICONS.book, 'Docs that make sense', 'Plain-English chapters with diagrams and real commands.') +
            feat('#EF4444', DP_ICONS.play, 'Watch here, resume anytime', vids + ' hand-picked videos, plus ' + courses + ' free Udemy courses.') +
            feat('#14B8A6', DP_ICONS.test, 'Test what you watched', '5 questions per video. Miss one, jump to the exact moment.') +
            feat('#F59E0B', DP_ICONS.trophy, 'XP, levels and streaks', 'Earn XP for everything you learn and keep your streak alive.') +
            feat('#8B5CF6', DP_ICONS.cards, 'Flashcards and quizzes', 'Every cheat sheet turns into flashcards and a quick quiz.') +
            feat('#22C55E', DP_ICONS.user, 'Learn with friends', 'Public profile, reviews, likes and friends. Or keep it private.') +
          '</div>' +
        '</div>' +
        '<div class="si-side">' + card +
          '<div class="si-peek" aria-hidden="true">' +
            '<span class="mock-win mock-term si-peek-a"><span class="mock-bar"><i></i><i></i><i></i><em>drills</em></span><span class="mock-term-body"><span><em>$</em> kubectl get pods</span><span class="ok">✓ correct +3 XP</span><span><em>$</em> docker ps -a<i class="caret"></i></span></span></span>' +
            '<span class="mock-win mock-quiz si-peek-b"><span class="mock-quiz-top"><em>Question 7 / 30</em><span class="mock-timer">' + DP_ICONS.clock + '12:40</span></span><b class="mock-q"></b><b class="mock-q s"></b><span class="mock-opts"><i></i><i class="ok">' + DP_ICONS.check + '</i><i></i><i></i></span></span>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="si-topics">' + DP_TOPICS.map(function(tp){ return '<span>' + catIcon(tp) + tp + '</span>'; }).join('') + '</div>' +
    '</div>';
    dpCountUp(box);
  }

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
