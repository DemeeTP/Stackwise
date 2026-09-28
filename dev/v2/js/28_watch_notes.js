
  // ---------- Watch page: notes per video + sideways chapter strip ----------
  // Notes live in fn-video-notes-v1 as {videoId: {t, text}} and sync with the account
  // (two devices editing different videos both keep their notes).
  var VNOTES_KEY = 'fn-video-notes-v1', VNOTES_MAX = 5000;
  var dpVNotes = dpLoad(VNOTES_KEY, {});
  if(!dpVNotes || typeof dpVNotes !== 'object' || Array.isArray(dpVNotes)) dpVNotes = {};
  var dpVNoteTimer = null, dpVNoteVid = null;
  DP_MERGERS[VNOTES_KEY] = function(a, b){
    var o = {};
    Object.keys(b).concat(Object.keys(a)).forEach(function(k){
      var x = a[k], y = b[k];
      o[k] = !x ? y : !y ? x : ((x.t || 0) >= (y.t || 0) ? x : y);
    });
    return o;
  };

  function dpVNoteEls(){ return {ta: document.getElementById('watchNotes'), count: document.getElementById('watchNoteCount'), saved: document.getElementById('watchNotesSaved'), jumps: document.getElementById('watchNoteJumps'), where: document.getElementById('watchNotesWhere')}; }
  // "12:34" or "1:02:03" anywhere in the notes becomes a jump button under the box.
  function dpVNoteStamps(text){
    var out = [], seen = {}, re = /\b(?:(\d{1,2}):)?(\d{1,2}):([0-5]\d)\b/g, m, dur = dpVideoDuration(dpWatchVid) || 0;
    while((m = re.exec(text)) && out.length < 14){
      var s = (parseInt(m[1] || '0', 10) * 3600) + parseInt(m[2], 10) * 60 + parseInt(m[3], 10);
      if(!m[1] && parseInt(m[2], 10) > 59 && !dur) continue;
      if(dur && s > dur + 1) continue;
      if(seen[s]) continue;
      seen[s] = 1; out.push(s);
    }
    return out.sort(function(a, b){ return a - b; });
  }
  function dpVNotePaintMeta(text){
    var el = dpVNoteEls();
    if(el.count){ el.count.textContent = text.length + ' / ' + VNOTES_MAX; el.count.classList.toggle('near', text.length > VNOTES_MAX * 0.9); }
    var st = dpVNoteStamps(text);
    if(el.jumps){
      el.jumps.hidden = !st.length;
      el.jumps.innerHTML = st.length ? '<span>Jump to</span>' + st.map(function(s){ return '<button type="button" class="wn-jump" data-seek="' + s + '">' + dpClock(s) + '</button>'; }).join('') : '';
    }
  }
  function dpVNotesPaint(){
    var el = dpVNoteEls();
    if(!el.ta || !dpWatchVid) return;
    if(dpVNoteVid !== dpWatchVid || document.activeElement !== el.ta){
      if(dpVNoteVid && dpVNoteVid !== dpWatchVid) dpVNoteFlush();
      dpVNoteVid = dpWatchVid;
      el.ta.value = (dpVNotes[dpWatchVid] && dpVNotes[dpWatchVid].text) || '';
      if(el.saved){ el.saved.textContent = ''; el.saved.className = 'wn-saved'; }
    }
    if(el.where) el.where.textContent = dpMe ? 'Private. Only you can see these; they sync to your account.' : 'Private. Saved in this browser.';
    dpVNotePaintMeta(el.ta.value);
  }
  function dpVNoteFlush(){
    if(!dpVNoteTimer) return;
    clearTimeout(dpVNoteTimer); dpVNoteTimer = null;
    var el = dpVNoteEls();
    if(!el.ta || !dpVNoteVid) return;
    var text = el.ta.value.slice(0, VNOTES_MAX);
    var had = dpVNotes[dpVNoteVid] && dpVNotes[dpVNoteVid].text;
    if(text.trim()) dpVNotes[dpVNoteVid] = {t: Date.now(), text: text};
    else if(had) dpVNotes[dpVNoteVid] = {t: Date.now(), text: ''};
    else return;
    dpSave(VNOTES_KEY, dpVNotes);
    if(el.saved){ el.saved.textContent = 'Saved'; el.saved.className = 'wn-saved on'; }
  }
  document.addEventListener('input', function(e){
    if(e.target.id !== 'watchNotes') return;
    var el = dpVNoteEls();
    if(el.saved){ el.saved.textContent = 'Saving…'; el.saved.className = 'wn-saved'; }
    dpVNotePaintMeta(e.target.value);
    clearTimeout(dpVNoteTimer);
    dpVNoteTimer = setTimeout(dpVNoteFlush, 600);
  });
  document.addEventListener('focusout', function(e){ if(e.target.id === 'watchNotes') dpVNoteFlush(); });
  window.addEventListener('pagehide', dpVNoteFlush);

  function dpVNoteNow(){
    var t = 0;
    try { if(dpYtPlayer && dpYtPlayer.getCurrentTime && dpYtPlayerVid === dpWatchVid) t = dpYtPlayer.getCurrentTime() || 0; } catch(e){}
    if(!t && dpWatchData[dpWatchVid]) t = dpWatchData[dpWatchVid].pos || 0;
    return Math.floor(t);
  }
  document.addEventListener('click', function(e){
    var b;
    if(e.target.closest('#watchNoteStamp')){
      var ta = document.getElementById('watchNotes'); if(!ta) return;
      var stamp = dpClock(dpVNoteNow()) + ' ', v = ta.value, at = typeof ta.selectionStart === 'number' && document.activeElement === ta ? ta.selectionStart : v.length;
      var before = v.slice(0, at), lead = before && !/\n$/.test(before) ? '\n' : '';
      if(v.length + lead.length + stamp.length > VNOTES_MAX) return;
      ta.value = before + lead + stamp + v.slice(at);
      ta.focus();
      var pos = (before + lead + stamp).length;
      try { ta.setSelectionRange(pos, pos); } catch(err){}
      ta.dispatchEvent(new Event('input', {bubbles: true}));
      return;
    }
    if((b = e.target.closest('[data-wch-scroll]'))){
      var strip = document.getElementById('watchChapters'); if(!strip) return;
      dpWchTouched = Date.now();
      var d = parseInt(b.getAttribute('data-wch-scroll'), 10) * Math.max(160, strip.clientWidth * 0.8);
      try { strip.scrollBy({left: d, behavior: 'smooth'}); } catch(err){ strip.scrollLeft += d; }
    }
  });
  // Scrolling the strip by hand (wheel, drag, touch) pauses the auto-follow for a few seconds.
  ['wheel', 'pointerdown', 'touchstart'].forEach(function(ev){
    document.addEventListener(ev, function(e){ if(e.target.closest && e.target.closest('#watchChapters')) dpWchTouched = Date.now(); }, {passive: true});
  });
  // A vertical mouse wheel over the strip scrolls it sideways.
  document.addEventListener('wheel', function(e){
    var strip = e.target.closest && e.target.closest('#watchChapters');
    if(!strip || Math.abs(e.deltaX) > Math.abs(e.deltaY) || strip.scrollWidth <= strip.clientWidth) return;
    strip.scrollLeft += e.deltaY; e.preventDefault();
  }, {passive: false});

  (function(){
    var render = dpRenderWatch;
    dpRenderWatch = function(mount){ var r = render(mount); dpVNotesPaint(); return r; };
    var leave = dpLeaveWatch;
    dpLeaveWatch = function(){ dpVNoteFlush(); return leave.apply(this, arguments); };
  })();
