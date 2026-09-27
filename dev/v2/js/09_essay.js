
  // ---------- Essay: written sample answers + an offline writing checklist ----------
  function dpEssayEntry(topicText){
    var list = (window.__DP_DATA && window.__DP_DATA.essays) || [];
    for(var i = 0; i < list.length; i++) if(list[i].q === topicText) return list[i];
    return null;
  }
  var DP_STOP = ('a about above after again against all am an and any are as at be because been before being below between both but by can could did do does doing down during each few for from further had has have having he her here hers him his how i if in into is it its itself just me more most my no nor not now of off on once only or other our ours out over own same she should so some such than that the their theirs them then there these they this those through to too under until up very was we were what when where which while who whom why will with would you your yours also may might must one others some many much even still however').split(' ');
  var DP_LINKERS = ['however', 'moreover', 'furthermore', 'therefore', 'as a result', 'although', 'though', 'while', 'whereas', 'because', 'since', 'in addition', 'consequently', 'for example', 'for instance', 'such as', 'nevertheless', 'on balance', 'overall', 'in contrast', 'similarly', 'as well as', 'this means', 'which means', 'not only', 'firstly', 'secondly', 'finally', 'thus', 'hence', 'despite', 'in fact'];
  function dpLocalGradeEssay(topicText, text){
    var entry = dpEssayEntry(topicText);
    var keywords = entry ? entry.keywords : topicText.toLowerCase().match(/[a-z]{6,}/g) || [];
    var lower = ' ' + text.toLowerCase().replace(/\s+/g, ' ') + ' ';
    var paras = text.split(/\n\s*\n/).map(function(p){ return p.trim(); }).filter(Boolean);
    var words = text.match(/[A-Za-z][A-Za-z'-]*/g) || [];
    var n = words.length;
    var sentences = text.replace(/\n+/g, ' ').replace(/([.!?])\s+/g, '$1\n').split('\n').map(function(s){ return s.trim(); }).filter(function(s){ return /[a-z]/i.test(s); });
    var pStart = function(prefix){ for(var i = 0; i < paras.length; i++) if(paras[i].indexOf(prefix) === 0) return {i: i, p: paras[i]}; return null; };
    var one = pStart('On the one hand'), two = pStart('On the other hand'), concl = pStart('In conclusion');
    var wc = function(p){ return (p.match(/[A-Za-z][A-Za-z'-]*/g) || []).length; };
    var fb = {};

    // Content (0-6)
    var kwHits = keywords.filter(function(k){ return lower.indexOf(k.toLowerCase()) > -1; });
    var kwScore = Math.min(2, kwHits.length / Math.max(3, keywords.length * 0.5) * 2);
    var bothViews = (one && wc(one.p) >= 35 ? 1 : 0) + (two && wc(two.p) >= 35 ? 1 : 0);
    var hasExample = /\b(for example|for instance|such as|e\.g\.)/i.test(text);
    var hasOpinion = concl && (/\b(i believe|i think|in my (view|opinion)|i would argue|personally|i feel|i am convinced|my view)\b/i.test(concl.p) || wc(concl.p) >= 25);
    var content = Math.round(kwScore + bothViews + (hasExample ? 1 : 0) + (hasOpinion ? 1 : 0));
    content = Math.max(0, Math.min(6, content));
    var cNotes = [];
    if(kwHits.length < Math.max(3, keywords.length * 0.4)) cNotes.push('Stay closer to the question: use its key ideas (' + keywords.slice(0, 4).join(', ') + ').');
    if(bothViews < 2) cNotes.push('Develop both views in their own paragraph (35+ words each).');
    if(!hasExample) cNotes.push('Add a concrete example ("For example, ...").');
    if(!hasOpinion) cNotes.push('State your own opinion clearly in the conclusion.');
    fb.content = cNotes.length ? cNotes.join(' ') : 'Both views are developed, with an example and a clear opinion.';

    // Organization (0-4)
    var intro = paras.length && !/^(On the one hand|On the other hand|In conclusion)/.test(paras[0]) && wc(paras[0]) >= 15;
    var ordered = one && two && concl && one.i < two.i && two.i < concl.i;
    var linkers = DP_LINKERS.filter(function(l){ return lower.indexOf(' ' + l + ' ') > -1 || lower.indexOf(' ' + l + ',') > -1; });
    var org = (intro ? 1 : 0) + (ordered ? 1 : 0) + (paras.length >= 4 ? 1 : 0) + (linkers.length >= 3 ? 1 : 0);
    var oNotes = [];
    if(!intro) oNotes.push('Open with a short introduction of your own (15+ words).');
    if(!ordered) oNotes.push('Keep the three required paragraph starters, in order.');
    if(paras.length < 4) oNotes.push('Separate your paragraphs with a blank line.');
    if(linkers.length < 3) oNotes.push('Use more linking words (however, as a result, moreover...).');
    fb.organization = oNotes.length ? oNotes.join(' ') : 'Clear structure with an introduction, both views and a conclusion, linked well (' + linkers.slice(0, 3).join(', ') + ').';

    // Vocabulary (0-5)
    var content_words = words.map(function(w){ return w.toLowerCase(); }).filter(function(w){ return w.length > 2 && DP_STOP.indexOf(w) < 0; });
    var uniq = {}; content_words.forEach(function(w){ uniq[w] = (uniq[w] || 0) + 1; });
    var ttr = content_words.length ? Object.keys(uniq).length / content_words.length : 0;
    var avgLen = content_words.length ? content_words.join('').length / content_words.length : 0;
    var longWords = Object.keys(uniq).filter(function(w){ return w.length >= 9; }).length;
    var topWord = Object.keys(uniq).sort(function(a, b){ return uniq[b] - uniq[a]; })[0];
    var kwLower = keywords.map(function(k){ return k.toLowerCase(); });
    var repeated = topWord && uniq[topWord] / Math.max(1, n) > 0.035 && kwLower.indexOf(topWord) < 0;
    var vocab = 1 + (ttr >= 0.62 ? 2 : ttr >= 0.52 ? 1.5 : ttr >= 0.45 ? 1 : 0.5) + (avgLen >= 6.2 ? 1 : avgLen >= 5.4 ? 0.5 : 0) + (longWords >= 8 ? 1 : longWords >= 4 ? 0.5 : 0) - (repeated ? 0.5 : 0);
    vocab = Math.max(0, Math.min(5, Math.round(vocab)));
    var vNotes = [];
    if(ttr < 0.52) vNotes.push('Vary your words more; several are repeated.');
    if(repeated) vNotes.push('"' + topWord + '" appears ' + uniq[topWord] + ' times; try synonyms.');
    if(longWords < 4) vNotes.push('Use a few more precise, topic-specific words.');
    fb.vocabulary = vNotes.length ? vNotes.join(' ') : 'A good range of vocabulary with little repetition.';

    // Grammar & accuracy (0-5): checklist of common, detectable problems
    var gram = 5, gNotes = [];
    var lowerStarts = sentences.filter(function(s){ return /^[a-z]/.test(s); }).length;
    if(lowerStarts){ gram -= Math.min(1.5, lowerStarts * 0.5); gNotes.push(lowerStarts + ' sentence' + (lowerStarts > 1 ? 's start' : ' starts') + ' with a lowercase letter.'); }
    if(/(^|[\s(])i([\s,.'!?]|$)/.test(text)){ gram -= 0.5; gNotes.push('Write "I" as a capital letter.'); }
    var errs = [
      [/\balot\b/i, '"alot" should be "a lot".'], [/\b(could|would|should) of\b/i, 'Use "could have", not "could of".'],
      [/\bmore (better|worse|easier|faster)\b/i, 'Drop "more" before a comparative ("better", not "more better").'],
      [/\b(informations|advices|equipments|softwares|feedbacks|knowledges)\b/i, 'Some nouns are uncountable (information, advice, software, equipment).'],
      [/\bpeoples\b/i, '"people" is already plural.'], [/\ban (?![aeiouh])[a-z]/i, 'Use "a" before a consonant sound.'],
      [/\b(\w+) \1\b/i, 'A word is repeated twice in a row.'], [/ [,.;:!?]/, 'Remove the space before punctuation.'],
      [/[a-z][,;][A-Za-z]/, 'Add a space after commas.'], [/\b(it's|its) own\b/i, null], [/\bthere (is|are) (a lot|many) of\b/i, null]
    ];
    var errHits = 0;
    errs.forEach(function(r){ if(r[1] && r[0].test(text)){ errHits++; gNotes.push(r[1]); } });
    gram -= Math.min(2.5, errHits * 0.5);
    var avgSent = sentences.length ? n / sentences.length : 0;
    if(avgSent > 32){ gram -= 1; gNotes.push('Some sentences are very long; split them up.'); }
    else if(avgSent && avgSent < 9){ gram -= 0.5; gNotes.push('Many sentences are very short; combine some with linking words.'); }
    if(!/\b(which|who|that|although|because|if|when|while|unless|whereas)\b/i.test(text)){ gram -= 0.5; gNotes.push('Try some complex sentences (which, although, because, if...).'); }
    if(!/[.!?]\s*$/.test(text.trim())){ gram -= 0.5; gNotes.push('End the essay with a full stop.'); }
    gram = Math.max(0, Math.min(5, Math.round(gram)));
    fb.grammar = gNotes.length ? gNotes.join(' ') : 'No common errors found; good sentence variety.';

    var total = content + org + vocab + gram;
    var weakest = [['content', content / 6], ['organization', org / 4], ['vocabulary', vocab / 5], ['grammar', gram / 5]].sort(function(a, b){ return a[1] - b[1]; })[0][0];
    var overall = (total >= 16 ? 'A strong, well-organized answer.' : total >= 11 ? 'A solid answer with room to improve.' : 'The essay needs more work on the basics.') +
      ' Most useful next step: ' + (fb[weakest].split('. ')[0].replace(/\.$/, '')) + '.';
    return {
      content: {score: content, feedback: fb.content}, organization: {score: org, feedback: fb.organization},
      vocabulary: {score: vocab, feedback: fb.vocabulary}, grammar: {score: gram, feedback: fb.grammar},
      overall: overall, local: true
    };
  }
  function dpEssaySampleHtml(sample){
    var paras = sample.split(/\n{2,}/).map(function(p){ return p.trim(); }).filter(Boolean);
    var words = sample.trim().split(/\s+/).length;
    return '<div class="essay-sample-meta"><span class="pill"><b>' + words + '</b> words</span><span class="pill"><b>' + paras.length + '</b> paragraphs</span></div>' +
      paras.map(function(p){
        var m = p.match(/^(On the one hand,|On the other hand,|In conclusion,)([\s\S]*)$/);
        return '<p>' + (m ? '<b class="starter">' + escapeHtml(m[1]) + '</b>' + escapeHtml(m[2]) : escapeHtml(p)) + '</p>';
      }).join('');
  }
