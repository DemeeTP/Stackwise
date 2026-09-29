
  // ---------- Essay page: a writing desk ----------
  // A drawn header, a live word ring, and a structure checklist that ticks itself as you write.
  (function(){
    var sec = document.getElementById('essay'), input = document.getElementById('essayInput');
    if(!sec || !input) return;
    var h2 = sec.querySelector(':scope > h2');
    var hero = document.createElement('div');
    hero.className = 'essay-hero';
    hero.innerHTML =
      '<div class="eh-copy"><span class="eh-kicker">' + DP_ICONS.chat + 'Essay practice</span><h2>Write it in your own words</h2>' +
        '<p>Pick a topic, write 200–250 words, and get instant feedback on content, structure, vocabulary and grammar. Explaining something is the fastest way to find out if you really understand it.</p></div>' +
      '<svg class="eh-art" viewBox="0 0 260 170" aria-hidden="true">' +
        '<defs><linearGradient id="ehG" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#6366F1"/><stop offset="1" stop-color="#14B8A6"/></linearGradient></defs>' +
        '<circle class="eh-blob" cx="200" cy="40" r="34" fill="url(#ehG)" opacity=".18"/><circle class="eh-blob b2" cx="40" cy="140" r="26" fill="#EC4899" opacity=".14"/>' +
        '<g class="eh-paper"><rect x="58" y="22" width="130" height="128" rx="10" fill="var(--paper)" stroke="var(--line)" stroke-width="2"/>' +
          '<rect x="74" y="40" width="70" height="8" rx="4" fill="url(#ehG)"/>' +
          '<g class="eh-lines" stroke="var(--line)" stroke-width="5" stroke-linecap="round"><line x1="74" y1="64" x2="172" y2="64"/><line x1="74" y1="80" x2="160" y2="80"/><line x1="74" y1="96" x2="170" y2="96"/><line x1="74" y1="112" x2="138" y2="112"/><line x1="74" y1="128" x2="150" y2="128"/></g>' +
          '<g class="eh-typing" stroke="url(#ehG)" stroke-width="5" stroke-linecap="round"><line x1="74" y1="64" x2="172" y2="64"/><line x1="74" y1="80" x2="160" y2="80"/><line x1="74" y1="96" x2="170" y2="96"/></g></g>' +
        '<g class="eh-pen"><path d="M196 58 l22 -22 l12 12 l-22 22 z" fill="#F59E0B"/><path d="M196 58 l12 12 l-16 5 z" fill="#FDE68A"/><path d="M218 36 l6 -6 l12 12 l-6 6 z" fill="#EC4899"/></g>' +
        '<g class="eh-spark" fill="#FACC15"><path d="M30 40 l3 8 l8 3 l-8 3 l-3 8 l-3 -8 l-8 -3 l8 -3 z"/><path d="M236 118 l2 5 l5 2 l-5 2 l-2 5 l-2 -5 l-5 -2 l5 -2 z"/></g>' +
      '</svg>';
    if(h2) h2.replaceWith(hero); else sec.insertBefore(hero, sec.firstChild);

    // Live helpers under the writing box
    var meta = sec.querySelector('.essay-meta-row');
    var helper = document.createElement('div');
    helper.className = 'essay-helper';
    helper.innerHTML = '<div class="eh-ring" id="essayRing"><svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="19" class="bg"/><circle cx="22" cy="22" r="19" class="fg" id="essayRingFg"/></svg><b id="essayRingN">0</b></div>' +
      '<ul class="eh-checks" id="essayChecks">' +
        '<li data-k="intro">Introduction</li><li data-k="one">On the one hand…</li><li data-k="two">On the other hand…</li><li data-k="ex">An example</li><li data-k="concl">In conclusion…</li>' +
      '</ul>';
    if(meta) meta.parentNode.insertBefore(helper, meta);
    var fg = document.getElementById('essayRingFg'), nEl = document.getElementById('essayRingN'), ring = document.getElementById('essayRing');
    var C = 2 * Math.PI * 19;
    fg.style.strokeDasharray = C;
    function paint(){
      var t = input.value, words = (t.trim().match(/[A-Za-z0-9][A-Za-z0-9'’-]*/g) || []).length;
      var paras = t.split(/\n\s*\n/).map(function(p){ return p.trim(); }).filter(Boolean);
      var starts = function(s){ return paras.some(function(p){ return p.indexOf(s) === 0 && p.length > s.length + 20; }); };
      var intro = paras.length && !/^(On the one hand|On the other hand|In conclusion)/.test(paras[0]) && (paras[0].match(/\S+/g) || []).length >= 15;
      var got = {intro: !!intro, one: starts('On the one hand'), two: starts('On the other hand'), ex: /\b(for example|for instance|such as|e\.g\.)/i.test(t), concl: starts('In conclusion')};
      document.querySelectorAll('#essayChecks li').forEach(function(li){ li.classList.toggle('on', !!got[li.getAttribute('data-k')]); });
      var p = Math.min(1, words / 250);
      fg.style.strokeDashoffset = C * (1 - p);
      nEl.textContent = words;
      ring.className = 'eh-ring' + (words > 250 ? ' over' : words >= 200 ? ' good' : '');
    }
    input.addEventListener('input', paint);
    setTimeout(paint, 300);
    var respin = document.getElementById('essayRespinBtn');
    if(respin) respin.addEventListener('click', function(){ setTimeout(paint, 50); });
  })();

  // ---------- Sample answer: hide / show (remembered) ----------
  (function(){
    var panel = document.querySelector('.essay-sample-panel'), head = panel && panel.querySelector('.essay-sample-head');
    if(!panel || !head) return;
    var btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'essay-sample-toggle'; btn.id = 'essaySampleToggle';
    head.insertAdjacentElement('afterend', btn);
    function paint(){
      var hidden = !!dpLoad('fn-essay-sample-hidden', false);
      panel.classList.toggle('sample-hidden', hidden);
      btn.setAttribute('aria-expanded', hidden ? 'false' : 'true');
      btn.innerHTML = hidden ? DP_ICONS.eye + '<span>Show sample answer</span>' : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.1 10.1 0 0 1 12 20c-7 0-11-8-11-8a18.5 18.5 0 0 1 5.06-5.94M9.9 4.24A9.1 9.1 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg><span>Hide</span>';
    }
    btn.addEventListener('click', function(){ dpSave('fn-essay-sample-hidden', !dpLoad('fn-essay-sample-hidden', false)); paint(); });
    paint();
  })();
