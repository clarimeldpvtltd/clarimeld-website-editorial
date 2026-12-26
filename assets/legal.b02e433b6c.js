(function(){
"use strict";
var links = Array.prototype.slice.call(document.querySelectorAll(".prv-toc-link,.trm-toc-link"));
if(!links.length) return;
function update(){
  var current = null;
  links.forEach(function(l){
    var t = document.getElementById((l.getAttribute("href")||"").slice(1));
    if(t && t.getBoundingClientRect().top <= 120) current = l;
  });
  links.forEach(function(l){
    if(l === current) l.setAttribute("aria-current","location");
    else l.removeAttribute("aria-current");
  });
}
var ticking=false;
window.addEventListener("scroll", function(){
  if(ticking) return; ticking=true;
  requestAnimationFrame(function(){ ticking=false; update(); });
},{passive:true});
window.addEventListener("resize", update);
update();
})();
