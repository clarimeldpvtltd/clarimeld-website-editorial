(function(){
"use strict";
/* Clari Safari retest 2026-12-24 (after 1880660):
   1) Caption still said "Pinch or scroll to zoom" — refine-20261224.js
      targeted figcaption/.shot-caption, but the lightbox caption is .lb-cap.
   2) After Prev, dialog title updated but nested img alt stayed on the
      previous screen in Safari's AX tree — alt sync raced the showcase swap.
   Fix both deterministically from the dialog title, which is the single
   source the Prev/Next/open paths already update correctly. */
function wire(){
  var dlg=document.querySelector('dialog.shot-lightbox');
  if(!dlg)return false;
  var cap=dlg.querySelector('.lb-cap');
  if(cap)cap.textContent='Actual PM OS screen of a fictional demo workspace — invented companies, people and figures. Use Fit width or the zoom buttons to enlarge, then scroll or pan to read.';
  var img=dlg.querySelector('.lb-scroll img');
  var title=dlg.querySelector('.lb-title');
  var scroll=dlg.querySelector('.lb-scroll');
  /* title -> descriptive alt, from the showcase links themselves */
  var altByTitle={};
  document.querySelectorAll('[data-show-img]').forEach(function(a){
    var t=(a.getAttribute('aria-label')||'').replace('Open full-size screenshot: ','').trim();
    var im=a.querySelector('img');
    if(t&&im&&im.alt)altByTitle[t]=im.alt;
  });
  function syncAlt(){
    var t=title?title.textContent.trim():'';
    if(img&&altByTitle[t]&&img.alt!==altByTitle[t])img.alt=altByTitle[t];
    if(scroll&&t)scroll.setAttribute('aria-label','Screenshot: '+t+', scroll to pan');
  }
  syncAlt();
  if(title&&window.MutationObserver){
    new MutationObserver(syncAlt).observe(title,{childList:true,characterData:true,subtree:true});
  }
  /* belt-and-braces for engines that batch AX updates: re-sync after nav */
  dlg.addEventListener('click',function(e){
    if(e.target.closest&&e.target.closest('.lb-prev,.lb-next')){
      setTimeout(syncAlt,0);setTimeout(syncAlt,80);
    }
  });
  return true;
}
if(!wire()){
  /* lightbox is built by renovation-focus2 on DOMContentLoaded-ish; retry */
  var tries=0,iv=setInterval(function(){if(wire()||++tries>40)clearInterval(iv);},100);
}
})();
