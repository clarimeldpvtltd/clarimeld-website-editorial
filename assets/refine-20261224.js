(function(){
"use strict";
/* Pause motion (privacy-referenced control) */
var paused=sessionStorage.getItem('clarimeld-motion')==='paused';
function applyMotion(){document.documentElement.classList.toggle('motion-paused',paused);var b=document.querySelector('.pause-motion');if(b){b.textContent=paused?'Resume motion':'Pause motion';b.setAttribute('aria-pressed',paused?'true':'false');}}
var foot=document.querySelector('.foot-social');
if(foot){var btn=document.createElement('button');btn.type='button';btn.className='pause-motion';btn.addEventListener('click',function(){paused=!paused;sessionStorage.setItem('clarimeld-motion',paused?'paused':'on');applyMotion();});foot.appendChild(document.createTextNode(' · '));foot.appendChild(btn);}
applyMotion();
/* Mobile menu: scroll focused into view + trap Tab inside while open */
var menu=document.getElementById('mobileMenu'),menuBtn=document.getElementById('menuBtn');
if(menu){menu.addEventListener('focusin',function(e){e.target.scrollIntoView({block:'nearest'});});
document.addEventListener('keydown',function(e){if(menu.hidden||e.key!=='Tab')return;var items=[menuBtn].concat([].slice.call(menu.querySelectorAll('a[href]')));var i=items.indexOf(document.activeElement);if(i<0)return;e.preventDefault();var n=e.shiftKey?(i-1+items.length)%items.length:(i+1)%items.length;items[n].focus();});}
/* Contact intent: title/headline/copy fit intent; general includes Connector */
var intent=new URLSearchParams(location.search).get('intent');
var map={demo:['Request a Demo','Request a PM OS demo','We reply to your work email to arrange your demo by email — no time slot is booked by this form.'],
pricing:['PM OS Pricing Enquiry','Ask about PM OS pricing','Tell us about your team and we will reply to your work email with pricing for your situation.'],
writer:['Writer OS Waitlist','Join the Writer OS waitlist','Writer OS is coming soon. Leave your work email and we will tell you when it opens.'],
public:['Public OS Waitlist','Join the Public OS waitlist','Public OS is coming soon. Leave your work email and we will tell you when it opens.'],
suite:['Suite Waitlist','Join the Suite waitlist','Suite is coming soon. Leave your work email and we will tell you when it opens.'],
connector:['Connector Waitlist','Join the Connector waitlist','Connector is coming soon. Tell us which tools you use and we will tell you when it opens.'],
waitlist:['Clarimeld Waitlist','Join a Clarimeld waitlist','Writer OS, Public OS, Suite and Connector are coming soon. Choose one and leave your work email.']};
if(intent&&map[intent]){document.title=map[intent][0]+' | Clarimeld';var t=document.getElementById('contactTitle');if(t)t.textContent=map[intent][1];var s=document.getElementById('contactSub');if(s)s.textContent=map[intent][2];}
/* Lightbox fit-to-width initial + zoom controls */
var dlg=document.querySelector('dialog.shot-lightbox');
if(dlg){var bar=document.createElement('div');bar.className='zoom-bar';
bar.innerHTML='<button type="button" data-z="out" aria-label="Zoom out">−</button><button type="button" data-z="fit">Fit width</button><button type="button" data-z="in" aria-label="Zoom in">+</button><button type="button" data-z="reset">Reset</button>';
dlg.appendChild(bar);var scale=1;
function img(){return dlg.querySelector('img');}
function setScale(v){scale=Math.max(.25,Math.min(3,v));var i=img();if(i){i.style.width=(1200*scale)+'px';i.style.maxWidth='none';}}
function fit(){var sc=dlg.querySelector('.shot-scroll')||dlg;setScale(Math.max(.25,(sc.clientWidth-16)/1200));}
bar.addEventListener('click',function(e){var z=e.target.dataset&&e.target.dataset.z;if(!z)return;if(z==='in')setScale(scale*1.25);else if(z==='out')setScale(scale/1.25);else if(z==='fit')fit();else setScale(1);});
new MutationObserver(function(){if(dlg.open)setTimeout(fit,30);}).observe(dlg,{attributes:true,attributeFilter:['open']});
var cap=dlg.querySelector('figcaption,.shot-caption');if(cap)cap.textContent='Fictional demo workspace. Use Fit width, zoom buttons, scroll or pan to read.';
}
})();
