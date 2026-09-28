
  // ---------- Help center: search, categories, table-of-contents links ----------
  (function(){
    var list = document.getElementById('helpList'), q = document.getElementById('helpSearch'), cats = document.getElementById('helpCats'), empty = document.getElementById('helpEmpty');
    if(!list) return;
    var cat = 'all';
    function filter(){
      var words = (q && q.value || '').toLowerCase().trim().split(/\s+/).filter(Boolean), shown = 0;
      list.querySelectorAll('details').forEach(function(d){
        var txt = d.textContent.toLowerCase();
        var ok = (cat === 'all' || d.getAttribute('data-cat') === cat) && words.every(function(w){ return txt.indexOf(w) > -1; });
        d.hidden = !ok; if(ok) shown++;
        if(words.length && ok) d.open = true;
      });
      if(empty) empty.hidden = shown > 0;
    }
    if(q) q.addEventListener('input', filter);
    if(cats) cats.addEventListener('click', function(e){
      var b = e.target.closest('[data-help-cat]'); if(!b) return;
      cat = b.getAttribute('data-help-cat');
      cats.querySelectorAll('button').forEach(function(x){ x.classList.toggle('on', x === b); });
      filter();
    });
  })();
  // "On this page" links in the legal pages scroll smoothly instead of touching the URL.
  document.addEventListener('click', function(e){
    var a = e.target.closest('.legal-toc a[href^="#"]');
    if(!a) return;
    e.preventDefault();
    var t = document.getElementById(a.getAttribute('href').slice(1));
    if(t) t.scrollIntoView({behavior: 'smooth', block: 'start'});
  });

  // ---------- Support: the bubble in the bottom-right corner ----------
  // Messages are saved on the server (D1 table "feedback"); nothing is emailed.
  var DP_SUPPORT_TOPICS = [['bug', 'Bug', '<circle cx="12" cy="13" r="6"/><path d="M12 7V4M8 5l1.5 2M16 5l-1.5 2M6 13H3M21 13h-3"/>'], ['question', 'Question', '<circle cx="12" cy="12" r="10"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/>'], ['feedback', 'Idea', '<path d="M9 18h6M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2z"/>'], ['account', 'Account', '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>']];
  function dpSupportEl(){ return document.getElementById('supportPanel'); }
  function dpSupportOpen(){ var p = dpSupportEl(); return p && !p.hidden; }
  function dpRenderSupport(){
    var p = dpSupportEl(); if(!p) return;
    var email = (dpMe && dpMe.email) || '';
    p.innerHTML = '<div class="sp-head"><div><b>Need a hand?</b><small>We usually reply within a day.</small></div><button type="button" class="sp-x" data-support-close aria-label="Close">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><line x1="6" y1="6" x2="18" y2="18"/><line x1="18" y1="6" x2="6" y2="18"/></svg></button></div>' +
      '<form class="sp-form" id="supportForm" novalidate>' +
        '<label class="sp-field"><span>Your email</span><input type="email" id="spEmail" required maxlength="120" autocomplete="email" value="' + escapeAttr(email) + '"></label>' +
        '<div class="sp-field"><span>What is it about?</span><div class="sp-topics" role="radiogroup" aria-label="What is it about?">' + DP_SUPPORT_TOPICS.map(function(t, k){
          return '<button type="button" role="radio" class="sp-topic' + (k ? '' : ' on') + '" data-sp-topic="' + t[0] + '" aria-checked="' + (k ? 'false' : 'true') + '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + t[2] + '</svg>' + t[1] + '</button>';
        }).join('') + '</div><input type="hidden" id="spTopic" value="bug"></div>' +
        '<label class="sp-field"><span>Tell us more</span><textarea id="spMsg" rows="4" maxlength="3000" required></textarea></label>' +
        '<input type="text" id="spWebsite" tabindex="-1" autocomplete="off" class="sp-hp" aria-hidden="true">' +
        '<div class="sp-foot"><span class="sp-status" id="spStatus" role="status"></span><button type="submit" class="btn btn-grad btn-sm" id="spSend">Send message</button></div>' +
      '</form>';
  }
  document.addEventListener('click', function(e){
    var t = e.target.closest('[data-sp-topic]');
    if(!t) return;
    document.getElementById('spTopic').value = t.getAttribute('data-sp-topic');
    document.querySelectorAll('[data-sp-topic]').forEach(function(b){ var on = b === t; b.classList.toggle('on', on); b.setAttribute('aria-checked', on ? 'true' : 'false'); });
  });
  function dpToggleSupport(open){
    var p = dpSupportEl(), b = document.getElementById('supportBtn');
    if(!p) return;
    if(open === undefined) open = p.hidden;
    if(open && (!p.firstChild || p.querySelector('.sp-done'))) dpRenderSupport();
    p.hidden = !open;
    if(b){ b.setAttribute('aria-expanded', open ? 'true' : 'false'); b.classList.toggle('on', open); }
    if(open){ var f = document.getElementById(dpMe && dpMe.email ? 'spMsg' : 'spEmail'); setTimeout(function(){ if(f) f.focus(); }, 60); }
  }
  // Only a press that starts outside the panel closes it (selecting text and dragging out doesn't).
  var dpSpDownInside = false;
  document.addEventListener('pointerdown', function(e){ dpSpDownInside = !!(e.target.closest && e.target.closest('#supportPanel')); }, true);
  document.addEventListener('click', function(e){
    if(e.target.closest('#supportBtn')){ dpToggleSupport(); return; }
    if(e.target.closest('[data-action="support"]')){ e.preventDefault(); dpToggleSupport(true); return; }
    if(e.target.closest('[data-support-close]')){ dpToggleSupport(false); return; }
    if(dpSupportOpen() && !e.target.closest('#supportPanel') && e.target.isConnected && !dpSpDownInside) dpToggleSupport(false);
    dpSpDownInside = false;
  });
  document.addEventListener('keydown', function(e){ if(e.key === 'Escape' && dpSupportOpen()) dpToggleSupport(false); });
  document.addEventListener('submit', function(e){
    if(e.target.id !== 'supportForm') return;
    e.preventDefault();
    var email = document.getElementById('spEmail').value.trim(), msg = document.getElementById('spMsg').value.trim();
    var st = document.getElementById('spStatus'), send = document.getElementById('spSend');
    var bad = function(t, id){ st.textContent = t; st.className = 'sp-status bad'; var f = document.getElementById(id); if(f) f.focus(); };
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return bad('Enter your email so we can reply.', 'spEmail');
    if(msg.length < 5) return bad('Write a little more about it.', 'spMsg');
    if(!dpAuth.available){ return bad('Support messages work on study.demee.cc.', 'spMsg'); }
    send.disabled = true; st.textContent = 'Sending…'; st.className = 'sp-status';
    dpApi('POST', '/api/feedback', {email: email, topic: document.getElementById('spTopic').value, message: msg, page: location.pathname, website: document.getElementById('spWebsite').value}).then(function(r){
      send.disabled = false;
      if(!r.ok){ bad((r.data && r.data.error) || 'Couldn\'t send it. Please try again.', 'spMsg'); return; }
      var p = dpSupportEl();
      p.innerHTML = '<div class="sp-done"><span class="sp-ok">' + DP_ICONS.check + '</span><b>Message sent</b><p>Thanks! We\'ll reply to ' + dpEsc(email) + '.</p><button type="button" class="btn btn-sm" data-support-close>Close</button></div>';
    });
  });
