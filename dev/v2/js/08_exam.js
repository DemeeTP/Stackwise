
  // ---------- Exam: bigger pool (video-test questions), fresh generated questions,
  // ---------- timestamp links on mistakes, eye toggles, close button, XP ----------
  // Called from buildQ() (which runs before the rest of this layer), so it only uses
  // window.__DP_DATA and hoisted helpers.
  var dpVideoBankCache = null;
  function dpVideoBankItems(){
    if(dpVideoBankCache) return dpVideoBankCache;
    var data = window.__DP_DATA || {};
    var e = function(s){ return escapeHtml(String(s)); };
    dpVideoBankCache = (data.tests || []).filter(function(q){ return q.cat !== 'HTML'; }).map(function(q){
      var item = {
        cat: q.cat, q: e(q.q).replace(/\n/g, '<br>'), a: '<b>' + e(q.a) + '</b> - ' + e(q.why),
        src: {v: q.v, t: q.t, ch: q.ch}, vq: q.id
      };
      if(q.type === 'text'){ item.type = 'text'; item.answerGroups = q.answerGroups; item.minCorrect = 1; }
      else item.opts = q.opts.map(e);
      return item;
    });
    return dpVideoBankCache;
  }

  function dpRand(n){ return Math.floor(Math.random() * n); }
  function dpPermSym(d){ return (d & 4 ? 'r' : '-') + (d & 2 ? 'w' : '-') + (d & 1 ? 'x' : '-'); }
  // Freshly generated questions (new numbers every exam), all computed, so always correct.
  var DP_GENERATORS = {
    Linux: [
      function(){
        var pool = [7, 6, 5, 4, 0];
        var o = [7, 6, 5][dpRand(3)], g = pool[dpRand(4)], w = pool[1 + dpRand(4)];
        var oct = '' + o + g + w;
        var sym = dpPermSym(o) + dpPermSym(g) + dpPermSym(w);
        var wrong = {};
        [[g, o, w], [o, w, g], [7 - o, g, w], [o, 7 - g, 7 - w], [w, g, o]].forEach(function(p){
          var s = dpPermSym(p[0]) + dpPermSym(p[1]) + dpPermSym(p[2]);
          if(s !== sym) wrong[s] = true;
        });
        var opts = Object.keys(wrong).slice(0, 3);
        while(opts.length < 3){ var r = dpPermSym(dpRand(8)) + dpPermSym(dpRand(8)) + dpPermSym(dpRand(8)); if(r !== sym && opts.indexOf(r) < 0) opts.push(r); }
        return {cat: 'Linux', q: 'After <code>chmod ' + oct + ' report.txt</code>, what does <code>ls -l</code> show as the permission bits?', a: '<b>' + sym + '</b> - Each digit is owner, group, others; 4 = r, 2 = w, 1 = x, so ' + o + ' = ' + dpPermSym(o) + ', ' + g + ' = ' + dpPermSym(g) + ', ' + w + ' = ' + dpPermSym(w) + '.', opts: opts, gen: true};
      },
      function(){
        var digits = [dpRand(8), dpRand(8), dpRand(8)];
        digits[0] = [7, 6, 5, 4][dpRand(4)];
        var sym = dpPermSym(digits[0]) + dpPermSym(digits[1]) + dpPermSym(digits[2]);
        var ans = digits.join('');
        var set = {}; set[ans] = true;
        var opts = [];
        while(opts.length < 3){
          var d = digits.slice(); var k = dpRand(3); d[k] = (d[k] + 1 + dpRand(6)) % 8;
          var s = d.join(''); if(!set[s]){ set[s] = true; opts.push(s); }
        }
        return {cat: 'Linux', q: 'Which numeric mode gives a file the permissions <code>' + sym + '</code>?', a: '<b>' + ans + '</b> - Add r=4, w=2, x=1 for each group of three: ' + dpPermSym(digits[0]) + ' = ' + digits[0] + ', ' + dpPermSym(digits[1]) + ' = ' + digits[1] + ', ' + dpPermSym(digits[2]) + ' = ' + digits[2] + '.', opts: opts, gen: true};
      }
    ],
    Networking: [
      function(){
        var n = 22 + dpRand(9); // /22 .. /30
        var hosts = Math.pow(2, 32 - n) - 2;
        var opts = [Math.pow(2, 32 - n), Math.pow(2, 32 - n) - 1, Math.pow(2, 31 - n) - 2].map(String);
        var a = String(hosts);
        opts = opts.filter(function(x, i, arr){ return x !== a && arr.indexOf(x) === i; });
        while(opts.length < 3){ var r = String(Math.pow(2, 33 - n) - 2 + opts.length); if(r !== a && opts.indexOf(r) < 0) opts.push(r); }
        var third = 10 + dpRand(200);
        return {cat: 'Networking', q: 'How many usable host addresses are in the subnet <code>10.0.' + third + '.0/' + n + '</code>?', a: '<b>' + a + '</b> - A /' + n + ' leaves ' + (32 - n) + ' host bits: 2^' + (32 - n) + ' = ' + Math.pow(2, 32 - n) + ' addresses, minus the network and broadcast addresses.', opts: opts, gen: true};
      },
      function(){
        var ports = [['SSH', 22], ['HTTP', 80], ['HTTPS', 443], ['DNS', 53], ['SMTP', 25], ['PostgreSQL', 5432], ['MySQL', 3306], ['Redis', 6379], ['RDP', 3389], ['FTP (control)', 21]];
        var p = ports[dpRand(ports.length)];
        var others = dpShuffle(ports.filter(function(x){ return x[1] !== p[1]; })).slice(0, 3).map(function(x){ return String(x[1]); });
        return {cat: 'Networking', q: 'Which port does ' + p[0] + ' use by default?', a: '<b>' + p[1] + '</b> - ' + p[0] + ' listens on port ' + p[1] + ' unless it has been configured otherwise.', opts: others, gen: true};
      },
      function(){
        var priv = [['10.' + dpRand(256) + '.' + dpRand(256) + '.' + (1 + dpRand(254)), '10.0.0.0/8'], ['172.' + (16 + dpRand(16)) + '.' + dpRand(256) + '.' + (1 + dpRand(254)), '172.16.0.0/12'], ['192.168.' + dpRand(256) + '.' + (1 + dpRand(254)), '192.168.0.0/16']];
        var pick = priv[dpRand(3)];
        var pub = ['8.8.' + dpRand(256) + '.' + (1 + dpRand(254)), '172.' + (32 + dpRand(60)) + '.' + dpRand(256) + '.' + (1 + dpRand(254)), '192.169.' + dpRand(256) + '.' + (1 + dpRand(254)), '11.' + dpRand(256) + '.' + dpRand(256) + '.' + (1 + dpRand(254)), '172.' + (1 + dpRand(15)) + '.' + dpRand(256) + '.' + (1 + dpRand(254))];
        return {cat: 'Networking', q: 'Which of these is a private (RFC 1918) IP address?', a: '<b>' + pick[0] + '</b> - It falls inside ' + pick[1] + '. The private ranges are 10.0.0.0/8, 172.16.0.0/12 and 192.168.0.0/16.', opts: dpShuffle(pub).slice(0, 3), gen: true};
      }
    ],
    Python: [
      function(){
        var arr = dpShuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 6); // distinct values, so every option differs
        var i = dpRand(3), j = i + 2 + dpRand(3);
        var fmt = function(a){ return '[' + a.join(', ') + ']'; };
        var ans = fmt(arr.slice(i, j));
        var cands = [fmt(arr.slice(i, j + 1)), fmt(arr.slice(i + 1, j + 1)), fmt(arr.slice(Math.max(0, i - 1), j)), fmt(arr.slice(i + 1, j)), fmt(arr.slice(i, j - 1))];
        var opts = cands.filter(function(c, k){ return c !== ans && cands.indexOf(c) === k; }).slice(0, 3);
        for(var e2 = 1; opts.length < 3 && e2 < 6; e2++){ var x2 = fmt(arr.slice(Math.max(0, i - e2), j + e2)); if(x2 !== ans && opts.indexOf(x2) < 0) opts.push(x2); }
        return {cat: 'Python', q: 'What does <code>nums[' + i + ':' + j + ']</code> return when <code>nums = ' + fmt(arr) + '</code>?', a: '<b>' + ans + '</b> - Slicing starts at index ' + i + ' (included) and stops before index ' + j + ' (excluded); indexes start at 0.', opts: opts, gen: true};
      },
      function(){
        var a = 7 + dpRand(30), b = 2 + dpRand(5);
        var ops = [['//', Math.floor(a / b), 'floor division drops the remainder'], ['%', a % b, 'the modulo operator gives the remainder'], ['**', Math.pow(b, 2), null]];
        var k = dpRand(2);
        var op = ops[k];
        var ans = String(op[1]);
        var cand = [String(Math.floor(a / b)), String(a % b), String((a / b).toFixed(2).replace(/\.?0+$/, '')), String(a * b), String(Math.floor(a / b) + 1)];
        var opts = cand.filter(function(c, i2){ return c !== ans && cand.indexOf(c) === i2; }).slice(0, 3);
        for(var f = 1; opts.length < 3; f++){ var x = String(a + b + f); if(x !== ans && opts.indexOf(x) < 0) opts.push(x); }
        return {cat: 'Python', q: 'What is the value of <code>' + a + ' ' + op[0] + ' ' + b + '</code> in Python 3?', a: '<b>' + ans + '</b> - ' + a + ' ' + op[0] + ' ' + b + ': ' + op[2] + '.', opts: opts, gen: true};
      }
    ]
  };
  function dpGeneratedItem(cat){
    var gens = DP_GENERATORS[cat];
    if(!gens) return null;
    var item = gens[dpRand(gens.length)]();
    item._short = shortAnswer(item.a);
    return item;
  }
  var EXAM_SEEN_KEY = 'fn-exam-seen';
  function dpPickExamSet(){
    var seed = Date.now() + '-' + Math.floor(Math.random() * 1e6);
    var seen = dpLoad(EXAM_SEEN_KEY, []);
    var picks = [], used = [];
    CATS.forEach(function(cat){
      var items = byCat[cat] || [];
      var fresh = dpShuffle(items.filter(function(it){ return seen.indexOf(it.q) < 0; }));
      var stale = dpShuffle(items.filter(function(it){ return seen.indexOf(it.q) > -1; }));
      var gen = dpGeneratedItem(cat);
      var chosen = fresh.concat(stale).slice(0, gen ? EXAM_PER_CAT - 1 : EXAM_PER_CAT);
      if(gen) chosen.push(gen);
      chosen.forEach(function(item, i){
        picks.push({item: item, id: 'exam-' + seed + '-' + cat + '-' + i});
        if(!item.gen) used.push(item.q);
      });
    });
    // Remember the last two exams' questions so the next ones steer away from them.
    dpSave(EXAM_SEEN_KEY, used.concat(seen).slice(0, 60));
    return dpShuffle(picks);
  }
  function dpExamSourceHtml(item){
    if(!item || !item.src) return '';
    return '<div>' + dpWatchAtHtml(item.src) + '</div>';
  }
  // Self-contained (no DP_ICONS): exam/essay history renders before this layer initialises.
  function dpEyeBtn(open, label){
    var eye = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>';
    var eyeOff = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><path d="M14.12 14.12a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>';
    return '<button type="button" class="eye-btn' + (open ? ' on' : '') + '" aria-pressed="' + (open ? 'true' : 'false') + '" title="' + (open ? 'Hide' : 'Show') + ' ' + label + '" aria-label="' + (open ? 'Hide' : 'Show') + ' ' + label + '">' + (open ? eyeOff : eye) + '</button>';
  }
