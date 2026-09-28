
  // ---------- Profile banners: 12 designs, drawn as SVG (animated gently, still if reduced motion) ----------
  var dpBannerSeq = 0;
  var DP_BANNERS = [
    {id: 'pipeline', name: 'Pipeline', draw: function(u){
      var steps = ['Plan', 'Code', 'Build', 'Test', 'Release', 'Deploy', 'Operate', 'Monitor'];
      var cols = ['#818CF8', '#8B5CF6', '#A855F7', '#D946EF', '#EC4899', '#F97316', '#14B8A6', '#22D3EE'];
      var w = 146, x0 = 16, out = '';
      steps.forEach(function(s, i){
        var x = x0 + i * w;
        out += '<g class="bn-step" style="animation-delay:' + (i * 0.35) + 's"><path d="M' + x + ' 70 h' + (w - 26) + ' l22 30 l-22 30 h-' + (w - 26) + ' l22 -30 z" fill="' + cols[i] + '" fill-opacity=".16" stroke="' + cols[i] + '" stroke-width="2"/>' +
          '<text x="' + (x + w / 2 - 2) + '" y="106" text-anchor="middle" font-family="Inter,system-ui,sans-serif" font-size="17" font-weight="700" fill="#fff">' + s + '</text></g>';
      });
      return '<defs><linearGradient id="' + u + 'g" x1="0" x2="1"><stop offset="0" stop-color="#0B1026"/><stop offset="1" stop-color="#1E1B4B"/></linearGradient></defs>' +
        '<rect width="1200" height="200" fill="url(#' + u + 'g)"/>' +
        '<g opacity=".12" stroke="#fff">' + Array.from({length: 24}, function(_, i){ return '<line x1="' + (i * 52) + '" y1="0" x2="' + (i * 52 - 120) + '" y2="200"/>'; }).join('') + '</g>' + out +
        '<circle r="7" fill="#fff" class="bn-packet"><animateMotion dur="6s" repeatCount="indefinite" path="M16 100 H1180"/></circle>' +
        '<circle r="18" fill="#fff" opacity=".18" class="bn-packet"><animateMotion dur="6s" repeatCount="indefinite" path="M16 100 H1180"/></circle>';
    }},
    {id: 'terminal', name: 'Terminal', draw: function(u){
      var lines = [['$ ', 'git push origin main', '#E5E7EB'], ['  ', 'Running pipeline #1428...', '#94A3B8'], ['✓ ', 'lint, unit tests passed (42)', '#4ADE80'], ['$ ', 'docker build -t app:1.4 .', '#E5E7EB'], ['$ ', 'kubectl rollout status deploy/app', '#E5E7EB'], ['✓ ', 'deployment "app" successfully rolled out', '#4ADE80']];
      return '<rect width="1200" height="200" fill="#070B14"/>' +
        '<g opacity=".06">' + Array.from({length: 50}, function(_, i){ return '<rect y="' + (i * 4) + '" width="1200" height="1.5" fill="#fff"/>'; }).join('') + '</g>' +
        '<g font-family="ui-monospace,Menlo,Consolas,monospace" font-size="17">' + lines.map(function(l, i){
          return '<text x="' + (560) + '" y="' + (38 + i * 26) + '" class="bn-type" style="animation-delay:' + (i * 0.6) + 's"><tspan fill="#22D3EE">' + l[0] + '</tspan><tspan fill="' + l[2] + '">' + dpEsc(l[1]) + '</tspan></text>';
        }).join('') + '<rect x="560" y="176" width="10" height="16" fill="#22D3EE" class="bn-blink"/></g>' +
        '<rect x="0" y="0" width="1200" height="200" fill="url(#' + u + 'v)"/><defs><radialGradient id="' + u + 'v" cx=".2" cy=".5" r=".9"><stop offset="0" stop-color="#14B8A6" stop-opacity=".28"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient></defs>';
    }},
    {id: 'circuit', name: 'Circuit', draw: function(u){
      var paths = ['M0 40 H220 L260 80 H520 L560 40 H820', 'M0 150 H160 L200 110 H440 L480 150 H760 L800 110 H1200', 'M300 0 V60 L340 100 V200', 'M900 0 V50 L940 90 H1200', 'M620 200 V140 L660 100 H1000 L1040 140 H1200', 'M1060 0 V30 L1100 70 V200'];
      return '<rect width="1200" height="200" fill="#04201C"/>' +
        '<g fill="none" stroke="#14B8A6" stroke-opacity=".35" stroke-width="3">' + paths.map(function(p){ return '<path d="' + p + '"/>'; }).join('') + '</g>' +
        '<g fill="none" stroke="#5EEAD4" stroke-width="3" stroke-linecap="round">' + paths.map(function(p, i){ return '<path d="' + p + '" class="bn-pulse" style="animation-delay:' + (i * 0.7) + 's"/>'; }).join('') + '</g>' +
        '<g fill="#04201C" stroke="#5EEAD4" stroke-width="3">' + [[220, 40], [560, 40], [820, 40], [200, 110], [480, 150], [800, 110], [340, 100], [940, 90], [660, 100], [1040, 140], [1100, 70]].map(function(p){ return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="7"/>'; }).join('') + '</g>' +
        '<g fill="#0F766E" stroke="#2DD4BF" stroke-width="2"><rect x="560" y="70" width="110" height="60" rx="8"/><rect x="590" y="88" width="50" height="24" rx="3" fill="#134E4A"/></g>';
    }},
    {id: 'constellation', name: 'Constellation', draw: function(u){
      var pts = [[80, 60], [190, 130], [300, 50], [410, 150], [520, 80], [640, 140], [760, 60], [870, 120], [980, 40], [1100, 130], [1160, 60], [250, 170], [700, 30], [460, 30]];
      var links = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 10], [1, 11], [11, 3], [6, 12], [12, 4], [2, 13], [13, 4]];
      var stars = ''; for(var i = 0; i < 70; i++){ stars += '<circle cx="' + ((i * 173) % 1200) + '" cy="' + ((i * 97) % 200) + '" r="' + (i % 3 ? 0.9 : 1.6) + '" fill="#fff" class="bn-twinkle" style="animation-delay:' + ((i % 7) * 0.5) + 's"/>'; }
      return '<defs><linearGradient id="' + u + 'g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0F172A"/><stop offset="1" stop-color="#312E81"/></linearGradient></defs><rect width="1200" height="200" fill="url(#' + u + 'g)"/>' + stars +
        '<g stroke="#A5B4FC" stroke-opacity=".5" stroke-width="1.5">' + links.map(function(l){ return '<line x1="' + pts[l[0]][0] + '" y1="' + pts[l[0]][1] + '" x2="' + pts[l[1]][0] + '" y2="' + pts[l[1]][1] + '"/>'; }).join('') + '</g>' +
        '<g>' + pts.map(function(p, i){ return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + (i % 4 === 0 ? 7 : 5) + '" fill="' + ['#818CF8', '#22D3EE', '#F0ABFC'][i % 3] + '" class="bn-twinkle" style="animation-delay:' + (i * 0.3) + 's"/>'; }).join('') + '</g>';
    }},
    {id: 'cloudstack', name: 'Cloud stack', draw: function(u){
      var rack = function(x, y, s){ return '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')"><rect width="120" height="34" rx="9" fill="#5B8FD1" stroke="#1E293B" stroke-width="4"/><rect y="40" width="120" height="34" rx="9" fill="#4A7AB8" stroke="#1E293B" stroke-width="4"/><rect y="80" width="120" height="34" rx="9" fill="#5B8FD1" stroke="#1E293B" stroke-width="4"/>' +
        [0, 40, 80].map(function(o){ return '<circle cx="18" cy="' + (o + 17) + '" r="5" fill="#FDE047" class="bn-twinkle"/><circle cx="36" cy="' + (o + 17) + '" r="5" fill="#5EEAD4"/><rect x="66" y="' + (o + 12) + '" width="40" height="4" rx="2" fill="#1E293B"/><rect x="66" y="' + (o + 20) + '" width="40" height="4" rx="2" fill="#1E293B"/>'; }).join('') + '</g>'; };
      var cloud = function(x, y, s, o){ return '<path transform="translate(' + x + ' ' + y + ') scale(' + s + ')" d="M30 70a30 30 0 0 1 8-58 44 44 0 0 1 82 6 32 32 0 0 1 24 52z" fill="#fff" opacity="' + o + '" class="bn-drift"/>'; };
      return '<defs><linearGradient id="' + u + 'g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0E7490"/><stop offset="1" stop-color="#5EEAD4"/></linearGradient></defs><rect width="1200" height="200" fill="url(#' + u + 'g)"/>' +
        cloud(40, 20, 1.2, .25) + cloud(380, 60, .8, .2) + cloud(760, 10, 1.4, .22) + cloud(1020, 70, .9, .2) + rack(900, 50, 1.1) + rack(1060, 80, .8) + rack(120, 70, .9);
    }},
    {id: 'gitgraph', name: 'Git graph', draw: function(u){
      var main = '', feat = '', fix = '';
      for(var i = 0; i < 12; i++) main += '<circle cx="' + (60 + i * 100) + '" cy="120" r="9" fill="#F97316" class="bn-pop" style="animation-delay:' + (i * 0.15) + 's"/>';
      return '<rect width="1200" height="200" fill="#1C1917"/>' +
        '<g fill="none" stroke-width="5" stroke-linecap="round"><path d="M40 120 H1200" stroke="#F97316"/><path d="M260 120 C300 120 300 60 360 60 H660 C720 60 720 120 760 120" stroke="#A855F7"/><path d="M560 120 C600 120 600 170 650 170 H860 C920 170 920 120 960 120" stroke="#22C55E"/></g>' + main +
        [360, 460, 560, 660].map(function(x){ return '<circle cx="' + x + '" cy="60" r="8" fill="#A855F7"/>'; }).join('') +
        [650, 750, 850].map(function(x){ return '<circle cx="' + x + '" cy="170" r="8" fill="#22C55E"/>'; }).join('') +
        '<g font-family="ui-monospace,Menlo,monospace" font-size="15" font-weight="700"><text x="1100" y="104" fill="#FDBA74">main</text><text x="480" y="44" fill="#D8B4FE">feature/login</text><text x="740" y="196" fill="#86EFAC">fix/typo</text></g>';
    }},
    {id: 'k8swheel', name: 'Pods', draw: function(u){
      var hex = '', r = 26, i = 0;
      for(var row = 0; row < 6; row++) for(var col = 0; col < 28; col++){
        var cx = col * r * 1.75 + (row % 2 ? r * 0.875 : 0), cy = row * r * 1.5 + 10;
        var lit = (row * 7 + col * 3) % 11 === 0;
        var pts = []; for(var k = 0; k < 6; k++){ var a = Math.PI / 3 * k + Math.PI / 6; pts.push((cx + r * 0.9 * Math.cos(a)).toFixed(1) + ',' + (cy + r * 0.9 * Math.sin(a)).toFixed(1)); }
        hex += '<polygon points="' + pts.join(' ') + '" fill="' + (lit ? '#60A5FA' : 'none') + '" fill-opacity=".55" stroke="#93C5FD" stroke-opacity=".35" stroke-width="2"' + (lit ? ' class="bn-twinkle" style="animation-delay:' + ((i++ % 6) * 0.6) + 's"' : '') + '/>';
      }
      return '<defs><linearGradient id="' + u + 'g" x1="0" x2="1"><stop offset="0" stop-color="#1E3A8A"/><stop offset="1" stop-color="#326CE5"/></linearGradient></defs><rect width="1200" height="200" fill="url(#' + u + 'g)"/>' + hex;
    }},
    {id: 'matrix', name: 'Code rain', draw: function(u){
      var cols = '';
      for(var c = 0; c < 40; c++){
        var chars = ''; for(var k = 0; k < 9; k++) chars += '<tspan x="' + (c * 30 + 10) + '" dy="22">' + '01{}<>/$#'.charAt((c * 7 + k * 3) % 10) + '</tspan>';
        cols += '<text y="' + (-40 - (c * 37) % 120) + '" font-family="ui-monospace,monospace" font-size="18" fill="#22C55E" fill-opacity="' + (0.3 + (c % 4) * 0.18) + '" class="bn-rain" style="animation-duration:' + (5 + (c % 5)) + 's; animation-delay:-' + (c % 7) + 's">' + chars + '</text>';
      }
      return '<rect width="1200" height="200" fill="#020617"/>' + cols + '<rect width="1200" height="200" fill="url(#' + u + 'f)"/><defs><linearGradient id="' + u + 'f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#020617" stop-opacity=".9"/><stop offset=".35" stop-color="#020617" stop-opacity="0"/></linearGradient></defs>';
    }},
    {id: 'sunset', name: 'Synth sunset', draw: function(u){
      var grid = ''; for(var i = 0; i < 16; i++) grid += '<line x1="600" y1="130" x2="' + (i * 80 - 40) + '" y2="200" stroke="#F0ABFC" stroke-opacity=".5"/>';
      for(var j = 0; j < 5; j++) grid += '<line x1="0" x2="1200" y1="' + (136 + j * j * 4 + j * 6) + '" y2="' + (136 + j * j * 4 + j * 6) + '" stroke="#F0ABFC" stroke-opacity=".5"/>';
      return '<defs><linearGradient id="' + u + 's" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1E1B4B"/><stop offset=".65" stop-color="#9D174D"/><stop offset="1" stop-color="#F97316"/></linearGradient><linearGradient id="' + u + 'o" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FDE047"/><stop offset="1" stop-color="#EC4899"/></linearGradient><clipPath id="' + u + 'c"><rect width="1200" height="130"/></clipPath></defs>' +
        '<rect width="1200" height="200" fill="url(#' + u + 's)"/><g clip-path="url(#' + u + 'c)"><circle cx="600" cy="130" r="90" fill="url(#' + u + 'o)"/>' + [96, 108, 118].map(function(y, i){ return '<rect x="480" y="' + y + '" width="240" height="' + (3 + i * 2) + '" fill="#9D174D"/>'; }).join('') + '</g>' +
        '<rect y="130" width="1200" height="70" fill="#1E1B4B"/>' + grid +
        '<path d="M0 130 L140 70 L260 130 Z M900 130 L1040 60 L1200 130 Z" fill="#312E81" opacity=".9"/>';
    }},
    {id: 'aurora', name: 'Aurora', draw: function(u){
      return '<defs><filter id="' + u + 'b"><feGaussianBlur stdDeviation="30"/></filter></defs><rect width="1200" height="200" fill="#0B1020"/>' +
        '<g filter="url(#' + u + 'b)"><ellipse cx="250" cy="90" rx="260" ry="70" fill="#14B8A6" class="bn-float"/><ellipse cx="650" cy="120" rx="300" ry="60" fill="#8B5CF6" class="bn-float" style="animation-delay:-3s"/><ellipse cx="1000" cy="70" rx="260" ry="70" fill="#22D3EE" class="bn-float" style="animation-delay:-6s"/><ellipse cx="820" cy="160" rx="200" ry="40" fill="#EC4899" opacity=".6" class="bn-float" style="animation-delay:-2s"/></g>' +
        Array.from({length: 40}, function(_, i){ return '<circle cx="' + ((i * 211) % 1200) + '" cy="' + ((i * 53) % 200) + '" r="1.1" fill="#fff" opacity=".7" class="bn-twinkle" style="animation-delay:' + (i % 5) + 's"/>'; }).join('');
    }},
    {id: 'topo', name: 'Topographic', draw: function(u){
      var rings = '';
      [[220, 120], [760, 80], [1080, 150]].forEach(function(c, k){
        for(var i = 1; i < 9; i++) rings += '<ellipse cx="' + c[0] + '" cy="' + c[1] + '" rx="' + (i * 34 + k * 6) + '" ry="' + (i * 20) + '" transform="rotate(' + (k * 15 - 10) + ' ' + c[0] + ' ' + c[1] + ')" fill="none" stroke="' + ['#FBBF24', '#F59E0B', '#FB923C'][k] + '" stroke-opacity="' + (0.65 - i * 0.06) + '" stroke-width="1.6"/>';
      });
      return '<rect width="1200" height="200" fill="#1C1410"/>' + rings;
    }},
    {id: 'blueprint', name: 'Blueprint', draw: function(u){
      var grid = ''; for(var x = 0; x <= 1200; x += 24) grid += '<line x1="' + x + '" y1="0" x2="' + x + '" y2="200" stroke="#fff" stroke-opacity="' + (x % 120 ? .07 : .16) + '"/>';
      for(var y = 0; y <= 200; y += 24) grid += '<line x1="0" y1="' + y + '" x2="1200" y2="' + y + '" stroke="#fff" stroke-opacity="' + (y % 120 ? .07 : .16) + '"/>';
      var box = function(x, y, w, t){ return '<g><rect x="' + x + '" y="' + y + '" width="' + w + '" height="44" rx="6" fill="none" stroke="#E0F2FE" stroke-width="2"/><text x="' + (x + w / 2) + '" y="' + (y + 27) + '" text-anchor="middle" font-family="ui-monospace,monospace" font-size="14" fill="#E0F2FE">' + t + '</text></g>'; };
      return '<rect width="1200" height="200" fill="#0C4A6E"/>' + grid +
        box(560, 20, 150, 'load balancer') + box(420, 110, 110, 'app-1') + box(580, 110, 110, 'app-2') + box(740, 110, 110, 'app-3') + box(930, 70, 120, 'postgres') +
        '<g stroke="#E0F2FE" stroke-width="2" fill="none" stroke-dasharray="6 6" class="bn-dash"><path d="M635 64 V86 H475 V110 M635 86 V110 M635 86 H795 V110 M850 132 H930"/></g>';
    }}
  ];
  function dpBannerById(id){ for(var i = 0; i < DP_BANNERS.length; i++) if(DP_BANNERS[i].id === id) return DP_BANNERS[i]; return DP_BANNERS[0]; }
  function dpBannerSvg(id){
    var b = dpBannerById(id);
    var uid = 'bn' + (++dpBannerSeq) + '_';
    return '<svg class="bn-svg bn-' + b.id + '" viewBox="0 0 1200 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' + b.draw(uid) + '</svg>';
  }
  var BANNER_KEY = 'fn-profile-banner';
  function dpMyBanner(){
    var v = null; try { v = localStorage.getItem(BANNER_KEY); } catch(e){}
    return v && dpBannerById(v).id === v ? v : 'pipeline';
  }
