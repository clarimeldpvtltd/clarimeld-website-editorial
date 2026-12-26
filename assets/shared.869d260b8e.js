/* Shared: disclosure nav, mobile menu, consent banner (from accepted
   preview script, verbatim portion), skip link, in-page anchors,
   aria-current, generic zoom dialogs, download-failure help. */
(function(){
"use strict";
  /* Desktop disclosure navigation: native links reached with Tab.
     ArrowDown/ArrowUp on a button opens it and moves into the links
     (first/last respectively); Escape closes and returns focus to
     the button. The focus move is deliberately synchronous — no
     timer or animation frame — so it can never land after a close,
     a rapid switch to another disclosure, or a Tab elsewhere; the
     .menu visibility timing in the stylesheet is what makes the
     links focusable in that same moment. */
  var items = Array.prototype.slice.call(document.querySelectorAll("[data-menu]"));
  /* One sync for class, aria-expanded and inert, so they can never
     drift: a closed menu's links leave the tab order and the
     accessibility tree immediately, even though the panel is still
     fading out visually — otherwise a fast Escape-then-Tab lands
     inside the closing menu and focus evaporates when the fade
     ends. Opening clears inert in the same synchronous moment the
     ArrowDown/ArrowUp handler focuses the first/last link. */
  function syncMenu(item, open){
    item.classList.toggle("open", open);
    item.querySelector(".nav-btn").setAttribute("aria-expanded", String(open));
    item.querySelector(".menu").inert = !open;
  }
  function closeAll(except){
    items.forEach(function(item){
      if(item !== except) syncMenu(item, false);
    });
  }
  items.forEach(function(item){
    var btn = item.querySelector(".nav-btn");
    var links = Array.prototype.slice.call(item.querySelectorAll(".menu a"));
    syncMenu(item, item.classList.contains("open"));
    function setOpen(open){
      if(open) closeAll(item);
      syncMenu(item, open);
    }
    btn.addEventListener("click", function(){
      setOpen(!item.classList.contains("open"));
    });
    btn.addEventListener("keydown", function(e){
      if(e.key === "ArrowDown" || e.key === "ArrowUp"){
        e.preventDefault();
        /* Stop the same keydown reaching the item handler below:
           it would see the link just focused and advance one
           further, landing on the second/last-but-one link. */
        e.stopPropagation();
        setOpen(true);
        links[e.key === "ArrowDown" ? 0 : links.length - 1].focus();
      }
    });
    item.addEventListener("keydown", function(e){
      if(e.key === "Escape" && item.classList.contains("open")){
        setOpen(false);
        btn.focus();
      } else if((e.key === "ArrowDown" || e.key === "ArrowUp") &&
                links.indexOf(document.activeElement) !== -1){
        e.preventDefault();
        var i = links.indexOf(document.activeElement);
        var next = e.key === "ArrowDown"
          ? Math.min(i + 1, links.length - 1)
          : Math.max(i - 1, 0);
        links[next].focus();
      }
    });
    item.addEventListener("focusout", function(e){
      if(!item.contains(e.relatedTarget)) syncMenu(item, false);
    });
  });
  document.addEventListener("click", function(e){
    if(!e.target.closest("[data-menu]")) closeAll(null);
  });

  /* Mobile menu. The identifiers here are deliberately menu-prefixed
     and must stay unique: this whole script is one IIFE scope, so a
     generic name (the old `var panel`) is silently overwritten by any
     later same-named declaration — the §03 showcase's `var panel`
     replaced this panel reference at load, leaving the toggle
     flipping aria-expanded/aria-label while toggling .open on the
     showcase viewer and the real panel display:none at every width. */
  var menuToggle = document.getElementById("menuToggle");
  var menuPanel = document.getElementById("mobilePanel");
  function menuIsOpen(){
    return menuPanel.classList.contains("open");
  }
  function setMobileMenu(open){
    var wasOpen = menuIsOpen();
    menuPanel.classList.toggle("open", open);
    menuToggle.setAttribute("aria-expanded", String(open));
    menuToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    /* Closing must never strand focus on a control that is about
       to hide. If focus was on a panel link it returns to the
       toggle; when the close came from crossing to the desktop
       layout (resize past 1020px) the toggle itself is hidden,
       so focus lands on the brand link, the first visible header
       control, and Tab continues into the desktop navigation.
       Focus anywhere else (route changes focus the incoming
       main straight after closing) is left alone, and a close
       that was already closed changes nothing. */
    if(wasOpen && !open){
      var ae = document.activeElement;
      var toggleVisible = menuToggle.getClientRects().length > 0;
      if(ae && menuPanel.contains(ae)){
        if(toggleVisible){ menuToggle.focus(); }
        else {
          var brandLink = document.querySelector(".brand");
          if(brandLink) brandLink.focus();
        }
      } else if(ae === menuToggle && !toggleVisible){
        var brand = document.querySelector(".brand");
        if(brand) brand.focus();
      }
    }
  }
  /* One shared close for every path that dismisses the menu —
     toggle, Escape, resize and the preview router's closeMenus()
     — so class, aria-expanded/aria-label and focus can never
     drift apart between callers. */
  window.ClarimeldMobileMenu = {
    close: function(){ setMobileMenu(false); }
  };
  menuToggle.addEventListener("click", function(){
    setMobileMenu(!menuIsOpen());
  });
  /* Focus boundary while the menu is open. The panel is a
     full-height overlay under the sticky header, so Tab must
     cycle within the visible toggle and the panel links instead
     of escaping to page controls hidden behind it: Tab on the
     last link wraps to the toggle, Shift+Tab on the toggle wraps
     to the last link, and the steps in between keep their
     natural order (toggle, then the links in DOM order). If
     focus is somehow outside the cycle while the menu is open
     (a click on the page behind the panel), the next Tab pulls
     it back to the start of the cycle, Shift+Tab to the end.
     Escape anywhere while the menu is open closes it and
     restores focus to the toggle — including from outside the
     panel, where it previously did nothing. Nothing is trapped
     or intercepted while the menu is closed. A modal zoom dialog
     keeps its own platform focus handling and Escape, and the
     consent banner and desktop disclosures keep their own
     Escape, so those targets are left to their handlers. */
  document.addEventListener("keydown", function(e){
    if(!menuIsOpen() || e.ctrlKey || e.metaKey || e.altKey) return;
    if(document.querySelector("dialog[open]")) return;
    if(e.key === "Escape"){
      var target = e.target;
      if(target && target.closest &&
         target.closest("#consent, [data-menu]")) return;
      e.preventDefault();
      setMobileMenu(false);
      menuToggle.focus();
    } else if(e.key === "Tab"){
      var links = menuPanel.querySelectorAll("a[href]");
      if(!links.length) return;
      /* The first link needs no handling: the toggle precedes
         the panel in the DOM, so Tab from the toggle lands on
         it naturally, and Shift+Tab from it returns to the
         toggle. Only the two wrap points are intercepted. */
      var last = links[links.length - 1];
      var ae = document.activeElement;
      if(e.shiftKey){
        if(ae === menuToggle || !menuPanel.contains(ae)){
          e.preventDefault();
          last.focus();
        }
      } else if(ae === last ||
                (ae !== menuToggle && !menuPanel.contains(ae))){
        e.preventDefault();
        menuToggle.focus();
      }
    }
  });
  window.addEventListener("resize", function(){
    if(window.innerWidth > 1020) setMobileMenu(false);
    closeAll(null);
  });

  /* Consent banner: equal prominence, nothing set before a choice.
     The gate in <head> has already read any stored choice and set
     data-consent-banner, so a returning visitor never sees the
     banner; here we only sync the hidden property and wire the
     controls. A first visit (or a missing/invalid/unreadable
     stored value) shows the banner automatically with analytics
     denied, without stealing focus. Choosing persists through
     ClarimeldConsent.setChoice, which updates the consent state
     immediately — a Decline after an earlier Accept is a
     withdrawal and takes effect in the same moment, before the
     banner hides. The footer's Analytics preferences control
     always reopens the banner: body padding returns via the
     stylesheet so the fixed banner never covers the footer,
     focus moves to Decline, and choosing (or pressing Escape to
     keep the existing choice) returns focus to that control.
     The banner is non-modal: Tab moves through it and out again,
     nothing is trapped. If a choice could not be saved safely
     (the gate reports persisted:false), the banner instead stays
     open with a plain notice saying so — including, when an
     earlier acceptance could neither be overwritten nor
     removed, that it may be restored on reload — and Escape
     closes it keeping the in-memory choice; choosing again
     retries the save. */
  var consent = document.getElementById("consent");
  var consentStatus = document.getElementById("consentStatus");
  var analyticsPrefs = document.getElementById("analyticsPrefs");
  var consentReopened = false;
  function showConsent(){
    consent.hidden = false;
    document.documentElement.setAttribute("data-consent-banner", "visible");
  }
  function hideConsent(){
    consent.hidden = true;
    document.documentElement.setAttribute("data-consent-banner", "hidden");
  }
  function clearConsentStatus(){
    consentStatus.hidden = true;
    consentStatus.textContent = "";
  }
  if(window.ClarimeldConsent.getChoice()){ hideConsent(); }
  else { showConsent(); }
  function choose(next){
    var wasReopened = consentReopened;
    var state = window.ClarimeldConsent.setChoice(next,
      wasReopened ? "preferences" : "initial-choice");
    if(state.persistenceError && !state.persisted){
      /* Not saved safely: keep the banner open and say exactly
         what a reload will do, rather than hiding as if the
         choice had been stored. Focus stays on the button just
         used, so choosing again retries and Escape closes. */
      consentStatus.textContent =
        state.persistenceError === "withdrawal-marker-persisted"
          ? "Analytics are off now and will stay off: this " +
            "browser would not remove your earlier choice, so " +
            "a denial marker was saved instead and you will be " +
            "asked again next time. Press Escape to close."
          : state.persistenceError === "withdrawal-not-persisted"
          ? "Analytics are off now, but this browser would not " +
            "save or remove your earlier choice, so it may be " +
            "restored when this page reloads. Please choose " +
            "Decline again, or clear this site's stored data. " +
            "Press Escape to close."
          : state.persistenceError === "write-failed-prior-removed"
            ? "Analytics are off now. This browser could not " +
              "save that choice, so your earlier saved choice " +
              "was removed and you will be asked again next " +
              "time. Press Escape to close."
            : "Your choice applies on this page, but this " +
              "browser could not save it safely, so it may not " +
              "apply when this page reloads. Press Escape to close.";
      consentStatus.hidden = false;
      showConsent();
      return;
    }
    consentReopened = false;
    clearConsentStatus();
    hideConsent();
    if(wasReopened && analyticsPrefs) analyticsPrefs.focus();
  }
  document.getElementById("consentAccept").addEventListener("click", function(){
    choose("accepted");
  });
  document.getElementById("consentDecline").addEventListener("click", function(){
    choose("declined");
  });
  if(analyticsPrefs){
    analyticsPrefs.addEventListener("click", function(){
      consentReopened = true;
      clearConsentStatus();
      showConsent();
      document.getElementById("consentDecline").focus();
    });
  }
  /* Escape closes a reopened banner without changing the stored
     choice, and likewise closes the save-failure notice keeping
     the in-memory choice. On a first visit with no choice made
     there is nothing to keep, so Escape does nothing and the
     banner stays until Accept or Decline is chosen. */
  consent.addEventListener("keydown", function(e){
    if(e.key === "Escape" &&
       (consentReopened || !consentStatus.hidden) &&
       window.ClarimeldConsent.getChoice()){
      consentReopened = false;
      clearConsentStatus();
      hideConsent();
      if(analyticsPrefs) analyticsPrefs.focus();
    }
  });
  /* A choice changed in another tab shows or hides the banner
     here to match; focus is never stolen, and if the focused
     control is about to be hidden it moves to the footer
     preferences control instead of being lost. */
  document.addEventListener("clarimeld:consent-change", function(e){
    if(!e.detail || e.detail.source !== "storage") return;
    consentReopened = false;
    clearConsentStatus();
    if(e.detail.choice){
      var focusInside = consent.contains(document.activeElement);
      hideConsent();
      if(focusInside && analyticsPrefs) analyticsPrefs.focus();
    } else {
      showConsent();
    }
  });


  /* Skip to content: focus current main, no hash mutation. */
  var skip = document.querySelector(".skip");
  var mainEl = document.querySelector("main");
  if(skip && mainEl){
    if(!mainEl.hasAttribute("tabindex")) mainEl.setAttribute("tabindex","-1");
    skip.setAttribute("href", "#" + (mainEl.id || "main"));
    skip.addEventListener("click", function(e){
      e.preventDefault(); mainEl.focus({preventScroll:true});
      window.scrollTo({top:0, behavior:"auto"});
    });
  }
  /* aria-current for canonical nav/footer links matching this path */
  var path = location.pathname.replace(/\/$/,"") || "/";
  document.querySelectorAll('a[href^="/"]').forEach(function(a){
    var u; try{ u = new URL(a.getAttribute("href"), location.origin); }catch(e){ return; }
    var p = u.pathname.replace(/\/$/,"") || "/";
    if(p === path && !u.hash && !u.search) a.setAttribute("aria-current","page");
  });
  /* In-page anchors: land clear of sticky header (CSS scroll-margin /
     scroll-padding), focus heading, record fragment for Back. */
  document.querySelectorAll('a[href^="#"]').forEach(function(a){
    var hash = a.getAttribute("href");
    if(hash.length < 2) return;
    a.addEventListener("click", function(e){
      var target = document.getElementById(hash.slice(1));
      if(!target) return;
      e.preventDefault();
      if(location.hash !== hash) history.pushState(null,"",hash);
      var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      target.scrollIntoView({behavior: reduced ? "auto" : "smooth", block:"start"});
      var heading = target.matches("h1,h2,h3") ? target :
        target.querySelector("h1,h2,h3") || target;
      if(!heading.hasAttribute("tabindex")) heading.setAttribute("tabindex","-1");
      heading.focus({preventScroll:true});
      /* TOC active state (privacy/terms/decision) */
      document.querySelectorAll(".prv-toc-link,.trm-toc-link,.pdt-toc-link").forEach(function(l){
        if(l.getAttribute("href") === hash) l.setAttribute("aria-current","location");
        else l.removeAttribute("aria-current");
      });
    });
  });
  /* Deep-link landing without stealing focus */
  if(location.hash.length > 1){
    var t = document.getElementById(location.hash.slice(1));
    if(t) requestAnimationFrame(function(){ t.scrollIntoView({block:"start"}); });
  }
  /* Generic zoom dialogs (pmos2..6 etc.); home showcase + pmos7 have
     their own handlers in page scripts. */
  document.querySelectorAll('[id$="ZoomBtn"]').forEach(function(btn){
    if(btn.id === "screenZoom" || btn.id === "pmos7ZoomBtn") return;
    var base = btn.id.replace(/Btn$/,"");
    var dlg = document.getElementById(base);
    var close = document.getElementById(base + "Close");
    if(!dlg || !close) return;
    btn.addEventListener("click", function(){
      if(typeof dlg.showModal === "function") dlg.showModal();
      else dlg.setAttribute("open","");
      close.focus();
    });
    close.addEventListener("click", function(){ dlg.close(); });
    dlg.addEventListener("close", function(){ btn.focus(); });
    dlg.addEventListener("click", function(e){ if(e.target === dlg) dlg.close(); });
  });
  /* Download-failure recovery: browsers do not reliably report a
     failed download, so we never claim success. Static help text is
     in the page; here we only surface it (role=status) after a
     download click so it is discoverable if nothing opened. */
  document.querySelectorAll('a[download], a[href^="/resources/files/"], a[href="/prd-scope-template-download.md"]').forEach(function(a){
    a.addEventListener("click", function(){
      var help = document.getElementById("downloadHelp");
      if(help){ help.hidden = false; }
    });
  });
})();

/* WebMCP: expose safe read-only tools to in-browser agents where supported. */
(function(){
  try{
    if(!("modelContext" in navigator) || !navigator.modelContext ||
       typeof navigator.modelContext.registerTool!=="function") return;
    var pages={
      home:"https://clarimeld.com/index.md", "pm-os":"https://clarimeld.com/pm-os.md",
      "writer-os":"https://clarimeld.com/writer-os.md", "public-os":"https://clarimeld.com/public-os.md",
      suite:"https://clarimeld.com/suite.md", solutions:"https://clarimeld.com/solutions.md",
      "how-it-works":"https://clarimeld.com/how-it-works.md", pricing:"https://clarimeld.com/pricing.md",
      "whats-next":"https://clarimeld.com/whats-next.md", about:"https://clarimeld.com/about.md",
      contact:"https://clarimeld.com/contact.md", privacy:"https://clarimeld.com/privacy.md",
      terms:"https://clarimeld.com/terms.md",
      "product-decision-tracking":"https://clarimeld.com/product-decision-tracking.md",
      "prd-scope-template":"https://clarimeld.com/prd-scope-template.md"
    };
    var guides=[
      ["Product Management","product-management"],["Leadership & Portfolio","leadership-portfolio"],
      ["Technical Writing & Documentation","technical-writing"],["Product Marketing & Launch","product-marketing-launch"],
      ["Integration & Data Governance","integration-governance"],["Cross-functional Operating Model","cross-functional-operations"],
      ["Customer Success & Support","customer-success-support"],["Design, Research & Delivery Quality","design-quality"],
      ["Connected Product Workbook","connected-product-workbook"]
    ];
    function text(s){return {content:[{type:"text",text:s}]};}
    navigator.modelContext.registerTool({
      name:"clarimeld_search_resources",
      description:"Search Clarimeld's free field guides and resources by keyword. Returns matching guide titles and URLs.",
      inputSchema:{type:"object",properties:{query:{type:"string",description:"Keyword to search guide titles"}},required:["query"]},
      execute:function(input){
        var q=String((input&&input.query)||"").toLowerCase();
        var hits=guides.filter(function(g){return g[0].toLowerCase().indexOf(q)>-1;})
          .map(function(g){return g[0]+": https://clarimeld.com/resources/"+g[1];});
        return text(hits.length?hits.join("\n"):"No matching guides. Browse all: https://clarimeld.com/resources/");
      }
    });
    navigator.modelContext.registerTool({
      name:"clarimeld_get_page_markdown",
      description:"Get the Markdown URL for a Clarimeld page (home, pm-os, writer-os, public-os, suite, solutions, how-it-works, pricing, whats-next, about, contact, privacy, terms, product-decision-tracking, prd-scope-template).",
      inputSchema:{type:"object",properties:{page:{type:"string",description:"Page slug"}},required:["page"]},
      execute:function(input){
        var slug=String((input&&input.page)||"").toLowerCase().replace(/^\/+|\/+$/g,"")||"home";
        return text(pages[slug]||("Unknown page. Site index: https://clarimeld.com/llms.txt"));
      }
    });
    navigator.modelContext.registerTool({
      name:"clarimeld_contact_info",
      description:"Get Clarimeld public contact information and demo/pricing enquiry links. Read-only; does not submit anything.",
      inputSchema:{type:"object",properties:{}},
      execute:function(){
        return text("Clarimeld Private Limited, Bengaluru, Karnataka, India. Email: info@clarimeld.com. "+
          "Request a PM OS demo: https://clarimeld.com/contact?intent=demo "+
          "Pricing enquiry: https://clarimeld.com/contact?intent=pricing");
      }
    });
  }catch(e){/* WebMCP unsupported: site works normally. */}
})();
