
  // ---------- Cheat sheets: a topic hero, an "at a glance" diagram, section cards with
  // copy buttons and "I know this" ticks, flashcards, a quick quiz, download and print ----------
  var CS_STATE_KEY = 'fn-cheatsheets-state', CS_KNOWN_KEY = 'fn-cs-known-v1', CS_VIEW_KEY = 'fn-cs-view';
  var DP_CS = DP.cheats || {};
  var dpCsTopic = (dpLoad(CS_STATE_KEY, {}) || {}).topic;
  if(!DP_CS[dpCsTopic]) dpCsTopic = 'Linux';
  var dpCsKnown = dpLoad(CS_KNOWN_KEY, {}) || {};
  var dpCsView = dpLoad(CS_VIEW_KEY, {}) || {};
  var dpCsQuery = '', dpCsSpy = null;
  var DP_CS_FILTERS = [['all', 'Everything'], ['cmd', 'Commands'], ['idea', 'Concepts'], ['todo', 'To learn'], ['known', 'Known']];
  if(!dpCsView.filter) dpCsView.filter = 'all';

  function dpCsId(topic, term){ return topic + '|' + term; }
  function dpCsIsCode(term){ return term.charAt(0) === '`'; }
  function dpCsMark(escaped, q){
    if(!q) return escaped;
    var pat = dpEsc(q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return escaped.replace(new RegExp('(' + pat + ')(?![^<]*>)', 'ig'), '<mark>$1</mark>');
  }
  function dpCsTermHtml(term, hl){
    var mark = function(t){ return dpCsMark(dpEsc(t), hl); };
    if(!dpCsIsCode(term)) return '<b class="cs-term-word">' + mark(term) + '</b>';
    return term.slice(1).split('`').map(function(p, i){ return i % 2 === 0 ? '<code>' + mark(p) + '</code>' : '<span class="cs-join">' + mark(p) + '</span>'; }).join('');
  }
  function dpCsPlain(term){ return dpCsIsCode(term) ? term.slice(1).split('`').filter(function(p, i){ return i % 2 === 0; }).join(' / ') : term; }
  function dpCsCopyText(term){ return dpCsIsCode(term) ? term.slice(1).split('`')[0] : term; }
  function dpCsItems(topic){
    var out = [];
    (DP_CS[topic] || []).forEach(function(b, bi){ b[1].forEach(function(it){ out.push({topic: topic, block: bi, title: b[0], term: it[0], text: it[1], id: dpCsId(topic, it[0])}); }); });
    return out;
  }
  function dpCsKnownCount(topic){ return dpCsItems(topic).filter(function(x){ return dpCsKnown[x.id]; }).length; }

  var DP_CS_ICONS = [
    [/getting around|files|storage/i, '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>'],
    [/permission|security|access/i, '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>'],
    [/process|service|compute/i, '<rect x="5" y="5" width="14" height="14" rx="2"/><rect x="9" y="9" width="6" height="6"/><path d="M9 2v3M15 2v3M9 19v3M15 19v3M2 9h3M2 15h3M19 9h3M19 15h3"/>'],
    [/package|disk|archive|image|container/i, '<path d="M21 8l-9-5-9 5 9 5 9-5z"/><path d="M3 8v8l9 5 9-5V8"/><path d="M12 13v8"/>'],
    [/text|pipe|redirect/i, '<polyline points="4 7 9 12 4 17"/><line x1="12" y1="17" x2="20" y2="17"/>'],
    [/remote|ssh|server/i, '<rect x="3" y="4" width="18" height="7" rx="2"/><rect x="3" y="13" width="18" height="7" rx="2"/><circle cx="7" cy="7.5" r="1"/><circle cx="7" cy="16.5" r="1"/>'],
    [/debug|troubleshoot|inspect/i, '<circle cx="12" cy="13" r="6"/><path d="M12 7V4M8 5l1.5 2M16 5l-1.5 2M6 13H3M21 13h-3M7 18l-2 2M17 18l2 2"/>'],
    [/syntax|type|basics/i, '<polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>'],
    [/operator/i, '<path d="M5 12h14M12 5v14"/><path d="M5 5l3 3M19 19l-3-3"/>'],
    [/control|flow|function/i, '<circle cx="6" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="M6 8.5v3a3 3 0 0 0 3 3h6a3 3 0 0 1 3 3"/>'],
    [/data structure/i, '<rect x="3" y="4" width="18" height="4" rx="1"/><rect x="3" y="10" width="18" height="4" rx="1"/><rect x="3" y="16" width="18" height="4" rx="1"/>'],
    [/oop|class|error/i, '<path d="M12 2l9 5v10l-9 5-9-5V7z"/><path d="M12 12l9-5M12 12v10M12 12L3 7"/>'],
    [/module|devops|tool/i, '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.4-.6-.6-2.4z"/>'],
    [/model|address|layer/i, '<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>'],
    [/protocol|port|dns/i, '<path d="M8 3v4M16 3v4"/><rect x="5" y="7" width="14" height="6" rx="2"/><path d="M12 13v4a3 3 0 0 1-3 3H7"/>'],
    [/http|rest/i, '<circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15 15 0 0 1 0 20a15 15 0 0 1 0-20z"/>'],
    [/network/i, '<circle cx="12" cy="5" r="2.5"/><circle cx="5" cy="19" r="2.5"/><circle cx="19" cy="19" r="2.5"/><path d="M12 7.5v4M12 11.5L6.5 17M12 11.5l5.5 5.5"/>'],
    [/branch|merg|remote|collab/i, '<circle cx="6" cy="6" r="2.5"/><circle cx="6" cy="18" r="2.5"/><circle cx="18" cy="8" r="2.5"/><path d="M6 8.5v7"/><path d="M18 10.5c0 4-5 3.5-9.5 6"/>'],
    [/undo/i, '<polyline points="9 14 4 9 9 4"/><path d="M20 20v-7a4 4 0 0 0-4-4H4"/>'],
    [/workflow|core workflow/i, '<circle cx="12" cy="12" r="3"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/>'],
    [/actions|ci|cd|deploy|pipeline/i, '<path d="M4.5 16.5c-1.5 1.3-2 5-2 5s3.7-.5 5-2c.7-.8.7-2.1-.1-2.9a2.2 2.2 0 0 0-2.9-.1z"/><path d="M12 15l-3-3a22 22 0 0 1 2-3.9A12.9 12.9 0 0 1 22 2c0 2.7-.8 7.5-6 11a22.4 22.4 0 0 1-4 2z"/>'],
    [/cloud|aws|what the cloud/i, '<path d="M18 10h-1.3A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"/>'],
    [/database/i, '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.7-4 3-9 3s-9-1.3-9-3"/><path d="M3 5v14c0 1.7 4 3 9 3s9-1.3 9-3V5"/>'],
    [/cost|cli/i, '<line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>'],
    [/how it works|objects|kubectl|deploy|helm|config/i, '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.5"/><path d="M12 3v6.5M12 14.5V21M3.8 7.5l6 3.2M14.2 13.3l6 3.2M3.8 16.5l6-3.2M14.2 10.7l6-3.2"/>'],
    [/terraform|practice/i, '<polygon points="4 3 10 6.5 10 13.5 4 10"/><polygon points="11 7 17 10.5 17 17.5 11 14"/><polygon points="18 3 22 5.5 22 12 18 10"/>'],
    [/ansible|monitor|on-call/i, '<polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>']
  ];
  var DP_CS_HUES = ['#6366F1', '#14B8A6', '#F59E0B', '#EC4899', '#0EA5E9', '#22C55E', '#A855F7', '#EF4444', '#F97316'];
  function dpCsIcon(title){
    for(var i = 0; i < DP_CS_ICONS.length; i++) if(DP_CS_ICONS[i][0].test(title)) return DP_CS_ICONS[i][1];
    return '<rect x="4" y="3" width="16" height="18" rx="2"/><line x1="8" y1="8" x2="16" y2="8"/><line x1="8" y1="12" x2="16" y2="12"/>';
  }

  // "At a glance" diagrams, one per topic
  function dpCsVisual(topic){
    var T = function(x, y, t, o){ o = o || {}; return '<text x="' + x + '" y="' + y + '" text-anchor="' + (o.a || 'middle') + '" font-size="' + (o.s || 13) + '" font-weight="' + (o.w || 600) + '"' + (o.mono ? ' font-family="ui-monospace,Menlo,Consolas,monospace"' : '') + ' fill="' + (o.f || 'currentColor') + '">' + dpEsc(t) + '</text>'; };
    var box = function(x, y, w, h, c, label, sub){ return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="12" fill="' + c + '" fill-opacity=".14" stroke="' + c + '" stroke-width="2"/>' + T(x + w / 2, y + h / 2 + (sub ? -2 : 5), label, {s: 14, w: 800}) + (sub ? T(x + w / 2, y + h / 2 + 16, sub, {s: 11, w: 500, f: 'var(--ink-soft)'}) : ''); };
    var arrow = function(x1, y1, x2, y2, label, c){ return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + (c || 'var(--ink-soft)') + '" stroke-width="2" marker-end="url(#csArrow)" class="cs-flow"/>' + (label ? T((x1 + x2) / 2, (y1 + y2) / 2 - 8, label, {s: 11.5, mono: 1, f: c || 'var(--ink-soft)'}) : ''); };
    var defs = '<defs><marker id="csArrow" markerWidth="10" markerHeight="10" refX="8" refY="4" orient="auto"><path d="M0 0L8 4L0 8z" fill="var(--ink-soft)"/></marker></defs>';
    var svg = '', title = '', note = '';
    if(topic === 'Linux'){
      // Linux gets two live panels: an animated folder tree and a clickable chmod calculator.
      var dirs = [['/etc', 'config'], ['/home', 'users'], ['/var', 'logs, data'], ['/usr', 'programs'], ['/tmp', 'scratch']];
      var tree = '<svg class="fs-tree" viewBox="0 0 480 210" role="img" aria-label="The Linux folder tree">' +
        '<rect class="fs-node fs-root" x="30" y="16" width="96" height="48" rx="12"/>' + T(78, 38, '/', {s: 17, w: 800, mono: 1}) + T(78, 55, 'root', {s: 10.5, w: 500, f: 'var(--ink-soft)'}) +
        '<path class="fs-line" pathLength="1" d="M78 64 V104 H' + (60 + 4 * 82 + 34) + '"/>';
      dirs.forEach(function(d, i){ var x = 60 + i * 82;
        tree += '<path class="fs-line" pathLength="1" style="--d:' + (0.35 + i * 0.12) + 's" d="M' + (x + 34) + ' 104 V132"/>' +
          '<g class="fs-leaf" style="--d:' + (0.55 + i * 0.12) + 's"><rect class="fs-node" x="' + x + '" y="132" width="68" height="48" rx="10"/>' + T(x + 34, 153, d[0], {s: 12.5, w: 800, mono: 1}) + T(x + 34, 170, d[1], {s: 10, w: 500, f: 'var(--ink-soft)'}) + '</g>'; });
      tree += '<circle class="fs-pulse" r="4"><animateMotion dur="3.2s" repeatCount="indefinite" path="M78 64 V104 H' + (60 + 4 * 82 + 34) + ' V132"/></circle></svg>';
      var calc = '<div class="chmod-calc" id="csChmodCalc">' +
        '<div class="cc-groups">' + [['owner', '#22C55E'], ['group', '#0EA5E9'], ['others', '#F59E0B']].map(function(g, gi){
          return '<div class="cc-group" style="--c:' + g[1] + '"><div class="cc-bits">' + ['r', 'w', 'x'].map(function(bit, bi){ return '<button type="button" class="cc-bit" data-cc="' + gi + '-' + bi + '" aria-pressed="false" title="' + ({r: 'read (4)', w: 'write (2)', x: 'execute (1)'})[bit] + '">' + bit + '</button>'; }).join('') + '</div><small>' + g[0] + '</small><b class="cc-digit" data-cc-digit="' + gi + '">0</b></div>';
        }).join('') + '</div>' +
        '<div class="cc-out"><label class="cc-oct"><span>chmod</span><input id="ccOct" inputmode="numeric" maxlength="3" value="754" aria-label="Octal permissions"><span>script.sh</span></label>' +
        '<code class="cc-ls" id="ccLs">-rwxr-xr--</code></div>' +
        '<p class="cc-say" id="ccSay"></p>' +
        '<div class="cc-presets">' + ['755', '644', '600', '700', '775', '777'].map(function(p0){ return '<button type="button" data-cc-preset="' + p0 + '">' + p0 + '</button>'; }).join('') + '</div></div>';
      return '<div class="cs-visual cs-visual-linux"><div class="cs-visual-head"><span class="cs-eyebrow">At a glance</span><b>Where things live, and a permissions calculator</b></div>' +
        '<div class="cs-linux-grid"><div class="cs-linux-tree">' + tree + '</div><div class="cs-linux-calc"><span class="cc-hint">Click the letters, type a number, or pick a preset</span>' + calc + '</div></div></div>';
    } else if(topic === 'Python'){
      title = 'The four collections, side by side';
      var cols = [['list', '[1, 2, 2]', 'ordered · changeable · repeats', '#3B82F6'], ['tuple', '(1, 2)', 'ordered · fixed', '#F59E0B'], ['dict', '{"a": 1}', 'key → value lookups', '#22C55E'], ['set', '{1, 2}', 'unique · no order', '#EC4899']];
      cols.forEach(function(c, i){ var x = 24 + i * 192; svg += '<rect x="' + x + '" y="24" width="176" height="150" rx="16" fill="' + c[3] + '" fill-opacity=".1" stroke="' + c[3] + '" stroke-width="2"/>' + T(x + 88, 58, c[0], {s: 18, w: 800, f: c[3]}) + '<rect x="' + (x + 16) + '" y="76" width="144" height="40" rx="8" fill="#0B1020"/>' + T(x + 88, 101, c[1], {s: 15, mono: 1, w: 700, f: '#E2E8F0'}) + T(x + 88, 146, c[2], {s: 11, w: 600, f: 'var(--ink-soft)'}); });
      svg += T(400, 200, 'Scripts that automate: files, APIs (requests), servers (subprocess), cloud (boto3).', {s: 12, w: 500, f: 'var(--ink-soft)'});
    } else if(topic === 'Networking'){
      title = 'What happens when you open https://example.com';
      var steps = [['You', 'browser', '#6366F1'], ['DNS', 'name → IP', '#0EA5E9'], ['TCP', 'port 443', '#14B8A6'], ['TLS', 'encrypt', '#F59E0B'], ['HTTP', 'GET / → 200', '#22C55E'], ['Server', 'nginx → app', '#EC4899']];
      steps.forEach(function(s0, i){ var x = 18 + i * 130; svg += box(x, 50, 108, 70, s0[2], s0[0], s0[1]); if(i) svg += arrow(x - 20, 85, x - 3, 85); });
      svg += T(400, 160, 'Layers: application (HTTP, DNS) · transport (TCP/UDP, ports) · network (IP) · link (Ethernet, Wi-Fi)', {s: 12, w: 500, f: 'var(--ink-soft)'});
      svg += '<g font-family="ui-monospace,Menlo,monospace">' + [['22', 'SSH'], ['53', 'DNS'], ['80', 'HTTP'], ['443', 'HTTPS'], ['5432', 'Postgres'], ['6443', 'K8s API']].map(function(p, i){ return '<rect x="' + (95 + i * 105) + '" y="178" width="96" height="26" rx="13" fill="var(--paper-raised)" stroke="var(--line)"/>' + T(143 + i * 105, 195, p[0] + ' ' + p[1], {s: 11.5, w: 700, mono: 1}); }).join('') + '</g>';
    } else if(topic === 'Git'){
      title = 'Where your changes go';
      var zones = [['Working folder', 'you edit', '#F97316'], ['Staging area', 'next commit', '#EAB308'], ['Local repo', '.git history', '#22C55E'], ['Remote', 'GitHub / GitLab', '#6366F1']];
      zones.forEach(function(z, i){ svg += box(20 + i * 196, 40, 170, 80, z[2], z[0], z[1]); });
      svg += arrow(190, 70, 214, 70, '', '#EAB308') + T(202, 30, 'git add', {s: 12, mono: 1, w: 700, f: '#CA8A04'});
      svg += arrow(386, 70, 410, 70, '', '#22C55E') + T(398, 30, 'git commit', {s: 12, mono: 1, w: 700, f: '#16A34A'});
      svg += arrow(582, 70, 606, 70, '', '#6366F1') + T(594, 30, 'git push', {s: 12, mono: 1, w: 700, f: '#6366F1'});
      svg += '<path d="M690 124 C690 170 110 170 110 126" fill="none" stroke="#0EA5E9" stroke-width="2" stroke-dasharray="6 5" marker-end="url(#csArrow)" class="cs-dash"/>' + T(400, 176, 'git pull  (fetch + merge)', {s: 12, mono: 1, w: 700, f: '#0EA5E9'});
      svg += T(400, 204, 'git status shows all three local places · git log shows the history', {s: 11.5, w: 500, f: 'var(--ink-soft)'});
    } else if(topic === 'Docker'){
      title = 'From a Dockerfile to running containers';
      svg += box(20, 60, 150, 70, '#64748B', 'Dockerfile', 'the recipe');
      svg += arrow(172, 95, 232, 95, 'build', '#0EA5E9');
      svg += box(236, 60, 150, 70, '#0EA5E9', 'Image', 'app:1.4 (layers)');
      svg += arrow(388, 95, 448, 95, 'run', '#22C55E');
      [0, 1, 2].forEach(function(k){ svg += '<rect x="' + (452 + k * 10) + '" y="' + (48 + k * 12) + '" width="150" height="70" rx="12" fill="#22C55E" fill-opacity="' + (0.08 + k * 0.05) + '" stroke="#22C55E" stroke-width="2"/>'; });
      svg += T(547, 110, 'Containers', {s: 14, w: 800}) + T(547, 126, 'running copies', {s: 11, w: 500, f: 'var(--ink-soft)'});
      svg += box(640, 60, 140, 70, '#6366F1', 'Registry', 'Docker Hub, ECR');
      svg += '<path d="M311 58 C330 10 690 10 710 58" fill="none" stroke="#6366F1" stroke-width="2" stroke-dasharray="6 5" marker-end="url(#csArrow)" class="cs-dash"/>' + T(510, 24, 'docker push / pull', {s: 12, mono: 1, w: 700, f: '#6366F1'});
      svg += T(400, 175, '-p 8080:80 publishes a port · -v data:/var/lib keeps data · -e KEY=value passes config', {s: 12, w: 500, f: 'var(--ink-soft)'});
    } else if(topic === 'Kubernetes'){
      title = 'A cluster at a glance';
      svg += '<rect x="20" y="20" width="220" height="170" rx="16" fill="#326CE5" fill-opacity=".1" stroke="#326CE5" stroke-width="2"/>' + T(130, 44, 'Control plane', {s: 14, w: 800, f: '#326CE5'});
      ['API server', 'etcd', 'scheduler', 'controllers'].forEach(function(c, i){ svg += '<rect x="40" y="' + (58 + i * 31) + '" width="180" height="24" rx="7" fill="var(--paper)" stroke="var(--line)"/>' + T(130, 75 + i * 31, c, {s: 12, w: 600}); });
      svg += '<text x="270" y="110" font-size="22" fill="var(--ink-soft)">⟷</text>';
      [0, 1].forEach(function(n){ var x = 310 + n * 240; svg += '<rect x="' + x + '" y="20" width="220" height="170" rx="16" fill="var(--paper-raised)" stroke="var(--line)" stroke-width="2"/>' + T(x + 110, 44, 'Node ' + (n + 1) + ' · kubelet', {s: 13, w: 700});
        for(var p = 0; p < 4; p++){ var px = x + 18 + (p % 2) * 100, py = 62 + Math.floor(p / 2) * 60; svg += '<rect x="' + px + '" y="' + py + '" width="84" height="46" rx="10" fill="#14B8A6" fill-opacity="' + (p === 3 && n ? .05 : .18) + '" stroke="#14B8A6" stroke-width="1.6"' + (p === 3 && n ? ' stroke-dasharray="4 4"' : '') + ' class="cs-pod" style="animation-delay:' + ((n * 4 + p) * 0.3) + 's"/>' + T(px + 42, py + 28, p === 3 && n ? 'scheduling…' : 'pod', {s: 12, w: 700}); } });
      svg += T(420, 212, 'A Deployment keeps N pods running · a Service gives them one stable address', {s: 12, w: 500, f: 'var(--ink-soft)'});
    } else if(topic === 'Cloud'){
      title = 'Who manages what';
      var layers = ['Your app & data', 'Runtime', 'OS', 'Servers & network'];
      var models = [['On-prem', 4], ['IaaS · EC2', 2], ['PaaS · Beanstalk', 1], ['SaaS · Gmail', 0]];
      models.forEach(function(m, i){ var x = 40 + i * 190; svg += T(x + 80, 26, m[0], {s: 13.5, w: 800});
        layers.forEach(function(l, j){ var yours = j < m[1]; svg += '<rect x="' + x + '" y="' + (38 + j * 38) + '" width="160" height="32" rx="8" fill="' + (yours ? '#6366F1' : '#14B8A6') + '" fill-opacity="' + (yours ? .22 : .12) + '" stroke="' + (yours ? '#6366F1' : '#14B8A6') + '" stroke-width="1.5"/>' + T(x + 80, 59 + j * 38, l, {s: 11.5, w: 600}); }); });
      svg += '<rect x="250" y="198" width="14" height="14" rx="3" fill="#6366F1" fill-opacity=".4"/>' + T(270, 210, 'you manage', {a: 'start', s: 12, w: 600}) + '<rect x="400" y="198" width="14" height="14" rx="3" fill="#14B8A6" fill-opacity=".35"/>' + T(420, 210, 'the provider manages', {a: 'start', s: 12, w: 600});
    } else {
      title = 'The DevOps loop, and the tool for each step';
      var st = [['Plan', 'Jira', '#818CF8'], ['Code', 'Git', '#8B5CF6'], ['Build', 'Docker', '#A855F7'], ['Test', 'CI', '#D946EF'], ['Release', 'Actions', '#EC4899'], ['Deploy', 'K8s · Helm', '#F97316'], ['Operate', 'Terraform', '#14B8A6'], ['Monitor', 'Prometheus', '#22D3EE']];
      st.forEach(function(s0, i){ var x = 14 + i * 97; svg += '<path d="M' + x + ' 60 h78 l14 26 l-14 26 h-78 l14 -26 z" fill="' + s0[2] + '" fill-opacity=".16" stroke="' + s0[2] + '" stroke-width="2" class="cs-step" style="animation-delay:' + (i * 0.25) + 's"/>' + T(x + 52, 91, s0[0], {s: 13, w: 800}) + T(x + 52, 136, s0[1], {s: 11, w: 600, f: 'var(--ink-soft)'}); });
      svg += '<path d="M770 150 C770 200 30 200 30 150" fill="none" stroke="var(--ink-soft)" stroke-width="2" stroke-dasharray="6 6" marker-end="url(#csArrow)" class="cs-dash"/>' + T(400, 208, 'feedback from monitoring goes back into planning', {s: 12, w: 500, f: 'var(--ink-soft)'});
    }
    return '<div class="cs-visual"><div class="cs-visual-head"><span class="cs-eyebrow">At a glance</span><b>' + dpEsc(title) + '</b></div><svg viewBox="0 0 800 220" role="img" aria-label="' + escapeAttr(title) + '">' + defs + svg + '</svg></div>';
  }

  function dpRenderCheats(){
    var root = document.getElementById('cs2');
    if(!root) return;
    var topic = dpCsTopic, blocks = DP_CS[topic] || [];
    var items = dpCsItems(topic), known = dpCsKnownCount(topic);
    var cmdN = items.filter(function(x){ return dpCsIsCode(x.term); }).length;
    var pct = items.length ? Math.round(known / items.length * 100) : 0;
    var topics = DP_TOPICS.filter(function(tp){ return DP_CS[tp]; });
    var html = '<div class="cs-hero slide-bg-' + topic + '">' +
      '<div class="cs-hero-copy"><span class="cs-eyebrow light">Cheat sheet</span><h1><span class="cs-hero-logo">' + catIcon(topic, 'lg') + '</span><span>' + dpEsc(topic) + '</span></h1><p>' + dpEsc(DP_TOPIC_BLURB[topic] || '') + '</p>' +
        '<div class="cs-hero-pills"><span>' + blocks.length + ' sections</span><span>' + items.length + ' lines</span><span>' + cmdN + ' commands</span></div>' +
        '<div class="cs-hero-btns"><button type="button" class="btn btn-white" data-cs-act="cards">' + DP_ICONS.cards + 'Flashcards</button><button type="button" class="btn btn-glass" data-cs-act="quiz">' + DP_ICONS.test + 'Quiz me</button></div></div>' +
      '<div class="cs-hero-ring"><div class="ring big" style="--p:' + pct + '"><b>' + pct + '%</b></div><span>' + known + ' of ' + items.length + ' known</span><small>Tick the lines you know. Flashcards and the quiz help.</small></div></div>';
    html += '<div class="cs-topic-row" role="tablist" aria-label="Topics">' + topics.map(function(tp){
      var its = dpCsItems(tp), kn = dpCsKnownCount(tp);
      return '<button type="button" class="cs-topic-card' + (tp === topic ? ' on' : '') + '" data-cs-topic2="' + tp + '" role="tab" aria-selected="' + (tp === topic ? 'true' : 'false') + '">' + catIcon(tp) + '<span><b>' + tp + '</b><small>' + its.length + ' lines</small></span><i class="cs-topic-bar"><i style="width:' + (its.length ? Math.round(kn / its.length * 100) : 0) + '%"></i></i></button>';
    }).join('') + '</div>';
    html += dpCsVisual(topic);
    html += '<div class="cs-toolbar2"><label class="cs-search">' + DP_ICONS.search + '<input type="search" id="csQuery" placeholder="Search ' + escapeAttr(topic) + ' (try: ' + escapeAttr(dpCsPlain(items[Math.min(3, items.length - 1)] ? items[Math.min(3, items.length - 1)].term : 'ls')).split(' ')[0] + ')" value="' + escapeAttr(dpCsQuery) + '" autocomplete="off"><kbd>/</kbd></label>' +
      '<div class="cs-filters" role="group" aria-label="Show">' + DP_CS_FILTERS.map(function(f){ return '<button type="button" class="lvl-chip' + (dpCsView.filter === f[0] ? ' on' : '') + '" data-cs-filter="' + f[0] + '">' + f[1] + '</button>'; }).join('') + '</div>' +
      '<button type="button" class="icon-toggle' + (dpCsView.compact ? ' on' : '') + '" data-cs-act="compact" title="Compact view" aria-pressed="' + (dpCsView.compact ? 'true' : 'false') + '">' + DP_ICONS.grid + '</button></div>';
    html += '<div class="cs-layout' + (dpCsView.compact ? ' compact' : '') + '"><nav class="cs-toc" aria-label="Sections"><div class="cs-toc-title">Sections</div>' + blocks.map(function(b, bi){
      var its = b[1], kn = its.filter(function(it){ return dpCsKnown[dpCsId(topic, it[0])]; }).length;
      return '<a href="#cs-b' + bi + '" class="cs-toc-item" data-cs-jump="' + bi + '" style="--h:' + DP_CS_HUES[bi % DP_CS_HUES.length] + '"><i></i><span>' + dpEsc(b[0]) + '</span><small>' + kn + '/' + its.length + '</small></a>';
    }).join('') + '</nav><div class="cs-blocks" id="csBlocks"></div></div><p class="cs-empty" id="csEmpty" hidden>Nothing matches. Try a shorter word, or switch the filter to Everything.</p>';
    root.innerHTML = html;
    dpCcSet('754');
    dpPaintCsBlocks();
    dpCsWireSpy();
  }
  // ----- chmod calculator (Linux "At a glance") -----
  var DP_CC_WHO = ['Owner', 'Group', 'Others'];
  function dpCcSet(oct){
    var box = document.getElementById('csChmodCalc');
    if(!box || !/^[0-7]{3}$/.test(oct)) return;
    var ls = '-', say = [];
    oct.split('').forEach(function(d, gi){
      var v = parseInt(d, 10), can = [];
      ['r', 'w', 'x'].forEach(function(bit, bi){
        var on = !!(v & [4, 2, 1][bi]);
        var b = box.querySelector('[data-cc="' + gi + '-' + bi + '"]');
        if(b){ b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); b.textContent = on ? bit : '-'; }
        ls += on ? bit : '-';
        if(on) can.push(['read', 'write', 'run'][bi]);
      });
      var dg = box.querySelector('[data-cc-digit="' + gi + '"]');
      if(dg && dg.textContent !== d){ dg.textContent = d; dg.classList.remove('bump'); void dg.offsetWidth; dg.classList.add('bump'); }
      say.push('<b>' + DP_CC_WHO[gi] + '</b> ' + (can.length ? 'can ' + can.join(', ') : 'can\'t do anything'));
    });
    var inp = document.getElementById('ccOct'); if(inp && document.activeElement !== inp) inp.value = oct;
    var l = document.getElementById('ccLs'); if(l) l.textContent = ls;
    var sy = document.getElementById('ccSay'); if(sy) sy.innerHTML = say.join(' · ');
    box.querySelectorAll('[data-cc-preset]').forEach(function(p0){ p0.classList.toggle('on', p0.getAttribute('data-cc-preset') === oct); });
  }
  function dpCcRead(){
    var box = document.getElementById('csChmodCalc'), oct = '';
    for(var g = 0; g < 3; g++){ var v = 0; for(var b = 0; b < 3; b++){ var el = box.querySelector('[data-cc="' + g + '-' + b + '"]'); if(el && el.classList.contains('on')) v += [4, 2, 1][b]; } oct += v; }
    return oct;
  }
  document.addEventListener('click', function(e){
    var t = e.target.closest('#csChmodCalc [data-cc]');
    if(t){ t.classList.toggle('on'); dpCcSet(dpCcRead()); return; }
    var p0 = e.target.closest('#csChmodCalc [data-cc-preset]');
    if(p0) dpCcSet(p0.getAttribute('data-cc-preset'));
  });
  document.addEventListener('input', function(e){
    if(e.target.id !== 'ccOct') return;
    var v = e.target.value.replace(/[^0-7]/g, '').slice(0, 3);
    if(v !== e.target.value) e.target.value = v;
    if(v.length === 3) dpCcSet(v);
  });
  function dpPaintCsBlocks(){
    var box = document.getElementById('csBlocks');
    if(!box) return;
    var topic = dpCsTopic, q = dpCsQuery.trim().toLowerCase(), f = dpCsView.filter, any = false;
    box.innerHTML = (DP_CS[topic] || []).map(function(b, bi){
      var hue = DP_CS_HUES[bi % DP_CS_HUES.length];
      var rows = b[1].filter(function(it){
        var id = dpCsId(topic, it[0]), code = dpCsIsCode(it[0]);
        if(f === 'cmd' && !code) return false;
        if(f === 'idea' && code) return false;
        if(f === 'todo' && dpCsKnown[id]) return false;
        if(f === 'known' && !dpCsKnown[id]) return false;
        return !q || (it[0] + ' ' + it[1]).toLowerCase().indexOf(q) > -1 || b[0].toLowerCase().indexOf(q) > -1;
      });
      if(!rows.length) return '';
      any = true;
      var kn = b[1].filter(function(it){ return dpCsKnown[dpCsId(topic, it[0])]; }).length;
      return '<section class="cs-card" id="cs-b' + bi + '" data-cs-block="' + bi + '" style="--h:' + hue + '; animation-delay:' + Math.min(bi * 0.05, 0.3) + 's">' +
        '<header><span class="cs-card-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' + dpCsIcon(b[0]) + '</svg></span><h3>' + dpEsc(b[0]) + '</h3>' +
          '<span class="cs-card-count">' + kn + ' / ' + b[1].length + '</span><span class="cs-card-bar"><i style="width:' + Math.round(kn / b[1].length * 100) + '%"></i></span></header>' +
        '<ul class="cs-rows">' + rows.map(function(it){
          var id = dpCsId(topic, it[0]), code = dpCsIsCode(it[0]), on = !!dpCsKnown[id];
          return '<li class="cs-row' + (on ? ' known' : '') + (code ? ' is-code' : '') + '" data-cs-id="' + escapeAttr(id) + '">' +
            '<button type="button" class="cs-know" data-cs-know="' + escapeAttr(id) + '" aria-pressed="' + (on ? 'true' : 'false') + '" title="' + (on ? 'Known' : 'Mark as known') + '">' + DP_ICONS.check + '</button>' +
            '<span class="cs-term">' + dpCsTermHtml(it[0], q) + '</span><span class="cs-desc">' + dpCsMark(dpEsc(it[1]), q) + '</span>' +
            (code ? '<button type="button" class="cs-copy" data-cs-copy="' + escapeAttr(dpCsCopyText(it[0])) + '" title="Copy" aria-label="Copy ' + escapeAttr(dpCsCopyText(it[0])) + '">' + DP_ICONS.copy + '</button>' : '<span class="cs-copy-gap"></span>') + '</li>';
        }).join('') + '</ul></section>';
    }).join('');
    var empty = document.getElementById('csEmpty');
    if(empty) empty.hidden = any;
  }
  function dpCsWireSpy(){
    if(dpCsSpy){ dpCsSpy.disconnect(); dpCsSpy = null; }
    if(!window.IntersectionObserver) return;
    var vis = {};
    dpCsSpy = new IntersectionObserver(function(entries){
      entries.forEach(function(en){ vis[en.target.getAttribute('data-cs-block')] = en.isIntersecting; });
      var cur = null; document.querySelectorAll('#csBlocks .cs-card').forEach(function(c){ if(cur === null && vis[c.getAttribute('data-cs-block')]) cur = c.getAttribute('data-cs-block'); });
      if(cur === null) return;
      document.querySelectorAll('.cs-toc-item').forEach(function(a){ a.classList.toggle('on', a.getAttribute('data-cs-jump') === cur); });
    }, {rootMargin: '-100px 0px -55% 0px'});
    document.querySelectorAll('#csBlocks .cs-card').forEach(function(c){ dpCsSpy.observe(c); });
  }
  function dpCsSetTopic(topic){
    if(!DP_CS[topic]) return;
    dpCsTopic = topic; dpCsQuery = '';
    dpSave(CS_STATE_KEY, {topic: topic});
    dpRenderCheats();
    dpRouteChanged();
  }
  function dpCsPaintKnown(btn, id){
    var on = !!dpCsKnown[id], row = btn.closest('.cs-row');
    btn.setAttribute('aria-pressed', on ? 'true' : 'false'); btn.title = on ? 'Known' : 'Mark as known';
    if(row){
      row.classList.toggle('known', on);
      var f = dpCsView.filter;
      if((f === 'todo' && on) || (f === 'known' && !on)){ row.classList.add('cs-row-out'); setTimeout(function(){ if(row.isConnected) row.remove(); }, 260); }
    }
    var topic = dpCsTopic, items = dpCsItems(topic), known = dpCsKnownCount(topic), pct = items.length ? Math.round(known / items.length * 100) : 0;
    (DP_CS[topic] || []).forEach(function(b, bi){
      var kn = b[1].filter(function(it){ return dpCsKnown[dpCsId(topic, it[0])]; }).length;
      var card = document.querySelector('#csBlocks .cs-card[data-cs-block="' + bi + '"]');
      if(card){ var c = card.querySelector('.cs-card-count'); if(c) c.textContent = kn + ' / ' + b[1].length; var bar = card.querySelector('.cs-card-bar i'); if(bar) bar.style.width = Math.round(kn / b[1].length * 100) + '%'; }
      var toc = document.querySelector('.cs-toc-item[data-cs-jump="' + bi + '"] small'); if(toc) toc.textContent = kn + '/' + b[1].length;
    });
    var ring = document.querySelector('.cs-hero-ring .ring'); if(ring){ ring.style.setProperty('--p', pct); var rb = ring.querySelector('b'); if(rb) rb.textContent = pct + '%'; }
    var rs = document.querySelector('.cs-hero-ring > span'); if(rs) rs.textContent = known + ' of ' + items.length + ' known';
    var tc = document.querySelector('.cs-topic-card[data-cs-topic2="' + topic + '"] .cs-topic-bar i'); if(tc) tc.style.width = pct + '%';
  }
  function dpCsToggleKnown(id, force){
    var on = force === undefined ? !dpCsKnown[id] : force;
    if(on){ dpCsKnown[id] = Date.now(); dpAwardXp(1, 'Learned a cheat sheet line', 'csk:' + id, true); }
    else delete dpCsKnown[id];
    dpSave(CS_KNOWN_KEY, dpCsKnown);
  }
  megaHooks.cheatsheetsCount = function(topic){ return dpCsItems(topic).length; };
  megaHooks.openCheatsheets = function(topic){ if(!DP_CS[topic]) return; dpCsTopic = topic; dpCsQuery = ''; dpSave(CS_STATE_KEY, {topic: topic}); goToPage('cheatsheets'); };

  (function(){
    var sec = document.getElementById('cheatsheets');
    if(!sec) return;
    sec.addEventListener('click', function(e){
      var t0;
      if((t0 = e.target.closest('[data-cs-topic2]'))){ dpCsSetTopic(t0.getAttribute('data-cs-topic2')); return; }
      if((t0 = e.target.closest('[data-cs-filter]'))){ dpCsView.filter = t0.getAttribute('data-cs-filter'); dpSave(CS_VIEW_KEY, dpCsView); document.querySelectorAll('[data-cs-filter]').forEach(function(b){ b.classList.toggle('on', b === t0); }); dpPaintCsBlocks(); dpCsWireSpy(); return; }
      if((t0 = e.target.closest('[data-cs-know]'))){
        // Updated in place: the row, its section, the list on the left and the ring (no redraw).
        var id = t0.getAttribute('data-cs-know');
        dpCsToggleKnown(id);
        dpCsPaintKnown(t0, id);
        return;
      }
      if((t0 = e.target.closest('[data-cs-copy]'))){
        var text = t0.getAttribute('data-cs-copy');
        var ok = function(){ t0.classList.add('done'); t0.innerHTML = DP_ICONS.check; setTimeout(function(){ t0.classList.remove('done'); t0.innerHTML = DP_ICONS.copy; }, 1300); };
        if(navigator.clipboard) navigator.clipboard.writeText(text).then(ok, ok); else ok();
        return;
      }
      if((t0 = e.target.closest('[data-cs-jump]'))){
        e.preventDefault();
        var el = document.getElementById('cs-b' + t0.getAttribute('data-cs-jump'));
        if(el) window.scrollTo({top: el.getBoundingClientRect().top + window.scrollY - 90, behavior: 'smooth'});
        return;
      }
      if((t0 = e.target.closest('[data-cs-act]'))){
        var act = t0.getAttribute('data-cs-act');
        if(act === 'compact'){ dpCsView.compact = !dpCsView.compact; dpSave(CS_VIEW_KEY, dpCsView); dpRenderCheats(); }
        if(act === 'cards') dpCsFlashcards();
        if(act === 'quiz') dpCsQuiz();
        if(act === 'print') window.print();
        if(act === 'download'){
          var lines = [dpCsTopic + ' cheat sheet (study.demee.cc)', ''];
          (DP_CS[dpCsTopic] || []).forEach(function(b){
            lines.push(b[0], '-'.repeat(b[0].length));
            var w = 0; b[1].forEach(function(it){ w = Math.max(w, dpCsPlain(it[0]).length); });
            b[1].forEach(function(it){ var p = dpCsPlain(it[0]); lines.push('  ' + p + ' '.repeat(Math.max(2, Math.min(w, 44) - p.length + 2)) + it[1]); });
            lines.push('');
          });
          dpDownload(dpCsTopic.toLowerCase() + '-cheatsheet.txt', lines.join('\n'), 'text/plain');
          dpToast('<span>' + DP_ICONS.download + ' Downloaded ' + dpEsc(dpCsTopic.toLowerCase()) + '-cheatsheet.txt</span>');
        }
      }
    });
    sec.addEventListener('input', function(e){
      if(e.target.id !== 'csQuery') return;
      dpCsQuery = e.target.value;
      dpPaintCsBlocks(); dpCsWireSpy();
    });
    document.addEventListener('keydown', function(e){
      if(dpCurrentPage !== 'cheatsheets' || e.key !== '/' || /INPUT|TEXTAREA/.test((document.activeElement || {}).tagName || '')) return;
      var q = document.getElementById('csQuery');
      if(q){ e.preventDefault(); q.focus(); }
    });
  })();

  // ----- Flashcards -----
  function dpCsFlashcards(){
    var all = dpCsItems(dpCsTopic);
    var todo = all.filter(function(x){ return !dpCsKnown[x.id]; });
    var deck = dpShuffle(todo.length >= 5 ? todo : all);
    var i = 0, flipped = false, knew = 0, mode = dpCsView.cardMode || 'meaning';
    function paint(){
      var box = document.getElementById('fcBox');
      if(!box) return;
      if(i >= deck.length){
        box.innerHTML = '<div class="fc-done"><div class="ring big" style="--p:' + Math.round(knew / deck.length * 100) + '"><b>' + knew + '/' + deck.length + '</b></div><h3>Deck done</h3><p class="modal-sub">You knew ' + knew + ' of ' + deck.length + '. The ones you knew are ticked on the sheet.</p><div class="modal-actions"><button type="button" class="btn" id="fcClose">Close</button><button type="button" class="btn btn-grad" id="fcAgain">' + DP_ICONS.shuffle + 'Shuffle again</button></div></div>';
        document.getElementById('fcClose').addEventListener('click', function(){ dpCloseModal(); });
        document.getElementById('fcAgain').addEventListener('click', function(){ deck = dpShuffle(all); i = 0; knew = 0; flipped = false; paint(); });
        return;
      }
      var c = deck[i];
      var front = mode === 'meaning' ? '<span class="fc-label">What is…</span><span class="fc-big">' + dpCsTermHtml(c.term) + '</span>' : '<span class="fc-label">Which command or term…</span><span class="fc-big fc-text">' + dpEsc(c.text) + '</span>';
      var back = mode === 'meaning' ? '<span class="fc-label">Answer</span><span class="fc-big fc-text">' + dpEsc(c.text) + '</span>' : '<span class="fc-label">Answer</span><span class="fc-big">' + dpCsTermHtml(c.term) + '</span>';
      box.innerHTML = '<div class="fc-top"><span>' + (i + 1) + ' / ' + deck.length + '</span><span class="fc-section">' + dpEsc(c.title) + '</span><button type="button" class="linkish" id="fcMode">' + (mode === 'meaning' ? 'Show the meaning first' : 'Show the command first') + '</button></div>' +
        '<div class="fc-progress"><i style="width:' + Math.round(i / deck.length * 100) + '%"></i></div>' +
        '<button type="button" class="fc-card' + (flipped ? ' flipped' : '') + '" id="fcCard" aria-live="polite"><span class="fc-face fc-front">' + front + '<small>Click or press Space to flip</small></span><span class="fc-face fc-back">' + back + '</span></button>' +
        '<div class="fc-actions"><button type="button" class="btn" id="fcNo">Still learning</button><button type="button" class="btn btn-grad" id="fcYes">' + DP_ICONS.check + 'I knew it</button></div>';
      document.getElementById('fcCard').addEventListener('click', function(){ flipped = !flipped; this.classList.toggle('flipped', flipped); });
      document.getElementById('fcNo').addEventListener('click', function(){ i++; flipped = false; paint(); });
      document.getElementById('fcYes').addEventListener('click', function(){ knew++; dpCsToggleKnown(c.id, true); i++; flipped = false; paint(); });
      document.getElementById('fcMode').addEventListener('click', function(){ mode = mode === 'meaning' ? 'term' : 'meaning'; dpCsView.cardMode = mode; dpSave(CS_VIEW_KEY, dpCsView); flipped = false; paint(); });
    }
    var onKey = function(e){
      if(!document.getElementById('fcBox')) return;
      if(e.key === ' '){ e.preventDefault(); var c0 = document.getElementById('fcCard'); if(c0) c0.click(); }
      if(e.key === 'ArrowRight'){ var y = document.getElementById('fcYes'); if(y) y.click(); }
      if(e.key === 'ArrowLeft'){ var n = document.getElementById('fcNo'); if(n) n.click(); }
    };
    document.addEventListener('keydown', onKey);
    dpOpenModal('<h3 id="appModalTitle">' + catIcon(dpCsTopic) + ' ' + dpEsc(dpCsTopic) + ' flashcards</h3><div id="fcBox" class="fc-box"></div>', {onClose: function(){ document.removeEventListener('keydown', onKey); dpRenderCheats(); }});
    paint();
  }

  // ----- Quiz: 10 questions, pick the command for the job -----
  function dpCsQuiz(){
    var all = dpCsItems(dpCsTopic);
    var pool = dpShuffle(all).slice(0, 10);
    var i = 0, score = 0, missed = [];
    function options(c){
      var same = dpShuffle(all.filter(function(x){ return x.id !== c.id && x.text !== c.text && dpCsIsCode(x.term) === dpCsIsCode(c.term); }));
      var others = dpShuffle(all.filter(function(x){ return x.id !== c.id && x.text !== c.text; }));
      var picks = [], seen = {}; seen[dpCsPlain(c.term)] = 1;
      same.concat(others).forEach(function(x){ var p = dpCsPlain(x.term); if(picks.length < 3 && !seen[p]){ seen[p] = 1; picks.push(x); } });
      return dpShuffle(picks.concat([c]));
    }
    function paint(){
      var box = document.getElementById('qzBox');
      if(!box) return;
      if(i >= pool.length){
        var pct = Math.round(score / pool.length * 100);
        var day = dpDayKey();
        var xp = dpAwardXp(score * 2, dpCsTopic + ' cheat sheet quiz: ' + score + '/' + pool.length, 'csquiz:' + dpCsTopic + ':' + day, true);
        box.innerHTML = '<div class="fc-done"><div class="ring big" style="--p:' + pct + '"><b>' + score + '/' + pool.length + '</b></div><h3>' + (pct >= 80 ? 'Great work' : pct >= 50 ? 'Getting there' : 'Keep going') + '</h3><p class="modal-sub">' + (xp ? '+' + xp + ' XP. ' : '') + (missed.length ? 'Worth another look:' : 'No misses at all.') + '</p>' +
          (missed.length ? '<ul class="qz-missed">' + missed.map(function(m){ return '<li><span class="cs-term">' + dpCsTermHtml(m.term) + '</span><span>' + dpEsc(m.text) + '</span></li>'; }).join('') + '</ul>' : '') +
          '<div class="modal-actions"><button type="button" class="btn" id="qzClose">Close</button><button type="button" class="btn btn-grad" id="qzAgain">New quiz</button></div></div>';
        document.getElementById('qzClose').addEventListener('click', function(){ dpCloseModal(); });
        document.getElementById('qzAgain').addEventListener('click', function(){ pool = dpShuffle(all).slice(0, 10); i = 0; score = 0; missed = []; paint(); });
        return;
      }
      var c = pool[i], opts = options(c);
      box.innerHTML = '<div class="fc-top"><span>Question ' + (i + 1) + ' / ' + pool.length + '</span><span class="fc-section">' + dpEsc(c.title) + '</span><span class="qz-score">' + DP_ICONS.check + score + '</span></div>' +
        '<div class="fc-progress"><i style="width:' + Math.round(i / pool.length * 100) + '%"></i></div>' +
        '<p class="qz-q">' + (dpCsIsCode(c.term) ? 'Which command does this?' : 'Which term means this?') + '</p><p class="qz-text">' + dpEsc(c.text) + '</p>' +
        '<div class="qz-opts">' + opts.map(function(o, k){ return '<button type="button" class="qz-opt" data-k="' + k + '"><span class="qz-letter">' + 'ABCD'.charAt(k) + '</span><span class="cs-term">' + dpCsTermHtml(o.term) + '</span></button>'; }).join('') + '</div>';
      box.querySelectorAll('.qz-opt').forEach(function(b){
        b.addEventListener('click', function(){
          var pick = opts[parseInt(b.getAttribute('data-k'), 10)];
          var right = pick.id === c.id;
          if(right) score++; else missed.push(c);
          box.querySelectorAll('.qz-opt').forEach(function(x){ x.disabled = true; var o = opts[parseInt(x.getAttribute('data-k'), 10)]; if(o.id === c.id) x.classList.add('right'); else if(x === b) x.classList.add('wrong'); });
          setTimeout(function(){ i++; paint(); }, right ? 650 : 1400);
        });
      });
    }
    dpOpenModal('<h3 id="appModalTitle">' + catIcon(dpCsTopic) + ' ' + dpEsc(dpCsTopic) + ' quiz</h3><div id="qzBox" class="fc-box"></div>', {onClose: function(){ dpRenderCheats(); }});
    paint();
  }
