
  // ---------- Owner dashboard (/admin) ----------
  // Only for emails in ADMIN_EMAILS (the server checks every request; the page just hides the menu item).
  // Data comes from GET /api/admin/overview; messages and reviews can be handled right here.
  var dpAdm = {data: null, loading: false, err: '', range: 30, mode: 'new', q: '', sort: 'joined', shown: 25, fbTab: 'open', revShown: 8, confirm: '', confirmTimer: null, news: null, newsReady: true, sending: false};
  var DP_ADM_DAY = 86400000;
  var DP_ADM_PROVIDERS = {google: ['Google', '#6366F1'], github: ['GitHub', '#64748B'], dev: ['Test login', '#14B8A6']};
  var DP_ADM_TOPICS = {bug: 'Bug', question: 'Question', feedback: 'Idea', account: 'Account', content: 'Content', other: 'Other'};

  function dpAdmChrome(me){
    var m = document.getElementById('menuAdmin');
    if(m) m.hidden = !(me && me.admin);
  }
  dpWhenMe(dpAdmChrome);

  function dpAdmNum(n){ n = Number(n) || 0; try { return n.toLocaleString(); } catch(e){ return String(n); } }
  function dpAdmDate(ts, withTime){
    if(!ts) return '';
    try { return new Date(ts).toLocaleString(undefined, withTime ? {month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit'} : {month: 'short', day: 'numeric', year: 'numeric'}); } catch(e){ return ''; }
  }
  function dpAdmDayStart(daysAgo){ var d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (daysAgo || 0)); return d.getTime(); }
  function dpAdmCount(list, from, to){ var n = 0; for(var i = 0; i < list.length; i++) if(list[i] >= from && list[i] < to) n++; return n; }
  function dpAdmNice(max){
    if(max <= 4) return 4;
    var step = max / 4, p = Math.pow(10, Math.floor(Math.log(step) / Math.LN10)), f = step / p;
    return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p * 4;
  }
  function dpAdmEl(id){ return document.getElementById(id); }

  function dpRenderAdmin(){
    var root = dpAdmEl('admRoot');
    if(!root) return;
    if(!dpAuth.available && dpAuth.checked){ dpAdmMessage('The dashboard works on study.demee.cc, where accounts are switched on.'); return; }
    if(!dpAuth.checked){ root.innerHTML = '<div class="adm-loading"><span class="adm-spin"></span>Loading…</div>'; }
    dpWhenMe(function(me){
      if(dpCurrentPage !== 'admin') return;
      if(!me || !me.admin){ dpAdmMessage('This page is only for site admins.'); return; }
      if(!dpAdm.data && !dpAdm.loading) dpAdmLoad();
      else { dpAdmPaint(); if(dpAdm.data && Date.now() - dpAdm.data.loadedAt > 60000) dpAdmLoad(true); }
    });
  }
  function dpAdmMessage(text){
    var root = dpAdmEl('admRoot'); if(!root) return;
    var ex = dpAdmEl('admExport'); if(ex) ex.hidden = true;
    var rf = dpAdmEl('admRefresh'); if(rf) rf.hidden = true;
    root.innerHTML = '<div class="panel adm-denied"><span class="adm-lock"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg></span>' +
      '<b>' + dpEsc(text) + '</b><button type="button" class="btn btn-sm" data-go="home">Go to Home</button></div>';
  }
  function dpAdmLoad(quiet){
    if(dpAdm.loading) return;
    dpAdm.loading = true;
    var rf = dpAdmEl('admRefresh');
    if(rf){ rf.hidden = false; rf.classList.add('spinning'); rf.disabled = true; }
    if(!dpAdm.data && !quiet){ var root = dpAdmEl('admRoot'); if(root) root.innerHTML = '<div class="adm-loading"><span class="adm-spin"></span>Loading the numbers…</div>'; }
    dpApi('GET', '/api/admin/overview').then(function(r){
      dpAdm.loading = false;
      if(rf){ rf.classList.remove('spinning'); rf.disabled = false; }
      if(r.status === 401 || r.status === 403){ dpAdm.data = null; dpAdmMessage('This page is only for site admins.'); return; }
      if(!r.ok){
        dpAdm.err = (r.data && r.data.error) || 'Couldn\'t load the dashboard.';
        if(dpAdm.data){ if(!quiet) dpToast('<span>' + dpEsc(dpAdm.err) + '</span>'); return; }
        dpAdmMessage(dpAdm.err);
        var rf2 = dpAdmEl('admRefresh'); if(rf2) rf2.hidden = false;
        return;
      }
      dpAdm.err = '';
      dpAdm.data = r.data;
      dpAdm.data.loadedAt = Date.now();
      dpAdmLoadNews();
      if(dpCurrentPage === 'admin') dpAdmPaint();
    });
  }

  // ---------- painting ----------
  function dpAdmPaint(){
    var root = dpAdmEl('admRoot'), d = dpAdm.data;
    if(!root || !d) return;
    var ex = dpAdmEl('admExport'); if(ex) ex.hidden = !d.users.length;
    if(!dpAdmEl('admKpis')){
      root.innerHTML =
        '<div class="adm-kpis" id="admKpis"></div>' +
        '<div class="adm-row adm-row-chart">' +
          '<div class="panel adm-chart-panel"><div class="adm-panel-head"><h3>Sign-ups</h3><div class="adm-toggles">' +
            '<div class="adm-seg" id="admMode" role="group" aria-label="Chart type"><button type="button" data-adm-mode="new">New</button><button type="button" data-adm-mode="total">Total</button></div>' +
            '<div class="adm-seg" id="admRange" role="group" aria-label="Time range"><button type="button" data-adm-range="7">7d</button><button type="button" data-adm-range="30">30d</button><button type="button" data-adm-range="90">90d</button><button type="button" data-adm-range="365">1y</button></div>' +
          '</div></div><p class="adm-chart-sum" id="admChartSum"></p><div id="admChart"></div></div>' +
          '<div class="adm-side">' +
            '<div class="panel"><div class="adm-panel-head"><h3>How people sign in</h3></div><div id="admProviders"></div></div>' +
            '<div class="panel"><div class="adm-panel-head"><h3>Last seen</h3></div><div id="admSeen"></div></div>' +
          '</div>' +
        '</div>' +
        '<div class="panel"><div class="adm-panel-head"><h3>Learning across the site</h3><small class="stat-sub" id="admLearnSub"></small></div><div id="admLearn"></div></div>' +
        '<div class="panel adm-users-panel" id="admUsersPanel"><div class="adm-panel-head"><h3>Users <small class="adm-count" id="admUsersCount"></small></h3>' +
          '<div class="adm-toggles"><label class="adm-search"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg><input type="search" id="admUserQ" placeholder="Search name or email" autocomplete="off" aria-label="Search users"></label>' +
          '<div class="adm-seg" id="admSort" role="group" aria-label="Sort users"><button type="button" data-adm-sort="joined">Newest</button><button type="button" data-adm-sort="active">Recently active</button><button type="button" data-adm-sort="xp">Most XP</button></div></div></div>' +
          '<div id="admUsers"></div></div>' +
        '<div class="panel adm-news-panel" id="admNewsPanel"><div class="adm-panel-head"><h3>News for everyone</h3><small class="stat-sub">Shows up in every signed-in user\'s bell</small></div>' +
          '<div class="adm-news-grid"><form class="adm-news-form" id="admNewsForm" novalidate>' +
            '<label class="adm-field"><span>Title</span><input type="text" id="admNewsTitle" maxlength="120" placeholder="New: Kubernetes chapters are live" autocomplete="off"></label>' +
            '<label class="adm-field"><span>Message <em>optional</em></span><textarea id="admNewsBody" maxlength="1000" rows="3" placeholder="A line or two about what changed."></textarea></label>' +
            '<label class="adm-field"><span>Link <em>optional</em></span><input type="text" id="admNewsLink" maxlength="300" placeholder="/docs/kubernetes/1 or https://…" autocomplete="off"></label>' +
            '<div class="adm-news-foot"><span class="sp-status" id="admNewsStatus" role="status"></span><button type="submit" class="btn btn-grad btn-sm" id="admNewsSend">Send to everyone</button></div>' +
          '</form><div class="adm-news-list" id="admNews"></div></div></div>' +
        '<div class="adm-row adm-row-2">' +
          '<div class="panel" id="admInboxPanel"><div class="adm-panel-head"><h3>Support messages</h3><div class="adm-seg" id="admFbTabs" role="group" aria-label="Filter messages"></div></div><div id="admInbox"></div></div>' +
          '<div class="panel"><div class="adm-panel-head"><h3>Latest reviews</h3><small class="stat-sub" id="admRevSub"></small></div><div id="admReviews"></div></div>' +
        '</div>';
      dpAdmEl('admUserQ').value = dpAdm.q;
    }
    dpAdmPaintKpis(); dpAdmPaintChart(); dpAdmPaintProviders(); dpAdmPaintSeen(); dpAdmPaintLearn(); dpAdmPaintUsers(); dpAdmPaintInbox(); dpAdmPaintReviews(); dpAdmPaintNews();
    dpAdmPaintUpdated();
  }
  function dpAdmPaintUpdated(){
    var el = dpAdmEl('admUpdated'), d = dpAdm.data;
    if(el && d) el.textContent = 'Updated ' + dpRelTime(d.loadedAt) + '. Refreshes by itself every minute while this page is open.';
  }
  function dpAdmSeg(id, attr, val){
    var g = dpAdmEl(id); if(!g) return;
    g.querySelectorAll('button').forEach(function(b){ var on = b.getAttribute(attr) === String(val); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
  }
  function dpAdmPaintKpis(){
    var d = dpAdm.data, c = d.counts, t = Date.now(), el = dpAdmEl('admKpis');
    var wk = dpAdmCount(d.joins, t - 7 * DP_ADM_DAY, t + DP_ADM_DAY), prevWk = dpAdmCount(d.joins, t - 14 * DP_ADM_DAY, t - 7 * DP_ADM_DAY);
    var today = dpAdmCount(d.joins, dpAdmDayStart(0), t + DP_ADM_DAY), yest = dpAdmCount(d.joins, dpAdmDayStart(1), dpAdmDayStart(0));
    var act1 = 0, act7 = 0, online = 0;
    d.users.forEach(function(u){ if(u.lastActive > t - DP_ADM_DAY) act1++; if(u.lastActive > t - 7 * DP_ADM_DAY) act7++; if(u.lastActive > t - 10 * 60000) online++; });
    var pct = c.users ? Math.round(act7 / c.users * 100) : 0;
    var spark = dpAdmSpark(14);
    var cards = [
      ['users', 'Total users', dpAdmNum(c.users), '<span class="adm-delta ' + (wk > prevWk ? 'up' : wk < prevWk ? 'down' : 'flat') + '" title="Last week: ' + prevWk + '">+' + wk + ' this week</span>', spark],
      ['new', 'New today', dpAdmNum(today), '<span class="adm-muted">Yesterday: ' + yest + '</span>', ''],
      ['active', 'Active today', dpAdmNum(act1), '<span class="adm-muted">' + (online ? '<i class="adm-live"></i>' + online + ' online now' : 'Nobody online right now') + '</span>', ''],
      ['week', 'Active this week', dpAdmNum(act7), '<span class="adm-muted">' + pct + '% of all users</span>', ''],
      ['inbox', 'Open messages', dpAdmNum(c.openFeedback), '<span class="adm-muted">' + dpAdmNum(c.feedback) + ' received in total</span>', ''],
      ['reviews', 'Reviews', dpAdmNum(c.reviews), '<span class="adm-muted">' + (c.reviews ? c.avgStars.toFixed(1) + ' ★ average · ' + c.writtenReviews + ' written' : 'None yet') + '</span>', '']
    ];
    el.innerHTML = cards.map(function(k){
      var tag = k[0] === 'inbox' ? 'button type="button" data-adm-jump="admInboxPanel"' : k[0] === 'users' || k[0] === 'week' ? 'button type="button" data-adm-jump="admUsersPanel"' : 'div';
      return '<' + tag + ' class="adm-kpi adm-kpi-' + k[0] + (k[0] === 'inbox' && c.openFeedback ? ' hot' : '') + '"><small>' + k[1] + '</small><b>' + k[2] + '</b>' + k[3] + k[4] + '</' + tag.split(' ')[0] + '>';
    }).join('');
  }
  // Tiny 14-day sign-up line for the "Total users" card.
  function dpAdmSpark(days){
    var d = dpAdm.data, pts = [], max = 1;
    for(var i = days - 1; i >= 0; i--){ var n = dpAdmCount(d.joins, dpAdmDayStart(i), dpAdmDayStart(i - 1)); pts.push(n); if(n > max) max = n; }
    var w = 100, h = 28, step = w / (days - 1);
    var line = pts.map(function(n, i){ return (i ? 'L' : 'M') + (i * step).toFixed(1) + ' ' + (h - 2 - n / max * (h - 4)).toFixed(1); }).join(' ');
    return '<svg class="adm-spark" viewBox="0 0 100 28" preserveAspectRatio="none" aria-hidden="true"><path d="' + line + ' L100 28 L0 28 Z" class="a"/><path d="' + line + '" class="l"/></svg>';
  }

  // Sign-ups over time: bars for new accounts, an area for the running total.
  function dpAdmBuckets(){
    var d = dpAdm.data, range = dpAdm.range, out = [], total = d.counts.users;
    var weekly = range > 90, n = weekly ? 52 : range;
    for(var i = n - 1; i >= 0; i--){
      var from = weekly ? dpAdmDayStart(i * 7 + 6) : dpAdmDayStart(i), to = weekly ? dpAdmDayStart(i * 7 - 1) : dpAdmDayStart(i - 1);
      var label = new Date(from).toLocaleDateString(undefined, {month: 'short', day: 'numeric'});
      out.push({from: from, to: to, label: weekly ? 'Week of ' + label : label, short: label, n: dpAdmCount(d.joins, from, to), total: total - dpAdmCount(d.joins, to, Date.now() + DP_ADM_DAY)});
    }
    return out;
  }
  function dpAdmPaintChart(){
    dpAdmSeg('admMode', 'data-adm-mode', dpAdm.mode);
    dpAdmSeg('admRange', 'data-adm-range', dpAdm.range);
    var b = dpAdmBuckets(), total = dpAdm.mode === 'total';
    var sum = b.reduce(function(s, x){ return s + x.n; }, 0);
    var rangeTxt = dpAdm.range === 365 ? 'the last year' : 'the last ' + dpAdm.range + ' days';
    dpAdmEl('admChartSum').innerHTML = total
      ? '<b>' + dpAdmNum(b[b.length - 1].total) + '</b> users now, up from ' + dpAdmNum(b[0].total - b[0].n) + ' at the start of ' + rangeTxt + '.'
      : '<b>' + dpAdmNum(sum) + '</b> new account' + (sum === 1 ? '' : 's') + ' in ' + rangeTxt + '.';
    var max = dpAdmNice(Math.max.apply(null, b.map(function(x){ return total ? x.total : x.n; })) || 1);
    var cols = b.map(function(x, i){
      var v = total ? x.total : x.n;
      var tip = x.label + ' · ' + (total ? dpAdmNum(x.total) + ' users' : x.n + ' sign-up' + (x.n === 1 ? '' : 's'));
      return '<div class="adm-col' + (i === b.length - 1 ? ' last' : '') + '" data-tip="' + escapeAttr(tip) + '">' + (total ? '' : '<b style="height:' + (v / max * 100).toFixed(2) + '%"></b>') + '</div>';
    }).join('');
    var area = '';
    if(total){
      var W = b.length, pts = b.map(function(x, i){ return (i + 0.5) + ' ' + (100 - x.total / max * 100).toFixed(2); });
      area = '<svg class="adm-area" viewBox="0 0 ' + W + ' 100" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="admAreaG" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="var(--g2)" stop-opacity=".35"/><stop offset="1" stop-color="var(--g2)" stop-opacity="0"/></linearGradient></defs>' +
        '<path d="M' + pts.join(' L') + ' L' + (W - 0.5) + ' 100 L0.5 100 Z" fill="url(#admAreaG)"/><path d="M' + pts.join(' L') + '" class="adm-line"/></svg>';
    }
    var every = Math.ceil(b.length / 7), xl = '';
    b.forEach(function(x, i){ if((b.length - 1 - i) % every === 0) xl += '<span style="left:' + ((i + 0.5) / b.length * 100).toFixed(2) + '%">' + dpEsc(x.short) + '</span>'; });
    dpAdmEl('admChart').innerHTML =
      '<div class="adm-chart' + (total ? ' is-total' : '') + '">' +
        '<div class="adm-yaxis"><span>' + dpAdmNum(max) + '</span><span>' + dpAdmNum(max * 3 / 4) + '</span><span>' + dpAdmNum(max / 2) + '</span><span>' + dpAdmNum(max / 4) + '</span><span>0</span></div>' +
        '<div class="adm-plot"><div class="adm-grid"><i></i><i></i><i></i><i></i><i></i></div>' + area + '<div class="adm-cols">' + cols + '</div><div class="adm-tip" id="admTip" hidden></div></div>' +
        '<div class="adm-xaxis">' + xl + '</div>' +
      '</div>';
  }
  function dpAdmPaintProviders(){
    var p = dpAdm.data.providers || {}, keys = Object.keys(p).sort(function(a, b){ return p[b] - p[a]; }), sum = 0;
    keys.forEach(function(k){ sum += p[k]; });
    var el = dpAdmEl('admProviders');
    if(!sum){ el.innerHTML = '<p class="adm-empty">No sign-ins yet.</p>'; return; }
    var C = 2 * Math.PI * 40, off = 0, arcs = '';
    keys.forEach(function(k){
      var len = p[k] / sum * C, col = (DP_ADM_PROVIDERS[k] || [k, '#F59E0B'])[1];
      arcs += '<circle cx="50" cy="50" r="40" fill="none" stroke="' + col + '" stroke-width="14" stroke-dasharray="' + Math.max(0, len - (keys.length > 1 ? 1.5 : 0)).toFixed(2) + ' ' + C.toFixed(2) + '" stroke-dashoffset="' + (-off).toFixed(2) + '"/>';
      off += len;
    });
    el.innerHTML = '<div class="adm-donut"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="40" fill="none" stroke="var(--line)" stroke-width="14"/><g transform="rotate(-90 50 50)">' + arcs + '</g></svg>' +
      '<div class="adm-donut-mid"><b>' + dpAdmNum(sum) + '</b><small>linked</small></div></div>' +
      '<ul class="adm-legend">' + keys.map(function(k){
        var meta = DP_ADM_PROVIDERS[k] || [k, '#F59E0B'];
        return '<li><i style="background:' + meta[1] + '"></i><span>' + dpEsc(meta[0]) + '</span><b>' + dpAdmNum(p[k]) + '</b><small>' + Math.round(p[k] / sum * 100) + '%</small></li>';
      }).join('') + '</ul>';
  }
  function dpAdmPaintSeen(){
    var t = Date.now(), b = [['Today', 0, '#14B8A6'], ['This week', 0, '#6366F1'], ['This month', 0, '#8B5CF6'], ['Longer ago', 0, '#94A3B8']];
    dpAdm.data.users.forEach(function(u){
      var a = t - (u.lastActive || 0);
      b[a < DP_ADM_DAY ? 0 : a < 7 * DP_ADM_DAY ? 1 : a < 30 * DP_ADM_DAY ? 2 : 3][1]++;
    });
    var sum = b.reduce(function(s, x){ return s + x[1]; }, 0) || 1;
    dpAdmEl('admSeen').innerHTML = '<div class="adm-stack">' + b.map(function(x){ return x[1] ? '<i style="flex:' + x[1] + ';background:' + x[2] + '" title="' + x[0] + ': ' + x[1] + '"></i>' : ''; }).join('') + '</div>' +
      '<ul class="adm-legend adm-legend-2">' + b.map(function(x){ return '<li><i style="background:' + x[2] + '"></i><span>' + x[0] + '</span><b>' + x[1] + '</b><small>' + Math.round(x[1] / sum * 100) + '%</small></li>'; }).join('') + '</ul>';
  }
  function dpAdmPaintLearn(){
    var us = dpAdm.data.users, tot = {xp: 0, videosWatched: 0, docsRead: 0, testsPassed: 0, examsTaken: 0, coursesFinished: 0}, learners = 0, levels = {}, maxLv = 1;
    us.forEach(function(u){
      var s = u.summary || {};
      Object.keys(tot).forEach(function(k){ tot[k] += Number(s[k]) || 0; });
      if((Number(s.xp) || 0) > 0) learners++;
      var lv = Math.max(1, Number(s.level) || 1), key = lv >= 10 ? 10 : lv;
      levels[key] = (levels[key] || 0) + 1; if(key > maxLv) maxLv = key;
    });
    dpAdmEl('admLearnSub').textContent = learners + ' of ' + us.length + ' users have earned XP';
    var tiles = [['XP earned', tot.xp, 'bolt'], ['Videos watched', tot.videosWatched, 'play'], ['Docs chapters read', tot.docsRead, 'book'], ['Video tests passed', tot.testsPassed, 'check'], ['Exams taken', tot.examsTaken, 'medal'], ['Courses finished', tot.coursesFinished, 'star']];
    var lvMax = 1; for(var l = 1; l <= maxLv; l++) lvMax = Math.max(lvMax, levels[l] || 0);
    var lvBars = '';
    for(var j = 1; j <= Math.max(maxLv, 5); j++){
      var n = levels[j] || 0;
      lvBars += '<div class="adm-lv" title="' + (j === 10 ? 'Level 10+' : 'Level ' + j) + ': ' + n + ' user' + (n === 1 ? '' : 's') + '"><small>' + n + '</small><span><b style="height:' + (n / lvMax * 100).toFixed(1) + '%"></b></span><em>' + (j === 10 ? '10+' : j) + '</em></div>';
    }
    var top = us.slice().sort(function(a, b){ return (Number(b.summary.xp) || 0) - (Number(a.summary.xp) || 0); }).filter(function(u){ return (Number(u.summary.xp) || 0) > 0; }).slice(0, 5);
    dpAdmEl('admLearn').innerHTML =
      '<div class="adm-tiles">' + tiles.map(function(x){ return '<div class="adm-tile"><span class="adm-tile-ic">' + (DP_ICONS[x[2]] || '') + '</span><b>' + dpAdmNum(x[1]) + '</b><small>' + x[0] + '</small></div>'; }).join('') + '</div>' +
      '<div class="adm-learn-grid">' +
        '<div><h4>Users by level</h4><div class="adm-lvs">' + lvBars + '</div></div>' +
        '<div><h4>Top learners</h4>' + (top.length ? '<ol class="adm-top">' + top.map(function(u, i){
          return '<li><span class="adm-rank r' + (i + 1) + '">' + (i + 1) + '</span>' + dpUserLink(u, dpUserAvatarHtml(u, 'avatar-sm') + '<span class="adm-uname">' + dpEsc(u.username) + '</span>') +
            '<small>Level ' + (Number(u.summary.level) || 1) + '</small><b>' + dpAdmNum(u.summary.xp) + ' XP</b></li>';
        }).join('') + '</ol>' : '<p class="adm-empty">Nobody has earned XP yet.</p>') + '</div>' +
      '</div>';
  }
  function dpAdmFilteredUsers(){
    var q = dpAdm.q.toLowerCase().trim(), list = dpAdm.data.users.filter(function(u){
      return !q || (u.username + ' ' + u.name + ' ' + u.email).toLowerCase().indexOf(q) > -1;
    });
    var key = dpAdm.sort;
    list.sort(function(a, b){
      if(key === 'active') return (b.lastActive || 0) - (a.lastActive || 0);
      if(key === 'xp') return (Number(b.summary.xp) || 0) - (Number(a.summary.xp) || 0);
      return (b.created || 0) - (a.created || 0);
    });
    return list;
  }
  function dpAdmPaintUsers(){
    dpAdmSeg('admSort', 'data-adm-sort', dpAdm.sort);
    var all = dpAdm.data.users, list = dpAdmFilteredUsers(), t = Date.now();
    dpAdmEl('admUsersCount').textContent = dpAdm.q ? list.length + ' of ' + dpAdmNum(dpAdm.data.counts.users) : dpAdmNum(dpAdm.data.counts.users);
    var el = dpAdmEl('admUsers');
    if(!all.length){ el.innerHTML = '<p class="adm-empty">Nobody has signed up yet.</p>'; return; }
    if(!list.length){ el.innerHTML = '<p class="adm-empty">No user matches “' + dpEsc(dpAdm.q) + '”.</p>'; return; }
    var rows = list.slice(0, dpAdm.shown).map(function(u){
      var s = u.summary || {}, fresh = t - u.created < DP_ADM_DAY, online = t - u.lastActive < 10 * 60000;
      var provs = u.providers.map(function(p){ var m = DP_ADM_PROVIDERS[p] || [p, '#F59E0B']; return '<span class="adm-prov" style="--c:' + m[1] + '">' + dpEsc(m[0]) + '</span>'; }).join('');
      return '<tr>' +
        '<td><div class="adm-user">' + dpUserLink(u, dpUserAvatarHtml(u, 'avatar-sm') + (online ? '<i class="adm-live" title="Online now"></i>' : '')) +
          '<div>' + dpUserLink(u, '<b>' + dpEsc(u.username) + '</b>') + (fresh ? '<span class="adm-new">New</span>' : '') + (u.name && u.name !== u.username ? '<small>' + dpEsc(u.name) + '</small>' : '') + '</div></div></td>' +
        '<td class="adm-email">' + (u.email ? '<a href="mailto:' + escapeAttr(u.email) + '">' + dpEsc(u.email) + '</a>' : '<span class="adm-muted">none</span>') + '</td>' +
        '<td title="' + escapeAttr(dpAdmDate(u.created, true)) + '">' + dpEsc(dpAdmDate(u.created)) + '<small>' + dpRelTime(u.created) + '</small></td>' +
        '<td title="' + escapeAttr(dpAdmDate(u.lastActive, true)) + '">' + (online ? '<span class="adm-online">Online now</span>' : dpRelTime(u.lastActive)) + '</td>' +
        '<td><b>Lv ' + (Number(s.level) || 1) + '</b><small>' + dpAdmNum(s.xp || 0) + ' XP' + (s.streak ? ' · ' + s.streak + 'd streak' : '') + '</small></td>' +
        '<td>' + (provs || '<span class="adm-muted">none</span>') + '</td>' +
        '<td class="num">' + (u.reviews || '<span class="adm-muted">0</span>') + '</td>' +
      '</tr>';
    }).join('');
    var more = list.length > dpAdm.shown ? '<button type="button" class="btn btn-sm adm-more" data-adm-more="users">Show ' + Math.min(25, list.length - dpAdm.shown) + ' more</button>' : '';
    var capped = dpAdm.data.counts.users > all.length ? '<p class="adm-note">Showing the newest ' + dpAdmNum(all.length) + ' accounts.</p>' : '';
    el.innerHTML = '<div class="adm-table-wrap"><table class="adm-table"><thead><tr><th>User</th><th>Email</th><th>Joined</th><th>Last active</th><th>Progress</th><th>Signs in with</th><th class="num">Reviews</th></tr></thead><tbody>' + rows + '</tbody></table></div>' + more + capped;
  }
  function dpAdmPaintInbox(){
    var fb = dpAdm.data.feedback, open = fb.filter(function(f){ return !f.handled; }).length;
    var tabs = dpAdmEl('admFbTabs');
    tabs.innerHTML = '<button type="button" data-adm-fb="open">Open' + (open ? ' <i>' + open + '</i>' : '') + '</button><button type="button" data-adm-fb="handled">Done</button><button type="button" data-adm-fb="all">All</button>';
    dpAdmSeg('admFbTabs', 'data-adm-fb', dpAdm.fbTab);
    var list = fb.filter(function(f){ return dpAdm.fbTab === 'all' || (dpAdm.fbTab === 'open' ? !f.handled : f.handled); });
    var el = dpAdmEl('admInbox');
    if(!list.length){
      el.innerHTML = '<div class="adm-empty adm-empty-big">' + DP_ICONS.check + '<span>' + (dpAdm.fbTab === 'open' ? 'Inbox zero. No open messages.' : 'Nothing here yet.') + '</span></div>';
      return;
    }
    el.innerHTML = '<ul class="adm-msgs">' + list.map(function(f){
      var sub = 'Re: your message to DevOps practice';
      var delKey = 'fb' + f.id, confirming = dpAdm.confirm === delKey;
      return '<li class="adm-msg' + (f.handled ? ' done' : '') + '" data-fb-id="' + f.id + '">' +
        '<div class="adm-msg-top"><span class="adm-topic t-' + escapeAttr(f.topic) + '">' + dpEsc(DP_ADM_TOPICS[f.topic] || f.topic) + '</span>' +
          '<span class="adm-from">' + dpEsc(f.email) + (f.username ? ' · ' + dpUserLink({username: f.username}, '@' + dpEsc(f.username)) : ' · <span class="adm-muted">guest</span>') + '</span>' +
          '<time title="' + escapeAttr(dpAdmDate(f.created, true)) + '">' + dpRelTime(f.created) + '</time></div>' +
        '<p class="adm-msg-body">' + dpEsc(f.message) + '</p>' +
        '<div class="adm-msg-foot">' + (f.page ? '<small class="adm-muted" title="Page they were on">' + dpEsc(f.page) + '</small>' : '<span></span>') +
          '<div class="adm-msg-acts">' +
            '<a class="btn btn-xs" href="mailto:' + escapeAttr(f.email) + '?subject=' + encodeURIComponent(sub) + '">Reply</a>' +
            '<button type="button" class="btn btn-xs' + (f.handled ? '' : ' btn-grad') + '" data-adm-handle="' + f.id + '">' + (f.handled ? 'Reopen' : 'Mark done') + '</button>' +
            '<button type="button" class="btn btn-xs adm-del' + (confirming ? ' confirm' : '') + '" data-adm-delfb="' + f.id + '">' + (confirming ? 'Delete for good?' : 'Delete') + '</button>' +
          '</div></div>' +
      '</li>';
    }).join('') + '</ul>';
  }
  function dpAdmPaintReviews(){
    var d = dpAdm.data, rv = d.reviews, el = dpAdmEl('admReviews');
    dpAdmEl('admRevSub').textContent = d.counts.reviews ? d.counts.avgStars.toFixed(1) + ' ★ average from ' + d.counts.reviews : '';
    if(!rv.length){ el.innerHTML = '<p class="adm-empty">No reviews yet.</p>'; return; }
    el.innerHTML = '<ul class="adm-revs">' + rv.slice(0, dpAdm.revShown).map(function(r){
      var row = typeof dpRowByItem === 'function' ? dpRowByItem(r.item) : null, title = row ? (row.title || row.resource) : r.item.replace(/^\w+:/, '');
      var delKey = 'rv' + r.id, confirming = dpAdm.confirm === delKey;
      return '<li class="adm-rev">' + dpUserLink(r.author, dpUserAvatarHtml(r.author, 'avatar-sm')) +
        '<div class="adm-rev-main"><div class="adm-rev-top">' + dpUserLink(r.author, '<b>' + dpEsc(r.author.username) + '</b>') + dpStarsRow(r.stars) + '<time title="' + escapeAttr(dpAdmDate(r.updated, true)) + '">' + dpRelTime(r.updated) + '</time></div>' +
          '<button type="button" class="adm-rev-item" data-adm-openrev="' + escapeAttr(r.item) + '" title="Open the reviews for this">' + dpEsc(title) + '</button>' +
          (String(r.body || '').trim() ? '<p>' + dpEsc(r.body) + '</p>' : '<p class="adm-muted">Stars only</p>') +
          '<div class="adm-rev-foot"><small class="adm-muted">' + r.up + ' like' + (r.up === 1 ? '' : 's') + ' · ' + r.replies + ' repl' + (r.replies === 1 ? 'y' : 'ies') + '</small>' +
          '<button type="button" class="btn btn-xs adm-del' + (confirming ? ' confirm' : '') + '" data-adm-delrev="' + r.id + '">' + (confirming ? 'Delete for good?' : 'Delete') + '</button></div></div>' +
      '</li>';
    }).join('') + '</ul>' + (rv.length > dpAdm.revShown ? '<button type="button" class="btn btn-sm adm-more" data-adm-more="reviews">Show more</button>' : '');
  }

  // ---------- news ----------
  function dpAdmLoadNews(){
    return dpApi('GET', '/api/admin/news').then(function(r){
      if(!r.ok || !r.data) return;
      dpAdm.news = r.data.items || []; dpAdm.newsReady = r.data.ready !== false;
      if(dpCurrentPage === 'admin') dpAdmPaintNews();
    });
  }
  function dpAdmPaintNews(){
    var el = dpAdmEl('admNews'); if(!el) return;
    if(!dpAdm.newsReady){ el.innerHTML = '<p class="adm-empty">News needs two new tables. Run the news SQL from SETUP-ACCOUNTS.md in the D1 console, then refresh.</p>'; return; }
    var list = dpAdm.news;
    if(!list){ el.innerHTML = '<p class="adm-empty">Loading…</p>'; return; }
    if(!list.length){ el.innerHTML = '<div class="adm-empty adm-empty-big">' + DP_NEWS_ICON + '<span>Nothing sent yet. Your first post will show up in everyone\'s bell.</span></div>'; return; }
    var users = dpAdm.data ? dpAdm.data.counts.users : 0;
    el.innerHTML = '<ul class="adm-news-items">' + list.map(function(n){
      var confirming = dpAdm.confirm === 'nw' + n.id;
      return '<li><div class="adm-news-top"><b>' + dpEsc(n.title) + '</b><time title="' + escapeAttr(dpAdmDate(n.created, true)) + '">' + dpRelTime(n.created) + '</time></div>' +
        (n.body ? '<p>' + dpEsc(n.body) + '</p>' : '') +
        '<div class="adm-rev-foot"><small class="adm-muted">Seen by ' + n.reads + (users ? ' of ' + users : '') + (n.link ? ' · <span class="adm-news-link">' + dpEsc(n.link) + '</span>' : '') + '</small>' +
        '<button type="button" class="btn btn-xs adm-del' + (confirming ? ' confirm' : '') + '" data-adm-delnews="' + n.id + '">' + (confirming ? 'Delete for good?' : 'Delete') + '</button></div></li>';
    }).join('') + '</ul>';
  }
  document.addEventListener('submit', function(e){
    if(e.target.id !== 'admNewsForm') return;
    e.preventDefault();
    if(dpAdm.sending) return;
    var t = dpAdmEl('admNewsTitle'), b = dpAdmEl('admNewsBody'), l = dpAdmEl('admNewsLink'), st = dpAdmEl('admNewsStatus'), btn = dpAdmEl('admNewsSend');
    var bad = function(msg, f){ st.textContent = msg; st.className = 'sp-status bad'; if(f) f.focus(); };
    if(t.value.trim().length < 3) return bad('Give it a title.', t);
    var link = l.value.trim();
    if(link && !/^\/[^\/\\]/.test(link) && !/^https:\/\/\S+$/.test(link)) return bad('Links start with / (a page here) or https://', l);
    dpAdm.sending = true; btn.disabled = true; st.textContent = 'Sending…'; st.className = 'sp-status';
    dpApi('POST', '/api/admin/news', {title: t.value.trim(), body: b.value.trim(), link: link}).then(function(r){
      dpAdm.sending = false; btn.disabled = false;
      if(!r.ok){ bad((r.data && r.data.error) || 'Couldn\'t send it.'); return; }
      t.value = ''; b.value = ''; l.value = '';
      st.textContent = 'Sent. It\'s in everyone\'s bell now.'; st.className = 'sp-status ok';
      setTimeout(function(){ if(st.className === 'sp-status ok') st.textContent = ''; }, 4000);
      dpAdmLoadNews();
      if(typeof dpLoadNotifs === 'function') dpLoadNotifs();
    });
  });

  // ---------- interaction ----------
  function dpAdmArm(key){
    dpAdm.confirm = key;
    clearTimeout(dpAdm.confirmTimer);
    dpAdm.confirmTimer = setTimeout(function(){ dpAdm.confirm = ''; if(dpAdm.data && dpCurrentPage === 'admin'){ dpAdmPaintInbox(); dpAdmPaintReviews(); dpAdmPaintNews(); } }, 4000);
  }
  document.addEventListener('click', function(e){
    if(!e.target.closest || !e.target.closest('#admin')) return;
    var b;
    if(e.target.closest('#admRefresh')){ dpAdmLoad(); return; }
    if(e.target.closest('#admExport')){ dpAdmExport(); return; }
    if(!dpAdm.data) return;
    if((b = e.target.closest('[data-adm-mode]'))){ dpAdm.mode = b.getAttribute('data-adm-mode'); dpAdmPaintChart(); return; }
    if((b = e.target.closest('[data-adm-range]'))){ dpAdm.range = parseInt(b.getAttribute('data-adm-range'), 10); dpAdmPaintChart(); return; }
    if((b = e.target.closest('[data-adm-sort]'))){ dpAdm.sort = b.getAttribute('data-adm-sort'); dpAdm.shown = 25; dpAdmPaintUsers(); return; }
    if((b = e.target.closest('[data-adm-fb]'))){ dpAdm.fbTab = b.getAttribute('data-adm-fb'); dpAdmPaintInbox(); return; }
    if((b = e.target.closest('[data-adm-jump]'))){ var t = dpAdmEl(b.getAttribute('data-adm-jump')); if(t) t.scrollIntoView({behavior: 'smooth', block: 'start'}); return; }
    if((b = e.target.closest('[data-adm-more]'))){
      if(b.getAttribute('data-adm-more') === 'users'){ dpAdm.shown += 25; dpAdmPaintUsers(); } else { dpAdm.revShown += 8; dpAdmPaintReviews(); }
      return;
    }
    if((b = e.target.closest('[data-adm-openrev]'))){
      var key = b.getAttribute('data-adm-openrev'), row = dpRowByItem(key);
      dpOpenReviews(key, row ? row.title : key, row ? row.creator : '');
      return;
    }
    if((b = e.target.closest('[data-adm-handle]'))){
      var id = parseInt(b.getAttribute('data-adm-handle'), 10), f = dpAdm.data.feedback.filter(function(x){ return x.id === id; })[0];
      if(!f) return;
      var was = f.handled;
      f.handled = !was; dpAdm.data.counts.openFeedback += was ? 1 : -1;
      dpAdmPaintInbox(); dpAdmPaintKpis();
      dpApi('POST', '/api/admin/feedback/' + id, {handled: !was}).then(function(r){
        if(r.ok) return;
        f.handled = was; dpAdm.data.counts.openFeedback += was ? -1 : 1;
        dpAdmPaintInbox(); dpAdmPaintKpis();
        dpToast('<span>' + dpEsc((r.data && r.data.error) || 'Couldn\'t update that message.') + '</span>');
      });
      return;
    }
    if((b = e.target.closest('[data-adm-delfb]'))){
      var fid = parseInt(b.getAttribute('data-adm-delfb'), 10);
      if(dpAdm.confirm !== 'fb' + fid){ dpAdmArm('fb' + fid); dpAdmPaintInbox(); return; }
      dpAdm.confirm = '';
      b.disabled = true;
      dpApi('DELETE', '/api/admin/feedback/' + fid).then(function(r){
        if(!r.ok){ b.disabled = false; dpToast('<span>' + dpEsc((r.data && r.data.error) || 'Couldn\'t delete that message.') + '</span>'); return; }
        var gone = dpAdm.data.feedback.filter(function(x){ return x.id === fid; })[0];
        dpAdm.data.feedback = dpAdm.data.feedback.filter(function(x){ return x.id !== fid; });
        dpAdm.data.counts.feedback--; if(gone && !gone.handled) dpAdm.data.counts.openFeedback--;
        dpAdmPaintInbox(); dpAdmPaintKpis();
      });
      return;
    }
    if((b = e.target.closest('[data-adm-delnews]'))){
      var nid = parseInt(b.getAttribute('data-adm-delnews'), 10);
      if(dpAdm.confirm !== 'nw' + nid){ dpAdmArm('nw' + nid); dpAdmPaintNews(); return; }
      dpAdm.confirm = '';
      b.disabled = true;
      dpApi('DELETE', '/api/admin/news/' + nid).then(function(r){
        if(!r.ok){ b.disabled = false; dpToast('<span>Couldn\'t delete that post.</span>'); return; }
        dpAdm.news = (dpAdm.news || []).filter(function(x){ return x.id !== nid; });
        dpAdmPaintNews();
        if(typeof dpLoadNotifs === 'function') dpLoadNotifs();
      });
      return;
    }
    if((b = e.target.closest('[data-adm-delrev]'))){
      var rid = parseInt(b.getAttribute('data-adm-delrev'), 10);
      if(dpAdm.confirm !== 'rv' + rid){ dpAdmArm('rv' + rid); dpAdmPaintReviews(); return; }
      dpAdm.confirm = '';
      b.disabled = true;
      dpApi('DELETE', '/api/reviews/' + rid).then(function(r){
        if(!r.ok){ b.disabled = false; dpToast('<span>' + dpEsc((r.data && r.data.error) || 'Couldn\'t delete that review.') + '</span>'); return; }
        dpAdm.data.reviews = dpAdm.data.reviews.filter(function(x){ return x.id !== rid; });
        dpAdmLoad(true);
        dpLoadReviewSummary();
      });
    }
  });
  document.addEventListener('input', function(e){
    if(e.target.id !== 'admUserQ' || !dpAdm.data) return;
    dpAdm.q = e.target.value; dpAdm.shown = 25; dpAdmPaintUsers();
  });
  // Chart tooltip: follows whichever day/week the pointer is over.
  document.addEventListener('mouseover', function(e){
    var col = e.target.closest && e.target.closest('.adm-col');
    var tip = dpAdmEl('admTip');
    if(!tip) return;
    if(!col){ if(!e.target.closest || !e.target.closest('.adm-plot')) tip.hidden = true; return; }
    var plot = col.closest('.adm-plot'), pr = plot.getBoundingClientRect(), cr = col.getBoundingClientRect();
    tip.textContent = col.getAttribute('data-tip');
    tip.hidden = false;
    var x = cr.left - pr.left + cr.width / 2, w = tip.offsetWidth;
    tip.style.left = Math.max(w / 2, Math.min(pr.width - w / 2, x)) + 'px';
  });
  document.addEventListener('mouseleave', function(){ var tip = dpAdmEl('admTip'); if(tip) tip.hidden = true; });

  function dpAdmExport(){
    if(!dpAdm.data) return;
    var cell = function(v){ v = String(v == null ? '' : v); if(/^[=+\-@]/.test(v)) v = "'" + v; return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    var iso = function(ts){ try { return ts ? new Date(ts).toISOString() : ''; } catch(e){ return ''; } };
    var lines = [['username', 'name', 'email', 'joined', 'last_active', 'level', 'xp', 'videos_watched', 'docs_read', 'tests_passed', 'sign_in', 'reviews'].join(',')];
    dpAdmFilteredUsers().forEach(function(u){
      var s = u.summary || {};
      lines.push([u.username, u.name, u.email, iso(u.created), iso(u.lastActive), s.level || 1, s.xp || 0, s.videosWatched || 0, s.docsRead || 0, s.testsPassed || 0, u.providers.join(' '), u.reviews].map(cell).join(','));
    });
    var blob = new Blob(['﻿' + lines.join('\r\n')], {type: 'text/csv;charset=utf-8'});
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'devops-users-' + dpDayKey() + '.csv';
    document.body.appendChild(a); a.click();
    setTimeout(function(){ URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }

  // Keeps itself fresh while it's open (and the tab is visible).
  setInterval(function(){
    if(dpCurrentPage !== 'admin' || !dpAdm.data || document.hidden) return;
    if(Date.now() - dpAdm.data.loadedAt > 60000) dpAdmLoad(true);
    else dpAdmPaintUpdated();
  }, 20000);
