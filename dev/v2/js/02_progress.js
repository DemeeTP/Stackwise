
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
  function dpBadges(){
    var st = dpProg.stats;
    var read = dpReadChapters().length;
    return [
      {id: 'first-chapter', name: 'First chapter', desc: 'Read a Docs chapter', ok: read >= 1},
      {id: 'ten-chapters', name: 'Bookworm', desc: 'Read 10 chapters', ok: read >= 10},
      {id: 'first-test', name: 'Tested', desc: 'Finish a video test', ok: (st.testsTaken || 0) >= 1},
      {id: 'perfect-test', name: 'Flawless', desc: 'Score 5/5 on a test', ok: (st.perfectTests || 0) >= 1},
      {id: 'first-exam', name: 'Exam day', desc: 'Submit an exam', ok: (st.examsTaken || 0) >= 1},
      {id: 'exam-80', name: 'Top marks', desc: 'Score 80%+ on an exam', ok: (st.bestExamPct || 0) >= 80},
      {id: 'streak-3', name: 'On a roll', desc: '3-day streak', ok: dpBestStreak() >= 3},
      {id: 'streak-7', name: 'Week warrior', desc: '7-day streak', ok: dpBestStreak() >= 7},
      {id: 'videos-5', name: 'Binge learner', desc: 'Watch 5 videos', ok: (st.videosWatched || 0) >= 5},
      {id: 'essay', name: 'Wordsmith', desc: 'Submit an essay', ok: (st.essays || 0) >= 1},
      {id: 'drills-50', name: 'Terminal native', desc: 'Solve 50 command drills', ok: (st.drillsCorrect || 0) >= 50},
      {id: 'course', name: 'Course finisher', desc: 'Finish a Udemy course', ok: dpCoursesFinished() >= 1},
      {id: 'reviewer', name: 'Reviewer', desc: 'Review a video or course', ok: (st.reviews || 0) >= 1},
      {id: 'level-5', name: 'Rising', desc: 'Reach level 5', ok: dpLevelInfo(dpProg.total).level >= 5}
    ];
  }

  // ---------- Docs chapters read ----------
  var READ_KEY = 'fn-docs-read';
  var dpRead = dpLoad(READ_KEY, {});
  function dpReadChapters(){ return Object.keys(dpRead); }
  function dpIsRead(topic, idx){ return !!(dpRead && dpRead[topic + ':' + idx]); }
  function dpMarkRead(topic, idx, title){
    var k = topic + ':' + idx;
    if(dpRead[k]) return false;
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
