
  // ---------- Ad preview (admins only, switched on from the dashboard) ----------
  // Made-up ads in the empty side gutters of wide screens, to see how real ones would sit.
  // Nobody else ever sees them. Hidden while an exam, essay, challenge or video is in progress.
  var DP_FAKE_ADS = [
    {brand: 'CloudNest', glyph: '<path d="M7 18h10a4 4 0 0 0 .5-7.97A6 6 0 0 0 6.1 9.2 4.5 4.5 0 0 0 7 18z"/>', c1: '#6366F1', c2: '#22D3EE', head: 'Ship your app in one click', body: 'Managed servers for side projects. Free tier, no card.', cta: 'Try it free'},
    {brand: 'LogLion', glyph: '<circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><path d="M8 11h6M11 8v6"/>', c1: '#F59E0B', c2: '#EF4444', head: 'grep, but for every server', body: 'Search a month of logs in under a second.', cta: 'See the demo'},
    {brand: 'PodPilot', glyph: '<circle cx="12" cy="12" r="9"/><path d="M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6 5.6 18.4"/>', c1: '#14B8A6', c2: '#3B82F6', head: 'Kubernetes without the headache', body: 'One dashboard for every cluster you run.', cta: 'Start in 5 min'},
    {brand: 'ByteForge', glyph: '<rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/>', c1: '#A855F7', c2: '#EC4899', head: 'The keyboard devs keep', body: 'Hot-swap switches, 30-day return.', cta: 'Shop now'}
  ];
  function dpAdOn(){ return !!(dpMe && dpMe.admin && dpLoad('fn-ad-preview', false)); }
  function dpAdCard(ad, tall){
    return '<a class="fake-ad' + (tall ? ' tall' : '') + '" href="#" data-fake-ad style="--a1:' + ad.c1 + ';--a2:' + ad.c2 + '"><span class="fa-label">Sample ad</span>' +
      '<span class="fa-logo"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + ad.glyph + '</svg></span>' +
      '<b class="fa-brand">' + ad.brand + '</b><span class="fa-head">' + ad.head + '</span><span class="fa-body">' + ad.body + '</span><span class="fa-cta">' + ad.cta + ' →</span></a>';
  }
  function dpPaintAds(){
    var on = dpAdOn(), rails = document.getElementById('adRails');
    if(!on){ if(rails) rails.remove(); document.body.classList.remove('ad-preview'); return; }
    if(!rails){
      rails = document.createElement('div'); rails.id = 'adRails'; rails.setAttribute('aria-hidden', 'true');
      var k = Math.floor(Date.now() / 60000) % DP_FAKE_ADS.length;
      rails.innerHTML = '<div class="ad-rail left">' + dpAdCard(DP_FAKE_ADS[k], true) + '</div><div class="ad-rail right">' + dpAdCard(DP_FAKE_ADS[(k + 1) % DP_FAKE_ADS.length], true) + dpAdCard(DP_FAKE_ADS[(k + 2) % DP_FAKE_ADS.length]) + '</div>';
      document.body.appendChild(rails);
    }
    document.body.classList.add('ad-preview');
    var busy = dpCurrentPage === 'essay' || dpCurrentPage === 'watch' || (dpCurrentPage === 'tools' && typeof dpChState !== 'undefined' && dpChState.mission) ||
      (dpCurrentPage === 'exam' && document.getElementById('exam') && document.getElementById('exam').classList.contains('exam-mode-run'));
    rails.classList.toggle('quiet', !!busy);
  }
  document.addEventListener('click', function(e){
    if(e.target.closest('[data-fake-ad]')){ e.preventDefault(); return; }
    if(e.target.closest('#admAdToggle')){ dpSave('fn-ad-preview', !dpLoad('fn-ad-preview', false)); dpPaintAds(); dpAdToggleLabel(); }
    setTimeout(dpPaintAds, 50);
  });
  function dpAdToggleLabel(){ var b = document.getElementById('admAdToggle'); if(b){ var on = dpLoad('fn-ad-preview', false); b.classList.toggle('on', !!on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); b.lastChild.textContent = on ? 'Ad preview: on' : 'Ad preview: off'; } }
  dpWhenMe(function(){ dpPaintAds(); dpAdToggleLabel(); });
  (function(){
    var onPage = dpOnPage;
    dpOnPage = function(id){ var r = onPage.apply(this, arguments); setTimeout(dpPaintAds, 30); return r; };
  })();
