/* Reveal failsafe 2026-12-24: content must never stay hidden/blurred if
   IntersectionObserver is missing, interrupted, or scroll restoration /
   back-navigation lands mid-section. Adds .in to any .rv already in or
   near the viewport; never removes .in, so nothing re-blurs on scroll. */
(function(){
"use strict";
function revealVisible(){
  var vh=window.innerHeight||document.documentElement.clientHeight;
  document.querySelectorAll('.rv:not(.in)').forEach(function(el){
    var r=el.getBoundingClientRect();
    if(r.top<vh*1.12&&r.bottom>0){el.classList.add('in','settled');}
  });
}
if(!('IntersectionObserver' in window)){
  document.documentElement.classList.remove('js-anim');
  document.querySelectorAll('.rv').forEach(function(el){el.classList.add('in','settled');});
  return;
}
var ticking=false;
function onScroll(){if(ticking)return;ticking=true;requestAnimationFrame(function(){ticking=false;revealVisible();});}
window.addEventListener('scroll',onScroll,{passive:true});
window.addEventListener('resize',onScroll);
window.addEventListener('pageshow',revealVisible);
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',revealVisible);
else revealVisible();
setTimeout(revealVisible,800);
setTimeout(revealVisible,2000);
})();
