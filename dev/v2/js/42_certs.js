  // ---------- Certificates (/certificates, v183) ----------
  // The test is run by the server (lib/certs.js): it picks the questions, keeps the answers, grades the hand-in and
  // issues the certificate. This page only shows questions and sends back which option was picked. Certificates live
  // in the database, so they follow the account to every device. A draft of the current test's answers is kept in
  // sessionStorage, so a reload in the middle of a test doesn't lose them.
  var DP_CERT_TOPICS = ['Linux', 'Python', 'Networking', 'Git', 'Docker', 'Kubernetes', 'Cloud', 'DevOps'];
  var dpCerts = {data: null, err: '', busy: false, test: null, result: null, timer: null, confirm: false};

  function dpCertWhen(ms){
    var d = Math.max(0, ms - Date.now()), h = Math.floor(d / 3600000), m = Math.ceil((d % 3600000) / 60000);
    if(m === 60){ h++; m = 0; }
    return h ? h + ' h' + (m ? ' ' + m + ' min' : '') : m + ' min';
  }
  function dpCertDay(ms){ return new Date(ms).toLocaleDateString(undefined, {day: 'numeric', month: 'long', year: 'numeric'}); }
  function dpCertUrl(id){ return location.origin + '/cert/' + id; }
  function dpCertLinkedIn(c){
    var d = new Date(c.issued_at);
    return 'https://www.linkedin.com/profile/add?startTask=CERTIFICATION_NAME' +
      '&name=' + encodeURIComponent('Stackwise ' + c.topic + ' certificate') + '&organizationName=Stackwise' +
      '&issueYear=' + d.getFullYear() + '&issueMonth=' + (d.getMonth() + 1) +
      '&certUrl=' + encodeURIComponent(dpCertUrl(c.id)) + '&certId=' + encodeURIComponent(c.id);
  }
  function dpCertChapterLink(docId){
    var ids = window.DP_CH_IDS || {};
    for(var k in ids){ if(ids[k] === docId){ var p = k.split(':'); var tp = p[0], n = parseInt(p[1], 10);
      var ch = currentLearn()[tp] && currentLearn()[tp].chapters[n];
      return '<a href="/docs/' + tp.toLowerCase() + '/' + (n + 1) + '" data-docs-topic="' + tp + '" data-docs-ch="' + n + '">' + dpEsc(tp + ' ' + (n + 1) + ': ' + (ch ? ch.title : '')) + '</a>'; } }
    return '';
  }
  function dpCertSaveDraft(){ try { if(dpCerts.test) sessionStorage.setItem('dp-cert-draft', JSON.stringify({attempt: dpCerts.test.attempt, answers: dpCerts.test.answers})); else sessionStorage.removeItem('dp-cert-draft'); } catch(e){} }
  function dpCertLoadDraft(attempt){ try { var d = JSON.parse(sessionStorage.getItem('dp-cert-draft') || 'null'); return d && d.attempt === attempt ? d.answers : null; } catch(e){ return null; } }

  function dpCertsLoad(){
    if(!dpMe || dpCerts.busy) return;
    dpCerts.busy = true;
    dpApi('GET', '/api/certs').then(function(r){
      dpCerts.busy = false;
      dpCerts.data = r.ok ? r.data : null;
      dpCerts.err = r.ok ? '' : ((r.data && r.data.error) || 'Could not load your certificates.');
      dpRenderCerts();
    });
  }

  function dpRenderCerts(){
    var box = document.getElementById('certsBody');
    if(!box) return;
    if(dpCerts.test){ dpCertRenderTest(box); return; }
    dpCertStopTimer();
    var res = '';
    if(dpCerts.result) res = dpCertResultHtml(dpCerts.result);
    if(!dpMe){
      box.innerHTML = '<div class="cert-grid">' + DP_CERT_TOPICS.map(function(tp){
        return '<div class="cert-card"><div class="cert-card-top">' + catIcon(tp, 'md') + '<b>' + tp + '</b></div><p class="cert-status">10 questions · 15 minutes</p>' +
          '<button type="button" class="btn btn-sm" data-cert-start="' + tp + '">Take the test</button></div>';
      }).join('') + '</div>';
      return;
    }
    if(!dpCerts.data){
      box.innerHTML = res + (dpCerts.err ? '<p class="cert-note cert-err">' + dpEsc(dpCerts.err) + '</p>' : '<p class="cert-note">Loading your certificates…</p>');
      if(!dpCerts.err) dpCertsLoad();
      return;
    }
    var have = {}; (dpCerts.data.certs || []).forEach(function(c){ have[c.topic] = c; });
    var tops = dpCerts.data.topics || {};
    box.innerHTML = res + '<div class="cert-grid">' + DP_CERT_TOPICS.map(function(tp){
      var c = have[tp], t = tops[tp] || {};
      var status, action;
      if(c){
        status = '<span class="cert-earned">' + DP_ICONS.check + 'Earned ' + dpEsc(dpCertDay(c.issued_at)) + ' · ' + c.score + '/' + c.total + '</span>';
        action = '<a class="btn btn-sm btn-grad" href="/cert/' + c.id + '" target="_blank" rel="noopener">View</a>' +
          '<a class="btn btn-sm" href="' + dpCertLinkedIn(c) + '" target="_blank" rel="noopener">Add to LinkedIn</a>' +
          '<button type="button" class="btn btn-sm" data-cert-copy="' + c.id + '">Copy link</button>';
      } else if(t.open){
        status = 'Test in progress: ' + dpCertWhen(t.endsAt) + ' left';
        action = '<button type="button" class="btn btn-sm btn-grad" data-cert-start="' + tp + '">Continue</button>';
      } else if(t.nextAt && t.nextAt > Date.now()){
        status = 'Next try in ' + dpCertWhen(t.nextAt);
        action = '<a class="btn btn-sm" href="/docs/' + tp.toLowerCase() + '/1" data-docs-topic="' + tp + '" data-docs-ch="0">Read the ' + tp + ' Docs</a>';
      } else {
        status = '10 questions · 15 minutes';
        action = '<button type="button" class="btn btn-sm btn-grad" data-cert-start="' + tp + '">Take the test</button>';
      }
      return '<div class="cert-card' + (c ? ' is-earned' : '') + '"><div class="cert-card-top">' + catIcon(tp, 'md') + '<b>' + tp + '</b></div>' +
        '<p class="cert-status">' + status + '</p><div class="cert-actions">' + action + '</div></div>';
    }).join('') + '</div>';
  }

  function dpCertResultHtml(r){
    if(r.passed){
      return '<div class="cert-result ok" role="status"><b>Passed: ' + r.score + ' / ' + r.total + '</b><p>Your ' + dpEsc(r.topic) + ' certificate is ready. Its page is public, so anyone you send the link to can check it.</p>' +
        (r.cert ? '<div class="cert-actions"><a class="btn btn-grad" href="/cert/' + r.cert.id + '" target="_blank" rel="noopener">View certificate</a>' +
          '<a class="btn" href="' + dpCertLinkedIn(r.cert) + '" target="_blank" rel="noopener">Add to LinkedIn</a>' +
          '<button type="button" class="btn" data-cert-copy="' + r.cert.id + '">Copy link</button></div>' : '') + '</div>';
    }
    var seen = {}, links = [];
    (r.review || []).forEach(function(q){ if(!q.ok && !seen[q.ch]){ seen[q.ch] = 1; var a = dpCertChapterLink(q.ch); if(a) links.push('<li>' + a + '</li>'); } });
    return '<div class="cert-result" role="status"><b>' + (r.late ? 'Time ran out' : r.score + ' / ' + r.total + ', you need ' + r.pass) + '</b>' +
      '<p>' + (r.late ? 'The test was handed in after the 15 minutes, so it didn\'t count.' : 'Close. Read these chapters, then try again') + (r.nextAt ? ' in ' + dpCertWhen(r.nextAt) + '.' : '.') + '</p>' +
      (links.length ? '<ul class="cert-review">' + links.join('') + '</ul>' : '') + '</div>';
  }

  function dpCertRenderTest(box){
    var t = dpCerts.test;
    var answered = t.answers.filter(function(a){ return a !== null; }).length;
    box.innerHTML = '<div class="cert-test">' +
      '<div class="cert-test-head"><div><span class="cert-kicker">' + dpEsc(t.topic) + ' certificate test</span>' +
        '<b class="cert-count" id="certCount">' + answered + ' of ' + t.questions.length + ' answered</b></div>' +
        '<span class="cert-timer" id="certTimer" role="timer" aria-live="off"></span></div>' +
      '<ol class="cert-qs">' + t.questions.map(function(q, i){
        return '<li class="cert-q"><p>' + dpEsc(q.q) + '</p><div class="cert-opts" role="group" aria-label="Question ' + (i + 1) + '">' +
          q.o.map(function(o, j){ return '<button type="button" class="cert-opt' + (t.answers[i] === j ? ' on' : '') + '" aria-pressed="' + (t.answers[i] === j) + '" data-cert-q="' + i + '" data-cert-o="' + j + '">' + dpEsc(o) + '</button>'; }).join('') +
        '</div></li>';
      }).join('') + '</ol>' +
      '<div class="cert-submit"><button type="button" class="btn btn-grad" id="certSubmitBtn">' + (dpCerts.confirm ? 'Hand in anyway' : 'Hand in') + '</button>' +
        '<span class="cert-note" id="certSubmitNote">' + (dpCerts.confirm ? (t.questions.length - answered) + ' unanswered. They count as wrong.' : 'You need ' + ((dpCerts.data && dpCerts.data.rules && dpCerts.data.rules.pass) || 8) + ' right to pass.') + '</span></div>' +
    '</div>';
    dpCertStartTimer();
  }
  function dpCertTick(){
    var el = document.getElementById('certTimer');
    if(!dpCerts.test || !el){ dpCertStopTimer(); return; }
    var left = Math.max(0, dpCerts.test.endsAt - Date.now());
    el.textContent = Math.floor(left / 60000) + ':' + ('0' + Math.floor(left % 60000 / 1000)).slice(-2) + ' left';
    el.classList.toggle('low', left < 120000);
    if(left <= 0) dpCertSubmit(true);
  }
  function dpCertStartTimer(){ dpCertStopTimer(); dpCertTick(); dpCerts.timer = setInterval(dpCertTick, 1000); }
  function dpCertStopTimer(){ if(dpCerts.timer){ clearInterval(dpCerts.timer); dpCerts.timer = null; } }

  function dpCertStart(topic){
    if(dpCerts.busy) return;
    dpCerts.busy = true; dpCerts.result = null;
    dpApi('POST', '/api/certs/start', {topic: topic}).then(function(r){
      dpCerts.busy = false;
      if(!r.ok){
        dpCerts.err = (r.data && r.data.error) || 'Could not start the test.';
        dpCerts.data = null; dpCertsLoad(); return;
      }
      var draft = dpCertLoadDraft(r.data.attempt);
      dpCerts.test = {attempt: r.data.attempt, topic: r.data.topic, endsAt: r.data.endsAt, questions: r.data.questions,
        answers: draft && draft.length === r.data.questions.length ? draft : r.data.questions.map(function(){ return null; })};
      dpCerts.confirm = false;
      dpCertSaveDraft();
      dpRenderCerts();
      var top = document.getElementById('certs'); if(top) top.scrollIntoView({block: 'start'});
    });
  }
  function dpCertSubmit(timeUp){
    var t = dpCerts.test;
    if(!t || dpCerts.busy) return;
    var missing = t.answers.filter(function(a){ return a === null; }).length;
    if(missing && !timeUp && !dpCerts.confirm){ dpCerts.confirm = true; dpRenderCerts(); return; }
    dpCerts.busy = true;
    var btn = document.getElementById('certSubmitBtn'); if(btn) btn.disabled = true;
    dpCertStopTimer();
    dpApi('POST', '/api/certs/submit', {attempt: t.attempt, answers: t.answers}).then(function(r){
      dpCerts.busy = false;
      if(!r.ok && r.status === 0){                 // offline: keep the test, try again from the button
        if(btn) btn.disabled = false;
        var note = document.getElementById('certSubmitNote'); if(note) note.textContent = 'No connection. Your answers are kept; hand in again when you\'re back online.';
        dpCertStartTimer(); return;
      }
      dpCerts.test = null; dpCerts.confirm = false; dpCertSaveDraft();
      dpCerts.result = r.ok ? r.data : {topic: t.topic, score: 0, total: t.questions.length, pass: 8, passed: false, review: [], late: false};
      if(!r.ok) dpCerts.err = (r.data && r.data.error) || '';
      if(r.ok && r.data.passed) dpAwardXp(50, 'Certificate: ' + t.topic, 'cert:' + t.topic);
      dpCerts.data = null;
      dpRenderCerts();
      var top = document.getElementById('certs'); if(top) top.scrollIntoView({block: 'start'});
    });
  }

  document.addEventListener('click', function(e){
    var b = e.target.closest && e.target.closest('#certs [data-cert-start], #certs [data-cert-q], #certs #certSubmitBtn, #certs [data-cert-copy]');
    if(!b) return;
    if(b.hasAttribute('data-cert-start')){
      if(dpMe) dpCertStart(b.getAttribute('data-cert-start'));
      else { dpSignInFor = 'certs'; dpSignInNext = DP_ROUTING ? '/certificates' : ''; dpOpenSignIn('', true); }   // a certificate is issued to an account
      return;
    }
    if(b.id === 'certSubmitBtn'){ dpCertSubmit(false); return; }
    if(b.hasAttribute('data-cert-copy')){
      var url = dpCertUrl(b.getAttribute('data-cert-copy'));
      var done = function(){ b.textContent = 'Copied'; setTimeout(function(){ b.textContent = 'Copy link'; }, 1600); };
      try { navigator.clipboard.writeText(url).then(done, function(){ b.textContent = url; }); } catch(err){ b.textContent = url; }
      return;
    }
    if(!dpCerts.test) return;
    var qi = parseInt(b.getAttribute('data-cert-q'), 10), oi = parseInt(b.getAttribute('data-cert-o'), 10);
    dpCerts.test.answers[qi] = dpCerts.test.answers[qi] === oi ? null : oi;
    dpCerts.confirm = false;
    dpCertSaveDraft();
    b.parentNode.querySelectorAll('.cert-opt').forEach(function(x, j){ var on = dpCerts.test.answers[qi] === j; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    var answered = dpCerts.test.answers.filter(function(a){ return a !== null; }).length;
    var cnt = document.getElementById('certCount'); if(cnt) cnt.textContent = answered + ' of ' + dpCerts.test.questions.length + ' answered';
    var sb = document.getElementById('certSubmitBtn'); if(sb) sb.textContent = 'Hand in';
    var note = document.getElementById('certSubmitNote'); if(note) note.textContent = 'You need ' + ((dpCerts.data && dpCerts.data.rules && dpCerts.data.rules.pass) || 8) + ' right to pass.';
  });

  var dpCertsPagePrev = dpOnPage;
  dpOnPage = function(id){
    var r = dpCertsPagePrev.apply(this, arguments);
    if(id === 'certs'){ if(!dpCerts.test) dpCerts.data = null; dpRenderCerts(); }
    else dpCertStopTimer();
    return r;
  };
  dpWhenMe(function(){ if(dpCurrentPage === 'certs') dpRenderCerts(); });
