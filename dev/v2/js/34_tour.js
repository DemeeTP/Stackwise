
  // ---------- Guest tour: a short walk through the site that ends on the free intro video ----------
  // Starts from "Check out all the courses", so it walks through how the courses work.
  // sel can list fallbacks with "|": the first one that's visible is used (the top bar changes with width).
  var DP_TOUR_STEPS = [
    {sel: '#heroContinueBtn', title: 'How the courses work', text: 'Every course plays right here and remembers where you stopped. Here is a quick look before you start.'},
    {sel: '.topbar .nav-link[data-target="resources"]|#resourcesNavLink', title: 'All the courses live here', text: 'Every course is one click away in the top bar, any time. They are sorted by topic, from Linux to Kubernetes.'},
    {sel: '#homeSlides', title: 'Or start from a topic', text: 'Each of the 8 topics has its own videos, plus docs and a cheat sheet to go with them.'},
    {sel: '.home-block .path', title: 'Watch, then test yourself', text: 'After a video, take its 5-question test. Miss one and it jumps you to the moment it was explained. Everything earns XP.'},
    DP_OPEN_TO_ALL ? {sel: '#signInBtn', title: 'Keep your progress', text: 'Everything is open, no account needed. Sign up free with Google or GitHub to keep your XP and progress on every device.'}
      : {sel: '#signInBtn', title: 'Unlock every course', text: 'Sign up free with Google or GitHub. Your XP and progress are saved to your account.'},
    {sel: null, title: 'Try one now', text: DP_OPEN_TO_ALL ? 'Start with this one. Every course works the same way.' : 'One course is open to everyone. Watch it here, no account needed.', last: true}
  ];
  var dpTourIdx = -1, dpTourEl = null, dpTourSpot = null, dpTourBusy = false;
  function dpTourTarget(){
    var s = DP_TOUR_STEPS[dpTourIdx];
    if(!s || !s.sel) return null;
    var list = s.sel.split('|');
    for(var i = 0; i < list.length; i++){ var el = document.querySelector(list[i]); if(el && el.getClientRects().length) return el; }
    return null;
  }
  function dpTourPlace(){
    if(dpTourIdx < 0 || !dpTourEl) return;
    var el = dpTourTarget(), pad = 8, vw = document.documentElement.clientWidth, vh = window.innerHeight;
    var bw = Math.min(340, vw - 32);
    dpTourEl.style.width = bw + 'px';
    if(!el){
      dpTourSpot.style.cssText = 'left:50%; top:50%; width:0; height:0;';
      dpTourEl.style.left = Math.round((vw - bw) / 2) + 'px';
      dpTourEl.style.top = Math.round(Math.max(16, (vh - dpTourEl.offsetHeight) / 2)) + 'px';
      return;
    }
    var r = el.getBoundingClientRect();
    dpTourSpot.style.cssText = 'left:' + (r.left - pad) + 'px; top:' + (r.top - pad) + 'px; width:' + (r.width + pad * 2) + 'px; height:' + (r.height + pad * 2) + 'px;';
    var bh = dpTourEl.offsetHeight;
    var top = r.bottom + pad + 12;
    if(top + bh > vh - 12) top = Math.max(12, r.top - pad - 12 - bh);
    var left = Math.min(Math.max(16, r.left + r.width / 2 - bw / 2), vw - bw - 16);
    dpTourEl.style.left = Math.round(left) + 'px';
    dpTourEl.style.top = Math.round(top) + 'px';
  }
  function dpTourRender(){
    var s = DP_TOUR_STEPS[dpTourIdx];
    dpTourEl.innerHTML = '<div class="tour-head"><span class="tour-count">' + (dpTourIdx + 1) + ' / ' + DP_TOUR_STEPS.length + '</span><button type="button" class="tour-x" data-tour="end" aria-label="Close the tour">&times;</button></div>' +
      '<h3 id="tourTitle">' + s.title + '</h3><p>' + s.text + '</p>' +
      '<div class="tour-actions">' + (dpTourIdx > 0 ? '<button type="button" class="btn btn-sm btn-ghost" data-tour="back">Back</button>' : '<span></span>') +
      (s.last ? '<button type="button" class="btn btn-sm btn-grad" data-tour="watch">' + DP_ICONS.play + ' Watch it now</button>'
              : '<button type="button" class="btn btn-sm btn-grad" data-tour="next">Next</button>') + '</div>';
    var el = dpTourTarget();
    if(el){
      var r = el.getBoundingClientRect();
      if(r.top < 70 || r.bottom > window.innerHeight - 200) window.scrollTo({top: Math.max(0, window.scrollY + r.top - 140), behavior: 'instant' in window ? 'instant' : 'auto'});
    }
    dpTourPlace();
    // the page can still be settling (entrance animations), so measure again a moment later
    setTimeout(dpTourPlace, 180); setTimeout(dpTourPlace, 450);
    var f = dpTourEl.querySelector('[data-tour="next"], [data-tour="watch"]');
    if(f) try { f.focus({preventScroll: true}); } catch(e){}
  }
  function dpTourStart(){
    if(dpTourIdx >= 0) return;
    if(dpCurrentPage !== 'home') goToPage('home');
    dpHideSignIn(); closeAllNavDropdowns();
    dpTourSpot = document.createElement('div'); dpTourSpot.className = 'tour-spot';
    dpTourEl = document.createElement('div'); dpTourEl.className = 'tour-card'; dpTourEl.setAttribute('role', 'dialog'); dpTourEl.setAttribute('aria-labelledby', 'tourTitle');
    document.body.appendChild(dpTourSpot); document.body.appendChild(dpTourEl);
    document.body.classList.add('touring');
    dpTourIdx = 0;
    dpTourRender();
  }
  function dpTourEnd(){
    if(dpTourIdx < 0) return;
    dpTourIdx = -1;
    if(dpTourEl) dpTourEl.remove(); if(dpTourSpot) dpTourSpot.remove();
    dpTourEl = dpTourSpot = null;
    document.body.classList.remove('touring');
    try { localStorage.setItem('fn-tour-done', '1'); } catch(e){}
  }
  document.addEventListener('click', function(e){
    var b = e.target.closest('.tour-card [data-tour]');
    if(!b || dpTourBusy) return;
    dpTourBusy = true; setTimeout(function(){ dpTourBusy = false; }, 150);
    var a = b.getAttribute('data-tour');
    if(a === 'end') dpTourEnd();
    else if(a === 'back' && dpTourIdx > 0){ dpTourIdx--; dpTourRender(); }
    else if(a === 'next' && dpTourIdx < DP_TOUR_STEPS.length - 1){ dpTourIdx++; dpTourRender(); }
    else if(a === 'watch'){ dpTourEnd(); dpOpenWatch(DP_FREE_VID, 0, 'home'); }
  });
  // Clicking outside the card during the tour does nothing (so a stray click can't open a page under it).
  window.addEventListener('click', function(e){
    if(dpTourIdx < 0 || e.target.closest('.tour-card')) return;
    e.preventDefault(); e.stopImmediatePropagation();
  }, true);
  window.addEventListener('resize', dpTourPlace);
  window.addEventListener('scroll', dpTourPlace, {passive: true});
