
  // ---------- Home: "Get started" checklist for new accounts ----------
  // Six first steps, each ticked off by real progress (nothing to tick by hand). Finishing all six gives a
  // one-time bonus; after that the card can be hidden. "Hidden" is an fn- key, so it follows the account.
  var DP_GS_HIDDEN_KEY = 'fn-getstarted-hidden';
  var DP_GS_BONUS = 50;
  function dpGsSteps(){
    var watchedAMinute = Object.keys(dpWatchData || {}).some(function(v){ return (dpWatchData[v].max || 0) >= 60; });
    return [
      {done: dpReadChapters().length > 0, icon: 'book', title: 'Read your first chapter', why: 'Linux 1 is where everything starts.',
       go: '<button type="button" class="btn btn-sm" data-docs-topic="Linux" data-docs-ch="0">Open it</button>'},
      {done: watchedAMinute, icon: 'play', title: 'Watch a video for a minute', why: 'Courses play right here and remember where you stopped.',
       go: '<button type="button" class="btn btn-sm" data-src-kind="youtube">Find one</button>'},
      {done: dpVideoTestStats().passed > 0, icon: 'test', title: 'Pass a video test', why: 'Five questions on a video you watched.',
       go: '<button type="button" class="btn btn-sm" data-src-kind="youtube">Pick a video</button>'},
      {done: dpChDoneCount() > 0, icon: 'terminal', title: 'Solve a challenge', why: 'Fix a broken server in a pretend terminal.',
       go: '<button type="button" class="btn btn-sm" data-go="tools">Try one</button>'},
      {done: (dpProg.stats.examsTaken || 0) > 0, icon: 'trophy', title: 'Take the exam', why: 'Thirty fresh questions. Just see where you are.',
       go: '<button type="button" class="btn btn-sm" data-go="exam">Start</button>'},
      {done: !!(dpAvatar || (dpProfile && dpProfile.bio)), icon: 'user', title: 'Make your profile yours', why: 'A photo or a line about you.',
       go: '<button type="button" class="btn btn-sm" data-go="settings">Edit</button>'}
    ];
  }
  function dpRenderGetStarted(){
    var el = document.getElementById('homeGetStarted');
    if(!el) return;
    var hidden = false; try { hidden = localStorage.getItem(DP_GS_HIDDEN_KEY) === '1'; } catch(e){}
    if(!dpMe || hidden){ el.hidden = true; el.innerHTML = ''; return; }
    var steps = dpGsSteps(), n = steps.filter(function(s){ return s.done; }).length, all = n === steps.length;
    if(all) dpAwardXp(DP_GS_BONUS, 'Finished getting started', 'getting-started');
    el.hidden = false;
    el.innerHTML =
      '<div class="gs-head"><div><h2>' + (all ? 'You\'re all set' : 'Get started') + '</h2>' +
        '<p>' + (all ? 'Every first step done, and +' + DP_GS_BONUS + ' XP for it. From here it\'s just the loop: read, watch, test, repeat.'
                     : 'Six first steps. Each one ticks itself off when you do it, and finishing all six is worth +' + DP_GS_BONUS + ' XP.') + '</p></div>' +
        '<div class="gs-progress" aria-label="' + n + ' of ' + steps.length + ' done"><b>' + n + '</b><span>/ ' + steps.length + '</span></div></div>' +
      '<div class="gs-bar" aria-hidden="true"><i style="width:' + Math.round(n / steps.length * 100) + '%"></i></div>' +
      '<ol class="gs-list">' + steps.map(function(s){
        return '<li class="gs-step' + (s.done ? ' done' : '') + '">' +
          '<span class="gs-ic">' + (s.done ? DP_ICONS.check : (DP_ICONS[s.icon] || '')) + '</span>' +
          '<span class="gs-text"><b>' + s.title + '</b><small>' + s.why + '</small></span>' +
          (s.done ? '<span class="gs-done">Done</span>' : s.go) +
        '</li>';
      }).join('') + '</ol>' +
      (all ? '<div class="gs-foot"><button type="button" class="linkish" data-gs-hide>Hide this</button></div>' : '');
  }
  (function(){
    var f = dpRenderHomeDynamic;
    dpRenderHomeDynamic = function(){ var r = f.apply(this, arguments); dpRenderGetStarted(); return r; };
  })();
  document.addEventListener('click', function(e){
    var b = e.target.closest && e.target.closest('[data-gs-hide]');
    if(!b) return;
    try { localStorage.setItem(DP_GS_HIDDEN_KEY, '1'); } catch(err){}
    dpRenderGetStarted();
  });
