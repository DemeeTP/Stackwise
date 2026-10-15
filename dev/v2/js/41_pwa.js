  // ---------- v182: installable app and offline use (the worker itself is v2/sw.js, built into public/sw.js) ----------
  // Kill switch: set to false and deploy, and every browser drops the worker on its next visit. Pages always come
  // from the network first, so that next visit always runs the new code.
  var DP_SW_ON = true;
  var dpPwaPrompt = null;
  function dpPwaStandalone(){ return !!((window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true); }
  function dpPwaIOS(){ return /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); }
  function dpPwaPaint(){
    var btn = document.getElementById('pwaInstallBtn'), hint = document.getElementById('pwaHint');
    if(!btn || !hint) return;
    var installed = dpPwaStandalone();
    btn.hidden = installed || !dpPwaPrompt;
    hint.textContent = installed ? "You're using the installed app."
      : dpPwaPrompt ? ''
      : dpPwaIOS() ? 'On iPhone or iPad: open the site in Safari, tap Share, then Add to Home Screen.'
      : 'If there is no button here, use your browser\'s menu: look for "Install Stackwise" or "Add to Home screen".';
  }
  (function(){
    if(!('serviceWorker' in navigator)) return;
    var local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
    if(!DP_SW_ON){
      navigator.serviceWorker.getRegistrations().then(function(rs){ rs.forEach(function(r){ r.unregister(); }); }).catch(function(){});
      return;
    }
    // Test browsers (navigator.webdriver) skip it, so the suites always see the network; tests/smoke_pwa.js turns it on.
    if((location.protocol !== 'https:' && !local) || navigator.webdriver) return;
    var go = function(){ navigator.serviceWorker.register('/sw.js').catch(function(){}); };
    if(document.readyState === 'complete') go(); else window.addEventListener('load', go);
  })();
  window.addEventListener('beforeinstallprompt', function(e){ e.preventDefault(); dpPwaPrompt = e; dpPwaPaint(); });
  window.addEventListener('appinstalled', function(){ dpPwaPrompt = null; dpPwaPaint(); });
  document.addEventListener('click', function(e){
    var b = e.target.closest && e.target.closest('#pwaInstallBtn');
    if(!b || b.disabled || !dpPwaPrompt) return;
    b.disabled = true;
    var p = dpPwaPrompt; dpPwaPrompt = null;
    var done = function(){ b.disabled = false; dpPwaPaint(); };
    try { p.prompt(); Promise.resolve(p.userChoice).then(done, done); } catch(err){ done(); }
  });
  var dpPwaPagePrev = dpOnPage;
  dpOnPage = function(id){
    var r = dpPwaPagePrev.apply(this, arguments);
    if(id === 'settings') dpPwaPaint();
    return r;
  };
  // Progress made offline is kept and timestamped on the device (17_sync) and merged on the next load anyway;
  // this sends it as soon as the connection is back.
  window.addEventListener('online', function(){
    try { if(dpSyncActive && Object.keys(dpSyncDirty).length) dpSyncPush(); } catch(e){}
  });
