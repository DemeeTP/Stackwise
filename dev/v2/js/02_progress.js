
  // ---------- XP, levels, streaks, stats ----------
  var XP_KEY = 'fn-xp-v1';
  var dpProg = dpLoad(XP_KEY, null);
  if(!dpProg || typeof dpProg !== 'object') dpProg = {};
  dpProg.total = dpProg.total || 0;
  dpProg.log = Array.isArray(dpProg.log) ? dpProg.log : [];
  dpProg.once = dpProg.once || {};
  dpProg.days = dpProg.days || {};
  dpProg.dayXp = dpProg.dayXp || {};
  dpProg.stats = dpProg.stats || {};
  dpProg.first = dpProg.first || Date.now();
  function dpSaveProg(){ dpSave(XP_KEY, dpProg); }

  var DP_LEVEL_NAMES = ['Newcomer', 'Shell explorer', 'Commit crafter', 'Script writer', 'Container wrangler', 'Pipeline builder', 'Cluster captain', 'Cloud architect', 'Automation ace', 'DevOps pro'];
  function dpLevelFloor(level){ return 50 * level * (level - 1); } // L1:0, L2:100, L3:300, L4:600, L5:1000 ...
  function dpLevelInfo(xp){
    var level = 1;
    while(dpLevelFloor(level + 1) <= xp) level++;
    var floor = dpLevelFloor(level), next = dpLevelFloor(level + 1);
    return {
      level: level, name: DP_LEVEL_NAMES[Math.min(level - 1, DP_LEVEL_NAMES.length - 1)],
      into: xp - floor, span: next - floor, pct: Math.round((xp - floor) / (next - floor) * 100), next: next
    };
  }
  function dpStat(name, inc){
    dpProg.stats[name] = (dpProg.stats[name] || 0) + (inc === undefined ? 1 : inc);
    dpSaveProg();
  }
  // Award XP once per onceKey (if given). Returns the amount awarded.
  function dpAwardXp(amount, why, onceKey, quiet){
    amount = Math.round(amount || 0);
    if(amount <= 0) return 0;
    if(onceKey){
      if(dpProg.once[onceKey]) return 0;
      dpProg.once[onceKey] = Date.now();
    }
    var before = dpLevelInfo(dpProg.total).level;
    dpProg.total += amount;
    var today = dpDayKey();
    dpProg.dayXp[today] = (dpProg.dayXp[today] || 0) + amount;
    dpProg.days[today] = true;
    dpProg.log.unshift({ts: Date.now(), n: amount, why: why});
    if(dpProg.log.length > 120) dpProg.log.length = 120;
    dpSaveProg();
    var after = dpLevelInfo(dpProg.total);
    if(!quiet) dpToast('<span class="xp">+' + amount + ' XP</span><span>' + dpEsc(why) + '</span>');
    if(after.level > before){
      setTimeout(function(){ dpToast('<span class="xp">Level ' + after.level + '!</span><span>You are now a ' + dpEsc(after.name) + '</span>', 3800); }, 500);
    }
    dpRefreshChrome();
    return amount;
  }
  function dpStreak(){
    var n = 0;
    // Today counts once you've visited today (always true after load); a streak survives
    // until the end of a day you skipped.
    for(var i = 0; i < 4000; i++){
      if(dpProg.days[dpDayKey(dpDaysAgo(i))]) n++;
      else if(i === 0) continue;
      else break;
    }
    return n;
  }
  function dpBestStreak(){
    var keys = Object.keys(dpProg.days).sort();
    var best = 0, run = 0, prev = null;
    keys.forEach(function(k){
      var d = new Date(k + 'T12:00:00');
      if(prev && Math.round((d - prev) / 86400000) === 1) run++; else run = 1;
      if(run > best) best = run;
      prev = d;
    });
    return best;
  }
  function dpMarkVisit(){
    var today = dpDayKey();
    dpProg.last = Date.now();
    if(!dpProg.days[today]){
      dpProg.days[today] = true;
      dpSaveProg();
      var s = dpStreak();
      dpAwardXp(5, s > 1 ? 'Day ' + s + ' of your streak' : 'Daily visit', 'visit:' + today);
    } else {
      dpSaveProg();
    }
  }

  // Badges are computed from what's already tracked, so they can never drift out of sync.
  // Counting badges carry cur/goal so the profile can show how close you are.
  var DP_LAUNCH = new Date('2026-09-27T00:00:00');
  function dpBadges(){
    var st = dpProg.stats;
    var read = dpReadChapters().length;
    var L = currentLearn(), totalCh = 0, topicsTouched = 0, topicDone = false;
    DP_TOPICS.forEach(function(tp){
      var td = L[tp]; if(!td) return;
      var n = td.chapters.length, r = 0;
      td.chapters.forEach(function(c, i){ if(dpIsRead(tp, i)) r++; });
      totalCh += n; if(r) topicsTouched++; if(n && r === n) topicDone = true;
    });
    var vt = typeof dpVideoTestStats === 'function' ? dpVideoTestStats() : {passed: 0};
    var cs = typeof dpCourseStats === 'function' ? dpCourseStats() : {done: 0};
    var lv = dpLevelInfo(dpProg.total).level, best = dpBestStreak();
    var chN = typeof dpChDoneCount === 'function' ? dpChDoneCount() : 0;
    var hours = (dpProg.log || []).map(function(l){ return new Date(l.ts).getHours(); });
    var firstMonth = Object.keys(dpProg.days).some(function(k){ var d = new Date(k + 'T12:00:00'); return d >= DP_LAUNCH && d - DP_LAUNCH < 31 * 86400000; });
    var c = function(id, cat, name, desc, cur, goal){ return {id: id, cat: cat, name: name, desc: desc, ok: cur >= goal, cur: Math.min(cur, goal), goal: goal}; };
    return [
      c('first-chapter', 'Docs', 'First chapter', 'Read a Docs chapter', read, 1),
      c('ten-chapters', 'Docs', 'Bookworm', 'Read 10 chapters', read, 10),
      c('chapters-25', 'Docs', 'Scholar', 'Read 25 chapters', read, 25),
      c('topic-master', 'Docs', 'Topic master', 'Read every chapter of one topic', topicDone ? 1 : 0, 1),
      c('explorer', 'Docs', 'Explorer', 'Read a chapter in all ' + DP_TOPICS.length + ' topics', topicsTouched, DP_TOPICS.length),
      c('librarian', 'Docs', 'Librarian', 'Read all ' + totalCh + ' chapters', read, totalCh || 1),
      c('first-video', 'Videos', 'Press play', 'Watch a video to the end', st.videosWatched || 0, 1),
      c('videos-5', 'Videos', 'Binge learner', 'Watch 5 videos', st.videosWatched || 0, 5),
      c('videos-15', 'Videos', 'Marathon', 'Watch 15 videos', st.videosWatched || 0, 15),
      c('course', 'Videos', 'Course finisher', 'Finish a course', cs.done, 1),
      c('courses-5', 'Videos', 'Collector', 'Finish 5 courses', cs.done, 5),
      c('first-test', 'Tests', 'Tested', 'Finish a video test', st.testsTaken || 0, 1),
      c('perfect-test', 'Tests', 'Flawless', 'Get every question right on a test', st.perfectTests || 0, 1),
      c('tests-5', 'Tests', 'Quiz whiz', 'Pass 5 video tests', vt.passed, 5),
      c('tests-15', 'Tests', 'Test machine', 'Pass 15 video tests', vt.passed, 15),
      c('first-exam', 'Exam', 'Exam day', 'Submit an exam', st.examsTaken || 0, 1),
      c('exam-80', 'Exam', 'Top marks', 'Score 80%+ on an exam', (st.bestExamPct || 0) >= 80 ? 1 : 0, 1),
      c('exam-100', 'Exam', 'Perfectionist', 'Score 100% on an exam', (st.bestExamPct || 0) >= 100 ? 1 : 0, 1),
      c('exams-5', 'Exam', 'Exam veteran', 'Submit 5 exams', st.examsTaken || 0, 5),
      c('essay', 'Writing', 'Wordsmith', 'Submit an essay', st.essays || 0, 1),
      c('essays-5', 'Writing', 'Author', 'Submit 5 essays', st.essays || 0, 5),
      // (older Terminal Labs drill counts still count, so nobody loses a badge)
      c('drills-10', 'Challenges', 'Warm-up', 'Finish 3 challenges', (st.drillsCorrect || 0) >= 10 ? 3 : chN, 3),
      c('drills-50', 'Challenges', 'Terminal native', 'Finish 15 challenges', (st.drillsCorrect || 0) >= 50 ? 15 : chN, 15),
      c('drills-200', 'Challenges', 'Shell wizard', 'Finish 40 challenges', (st.drillsCorrect || 0) >= 200 ? 40 : chN, 40),
      c('streak-3', 'Streaks', 'On a roll', '3-day streak', best, 3),
      c('streak-7', 'Streaks', 'Week warrior', '7-day streak', best, 7),
      c('streak-14', 'Streaks', 'Fortnight', '14-day streak', best, 14),
      c('streak-30', 'Streaks', 'Unstoppable', '30-day streak', best, 30),
      c('level-3', 'Levels', 'Getting serious', 'Reach level 3', lv, 3),
      c('level-5', 'Levels', 'Rising', 'Reach level 5', lv, 5),
      c('level-10', 'Levels', 'Legend', 'Reach level 10', lv, 10),
      c('reviewer', 'Community', 'Reviewer', 'Review a video or course', st.reviews || 0, 1),
      c('reviews-5', 'Community', 'Critic', 'Review 5 videos or courses', st.reviews || 0, 5),
      c('night-owl', 'Fun', 'Night owl', 'Study between midnight and 5am', hours.some(function(h){ return h < 5; }) ? 1 : 0, 1),
      c('early-bird', 'Fun', 'Early bird', 'Study between 5am and 8am', hours.some(function(h){ return h >= 5 && h < 8; }) ? 1 : 0, 1),
      c('founder', 'Fun', 'Founding learner', 'Study in the site\'s first month', firstMonth ? 1 : 0, 1)
    ];
  }

  // ---------- Docs chapters read ----------
  // Saved by each chapter's permanent id (like "linux/shell-scripting"), so adding, moving or removing
  // chapters never shifts anyone's ticks. Marks saved the old way ("Linux:7", by position) are converted
  // on every load: another device or the account's copy may still send old ones.
  var READ_KEY = 'fn-docs-read';
  var dpRead = dpLoad(READ_KEY, {});
  function dpChapterId(topic, idx){
    var td = currentLearn()[topic], ch = td && td.chapters[idx];
    return ch ? (ch.id || topic + ':' + idx) : null;
  }
  (function(){
    if(!dpRead || typeof dpRead !== 'object' || Array.isArray(dpRead)){ dpRead = {}; return; }
    var changed = false;
    Object.keys(dpRead).forEach(function(k){
      var m = /^([A-Za-z]+):(\d+)$/.exec(k);
      if(!m) return;
      var id = dpChapterId(m[1], parseInt(m[2], 10));
      if(!id || id === k) return;
      dpRead[id] = Math.min(dpRead[id] || Infinity, dpRead[k]);
      delete dpRead[k];
      changed = true;
    });
    if(changed) dpSave(READ_KEY, dpRead);
  })();
  function dpReadChapters(){ return Object.keys(dpRead); }
  function dpIsRead(topic, idx){ var id = dpChapterId(topic, idx); return !!(dpRead && id && dpRead[id]); }
  function dpMarkRead(topic, idx, title){
    var k = dpChapterId(topic, idx);
    if(!k || dpRead[k]) return false;
    dpRead[k] = Date.now();
    dpSave(READ_KEY, dpRead);
    dpAwardXp(10, 'Read "' + title + '"', 'read:' + k);
    return true;
  }
  function dpDocsTotals(topic){
    var L = currentLearn();
    var topics = topic ? [topic] : DP_TOPICS;
    var total = 0, read = 0;
    topics.forEach(function(tp){
      var td = L[tp]; if(!td) return;
      td.chapters.forEach(function(ch, i){ total++; if(dpIsRead(tp, i)) read++; });
    });
    return {total: total, read: read};
  }
