/* Broken-thread choreography 2026-12-24. Native scroll drives the story:
   the scene nearest viewport centre becomes active, the luminous thread
   fills to match, progress 01-05 syncs. Reverse scroll works naturally.
   No autoplay, no scroll hijack, no blur. If IO is missing, reduced
   motion is preferred, or motion is paused, everything stays readable. */
(function(){
"use strict";
var stage=document.querySelector('.thread-stage');
if(!stage)return;
var scenes=[].slice.call(stage.querySelectorAll('.thread-scene'));
var marks=[].slice.call(stage.querySelectorAll('.thread-progress li'));
var rail=stage.querySelector('.thread-scenes');
if(!scenes.length||!rail)return;
var reduced=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
function setActive(i){
  scenes.forEach(function(s,j){s.classList.toggle('active',j===i);});
  marks.forEach(function(m,j){m.classList.toggle('on',j===i);});
}
function update(){
  var vh=window.innerHeight||document.documentElement.clientHeight;
  var mid=vh*0.5,best=0,bestDist=Infinity;
  scenes.forEach(function(s,j){
    var r=s.getBoundingClientRect();
    var d=Math.abs((r.top+r.bottom)/2-mid);
    if(d<bestDist){bestDist=d;best=j;}
  });
  setActive(best);
  var rr=rail.getBoundingClientRect();
  var travelled=(mid-rr.top)/Math.max(1,rr.height);
  rail.style.setProperty('--thread-progress',Math.max(0,Math.min(1,travelled)).toFixed(4));
}
if(reduced||!('IntersectionObserver' in window)){
  scenes.forEach(function(s){s.classList.add('active');});
  marks.forEach(function(m){m.classList.add('on');});
  rail.style.setProperty('--thread-progress','1');
  return;
}
document.documentElement.classList.add('js-thread');
var ticking=false;
function onScroll(){
  if(ticking)return;ticking=true;
  requestAnimationFrame(function(){ticking=false;update();});
}
window.addEventListener('scroll',onScroll,{passive:true});
window.addEventListener('resize',onScroll);
window.addEventListener('pageshow',update);
update();
setTimeout(update,400);
})();
