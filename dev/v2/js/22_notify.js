
  // ---------- Notifications ----------
  // The bell only carries news from the site team (sent from the /admin dashboard).
  // Everything personal (XP, level ups, badges, streaks, finished courses, likes and replies)
  // is a short pop-up in the bottom-right corner instead, shown once.
  var NOTIF_KEY = 'fn-notifs-v1';
  var dpLocalNotifs = dpLoad(NOTIF_KEY, null);
  if(!dpLocalNotifs || typeof dpLocalNotifs !== 'object') dpLocalNotifs = {};
  dpLocalNotifs.items = [];                                   // the old in-bell list is gone
  var dpServerNotifs = {items: [], unread: 0};
  var dpNotifTimer = null, dpSocialToasted = {};

  var DP_NOTIF_ICON = {
    friend_request: ['#0EA5E9', DP_ICONS.userPlus], friend_accept: ['#22C55E', DP_ICONS.check],
    review_like: ['#EC4899', DP_ICONS.thumbUp], review_reply: ['#8B5CF6', DP_ICONS.chat], thread_reply: ['#8B5CF6', DP_ICONS.chat],
    level: ['#F59E0B', DP_ICONS.bolt], badge: ['#F59E0B', DP_ICONS.trophy], streak: ['#F97316', DP_ICONS.flame], course: ['#A435F0', DP_ICONS.course]
  };
  var DP_NEWS_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11v2a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/></svg>';

  // A pop-up with a coloured icon, a bold line and an optional second line.
  function dpToastNote(kind, title, sub, ms){
    var ic = DP_NOTIF_ICON[kind] || ['#6366F1', DP_ICONS.bolt];
    dpToast('<span class="toast-icon note" style="--c:' + ic[0] + '">' + ic[1] + '</span><span class="toast-text"><b>' + title + '</b>' + (sub ? '<small>' + sub + '</small>' : '') + '</span>', ms || 3800);
  }
  // Kept for older callers: a personal event is a pop-up now, never a bell item.
  function dpLocalNotify(kind, text){ dpToastNote(kind, dpEsc(text)); }

  // Badges and streak milestones: a pop-up the first time each one shows up.
  function dpCheckMilestones(){
    if(typeof dpSyncSettling !== 'undefined' && dpSyncSettling) return;
    var earned = dpBadges().filter(function(b){ return b.ok; });
    var streak = dpStreak();
    // First run (or a new set of badges): what you already have is marked as seen, quietly.
    if(!dpLocalNotifs.seen || dpLocalNotifs.seenV !== 2){
      dpLocalNotifs.seen = dpLocalNotifs.seen || {};
      dpLocalNotifs.seenV = 2;
      earned.forEach(function(b){ dpLocalNotifs.seen['badge:' + b.id] = 1; });
      [3, 7, 14, 30, 60, 100, 365].forEach(function(n){ if(streak >= n) dpLocalNotifs.seen['streak:' + n] = 1; });
      dpSave(NOTIF_KEY, dpLocalNotifs);
      return;
    }
    var fresh = [];
    earned.forEach(function(b){
      if(dpLocalNotifs.seen['badge:' + b.id]) return;
      dpLocalNotifs.seen['badge:' + b.id] = 1;
      fresh.push(b);
    });
    [3, 7, 14, 30, 60, 100, 365].forEach(function(n){
      if(streak >= n && !dpLocalNotifs.seen['streak:' + n]){ dpLocalNotifs.seen['streak:' + n] = 1; dpToastNote('streak', n + '-day streak!', 'Keep it going.'); }
    });
    if(fresh.length){
      dpSave(NOTIF_KEY, dpLocalNotifs);
      if(fresh.length === 1) dpToastNote('badge', 'Achievement unlocked: ' + dpEsc(fresh[0].name), dpEsc(fresh[0].desc), 4200);
      else dpToastNote('badge', fresh.length + ' achievements unlocked', dpEsc(fresh.map(function(b){ return b.name; }).join(', ')), 4200);
    } else dpSave(NOTIF_KEY, dpLocalNotifs);
  }
  (function(){
    var award = dpAwardXp;
    dpAwardXp = function(amount, why, onceKey, quiet){
      var got = award(amount, why, onceKey, quiet);
      if(got) dpCheckMilestones();
      return got;
    };
  })();

  // ---------- server: news for the bell, social events for pop-ups ----------
  function dpLoadNotifs(){
    if(!dpMe) return Promise.resolve();
    return dpApi('GET', '/api/notifications').then(function(r){
      if(!r.ok || !r.data) return;
      dpServerNotifs = {items: Array.isArray(r.data.items) ? r.data.items : [], unread: r.data.unread || 0};
      dpPaintNotifBadge();
      if(dpNotifOpen()) dpPaintNotifPanel();
      dpToastSocial(Array.isArray(r.data.social) ? r.data.social : []);
    });
  }
  function dpSocialLine(n){
    var who = n.actor ? '<b>' + dpEsc(n.actor.username) + '</b>' : 'Someone';
    var row = n.item ? dpRowByItem(n.item) : null;
    var what = row ? dpEsc(row.title) : 'a video';
    switch(n.kind){
      case 'friend_request': return [who + ' sent you a friend request', 'Open their profile to accept.'];
      case 'friend_accept': return [who + ' accepted your friend request', ''];
      case 'review_like': return [who + ' liked your review', what];
      case 'review_reply': return [who + ' replied to your review', n.body ? '“' + dpEsc(n.body.slice(0, 90)) + '”' : what];
      case 'thread_reply': return [who + ' also replied', n.body ? '“' + dpEsc(n.body.slice(0, 90)) + '”' : what];
      default: return null;
    }
  }
  function dpToastSocial(list){
    var ids = [], show = [];
    list.forEach(function(n){
      if(dpSocialToasted[n.id]) return;
      dpSocialToasted[n.id] = 1; ids.push(n.id);
      if(n.kind !== 'welcome' && dpSocialLine(n)) show.push(n);
    });
    if(!ids.length) return;
    dpApi('POST', '/api/notifications', {ids: ids});
    if(!show.length) return;
    if(show.length === 1){ var t = dpSocialLine(show[0]); dpToastNote(show[0].kind, t[0], t[1], 4200); return; }
    var likes = show.filter(function(n){ return n.kind === 'review_like'; }).length, rest = show.length - likes;
    dpToastNote(rest ? 'review_reply' : 'review_like', show.length + ' new things on your reviews and profile',
      [likes ? likes + ' like' + (likes === 1 ? '' : 's') : '', rest ? rest + ' repl' + (rest === 1 ? 'y' : 'ies') + ' or friend update' + (rest === 1 ? '' : 's') : ''].filter(Boolean).join(' · '), 4200);
  }

  function dpUnreadCount(){ return (dpServerNotifs.items || []).filter(function(n){ return !n.read; }).length; }
  function dpPaintNotifBadge(){
    var wrap = document.getElementById('notifWrap');
    if(!wrap) return;
    wrap.hidden = !dpMe;
    var n = dpUnreadCount(), c = document.getElementById('notifCount');
    if(c){ c.hidden = !n; c.textContent = n > 9 ? '9+' : String(n); }
    var btn = document.getElementById('notifBtn');
    if(btn) btn.setAttribute('aria-label', n ? n + ' unread news' : 'News');
  }
  function dpNotifOpen(){ var p = document.getElementById('notifPanel'); return p && !p.hidden; }
  function dpNewsLinkLabel(link){ return /^https:/.test(link) ? 'Open link' : 'Take a look'; }
  function dpPaintNotifPanel(){
    var p = document.getElementById('notifPanel');
    if(!p) return;
    var all = dpServerNotifs.items || [], unread = all.filter(function(n){ return !n.read; }).length;
    p.innerHTML = '<div class="notif-head"><b>News</b>' + (unread ? '<button type="button" class="linkish" id="notifReadAll">Mark all as read</button>' : '') + '</div>' +
      '<div class="notif-list">' + (all.length ? all.map(function(n){
        return '<div class="notif-item news' + (n.read ? '' : ' unread') + '" data-notif-id="' + escapeAttr(String(n.id)) + '"' + (n.link ? ' role="button" tabindex="0"' : '') + '>' +
          '<span class="notif-pic"><span class="notif-icon news-ic">' + DP_NEWS_ICON + '</span></span>' +
          '<span class="notif-text"><b class="news-title">' + dpEsc(n.title) + '</b>' + (n.body ? '<span class="news-body">' + dpEsc(n.body) + '</span>' : '') +
          '<small>' + dpRelTime(n.created) + (n.link ? ' · <span class="news-go">' + dpNewsLinkLabel(n.link) + ' →</span>' : '') + '</small></span>' +
          (n.read ? '' : '<i class="notif-dot"></i>') + '</div>';
      }).join('') : '<div class="notif-empty">' + DP_NEWS_ICON + '<b>No news yet</b><small>Announcements from the DevOps practice team show up here.</small></div>') + '</div>';
  }
  function dpNotifMarkRead(ids){
    var changed = [];
    (dpServerNotifs.items || []).forEach(function(n){ if(!n.read && (!ids || ids.indexOf(String(n.id)) > -1)){ n.read = true; changed.push(String(n.id)); } });
    if(changed.length) dpApi('POST', '/api/notifications', ids ? {ids: changed} : {});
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
  function dpOpenNewsLink(link){
    if(!link) return;
    if(/^https:\/\//.test(link)){ window.open(link, '_blank', 'noopener'); return; }
    if(typeof dpApplyPath === 'function' && dpApplyPath(link)){ if(DP_ROUTING) try { history.pushState({dp: 1}, '', dpCurrentPath()); } catch(e){} }
    else location.href = link;
  }
  document.addEventListener('click', function(e){
    var t0;
    if(e.target.closest('#notifBtn')){ e.stopPropagation(); dpToggleNotifs(); return; }
    if(!e.target.closest('#notifPanel')){ if(dpNotifOpen() && e.target.isConnected) dpToggleNotifs(false); return; }
    if(e.target.closest('#notifReadAll')){ dpNotifMarkRead(null); dpPaintNotifPanel(); return; }
    if((t0 = e.target.closest('[data-notif-id]'))){
      var id = t0.getAttribute('data-notif-id');
      var n = (dpServerNotifs.items || []).filter(function(x){ return String(x.id) === id; })[0];
      dpNotifMarkRead([id]);
      if(n && n.link){ dpToggleNotifs(false); dpOpenNewsLink(n.link); }
      else dpPaintNotifPanel();
    }
  });
  document.addEventListener('keydown', function(e){
    if(e.key === 'Escape' && dpNotifOpen()) dpToggleNotifs(false);
    if((e.key === 'Enter' || e.key === ' ') && e.target.closest && e.target.closest('#notifPanel [data-notif-id]')){ e.preventDefault(); e.target.click(); }
  });
  function dpStartNotifs(){
    dpCheckMilestones();
    dpPaintNotifBadge();
    if(!dpMe) return;
    dpLoadNotifs();
    clearInterval(dpNotifTimer);
    dpNotifTimer = setInterval(function(){ if(!document.hidden) dpLoadNotifs(); }, 60000);
  }
