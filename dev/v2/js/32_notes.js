
  // ---------- My notes (/notes) ----------
  // One place for every private note: the Notes box next to each YouTube video (fn-video-notes-v1)
  // and the older per-topic Docs notes (fn-learn-notes-<Topic>). Nothing here ever deletes a note;
  // emptying one just leaves it blank.
  var dpNt = {tab: 'all', q: '', open: null, timer: null};
  function dpDocNoteKey(tp){ return 'fn-learn-notes-' + tp; }
  function dpDocNote(tp){
    var v = '';
    try { v = localStorage.getItem(dpDocNoteKey(tp)) || ''; } catch(e){}
    if(/^"[\s\S]*"$/.test(v)){ try { v = JSON.parse(v); } catch(e){} }
    return String(v || '');
  }
  function dpAllNotes(){
    var out = [];
    Object.keys(dpVNotes || {}).forEach(function(vid){
      var n = dpVNotes[vid]; if(!n || !String(n.text || '').trim()) return;
      var row = dpVideoRow(vid), meta = (DP.videos || {})[vid] || {};
      out.push({kind: 'video', id: vid, title: (row && row.title) || meta.t || 'Video', sub: (row && row.creator) || meta.a || 'YouTube',
        topic: row ? normalizeBookmarkTopic(row.topic) : '', text: n.text, t: n.t || 0});
    });
    DP_TOPICS.forEach(function(tp){
      var txt = dpDocNote(tp); if(!txt.trim()) return;
      var ts = 0; try { var m = JSON.parse(localStorage.getItem('fn-sync-meta') || '{}'); ts = m[dpDocNoteKey(tp)] || 0; } catch(e){}
      out.push({kind: 'doc', id: tp, title: tp + ' notes', sub: 'Written while reading the Docs', topic: tp, text: txt, t: ts});
    });
    return out.sort(function(a, b){ return (b.t || 0) - (a.t || 0); });
  }
  function dpNtStamps(text){ return typeof dpVNoteStamps === 'function' ? dpVNoteStamps(text) : []; }
  function dpNtPreview(text, q){
    var lines = String(text).split('\n').filter(function(l){ return l.trim(); }).slice(0, 6);
    return lines.map(function(l){
      var h = dpEsc(l).replace(/\b(?:(\d{1,2}):)?(\d{1,2}):([0-5]\d)\b/g, '<i class="nt-ts">$&</i>');
      if(q) h = h.replace(new RegExp('(' + dpEsc(q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')(?![^<]*>)', 'ig'), '<mark>$1</mark>');
      return '<span>' + h + '</span>';
    }).join('');
  }
  function dpRenderNotes(){
    var grid = document.getElementById('notesGrid'); if(!grid) return;
    var all = dpAllNotes(), q = dpNt.q.trim().toLowerCase();
    var nV = all.filter(function(n){ return n.kind === 'video'; }).length, nD = all.length - nV;
    var tabs = document.getElementById('notesTabs');
    tabs.innerHTML = [['all', 'All', all.length], ['video', 'Videos', nV], ['doc', 'Docs', nD]].map(function(t){
      return '<button type="button" data-nt-tab="' + t[0] + '" class="' + (dpNt.tab === t[0] ? 'on' : '') + '" aria-pressed="' + (dpNt.tab === t[0]) + '">' + t[1] + ' <i>' + t[2] + '</i></button>';
    }).join('');
    var list = all.filter(function(n){ return (dpNt.tab === 'all' || n.kind === dpNt.tab) && (!q || (n.title + ' ' + n.text + ' ' + n.sub).toLowerCase().indexOf(q) > -1); });
    var words = list.reduce(function(s, n){ return s + (n.text.trim().match(/\S+/g) || []).length; }, 0);
    document.getElementById('notesCount').textContent = list.length ? list.length + ' note' + (list.length === 1 ? '' : 's') + ' · ' + dpAdmNum(words) + ' words' : '';
    if(!all.length){
      grid.innerHTML = '<div class="nt-empty"><span class="nt-empty-art"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M8 13h8M8 17h5"/></svg></span>' +
        '<b>No notes yet</b><p>Open any YouTube course and write in the <b>Notes</b> box next to the video. Timestamps you add there become jump links.</p>' +
        '<button type="button" class="btn btn-grad" data-src-kind="youtube">Browse YouTube courses</button></div>';
      return;
    }
    if(!list.length){ grid.innerHTML = '<p class="adm-empty">No notes match “' + dpEsc(dpNt.q) + '”.</p>'; return; }
    grid.innerHTML = list.map(function(n){
      var stamps = n.kind === 'video' ? dpNtStamps(n.text) : [];
      var art = n.kind === 'video'
        ? '<span class="nt-thumb"><img src="https://i.ytimg.com/vi/' + escapeAttr(n.id) + '/mqdefault.jpg" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()"><i>' + DP_ICONS.play + '</i></span>'
        : '<span class="nt-thumb doc">' + (typeof catIcon === 'function' ? catIcon(n.topic, 'lg') : DP_ICONS.book) + '</span>';
      return '<article class="nt-card k-' + n.kind + '" data-nt-open="' + n.kind + ':' + escapeAttr(n.id) + '" tabindex="0">' + art +
        '<div class="nt-body"><div class="nt-meta">' + (n.topic ? '<span class="nt-topic">' + dpEsc(n.topic) + '</span>' : '') + '<span>' + (n.kind === 'video' ? 'Video' : 'Docs') + '</span>' + (n.t ? '<time>' + dpRelTime(n.t) + '</time>' : '') + '</div>' +
          '<h3>' + dpEsc(n.title) + '</h3><small class="nt-sub">' + dpEsc(n.sub) + '</small>' +
          '<div class="nt-preview">' + dpNtPreview(n.text, q) + '</div>' +
          '<div class="nt-foot"><span>' + (n.text.trim().match(/\S+/g) || []).length + ' words' + (stamps.length ? ' · ' + stamps.length + ' timestamp' + (stamps.length === 1 ? '' : 's') : '') + '</span><span class="nt-edit">Open ' + DP_ICONS.arrow + '</span></div></div></article>';
    }).join('');
  }
  // Editor: a big note pad in a window, saved as you type.
  function dpNtOpen(kind, id){
    var n = dpAllNotes().filter(function(x){ return x.kind === kind && x.id === id; })[0];
    if(!n) return;
    dpNt.open = {kind: kind, id: id};
    var stamps = kind === 'video' ? dpNtStamps(n.text) : [];
    dpOpenModal('<div class="nt-editor">' +
      '<div class="nt-ed-head"><div><span class="nt-topic">' + dpEsc(n.topic || (kind === 'video' ? 'Video' : 'Docs')) + '</span><h3 id="appModalTitle">' + dpEsc(n.title) + '</h3><small>' + dpEsc(n.sub) + '</small></div>' +
        (kind === 'video' ? '<button type="button" class="btn btn-sm" data-play="' + escapeAttr(id) + '">' + DP_ICONS.play + 'Open video</button>' : '<button type="button" class="btn btn-sm" data-docs-topic="' + escapeAttr(id) + '">' + DP_ICONS.book + 'Open ' + dpEsc(id) + ' docs</button>') + '</div>' +
      '<textarea id="ntText" class="wn-text nt-text" maxlength="' + (kind === 'video' ? 5000 : 20000) + '" aria-label="Your note">' + dpEsc(n.text) + '</textarea>' +
      '<div class="nt-ed-foot"><div class="wn-jumps" id="ntJumps">' + (stamps.length ? '<span>Jump to</span>' + stamps.map(function(s){ return '<button type="button" class="wn-jump" data-play="' + escapeAttr(id) + '" data-play-t="' + s + '">' + dpClock(s) + '</button>'; }).join('') : '') + '</div>' +
        '<span class="wn-saved" id="ntSaved">Saved</span></div>' +
    '</div>', {wide: true, onClose: function(){ dpNtFlush(); dpNt.open = null; if(dpCurrentPage === 'notes') dpRenderNotes(); }});
    setTimeout(function(){ var ta = document.getElementById('ntText'); if(ta){ ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); } }, 60);
  }
  function dpNtFlush(){
    if(!dpNt.timer || !dpNt.open) return;
    clearTimeout(dpNt.timer); dpNt.timer = null;
    var ta = document.getElementById('ntText'); if(!ta) return;
    var o = dpNt.open, text = ta.value;
    if(o.kind === 'video'){ dpVNotes[o.id] = {t: Date.now(), text: text}; dpSave(VNOTES_KEY, dpVNotes); if(dpVNoteVid === o.id){ var w = document.getElementById('watchNotes'); if(w && document.activeElement !== w) w.value = text; } }
    else { try { localStorage.setItem(dpDocNoteKey(o.id), text); } catch(e){} }
    var s = document.getElementById('ntSaved'); if(s){ s.textContent = 'Saved'; s.className = 'wn-saved on'; }
  }
  document.addEventListener('input', function(e){
    if(e.target.id === 'notesQ'){ dpNt.q = e.target.value; dpRenderNotes(); return; }
    if(e.target.id !== 'ntText') return;
    var s = document.getElementById('ntSaved'); if(s){ s.textContent = 'Saving…'; s.className = 'wn-saved'; }
    clearTimeout(dpNt.timer); dpNt.timer = setTimeout(dpNtFlush, 500);
  });
  document.addEventListener('click', function(e){
    var b;
    if((b = e.target.closest('[data-nt-tab]'))){ dpNt.tab = b.getAttribute('data-nt-tab'); dpRenderNotes(); return; }
    if((b = e.target.closest('[data-nt-open]'))){ var p = b.getAttribute('data-nt-open').split(':'); dpNtOpen(p[0], p.slice(1).join(':')); return; }
    if(e.target.closest('.nt-editor [data-play], .nt-editor [data-docs-topic]')){ dpNtFlush(); dpCloseModal(); }
  }, false);
  document.addEventListener('keydown', function(e){ var c = e.key === 'Enter' && e.target.closest && e.target.closest('[data-nt-open]'); if(c && e.target === c){ var p = c.getAttribute('data-nt-open').split(':'); dpNtOpen(p[0], p.slice(1).join(':')); } });
  window.addEventListener('pagehide', dpNtFlush);
