(function(){
"use strict";
if(!document.querySelector(".hiw2-link, .hiw2-step, [class*=hiw2]")) return;
  /* How it works §02 six moments: manual selection only - no
     autoplay, carousel or forced scroll. All six descriptions
     stay in the list; selecting a numbered link moves
     aria-current at once, but the screenshot detail, caption
     and full-size link commit together only once the new
     image has loaded - until then the previous committed
     trio stays together, dimmed under a loading pill, and
     if the load fails an explicit error fallback commits
     with the new caption/link instead of leaving a previous
     image under them. A token guards rapid selection so
     only the latest choice can commit. On narrow screens
     the figure is placed in flow directly after the
     committed moment's description (never a sticky
     overlay); on wide screens it returns to the grid
     beside the timeline. The links keep their genuine
     full-size hrefs, so without script (or with a modifier
     click) each opens that moment's original screenshot in a
     new tab. Arrow keys move between moments and select;
     Tab still walks every link. The fragment is the preview
     route, so selection never writes a hash. Unique ids/vars
     (hiw2*) so nothing cross-wires with the other viewers. */
  var hiw2Steps = [
    {cap: "Step 1 of 6 · Signal (detail)",
     src: "/assets/03-prioritized-signal.png",
     alt: "Detail from the PM OS signal for the fictional Northstar Demo workspace: “Help new customer teams reach first value in a day”, recorded as converted to a PRD, with a RICE score of 96."},
    {cap: "Step 2 of 6 · Customer evidence (detail)",
     src: "/assets/02-customer-evidence.png",
     alt: "Detail from the PM OS Evidence view for the fictional Northstar Demo workspace: linked customer quotes about admins getting stuck before inviting teammates, below the evidence filters and an unthreaded-item notice."},
    {cap: "Step 3 of 6 · Decision trace (detail)",
     src: "/assets/04-decision-trace.png",
     alt: "Detail from the PM OS decision trace for the fictional Northstar Demo workspace: the accountability thread from customer evidence and idea through discovery and the PRD to the decision “Choose an optional checklist, not a forced tour” and its release note."},
    {cap: "Step 4 of 6 · Scope (detail)",
     src: "/assets/05-scope-and-decision.png",
     alt: "Detail from the PM OS scope record for the fictional Northstar Demo workspace: scope and non-goals, the functional requirements, and risks and mitigations."},
    {cap: "Step 5 of 6 · Release note (detail)",
     src: "/assets/06-release.png",
     alt: "Detail from the PM OS release note for the fictional Northstar Demo workspace: “Guided onboarding is available to pilot workspaces”, with what changed, why it was built and what will be measured."},
    {cap: "Step 6 of 6 · Outcomes (detail)",
     src: "/assets/07-outcomes.png",
     alt: "Detail from the PM OS Outcomes and Reports view for the fictional Northstar Demo workspace: a mixed outcome with metrics achieved and one not started, and the support-request question still open."}
  ];
  var hiw2Links = Array.prototype.slice.call(
    document.querySelectorAll(".hiw2-step"));
  var hiw2Visual = document.getElementById("hiw2Visual");
  var hiw2Grid = hiw2Visual.parentNode;
  var hiw2Frame = document.getElementById("hiw2Frame");
  var hiw2Img = document.getElementById("hiw2Img");
  var hiw2Loading = document.getElementById("hiw2Loading");
  var hiw2Error = document.getElementById("hiw2Error");
  var hiw2ErrorTitle = document.getElementById("hiw2ErrorTitle");
  var hiw2CapTitle = document.getElementById("hiw2CapTitle");
  var hiw2Fullsize = document.getElementById("hiw2Fullsize");
  /* Narrow screens get the figure in flow after the
     committed moment; wide screens keep it in the grid.
     This must match the 960px CSS breakpoint above. */
  var hiw2Inline = window.matchMedia("(max-width: 960px)");
  var hiw2Idx = 0;        /* selected moment */
  var hiw2Committed = 0;  /* moment the figure actually shows */
  var hiw2Failed = false; /* committed figure is the error state */
  var hiw2Token = 0;
  var hiw2Reveal = -1;    /* keyboard target to reveal on commit */
  function hiw2Preload(i){
    var im = new Image();
    im.src = hiw2Steps[i].src;
  }
  /* Move the one figure to where the committed moment
     needs it. When a selection commits, anchorTop is the
     selected card's viewport position from just before the
     move; compensating by the exact delta keeps that card
     (and its focus ring) where the reader left it instead
     of letting the reveal shove it up under the header or
     scrolling the reader to the image. */
  function hiw2Place(anchorTop){
    var parent = hiw2Inline.matches
      ? hiw2Links[hiw2Committed].parentNode : hiw2Grid;
    if(hiw2Visual.parentNode !== parent){
      parent.appendChild(hiw2Visual);
    }
    if(anchorTop !== null && anchorTop !== undefined){
      var delta = hiw2Links[hiw2Idx].getBoundingClientRect().top -
        anchorTop;
      if(delta){
        var root = document.documentElement;
        var prev = root.style.scrollBehavior;
        root.style.scrollBehavior = "auto";
        window.scrollBy(0, delta);
        root.style.scrollBehavior = prev;
      }
    }
  }
  function hiw2Commit(i, failed){
    var step = hiw2Steps[i];
    var anchorTop = hiw2Links[i].getBoundingClientRect().top;
    hiw2Committed = i;
    hiw2Failed = failed;
    hiw2Frame.setAttribute("data-step", String(i + 1));
    hiw2CapTitle.textContent = step.cap;
    hiw2Fullsize.href = step.src;
    hiw2Loading.hidden = true;
    hiw2Frame.classList.remove("is-loading");
    hiw2Visual.removeAttribute("aria-busy");
    if(failed){
      /* Never retain the previous image: hide it and show
         the explicit fallback for this selected moment,
         with this moment's caption and full-size link. */
      hiw2Img.classList.add("is-hidden");
      hiw2Img.alt = "";
      hiw2Img.removeAttribute("src");
      hiw2ErrorTitle.textContent = "Step " + (i + 1) +
        " screenshot could not load.";
      hiw2Error.hidden = false;
    } else {
      hiw2Error.hidden = true;
      hiw2Img.classList.remove("is-hidden");
      hiw2Img.src = step.src;
      hiw2Img.alt = step.alt;
      hiw2Img.classList.remove("swap");
      void hiw2Img.offsetWidth;
      hiw2Img.classList.add("swap");
    }
    hiw2Place(anchorTop);
    hiw2RevealFocused(i);
  }
  /* Keyboard selection focuses with preventScroll, because
     the browser's own focus scroll would aim at the card's
     pre-commit position and the in-flow reveal would then
     move it. Once the figure is placed, reveal the focused
     card if it is not already fully below the sticky
     header - and only if focus is still on it, so a reader
     who has already moved on is never yanked back. */
  function hiw2RevealFocused(i){
    if(hiw2Reveal !== i) return;
    hiw2Reveal = -1;
    if(document.activeElement !== hiw2Links[i]) return;
    var rect = hiw2Links[i].getBoundingClientRect();
    var delta = 0;
    if(rect.top < 88 || rect.height > window.innerHeight - 88){
      delta = rect.top - 88;
    } else if(rect.bottom > window.innerHeight){
      delta = rect.bottom - window.innerHeight + 16;
    }
    if(delta){
      var reduced = window.matchMedia(
        "(prefers-reduced-motion: reduce)").matches;
      window.scrollBy({top: delta, left: 0,
        behavior: reduced ? "auto" : "smooth"});
    }
  }
  function hiw2Select(i, reveal){
    hiw2Idx = Math.max(0, Math.min(hiw2Steps.length - 1, i));
    var step = hiw2Steps[hiw2Idx];
    var idx = hiw2Idx;
    hiw2Reveal = reveal ? idx : -1;
    hiw2Links.forEach(function(link, t){
      var active = t === idx;
      link.classList.toggle("is-active", active);
      if(active){ link.setAttribute("aria-current", "true"); }
      else { link.removeAttribute("aria-current"); }
    });
    var token = ++hiw2Token;
    if(idx === hiw2Committed && !hiw2Failed){
      /* Already showing this moment: cancel any pending
         load and make sure the figure is placed for it. */
      hiw2Loading.hidden = true;
      hiw2Frame.classList.remove("is-loading");
      hiw2Visual.removeAttribute("aria-busy");
      hiw2Place(hiw2Links[idx].getBoundingClientRect().top);
      hiw2RevealFocused(idx);
      return;
    }
    /* Caption, link and image stay as the previous
       committed trio while loading - only the loading
       pill names the incoming step. */
    hiw2Loading.textContent = "Loading step " + (idx + 1) +
      " screen…";
    hiw2Loading.hidden = false;
    hiw2Frame.classList.add("is-loading");
    hiw2Visual.setAttribute("aria-busy", "true");
    var pre = new Image();
    pre.onload = function(){
      var paint = function(){
        if(token !== hiw2Token) return;
        hiw2Commit(idx, false);
      };
      if(pre.decode){ pre.decode().then(paint, paint); }
      else { paint(); }
    };
    pre.onerror = function(){
      if(token !== hiw2Token) return;
      hiw2Commit(idx, true);
    };
    pre.src = step.src;
  }
  /* The initially rendered step-1 image can fail before
     any selection (or while lazy-loading): show the same
     explicit fallback rather than a broken frame. Guarded
     so it cannot overwrite a pending or committed state. */
  hiw2Img.addEventListener("error", function(){
    if(hiw2Failed || !hiw2Loading.hidden) return;
    hiw2Commit(hiw2Committed, true);
  });
  if(hiw2Img.complete && hiw2Img.naturalWidth === 0 &&
     hiw2Img.getAttribute("src")){
    hiw2Commit(0, true);
  }
  /* Crossing the narrow/wide breakpoint (rotation, resize)
     re-places the figure for the committed moment. */
  if(hiw2Inline.addEventListener){
    hiw2Inline.addEventListener("change", function(){
      hiw2Place(null);
    });
  } else if(hiw2Inline.addListener){
    hiw2Inline.addListener(function(){ hiw2Place(null); });
  }
  hiw2Place(null);
  hiw2Links.forEach(function(link, t){
    link.addEventListener("click", function(e){
      if(e.button !== 0 || e.metaKey || e.ctrlKey ||
         e.shiftKey || e.altKey){ return; }
      e.preventDefault();
      hiw2Select(t);
    });
    link.addEventListener("pointerenter", function(){
      hiw2Preload(t);
    });
    link.addEventListener("focus", function(){
      hiw2Preload(t);
    });
    link.addEventListener("keydown", function(e){
      var target = null;
      if(e.key === "ArrowDown" || e.key === "ArrowRight"){
        target = (t + 1) % hiw2Links.length;
      } else if(e.key === "ArrowUp" || e.key === "ArrowLeft"){
        target = (t - 1 + hiw2Links.length) % hiw2Links.length;
      } else if(e.key === "Home"){ target = 0; }
      else if(e.key === "End"){ target = hiw2Links.length - 1; }
      if(target !== null){
        e.preventDefault();
        hiw2Links[target].focus({preventScroll: true});
        hiw2Select(target, true);
      }
    });
  });
})();
