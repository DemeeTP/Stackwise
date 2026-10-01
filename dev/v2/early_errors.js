// ---------- Errors real users hit: sent to the dashboard (Errors panel). Runs first, in <head>. ----------
(function(){
  // Only errors from this site's own code. Browser extensions, YouTube's player, other sites' scripts and
  // ordinary network blips are ignored. At most 5 reports per page load, each kind once.
  var dpErrSent = {}, dpErrCount = 0;
  function dpErrReport(message, source, stack){
    message = String(message || '').slice(0, 300);
    if(!message || dpErrCount >= 5) return;
    if(/^Script error\.?$/i.test(message) || /ResizeObserver loop/i.test(message)) return;
    if(/Failed to fetch|NetworkError|Load failed|network error|AbortError|The user aborted/i.test(message)) return;
    var sig = message + '|' + source;
    if(dpErrSent[sig]) return;
    dpErrSent[sig] = 1; dpErrCount++;
    var body = {message: message, source: String(source || '').slice(0, 200), stack: String(stack || '').split('\n').slice(0, 8).join('\n').slice(0, 1500), page: location.pathname};
    try { fetch('/api/errors', {method: 'POST', credentials: 'same-origin', keepalive: true, headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body)}); } catch(e){}
  }
  function dpErrOurs(file){
    if(!file) return true;                                   // inline code in the page itself
    try { return new URL(file, location.href).origin === location.origin; } catch(e){ return false; }
  }
  window.addEventListener('error', function(e){
    if(!e || e.target !== window && e.target && e.target.tagName) return;   // a failed <img>/<script> load, not a code error
    if(!dpErrOurs(e.filename)) return;
    var where = (e.filename ? new URL(e.filename, location.href).pathname : 'page') + ':' + (e.lineno || 0) + ':' + (e.colno || 0);
    dpErrReport(e.message, where, e.error && e.error.stack);
  });
  window.addEventListener('unhandledrejection', function(e){
    var r = e && e.reason;
    var msg = r && r.message ? (r.name ? r.name + ': ' : '') + r.message : String(r);
    var stack = r && r.stack ? String(r.stack) : '';
    if(stack && /chrome-extension:|moz-extension:|safari-extension:/.test(stack)) return;
    dpErrReport('Unhandled promise: ' + msg, 'promise', stack);
  });
})();
