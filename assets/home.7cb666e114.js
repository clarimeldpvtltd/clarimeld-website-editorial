(function(){
"use strict";
  /* Zoom viewer: native dialog, Escape handled by the platform,
     focus returns to the Zoom button on close. */
  var dialog = document.getElementById("zoomDialog");
  var zoomBtn = document.getElementById("zoomBtn");
  zoomBtn.addEventListener("click", function(){
    if(typeof dialog.showModal === "function"){ dialog.showModal(); }
    else { dialog.setAttribute("open",""); }
    document.getElementById("zoomClose").focus();
  });
  document.getElementById("zoomClose").addEventListener("click", function(){ dialog.close(); });
  dialog.addEventListener("close", function(){ zoomBtn.focus(); });
  dialog.addEventListener("click", function(e){
    if(e.target === dialog) dialog.close();
  });

  /* §02 entrance: armed only with JS + motion allowed, revealed once
     when the section enters view. No JS or reduced motion = static. */
  var problem = document.getElementById("problem");
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  if(problem && "IntersectionObserver" in window && !reduceMotion.matches){
    problem.classList.add("will-animate");
    var observer = new IntersectionObserver(function(entries){
      entries.forEach(function(entry){
        if(entry.isIntersecting){
          problem.classList.add("inview");
          observer.disconnect();
        }
      });
    }, {threshold: 0, rootMargin: "0px 0px -10% 0px"});
    observer.observe(problem);
  }

  /* §04 entrance: same restrained pattern as §02 — armed only with
     JS + motion allowed, revealed once, static otherwise. */
  var platform = document.getElementById("platform");
  if(platform && "IntersectionObserver" in window && !reduceMotion.matches){
    platform.classList.add("will-animate");
    var platformObserver = new IntersectionObserver(function(entries){
      entries.forEach(function(entry){
        if(entry.isIntersecting){
          platform.classList.add("inview");
          platformObserver.disconnect();
        }
      });
    }, {threshold: 0, rootMargin: "0px 0px -8% 0px"});
    platformObserver.observe(platform);
  }

  /* §05 entrance: same restrained pattern — armed only with
     JS + motion allowed, revealed once, static otherwise. */
  var solutions = document.getElementById("solutions");
  if(solutions && "IntersectionObserver" in window && !reduceMotion.matches){
    solutions.classList.add("will-animate");
    var solutionsObserver = new IntersectionObserver(function(entries){
      entries.forEach(function(entry){
        if(entry.isIntersecting){
          solutions.classList.add("inview");
          solutionsObserver.disconnect();
        }
      });
    }, {threshold: 0, rootMargin: "0px 0px -8% 0px"});
    solutionsObserver.observe(solutions);
  }

  /* §06 entrance: same restrained pattern — armed only with
     JS + motion allowed, revealed once, static otherwise. */
  var demo = document.getElementById("demo");
  if(demo && "IntersectionObserver" in window && !reduceMotion.matches){
    demo.classList.add("will-animate");
    var demoObserver = new IntersectionObserver(function(entries){
      entries.forEach(function(entry){
        if(entry.isIntersecting){
          demo.classList.add("inview");
          demoObserver.disconnect();
        }
      });
    }, {threshold: 0, rootMargin: "0px 0px -8% 0px"});
    demoObserver.observe(demo);
  }

  /* §07 entrance: same restrained pattern — armed only with
     JS + motion allowed, revealed once, static otherwise. */
  var resources = document.getElementById("resources");
  if(resources && "IntersectionObserver" in window && !reduceMotion.matches){
    resources.classList.add("will-animate");
    var resourcesObserver = new IntersectionObserver(function(entries){
      entries.forEach(function(entry){
        if(entry.isIntersecting){
          resources.classList.add("inview");
          resourcesObserver.disconnect();
        }
      });
    }, {threshold: 0, rootMargin: "0px 0px -8% 0px"});
    resourcesObserver.observe(resources);
  }

  /* §08 entrance: same restrained pattern — armed only with
     JS + motion allowed, revealed once, static otherwise. The
     disclosures themselves are native and need no script. */
  var faq = document.getElementById("faq");
  if(faq && "IntersectionObserver" in window && !reduceMotion.matches){
    faq.classList.add("will-animate");
    var faqObserver = new IntersectionObserver(function(entries){
      entries.forEach(function(entry){
        if(entry.isIntersecting){
          faq.classList.add("inview");
          faqObserver.disconnect();
        }
      });
    }, {threshold: 0, rootMargin: "0px 0px -8% 0px"});
    faqObserver.observe(faq);
  }

  /* §03 showcase: manual stage/screen selection only — no autoplay.
     Screens follow the story order: daily view, signals & evidence,
     decision & scope, release & outcomes, then traceability. */
  var STAGES = ["Daily view","Signals & evidence","Decision & scope","Release & outcomes","Traceability"];
  var SCREENS = [
    {stage:0, pill:"Dashboard", title:"Start the day knowing what needs attention",
     benefit:"See product priorities, progress and risk in one place.",
     src:"/assets/01-dashboard.png",
     alt:"PM OS dashboard for the fictional Northstar Demo workspace, showing the accountability thread from customer demand to loop closed, an at-risk open loop and OKR attainment."},
    {stage:1, pill:"Customer evidence", title:"Hear the customer before you commit",
     benefit:"Collect customer feedback and supporting evidence before deciding.",
     src:"/assets/02-customer-evidence.png",
     alt:"PM OS evidence screen listing fictional customer quotes about admin setup, with sentiment distribution and top themes."},
    {stage:1, pill:"Prioritized signal", title:"Compare needs, not volume",
     benefit:"Prioritize the customer problem by reach, impact, confidence and effort.",
     src:"/assets/03-prioritized-signal.png",
     alt:"PM OS signal screen, “Help new customer teams reach first value in a day”, with a RICE score built from reach, impact, confidence and effort."},
    {stage:2, pill:"Scope & decision", title:"Agree the commitment, keep the reasoning",
     benefit:"See the chosen scope and the reasoning behind it.",
     src:"/assets/05-scope-and-decision.png",
     alt:"PM OS decision screen showing scope and non-goals, functional requirements, risks, and the decided option: an optional checklist, not a forced tour, with its rationale."},
    {stage:3, pill:"Release", title:"Ship with the purpose attached",
     benefit:"Connect the release to approved scope and describe what changed and why.",
     src:"/assets/06-release.png",
     alt:"PM OS release screen for guided onboarding, describing what changed, why it was built and what will be measured."},
    {stage:3, pill:"Outcomes", title:"Review the result, including what is still open",
     benefit:"Track release outcomes and see what remains open.",
     src:"/assets/07-outcomes.png",
     alt:"PM OS outcomes and reports screen showing validated and mixed releases, achieved metrics and one metric not yet measured."},
    {stage:3, pill:"Target vs result", title:"Measure honestly — pending stays pending",
     benefit:"Compare the target and observed fictional result, including a metric still awaiting measurement.",
     src:"/assets/08-target-vs-result.png",
     alt:"PM OS outcome metrics screen comparing target and actual for fictional metrics, with one support-request metric still pending measurement."},
    {stage:4, pill:"Decision trace", title:"Trace any outcome back to its source",
     benefit:"Follow a single customer signal through the evidence, decision, requirements and release.",
     src:"/assets/04-decision-trace.png",
     alt:"PM OS traceability view listing the connected evidence, idea, discovery, PRD, decision and release note behind the onboarding change."}
  ];
  var screenIdx = 0;
  var tabs = Array.prototype.slice.call(document.querySelectorAll(".stage-tab"));
  var screenPanel = document.getElementById("screenPanel");
  var pillsBox = document.getElementById("screenPills");
  var screenImg = document.getElementById("screenImg");
  var screenLoading = document.getElementById("screenLoading");
  var capStage = document.getElementById("capStage");
  var capTitle = document.getElementById("capTitle");
  var capBenefit = document.getElementById("capBenefit");
  var counter = document.getElementById("screenCounter");
  var prevBtn = document.getElementById("screenPrev");
  var nextBtn = document.getElementById("screenNext");
  var zoomBtn2 = document.getElementById("screenZoom");
  var loadToken = 0;

  function stageScreens(stage){
    return SCREENS.map(function(sc,i){return {sc:sc,i:i};})
      .filter(function(x){return x.sc.stage === stage;});
  }
  function renderPills(){
    var stage = SCREENS[screenIdx].stage;
    var group = stageScreens(stage);
    pillsBox.innerHTML = "";
    if(group.length < 2){ pillsBox.hidden = true; return; }
    pillsBox.hidden = false;
    var label = document.createElement("span");
    label.className = "pills-label";
    label.textContent = "In this stage:";
    pillsBox.appendChild(label);
    group.forEach(function(x){
      var b = document.createElement("button");
      b.type = "button";
      b.className = "screen-pill";
      b.textContent = x.sc.pill;
      b.setAttribute("aria-pressed", String(x.i === screenIdx));
      b.addEventListener("click", function(){ showScreen(x.i); });
      pillsBox.appendChild(b);
    });
  }
  function preloadNeighbours(){
    [screenIdx - 1, screenIdx + 1].forEach(function(i){
      if(i >= 0 && i < SCREENS.length){ var im = new Image(); im.src = SCREENS[i].src; }
    });
  }
  function showScreen(i){
    screenIdx = Math.max(0, Math.min(SCREENS.length - 1, i));
    var sc = SCREENS[screenIdx];
    tabs.forEach(function(tab, t){
      var active = t === sc.stage;
      tab.setAttribute("aria-selected", String(active));
      tab.tabIndex = active ? 0 : -1;
    });
    screenPanel.setAttribute("aria-labelledby", "stage-tab-" + sc.stage);
    capStage.textContent = "0" + (sc.stage + 1) + " · " + STAGES[sc.stage];
    capTitle.textContent = sc.title;
    capBenefit.textContent = sc.benefit;
    counter.textContent = "Screen " + (screenIdx + 1) + " of " + SCREENS.length;
    prevBtn.disabled = screenIdx === 0;
    nextBtn.disabled = screenIdx === SCREENS.length - 1;
    renderPills();
    var token = ++loadToken;
    if(screenImg.getAttribute("src") !== sc.src){
      screenLoading.hidden = false;
      var pre = new Image();
      pre.onload = function(){
        var paint = function(){
          if(token !== loadToken) return;
          screenImg.src = sc.src;
          screenImg.alt = sc.alt;
          screenLoading.hidden = true;
          screenImg.classList.remove("swap");
          void screenImg.offsetWidth;
          screenImg.classList.add("swap");
          preloadNeighbours();
        };
        if(pre.decode){ pre.decode().then(paint, paint); }
        else { paint(); }
      };
      pre.onerror = function(){
        if(token !== loadToken) return;
        screenLoading.hidden = true;
      };
      pre.src = sc.src;
    } else {
      screenImg.alt = sc.alt;
      preloadNeighbours();
    }
    syncZoom();
  }
  tabs.forEach(function(tab, t){
    tab.addEventListener("click", function(){
      showScreen(stageScreens(t)[0].i);
    });
    tab.addEventListener("keydown", function(e){
      var target = null;
      if(e.key === "ArrowRight") target = (t + 1) % tabs.length;
      else if(e.key === "ArrowLeft") target = (t - 1 + tabs.length) % tabs.length;
      else if(e.key === "Home") target = 0;
      else if(e.key === "End") target = tabs.length - 1;
      if(target !== null){
        e.preventDefault();
        showScreen(stageScreens(target)[0].i);
        tabs[target].focus();
      }
    });
  });
  prevBtn.addEventListener("click", function(){ showScreen(screenIdx - 1); });
  nextBtn.addEventListener("click", function(){ showScreen(screenIdx + 1); });

  /* Showcase zoom: native dialog, arrow keys step screens,
     Escape closes and focus returns to the Zoom button. */
  var zoom2 = document.getElementById("showcaseZoom");
  var zoom2Img = document.getElementById("showcaseZoomImg");
  var zoom2Name = document.getElementById("showcaseZoomName");
  var zoom2Counter = document.getElementById("showcaseZoomCounter");
  var zoom2Prev = document.getElementById("showcaseZoomPrev");
  var zoom2Next = document.getElementById("showcaseZoomNext");
  function syncZoom(){
    var sc = SCREENS[screenIdx];
    zoom2Name.textContent = STAGES[sc.stage] + " · " + sc.pill;
    zoom2Counter.textContent = "Screen " + (screenIdx + 1) + " of " + SCREENS.length;
    zoom2Prev.disabled = screenIdx === 0;
    zoom2Next.disabled = screenIdx === SCREENS.length - 1;
    if(zoom2.open){
      zoom2Img.src = sc.src;
      zoom2Img.alt = sc.alt;
    }
  }
  zoomBtn2.addEventListener("click", function(){
    var sc = SCREENS[screenIdx];
    zoom2Img.src = sc.src;
    zoom2Img.alt = sc.alt;
    syncZoom();
    if(typeof zoom2.showModal === "function"){ zoom2.showModal(); }
    else { zoom2.setAttribute("open",""); }
    document.getElementById("showcaseZoomClose").focus();
  });
  document.getElementById("showcaseZoomClose").addEventListener("click", function(){ zoom2.close(); });
  zoom2Prev.addEventListener("click", function(){ showScreen(screenIdx - 1); });
  zoom2Next.addEventListener("click", function(){ showScreen(screenIdx + 1); });
  zoom2.addEventListener("keydown", function(e){
    if(e.key === "ArrowRight" && screenIdx < SCREENS.length - 1){
      e.preventDefault(); showScreen(screenIdx + 1);
    } else if(e.key === "ArrowLeft" && screenIdx > 0){
      e.preventDefault(); showScreen(screenIdx - 1);
    }
  });
  zoom2.addEventListener("close", function(){ zoomBtn2.focus(); });
  zoom2.addEventListener("click", function(e){
    if(e.target === zoom2) zoom2.close();
  });
  showScreen(0);
})();
