
  // ---------- Notifications: the bell in the top bar ----------
  // Social ones come from the server (friend requests, likes, replies, welcome); progress ones
  // (level ups, badges, streaks, finished courses) are made here and kept in fn-notifs-v1.
  var NOTIF_KEY = 'fn-notifs-v1';
  var dpLocalNotifs = dpLoad(NOTIF_KEY, null);
  if(!dpLocalNotifs || typeof dpLocalNotifs !== 'object' || !Array.isArray(dpLocalNotifs.items)) dpLocalNotifs = {items: [], seen: null};
  var dpServerNotifs = {items: [], unread: 0};
  var dpNotifFilter = 'all', dpNotifTimer = null;

  function dpLocalNotify(kind, text, extra){
    dpLocalNotifs.items.unshift({id: 'l' + Date.now() + Math.floor(Math.random() * 1000), kind: kind, text: text, ts: Date.now(), read: false, go: (extra && extra.go) || ''});
    if(dpLocalNotifs.items.length > 60) dpLocalNotifs.items.length = 60;
    dpSave(NOTIF_KEY, dpLocalNotifs);
    dpPaintNotifBadge();
    if(dpNotifOpen()) dpPaintNotifPanel();
  }
  // Badges and streak milestones: notify the first time each one shows up.
  function dpCheckMilestones(){
    var earned = dpBadges().filter(function(b){ return b.ok; });
    var streak = dpStreak();
    if(!dpLocalNotifs.seen){
      dpLocalNotifs.seen = {};
      earned.forEach(function(b){ dpLocalNotifs.seen['badge:' + b.id] = 1; });
      [3, 7, 14, 30, 60, 100, 365].forEach(function(n){ if(streak >= n) dpLocalNotifs.seen['streak:' + n] = 1; });
      dpSave(NOTIF_KEY, dpLocalNotifs);
      return;
    }
    earned.forEach(function(b){
      if(dpLocalNotifs.seen['badge:' + b.id]) return;
      dpLocalNotifs.seen['badge:' + b.id] = 1;
      dpLocalNotify('badge', 'New badge: ' + b.name + ' (' + b.desc + ')', {go: 'profile'});
    });
    [3, 7, 14, 30, 60, 100, 365].forEach(function(n){
      if(streak >= n && !dpLocalNotifs.seen['streak:' + n]){ dpLocalNotifs.seen['streak:' + n] = 1; dpLocalNotify('streak', n + '-day streak! Keep it going.', {go: 'profile'}); }
    });
  }
  (function(){
    var award = dpAwardXp;
    dpAwardXp = function(amount, why, onceKey, quiet){
      var before = dpLevelInfo(dpProg.total).level;
      var got = award(amount, why, onceKey, quiet);
      var after = dpLevelInfo(dpProg.total);
      if(got && after.level > before) dpLocalNotify('level', 'You reached level ' + after.level + ': ' + after.name + '.', {go: 'profile'});
      if(got) dpCheckMilestones();
      return got;
    };
  })();

  function dpLoadNotifs(){
    if(!dpMe) return Promise.resolve();
    return dpApi('GET', '/api/notifications').then(function(r){
      if(r.ok && r.data && Array.isArray(r.data.items)) dpServerNotifs = r.data;
      dpPaintNotifBadge();
      if(dpNotifOpen()) dpPaintNotifPanel();
    });
  }
  function dpAllNotifs(){
    var srv = (dpServerNotifs.items || []).map(function(n){ return {id: n.id, srv: true, kind: n.kind, ts: n.created, read: n.read, actor: n.actor, item: n.item, body: n.body}; });
    return srv.concat(dpLocalNotifs.items.map(function(n){ return {id: n.id, kind: n.kind, ts: n.ts, read: n.read, text: n.text, go: n.go}; }))
      .sort(function(a, b){ return b.ts - a.ts; });
  }
  function dpUnreadCount(){ return dpAllNotifs().filter(function(n){ return !n.read; }).length; }
  function dpPaintNotifBadge(){
    var wrap = document.getElementById('notifWrap');
    if(!wrap) return;
    wrap.hidden = !dpMe;
    var n = dpUnreadCount(), c = document.getElementById('notifCount');
    if(c){ c.hidden = !n; c.textContent = n > 9 ? '9+' : String(n); }
    var btn = document.getElementById('notifBtn');
    if(btn) btn.setAttribute('aria-label', n ? n + ' unread notifications' : 'Notifications');
  }
  function dpNotifOpen(){ var p = document.getElementById('notifPanel'); return p && !p.hidden; }
  var DP_NOTIF_ICON = {
    welcome: ['#6366F1', DP_ICONS.bolt], friend_request: ['#0EA5E9', DP_ICONS.userPlus], friend_accept: ['#22C55E', DP_ICONS.check],
    review_like: ['#EC4899', DP_ICONS.thumbUp], review_reply: ['#8B5CF6', DP_ICONS.chat], thread_reply: ['#8B5CF6', DP_ICONS.chat],
    level: ['#F59E0B', DP_ICONS.bolt], badge: ['#F59E0B', DP_ICONS.trophy], streak: ['#F97316', DP_ICONS.flame], course: ['#A435F0', DP_ICONS.course]
  };
  function dpNotifText(n){
    var who = n.actor ? '<b>' + dpEsc(n.actor.name || n.actor.username) + '</b>' : 'Someone';
    var row = n.item ? dpRowByItem(n.item) : null;
    var what = row ? '<b>' + dpEsc(row.title) + '</b>' : 'a video';
    var quote = n.body ? '<q>' + dpEsc(n.body) + '</q>' : '';
    switch(n.kind){
      case 'welcome': return '<b>Welcome to DevOps practice!</b> Start with the Docs, a video, or try the exam.';
      case 'friend_request': return who + ' sent you a friend request.';
      case 'friend_accept': return who + ' accepted your friend request.';
      case 'review_like': return who + ' liked your review of ' + what + '.';
      case 'review_reply': return who + ' replied to your review of ' + what + '. ' + quote;
      case 'thread_reply': return who + ' also replied on ' + what + '. ' + quote;
      default: return dpEsc(n.text || '');
    }
  }
  function dpPaintNotifPanel(){
    var p = document.getElementById('notifPanel');
    if(!p) return;
    var all = dpAllNotifs();
    var social = {friend_request: 1, friend_accept: 1, review_like: 1, review_reply: 1, thread_reply: 1};
    var list = all.filter(function(n){ return dpNotifFilter === 'all' || (dpNotifFilter === 'social' ? social[n.kind] : !social[n.kind]); });
    p.innerHTML = '<div class="notif-head"><b>Notifications</b>' + (dpUnreadCount() ? '<button type="button" class="linkish" id="notifReadAll">Mark all as read</button>' : '') + '</div>' +
      '<div class="notif-tabs">' + [['all', 'All'], ['social', 'Friends & reviews'], ['progress', 'Progress']].map(function(t){ return '<button type="button" class="' + (dpNotifFilter === t[0] ? 'on' : '') + '" data-notif-filter="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div>' +
      '<div class="notif-list">' + (list.length ? list.map(function(n){
        var ic = DP_NOTIF_ICON[n.kind] || ['#64748B', DP_ICONS.bolt];
        var pic = n.actor ? dpUserAvatarHtml(n.actor, 'avatar-md') + '<span class="notif-kind" style="--c:' + ic[0] + '">' + ic[1] + '</span>' : '<span class="notif-icon" style="--c:' + ic[0] + '">' + ic[1] + '</span>';
        return '<div class="notif-item' + (n.read ? '' : ' unread') + '" data-notif-id="' + escapeAttr(String(n.id)) + '" role="button" tabindex="0">' +
          '<span class="notif-pic">' + pic + '</span><span class="notif-text"><span>' + dpNotifText(n) + '</span><small>' + dpRelTime(n.ts) + '</small>' +
          (n.kind === 'friend_request' && n.actor ? '<span class="notif-actions"><button type="button" class="btn btn-sm btn-grad" data-friend-act="add" data-friend-user="' + escapeAttr(n.actor.username) + '">Accept</button><button type="button" class="btn btn-sm btn-ghost" data-friend-act="remove" data-friend-user="' + escapeAttr(n.actor.username) + '">Decline</button></span>' : '') +
          '</span>' + (n.read ? '' : '<i class="notif-dot"></i>') + '</div>';
      }).join('') : '<div class="notif-empty">' + DP_ICONS.check + '<b>You\'re all caught up</b><span>Likes, replies, friend requests and your progress show up here.</span></div>') + '</div>';
  }
  function dpNotifMarkRead(ids){
    var srvIds = [], changed = false;
    dpAllNotifs().forEach(function(n){
      if(n.read || (ids && ids.indexOf(String(n.id)) < 0)) return;
      if(n.srv) srvIds.push(n.id);
    });
    dpLocalNotifs.items.forEach(function(n){ if(!n.read && (!ids || ids.indexOf(String(n.id)) > -1)){ n.read = true; changed = true; } });
    (dpServerNotifs.items || []).forEach(function(n){ if(!ids || ids.indexOf(String(n.id)) > -1) n.read = true; });
    if(changed) dpSave(NOTIF_KEY, dpLocalNotifs);
    if(srvIds.length) dpApi('POST', '/api/notifications', ids ? {ids: srvIds} : {});
    dpPaintNotifBadge();
  }
  function dpToggleNotifs(open){
    var p = document.getElementById('notifPanel'), b = document.getElementById('notifBtn');
    if(!p) return;
    if(open === undefined) open = p.hidden;
    p.hidden = !open;
    if(b) b.setAttribute('aria-expanded', open ? 'true' : 'false');
    if(open){ closeAllNavDropdowns(); dpCloseProfileMenu(); dpPaintNotifPanel(); dpLoadNotifs(); }
  }
  document.addEventListener('click', function(e){
    var t0;
    if(e.target.closest('#notifBtn')){ e.stopPropagation(); dpToggleNotifs(); return; }
    if(!e.target.closest('#notifPanel')){ if(dpNotifOpen()) dpToggleNotifs(false); return; }
    if((t0 = e.target.closest('[data-notif-filter]'))){ dpNotifFilter = t0.getAttribute('data-notif-filter'); dpPaintNotifPanel(); return; }
    if(e.target.closest('#notifReadAll')){ dpNotifMarkRead(null); dpPaintNotifPanel(); return; }
    if(e.target.closest('[data-friend-act]')){ setTimeout(dpLoadNotifs, 900); return; }
    if((t0 = e.target.closest('[data-notif-id]'))){
      var id = t0.getAttribute('data-notif-id');
      var n = dpAllNotifs().filter(function(x){ return String(x.id) === id; })[0];
      dpNotifMarkRead([id]);
      dpToggleNotifs(false);
      if(!n) return;
      if(n.item && /review|thread/.test(n.kind)){ var row = dpRowByItem(n.item); dpOpenReviews(n.item, row ? row.title : n.item, row ? row.creator : ''); }
      else if(n.actor && /friend/.test(n.kind)) dpOpenUser(n.actor.username);
      else if(n.go) dpGo(n.go);
    }
  });
  document.addEventListener('keydown', function(e){ if(e.key === 'Escape' && dpNotifOpen()) dpToggleNotifs(false); });
  function dpStartNotifs(){
    dpCheckMilestones();
    dpPaintNotifBadge();
    if(!dpMe) return;
    dpLoadNotifs();
    clearInterval(dpNotifTimer);
    dpNotifTimer = setInterval(function(){ if(!document.hidden) dpLoadNotifs(); }, 60000);
  }
