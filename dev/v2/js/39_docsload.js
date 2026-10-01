
  // ---------- Docs text, loaded after the page is up (v174) ----------
  // The chapters' text lives in /assets/docs.<hash>.json (preloaded from <head>). Until it arrives a chapter
  // shows "Loading this chapter..."; when it lands, an open chapter is redrawn and search starts including it.
  var dpDocsTries = 0;
  function dpLoadDocs(){
    var url = window.DP_DOCS_URL;
    if(!url || window.__LEARN_HTML) return;
    dpDocsTries++;
    fetch(url, {credentials: 'same-origin'}).then(function(r){
      if(!r.ok) throw new Error('docs ' + r.status);
      return r.json();
    }).then(function(map){
      window.__LEARN_HTML = map;
      window.__LEARN_HTML_FAILED = false;
      LEARN_HTML_CACHE = {};
      dpSearchIdx = null;                                   // search rebuilds with the chapters' text
      if(dpCurrentPage === 'learn' && megaHooks.docsState && megaHooks.openDocsAt){
        var st = megaHooks.docsState();
        if(st && st.topic) megaHooks.openDocsAt(st.topic, st.chapter);
      }
    }).catch(function(){
      if(dpDocsTries < 4) setTimeout(dpLoadDocs, 1500 * dpDocsTries);
      else {
        window.__LEARN_HTML_FAILED = true;
        if(dpCurrentPage === 'learn' && megaHooks.docsState && megaHooks.openDocsAt){ var st = megaHooks.docsState(); if(st && st.topic) megaHooks.openDocsAt(st.topic, st.chapter); }
      }
    });
  }
  dpLoadDocs();
