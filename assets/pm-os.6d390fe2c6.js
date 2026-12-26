(function(){
"use strict";
if(!document.querySelector(".pmos7-tab")) return;
  /* PM OS §07 five-step demonstration: manual selection only — no
     autoplay, carousel or swipe. One displayed screen; selecting a
     step swaps image, alt, caption, counter and the zoom target
     together. Tabs follow the APG pattern (roving tabindex,
     Arrow keys move and select, Home/End jump to first/last);
     Previous/Next step sequentially and disable at the ends,
     handing focus to the other control rather than dropping it
     when the clicked control disables itself. Unique ids/vars
     (pmos7*) so nothing cross-wires with Home or §01–§06. */
  var pmos7Steps = [
    {name: "Capture evidence", src: "/assets/02-customer-evidence.png",
     alt: "PM OS Evidence view for the fictional Northstar Demo workspace: linked customer quotes about admins getting stuck before inviting teammates, beside a sentiment distribution and top themes including activation and SSO.",
     cap: "The customer evidence screen: linked quotes about admins getting stuck before inviting teammates, with sentiment and top themes. Fictional Northstar example."},
    {name: "Compare and decide", src: "/assets/04-decision-trace.png",
     alt: "PM OS decision trace for the fictional Northstar Demo workspace: an accountability thread linking the customer evidence and idea through discovery and the PRD to the decision “Choose an optional checklist, not a forced tour” and its release note.",
     cap: "The decision trace: the accountability thread from evidence and idea through discovery and the PRD to the chosen option — an optional checklist, not a forced tour — with its rationale. Fictional Northstar example."},
    {name: "Agree scope", src: "/assets/05-scope-and-decision.png",
     alt: "PM OS scope and decision detail for the fictional Northstar Demo workspace: target users, scope and non-goals, functional requirements and risks, beside the decided panel “Choose an optional checklist, not a forced tour” with its rationale.",
     cap: "The scope and decision screen: target users, what is included and excluded, functional requirements and risks, beside the decided option and its rationale. Fictional Northstar example."},
    {name: "Record release", src: "/assets/06-release.png",
     alt: "PM OS release note for the fictional Northstar Demo workspace: the published note “Guided onboarding is available to pilot workspaces” with what changed (an optional setup checklist with resumable, permission-aware next steps), why it was built, and what will be measured, above an announcement pack and launch checklist.",
     cap: "The release note: guided onboarding available to pilot workspaces, what changed, why it was built and what will be measured, with the announcement pack and launch checklist. Fictional Northstar example."},
    {name: "Review outcome", src: "/assets/08-target-vs-result.png",
     alt: "PM OS outcome metrics for the fictional Northstar Demo workspace: each fictional metric shows its target beside the observed actual, with a self-reported mixed status, and the onboarding support-request metric still not started — actual pending, awaiting the next measurement window, no result claimed.",
     cap: "The outcome metrics screen: each fictional metric's target beside its observed actual, with a mixed status — and the onboarding support-request metric still Pending, awaiting its measurement window. Whether onboarding has improved is not yet known. Fictional Northstar example."}
  ];
  var pmos7Idx = 0;
  var pmos7Tabs = Array.prototype.slice.call(
    document.querySelectorAll(".pmos7-tab"));
  var pmos7Panel = document.getElementById("pmos7Panel");
  var pmos7Img = document.getElementById("pmos7Img");
  var pmos7Loading = document.getElementById("pmos7Loading");
  var pmos7CapTitle = document.getElementById("pmos7CapTitle");
  var pmos7CapText = document.getElementById("pmos7CapText");
  var pmos7Counter = document.getElementById("pmos7Counter");
  var pmos7Prev = document.getElementById("pmos7Prev");
  var pmos7Next = document.getElementById("pmos7Next");
  var pmos7Token = 0;

  function pmos7Select(i){
    pmos7Idx = Math.max(0, Math.min(pmos7Steps.length - 1, i));
    var step = pmos7Steps[pmos7Idx];
    pmos7Tabs.forEach(function(tab, t){
      var active = t === pmos7Idx;
      tab.setAttribute("aria-selected", String(active));
      tab.tabIndex = active ? 0 : -1;
    });
    pmos7Panel.setAttribute("aria-labelledby", "pmos7-tab-" + pmos7Idx);
    pmos7CapTitle.textContent =
      "Step " + (pmos7Idx + 1) + " · " + step.name;
    pmos7CapText.textContent = step.cap;
    pmos7Counter.textContent =
      "Step " + (pmos7Idx + 1) + " of " + pmos7Steps.length;
    pmos7Prev.disabled = pmos7Idx === 0;
    pmos7Next.disabled = pmos7Idx === pmos7Steps.length - 1;
    var token = ++pmos7Token;
    if(pmos7Img.getAttribute("src") !== step.src){
      pmos7Loading.hidden = false;
      var pre = new Image();
      pre.onload = function(){
        var paint = function(){
          if(token !== pmos7Token) return;
          pmos7Img.src = step.src;
          pmos7Img.alt = step.alt;
          pmos7Loading.hidden = true;
          pmos7Img.classList.remove("swap");
          void pmos7Img.offsetWidth;
          pmos7Img.classList.add("swap");
        };
        if(pre.decode){ pre.decode().then(paint, paint); }
        else { paint(); }
      };
      pre.onerror = function(){
        if(token !== pmos7Token) return;
        pmos7Loading.hidden = true;
      };
      pre.src = step.src;
    } else {
      pmos7Img.alt = step.alt;
      pmos7Loading.hidden = true;
    }
  }
  pmos7Tabs.forEach(function(tab, t){
    tab.addEventListener("click", function(){ pmos7Select(t); });
    tab.addEventListener("keydown", function(e){
      var target = null;
      if(e.key === "ArrowRight" || e.key === "ArrowDown"){
        target = (t + 1) % pmos7Tabs.length;
      } else if(e.key === "ArrowLeft" || e.key === "ArrowUp"){
        target = (t - 1 + pmos7Tabs.length) % pmos7Tabs.length;
      } else if(e.key === "Home"){ target = 0; }
      else if(e.key === "End"){ target = pmos7Tabs.length - 1; }
      if(target !== null){
        e.preventDefault();
        pmos7Select(target);
        pmos7Tabs[target].focus();
      }
    });
  });
  pmos7Prev.addEventListener("click", function(){
    pmos7Select(pmos7Idx - 1);
    if(pmos7Prev.disabled) pmos7Next.focus();
  });
  pmos7Next.addEventListener("click", function(){
    pmos7Select(pmos7Idx + 1);
    if(pmos7Next.disabled) pmos7Prev.focus();
  });

  /* §07 CTA: scroll the demonstration into view and land focus on
     the selected step, without writing a fragment — the fragment
     is the preview route, so an anchor would switch to Home.
     Motion follows the visitor's reduced-motion setting. */
  document.getElementById("pmos7Cta").addEventListener("click", function(){
    var demo = document.getElementById("pmos7Demo");
    var reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)").matches;
    demo.scrollIntoView({
      behavior: reduced ? "instant" : "smooth", block: "start"});
    pmos7Tabs[pmos7Idx].focus({preventScroll: true});
  });

  /* §07 zoom: native dialog showing the selected step's original
     frame; Escape closes and focus returns to the Zoom button. */
  var pmos7Dialog = document.getElementById("pmos7Zoom");
  var pmos7ZoomBtn = document.getElementById("pmos7ZoomBtn");
  var pmos7ZoomClose = document.getElementById("pmos7ZoomClose");
  var pmos7ZoomImg = document.getElementById("pmos7ZoomImg");
  var pmos7ZoomName = document.getElementById("pmos7ZoomName");
  var pmos7ZoomScroll = document.getElementById("pmos7ZoomScroll");
  pmos7ZoomBtn.addEventListener("click", function(){
    var step = pmos7Steps[pmos7Idx];
    pmos7ZoomImg.src = step.src;
    pmos7ZoomImg.alt = step.alt;
    pmos7ZoomName.textContent =
      "Step " + (pmos7Idx + 1) + " · " + step.name;
    pmos7ZoomScroll.setAttribute("aria-label",
      "Full PM OS demonstration screen, step " + (pmos7Idx + 1) +
      " " + step.name + ", scrollable");
    if(typeof pmos7Dialog.showModal === "function"){
      pmos7Dialog.showModal();
    } else { pmos7Dialog.setAttribute("open", ""); }
    pmos7ZoomClose.focus();
  });
  pmos7ZoomClose.addEventListener("click", function(){
    pmos7Dialog.close();
  });
  pmos7Dialog.addEventListener("click", function(e){
    if(e.target === pmos7Dialog) pmos7Dialog.close();
  });
  pmos7Dialog.addEventListener("close", function(){
    pmos7ZoomBtn.focus();
  });


if(typeof pmos7Select==="function") pmos7Select(0);
})();
