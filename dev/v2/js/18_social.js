
  // ---------- Social: public reviews (likes, dislikes, replies), profiles and friends ----------
  // Keep dpItemKey in step with itemKeyFromUrl() in lib/items.js on the server.
  function dpItemKey(url){
    var u = String(url || '').trim(), m;
    if((m = u.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([\w-]{11})/i))) return 'yt:' + m[1];
    if((m = u.match(/udemy\.com\/course\/([a-z0-9-]+)/i))) return 'udemy:' + m[1].toLowerCase();
    if((m = u.match(/github\.com\/([\w.-]+)\/([\w.-]+)/i))) return 'gh:' + (m[1] + '/' + m[2].replace(/\.git$/, '')).toLowerCase();
    return '';
  }
  function dpRowByItem(key){
    for(var i = 0; i < bookmarkRows.length; i++) if(dpItemKey(bookmarkRows[i].resource) === key) return bookmarkRows[i];
    return null;
  }
  var dpReviewSummary = {};
  function dpLoadReviewSummary(){
    return dpApi('GET', '/api/reviews/summary').then(function(r){
      if(r.ok && r.data && r.data.items){
        dpReviewSummary = r.data.items;
        if(dpCurrentPage === 'resources') renderSources();
        if(dpCurrentPage === 'watch') dpRenderWatch(false);
      }
    });
  }
  function dpSummaryOf(key){ return dpReviewSummary[key] || {n: 0, avg: 0}; }
  function dpRatingChip(key){
    var s = dpSummaryOf(key);
    return s.n ? '<span class="rating-chip" title="' + s.avg + ' out of 5 from ' + s.n + ' review' + (s.n === 1 ? '' : 's') + '">' + DP_ICONS.star + '<b>' + s.avg.toFixed(1) + '</b><small>(' + s.n + ')</small></span>' : '';
  }
  function dpUserAvatarHtml(u, cls){
    var src = dpAvatarSrc(u && u.avatar);
    return '<span class="avatar ' + (cls || 'avatar-sm') + '">' + (src ? '<img src="' + escapeAttr(src) + '" alt="" referrerpolicy="no-referrer">' : dpIdenticon((u && u.username) || 'x')) + '</span>';
  }
  function dpUserLink(u, inner){
    return '<a class="user-link" href="' + (DP_ROUTING ? '/u/' + encodeURIComponent(u.username) : '#') + '" data-user="' + escapeAttr(u.username) + '">' + inner + '</a>';
  }
  function dpStarsRow(n){ var s = ''; for(var i = 1; i <= 5; i++) s += '<span class="' + (i <= n ? '' : 'off') + '">' + DP_ICONS.star + '</span>'; return '<span class="stars-static">' + s + '</span>'; }

  // ----- the reviews modal -----
  var dpRevState = null;
  function dpOpenReviews(key, title, sub){
    if(!key){ dpToast('<span>Reviews are for videos and courses in the library.</span>'); return; }
    dpRevState = {key: key, title: title || '', sub: sub || '', data: null, loading: true, err: ''};
    dpOpenModal('<div class="rev-modal" id="revModal"></div>', {wide: true, onClose: function(){ dpRevState = null; }});
    dpPaintReviews();
    dpFetchReviews();
  }
  function dpFetchReviews(){
    var st = dpRevState; if(!st) return;
    if(dpAuth.checked && !dpAuth.available){ st.loading = false; st.err = 'Reviews work on study.demee.cc (they need the server).'; dpPaintReviews(); return; }
    dpApi('GET', '/api/reviews?item=' + encodeURIComponent(st.key)).then(function(r){
      if(dpRevState !== st) return;
      st.loading = false;
      if(r.ok){ st.data = r.data; st.err = ''; }
      else st.err = r.status === 503 ? 'Reviews aren\'t switched on yet on this site.' : r.status === 0 ? 'Reviews work on study.demee.cc (they need the server).' : ((r.data && r.data.error) || 'Could not load the reviews.');
      var list = (st.data && st.data.reviews) || [];
      var sum = 0; list.forEach(function(x){ sum += x.stars; });
      if(st.data) dpReviewSummary[st.key] = {n: list.length, avg: list.length ? Math.round(sum / list.length * 10) / 10 : 0};
      dpPaintReviews();
    });
  }
  function dpPaintReviews(){
    var st = dpRevState, el = document.getElementById('revModal');
    if(!st || !el) return;
    var list = (st.data && st.data.reviews) || [];
    var mine = list.filter(function(x){ return x.mine; })[0] || null;
    var n = list.length, sum = 0, dist = [0, 0, 0, 0, 0, 0];
    list.forEach(function(x){ sum += x.stars; dist[x.stars]++; });
    var avg = n ? sum / n : 0;
    var head = '<div class="rev-head"><div><h3 id="appModalTitle">Reviews</h3><p class="modal-sub">' + dpEsc(st.title) + (st.sub ? ' · ' + dpEsc(st.sub) : '') + '</p></div></div>';
    var summary = '<div class="rev-summary"><div class="rev-score"><b>' + (n ? avg.toFixed(1) : '–') + '</b>' + dpStarsRow(Math.round(avg)) + '<small>' + n + ' review' + (n === 1 ? '' : 's') + '</small></div>' +
      '<div class="rev-dist">' + [5, 4, 3, 2, 1].map(function(s){ var p = n ? Math.round(dist[s] / n * 100) : 0; return '<div class="rev-dist-row"><span>' + s + '</span>' + DP_ICONS.star + '<span class="bar"><i style="width:' + p + '%"></i></span><small>' + dist[s] + '</small></div>'; }).join('') + '</div></div>';
    var composer;
    if(st.loading) composer = '';
    else if(st.err) composer = '<div class="rev-empty">' + dpEsc(st.err) + '</div>';
    else if(!dpMe) composer = '<div class="rev-signin"><span>' + DP_ICONS.chat + 'Sign in to write a review, like or reply.</span><button type="button" class="btn btn-grad btn-sm" data-action="signin">Sign in</button></div>';
    else {
      var stars = st.draftStars !== undefined ? st.draftStars : (mine ? mine.stars : 0);
      var text = st.draftText !== undefined ? st.draftText : (mine ? mine.body : '');
      composer = '<div class="rev-compose"><div class="rev-compose-top">' + dpUserAvatarHtml(dpMe, 'avatar-md') + '<div><b>' + (mine ? 'Your review' : 'Write a review') + '</b><div class="stars" id="revStarPick">' +
        [1, 2, 3, 4, 5].map(function(k){ return '<button type="button" class="star-btn' + (k <= stars ? ' on' : '') + '" data-n="' + k + '" aria-label="' + k + ' star' + (k > 1 ? 's' : '') + '">' + DP_ICONS.star + '</button>'; }).join('') + '</div></div></div>' +
        '<label class="rev-q" for="revBody">What did it help you with?</label>' +
        '<textarea id="revBody" rows="3" maxlength="1000">' + dpEsc(text) + '</textarea>' +
        '<div class="rev-compose-actions"><span class="hint" id="revStatus"></span>' + (mine ? '<button type="button" class="btn btn-ghost btn-sm" data-rev-del="' + mine.id + '">Delete</button>' : '') +
        '<button type="button" class="btn btn-grad btn-sm" id="revPost">' + (mine ? 'Update' : 'Post review') + '</button></div></div>';
    }
    var body;
    if(st.loading) body = '<div class="rev-loading"><i></i><i></i><i></i></div>';
    else if(!list.length && !st.err) body = '<div class="rev-empty">' + DP_ICONS.chat + '<b>No reviews yet</b><span>Be the first to say what it helped you with.</span></div>';
    else body = list.map(dpReviewHtml).join('');
    el.innerHTML = head + (n ? summary : '') + composer + '<div class="rev-list">' + body + '</div>';
    dpWireReviewModal();
  }
  function dpReviewHtml(r){
    var st = dpRevState, admin = st && st.data && st.data.admin;
    var who = r.author || {};
    var canDel = r.mine || admin;
    var open = st && st.openReply === r.id;
    return '<article class="rev-item" data-rid="' + r.id + '">' +
      '<div class="rev-item-head">' + dpUserLink(who, dpUserAvatarHtml(who, 'avatar-md')) +
        '<div class="rev-who">' + dpUserLink(who, '<b>' + dpEsc(who.name || who.username) + '</b>') + '<small>@' + dpEsc(who.username) + ' · ' + dpRelTime(r.updated || r.created) + (r.updated && r.updated - r.created > 60000 ? ' · edited' : '') + '</small></div>' +
        dpStarsRow(r.stars) + '</div>' +
      (r.body ? '<p class="rev-body">' + dpEsc(r.body) + '</p>' : '') +
      '<div class="rev-actions">' +
        '<button type="button" class="rev-vote up' + (r.myVote === 1 ? ' on' : '') + '" data-vote="1"' + (r.mine || !dpMe ? ' disabled' : '') + ' aria-label="Helpful">' + DP_ICONS.thumbUp + '<span>' + (r.up || 0) + '</span></button>' +
        '<button type="button" class="rev-vote down' + (r.myVote === -1 ? ' on' : '') + '" data-vote="-1"' + (r.mine || !dpMe ? ' disabled' : '') + ' aria-label="Not helpful">' + DP_ICONS.thumbDown + '<span>' + (r.down || 0) + '</span></button>' +
        (dpMe ? '<button type="button" class="rev-link" data-reply-open="1">' + DP_ICONS.chat + 'Reply</button>' : '') +
        (r.replies.length ? '<span class="rev-count">' + r.replies.length + ' repl' + (r.replies.length === 1 ? 'y' : 'ies') + '</span>' : '') +
        (canDel && !r.mine ? '<button type="button" class="rev-link danger" data-rev-del="' + r.id + '">Delete</button>' : '') +
      '</div>' +
      (r.replies.length || open ? '<div class="rev-replies">' + r.replies.map(function(p){
        var pw = p.author || {};
        return '<div class="rev-reply">' + dpUserLink(pw, dpUserAvatarHtml(pw, 'avatar-sm')) + '<div><div class="rev-reply-head">' + dpUserLink(pw, '<b>' + dpEsc(pw.name || pw.username) + '</b>') + '<small>' + dpRelTime(p.created) + '</small>' +
          ((p.mine || admin) ? '<button type="button" class="rev-link danger" data-reply-del="' + p.id + '">Delete</button>' : '') + '</div><p>' + dpEsc(p.body) + '</p></div></div>';
      }).join('') +
      (open ? '<div class="rev-reply-form"><textarea rows="2" maxlength="600" id="revReplyText" aria-label="Your reply"></textarea><div><button type="button" class="btn btn-sm" data-reply-cancel="1">Cancel</button><button type="button" class="btn btn-sm btn-primary" data-reply-send="' + r.id + '">Reply</button></div></div>' : '') +
      '</div>' : '') +
    '</article>';
  }
  function dpWireReviewModal(){
    var st = dpRevState, el = document.getElementById('revModal');
    if(!st || !el) return;
    var pick = document.getElementById('revStarPick');
    if(pick){
      var btns = pick.querySelectorAll('.star-btn');
      var paint = function(k){ btns.forEach(function(b){ b.classList.toggle('on', parseInt(b.getAttribute('data-n'), 10) <= k); }); };
      btns.forEach(function(b){
        b.addEventListener('click', function(){ st.draftStars = parseInt(b.getAttribute('data-n'), 10); paint(st.draftStars); });
        b.addEventListener('mouseenter', function(){ paint(parseInt(b.getAttribute('data-n'), 10)); });
      });
      pick.addEventListener('mouseleave', function(){ var mine = ((st.data && st.data.reviews) || []).filter(function(x){ return x.mine; })[0]; paint(st.draftStars !== undefined ? st.draftStars : (mine ? mine.stars : 0)); });
    }
    var ta = document.getElementById('revBody');
    if(ta) ta.addEventListener('input', function(){ st.draftText = ta.value; });
    var post = document.getElementById('revPost');
    if(post) post.addEventListener('click', function(){
      var mine = ((st.data && st.data.reviews) || []).filter(function(x){ return x.mine; })[0];
      var stars = st.draftStars !== undefined ? st.draftStars : (mine ? mine.stars : 0);
      var status = document.getElementById('revStatus');
      if(!stars){ status.textContent = 'Pick 1 to 5 stars first.'; status.style.color = 'var(--warn)'; return; }
      post.disabled = true;
      dpApi('POST', '/api/reviews', {item: st.key, stars: stars, body: (ta ? ta.value : '').trim()}).then(function(r){
        post.disabled = false;
        if(!r.ok){ status.textContent = (r.data && r.data.error) || 'Could not post it.'; status.style.color = 'var(--warn)'; return; }
        delete st.draftStars; delete st.draftText;
        if(!dpProg.once['review:' + st.key]) dpStat('reviews');
        dpAwardXp(5, 'Reviewed ' + (st.title || 'a source'), 'review:' + st.key);
        dpFetchReviews();
      });
    });
  }
  // One delegated handler for everything inside the reviews modal.
  document.addEventListener('click', function(e){
    var st = dpRevState;
    if(!st || !e.target.closest('#revModal')) return;
    var t0;
    if((t0 = e.target.closest('[data-vote]'))){
      var item = t0.closest('.rev-item'), rid = parseInt(item.getAttribute('data-rid'), 10);
      var rev = st.data.reviews.filter(function(x){ return x.id === rid; })[0];
      if(!rev) return;
      var v = parseInt(t0.getAttribute('data-vote'), 10);
      var next = rev.myVote === v ? 0 : v;
      dpApi('POST', '/api/reviews/' + rid + '/vote', {value: next}).then(function(r){
        if(!r.ok){ dpToast('<span>' + dpEsc((r.data && r.data.error) || 'Could not vote.') + '</span>'); return; }
        rev.up = r.data.up; rev.down = r.data.down; rev.myVote = r.data.myVote;
        dpPaintReviews();
      });
      return;
    }
    if(e.target.closest('[data-reply-open]')){ st.openReply = parseInt(e.target.closest('.rev-item').getAttribute('data-rid'), 10); dpPaintReviews(); var rt = document.getElementById('revReplyText'); if(rt) rt.focus(); return; }
    if(e.target.closest('[data-reply-cancel]')){ st.openReply = null; dpPaintReviews(); return; }
    if((t0 = e.target.closest('[data-reply-send]'))){
      var txt = (document.getElementById('revReplyText') || {}).value || '';
      if(!txt.trim()) return;
      t0.disabled = true;
      dpApi('POST', '/api/reviews/' + t0.getAttribute('data-reply-send') + '/replies', {body: txt.trim()}).then(function(r){
        if(!r.ok){ t0.disabled = false; dpToast('<span>' + dpEsc((r.data && r.data.error) || 'Could not reply.') + '</span>'); return; }
        st.openReply = null; dpFetchReviews();
      });
      return;
    }
    if((t0 = e.target.closest('[data-rev-del]'))){
      if(!window.confirm('Delete this review? Its likes and replies go with it.')) return;
      dpApi('DELETE', '/api/reviews/' + t0.getAttribute('data-rev-del')).then(function(r){ if(r.ok){ delete st.draftStars; delete st.draftText; dpFetchReviews(); } });
      return;
    }
    if((t0 = e.target.closest('[data-reply-del]'))){
      dpApi('DELETE', '/api/replies/' + t0.getAttribute('data-reply-del')).then(function(r){ if(r.ok) dpFetchReviews(); });
      return;
    }
  });

  // Reviews written in this browser before accounts existed go up once, after the first sign-in.
  function dpUploadLocalReviews(){
    if(!dpMe) return;
    var flag = 'fn-reviews-uploaded-' + String(dpMe.username).replace(/[^A-Za-z0-9-]/g, '').slice(0, 30);
    try { if(localStorage.getItem(flag)) return; localStorage.setItem(flag, '1'); } catch(e){ return; }
    var local = dpLoad(REVIEWS_KEY, {}) || {};
    var jobs = [];
    Object.keys(local).forEach(function(k){
      var rv = local[k];
      if(!rv || !(rv.stars >= 1)) return;
      var row = bookmarkRows.filter(function(r){ return dpRowKey(r) === k; })[0];
      var item = row ? dpItemKey(row.resource) : dpItemKey(k);
      if(!item) return;
      var text = [rv.helped, rv.learned].filter(function(x){ return x && String(x).trim(); }).join('\n\n');
      jobs.push({item: item, stars: rv.stars, body: text.slice(0, 1000)});
    });
    var chain = Promise.resolve(), n = 0;
    jobs.forEach(function(j){ chain = chain.then(function(){ return dpApi('POST', '/api/reviews', j).then(function(r){ if(r.ok) n++; }); }); });
    chain.then(function(){ if(n){ dpToast('<span>' + n + ' of your reviews are now public on your profile</span>', 3600); dpLoadReviewSummary(); } });
  }

  // ----- someone's profile: /u/<username> -----
  var dpViewUser = null;
  function dpOpenUser(name){
    if(!name) return;
    if(dpMe && String(name).toLowerCase() === String(dpMe.username).toLowerCase()){ dpCloseModal(); dpGo('profile'); return; }
    dpViewUser = name;
    dpCloseModal();
    closeAllNavDropdowns();
    goToPage('user');
  }
  document.addEventListener('click', function(e){
    var a = e.target.closest('[data-user]');
    if(!a) return;
    if(e.metaKey || e.ctrlKey || e.shiftKey || e.button > 0) return;
    e.preventDefault();
    dpOpenUser(a.getAttribute('data-user'));
  });
  var DP_REL_BTN = {
    none: ['Add friend', 'btn-grad', 'add'], pending_out: ['Request sent', '', 'cancel'], pending_in: ['Accept request', 'btn-grad', 'add'],
    friends: ['Friends', 'is-on', 'remove'], guest: ['Sign in to add friend', 'btn-grad', 'signin']
  };
  function dpRelButton(rel, username){
    var b = DP_REL_BTN[rel]; if(!b) return '';
    var icon = rel === 'friends' ? DP_ICONS.check : rel === 'pending_out' ? DP_ICONS.clock : DP_ICONS.userPlus;
    return '<button type="button" class="btn ' + b[1] + '" data-friend-act="' + b[2] + '" data-friend-user="' + escapeAttr(username) + '">' + icon + '<span>' + b[0] + '</span></button>' +
      (rel === 'pending_in' ? '<button type="button" class="btn btn-ghost" data-friend-act="remove" data-friend-user="' + escapeAttr(username) + '">Decline</button>' : '');
  }
  document.addEventListener('click', function(e){
    var b = e.target.closest('[data-friend-act]');
    if(!b) return;
    e.preventDefault();
    var act = b.getAttribute('data-friend-act'), who = b.getAttribute('data-friend-user');
    if(act === 'signin'){ dpOpenSignIn('Sign in to add friends and see what they are learning.'); return; }
    if(act === 'remove' && b.classList.contains('is-on') && !window.confirm('Remove ' + who + ' from your friends?')) return;
    b.disabled = true;
    dpApi(act === 'add' ? 'POST' : 'DELETE', '/api/friends/' + encodeURIComponent(who), {}).then(function(r){
      b.disabled = false;
      if(!r.ok){ dpToast('<span>' + dpEsc((r.data && r.data.error) || 'Could not do that.') + '</span>'); return; }
      var rel = r.data.relation;
      dpToast('<span>' + (rel === 'friends' ? 'You and ' + dpEsc(who) + ' are now friends' : rel === 'pending_out' ? 'Friend request sent to ' + dpEsc(who) : 'Done') + '</span>');
      if(dpCurrentPage === 'user') dpRenderUser();
      if(dpCurrentPage === 'profile') dpRenderFriendsPanel();
    });
  });

  function dpSummaryCards(s){
    s = s || {};
    var card = function(icon, label, value, sub){ return '<div class="stat-card"><div class="stat-label">' + icon + dpEsc(label) + '</div><div class="stat-value">' + value + '</div><div class="stat-sub">' + sub + '</div></div>'; };
    return card(DP_ICONS.bolt, 'Level ' + (s.level || 1), (s.xp || 0) + ' XP', dpEsc(DP_LEVEL_NAMES[Math.min((s.level || 1) - 1, DP_LEVEL_NAMES.length - 1)])) +
      card(DP_ICONS.flame, 'Streak', (s.streak || 0) + ' days', 'Best: ' + (s.bestStreak || 0)) +
      card(DP_ICONS.book, 'Docs read', s.docsRead || 0, 'chapters') +
      card(DP_ICONS.play, 'Videos', s.videosWatched || 0, 'watched') +
      card(DP_ICONS.course, 'Courses', s.coursesFinished || 0, 'Udemy courses finished') +
      card(DP_ICONS.test, 'Tests', s.testsPassed || 0, 'passed · ' + (s.examsTaken || 0) + ' exams, best ' + (s.bestExam || 0) + '%');
  }
  function dpReviewCardsHtml(reviews, emptyText){
    if(!reviews || !reviews.length) return '<p class="stat-sub">' + dpEsc(emptyText) + '</p>';
    return '<div class="my-reviews">' + reviews.map(function(r){
      var row = dpRowByItem(r.item);
      var kind = row ? dpKindOf(row) : (r.item.indexOf('udemy:') === 0 ? 'udemy' : r.item.indexOf('gh:') === 0 ? 'github' : 'youtube');
      var vid = r.item.indexOf('yt:') === 0 ? r.item.slice(3) : null;
      var title = row ? (row.title || row.resource) : r.item.replace(/^\w+:/, '');
      var thumb = vid ? '<img loading="lazy" alt="" src="https://i.ytimg.com/vi/' + vid + '/mqdefault.jpg" onerror="this.remove()">' : (kind === 'udemy' && row ? dpUdemyArtMini(row) : '');
      return '<button type="button" class="my-review" data-open-reviews="' + escapeAttr(r.item) + '">' +
        '<span class="my-review-thumb kind-' + kind + '">' + thumb + '</span>' +
        '<span class="my-review-text"><b>' + dpEsc(title) + '</b>' + dpStarsRow(r.stars) + (r.body ? '<span class="my-review-body">' + dpEsc(r.body) + '</span>' : '') +
        '<small>' + dpRelTime(r.updated_at || r.created_at) + ' · ' + DP_ICONS.thumbUp + ' ' + (r.up || 0) + ' · ' + (r.replies || 0) + ' repl' + ((r.replies || 0) === 1 ? 'y' : 'ies') + '</small></span></button>';
    }).join('') + '</div>';
  }
  document.addEventListener('click', function(e){
    var b = e.target.closest('[data-open-reviews]');
    if(!b) return;
    e.preventDefault();
    var key = b.getAttribute('data-open-reviews');
    var row = dpRowByItem(key);
    dpOpenReviews(key, row ? row.title : key, row ? row.creator : '');
  });
  function dpPeopleHtml(list, empty){
    if(!list || !list.length) return '<p class="stat-sub">' + dpEsc(empty) + '</p>';
    return '<div class="people">' + list.map(function(u){
      var s = u.summary || {};
      return dpUserLink(u, '<span class="person">' + dpUserAvatarHtml(u, 'avatar-md') + '<span><b>' + dpEsc(u.name || u.username) + '</b><small>@' + dpEsc(u.username) + ' · Level ' + (s.level || 1) + ' · ' + (s.xp || 0) + ' XP</small></span></span>');
    }).join('') + '</div>';
  }

  function dpRenderUser(){
    var box = document.getElementById('userPage');
    if(!box) return;
    var name = dpViewUser;
    if(!name){ box.innerHTML = '<div class="panel"><p>No profile picked.</p></div>'; return; }
    box.innerHTML = '<div class="profile-hero"><div class="profile-banner skeleton"></div><div class="profile-body"><span class="avatar avatar-xl skeleton"></span><div class="profile-ident"><h1>@' + dpEsc(name) + '</h1><div class="handle">Loading…</div></div></div></div>';
    document.title = name + ' · DevOps';
    dpApi('GET', '/api/users/' + encodeURIComponent(name)).then(function(r){
      if(dpViewUser !== name || dpCurrentPage !== 'user') return;
      if(!r.ok){
        box.innerHTML = '<div class="panel user-missing">' + DP_ICONS.user + '<h2>' + (r.status === 404 ? 'No one here by that name' : 'Profiles need the server') + '</h2><p>' + dpEsc(r.status === 404 ? 'Check the spelling, or find people from your profile.' : ((r.data && r.data.error) || 'Open study.demee.cc to see profiles.')) + '</p><button type="button" class="btn" data-go="home">Go home</button></div>';
        return;
      }
      var d = r.data, u = d.user;
      var meta = [];
      if(d.canSee){
        if(u.location) meta.push('<span>' + DP_ICONS.pin + dpEsc(u.location) + '</span>');
        if(u.github) meta.push('<a href="https://github.com/' + encodeURIComponent(u.github) + '" target="_blank" rel="noopener noreferrer nofollow">' + DP_ICONS.repo + 'github.com/' + dpEsc(u.github) + '</a>');
        if(u.linkedin) meta.push('<a href="https://www.linkedin.com/in/' + encodeURIComponent(u.linkedin) + '" target="_blank" rel="noopener noreferrer nofollow">' + DP_ICONS.link + 'linkedin.com/in/' + dpEsc(u.linkedin) + '</a>');
        if(u.website && /^https?:\/\//i.test(u.website)) meta.push('<a href="' + escapeAttr(u.website) + '" target="_blank" rel="noopener noreferrer nofollow ugc">' + DP_ICONS.link + dpEsc(u.website.replace(/^https?:\/\//i, '').replace(/\/$/, '')) + '</a>');
        if(u.joined) meta.push('<span>' + DP_ICONS.cal + 'Joined ' + new Date(u.joined).toLocaleDateString(undefined, {month: 'short', year: 'numeric'}) + '</span>');
        if(u.lastActive) meta.push('<span>' + DP_ICONS.clock + 'Active ' + dpRelTime(u.lastActive) + '</span>');
      }
      var hero = '<div class="profile-hero"><div class="profile-banner">' + dpBannerSvg(u.banner) + '</div><div class="profile-body">' +
        dpUserAvatarHtml(u, 'avatar-xl') + '<div class="profile-ident"><h1>' + dpEsc(u.name || u.username) + '</h1><div class="handle">@' + dpEsc(u.username) +
        (d.relation === 'friends' ? ' <span class="pill-mini">' + DP_ICONS.check + 'Friends</span>' : '') + (!u.isPublic ? ' <span class="pill-mini">' + DP_ICONS.lock + 'Private</span>' : '') + '</div>' +
        (d.canSee && u.bio ? '<p class="profile-bio">' + dpEsc(u.bio) + '</p>' : '') + (meta.length ? '<div class="profile-meta">' + meta.join('') + '</div>' : '') + '</div>' +
        '<div class="profile-actions">' + dpRelButton(d.relation, u.username) + '</div></div></div>';
      if(!d.canSee){
        box.innerHTML = hero + '<div class="panel user-private">' + DP_ICONS.lock + '<h2>This profile is private</h2><p>' + dpEsc(u.name || u.username) + ' only shares their progress and reviews with friends.' + (d.relation === 'guest' ? ' Sign in to send a friend request.' : '') + '</p></div>';
        return;
      }
      box.innerHTML = hero +
        '<div class="profile-grid six">' + dpSummaryCards(u.summary) + '</div>' +
        '<div class="panel"><h3><span>Reviews</span><small class="stat-sub">' + (d.reviews || []).length + '</small></h3>' + dpReviewCardsHtml(d.reviews, (u.name || u.username) + ' hasn\'t reviewed anything yet.') + '</div>' +
        '<div class="panel"><h3><span>Friends</span><small class="stat-sub">' + (d.friends || []).length + '</small></h3>' + dpPeopleHtml(d.friends, 'No friends to show yet.') + '</div>';
    });
  }

  // ----- your own profile: friends, requests, people search, your reviews, visibility -----
  function dpRenderFriendsPanel(){
    var el = document.getElementById('profileSocial');
    if(!el) return;
    if(!dpAuth.checked){ el.innerHTML = ''; return; }
    if(!dpMe){
      el.innerHTML = dpAuth.available ? '<div class="panel social-cta"><div class="social-cta-art">' + dpBannerSvg('constellation') + '</div><div class="social-cta-text"><h3>Make it yours</h3><p>Sign in with Google or GitHub to save your progress to an account, get a public profile with your reviews, and add friends.</p><button type="button" class="btn btn-grad" data-action="signin">' + DP_ICONS.user + 'Sign in</button></div></div>' : '';
      return;
    }
    el.innerHTML = '<div class="social-grid"><div class="panel"><h3><span>Friends</span><small class="stat-sub" id="friendsCount"></small></h3><div id="friendsBody"><div class="rev-loading"><i></i><i></i><i></i></div></div>' +
      '<div class="people-search"><label for="peopleQ">Find people</label><div class="people-search-row">' + DP_ICONS.search + '<input id="peopleQ" type="search" autocomplete="off" placeholder="Search by username or name"></div><div id="peopleResults"></div></div></div>' +
      '<div class="panel"><h3><span>Your reviews</span><small class="stat-sub" id="myReviewsCount"></small></h3><div id="myReviewsBody"><div class="rev-loading"><i></i><i></i><i></i></div></div></div></div>';
    dpApi('GET', '/api/friends').then(function(r){
      var fb = document.getElementById('friendsBody'); if(!fb) return;
      if(!r.ok){ fb.innerHTML = '<p class="stat-sub">' + dpEsc((r.data && r.data.error) || 'Could not load friends.') + '</p>'; return; }
      var d = r.data;
      document.getElementById('friendsCount').textContent = d.friends.length + (d.friends.length === 1 ? ' friend' : ' friends');
      fb.innerHTML = (d.incoming.length ? '<div class="friend-requests"><h4>Requests</h4>' + d.incoming.map(function(u){
        return '<div class="friend-req">' + dpUserLink(u, dpUserAvatarHtml(u, 'avatar-md') + '<span><b>' + dpEsc(u.name || u.username) + '</b><small>@' + dpEsc(u.username) + '</small></span>') +
          '<span class="friend-req-btns"><button type="button" class="btn btn-sm btn-grad" data-friend-act="add" data-friend-user="' + escapeAttr(u.username) + '">Accept</button><button type="button" class="btn btn-sm btn-ghost" data-friend-act="remove" data-friend-user="' + escapeAttr(u.username) + '">Decline</button></span></div>';
      }).join('') + '</div>' : '') +
        dpPeopleHtml(d.friends, 'No friends yet. Find people below, or open someone\'s profile from a review and add them.') +
        (d.outgoing.length ? '<div class="friend-requests"><h4>Sent</h4>' + d.outgoing.map(function(u){
          return '<div class="friend-req">' + dpUserLink(u, dpUserAvatarHtml(u, 'avatar-sm') + '<span><b>' + dpEsc(u.name || u.username) + '</b></span>') + '<button type="button" class="btn btn-sm btn-ghost" data-friend-act="cancel" data-friend-user="' + escapeAttr(u.username) + '">Cancel</button></div>';
        }).join('') + '</div>' : '');
    });
    dpApi('GET', '/api/users/' + encodeURIComponent(dpMe.username)).then(function(r){
      var mb = document.getElementById('myReviewsBody'); if(!mb) return;
      var list = (r.ok && r.data.reviews) || [];
      document.getElementById('myReviewsCount').textContent = list.length ? list.length + ' public' : '';
      mb.innerHTML = dpReviewCardsHtml(list, 'You haven\'t reviewed anything yet. Open Reviews under any video or course.');
    });
    var q = document.getElementById('peopleQ'), qt = null;
    q.addEventListener('input', function(){
      clearTimeout(qt);
      var v = q.value.trim();
      var out = document.getElementById('peopleResults');
      if(!v){ out.innerHTML = ''; return; }
      qt = setTimeout(function(){
        dpApi('GET', '/api/users?q=' + encodeURIComponent(v)).then(function(r){
          if(q.value.trim() !== v) return;
          var list = ((r.ok && r.data.users) || []).filter(function(u){ return u.username !== dpMe.username; });
          out.innerHTML = dpPeopleHtml(list, 'No public profiles match "' + v + '".');
        });
      }, 250);
    });
  }
