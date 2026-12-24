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
  function hideLoader(){
    var loader = document.getElementById('loader');
    if(loader){ loader.classList.add('done'); loader.style.opacity = '0'; loader.style.visibility = 'hidden'; loader.style.pointerEvents = 'none'; }
  }
  function tick(){ sweep(); }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', tick); else tick();
  window.addEventListener('load', tick);
  window.addEventListener('scroll', tick, {passive:true});
  window.addEventListener('resize', tick);
  [350, 900, 1800].forEach(function(ms){ setTimeout(tick, ms); });
  setTimeout(hideLoader, 650);
  setTimeout(showAll, 3200);
})();

// @ts-nocheck
/* Approved Clarimeld redesign interactions (ported from Muse artifact). */

var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
var finePointer = window.matchMedia('(hover:hover) and (pointer:fine)').matches;

/* reveal on scroll */
if(!reduced) document.documentElement.classList.add('js-anim');
var io = new IntersectionObserver(function(entries){
  entries.forEach(function(e){
    if(e.isIntersecting){
      e.target.classList.add('in'); io.unobserve(e.target);
      setTimeout(function(){ e.target.classList.add('settled'); }, 1150);
    }
  });
},{threshold:0, rootMargin:'0px 0px 12% 0px'});
document.querySelectorAll('.rv').forEach(function(el){ io.observe(el); });

/* eyebrows are static: scramble decoding collapsed real word spacing */

/* hero C: mouse parallax tilt + chip drift + scroll parallax */
(function(){
  if(reduced) return;
  var stage = document.getElementById('ringStage');
  var tilt = document.getElementById('ringTilt');
  if(!stage || !tilt) return;
  var chips = Array.prototype.slice.call(stage.querySelectorAll('.float-chip'));
  var tx=0, ty=0, cx=0, cy=0, running=false;
  function loop(){
    cx += (tx-cx)*.055; cy += (ty-cy)*.055;
    tilt.style.transform = 'rotateY('+(cx*9).toFixed(2)+'deg) rotateX('+(-cy*7).toFixed(2)+'deg)';
    chips.forEach(function(ch){
      var d = parseFloat(ch.getAttribute('data-depth'))||14;
      ch.style.transform = 'translate('+(cx*d).toFixed(1)+'px,'+(cy*d*.7).toFixed(1)+'px)';
    });
    if(Math.abs(tx-cx)>.0005 || Math.abs(ty-cy)>.0005){ requestAnimationFrame(loop); }
    else running=false;
  }
  function kick(){ if(!running){ running=true; requestAnimationFrame(loop); } }
  if(finePointer){
    document.querySelector('.hero').addEventListener('mousemove', function(e){
      tx = (e.clientX / window.innerWidth - .5) * 2;
      ty = (e.clientY / window.innerHeight - .5) * 2;
      kick();
    }, {passive:true});
  }
  var ticking=false;
  window.addEventListener('scroll', function(){
    if(ticking) return; ticking=true;
    requestAnimationFrame(function(){
      ticking=false;
      var y = window.scrollY;
      var cue = document.querySelector('.scroll-cue');
      if(cue) cue.style.opacity = Math.max(0, 1 - y/220).toFixed(3);
      if(y < window.innerHeight*1.2){
        var p = Math.min(1, y / window.innerHeight);
        stage.style.transform = 'translateY('+(y*.16).toFixed(1)+'px) scale('+(1-p*.07).toFixed(4)+') rotate('+(p*2.4).toFixed(2)+'deg)';
        stage.style.opacity = Math.max(0, 1 - y/(window.innerHeight*1.05)).toFixed(3);
      }
    });
  }, {passive:true});
})();

/* pinned pain statements: one-by-one scroll fade, refined timing.
   Single controller (the old bundle controller + appended override fought
   each other, and force-visible !important made every line show at once).
   Entry: only statement 1 is visible when the pin starts. Each statement
   holds on a plateau, then crossfades to the next; crossfades overlap so
   the pinned screen is never blank. Resolve is fully visible before the
   pin releases and holds through the exit, and the following section
   starts immediately after (short thread line + section padding), so
   there is no blank exit viewport. No JS / reduced motion / small
   screens: static layout with every line readable (CSS). */
(function(){
  var pain = document.getElementById('pain');
  if(!pain) return;
  var lines = Array.prototype.slice.call(pain.querySelectorAll('.pain-line'));
  var dots = Array.prototype.slice.call(pain.querySelectorAll('#painDots i'));
  var resolve = document.getElementById('painResolve');
  if(lines.length < 2) return;
  function clamp(v){ return Math.min(1, Math.max(0, v)); }
  function smooth(v){ v = clamp(v); return v*v*(3-2*v); }
  function clearInline(){
    lines.forEach(function(l){ l.style.opacity=''; l.style.filter=''; l.style.transform=''; });
    if(resolve){ resolve.style.opacity=''; resolve.style.filter=''; resolve.style.transform=''; }
  }
  var ticking=false, shownPhase=null, rafId=0;
  function update(){
    ticking=false;
    if(reduced || window.innerWidth <= 640){ clearInline(); shownPhase=null; return; }
    var vh = window.innerHeight || 800;
    var rect = pain.getBoundingClientRect();
    var travel = Math.max(1, pain.offsetHeight - vh);
    var progress = clamp(-rect.top / travel);
    /* phase 0.5 -> 5.2: line i centres at i+0.5, resolve closes and holds.
       shownPhase chases the scroll target at a capped rate, so a fast
       flick still passes through every quote instead of skipping them. */
    var target = 0.5 + progress * 4.7;
    if(shownPhase === null || Math.abs(target - shownPhase) > 4.7) shownPhase = target;
    var delta = target - shownPhase;
    var step = Math.max(-0.045, Math.min(0.045, delta * 0.22));
    shownPhase += step;
    if(Math.abs(target - shownPhase) > 0.002 && !rafId){
      rafId = requestAnimationFrame(function(){ rafId=0; update(); });
    } else if(Math.abs(target - shownPhase) <= 0.002){ shownPhase = target; }
    var phase = shownPhase;
    var best=0, bestOp=-1;
    lines.forEach(function(line, i){
      var d = phase - (i + 0.5);
      /* Sequential, never both-blurred: the incoming quote is fully
         legible before the outgoing one starts to fade; blur is a
         whisper (max 3px), not a smear. */
      var op;
      if(d < -0.48) op = smooth((d + 0.80) / 0.32);
      else if(d > 0.42) op = 1 - smooth((d - 0.42) / 0.32);
      else op = 1;
      if(op > bestOp){ bestOp = op; best = i; }
      line.style.opacity = op.toFixed(3);
      line.style.filter = op > 0.92 ? 'none' : 'blur(' + ((1-op)*3).toFixed(1) + 'px)';
      line.style.transform = 'translateY(' + (Math.max(-1,Math.min(1,d))*-16).toFixed(1) + 'px)';
      line.style.zIndex = op > 0.5 ? '2' : '1';
      if(dots[i]) dots[i].classList.toggle('on', i === best && phase < 4.7);
    });
    if(resolve){
      var rp = smooth((phase - 4.55) / 0.35);
      resolve.style.opacity = rp.toFixed(3);
      resolve.style.filter = rp > 0.92 ? 'none' : 'blur(' + ((1-rp)*3).toFixed(1) + 'px)';
      resolve.style.transform = 'translateY(' + ((1-rp)*10).toFixed(1) + 'px)';
    }
    /* never-blank watchdog while the pin is on screen */
    if(rect.top < vh*0.5 && rect.bottom > vh*0.5 && bestOp < 0.35 &&
       (!resolve || parseFloat(resolve.style.opacity || '0') < 0.35)){
      lines[best].style.opacity = '1'; lines[best].style.filter = 'none';
    }
  }
  window.addEventListener('scroll', function(){
    if(!ticking){ ticking=true; requestAnimationFrame(update); }
  }, {passive:true});
  window.addEventListener('resize', update);
  window.addEventListener('load', update);
  update();
})();

/* card spotlight + gentle tilt toward cursor; magnetic hero/nav pills */
if(finePointer && !reduced){
  document.querySelectorAll('.card,.guard-card').forEach(function(card){
    var lift = card.classList.contains('guard-card') ? -4 : -2;
    card.addEventListener('mousemove', function(e){
      var r = card.getBoundingClientRect();
      var px = (e.clientX-r.left)/r.width, py = (e.clientY-r.top)/r.height;
      card.style.setProperty('--mx', (px*100)+'%');
      card.style.setProperty('--my', (py*100)+'%');
      card.style.transform = 'perspective(1200px) rotateY('+((px-.5)*1.3).toFixed(2)+'deg) rotateX('+((.5-py)*1.3).toFixed(2)+'deg) translateY('+lift+'px)';
    }, {passive:true});
    card.addEventListener('mouseleave', function(){ card.style.transform = ''; });
  });
  document.querySelectorAll('.hero-ctas .pill, nav .pill').forEach(function(pill){
    pill.addEventListener('mousemove', function(e){
      var r = pill.getBoundingClientRect();
      var dx = (e.clientX - (r.left + r.width/2)) * .22;
      var dy = (e.clientY - (r.top + r.height/2)) * .34;
      pill.style.transform = 'translate('+dx.toFixed(1)+'px,'+(dy-2).toFixed(1)+'px)';
    }, {passive:true});
    pill.addEventListener('mouseleave', function(){ pill.style.transform = ''; });
  });
}

/* story stack: covered scenes recede */
(function(){
  if(reduced) return;
  var scenes = Array.prototype.slice.call(document.querySelectorAll('.scene'));
  var ticking=false;
  function update(){
    ticking=false;
    if(window.innerWidth <= 640) return;
    scenes.forEach(function(scene, i){
      var next = scenes[i+1];
      if(!next){ scene.style.transform=''; scene.style.filter=''; return; }
      var top = 92, h = scene.offsetHeight;
      var covered = Math.min(1, Math.max(0, (top + h - next.getBoundingClientRect().top) / h));
      scene.style.transform = 'scale('+(1-covered*.045).toFixed(4)+') translateY('+(-covered*10).toFixed(1)+'px)';
      scene.style.filter = 'brightness('+(1-covered*.38).toFixed(3)+')';
    });
  }
  window.addEventListener('scroll', function(){
    if(!ticking){ ticking=true; requestAnimationFrame(update); }
  }, {passive:true});
  window.addEventListener('resize', update);
  update();
})();

/* staggered miniature-UI / chip / row sequences when a block enters */
(function(){
  if(reduced) return;
  document.querySelectorAll('.ui,.steps,.wf,.scene .chips,.toolchips,.facts,.handoffs,.engage').forEach(function(group){
    Array.prototype.forEach.call(group.children, function(child, i){
      child.style.setProperty('--i', i);
    });
  });
  var po = new IntersectionObserver(function(entries){
    entries.forEach(function(e){
      if(e.isIntersecting){
        e.target.classList.add('play'); po.unobserve(e.target);
        setTimeout(function(){ e.target.classList.add('played'); }, 1600);
      }
    });
  },{threshold:.1, rootMargin:'0px 0px -6% 0px'});
  document.querySelectorAll('.card,.chapter,.scene,.handoffs,.toolchips,.facts,.guard-card,.connector,.pricing-shell')
    .forEach(function(el){ po.observe(el); });
})();

/* master scroll motion: nav state, thread-line draw, story rail, footer wordmark */
(function(){
  var nav = document.querySelector('nav');
  var threads = Array.prototype.slice.call(document.querySelectorAll('.thread-line'));
  var scenes = Array.prototype.slice.call(document.querySelectorAll('.scene'));
  var story = document.getElementById('story');
  var rail = document.getElementById('storyProgress');
  var giant = document.querySelector('.giant');
  var dots = [];
  scenes.forEach(function(scene, i){
    scene.id = 'scene-' + (i+1);
    var a = document.createElement('a');
    a.href = '#scene-' + (i+1);
    a.setAttribute('aria-label', 'Story scene ' + (i+1) + ' of ' + scenes.length);
    if(rail) rail.appendChild(a);
    dots.push(a);
  });
  var ticking = false;
  function clamp(v){ return Math.min(1, Math.max(0, v)); }
  function update(){
    ticking = false;
    var vh = window.innerHeight;
    if(nav) nav.classList.toggle('scrolled', window.scrollY > 40);
    if(reduced) return;
    threads.forEach(function(line){
      var r = line.getBoundingClientRect();
      var p = clamp((vh*.92 - r.top) / (vh*.5));
      line.style.transform = 'scaleY(' + p.toFixed(3) + ')';
    });
    var sr = story ? story.getBoundingClientRect() : {top:99999,bottom:0};
    var inStory = sr.top < vh*.62 && sr.bottom > vh*.42 && window.innerWidth > 1020;
    if(rail) rail.classList.toggle('show', inStory);
    if(inStory){
      var active = 0;
      scenes.forEach(function(scene, i){
        if(scene.getBoundingClientRect().top <= 150) active = i;
      });
      dots.forEach(function(d, i){ d.classList.toggle('on', i === active); });
    }
    if(giant){
      var gr = giant.getBoundingClientRect();
      var gp = clamp((vh - gr.top) / (vh*.75));
      giant.style.transform = 'translateY(' + (-(1-gp)*10).toFixed(1) + 'px)';
    }
  }
  window.addEventListener('scroll', function(){
    if(!ticking){ ticking = true; requestAnimationFrame(update); }
  }, {passive:true});
  window.addEventListener('resize', update);
  update();
})();

/* brief accordions: smooth expand / collapse */
(function(){
  if(reduced || !Element.prototype.animate) return;
  document.querySelectorAll('.brief details, .faq details').forEach(function(details){
    var summary = details.querySelector('summary');
    var body = details.querySelector('.brief-body');
    var animating = false;
    summary.addEventListener('click', function(ev){
      ev.preventDefault();
      if(animating) return;
      animating = true;
      body.style.overflow = 'hidden';
      if(!details.open){
        details.open = true;
        var h = body.offsetHeight;
        body.animate(
          [{height:'0px',opacity:0,transform:'translateY(-8px)'},{height:h+'px',opacity:1,transform:'none'}],
          {duration:520,easing:'cubic-bezier(.2,.7,.2,1)'}
        ).onfinish = function(){ body.style.overflow = ''; animating = false; };
      } else {
        var h2 = body.offsetHeight;
        var anim = body.animate(
          [{height:h2+'px',opacity:1},{height:'0px',opacity:0,transform:'translateY(-8px)'}],
          {duration:420,easing:'cubic-bezier(.4,0,.2,1)'}
        );
        anim.onfinish = function(){ details.open = false; body.style.overflow = ''; animating = false; };
      }
    });
  });
})();


/* clipboard helper: async API first, legacy fallback, visible address last */
function clarimeldCopy(text, btn, doneLabel){
  var original = btn.getAttribute('data-label') || btn.textContent;
  btn.setAttribute('data-label', original);
  function show(label, restore){
    btn.textContent = label;
    if(restore) setTimeout(function(){ btn.textContent = original; }, 2400);
  }
  function legacy(){
    try{
      var ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly','');
      ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      var ok = document.execCommand('copy');
      ta.remove();
      return ok;
    }catch(e){ return false; }
  }
  function finish(ok){ show(ok ? doneLabel : text, ok); }
  if(navigator.clipboard && navigator.clipboard.writeText){
    navigator.clipboard.writeText(text).then(function(){ finish(true); }, function(){ finish(legacy()); });
  } else { finish(legacy()); }
}

/* loader, mobile menu, cursor glow, progress, active nav, copy email, back-to-top */
(function(){
  var loader = document.getElementById('loader');
  function hideLoader(){ if(loader) loader.classList.add('done'); }
  window.addEventListener('load', function(){ setTimeout(hideLoader, 180); });
  setTimeout(hideLoader, 900);
  if(loader) loader.addEventListener('click', hideLoader);

  var btn = document.getElementById('menuBtn'), menu = document.getElementById('mobileMenu');
  function setMenu(open){
    if(open){ menu.hidden = false; requestAnimationFrame(function(){ menu.classList.add('open'); }); }
    else { menu.classList.remove('open'); setTimeout(function(){ if(!menu.classList.contains('open')) menu.hidden = true; }, 360); }
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }
  if(btn && menu) btn.addEventListener('click', function(){ setMenu(!menu.classList.contains('open')); });
  if(menu) menu.querySelectorAll('a').forEach(function(a){ a.addEventListener('click', function(){ setMenu(false); }); });
  document.addEventListener('keydown', function(e){
    if(e.key === 'Escape' && menu && menu.classList.contains('open')){ setMenu(false); btn.focus(); }
  });

  var progress = document.getElementById('progress'), backTop = document.getElementById('backTop');
  var ticking = false;
  function onScroll(){
    ticking = false;
    var max = document.documentElement.scrollHeight - window.innerHeight;
    if(progress) progress.style.width = (max > 0 ? (window.scrollY / max) * 100 : 0).toFixed(2) + '%';
    if(backTop) backTop.classList.toggle('show', window.scrollY > window.innerHeight * 1.4);
  }
  window.addEventListener('scroll', function(){ if(!ticking){ ticking = true; requestAnimationFrame(onScroll); } }, {passive:true});
  onScroll();
  if(backTop) backTop.addEventListener('click', function(){
    var far = window.scrollY > window.innerHeight * 2.2;
    window.scrollTo({top:0, behavior: (reduced || far) ? 'instant' : 'smooth'});
  });

  /* long-distance anchors jump instantly instead of smooth-scrolling the whole page */
  document.addEventListener('click', function(e){
    var a = e.target.closest ? e.target.closest('a[href^="#"]') : null;
    if(!a) return;
    var hash = a.getAttribute('href');
    if(!hash || hash.length < 2) return;
    var target = document.getElementById(hash.slice(1));
    if(!target) return;
    var dist = Math.abs(target.getBoundingClientRect().top);
    if(dist <= window.innerHeight * 2.2) return;
    e.preventDefault();
    target.scrollIntoView({behavior:'instant', block:'start'});
    try{ history.pushState(null, '', hash); }catch(err){}
  });

  var glowEl = document.getElementById('cursorGlow');
  if(finePointer && !reduced && glowEl){
    var glow = glowEl, gx = -600, gy = -600, tx = gx, ty = gy, running = false;
    function loop(){
      gx += (tx - gx) * .08; gy += (ty - gy) * .08;
      glow.style.transform = 'translate(' + gx.toFixed(1) + 'px,' + gy.toFixed(1) + 'px)';
      if(Math.abs(tx - gx) > .5 || Math.abs(ty - gy) > .5) requestAnimationFrame(loop); else running = false;
    }
    window.addEventListener('mousemove', function(e){
      tx = e.clientX; ty = e.clientY; document.body.classList.add('glow-on');
      if(!running){ running = true; requestAnimationFrame(loop); }
    }, {passive:true});
  }

  var navLinks = {};
  document.querySelectorAll('.nav-links a').forEach(function(a){
    var href = a.getAttribute('href') || '';
    if(href.charAt(0) === '#') navLinks[href.slice(1)] = a;
    else if(href === '/about') navLinks['about'] = a;
  });
  var spyMap = [['products','products'],['pm-os-screens','products'],['who','who'],
    ['chapters','who'],['story','story'],['suite','story'],['guardrails','story'],
    ['pricing','pricing'],['faq','faq'],['about','about'],['legal','about']];
  var spyQueued = false;
  function spy(){
    spyQueued = false;
    var line = Math.min(window.innerHeight * 0.34, 340), current = null;
    spyMap.forEach(function(pair){
      var el = document.getElementById(pair[0]);
      if(el && el.getBoundingClientRect().top <= line) current = pair[1];
    });
    if(window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) current = 'about';
    Object.keys(navLinks).forEach(function(id){
      var on = id === current;
      navLinks[id].classList.toggle('active', on);
      if(on) navLinks[id].setAttribute('aria-current','true');
      else navLinks[id].removeAttribute('aria-current');
    });
  }
  window.addEventListener('scroll', function(){
    if(!spyQueued){ spyQueued=true; requestAnimationFrame(spy); }
  }, {passive:true});
  spy();
  window.addEventListener('resize', spy);
  window.addEventListener('load', spy);
  window.addEventListener('hashchange', function(){ setTimeout(spy, 60); });
  /* back-to-top stays available over the footer too (audit: it vanished) */

})();


/* =====================================================================
   GOOGLE ANALYTICS 4 (free tier) — consent-gated and no-PII.
   Replace the placeholder with the GA4 Measurement ID (G-...) after the
   property is created. Until a valid ID is present, and unless the visitor
   explicitly accepts analytics, no Google script is loaded, no analytics
   cookie is set and no analytics network request is made.
   ===================================================================== */
window.CLARIMELD_ANALYTICS_ID = 'G-R9ETYN5H64';
window.dataLayer = window.dataLayer || [];
var clarimeldAnalyticsConsentKey = 'clarimeld-analytics-consent';
function clarimeldAnalyticsIdIsValid(){
  return typeof window.CLARIMELD_ANALYTICS_ID === 'string' && /^G-[A-Z0-9]+$/.test(window.CLARIMELD_ANALYTICS_ID);
}
function clarimeldAnalyticsConsent(){
  try{ return window.localStorage.getItem(clarimeldAnalyticsConsentKey); }catch(e){ return null; }
}
function clarimeldLoadAnalytics(){
  if(!clarimeldAnalyticsIdIsValid() || clarimeldAnalyticsConsent() !== 'granted' || window.__clarimeldAnalyticsLoaded) return;
  window.__clarimeldAnalyticsLoaded = true;
  window.gtag = function(){ window.dataLayer.push(arguments); };
  window.gtag('js', new Date());
  window.gtag('config', window.CLARIMELD_ANALYTICS_ID, {
    anonymize_ip: true,
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
    send_page_view: true
  });
  var script = document.createElement('script');
  script.async = true;
  script.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(window.CLARIMELD_ANALYTICS_ID);
  document.head.appendChild(script);
}
function clarimeldShowAnalyticsConsent(force){
  if(!clarimeldAnalyticsIdIsValid() || (!force && clarimeldAnalyticsConsent()) || document.getElementById('analyticsConsent')) return;
  var banner = document.createElement('div');
  banner.id = 'analyticsConsent';
  banner.className = 'analytics-consent';
  banner.setAttribute('role', 'region');
  banner.setAttribute('aria-label', 'Cookie preferences');
  var text = document.createElement('p');
  text.textContent = 'We use essential cookies to keep our website working and optional analytics cookies to understand how it is used and improve your experience. You can accept or decline optional cookies at any time. Learn more in our ';
  var privacy = document.createElement('a');
  privacy.href = '/privacy';
  privacy.textContent = 'Privacy Policy';
  text.appendChild(privacy);
  text.appendChild(document.createTextNode('.'));
  var actions = document.createElement('div');
  actions.className = 'analytics-consent-actions';
  function choose(value){
    try{ window.localStorage.setItem(clarimeldAnalyticsConsentKey, value); }catch(e){}
    banner.remove();
    if(value === 'granted') clarimeldLoadAnalytics();
    else {
      window['ga-disable-' + window.CLARIMELD_ANALYTICS_ID] = true;
      document.cookie.split(';').forEach(function(c){
        var name = c.split('=')[0].trim();
        if(name === '_ga' || name.indexOf('_ga_') === 0){
          document.cookie = name + '=; Max-Age=0; path=/; domain=' + location.hostname;
          document.cookie = name + '=; Max-Age=0; path=/; domain=.' + location.hostname;
          document.cookie = name + '=; Max-Age=0; path=/';
        }
      });
    }
  }
  var decline = document.createElement('button');
  decline.type = 'button';
  decline.className = 'analytics-consent-btn';
  decline.textContent = 'Decline optional cookies';
  decline.addEventListener('click', function(){ choose('denied'); });
  var accept = document.createElement('button');
  accept.type = 'button';
  accept.className = 'analytics-consent-btn';
  accept.textContent = 'Accept optional cookies';
  accept.addEventListener('click', function(){ choose('granted'); });
  actions.appendChild(accept);
  actions.appendChild(decline);
  banner.appendChild(text);
  banner.appendChild(actions);
  document.body.appendChild(banner);
}
function clarimeldTrack(event, params){
  var payload = {event:event, params:params||{}};
  window.dataLayer.push(payload);
  try{ document.dispatchEvent(new CustomEvent('clarimeld:track',{detail:payload})); }catch(e){}
  if(typeof window.gtag === 'function' && clarimeldAnalyticsConsent() === 'granted'){
    window.gtag('event', event, params||{});
  }
}
window.clarimeldTrack = clarimeldTrack;
document.addEventListener('click', function(e){
  var el = e.target.closest ? e.target.closest('.analytics-preferences') : null;
  if(el){ e.preventDefault(); clarimeldShowAnalyticsConsent(true); }
});
clarimeldLoadAnalytics();
if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', clarimeldShowAnalyticsConsent);
else clarimeldShowAnalyticsConsent();

/* CTA clicks: explicit data-track wins; other pills/explore links tracked too */
document.addEventListener('click', function(e){
  var el = e.target.closest ? e.target.closest('[data-track], a.pill, a.explore') : null;
  if(!el) return;
  clarimeldTrack(el.getAttribute('data-track') ? 'cta_click' : 'cta_click', {
    cta_id: el.getAttribute('data-track') || 'untracked_cta',
    cta_text: (el.textContent||'').replace(/\s+/g,' ').trim().slice(0,80),
    /* mailto destinations are tracked without their subject/body query */
    destination: (el.getAttribute('href') || '').split('?')[0],
    intent: el.getAttribute('data-intent') || ''
  });
}, true);

/* waitlist clicks called out as their own event */
document.querySelectorAll('[data-intent="writer"], [data-intent="public"], [data-intent="suite"]').forEach(function(a){
  a.addEventListener('click', function(){
    clarimeldTrack('waitlist_click', {product:a.getAttribute('data-intent')==='writer'?'Writer OS':(a.getAttribute('data-intent')==='suite'?'Suite':'Public OS')});
  });
});

/* scroll-depth milestones */
(function(){
  var fired = {};
  function onScroll(){
    var max = document.documentElement.scrollHeight - window.innerHeight;
    if(max <= 0) return;
    var pct = (window.scrollY / max) * 100;
    [25,50,75,90].forEach(function(m){
      if(pct >= m && !fired[m]){ fired[m]=true; clarimeldTrack('scroll_depth',{percent:m}); }
    });
  }
  window.addEventListener('scroll', onScroll, {passive:true});
})();

/* section views */
(function(){
  if(!('IntersectionObserver' in window)) return;
  var seen = {};
  var sio = new IntersectionObserver(function(entries){
    entries.forEach(function(en){
      if(en.isIntersecting && en.target.id && !seen[en.target.id]){
        seen[en.target.id]=true;
        clarimeldTrack('section_view',{section:en.target.id});
      }
    });
  },{threshold:.18});
  document.querySelectorAll('main section[id], main header[id]').forEach(function(el){ sio.observe(el); });
})();

/* conversion intents: demo / pricing CTAs prefill the contact flow */
(function(){
  var intents = {
    demo:{topic:'Request a demo',
      titleLead:'Request a ', titleGrad:'demo',
      sub:'Tell us about your team and we will reply by email to arrange your demo. Work email only.',
      msg:'Hi Clarimeld,\n\nWe would like a demo.\n\nWhat we are building: \nWhat we most want to see: '},
    pricing:{topic:'PM OS pricing',
      titleLead:'Talk to us for ', titleGrad:'pricing',
      sub:'Tell us your team size and what you need — we will reply by email with pricing for your team. Work email only.',
      msg:'Hi Clarimeld,\n\nPlease send us PM OS pricing.\n\nProducts we are interested in: \nRollout / onboarding needs: '},
    writer:{topic:'Writer OS waitlist (coming soon)',
      titleLead:'Join the Writer OS ', titleGrad:'waitlist',
      sub:'Writer OS is coming soon. Work email only — we will email you when it lands.',
      msg:'Hi Clarimeld,\n\nPlease add us to the Writer OS waitlist.\n\nWhat we would use it for: '},
    waitlist:{topic:'',
      titleLead:'Join the ', titleGrad:'waitlist',
      sub:'Writer OS, Public OS and Suite are coming soon. Pick one, add your work email, and we will email you when it lands.',
      msg:'Hi Clarimeld,\n\nPlease add us to the waitlist.\n\nProduct we are waiting for: \nWhat we would use it for: '},
    suite:{topic:'Suite (coming soon)',
      titleLead:'Join the Suite ', titleGrad:'waitlist',
      sub:'Suite and Connector are coming soon. Work email only \u2014 we will email you when they land.',
      msg:'Hi Clarimeld,\n\nPlease add us to the Suite waitlist.\n\nWhat we would connect first: '},
    connector:{topic:'Connector waitlist (coming soon)',
      titleLead:'Join the Connector ', titleGrad:'waitlist',
      sub:'Connector is coming soon — planned connections to the tools your team already uses. Work email only — we will email you when it lands.',
      msg:'Hi Clarimeld,\n\nPlease add us to the Connector waitlist.\n\nTools we would connect first: '},
    public:{topic:'Public OS waitlist (coming soon)',
      titleLead:'Join the Public OS ', titleGrad:'waitlist',
      sub:'Public OS is coming soon. Work email only — we will email you when it lands.',
      msg:'Hi Clarimeld,\n\nPlease add us to the Public OS waitlist.\n\nWhat we would use it for: '}
  };
  var starters = Object.keys(intents).map(function(k){ return intents[k].msg; });
  var WAITLIST_INTENTS = {writer:1, public:1, suite:1, connector:1, waitlist:1};
  /* Short waitlist form: work email + product + reply consent only.
     Every other field is hidden (and not required) in waitlist mode;
     demo/pricing intents restore the full contact form. */
  function setWaitlistMode(on){
    var form = document.getElementById('contact');
    if(!form) return;
    form.classList.toggle('waitlist-mode', !!on);
    ['f-name','f-company','f-role','f-team','f-tools','f-msg'].forEach(function(id){
      var el = document.getElementById(id);
      var field = el && el.closest ? el.closest('.field') : null;
      if(field) field.hidden = !!on;
      if(el && on) el.removeAttribute('required');
    });
    form.querySelectorAll('.frow').forEach(function(row){
      var fields = row.querySelectorAll('.field');
      var allHidden = fields.length > 0;
      fields.forEach(function(f){ if(!f.hidden) allHidden = false; });
      row.hidden = allHidden;
    });
    var btn = document.getElementById('contactSubmit');
    if(btn) btn.innerHTML = on ? 'Join the waitlist&nbsp;<span class="arr">\u2197</span>'
                               : 'Send message&nbsp;<span class="arr">\u2197</span>';
  }
  function topicIsWaitlist(v){ return !!v && (v.indexOf('waitlist') > -1 || v.indexOf('Suite') === 0); }
  function applyIntent(name, focus){
    var cfg = intents[name];
    if(!cfg) return false;
    var topic = document.getElementById('f-topic');
    var msg = document.getElementById('f-msg');
    if(topic && cfg.topic) topic.value = cfg.topic;
    if(msg && (!msg.value.trim() || starters.indexOf(msg.value) > -1)) msg.value = cfg.msg;
    setWaitlistMode(!!WAITLIST_INTENTS[name] || topicIsWaitlist(topic && topic.value));
    var t = document.getElementById('contactTitle'), sub = document.getElementById('contactSub');
    if(t){
      var grad = document.createElement('span');
      grad.className = 'grad'; grad.textContent = cfg.titleGrad;
      t.textContent = cfg.titleLead; t.appendChild(grad);
      if(focus) setTimeout(function(){ t.focus({preventScroll:true}); }, 80);
    }
    if(sub) sub.textContent = cfg.sub;
    return true;
  }
  document.querySelectorAll('[data-intent]').forEach(function(a){
    a.addEventListener('click', function(){
      var name = a.getAttribute('data-intent');
      if(!intents[name]) return;
      /* cross-page links land on /?intent=...#contact; also stash as a
         fallback so the intent survives any redirect that drops the query */
      try{ sessionStorage.setItem('clarimeldIntent', name); }catch(e){}
      if(applyIntent(name, true)) clarimeldTrack('conversion_intent',{intent:name});
    });
  });
  /* choosing a waitlist product in the select switches to the short form;
     choosing anything else restores the full form */
  var topicSel = document.getElementById('f-topic');
  if(topicSel) topicSel.addEventListener('change', function(){
    setWaitlistMode(topicIsWaitlist(topicSel.value));
  });
  /* arrival via ?intent= (cross-page waitlist/demo links) or stashed intent */
  (function(){
    if(!document.getElementById('contact')) return;
    var name = null;
    try{ name = new URLSearchParams(window.location.search).get('intent'); }catch(e){}
    if(!name){ try{ name = sessionStorage.getItem('clarimeldIntent'); }catch(e){} }
    if(name && intents[name]){
      applyIntent(name, false);
      try{ sessionStorage.removeItem('clarimeldIntent'); }catch(e){}
      if(window.location.hash === '#contact'){
        var sec = document.getElementById('contact');
        if(sec) setTimeout(function(){ sec.scrollIntoView(); }, 60);
      }
    }
  })();
})();

/* copy-email fallbacks (waitlist + anywhere) */
document.querySelectorAll('[data-copy-email]').forEach(function(btn){
  btn.addEventListener('click', function(){
    clarimeldCopy('info@clarimeld.com', btn, 'Copied \u2713 info@clarimeld.com');
  });
});

/* contact form -> server endpoint /api/contact.php (info@clarimeld.com only); mailto is a failure fallback only.
   Work-email-only + spam deterrence run client-side before any mailto is built:
   personal/free/disposable domains are blocked, plus a honeypot, a minimum
   time-to-submit, link limits and gibberish heuristics. True server-side
   filtering (CAPTCHA, rate limiting) belongs to the deployed backend/form service. */
(function(){
  var form = document.getElementById('contact');
  if(!form || form.tagName!=='FORM') return;
  var status = document.getElementById('formStatus');
  var fallback = document.getElementById('formFallback');
  function showFallback(href){
    if(!fallback) return;
    fallback.innerHTML = '<p><b>That did not send.</b> Nothing was delivered yet. Write to <a href="mailto:info@clarimeld.com">info@clarimeld.com</a> from the work email you entered, or copy your message below and paste it in.</p><div class="fb-row"><button class="copy-mini" type="button" data-copy-email>Copy email address</button><button class="copy-mini" type="button" id="copyMessage">Copy my message</button></div>';
    var mailLink = fallback.querySelector('a'); if(mailLink && href) mailLink.href = href;
    var cm = fallback.querySelector('#copyMessage');
    if(cm) cm.addEventListener('click', function(){ if(lastMessage) clarimeldCopy(lastMessage, cm, 'Copied \u2713 message'); });
    var ce = fallback.querySelector('[data-copy-email]');
    if(ce) ce.addEventListener('click', function(){ clarimeldCopy('info@clarimeld.com', ce, 'Copied \u2713 info@clarimeld.com'); });
    fallback.hidden = false;
  }
  var emailEl = document.getElementById('f-email');
  var emailError = document.getElementById('emailError');
  var lastMessage = '';
  var renderedAt = Date.now();
  var interacted = {};
  form.addEventListener('input', function(e){ if(e.target && e.target.id) interacted[e.target.id] = true; });
  form.addEventListener('change', function(e){ if(e.target && e.target.id) interacted[e.target.id] = true; });
  /* consent error appears only after a submit attempt, clears on tick */
  var consentBox = form.querySelector('input[name=consent]');
  if(consentBox) consentBox.addEventListener('change', function(){
    var cl = consentBox.closest('label');
    if(cl && consentBox.checked) cl.removeAttribute('aria-invalid');
    if(consentBox.checked) consentBox.removeAttribute('aria-invalid');
  });
  /* subject topic + team size are allowlisted so no input can shape the mail headers */
  var TOPICS = ['Request a demo','PM OS pricing','PM OS (demos now open)',
    'Writer OS waitlist (coming soon)','Public OS waitlist (coming soon)',
    'Suite (coming soon)','Connector waitlist (coming soon)','Partnership','Other'];
  var TEAM_SIZES = ['1 PM','2 PMs','3–5 PMs','6–10 PMs','10+ PMs','No PMs yet / other team'];
  /* personal / free-mailbox providers: only company/workspace domains may submit.
     A workspace address on a company domain (Google Workspace, Microsoft 365,
     Zoho Workplace, …) is unaffected — only the providers' own domains are listed. */
  var BLOCKED_DOMAINS = [
    'gmail.com','googlemail.com',
    'yahoo.com','yahoo.co.in','yahoo.co.uk','yahoo.in','yahoo.ca','yahoo.com.au','yahoo.de','yahoo.fr','yahoo.es','yahoo.it','yahoo.co.jp','ymail.com','rocketmail.com',
    'outlook.com','outlook.in','hotmail.com','hotmail.co.uk','hotmail.in','live.com','live.in','live.co.uk','msn.com','passport.com',
    'icloud.com','me.com','mac.com',
    'proton.me','protonmail.com','protonmail.ch','pm.me',
    'aol.com','aim.com','zoho.com','zohomail.in','zohomail.com','rediffmail.com','rediff.com',
    'gmx.com','gmx.net','gmx.de','mail.com','email.com','usa.com','post.com',
    'yandex.com','yandex.ru','ya.ru','qq.com','163.com','126.com','sina.com','sohu.com','naver.com','daum.net','hanmail.net',
    'tutanota.com','tuta.io','tutamail.com','keemail.me','fastmail.com','fastmail.fm','hey.com','duck.com',
    'inbox.com','lycos.com','excite.com','mail.ru','bk.ru','list.ru','inbox.ru','rambler.ru',
    'hushmail.com','startmail.com','runbox.com','posteo.de','mailbox.org','disroot.org','riseup.net',
    /* disposable / temp-mail */
    'mailinator.com','mailinator.net','guerrillamail.com','guerrillamail.net','guerrillamail.org','guerrillamail.biz','guerrillamail.de','guerrillamail.info','guerrillamailblock.com','grr.la','sharklasers.com','spam4.me',
    '10minutemail.com','10minutemail.net','10minutemail.org','10minutemail.co.uk','10minutemail.de','10minutemail.be',
    'tempmail.com','tempmail.net','tempmail.org','temp-mail.org','temp-mail.com','tempmailo.com','tempmailaddress.com',
    'yopmail.com','yopmail.fr','yopmail.net','throwawaymail.com','throwaway.email','trashmail.com','trashmail.net','trashmail.org','trash-mail.com',
    'getnada.com','nada.email','maildrop.cc','dispostable.com','fakeinbox.com','mohmal.com','emailondeck.com','tempinbox.com','mytemp.email',
    'disposablemail.com','mailnesia.com','mailcatch.com','inboxbear.com','mintemail.com','tempemail.com','tempemail.net','tmpmail.org','tmpmail.net',
    '1secmail.com','1secmail.org','1secmail.net','burnermail.io','spambog.com','mailnull.com','spamgourmet.com','dropmail.me','tempail.com',
    'discard.email','discardmail.com','jetable.org','anonbox.net','mailsac.com','pookmail.com','sneakemail.com','spambox.us','tempalias.com',
    'temporaryemail.net','temporaryinbox.com','thisisnotmyrealemail.com','tmailinator.com','trashemail.de','trashymail.com','mailpoof.com','tempr.email'
  ];
  var BLOCKED = {};
  BLOCKED_DOMAINS.forEach(function(d){ BLOCKED[d] = true; });
  /* catch-all patterns for temp/disposable services not listed above */
  var BLOCKED_PATTERNS = [/tempmail/,/temp-mail/,/throwaway/,/disposable/,/mailinator/,/guerrilla/,/10minute/,/yopmail/,/trashmail/,/fakeinbox/,/fake-email/,/spambox/,/burnermail/,/getnada/,/maildrop/,/inboxbear/,/mintemail/];
  /* Documented frontend/server agreement: trim only U+0009–U+000D, U+0020, U+00A0,
     U+1680, U+2000–U+200A, U+2028, U+2029, U+202F, U+205F, U+3000, U+FEFF;
     length is Unicode code points (Array.from), not UTF-16 units or grapheme clusters. */
  var UNICODE_TRIM_RE = /^[\u0009-\u000D\u0020\u00A0\u1680\u2000-\u200A\u2028\u2029\u202F\u205F\u3000\uFEFF]+|[\u0009-\u000D\u0020\u00A0\u1680\u2000-\u200A\u2028\u2029\u202F\u205F\u3000\uFEFF]+$/g;
  function unicodeTrim(value){ return value.replace(UNICODE_TRIM_RE,''); }
  function codePointLength(value){ return Array.from(value).length; }
  function cleanSingle(value){
    return unicodeTrim(value.replace(/[\u0000-\u001F\u007F]/g,' ').replace(/[\u0009-\u000D\u0020\u00A0\u1680\u2000-\u200A\u2028\u2029\u202F\u205F\u3000\uFEFF]+/g,' '));
  }
  function cleanBody(value){
    return unicodeTrim(value.replace(/\r\n?/g,'\n').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g,''));
  }
  function enc(value){
    /* encodeURIComponent throws on lone surrogates; replace them first (no lookbehind: older Safari) */
    var out = '';
    for(var i=0;i<value.length;i++){
      var c = value.charCodeAt(i);
      if(c >= 0xD800 && c <= 0xDBFF){
        var next = i+1 < value.length ? value.charCodeAt(i+1) : 0;
        if(next >= 0xDC00 && next <= 0xDFFF){ out += value[i] + value[i+1]; i++; }
        else out += '\uFFFD';
      } else if(c >= 0xDC00 && c <= 0xDFFF){ out += '\uFFFD'; }
      else out += value[i];
    }
    return encodeURIComponent(out);
  }
  function trackBlocked(reason, topic){
    if(window.clarimeldTrack) window.clarimeldTrack('contact_blocked',{reason:reason, topic:topic||''});
  }
  /* returns '' when the address may submit, otherwise the reason it may not */
  function emailProblem(raw){
    var email = cleanSingle(raw).toLowerCase();
    if(!email) return 'missing';
    if(email.length > 254 || /\s/.test(email)) return 'invalid';
    var at = email.lastIndexOf('@');
    if(at < 1 || at === email.length - 1) return 'invalid';
    var local = email.slice(0, at), domain = email.slice(at + 1);
    if(local.length > 64 || local.charAt(0) === '.' || local.charAt(local.length-1) === '.' || local.indexOf('..') > -1) return 'invalid';
    if(!/^[a-z0-9.!#$%&'*+\/=?^_`{|}~-]+$/.test(local)) return 'invalid';
    if(domain.indexOf('.') === -1 || domain.charAt(0) === '.' || domain.charAt(domain.length-1) === '.' || domain.indexOf('..') > -1) return 'invalid';
    var labels = domain.split('.');
    for(var i=0;i<labels.length;i++){
      if(!/^[a-z0-9]([a-z0-9-]*[a-z0-9])?$/.test(labels[i])) return 'invalid';
    }
    if(!/^[a-z]{2,}$/.test(labels[labels.length-1])) return 'invalid';
    /* personal/free/disposable provider, including its subdomains */
    for(var j=0;j<labels.length-1;j++){
      if(BLOCKED[labels.slice(j).join('.')]) return 'personal';
    }
    for(var k=0;k<BLOCKED_PATTERNS.length;k++){
      if(BLOCKED_PATTERNS[k].test(domain)) return 'personal';
    }
    return '';
  }
  function blockedMessage(topic){
    if(topic && topic.indexOf('waitlist') > -1)
      return 'Please use your work email — waitlist sign-ups need a company email address.';
    return 'Please use your work email — demo requests need a company email address.';
  }
  function showEmailError(msg){
    emailError.textContent = msg;
    emailError.hidden = !msg;
    if(msg) emailEl.setAttribute('aria-invalid','true');
    else emailEl.removeAttribute('aria-invalid');
  }
  function validateEmailField(topic){
    var problem = emailProblem(emailEl.value);
    if(!emailEl.value.trim()){ showEmailError(''); return problem; }
    if(problem === 'personal') showEmailError(blockedMessage(topic));
    else if(problem) showEmailError('That email address doesn’t look complete — please check it and use your work email.');
    else showEmailError('');
    return problem;
  }
  emailEl.addEventListener('blur', function(){
    validateEmailField(document.getElementById('f-topic').value);
  });
  emailEl.addEventListener('input', function(){
    if(!emailError.hidden) validateEmailField(document.getElementById('f-topic').value);
  });
  function linkCount(text){
    var m = text.match(/https?:\/\/|www\./gi);
    return m ? m.length : 0;
  }
  function looksLikeGibberish(text){
    if(/(.)\1{7,}/.test(text)) return true;                    /* aaaaaaaa… */
    if(/\b(\w+)(\s+\1\b){4,}/i.test(text)) return true;        /* same word over and over */
    var tokens = text.split(/\s+/);
    for(var i=0;i<tokens.length;i++){
      var t = tokens[i].replace(/[^a-z]/gi,'');
      if(t.length > 18 && !/[aeiou]/i.test(t)) return true;    /* long vowel-less mash */
    }
    return false;
  }
  form.addEventListener('submit', function(ev){
    ev.preventDefault();
    fallback.hidden = true;
    var nameEl = document.getElementById('f-name');
    var companyEl = document.getElementById('f-company');
    var roleEl = document.getElementById('f-role');
    var teamEl = document.getElementById('f-team');
    var topicEl = document.getElementById('f-topic');
    var toolsEl = document.getElementById('f-tools');
    var msgEl = document.getElementById('f-msg');
    var topic = topicEl.value;
    if(TOPICS.indexOf(topic) === -1) topic = 'Other';
    function fail(el, msg, reason){
      ['topicError','messageError'].forEach(function(id){ var e=document.getElementById(id); if(e){ e.textContent=''; e.hidden=true; } });
      if(el && el.id==='f-topic'){ var te=document.getElementById('topicError'); if(te){ te.textContent=msg; te.hidden=false; } }
      if(el && el.id==='f-msg'){ var me=document.getElementById('messageError'); if(me){ me.textContent=msg; me.hidden=false; } }
      status.textContent = msg;
      trackBlocked(reason, topic);
      if(el){ el.setAttribute('aria-invalid','true'); el.focus(); }
      return false;
    }
    /* honeypot: real visitors never see or fill this field */
    if(document.getElementById('f-website').value.trim()){
      return fail(null, 'Something looks off with that submission. Please check your details and try again.', 'honeypot');
    }
    var isWaitlist = topic.indexOf('waitlist') > -1 || topic.indexOf('Suite') === 0;
    var required = isWaitlist
      ? [[emailEl,'Please add your work email.'],[topicEl,'Please select what you are interested in.']]
      : [[nameEl,'Please add your full name.'],[emailEl,'Please add your work email.'],
         [companyEl,'Please add your company name.'],[topicEl,'Please select what you are interested in.'],
         [msgEl,'Please add a short message.']];
    for(var i=0;i<required.length;i++){
      if(!unicodeTrim(required[i][0].value)){
        if(required[i][0] === emailEl) showEmailError(required[i][1]);
        return fail(required[i][0], required[i][1], 'missing_field');
      }
      required[i][0].removeAttribute('aria-invalid');
    }
    var consentEl = form.querySelector('input[name=consent]');
    if(consentEl && !consentEl.checked){ var cl=consentEl.closest('label'); if(cl) cl.setAttribute('aria-invalid','true'); return fail(consentEl, 'Please tick the box so we can reply to you.', 'no_consent'); }
    /* work email only — personal/free/disposable addresses never reach a mailto */
    var problem = validateEmailField(topic);
    if(problem === 'personal'){
      return fail(emailEl, blockedMessage(topic), 'personal_email');
    }
    if(problem){
      return fail(emailEl, 'That email address doesn’t look complete — please check it and use your work email.', 'invalid_email');
    }
    var name = cleanSingle(nameEl.value);
    var company = cleanSingle(companyEl.value);
    var role = cleanSingle(roleEl.value);
    var tools = cleanSingle(toolsEl.value);
    var message = cleanBody(msgEl.value);
    if(!isWaitlist && (codePointLength(name) < 2 || !/\p{L}/u.test(name) || /https?:|www\.|@/i.test(name))){
      return fail(nameEl, 'Please add your full name.', 'invalid_name');
    }
    if(!isWaitlist && (codePointLength(company) < 2 || /https?:|www\.|@/i.test(company))){
      return fail(companyEl, 'Please add your company name.', 'invalid_company');
    }
    var team = teamEl.value;
    if(team && TEAM_SIZES.indexOf(team) === -1){
      return fail(teamEl, 'Please select your product team size.', 'invalid_team_size');
    }
    if(isWaitlist && !name) name = 'Waitlist sign-up';
    if(isWaitlist && !message) message = 'Please add me to the waitlist.';
    if(!isWaitlist && codePointLength(message) < 10){
      return fail(msgEl, 'Please add a little more detail so we can reply usefully.', 'message_too_short');
    }
    if(linkCount(message) + linkCount(tools) > 2){
      return fail(msgEl, 'Please remove the extra links — two at most — and send again.', 'too_many_links');
    }
    if(looksLikeGibberish(message) || looksLikeGibberish(name) || looksLikeGibberish(company)){
      return fail(msgEl, 'That message looks garbled — please write a sentence or two about your team.', 'gibberish');
    }
    /* minimum time-to-submit: bots submit instantly */
    if(Date.now() - renderedAt < 2500 && Object.keys(interacted).length < 4){
      return fail(null, 'Please take a moment to check your details, then send again.', 'too_fast');
    }
    var email = cleanSingle(emailEl.value);
    var subject = 'Clarimeld enquiry — ' + topic + ' — ' + company;
    var body = 'New enquiry via clarimeld.com\n' +
      '--------------------------------\n' +
      'Name: ' + name + '\n' +
      'Work email: ' + email + '\n' +
      'Company: ' + company + '\n' +
      'Role / title: ' + role + '\n' +
      'Product team size: ' + team + '\n' +
      'Interested in: ' + topic + '\n' +
      'Current tools / pain point: ' + (tools || '—') + '\n' +
      '--------------------------------\n\n' +
      message;
    lastMessage = 'To: info@clarimeld.com\nSubject: ' + subject + '\n\n' + body;
    var href = 'mailto:info@clarimeld.com?subject=' + enc(subject) + '&body=' + enc(body);
    if(form.dataset.sending==='1') return false;
    form.dataset.sending='1';
    var submitBtn=document.getElementById('contactSubmit');
    if(submitBtn){submitBtn.disabled=true;submitBtn.setAttribute('aria-disabled','true');}
    status.textContent = 'Sending…';
    var fd = new FormData();
    fd.append('name',name); fd.append('email',email); fd.append('company',company);
    fd.append('role',role); fd.append('team_size',team); fd.append('interest',topic);
    fd.append('tools',tools); fd.append('message',message); fd.append('website','');
    fd.append('consent','yes');
    fetch('/api/contact.php',{method:'POST',body:fd,headers:{'Accept':'application/json'}})
      .then(function(r){ return r.json().then(function(d){ return {ok:r.ok,msg:d.message}; }); })
      .then(function(res){
        if(res.ok){ delete form.dataset.sending; if(submitBtn){submitBtn.disabled=false;submitBtn.removeAttribute('aria-disabled');} clarimeldTrack('contact_submit_success',{topic:topic, team_size:team}); status.textContent = res.msg || 'Thank you. Your message has been sent.'; fallback.hidden = true; form.reset(); }
        else { delete form.dataset.sending; if(submitBtn){submitBtn.disabled=false;submitBtn.removeAttribute('aria-disabled');} status.textContent = (res.msg || 'The form could not send.') + ' You can also use the email options below.'; showFallback(href); }
      })
      .catch(function(){
        delete form.dataset.sending; if(submitBtn){submitBtn.disabled=false;submitBtn.removeAttribute('aria-disabled');}
        status.textContent = 'The form could not send. Use the email options below to reach info@clarimeld.com.';
        showFallback(href);
      });
  });
  /* D6: message is required except for waitlist topics; label says so */
  (function(){
    var t=document.getElementById('f-topic'), m=document.getElementById('f-msg');
    var lab=document.querySelector('label[for="f-msg"]');
    if(!t||!m||!lab) return;
    function sync(){
      var wait=t.value.indexOf('waitlist')>-1||t.value.indexOf('Suite')===0;
      lab.textContent=wait?'Message (optional for waitlist)':'Message *';
      if(wait) m.removeAttribute('required'); else m.setAttribute('required','');
    }
    t.addEventListener('change',sync); sync();
  })();
})();

/* PM OS screenshots carousel controls (source; audit PASS, keep) */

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
        var wrapped = i < 0 || i >= slides.length;
        index=(i+slides.length)%slides.length;
        track.scrollTo({left:slideLeft(index),behavior:(reduced||wrapped)?'auto':'smooth'});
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
