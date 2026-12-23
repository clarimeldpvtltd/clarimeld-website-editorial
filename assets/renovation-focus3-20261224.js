/* Structural renovation: nav menus, layered showcase, hash-intent routing.
   No autoplay. Content is server-rendered; this only enhances. */
(function(){
  "use strict";
  /* old hash + intent links -> dedicated contact/pricing pages */
  try{
    var q=new URLSearchParams(location.search), intent=q.get("intent");
    if(intent && location.pathname.indexOf("/contact")!==0){
      location.replace("/contact?intent="+encodeURIComponent(intent));
    } else if(location.hash==="#pricing" && location.pathname!=="/" && location.pathname!=="/pricing" && !document.getElementById("pricing")){
      location.replace("/pricing");
    }
  }catch(e){}
  /* dropdowns */
  document.querySelectorAll(".nav-drop").forEach(function(drop){
    var btn=drop.querySelector(".nav-drop-btn");
    if(!btn)return;
    btn.addEventListener("click",function(){
      var open=drop.classList.toggle("open");
      btn.setAttribute("aria-expanded",open?"true":"false");
      document.querySelectorAll(".nav-drop").forEach(function(d){if(d!==drop){d.classList.remove("open");var b=d.querySelector(".nav-drop-btn");if(b)b.setAttribute("aria-expanded","false");}});
    });
    drop.addEventListener("keydown",function(e){if(e.key==="Escape"){drop.classList.remove("open");btn.setAttribute("aria-expanded","false");btn.focus();}});
  });
  document.addEventListener("click",function(e){
    if(!e.target.closest||!e.target.closest(".nav-drop")){
      document.querySelectorAll(".nav-drop.open").forEach(function(d){d.classList.remove("open");var b=d.querySelector(".nav-drop-btn");if(b)b.setAttribute("aria-expanded","false");});
    }
  });
  /* showcase: one typed data model drives copy + layered images */
  var SHOW=[
    {step:"Today",title:"Start where the thread stands",body:"Demand, discovery, scope, shipped work and the loop still to close — one morning view for the PM, their lead and founders.",bullets:["See what needs a decision today","Same record for PM, lead and founders"]},
    {step:"Signals & evidence",title:"Signals kept as evidence, not screenshots in a deck",body:"Customer quotes stay with their source, themes and links, so anyone can check what was actually asked.",bullets:["Evidence linked to its source","Themes a PM can judge, not just count"]},
    {step:"Decision & scope",title:"The decision, the alternatives, the reason",body:"Chosen and not-chosen options sit on one record, attached to the PRD scope the team agreed.",bullets:["Rationale recorded on the decision","Scope agreed and locked to the record"]},
    {step:"Release & outcomes",title:"What shipped, traced back to who asked",body:"Demand captured, work traced to customers and stage-by-stage movement — reviewed against what you expected.",bullets:["Outcomes checked against expectations","Release story without rewriting from memory"]},
    {step:"Traceability",title:"Walk the path, signal to release",body:"Every step linked: evidence supports the decision, the decision shapes scope, scope becomes the release — readable for leads, founders and connecting teams.",bullets:["One traceable record end to end","Accountable decisions, fewer repeated debates"]}
  ];
  document.querySelectorAll("[data-showcase]").forEach(function(root){
    var steps=Array.prototype.slice.call(root.querySelectorAll(".show-step"));
    var imgs=Array.prototype.slice.call(root.querySelectorAll("[data-show-img]"));
    var eyebrow=root.querySelector("[data-show-eyebrow]"),title=root.querySelector("[data-show-title]"),
        body=root.querySelector("[data-show-body]"),bullets=root.querySelector("[data-show-bullets]");
    var current=0;
    function show(i,focus){
      current=(i+SHOW.length)%SHOW.length;
      var d=SHOW[current];
      if(eyebrow)eyebrow.textContent=("0"+(current+1))+" · "+d.step;
      if(title)title.textContent=d.title;
      if(body)body.textContent=d.body;
      if(bullets){bullets.innerHTML="";d.bullets.forEach(function(b){var li=document.createElement("li");li.textContent=b;bullets.appendChild(li);});}
      steps.forEach(function(s,j){s.classList.toggle("active",j===current);s.setAttribute("aria-pressed",j===current?"true":"false");});
      imgs.forEach(function(img,j){
        img.classList.remove("front","back1","back2","hidden-img");
        var rel=(j-current+SHOW.length)%SHOW.length;
        img.classList.add(rel===0?"front":rel===1?"back1":rel===2?"back2":"hidden-img");
        if(rel===0){img.removeAttribute("aria-hidden");img.removeAttribute("tabindex");}
        else{img.setAttribute("aria-hidden","true");img.setAttribute("tabindex","-1");}
      });
      if(focus&&steps[current])steps[current].focus();
    }
    steps.forEach(function(s,i){s.addEventListener("click",function(){show(i,false);});});
    root.addEventListener("keydown",function(e){
      if(e.key==="ArrowRight"){e.preventDefault();show(current+1,true);}
      if(e.key==="ArrowLeft"){e.preventDefault();show(current-1,true);}
    });
    /* touch swipe on stage */
    var stage=root.querySelector(".show-stage"),tx=null;
    if(stage){
      stage.addEventListener("touchstart",function(e){tx=e.touches[0].clientX;},{passive:true});
      stage.addEventListener("touchend",function(e){
        if(tx===null)return;var dx=e.changedTouches[0].clientX-tx;tx=null;
        if(Math.abs(dx)>48)show(current+(dx<0?1:-1),false);
      },{passive:true});
    }
    show(0,false);
  });
})();
/* legacy anchors -> new IA */
(function(){
  var alias={"#demo":"#contact","#see-pm-os":"#pm-os","#pain":"#problem","#pm-os-screens":"#pm-os","#chapters":"#pm-os","#coming-next":"#products","#guardrails":"#story","#about":"#contact","#who":"#who","#story":"#story"};
  if(alias[location.hash]){
    var t=document.querySelector(alias[location.hash]);
    if(t)setTimeout(function(){t.scrollIntoView();},80);
  }
})();
/* QA fixes: Escape/outside closes mobile menu; connector intent; form invalid focus+alert */
(function(){
  var btn=document.getElementById('menuBtn'),menu=document.getElementById('mobileMenu');
  function closeMenu(focus){if(menu&&!menu.hidden){menu.hidden=true;menu.classList.remove('open');if(btn)btn.setAttribute('aria-expanded','false');if(focus&&btn)btn.focus();}}
  document.addEventListener('keydown',function(e){if(e.key==='Escape')closeMenu(true);});
  document.addEventListener('click',function(e){if(menu&&!menu.hidden&&!e.target.closest('#mobileMenu')&&!e.target.closest('#menuBtn'))closeMenu(false);});
  if(menu)menu.addEventListener('click',function(e){if(e.target.closest('a'))closeMenu(false);});
  try{
    var intent=new URLSearchParams(location.search).get('intent');
    if(intent==='connector'){
      var t=document.getElementById('contactTitle'),topic=document.getElementById('f-topic'),msg=document.getElementById('f-message'),sub=document.getElementById('contactSubmit');
      if(t)t.textContent='Join the Connector waitlist';
      if(topic)topic.value='Connector waitlist (coming soon)';
      if(msg&&!msg.value)msg.value='Hi Clarimeld,\n\nPlease add us to the Connector waitlist (coming soon).\n\nTools we would connect first: ';
      if(sub)sub.innerHTML='Join the waitlist&nbsp;<span class="arr">\u2197</span>';
      var form=document.querySelector('form');if(form)form.classList.add('waitlist-mode');
    }
  }catch(e){}
  var form=document.querySelector('form');
  if(form)form.addEventListener('submit',function(e){
    if(!form.checkValidity()){
      var bad=form.querySelector(':invalid');
      var box=document.getElementById('formMsg')||document.querySelector('[role=alert]');
      if(box)box.textContent='Please complete the highlighted required fields.';
      if(bad){bad.focus();bad.scrollIntoView({block:'center'});}
    }
  },true);
})();
(function(){
  document.addEventListener('keydown',function(e){if(e.key==='Escape'){document.querySelectorAll('.nav-drop.open').forEach(function(d){d.classList.remove('open');var b=d.querySelector('.nav-drop-btn');if(b)b.setAttribute('aria-expanded','false');});}});
  var form=document.querySelector('form');
  if(form)form.addEventListener('invalid',function(e){var bad=form.querySelector(':invalid');var box=document.getElementById('formMsg')||document.querySelector('[role=alert]');if(box)box.textContent='Please complete the highlighted required fields.';if(bad&&document.activeElement!==bad)setTimeout(function(){bad.focus();},0);},true);
})();

/* QA gates round 2: connector fields visible, screenshot lightbox */
(function(){
  try{
    var intent=new URLSearchParams(location.search).get('intent');
    if(intent==='connector'){
      var sub=document.getElementById('contactSub');
      if(sub)sub.textContent='Connector is coming soon — planned connections to the tools your team already uses. Tell us which tools you would connect first; work email only.';
      ['f-tools','f-msg'].forEach(function(id){var el=document.getElementById(id);var f=el&&el.closest?el.closest('.field'):null;if(f)f.hidden=false;var row=f&&f.closest?f.closest('.frow'):null;if(row)row.hidden=false;});
      var msg=document.getElementById('f-msg');
      if(msg&&!msg.value)msg.value='Hi Clarimeld,\n\nPlease add us to the Connector waitlist.\n\nTools we would connect first: ';
    }
  }catch(e){}
  document.querySelectorAll('[data-showcase]').forEach(function(root){
    var stage=root.querySelector('.show-stage'); if(!stage)return;
    var btn=document.createElement('button');btn.type='button';btn.className='show-full-btn';
    btn.textContent='View full-size screenshot ↗';btn.setAttribute('aria-haspopup','dialog');
    stage.after(btn);
    var dlg=document.createElement('dialog');dlg.className='shot-lightbox';dlg.setAttribute('aria-label','Full-size PM OS screenshot');
    dlg.innerHTML='<div class="lb-bar"><span class="lb-title"></span><button type="button" class="lb-prev">← Prev</button><button type="button" class="lb-next">Next →</button><button type="button" class="lb-close">Close ✕</button></div><div class="lb-scroll" tabindex="0" aria-label="Screenshot, scroll to pan"><img alt=""></div><p class="lb-cap">Actual PM OS screen of a fictional demo workspace — invented companies, people and figures. Pinch or scroll to zoom.</p>';
    document.body.appendChild(dlg);
    var title=dlg.querySelector('.lb-title');
    function front(){return root.querySelector('.show-img.front');}
    /* Safari stale-description fix 2026-12-24 (Clari native retest of e69886d):
       each screenshot is an SVG with embedded <title>/<desc>; Safari caches the
       nested image Description on the reused <img> node across src swaps, so
       Prev exposed the previous slide's description until reopen. Recreate the
       img node on every slide switch/open so Safari builds a fresh AX node.
       Also do not preload the full-size SVG on page load (LCP): only set src
       while the dialog is open/opening. */
    function sync(){
      var f=front();if(!f)return;var im=f.querySelector('img');
      title.textContent=(f.getAttribute('aria-label')||'').replace('Open full-size screenshot: ','');
      dlg.setAttribute('aria-label','Full-size PM OS screenshot: '+title.textContent);
      var scroll=dlg.querySelector('.lb-scroll');
      scroll.setAttribute('aria-label','Screenshot: '+title.textContent+', scroll to pan');
      if(!dlg.open)return;
      var old=scroll.querySelector('img');
      var fresh=document.createElement('img');
      fresh.alt=im?im.alt:'';
      if(old){fresh.style.width=old.style.width;fresh.style.maxWidth=old.style.maxWidth;}/* CSSOM, not style attr: CSP style-src 'self' drops copied inline style attributes */
      fresh.src=f.getAttribute('href');
      if(old)old.replaceWith(fresh);else scroll.appendChild(fresh);
    }
    function step(d){var steps=root.querySelectorAll('.show-step');var cur=[].findIndex.call(steps,function(s){return s.classList.contains('active')});var n=(cur+d+steps.length)%steps.length;steps[n].click();sync();}
    /* Safari focus fix 2026-12-23: real desktop Safari drops focus to <main>
       on native Escape-close instead of restoring it to the invoker (Chrome and
       WPE WebKit restore natively). Store the invoker explicitly and restore
       focus on every close path via the dialog 'close' event, deferred past
       Safari's own post-close focus move. Also trap Tab/Shift+Tab explicitly
       so focus never lands on the page behind the modal. */
    var invoker=btn;
    dlg.id='shot-lightbox-'+Math.random().toString(36).slice(2,8);
    btn.setAttribute('aria-controls',dlg.id);
    function restoreFocus(){
      if(!invoker||!document.contains(invoker))return;
      try{invoker.focus({preventScroll:true});}catch(e){invoker.focus();}
      var retry=function(){
        var a=document.activeElement;
        if(a!==invoker&&(!a||a===document.body||a===document.documentElement||a===dlg||a.tagName==='MAIN')){
          try{invoker.focus({preventScroll:true});}catch(e){invoker.focus();}
        }
      };
      if(window.requestAnimationFrame)requestAnimationFrame(retry);
      setTimeout(retry,0); setTimeout(retry,60);
    }
    dlg.addEventListener('close',restoreFocus);
    function openViewer(from){invoker=from;if(dlg.showModal)dlg.showModal();else dlg.setAttribute('open','');sync();dlg.querySelector('.lb-close').focus();}
    btn.addEventListener('click',function(){openViewer(btn);});
    root.querySelectorAll('[data-show-img]').forEach(function(a){a.setAttribute('aria-haspopup','dialog');a.setAttribute('aria-controls',dlg.id);a.addEventListener('click',function(e){if(!a.classList.contains('front'))return;e.preventDefault();openViewer(a);});});
    dlg.querySelector('.lb-close').addEventListener('click',function(){dlg.close();});
    dlg.querySelector('.lb-prev').addEventListener('click',function(){step(-1);});
    dlg.querySelector('.lb-next').addEventListener('click',function(){step(1);});
    dlg.addEventListener('keydown',function(e){
      if(e.key==='ArrowRight')step(1);
      if(e.key==='ArrowLeft')step(-1);
      if(e.key==='Tab'){
        var f=[].slice.call(dlg.querySelectorAll('button,[tabindex="0"]')).filter(function(el){return !el.disabled&&el.offsetParent!==null;});
        if(!f.length)return;
        var i=f.indexOf(document.activeElement);
        e.preventDefault();
        var n=e.shiftKey?(i<=0?f.length-1:i-1):(i===f.length-1||i<0?0:i+1);
        f[n].focus();
      }
    });
    dlg.addEventListener('click',function(e){if(e.target===dlg)dlg.close();});
    root.querySelectorAll('.show-step').forEach(function(s){s.addEventListener('click',function(){setTimeout(sync,0);});});
    sync();
  });
})();

/* iPhone live fix: hide back-to-top over footer wordmark */
(function(){try{var b=document.getElementById('backTop'),f=document.querySelector('footer .giant')||document.querySelector('footer');if(!b||!f||!('IntersectionObserver' in window))return;new IntersectionObserver(function(es){es.forEach(function(e){b.classList.toggle('near-footer',e.isIntersecting);});},{rootMargin:'0px 0px -40px 0px'}).observe(f);}catch(e){}})();
