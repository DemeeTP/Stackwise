  // ---------- v177: accessibility helpers ----------
  // A box that scrolls sideways has to be reachable with the keyboard (Tab, then arrow keys), but only while
  // it really scrolls: on a wide screen the Docs diagrams fit, and 65 extra tab stops would just be in the way.
  function dpScrollFocus(root){
    (root || document).querySelectorAll('.dg-scroll').forEach(function(el){
      var scrolls = el.scrollWidth > el.clientWidth + 1;
      if(scrolls && el.getAttribute('tabindex') !== '0'){
        el.setAttribute('tabindex', '0'); el.setAttribute('role', 'region'); el.setAttribute('aria-label', 'Diagram, scroll sideways to see all of it');
      } else if(!scrolls && el.hasAttribute('tabindex')){
        el.removeAttribute('tabindex'); el.removeAttribute('role'); el.removeAttribute('aria-label');
      }
    });
  }
  var dpA11yLearnPrev = dpAfterLearnRender;
  dpAfterLearnRender = function(contentEl){
    var r = dpA11yLearnPrev.apply(this, arguments);
    try { dpScrollFocus(contentEl); } catch(e){}
    return r;
  };
  var dpA11yResizeT = null;
  window.addEventListener('resize', function(){
    clearTimeout(dpA11yResizeT);
    dpA11yResizeT = setTimeout(function(){ try { dpScrollFocus(document.getElementById('learnContent')); } catch(e){} }, 250);
  });
