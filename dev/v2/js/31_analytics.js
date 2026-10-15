
  // ---------- Page views for the dashboard (anonymous counts, no ids) ----------
  // dp_src remembers where a visitor first came from (for 30 days) so a sign-up can be credited to it.
  (function(){
    if(!/^https?:$/.test(location.protocol)) return;
    try {
      if(!/(^|;\s*)dp_src=/.test(document.cookie)){
        var ref = '';
        try { ref = document.referrer ? new URL(document.referrer).hostname.replace(/^www\./, '') : ''; } catch(e){}
        if(ref === location.hostname) ref = '';
        var utm = (location.search.match(/[?&]utm_source=([^&]+)/) || [])[1];
        var v = JSON.stringify({r: (utm ? decodeURIComponent(utm) : ref || 'direct').slice(0, 80), l: location.pathname.slice(0, 120)});
        document.cookie = 'dp_src=' + encodeURIComponent(v) + '; Max-Age=' + (30 * 86400) + '; Path=/; SameSite=Lax' + (location.protocol === 'https:' ? '; Secure' : '');
      }
    } catch(e){}
  })();
  var dpHitLast = '', dpHitEntry = true;
  try { dpHitEntry = !sessionStorage.getItem('dp-hit'); sessionStorage.setItem('dp-hit', '1'); } catch(e){}
  function dpSendHit(id){
    if(!/^https?:$/.test(location.protocol) || typeof fetch !== 'function') return;
    setTimeout(function(){
      var path = (typeof DP_ROUTING !== 'undefined' && DP_ROUTING) ? location.pathname : '/' + (id === 'home' ? '' : id);
      if(path === dpHitLast) return;
      dpHitLast = path;
      var body = {path: path, ref: dpHitEntry ? document.referrer : '', entry: dpHitEntry};
      dpHitEntry = false;
      try { fetch('/api/hit', {method: 'POST', credentials: 'same-origin', keepalive: true, headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body)}).catch(function(){}); } catch(e){} }, 400);   // v182: offline or a network blip is not an error
  }
  (function(){
    var onPage = dpOnPage;
    dpOnPage = function(id){ var r = onPage.apply(this, arguments); if(dpReady && id === dpCurrentPage) dpSendHit(id); return r; };
  })();
