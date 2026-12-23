/* Screen-size QA 2026-12-23: reveal analytics consent only after the visitor
   scrolls past the hero, so it can never obscure the hero or its CTAs.
   Analytics stays off until explicit accept, so delaying the banner is
   privacy-safe. Footer "Analytics preferences" (at page bottom) shows it
   immediately because scroll position is already past the threshold. */
(function(){
  function maybeShow(){
    var b=document.querySelector('.analytics-consent');
    if(!b||b.classList.contains('consent-shown'))return;
    if(window.scrollY>180||document.documentElement.scrollHeight<=window.innerHeight+200){
      b.classList.add('consent-shown');
    }
  }
  window.addEventListener('scroll',maybeShow,{passive:true});
  window.addEventListener('resize',maybeShow);
  if(window.MutationObserver){
    new MutationObserver(maybeShow).observe(document.body,{childList:true});
  }
  document.addEventListener('DOMContentLoaded',maybeShow);
  maybeShow();
})();
