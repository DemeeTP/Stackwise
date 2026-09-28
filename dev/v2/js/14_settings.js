
  // ---------- Settings: side nav follows the scroll + a gallery of drawn avatars ----------
  var dpSpyObserver = null;
  function dpSettingsSpy(on){
    if(dpSpyObserver){ dpSpyObserver.disconnect(); dpSpyObserver = null; }
    if(!on || !window.IntersectionObserver) return;
    var btns = Array.prototype.slice.call(document.querySelectorAll('.settings-nav [data-jump]'));
    var secs = btns.map(function(b){ return document.getElementById(b.getAttribute('data-jump')); }).filter(Boolean);
    var visible = {};
    dpSpyObserver = new IntersectionObserver(function(entries){
      entries.forEach(function(en){ visible[en.target.id] = en.isIntersecting; });
      // the first section (top to bottom) that's in the reading band wins
      var cur = null;
      for(var i = 0; i < secs.length; i++){ if(visible[secs[i].id]){ cur = secs[i].id; break; } }
      if(!cur) return;
      btns.forEach(function(b){ b.classList.toggle('on', b.getAttribute('data-jump') === cur); });
    }, {rootMargin: '-90px 0px -55% 0px', threshold: 0});
    secs.forEach(function(s){ dpSpyObserver.observe(s); });
  }

  // Twelve original avatars, drawn as SVG (no photos, no known characters).
  var DP_AVATARS = (function(){
    var bg = function(id, a, b){ return '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + a + '"/><stop offset="1" stop-color="' + b + '"/></linearGradient></defs><rect width="120" height="120" fill="url(#' + id + ')"/>'; };
    var list = [
      ['robot', 'Robot', bg('a', '#6366F1', '#14B8A6') +
        '<path d="M22 120c0-20 17-30 38-30s38 10 38 30z" fill="#CBD5E1"/><rect x="52" y="80" width="16" height="12" fill="#94A3B8"/>' +
        '<line x1="60" y1="36" x2="60" y2="22" stroke="#F1F5F9" stroke-width="4" stroke-linecap="round"/><circle cx="60" cy="19" r="6" fill="#F59E0B"/>' +
        '<rect x="23" y="52" width="10" height="18" rx="4" fill="#E2E8F0"/><rect x="87" y="52" width="10" height="18" rx="4" fill="#E2E8F0"/>' +
        '<rect x="30" y="34" width="60" height="50" rx="16" fill="#F8FAFC"/><rect x="38" y="44" width="44" height="28" rx="9" fill="#0F172A"/>' +
        '<circle cx="50" cy="57" r="5" fill="#5EEAD4"/><circle cx="70" cy="57" r="5" fill="#5EEAD4"/><path d="M53 66q7 4 14 0" stroke="#5EEAD4" stroke-width="3" fill="none" stroke-linecap="round"/>' +
        '<circle cx="42" cy="104" r="4" fill="#6366F1"/><rect x="52" y="100" width="24" height="8" rx="4" fill="#94A3B8"/>'],
      ['cat', 'Cat', bg('b', '#F59E0B', '#EF4444') +
        '<path d="M24 120c0-18 16-28 36-28s36 10 36 28z" fill="#EA580C"/>' +
        '<path d="M34 48l4-28 18 17z" fill="#FB923C"/><path d="M86 48l-4-28-18 17z" fill="#FB923C"/><path d="M39 42l2-14 9 9z" fill="#FED7AA"/><path d="M81 42l-2-14-9 9z" fill="#FED7AA"/>' +
        '<circle cx="60" cy="64" r="30" fill="#FB923C"/><ellipse cx="60" cy="76" rx="15" ry="11" fill="#FFEDD5"/>' +
        '<ellipse cx="48" cy="61" rx="4.5" ry="6.5" fill="#1F2937"/><ellipse cx="72" cy="61" rx="4.5" ry="6.5" fill="#1F2937"/><circle cx="49.5" cy="59" r="1.6" fill="#fff"/><circle cx="73.5" cy="59" r="1.6" fill="#fff"/>' +
        '<path d="M57 71h6l-3 4z" fill="#BE185D"/><path d="M60 75q-3 5-7 3M60 75q3 5 7 3" stroke="#7C2D12" stroke-width="1.8" fill="none" stroke-linecap="round"/>' +
        '<path d="M28 62c0-36 64-36 64 0" stroke="#1E293B" stroke-width="6" fill="none"/><rect x="21" y="55" width="13" height="22" rx="6" fill="#1E293B"/><rect x="86" y="55" width="13" height="22" rx="6" fill="#1E293B"/><rect x="24" y="60" width="4" height="12" rx="2" fill="#38BDF8"/>'],
      ['owl', 'Owl', bg('c', '#0EA5E9', '#6366F1') +
        '<path d="M34 40l6-16 10 12zM86 40l-6-16-10 12z" fill="#92400E"/>' +
        '<ellipse cx="60" cy="80" rx="36" ry="44" fill="#B45309"/><ellipse cx="60" cy="98" rx="21" ry="24" fill="#FDE68A"/>' +
        '<path d="M50 94q4 3 8 0M62 94q4 3 8 0M56 104q4 3 8 0" stroke="#D97706" stroke-width="2" fill="none" stroke-linecap="round"/>' +
        '<circle cx="46" cy="62" r="12" fill="#fff"/><circle cx="74" cy="62" r="12" fill="#fff"/><circle cx="47" cy="63" r="5.5" fill="#111827"/><circle cx="73" cy="63" r="5.5" fill="#111827"/><circle cx="49" cy="61" r="1.8" fill="#fff"/><circle cx="75" cy="61" r="1.8" fill="#fff"/>' +
        '<circle cx="46" cy="62" r="14" fill="none" stroke="#111827" stroke-width="3"/><circle cx="74" cy="62" r="14" fill="none" stroke="#111827" stroke-width="3"/><path d="M58 60h4" stroke="#111827" stroke-width="3"/>' +
        '<path d="M55 73h10l-5 8z" fill="#F59E0B"/>'],
      ['astronaut', 'Astronaut', bg('d', '#1E1B4B', '#7C3AED') +
        '<circle cx="18" cy="22" r="1.6" fill="#fff"/><circle cx="100" cy="16" r="1.2" fill="#fff"/><circle cx="104" cy="44" r="1.8" fill="#fff"/><circle cx="14" cy="58" r="1.2" fill="#fff"/><circle cx="92" cy="30" r="1" fill="#fff"/>' +
        '<path d="M20 120c0-22 18-32 40-32s40 10 40 32z" fill="#E2E8F0"/><rect x="44" y="98" width="32" height="14" rx="4" fill="#CBD5E1"/><circle cx="50" cy="105" r="3" fill="#EF4444"/><circle cx="60" cy="105" r="3" fill="#22C55E"/><circle cx="70" cy="105" r="3" fill="#3B82F6"/>' +
        '<circle cx="60" cy="56" r="32" fill="#F8FAFC"/><rect x="24" y="50" width="8" height="16" rx="3" fill="#CBD5E1"/><rect x="88" y="50" width="8" height="16" rx="3" fill="#CBD5E1"/>' +
        '<ellipse cx="60" cy="58" rx="22" ry="18" fill="#1E293B"/><path d="M46 50q6-8 16-7" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" opacity=".55"/><circle cx="72" cy="66" r="2.5" fill="#fff" opacity=".4"/>'],
      ['ninja', 'Ninja', bg('e', '#DC2626', '#7C2D12') +
        '<path d="M24 120c0-20 16-30 36-30s36 10 36 30z" fill="#111827"/>' +
        '<circle cx="60" cy="60" r="31" fill="#1F2937"/><rect x="34" y="53" width="52" height="16" rx="8" fill="#F5D0A9"/>' +
        '<ellipse cx="50" cy="61" rx="4" ry="4.5" fill="#111827"/><ellipse cx="70" cy="61" rx="4" ry="4.5" fill="#111827"/><path d="M44 55l10 3M76 55l-10 3" stroke="#111827" stroke-width="2.5" stroke-linecap="round"/>' +
        '<rect x="29" y="40" width="62" height="8" rx="3" fill="#EF4444"/><path d="M90 42l18-8-6 10 8 4-20 0z" fill="#EF4444"/>'],
      ['bear', 'Builder bear', bg('f', '#14B8A6', '#0EA5E9') +
        '<path d="M24 120c0-20 16-30 36-30s36 10 36 30z" fill="#F97316"/><path d="M50 92l10 16 10-16" stroke="#FACC15" stroke-width="4" fill="none"/>' +
        '<circle cx="60" cy="66" r="29" fill="#92400E"/><ellipse cx="60" cy="77" rx="13" ry="10" fill="#FDE68A"/><ellipse cx="60" cy="72" rx="5" ry="3.5" fill="#1F2937"/><path d="M60 76v4M56 81q4 3 8 0" stroke="#1F2937" stroke-width="2" fill="none" stroke-linecap="round"/>' +
        '<circle cx="49" cy="62" r="3.5" fill="#1F2937"/><circle cx="71" cy="62" r="3.5" fill="#1F2937"/>' +
        '<path d="M31 50c0-26 58-26 58 0z" fill="#FACC15"/><rect x="24" y="47" width="72" height="8" rx="4" fill="#EAB308"/><rect x="56" y="26" width="8" height="22" rx="3" fill="#EAB308"/>'],
      ['panda', 'Panda', bg('g', '#22C55E', '#15803D') +
        '<path d="M24 120c0-20 16-30 36-30s36 10 36 30z" fill="#111827"/><path d="M40 120c0-12 9-20 20-20s20 8 20 20z" fill="#F8FAFC"/>' +
        '<circle cx="36" cy="40" r="11" fill="#111827"/><circle cx="84" cy="40" r="11" fill="#111827"/>' +
        '<circle cx="60" cy="64" r="31" fill="#F8FAFC"/>' +
        '<ellipse cx="47" cy="62" rx="8" ry="10" fill="#111827" transform="rotate(-25 47 62)"/><ellipse cx="73" cy="62" rx="8" ry="10" fill="#111827" transform="rotate(25 73 62)"/>' +
        '<circle cx="48" cy="61" r="3" fill="#fff"/><circle cx="72" cy="61" r="3" fill="#fff"/><ellipse cx="60" cy="74" rx="5" ry="3.5" fill="#111827"/><path d="M55 80q5 4 10 0" stroke="#111827" stroke-width="2" fill="none" stroke-linecap="round"/>' +
        '<circle cx="42" cy="76" r="4" fill="#FDA4AF" opacity=".7"/><circle cx="78" cy="76" r="4" fill="#FDA4AF" opacity=".7"/>'],
      ['alien', 'Alien', bg('h', '#84CC16', '#0D9488') +
        '<path d="M28 120c0-18 14-28 32-28s32 10 32 28z" fill="#4D7C0F"/>' +
        '<path d="M44 34l-8-16M76 34l8-16" stroke="#A3E635" stroke-width="3" stroke-linecap="round"/><circle cx="35" cy="16" r="5" fill="#FDE047"/><circle cx="85" cy="16" r="5" fill="#FDE047"/>' +
        '<path d="M60 30c22 0 32 16 32 32 0 18-16 32-32 32S28 80 28 62c0-16 10-32 32-32z" fill="#A3E635"/>' +
        '<ellipse cx="47" cy="62" rx="10" ry="7" fill="#111827" transform="rotate(20 47 62)"/><ellipse cx="73" cy="62" rx="10" ry="7" fill="#111827" transform="rotate(-20 73 62)"/><circle cx="44" cy="60" r="2" fill="#fff"/><circle cx="70" cy="60" r="2" fill="#fff"/>' +
        '<path d="M54 80q6 4 12 0" stroke="#3F6212" stroke-width="2.5" fill="none" stroke-linecap="round"/>'],
      ['wizard', 'Sudo wizard', bg('i', '#7C3AED', '#DB2777') +
        '<path d="M26 120c0-18 15-26 34-26s34 8 34 26z" fill="#1E3A8A"/>' +
        '<circle cx="60" cy="70" r="20" fill="#FCD9B6"/><path d="M40 72c0 26 12 36 20 36s20-10 20-36c-6 8-14 10-20 10s-14-2-20-10z" fill="#F8FAFC"/>' +
        '<path d="M52 83q8-5 16 0" stroke="#E2E8F0" stroke-width="3" fill="none" stroke-linecap="round"/>' +
        '<circle cx="52" cy="68" r="2.5" fill="#1F2937"/><circle cx="68" cy="68" r="2.5" fill="#1F2937"/><circle cx="46" cy="75" r="3" fill="#FB7185" opacity=".5"/><circle cx="74" cy="75" r="3" fill="#FB7185" opacity=".5"/>' +
        '<path d="M30 58L62 10l28 48z" fill="#1E40AF"/><ellipse cx="60" cy="57" rx="34" ry="7" fill="#1D4ED8"/>' +
        '<path d="M58 32l2-5 2 5 5 2-5 2-2 5-2-5-5-2z" fill="#FDE047"/><circle cx="72" cy="44" r="2" fill="#FDE047"/><circle cx="48" cy="46" r="1.6" fill="#FDE047"/>'],
      ['octopus', 'Octopus', bg('j', '#06B6D4', '#3B82F6') +
        '<path d="M34 76c-6 14-14 18-20 22M46 82c-2 14-6 22-12 30M60 84v34M74 82c2 14 6 22 12 30M86 76c6 14 14 18 20 22" stroke="#A855F7" stroke-width="9" fill="none" stroke-linecap="round"/>' +
        '<path d="M28 70c0-34 16-46 32-46s32 12 32 46c0 10-14 16-32 16S28 80 28 70z" fill="#A855F7"/>' +
        '<circle cx="48" cy="60" r="9" fill="#fff"/><circle cx="72" cy="60" r="9" fill="#fff"/><circle cx="50" cy="61" r="4.5" fill="#111827"/><circle cx="74" cy="61" r="4.5" fill="#111827"/>' +
        '<path d="M52 74q8 6 16 0" stroke="#581C87" stroke-width="2.5" fill="none" stroke-linecap="round"/><circle cx="44" cy="40" r="4" fill="#C084FC"/><circle cx="54" cy="34" r="2.5" fill="#C084FC"/>'],
      ['daemon', 'Friendly daemon', bg('k', '#334155', '#0F172A') +
        '<path d="M34 118V58c0-18 12-30 26-30s26 12 26 30v60l-8-8-9 8-9-8-9 8-9-8z" fill="#F8FAFC"/>' +
        '<ellipse cx="51" cy="58" rx="4.5" ry="6" fill="#0F172A"/><ellipse cx="69" cy="58" rx="4.5" ry="6" fill="#0F172A"/><circle cx="45" cy="68" r="3.5" fill="#FDA4AF" opacity=".7"/><circle cx="75" cy="68" r="3.5" fill="#FDA4AF" opacity=".7"/>' +
        '<path d="M55 70q5 4 10 0" stroke="#0F172A" stroke-width="2.2" fill="none" stroke-linecap="round"/>' +
        '<text x="60" y="96" font-family="ui-monospace,Menlo,Consolas,monospace" font-size="15" font-weight="700" fill="#22C55E" text-anchor="middle">$_</text>'],
      ['fox', 'Fox', bg('l', '#FB7185', '#F97316') +
        '<path d="M26 120c0-18 15-28 34-28s34 10 34 28z" fill="#C2410C"/>' +
        '<path d="M32 50l2-30 20 18zM88 50l-2-30-20 18z" fill="#EA580C"/><path d="M37 44l1-15 10 9zM83 44l-1-15-10 9z" fill="#1F2937"/>' +
        '<path d="M30 52c0-14 14-20 30-20s30 6 30 20c0 12-12 30-30 34-18-4-30-22-30-34z" fill="#F97316"/>' +
        '<path d="M30 56c6 12 18 20 30 30 12-10 24-18 30-30-8 6-18 8-30 8s-22-2-30-8z" fill="#FFF7ED"/>' +
        '<ellipse cx="48" cy="58" rx="4" ry="5" fill="#1F2937"/><ellipse cx="72" cy="58" rx="4" ry="5" fill="#1F2937"/><ellipse cx="60" cy="74" rx="4.5" ry="3.5" fill="#1F2937"/>' +
        '<rect x="30" y="96" width="60" height="22" rx="3" fill="#475569"/><rect x="34" y="99" width="52" height="16" rx="2" fill="#0F172A"/><circle cx="60" cy="107" r="3.5" fill="#38BDF8"/>']
    ];
    return list.map(function(a){
      var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">' + a[2] + '</svg>';
      return {id: a[0], name: a[1], url: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)};
    });
  })();

  // ----- Change picture / Change banner: open as a picker instead of showing everything at once -----
  function dpSetMyAvatar(value, msg){
    var prev = dpAvatar;
    dpAvatar = value || null;
    try { if(dpAvatar) localStorage.setItem(AVATAR_KEY, dpAvatar); else localStorage.removeItem(AVATAR_KEY); } catch(e){ dpSetAvatarStatus('Could not save the picture (browser storage is full or blocked).', false); }
    dpRefreshChrome(); dpFillProfileForm();
    if(dpMe){
      dpApi('PUT', '/api/profile', {avatar: value || ''}).then(function(r){
        if(!r.ok){ dpAvatar = prev; dpRefreshChrome(); dpFillProfileForm(); dpSetAvatarStatus((r.data && r.data.error) || 'Could not save the picture.', false); return; }
        dpApplyServerUser(r.data.user); dpRefreshChrome();
        dpSetAvatarStatus(msg || 'Picture updated', true);
      });
    } else dpSetAvatarStatus(msg || 'Picture updated', true);
  }
  function dpSetMyBanner(id){
    try { localStorage.setItem(BANNER_KEY, id); } catch(e){}
    if(dpMe){ dpMe.banner = id; dpApi('PUT', '/api/profile', {banner: id}).then(function(r){ if(!r.ok) dpToast('<span>' + dpEsc((r.data && r.data.error) || 'Could not save the banner.') + '</span>'); }); }
    dpFillProfileForm();
    if(dpCurrentPage === 'profile') dpRenderProfile();
  }
  function dpOpenPicturePicker(){
    var cur = dpAvatar || '';
    dpOpenModal('<h3 id="appModalTitle">Change picture</h3><p class="modal-sub">Upload a photo, or pick one of the twelve drawn for this site.</p>' +
      '<div class="pic-picker">' +
        '<div class="pic-now"><span class="avatar avatar-xl" id="picNow">' + dpAvatarHtml() + '</span>' +
          '<button type="button" class="btn btn-grad btn-sm" id="picUpload">' + DP_ICONS.image + 'Upload a photo</button>' +
          (cur ? '<button type="button" class="btn btn-ghost btn-sm" id="picRemove">Remove picture</button>' : '') +
          '<small>PNG, JPG, WebP or GIF. Cropped to a square.</small></div>' +
        '<div class="pic-grid">' + DP_AVATARS.map(function(a, k){
          var on = cur === 'preset:' + a.id;
          return '<button type="button" class="avatar-pick' + (on ? ' on' : '') + '" data-avatar-pick="' + a.id + '" style="animation-delay:' + (k * 0.03) + 's" aria-pressed="' + (on ? 'true' : 'false') + '"><img src="' + a.url + '" alt=""><span>' + dpEsc(a.name) + '</span></button>';
        }).join('') + '</div></div>', {wide: true});
    document.getElementById('picUpload').addEventListener('click', function(){ dpCloseModal(); document.getElementById('avatarFile').click(); });
    var rm = document.getElementById('picRemove');
    if(rm) rm.addEventListener('click', function(){ dpCloseModal(); dpSetMyAvatar('', 'Picture removed'); });
  }
  function dpOpenBannerPicker(){
    var cur = dpMyBanner();
    dpOpenModal('<h3 id="appModalTitle">Change banner</h3><p class="modal-sub">The first thing people see on your profile. They move gently (and hold still if your device asks for less motion).</p>' +
      '<div class="banner-grid">' + DP_BANNERS.map(function(b, k){
        var on = b.id === cur;
        return '<button type="button" class="banner-pick' + (on ? ' on' : '') + '" data-banner-pick="' + b.id + '" style="animation-delay:' + (k * 0.035) + 's" aria-pressed="' + (on ? 'true' : 'false') + '">' + dpBannerSvg(b.id) + '<span class="banner-name">' + (on ? DP_ICONS.check : '') + dpEsc(b.name) + '</span></button>';
      }).join('') + '</div>', {wide: true});
  }
  document.addEventListener('click', function(e){
    var t0;
    if((t0 = e.target.closest('[data-avatar-pick]'))){
      var a = DP_AVATARS.filter(function(x){ return x.id === t0.getAttribute('data-avatar-pick'); })[0];
      if(!a) return;
      dpCloseModal();
      dpSetMyAvatar('preset:' + a.id, a.name + ' is your picture now');
      return;
    }
    if((t0 = e.target.closest('[data-banner-pick]'))){ dpCloseModal(); dpSetMyBanner(t0.getAttribute('data-banner-pick')); dpToast('<span>Banner changed to ' + dpEsc(dpBannerById(t0.getAttribute('data-banner-pick')).name) + '</span>'); return; }
    if(e.target.closest('#changePicBtn') || e.target.closest('#setAvatar')){ dpOpenPicturePicker(); return; }
    if(e.target.closest('#changeBannerBtn') || e.target.closest('#setBanner')){ dpOpenBannerPicker(); return; }
    if(e.target.closest('#visToggle')){
      if(!dpMe) return;
      var btn = e.target.closest('#visToggle'), want = !dpMe.isPublic;
      btn.disabled = true;
      dpApi('PUT', '/api/profile', {isPublic: want}).then(function(r){
        btn.disabled = false;
        if(!r.ok){ dpToast('<span>' + dpEsc((r.data && r.data.error) || 'Could not change it.') + '</span>'); return; }
        dpApplyServerUser(r.data.user); dpMe.isPublic = r.data.user.isPublic;
        dpFillProfileForm();
        dpToast('<span>' + (dpMe.isPublic ? DP_ICONS.globe + ' Your profile is public' : DP_ICONS.lock + ' Your profile is private: only friends see it') + '</span>');
      });
      return;
    }
    if(e.target.closest('#copyProfileLink')){
      var link = location.origin + '/u/' + encodeURIComponent(dpMe ? dpMe.username : dpUsername());
      var ok = function(){ dpToast('<span>Link copied</span>', 1600); };
      if(navigator.clipboard) navigator.clipboard.writeText(link).then(ok, function(){ window.prompt('Your profile link', link); }); else window.prompt('Your profile link', link);
      return;
    }
    if(e.target.closest('#deleteAccountBtn')){ dpDeleteAccount(); return; }
  });
  function dpPaintAccountSection(){
    var el = document.getElementById('accountBody');
    if(!el) return;
    if(!dpAuth.checked){ el.innerHTML = '<p class="stat-sub">Checking…</p>'; return; }
    if(!dpAuth.available){ el.innerHTML = '<p>Accounts work on study.demee.cc. Here, everything is kept in this browser.</p>'; return; }
    if(!dpMe){
      el.innerHTML = '<p>You\'re not signed in. Your progress is kept in this browser only. Sign in to save it to an account, post reviews, and add friends.</p><div class="oauth-list inline">' + dpSignInButtonsHtml() + '</div>';
      return;
    }
    el.innerHTML = '<div class="acct-card">' + dpUserAvatarHtml(dpMe, 'avatar-md') + '<div><b>' + dpEsc(dpMe.name || dpMe.username) + '</b><small>@' + dpEsc(dpMe.username) + (dpMe.email ? ' · ' + dpEsc(dpMe.email) : '') + '</small></div></div>' +
      '<p class="stat-sub">Your progress and notes sync to this account. Your email is only used to sign you in and is never shown to anyone.</p>' +
      '<div class="acct-actions"><button type="button" class="btn" data-action="logout">' + DP_ICONS.logout + 'Log out</button><button type="button" class="btn btn-ghost danger-text" id="deleteAccountBtn">Delete account</button></div>';
  }
