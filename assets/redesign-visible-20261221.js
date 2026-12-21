/* Clarimeld visibility failsafe (2026-12-21): content must never stay blank
   after the hero. Reveal animations are an enhancement, not a gate: anything
   near the viewport is shown promptly, and everything is shown within a few
   seconds even if an observer, a pinned section or another script fails.
   Inline styles only, so the strict CSP cannot block this. */
(function(){
  function show(el){ if(el && !el.classList.contains('in')){ el.classList.add('in'); el.classList.add('settled'); } }
  function sweep(){
    var vh = window.innerHeight || 800;
    document.querySelectorAll('.rv:not(.in)').forEach(function(el){
      var r = el.getBoundingClientRect();
      if(r.top < vh * 1.2) show(el);
    });
  }
  function showAll(){
    document.querySelectorAll('.rv').forEach(show);
    document.querySelectorAll('.card,.chapter,.scene,.connector,.pricing-shell,.guard-card,.handoffs,.toolchips,.facts')
      .forEach(function(el){ el.classList.add('play'); el.classList.add('played'); });
  }
  function painGuard(){
    var pain = document.getElementById('pain');
    if(!pain) return;
    if(window.innerWidth > 640){
      /* shorten the pinned scene so it never reads as a blank screen */
      pain.style.height = '215vh';
      var r = pain.getBoundingClientRect(), vh = window.innerHeight || 800;
      if(r.top < vh && r.bottom > 0){
        var lines = pain.querySelectorAll('.pain-line'), anyVisible = false;
        lines.forEach(function(l){ if(parseFloat(l.style.opacity || '0') > 0.35) anyVisible = true; });
        if(!anyVisible && lines.length){
          var progress = Math.min(1, Math.max(0, -r.top / Math.max(1, pain.offsetHeight - vh)));
          var idx = Math.min(lines.length - 1, Math.floor(progress * lines.length));
          lines[idx].style.opacity = '1';
          lines[idx].style.filter = 'none';
        }
        var resolve = document.getElementById('painResolve');
        if(resolve && r.bottom < vh * 1.6){ resolve.style.opacity = '1'; resolve.style.filter = 'none'; }
      }
    } else {
      pain.style.height = '';
    }
  }
  function hideLoader(){
    var loader = document.getElementById('loader');
    if(loader){ loader.classList.add('done'); loader.style.opacity = '0'; loader.style.visibility = 'hidden'; loader.style.pointerEvents = 'none'; }
  }
  function tick(){ sweep(); painGuard(); }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', tick); else tick();
  window.addEventListener('load', tick);
  window.addEventListener('scroll', tick, {passive:true});
  window.addEventListener('resize', tick);
  [350, 900, 1800].forEach(function(ms){ setTimeout(tick, ms); });
  setTimeout(hideLoader, 1100);
  setTimeout(showAll, 3200);
  setInterval(painGuard, 700);
})();

(function(){const t=document.createElement("link").relList;if(t&&t.supports&&t.supports("modulepreload"))return;for(const i of document.querySelectorAll('link[rel="modulepreload"]'))a(i);new MutationObserver(i=>{for(const o of i)if(o.type==="childList")for(const s of o.addedNodes)s.tagName==="LINK"&&s.rel==="modulepreload"&&a(s)}).observe(document,{childList:!0,subtree:!0});function n(i){const o={};return i.integrity&&(o.integrity=i.integrity),i.referrerPolicy&&(o.referrerPolicy=i.referrerPolicy),i.crossOrigin==="use-credentials"?o.credentials="include":i.crossOrigin==="anonymous"?o.credentials="omit":o.credentials="same-origin",o}function a(i){if(i.ep)return;i.ep=!0;const o=n(i);fetch(i.href,o)}})();var P=window.matchMedia("(prefers-reduced-motion: reduce)").matches,$=window.matchMedia("(hover:hover) and (pointer:fine)").matches;P||document.documentElement.classList.add("js-anim");var te=new IntersectionObserver(function(e){e.forEach(function(t){t.isIntersecting&&(t.target.classList.add("in"),te.unobserve(t.target),setTimeout(function(){t.target.classList.add("settled")},1150))})},{threshold:.12});document.querySelectorAll(".rv").forEach(function(e){te.observe(e)});(function(){if(!P){var e="!<>-_\\/[]{}=+*^?#",t=new IntersectionObserver(function(n){n.forEach(function(a){if(a.isIntersecting){t.unobserve(a.target);var i=a.target,o=i.textContent,s=0,l=16;i.setAttribute("aria-label",o);var f=function(){s++;for(var v=Math.floor(o.length*s/l),u="",m=0;m<o.length;m++)u+=m<v||o[m]===" "?o[m]:e[Math.floor(Math.random()*e.length)];i.textContent=u,s<l?requestAnimationFrame(f):i.textContent=o};requestAnimationFrame(f)}})},{threshold:.6});document.querySelectorAll(".scramble").forEach(function(n){t.observe(n)})}})();(function(){if(P)return;var e=document.getElementById("ringStage"),t=document.getElementById("ringTilt"),n=Array.prototype.slice.call(e.querySelectorAll(".float-chip")),a=0,i=0,o=0,s=0,l=!1;function f(){o+=(a-o)*.055,s+=(i-s)*.055,t.style.transform="rotateY("+(o*9).toFixed(2)+"deg) rotateX("+(-s*7).toFixed(2)+"deg)",n.forEach(function(m){var p=parseFloat(m.getAttribute("data-depth"))||14;m.style.transform="translate("+(o*p).toFixed(1)+"px,"+(s*p*.7).toFixed(1)+"px)"}),Math.abs(a-o)>5e-4||Math.abs(i-s)>5e-4?requestAnimationFrame(f):l=!1}function v(){l||(l=!0,requestAnimationFrame(f))}$&&document.querySelector(".hero").addEventListener("mousemove",function(m){a=(m.clientX/window.innerWidth-.5)*2,i=(m.clientY/window.innerHeight-.5)*2,v()},{passive:!0});var u=!1;window.addEventListener("scroll",function(){u||(u=!0,requestAnimationFrame(function(){u=!1;var m=window.scrollY,p=document.querySelector(".scroll-cue");if(p&&(p.style.opacity=Math.max(0,1-m/220).toFixed(3)),m<window.innerHeight*1.2){var w=Math.min(1,m/window.innerHeight);e.style.transform="translateY("+(m*.16).toFixed(1)+"px) scale("+(1-w*.07).toFixed(4)+") rotate("+(w*2.4).toFixed(2)+"deg)",e.style.opacity=Math.max(0,1-m/(window.innerHeight*1.05)).toFixed(3)}}))},{passive:!0})})();(function(){var e=document.getElementById("pain"),t=Array.prototype.slice.call(document.querySelectorAll(".pain-line")),n=Array.prototype.slice.call(document.querySelectorAll("#painDots i")),a=document.getElementById("painResolve");function i(){return window.innerWidth>640&&!P}var o=!1;function s(){if(o=!1,!!i()){var l=e.getBoundingClientRect(),f=e.offsetHeight-window.innerHeight,v=Math.min(1,Math.max(0,-l.top/f)),u=v*(t.length+.9);t.forEach(function(w,L){var b=u-L-.5,k=Math.min(1,Math.max(0,1-Math.abs(b)*1.55));k=k*k*(3-2*k),w.style.opacity=k.toFixed(3),w.style.filter="blur("+((1-k)*14).toFixed(1)+"px)",w.style.transform="translateY("+(b*-30).toFixed(1)+"px) scale("+(.96+k*.04).toFixed(3)+")",n[L].classList.toggle("on",Math.floor(Math.min(u,t.length-.001))===L)});var m=e.querySelector(".pain-center h2");m&&(m.style.transform="scale("+(1-v*.035).toFixed(4)+") translateY("+(-v*14).toFixed(1)+"px)");var p=Math.min(1,Math.max(0,(u-t.length+.35)/.8));a.style.opacity=p.toFixed(3),a.style.filter="blur("+((1-p)*8).toFixed(1)+"px)",a.style.transform="translateY("+((1-p)*16).toFixed(1)+"px)"}}window.addEventListener("scroll",function(){o||(o=!0,requestAnimationFrame(s))},{passive:!0}),window.addEventListener("resize",s),s()})();$&&!P&&(document.querySelectorAll(".card,.guard-card").forEach(function(e){var t=e.classList.contains("guard-card")?-4:-2;e.addEventListener("mousemove",function(n){var a=e.getBoundingClientRect(),i=(n.clientX-a.left)/a.width,o=(n.clientY-a.top)/a.height;e.style.setProperty("--mx",i*100+"%"),e.style.setProperty("--my",o*100+"%"),e.style.transform="perspective(1200px) rotateY("+((i-.5)*1.3).toFixed(2)+"deg) rotateX("+((.5-o)*1.3).toFixed(2)+"deg) translateY("+t+"px)"},{passive:!0}),e.addEventListener("mouseleave",function(){e.style.transform=""})}),document.querySelectorAll(".hero-ctas .pill, nav .pill").forEach(function(e){e.addEventListener("mousemove",function(t){var n=e.getBoundingClientRect(),a=(t.clientX-(n.left+n.width/2))*.22,i=(t.clientY-(n.top+n.height/2))*.34;e.style.transform="translate("+a.toFixed(1)+"px,"+(i-2).toFixed(1)+"px)"},{passive:!0}),e.addEventListener("mouseleave",function(){e.style.transform=""})}));(function(){if(P)return;var e=Array.prototype.slice.call(document.querySelectorAll(".scene")),t=!1;function n(){t=!1,!(window.innerWidth<=640)&&e.forEach(function(a,i){var o=e[i+1];if(!o){a.style.transform="",a.style.filter="";return}var s=92,l=a.offsetHeight,f=Math.min(1,Math.max(0,(s+l-o.getBoundingClientRect().top)/l));a.style.transform="scale("+(1-f*.045).toFixed(4)+") translateY("+(-f*10).toFixed(1)+"px)",a.style.filter="brightness("+(1-f*.38).toFixed(3)+")"})}window.addEventListener("scroll",function(){t||(t=!0,requestAnimationFrame(n))},{passive:!0}),window.addEventListener("resize",n),n()})();(function(){if(!P){document.querySelectorAll(".ui,.steps,.wf,.scene .chips,.toolchips,.facts,.handoffs,.engage").forEach(function(t){Array.prototype.forEach.call(t.children,function(n,a){n.style.setProperty("--i",a)})});var e=new IntersectionObserver(function(t){t.forEach(function(n){n.isIntersecting&&(n.target.classList.add("play"),e.unobserve(n.target),setTimeout(function(){n.target.classList.add("played")},1600))})},{threshold:.1,rootMargin:"0px 0px -6% 0px"});document.querySelectorAll(".card,.chapter,.scene,.handoffs,.toolchips,.facts,.guard-card,.connector,.pricing-shell").forEach(function(t){e.observe(t)})}})();(function(){var e=document.querySelector("nav"),t=Array.prototype.slice.call(document.querySelectorAll(".thread-line")),n=Array.prototype.slice.call(document.querySelectorAll(".scene")),a=document.getElementById("story"),i=document.getElementById("storyProgress"),o=document.querySelector(".giant"),s=[];n.forEach(function(u,m){u.id="scene-"+(m+1);var p=document.createElement("a");p.href="#scene-"+(m+1),p.setAttribute("aria-label","Story scene "+(m+1)+" of "+n.length),i.appendChild(p),s.push(p)});var l=!1;function f(u){return Math.min(1,Math.max(0,u))}function v(){l=!1;var u=window.innerHeight;if(e.classList.toggle("scrolled",window.scrollY>40),!P){t.forEach(function(c){var g=c.getBoundingClientRect(),I=f((u*.92-g.top)/(u*.5));c.style.transform="scaleY("+I.toFixed(3)+")"});var m=a.getBoundingClientRect(),p=m.top<u*.62&&m.bottom>u*.42&&window.innerWidth>1020;if(i.classList.toggle("show",p),p){var w=0;n.forEach(function(c,g){c.getBoundingClientRect().top<=150&&(w=g)}),s.forEach(function(c,g){c.classList.toggle("on",g===w)})}if(o){var L=o.getBoundingClientRect(),b=f((u-L.top)/(u*.75)),k=o.offsetHeight*.24;o.style.transform="translateY("+(k+(1-b)*34).toFixed(1)+"px)"}}}window.addEventListener("scroll",function(){l||(l=!0,requestAnimationFrame(v))},{passive:!0}),window.addEventListener("resize",v),v()})();(function(){P||!Element.prototype.animate||document.querySelectorAll(".brief details, .faq details").forEach(function(e){var t=e.querySelector("summary"),n=e.querySelector(".brief-body"),a=!1;t.addEventListener("click",function(i){if(i.preventDefault(),!a)if(a=!0,n.style.overflow="hidden",e.open){var s=n.offsetHeight,l=n.animate([{height:s+"px",opacity:1},{height:"0px",opacity:0,transform:"translateY(-8px)"}],{duration:420,easing:"cubic-bezier(.4,0,.2,1)"});l.onfinish=function(){e.open=!1,n.style.overflow="",a=!1}}else{e.open=!0;var o=n.offsetHeight;n.animate([{height:"0px",opacity:0,transform:"translateY(-8px)"},{height:o+"px",opacity:1,transform:"none"}],{duration:520,easing:"cubic-bezier(.2,.7,.2,1)"}).onfinish=function(){n.style.overflow="",a=!1}}})})})();function ne(e,t,n){var a=t.getAttribute("data-label")||t.textContent;t.setAttribute("data-label",a);function i(l,f){t.textContent=l,f&&setTimeout(function(){t.textContent=a},2400)}function o(){try{var l=document.createElement("textarea");l.value=e,l.setAttribute("readonly",""),l.style.position="fixed",l.style.opacity="0",document.body.appendChild(l),l.select();var f=document.execCommand("copy");return l.remove(),f}catch{return!1}}function s(l){i(l?n:e,l)}navigator.clipboard&&navigator.clipboard.writeText?navigator.clipboard.writeText(e).then(function(){s(!0)},function(){s(o())}):s(o())}(function(){var e=document.getElementById("loader");function t(){e&&e.classList.add("done")}window.addEventListener("load",function(){setTimeout(t,420)}),setTimeout(t,1600);var n=document.getElementById("menuBtn"),a=document.getElementById("mobileMenu");function i(c){c?(a.hidden=!1,requestAnimationFrame(function(){a.classList.add("open")})):(a.classList.remove("open"),setTimeout(function(){a.classList.contains("open")||(a.hidden=!0)},360)),n.setAttribute("aria-expanded",c?"true":"false"),n.setAttribute("aria-label",c?"Close menu":"Open menu")}n.addEventListener("click",function(){i(!a.classList.contains("open"))}),a.querySelectorAll("a").forEach(function(c){c.addEventListener("click",function(){i(!1)})}),document.addEventListener("keydown",function(c){c.key==="Escape"&&a.classList.contains("open")&&(i(!1),n.focus())});var o=document.getElementById("progress"),s=document.getElementById("backTop"),l=!1;function f(){l=!1;var c=document.documentElement.scrollHeight-window.innerHeight;o.style.width=(c>0?window.scrollY/c*100:0).toFixed(2)+"%",s.classList.toggle("show",window.scrollY>window.innerHeight*1.4)}if(window.addEventListener("scroll",function(){l||(l=!0,requestAnimationFrame(f))},{passive:!0}),f(),s.addEventListener("click",function(){var c=window.scrollY>window.innerHeight*2.2;window.scrollTo({top:0,behavior:P||c?"instant":"smooth"})}),document.addEventListener("click",function(c){var g=c.target.closest?c.target.closest('a[href^="#"]'):null;if(g){var I=g.getAttribute("href");if(!(!I||I.length<2)){var _=document.getElementById(I.slice(1));if(_){var F=Math.abs(_.getBoundingClientRect().top);if(!(F<=window.innerHeight*2.2)){c.preventDefault(),_.scrollIntoView({behavior:"instant",block:"start"});try{history.pushState(null,"",I)}catch{}}}}}}),$&&!P){let c=function(){u+=(p-u)*.08,m+=(w-m)*.08,v.style.transform="translate("+u.toFixed(1)+"px,"+m.toFixed(1)+"px)",Math.abs(p-u)>.5||Math.abs(w-m)>.5?requestAnimationFrame(c):L=!1};var v=document.getElementById("cursorGlow"),u=-600,m=-600,p=u,w=m,L=!1;window.addEventListener("mousemove",function(g){p=g.clientX,w=g.clientY,document.body.classList.add("glow-on"),L||(L=!0,requestAnimationFrame(c))},{passive:!0})}var b={};document.querySelectorAll(".nav-links a").forEach(function(c){b[c.getAttribute("href").slice(1)]=c});var k=new IntersectionObserver(function(c){c.forEach(function(g){g.isIntersecting&&b[g.target.id]&&Object.keys(b).forEach(function(I){b[I].classList.toggle("active",I===g.target.id)})})},{rootMargin:"-38% 0px -55% 0px"});["products","who","story","pricing","faq","about"].forEach(function(c){var g=document.getElementById(c);g&&k.observe(g)})})();window.CLARIMELD_ANALYTICS_ID="G-R9ETYN5H64";window.dataLayer=window.dataLayer||[];function W(e,t){var n={event:e,params:t||{},analytics_id:window.CLARIMELD_ANALYTICS_ID};window.dataLayer.push(n);try{document.dispatchEvent(new CustomEvent("clarimeld:track",{detail:n}))}catch{}typeof window.gtag=="function"&&localStorage.getItem("clarimeld-analytics-consent")==="granted"&&window.gtag("event",e,t||{})}window.clarimeldTrack=W;document.addEventListener("click",function(e){var t=e.target.closest?e.target.closest("[data-track], a.pill, a.explore"):null;t&&W((t.getAttribute("data-track"),"cta_click"),{cta_id:t.getAttribute("data-track")||"untracked_cta",cta_text:(t.textContent||"").replace(/\s+/g," ").trim().slice(0,80),destination:(t.getAttribute("href")||"").split("?")[0],intent:t.getAttribute("data-intent")||""})},!0);document.querySelectorAll('[data-intent="writer"], [data-intent="public"]').forEach(function(e){e.addEventListener("click",function(){W("waitlist_click",{product:e.getAttribute("data-intent")==="writer"?"Writer OS":"Public OS"})})});(function(){var e={};function t(){var n=document.documentElement.scrollHeight-window.innerHeight;if(!(n<=0)){var a=window.scrollY/n*100;[25,50,75,90].forEach(function(i){a>=i&&!e[i]&&(e[i]=!0,W("scroll_depth",{percent:i}))})}}window.addEventListener("scroll",t,{passive:!0})})();(function(){if("IntersectionObserver"in window){var e={},t=new IntersectionObserver(function(n){n.forEach(function(a){a.isIntersecting&&a.target.id&&!e[a.target.id]&&(e[a.target.id]=!0,W("section_view",{section:a.target.id}))})},{threshold:.18});document.querySelectorAll("main section[id], main header[id]").forEach(function(n){t.observe(n)})}})();(function(){var e={demo:{topic:"Book a demo",titleLead:"Book a ",titleGrad:"demo",sub:"Tell us about your team and we will reply by email to arrange your demo. Work email only — this opens your email app addressed to info@clarimeld.com.",msg:`Hi Clarimeld,

We would like a demo.

What we are building: 
What we most want to see: `},pricing:{topic:"PM OS pricing",titleLead:"Talk to us for ",titleGrad:"pricing",sub:"Tell us your team size and what you need — we will reply by email with pricing for your team. Work email only — this opens your email app addressed to info@clarimeld.com.",msg:`Hi Clarimeld,

Please send us PM OS pricing.

Products we are interested in: 
Rollout / onboarding needs: `},writer:{topic:"Writer OS waitlist (coming soon)",titleLead:"Join the Writer OS ",titleGrad:"waitlist",sub:"Writer OS is coming soon. Tell us about your team and we will email you when it lands. Work email only — this opens your email app addressed to info@clarimeld.com.",msg:`Hi Clarimeld,

Please add us to the Writer OS waitlist.

What we would use it for: `},waitlist:{topic:"",titleLead:"Join the ",titleGrad:"waitlist",sub:"Writer OS, Public OS and Suite are coming soon. Tell us which one you are waiting for and we will email you when it lands. Work email only — this opens your email app addressed to info@clarimeld.com.",msg:`Hi Clarimeld,

Please add us to the waitlist.

Product we are waiting for: 
What we would use it for: `},public:{topic:"Public OS waitlist (coming soon)",titleLead:"Join the Public OS ",titleGrad:"waitlist",sub:"Public OS is coming soon. Tell us about your team and we will email you when it lands. Work email only — this opens your email app addressed to info@clarimeld.com.",msg:`Hi Clarimeld,

Please add us to the Public OS waitlist.

What we would use it for: `}},t=Object.keys(e).map(function(n){return e[n].msg});document.querySelectorAll("[data-intent]").forEach(function(n){n.addEventListener("click",function(){var a=e[n.getAttribute("data-intent")];if(a){var i=document.getElementById("f-topic"),o=document.getElementById("f-msg");i&&(i.value=a.topic),o&&(!o.value.trim()||t.indexOf(o.value)>-1)&&(o.value=a.msg);var s=document.getElementById("contactTitle"),l=document.getElementById("contactSub");if(s){var f=document.createElement("span");f.className="grad",f.textContent=a.titleGrad,s.textContent=a.titleLead,s.appendChild(f),setTimeout(function(){s.focus({preventScroll:!0})},80)}l&&(l.textContent=a.sub),W("conversion_intent",{intent:n.getAttribute("data-intent")})}})})})();document.querySelectorAll("[data-copy-email]").forEach(function(e){e.addEventListener("click",function(){ne("info@clarimeld.com",e,"Copied ✓ info@clarimeld.com")})});(function(){var e=document.getElementById("contact");if(!e)return;var t=document.getElementById("formStatus"),n=document.getElementById("formFallback"),a=document.getElementById("fallbackMail"),i=document.getElementById("copyMessage"),o=document.getElementById("f-email"),s=document.getElementById("emailError"),l="",f=Date.now(),v={};e.addEventListener("input",function(r){r.target&&r.target.id&&(v[r.target.id]=!0)}),e.addEventListener("change",function(r){r.target&&r.target.id&&(v[r.target.id]=!0)});var u=["Book a demo","PM OS pricing","PM OS (available now)","Writer OS waitlist (coming soon)","Public OS waitlist (coming soon)","Suite (coming soon)","Partnership","Other"],m=["1 PM","2 PMs","3–5 PMs","6–10 PMs","10+ PMs","No PMs yet / other team"],p=["gmail.com","googlemail.com","yahoo.com","yahoo.co.in","yahoo.co.uk","yahoo.in","yahoo.ca","yahoo.com.au","yahoo.de","yahoo.fr","yahoo.es","yahoo.it","yahoo.co.jp","ymail.com","rocketmail.com","outlook.com","outlook.in","hotmail.com","hotmail.co.uk","hotmail.in","live.com","live.in","live.co.uk","msn.com","passport.com","icloud.com","me.com","mac.com","proton.me","protonmail.com","protonmail.ch","pm.me","aol.com","aim.com","zoho.com","zohomail.in","zohomail.com","rediffmail.com","rediff.com","gmx.com","gmx.net","gmx.de","mail.com","email.com","usa.com","post.com","yandex.com","yandex.ru","ya.ru","qq.com","163.com","126.com","sina.com","sohu.com","naver.com","daum.net","hanmail.net","tutanota.com","tuta.io","tutamail.com","keemail.me","fastmail.com","fastmail.fm","hey.com","duck.com","inbox.com","lycos.com","excite.com","mail.ru","bk.ru","list.ru","inbox.ru","rambler.ru","hushmail.com","startmail.com","runbox.com","posteo.de","mailbox.org","disroot.org","riseup.net","mailinator.com","mailinator.net","guerrillamail.com","guerrillamail.net","guerrillamail.org","guerrillamail.biz","guerrillamail.de","guerrillamail.info","guerrillamailblock.com","grr.la","sharklasers.com","spam4.me","10minutemail.com","10minutemail.net","10minutemail.org","10minutemail.co.uk","10minutemail.de","10minutemail.be","tempmail.com","tempmail.net","tempmail.org","temp-mail.org","temp-mail.com","tempmailo.com","tempmailaddress.com","yopmail.com","yopmail.fr","yopmail.net","throwawaymail.com","throwaway.email","trashmail.com","trashmail.net","trashmail.org","trash-mail.com","getnada.com","nada.email","maildrop.cc","dispostable.com","fakeinbox.com","mohmal.com","emailondeck.com","tempinbox.com","mytemp.email","disposablemail.com","mailnesia.com","mailcatch.com","inboxbear.com","mintemail.com","tempemail.com","tempemail.net","tmpmail.org","tmpmail.net","1secmail.com","1secmail.org","1secmail.net","burnermail.io","spambog.com","mailnull.com","spamgourmet.com","dropmail.me","tempail.com","discard.email","discardmail.com","jetable.org","anonbox.net","mailsac.com","pookmail.com","sneakemail.com","spambox.us","tempalias.com","temporaryemail.net","temporaryinbox.com","thisisnotmyrealemail.com","tmailinator.com","trashemail.de","trashymail.com","mailpoof.com","tempr.email"],w={};p.forEach(function(r){w[r]=!0});var L=[/tempmail/,/temp-mail/,/throwaway/,/disposable/,/mailinator/,/guerrilla/,/10minute/,/yopmail/,/trashmail/,/fakeinbox/,/fake-email/,/spambox/,/burnermail/,/getnada/,/maildrop/,/inboxbear/,/mintemail/];function b(r){return r.replace(/[\u0000-\u001F\u007F]/g," ").replace(/\s+/g," ").trim()}function k(r){return r.replace(/\r\n?/g,`
`).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g,"").trim()}function c(r){for(var d="",h=0;h<r.length;h++){var y=r.charCodeAt(h);if(y>=55296&&y<=56319){var x=h+1<r.length?r.charCodeAt(h+1):0;x>=56320&&x<=57343?(d+=r[h]+r[h+1],h++):d+="�"}else y>=56320&&y<=57343?d+="�":d+=r[h]}return encodeURIComponent(d)}function g(r,d){window.clarimeldTrack&&window.clarimeldTrack("contact_blocked",{reason:r,topic:d||""})}function I(r){var d=b(r).toLowerCase();if(!d)return"missing";if(d.length>254||/\s/.test(d))return"invalid";var h=d.lastIndexOf("@");if(h<1||h===d.length-1)return"invalid";var y=d.slice(0,h),x=d.slice(h+1);if(y.length>64||y.charAt(0)==="."||y.charAt(y.length-1)==="."||y.indexOf("..")>-1||!/^[a-z0-9.!#$%&'*+\/=?^_`{|}~-]+$/.test(y)||x.indexOf(".")===-1||x.charAt(0)==="."||x.charAt(x.length-1)==="."||x.indexOf("..")>-1)return"invalid";for(var B=x.split("."),H=0;H<B.length;H++)if(!/^[a-z0-9]([a-z0-9-]*[a-z0-9])?$/.test(B[H]))return"invalid";if(!/^[a-z]{2,}$/.test(B[B.length-1]))return"invalid";for(var M=0;M<B.length-1;M++)if(w[B.slice(M).join(".")])return"personal";for(var A=0;A<L.length;A++)if(L[A].test(x))return"personal";return""}function _(r){return r&&r.indexOf("waitlist")>-1?"Please use your work email — waitlist sign-ups need a company email address.":"Please use your work email — demo bookings need a company email address."}function F(r){s.textContent=r,s.hidden=!r,r?o.setAttribute("aria-invalid","true"):o.removeAttribute("aria-invalid")}function R(r){var d=I(o.value);return o.value.trim()?(F(d==="personal"?_(r):d?"That email address doesn’t look complete — please check it and use your work email.":""),d):(F(""),d)}o.addEventListener("blur",function(){R(document.getElementById("f-topic").value)}),o.addEventListener("input",function(){s.hidden||R(document.getElementById("f-topic").value)});function J(r){var d=r.match(/https?:\/\/|www\./gi);return d?d.length:0}function N(r){if(/(.)\1{7,}/.test(r)||/\b(\w+)(\s+\1\b){4,}/i.test(r))return!0;for(var d=r.split(/\s+/),h=0;h<d.length;h++){var y=d[h].replace(/[^a-z]/gi,"");if(y.length>18&&!/[aeiou]/i.test(y))return!0}return!1}i.addEventListener("click",function(){l&&ne(l,i,"Copied ✓ message")}),e.addEventListener("submit",function(r){r.preventDefault(),n.hidden=!0;var d=document.getElementById("f-name"),h=document.getElementById("f-company"),y=document.getElementById("f-role"),x=document.getElementById("f-team"),B=document.getElementById("f-topic"),H=document.getElementById("f-tools"),M=document.getElementById("f-msg"),A=B.value;u.indexOf(A)===-1&&(A="Other");function S(E,K,ae){return t.textContent=K,g(ae,A),E&&(E.setAttribute("aria-invalid","true"),E.focus()),!1}var j=e.querySelector("input[name=consent]");if(j&&!j.checked)return S(j,"Please tick the box so we can reply to you.","no_consent");if(document.getElementById("f-website").value.trim())return S(null,"Something looks off with that submission. Please check your details and try again.","honeypot");for(var q=[[d,"Please add your full name."],[o,"Please add your work email."],[h,"Please add your company name."],[y,"Please add your role or title."],[x,"Please select your product team size."],[B,"Please select what you are interested in."],[M,"Please add a short message."]],O=0;O<q.length;O++){if(!q[O][0].value.trim())return q[O][0]===o&&F(q[O][1]),S(q[O][0],q[O][1],"missing_field");q[O][0].removeAttribute("aria-invalid")}var U=R(A);if(U==="personal")return S(o,_(A),"personal_email");if(U)return S(o,"That email address doesn’t look complete — please check it and use your work email.","invalid_email");var T=b(d.value),Y=b(h.value),V=b(y.value),G=b(H.value),z=k(M.value);if(T.length<2||!/\p{L}/u.test(T)||/https?:|www\.|@/i.test(T))return S(d,"Please add your full name.","invalid_name");if(Y.length<2||/https?:|www\.|@/i.test(Y))return S(h,"Please add your company name.","invalid_company");var D=x.value;if(m.indexOf(D)===-1)return S(x,"Please select your product team size.","invalid_team_size");if(z.length<10)return S(M,"Please add a little more detail so we can reply usefully.","message_too_short");if(J(z)+J(G)>2)return S(M,"Please remove the extra links — two at most — and send again.","too_many_links");if(N(z)||N(T)||N(Y))return S(M,"That message looks garbled — please write a sentence or two about your team.","gibberish");if(Date.now()-f<2500&&Object.keys(v).length<4)return S(null,"Please take a moment to check your details, then send again.","too_fast");var Z=b(o.value),Q="Clarimeld enquiry — "+A+" — "+Y,ee=`New enquiry via clarimeld.com
--------------------------------
Name: `+T+`
Work email: `+Z+`
Company: `+Y+`
Role / title: `+V+`
Product team size: `+D+`
Interested in: `+A+`
Current tools / pain point: `+(G||"—")+`
--------------------------------

`+z;l=`To: info@clarimeld.com
Subject: `+Q+`

`+ee;var X="mailto:info@clarimeld.com?subject="+c(Q)+"&body="+c(ee);if(a.href=X,n.hidden=!1,window.clarimeldTrack&&window.clarimeldTrack("contact_submit_via_email",{topic:A,team_size:D}),X.length>1950){t.textContent="Your message is long, and some email apps drop long pre-filled emails. Copy your message below and paste it into an email to info@clarimeld.com from your work address — or tap the address to try your email app anyway.";return}t.textContent="Sending…";var C=new FormData;C.append("name",T),C.append("email",Z),C.append("company",Y),C.append("role",V),C.append("team_size",D),C.append("interest",A),C.append("tools",G),C.append("message",z),C.append("website",""),C.append("consent","yes"),fetch("/api/contact.php",{method:"POST",body:C,headers:{Accept:"application/json"}}).then(function(E){return E.json().then(function(K){return{ok:E.ok,msg:K.message}})}).then(function(E){E.ok?(window.clarimeldTrack&&window.clarimeldTrack("contact_submit_success",{topic:A,team_size:D}),t.textContent=E.msg||"Thank you. Your message has been sent.",n.hidden=!0,e.reset()):t.textContent=(E.msg||"The form could not send.")+" You can also use the email options below."}).catch(function(){t.textContent="Opening your email app, addressed to info@clarimeld.com. Press send there to deliver it — if nothing opens, use the options below.";var E=document.createElement("a");E.href=X,document.body.appendChild(E),E.click(),E.remove()})})})();

;(function(){var id=window.CLARIMELD_ANALYTICS_ID,key="clarimeld-analytics-consent";function valid(){return typeof id==="string"&&/^G-[A-Z0-9]+$/.test(id)}function consent(){try{return localStorage.getItem(key)}catch(e){return null}}function load(){if(!valid()||consent()!=="granted"||window.__clarimeldAnalyticsLoaded)return;window.__clarimeldAnalyticsLoaded=true;window.dataLayer=window.dataLayer||[];window.gtag=function(){window.dataLayer.push(arguments)};window.gtag("js",new Date());window.gtag("config",id,{anonymize_ip:true,allow_google_signals:false,allow_ad_personalization_signals:false,send_page_view:true});var s=document.createElement("script");s.async=true;s.src="https://www.googletagmanager.com/gtag/js?id="+encodeURIComponent(id);document.head.appendChild(s)}function show(){if(!valid()||consent()||document.getElementById("analyticsConsent"))return;var b=document.createElement("div");b.id="analyticsConsent";b.className="analytics-consent";b.setAttribute("role","region");b.setAttribute("aria-label","Analytics consent");var p=document.createElement("p");p.textContent="We use Google Analytics only if you accept, to understand visits and demo interest. We do not send your name, email, company or message. ";var a=document.createElement("a");a.href="/privacy";a.textContent="Privacy policy";p.appendChild(a);var actions=document.createElement("div");actions.className="analytics-consent-actions";function choose(v){try{localStorage.setItem(key,v)}catch(e){}b.remove();if(v==="granted")load()}var d=document.createElement("button");d.type="button";d.className="analytics-consent-btn";d.textContent="Decline";d.addEventListener("click",function(){choose("denied")});var ok=document.createElement("button");ok.type="button";ok.className="analytics-consent-btn analytics-consent-accept";ok.textContent="Accept analytics";ok.addEventListener("click",function(){choose("granted")});actions.appendChild(d);actions.appendChild(ok);b.appendChild(p);b.appendChild(actions);document.body.appendChild(b)}load();if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",show);else show()})();

/* Sound familiar refined fade controller (2026-12-21). Runs after the
   bundle, overwriting its pain timing on the same frame. Shorter pin
   (260vh desktop / 250vh mobile vs original 330vh), each statement holds
   on a plateau then crossfades to the next; first statement is already
   visible when the section arrives and the heading never fades, so the
   screen is never blank. Any failure removes html.pain-fade, restoring
   the static force-visible layout with every line readable. */
(function(){
  try{
    if(window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var pain=document.getElementById('pain');
    if(!pain) return;
    var lines=Array.prototype.slice.call(pain.querySelectorAll('.pain-line'));
    var dots=Array.prototype.slice.call(pain.querySelectorAll('#painDots i'));
    var resolve=document.getElementById('painResolve');
    if(lines.length<2) return;
    function clamp(v){return Math.min(1,Math.max(0,v));}
    function smooth(v){v=clamp(v);return v*v*(3-2*v);}
    function render(){
      var vh=window.innerHeight||800;
      var r=pain.getBoundingClientRect();
      var travel=Math.max(1,pain.offsetHeight-vh);
      var progress=clamp(-r.top/travel);
      /* phase 0.35 -> 5.35: line i centres at i+0.5, resolve closes */
      var phase=0.35+progress*5.0;
      var mobile=window.innerWidth<=900;
      var best=0,bestOp=-1;
      lines.forEach(function(line,i){
        var d=phase-(i+0.5);
        var op=smooth(1-Math.max(0,Math.abs(d)-0.30)/0.36);
        if(op>bestOp){bestOp=op;best=i;}
        line.style.opacity=op.toFixed(3);
        line.style.filter='blur('+((1-op)*10).toFixed(1)+'px)';
        var lift=(d*-26).toFixed(1), scale=(0.965+op*0.035).toFixed(3);
        line.style.transform=(mobile?'translate(-50%,-50%) ':'')+
          'translateY('+lift+'px) scale('+scale+')';
        line.style.zIndex=op>0.5?'2':'1';
      });
      dots.forEach(function(dot,i){dot.classList.toggle('on',i===best&&phase<4.85);});
      if(resolve){
        var rp=smooth((phase-4.72)/0.55);
        resolve.style.opacity=rp.toFixed(3);
        resolve.style.filter='blur('+((1-rp)*8).toFixed(1)+'px)';
        resolve.style.transform='translateY('+((1-rp)*14).toFixed(1)+'px)';
      }
      /* Never-blank watchdog: pinned screen in view must show a line
         or the resolve at readable opacity, whatever else failed. */
      if(r.top<vh*0.5&&r.bottom>vh*0.5&&bestOp<0.3&&(!resolve||parseFloat(resolve.style.opacity||'0')<0.3)){
        lines[best].style.opacity='1';
        lines[best].style.filter='none';
      }
    }
    document.documentElement.classList.add('pain-fade');
    render();
    var queued=false;
    function queue(){ if(queued) return; queued=true;
      requestAnimationFrame(function(){queued=false;render();}); }
    window.addEventListener('scroll',queue,{passive:true});
    window.addEventListener('resize',queue);
    window.addEventListener('load',queue);
    setInterval(render,400);
  }catch(e){
    document.documentElement.classList.remove('pain-fade');
  }
})();

/* PM OS screenshots carousel controls (2026-12-21): arrows, dots,
   auto-advance every 5.5s only while the section is on screen, paused
   on hover/focus/touch/manual interaction (resumes after 9s idle),
   native scroll-snap swipe on mobile. No JS => swipeable snap track,
   first screenshot visible; never blank. */
(function(){
  try{
    var reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.querySelectorAll('#pm-os-screens .shots').forEach(function(track){
      var slides=Array.prototype.slice.call(track.querySelectorAll('.shot'));
      if(slides.length<2) return;
      track.setAttribute('role','region');
      track.setAttribute('aria-roledescription','carousel');
      track.setAttribute('aria-label','PM OS screenshots');
      track.tabIndex=0;
      slides.forEach(function(s,i){
        s.setAttribute('role','group');
        s.setAttribute('aria-roledescription','slide');
        s.setAttribute('aria-label',(i+1)+' of '+slides.length);
      });
      var nav=document.createElement('div'); nav.className='shots-nav';
      var dots=document.createElement('div'); dots.className='shots-dots';
      var arrows=document.createElement('div'); arrows.className='shots-arrows';
      var prev=document.createElement('button'); prev.className='shots-arrow';
      prev.type='button'; prev.innerHTML='&#8592;'; prev.setAttribute('aria-label','Previous screenshot');
      var next=document.createElement('button'); next.className='shots-arrow';
      next.type='button'; next.innerHTML='&#8594;'; next.setAttribute('aria-label','Next screenshot');
      arrows.appendChild(prev); arrows.appendChild(next);
      nav.appendChild(dots); nav.appendChild(arrows);
      track.parentNode.insertBefore(nav,track.nextSibling);
      var index=0,paused=false,inView=false,idleTimer=null;
      function slideLeft(i){ return slides[i].offsetLeft-(track.clientWidth-slides[i].clientWidth)/2; }
      function go(i,manual){
        index=(i+slides.length)%slides.length;
        track.scrollTo({left:slideLeft(index),behavior:reduced?'auto':'smooth'});
        paint();
        if(manual) hold();
      }
      function paint(){
        Array.prototype.forEach.call(dots.children,function(d,i){
          d.classList.toggle('on',i===index);
          d.setAttribute('aria-current',i===index?'true':'false');
        });
      }
      slides.forEach(function(s,i){
        var d=document.createElement('button'); d.type='button';
        d.setAttribute('aria-label','Go to screenshot '+(i+1)+' of '+slides.length);
        d.addEventListener('click',function(){go(i,true);});
        dots.appendChild(d);
      });
      prev.addEventListener('click',function(){go(index-1,true);});
      next.addEventListener('click',function(){go(index+1,true);});
      track.addEventListener('keydown',function(e){
        if(e.key==='ArrowRight'){e.preventDefault();go(index+1,true);}
        if(e.key==='ArrowLeft'){e.preventDefault();go(index-1,true);}
      });
      var scrollQueued=false;
      track.addEventListener('scroll',function(){
        if(scrollQueued) return; scrollQueued=true;
        requestAnimationFrame(function(){
          scrollQueued=false;
          var centre=track.scrollLeft+track.clientWidth/2,best=0,bestDist=1e12;
          slides.forEach(function(s,i){
            var dist=Math.abs(s.offsetLeft+s.clientWidth/2-centre);
            if(dist<bestDist){bestDist=dist;best=i;}
          });
          if(best!==index){index=best;paint();}
        });
      },{passive:true});
      function hold(){
        paused=true;
        clearTimeout(idleTimer);
        idleTimer=setTimeout(function(){paused=false;},9000);
      }
      ['mouseenter','focusin','touchstart','pointerdown'].forEach(function(ev){
        track.addEventListener(ev,hold,{passive:true});
        nav.addEventListener(ev,hold,{passive:true});
      });
      track.addEventListener('mouseleave',function(){
        clearTimeout(idleTimer);
        idleTimer=setTimeout(function(){paused=false;},2500);
      });
      if('IntersectionObserver' in window){
        new IntersectionObserver(function(entries){
          inView=entries[0].isIntersecting;
        },{threshold:0.35}).observe(track);
      }else{ inView=true; }
      if(!reduced){
        setInterval(function(){
          if(inView&&!paused&&!document.hidden) go(index+1,false);
        },5500);
      }
      paint();
    });
  }catch(e){/* snap track remains usable without controls */}
})();

/* Laptop audit fixes (2026-12-21): kill scramble fragments, instant
   scrollspy, hide back-to-top over footer wordmark. */
(function(){
  try{
    var loader=document.getElementById('loader');
    if(loader) loader.style.display='none';
    /* Scramble effect left heading fragments/dashes: restore originals */
    var restores=0;
    var restoreTimer=setInterval(function(){
      document.querySelectorAll('.scramble').forEach(function(el){
        var original=el.getAttribute('aria-label');
        if(original&&el.textContent!==original) el.textContent=original;
      });
      if(++restores>14) clearInterval(restoreTimer);
    },250);
    /* Instant scrollspy (no IntersectionObserver lag) */
    var ids=['products','who','story','pricing','faq','about'];
    var links={};
    document.querySelectorAll('.nav-links a').forEach(function(a){
      var href=a.getAttribute('href')||'';
      if(href.charAt(0)==='#') links[href.slice(1)]=a;
    });
    var spyQueued=false;
    function spy(){
      spyQueued=false;
      var line=window.innerHeight*0.42,current=null;
      ids.forEach(function(id){
        var el=document.getElementById(id);
        if(el&&el.getBoundingClientRect().top<=line) current=id;
      });
      Object.keys(links).forEach(function(id){
        links[id].classList.toggle('active',id===current);
      });
    }
    window.addEventListener('scroll',function(){
      if(!spyQueued){spyQueued=true;requestAnimationFrame(spy);}
    },{passive:true});
    spy();
    /* Back-to-top must not overlay footer wordmark */
    var backTop=document.getElementById('backTop');
    var footer=document.querySelector('footer');
    if(backTop&&footer&&'IntersectionObserver' in window){
      new IntersectionObserver(function(entries){
        var overFooter=entries[0].isIntersecting;
        backTop.style.opacity=overFooter?'0':'';
        backTop.style.pointerEvents=overFooter?'none':'';
      },{threshold:0.12}).observe(footer);
    }
  }catch(e){}
})();
