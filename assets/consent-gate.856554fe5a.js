
/* ---------- Consent gate (runs before <body> is parsed) ----------
   Optional analytics are denied by default: nothing may load or
   send until the visitor has explicitly accepted, here or on an
   earlier visit to this origin. The choice persists in
   localStorage under a versioned key so it survives reloads and
   same-origin navigation; bumping VERSION re-asks everyone.
   A missing, malformed, outdated or unreadable stored value is
   treated as "no choice": analytics stay denied and the banner
   shows. If storage is unavailable (blocked, private mode,
   quota), the choice is kept in memory for this page only, the
   banner stays usable, and the next load asks again.

   Saving is verified, never assumed. setChoice accepts only
   "accepted" or "declined"; any other value is rejected without
   changing the current state, so invalid input can never grant
   consent. After writing, the stored value is read back and
   must match. If writing a Decline (withdrawal) fails while an
   earlier "accepted" record may still be stored, that record
   is removed and the removal verified, so a reload re-asks
   with analytics denied instead of resurrecting the old
   acceptance. Only if both the write and the removal fail (or
   cannot be verified) can the earlier record survive: analytics
   are still denied immediately in memory, the state reports
   persisted:false with persistenceError
   "withdrawal-not-persisted", the banner stays open and tells
   the visitor the choice could not be saved safely and may be
   restored on reload — persistence is not falsely guaranteed
   in that case, and retrying Decline or clearing site data is
   the remedy. Every state snapshot carries persisted and
   persistenceError alongside choice and analyticsAllowed.

   Production analytics integration (deliberately absent from this
   private preview — no tracker is loaded or sent here) must gate
   on this API and on nothing else, e.g.:

     ClarimeldConsent.onChange(function(state){
       if(state.analyticsAllowed){
         loadAnalyticsOnce();            // only ever after Accept
       } else {
         stopAnalytics();                // withdrawal / Decline:
         deleteAnalyticsCookies();       // stop sending at once and
       }                                 // clear what it set
     });

   onChange fires immediately with the current state when a
   listener registers, then again on every change — including a
   withdrawal made through the footer preferences and a change
   made in another tab (storage event) — so a loader placed after
   this gate can never run before consent and always hears about
   withdrawal in the same moment it happens. Cross-tab: storage
   events for the choice key AND the denial-marker key, a
   BroadcastChannel notice for withdrawals whose only surviving
   marker is a cookie/session marker (which fires no storage
   event in other tabs), and revalidation on visibilitychange /
   pageshow / focus. A marker-clearing event never resurrects a
   suppressed stale "accepted" record (identified by its exact
   stored bytes); only an explicit fresh Accept — in this tab,
   or broadcast after a fresh Accept in another tab with no
   denial marker present — can re-allow analytics. The same
   "clarimeld:consent-change" event is dispatched on document
   with the same detail for code that cannot hold a reference.
   Every page of the production site must include this gate (and
   the banner/footer preferences) with the same key for the
   choice to carry across pages; that multi-page wiring is a
   separate integration step, not part of this preview. */
(function(){
  "use strict";
  var KEY = "clarimeld.analyticsConsent.v1";
  var DENY_KEY = KEY + ".denied";
  var PROBE_KEY = KEY + ".probe";
  var DENY_COOKIE = "clarimeld_consent_denied";
  var VERSION = 1;
  var choice = null;            /* "accepted" | "declined" | null */
  var storageAvailable = true;
  var persisted = false;        /* current choice is known stored */
  var persistenceError = null;  /* null | "write-failed" |
                                   "write-failed-prior-removed" |
                                   "withdrawal-not-persisted" */
  var listeners = [];
  var suppressedRaw = null; /* exact stored bytes of a stale
                               "accepted" record suppressed by a
                               denial marker / cross-tab
                               withdrawal; that record can never
                               be re-adopted, only replaced by a
                               fresh explicit Accept */
  var channel = null;

  function readStored(){
    var raw;
    try{
      raw = window.localStorage.getItem(KEY);
      storageAvailable = true;
    }catch(e){
      storageAvailable = false;
      return null;
    }
    if(raw === null) return null;
    var parsed = null;
    try{ parsed = JSON.parse(raw); }catch(ignore){}
    if(parsed && parsed.v === VERSION &&
       (parsed.choice === "accepted" || parsed.choice === "declined")){
      return parsed.choice;
    }
    /* Malformed or outdated value: discard it, deny, re-ask. */
    try{ window.localStorage.removeItem(KEY); }catch(ignore){}
    return null;
  }

  /* Side-effect-free look at what is actually stored right now:
     "accepted", "declined", null (verified absent), or
     "unknown" (unreadable or an invalid value is present). Used
     to verify writes and removals in setChoice. */
  function peekStored(){
    var raw;
    try{ raw = window.localStorage.getItem(KEY); }
    catch(e){ return "unknown"; }
    if(raw === null) return null;
    var parsed = null;
    try{ parsed = JSON.parse(raw); }catch(ignore){}
    if(parsed && parsed.v === VERSION &&
       (parsed.choice === "accepted" || parsed.choice === "declined")){
      return parsed.choice;
    }
    return "unknown";
  }


  function peekRaw(){
    try{ return window.localStorage.getItem(KEY); }
    catch(e){ return undefined; } /* unreadable */
  }

  /* Independent denial markers: written when a withdrawal could
     not overwrite/remove an earlier "accepted" record, so the
     next load suppresses that stale grant and re-asks. Three
     independent channels; any one surviving is enough. The
     cookie carries no identifier and no value beyond "1". */
  function denialMarkerPresent(){
    try{
      if(new RegExp("(?:^|; )" + DENY_COOKIE + "=1(?:;|$)").test(document.cookie || "")) return true;
    }catch(ignore){}
    try{
      if(window.sessionStorage && window.sessionStorage.getItem(DENY_KEY)) return true;
    }catch(ignore){}
    try{
      if(window.localStorage.getItem(DENY_KEY)) return true;
    }catch(ignore){}
    return false;
  }
  function setDenialMarkers(){
    var any = false;
    try{
      document.cookie = DENY_COOKIE + "=1; Path=/; SameSite=Lax; Max-Age=31536000" +
        (window.location && window.location.protocol === "https:" ? "; Secure" : "");
      if(new RegExp("(?:^|; )" + DENY_COOKIE + "=1(?:;|$)").test(document.cookie || "")) any = true;
    }catch(ignore){}
    /* Every marker write is verified by readback before it is
       relied on; a setItem that silently does not stick (or
       throws) does not count as a persisted marker. */
    try{
      window.sessionStorage.setItem(DENY_KEY, "1");
      if(window.sessionStorage.getItem(DENY_KEY) === "1") any = true;
    }catch(ignore){}
    try{
      window.localStorage.setItem(DENY_KEY, "1");
      if(window.localStorage.getItem(DENY_KEY) === "1") any = true;
    }catch(ignore){}
    return any;
  }
  function clearDenialMarkers(){
    try{
      document.cookie = DENY_COOKIE + "=; Path=/; SameSite=Lax; Max-Age=0" +
        (window.location && window.location.protocol === "https:" ? "; Secure" : "");
    }catch(ignore){}
    try{ window.sessionStorage.removeItem(DENY_KEY); }catch(ignore){}
    try{ window.localStorage.removeItem(DENY_KEY); }catch(ignore){}
    return !denialMarkerPresent();
  }
  /* Startup capability probe: a stored "accepted" is trusted
     only if storage can currently write AND remove a separate
     probe key (verified). If not, the grant is suppressed and
     consent re-requested — fail-closed while persistence is
     broken, instead of resurrecting a grant the visitor may
     already have tried to withdraw. */
  function probeStorageWritable(){
    try{
      window.localStorage.setItem(PROBE_KEY, "1");
      if(window.localStorage.getItem(PROBE_KEY) !== "1") return false;
      window.localStorage.removeItem(PROBE_KEY);
      return window.localStorage.getItem(PROBE_KEY) === null;
    }catch(e){ return false; }
  }

  function snapshot(source){
    return {
      choice: choice,
      analyticsAllowed: choice === "accepted",
      storageAvailable: storageAvailable,
      persisted: persisted,
      persistenceError: persistenceError,
      source: source || "initial"
    };
  }

  function reflect(){
    document.documentElement.setAttribute("data-consent-choice", choice || "none");
    document.documentElement.setAttribute("data-consent-banner",
      choice ? "hidden" : "visible");
  }

  function notify(source){
    var state = snapshot(source);
    listeners.slice().forEach(function(cb){
      try{ cb(state); }catch(ignore){}
    });
    try{
      document.dispatchEvent(new CustomEvent("clarimeld:consent-change",
        {detail: state}));
    }catch(ignore){}
    return state;
  }

  /* Only the banner and the footer preferences control may call
     this, and only with "accepted" or "declined": any other
     value is rejected with the current state returned unchanged
     (no write, no notification), so invalid input can never
     grant consent. The in-memory state (and therefore
     analyticsAllowed) updates immediately even if persisting
     fails, so a withdrawal takes effect at once. The write is
     verified by reading it back. If writing "declined" fails
     and an earlier record that could grant consent may remain,
     that record is removed and the removal verified, leaving a
     reload denied and re-asking. If removal also fails or
     cannot be verified, the earlier record may survive a
     reload: the returned/notified state says so via
     persisted:false and persistenceError, and the banner
     communicates it instead of claiming the choice was saved. */
  function setChoice(next, source){
    if(next !== "accepted" && next !== "declined"){
      return snapshot(source || "choice");
    }
    var storedBefore = peekStored();
    if(next === "accepted") suppressedRaw = null;
    choice = next;
    persisted = false;
    persistenceError = null;
    var written = false;
    try{
      window.localStorage.setItem(KEY, JSON.stringify({
        v: VERSION, choice: next, updatedAt: new Date().toISOString()
      }));
      written = peekStored() === next;
    }catch(e){
      written = false;
    }
    if(written){
      storageAvailable = true;
      persisted = true;
      if(next === "accepted" && denialMarkerPresent() && !clearDenialMarkers()){
        /* A stale denial marker would suppress this fresh grant
           on reload; say so instead of claiming it saved. */
        persisted = false;
        persistenceError = "accept-marker-not-cleared";
      }
      if(next === "declined") clearDenialMarkers();
    }else{
      storageAvailable = false;
      if(storedBefore === next){
        /* The stored record already says this (e.g. declining
           again): the choice is effectively saved even though
           this write failed. */
        persisted = true;
        persistenceError = "write-failed";
      }else if(next === "declined" && peekStored() !== null){
        /* An earlier "accepted" (or an unverifiable value) is
           still stored and would be re-read on reload. Remove
           it and verify it is gone. */
        try{ window.localStorage.removeItem(KEY); }catch(ignore){}
        if(peekStored() === null){
          persistenceError = "write-failed-prior-removed";
        }else if(setDenialMarkers()){
          /* Stale "accepted" survives in storage, but a denial
             marker now suppresses it on every later load:
             analytics stay denied and consent is re-requested
             instead of the grant being resurrected. */
          persistenceError = "withdrawal-marker-persisted";
        }else{
          persistenceError = "withdrawal-not-persisted";
        }
      }else{
        /* Nothing granting consent is stored (first-visit
           Decline, or an Accept that could not be saved over
           an absent/declined record): a reload stays denied or
           re-asks, but this choice itself was not saved. */
        persistenceError = "write-failed";
      }
    }
    reflect();
    var state = notify(source || "choice");
    broadcast(next);
    return state;
  }

  /* Cross-tab notice. Storage events alone are not enough: a
     withdrawal whose main-record write/remove failed may persist
     only as a cookie or sessionStorage denial marker, neither of
     which fires a storage event in other tabs — those tabs would
     keep analyticsAllowed=true. BroadcastChannel (feature-
     detected, every use guarded) carries the explicit choice;
     receivers revalidate against markers/stored record and, for
     a withdrawal, suppress any stale grant even if no marker
     survived anywhere. */
  function broadcast(next){
    if(!channel) return;
    try{
      channel.postMessage({type: "clarimeld-consent", choice: next,
        raw: peekRaw() || null});
    }catch(ignore){}
  }
  try{
    if(typeof BroadcastChannel !== "undefined"){
      channel = new BroadcastChannel("clarimeld-consent-v1");
      channel.onmessage = function(ev){
        var msg = ev && ev.data;
        if(!msg || msg.type !== "clarimeld-consent") return;
        if(msg.choice === "declined"){
          /* Explicit withdrawal/decline in another tab. First
             revalidate (marker / stored declined may already
             settle it); if this tab still allows analytics —
             e.g. only a cookie/session marker survived, or no
             marker survived at all — suppress the grant here:
             deny and re-request, never keep sending. */
          revalidate("broadcast");
          if(choice === "accepted"){
            suppressedRaw = peekRaw() || suppressedRaw;
            choice = null;
            persisted = false;
            persistenceError = "cross-tab-withdrawal";
            reflect();
            notify("broadcast");
          }
        }else if(msg.choice === "accepted"){
          /* Explicit fresh Accept in another tab re-allows here
             only if no denial marker is present (a marker means
             a withdrawal could not be overwritten; fail closed
             and let this tab re-ask). */
          if(denialMarkerPresent()){
            revalidate("broadcast");
            return;
          }
          if(choice !== "accepted"){
            suppressedRaw = null;
            choice = "accepted";
            persisted = peekStored() === "accepted";
            persistenceError = null;
            reflect();
            notify("broadcast");
          }
        }
      };
    }
  }catch(ignore){ channel = null; }

  /* Re-read markers + stored record and reconcile this tab.
     Rules (privacy-first):
     - denial marker present: any accepted grant is suppressed
       (deny + re-request); the suppressed record's exact bytes
       are remembered so clearing the marker later cannot
       resurrect that same stale record.
     - stored "declined": wins over an in-memory accepted.
     - stored "accepted", no marker: adopted only if it is not
       the suppressed stale record (different stored bytes =
       a fresh explicit Accept replaced it); identical bytes
       after a marker-clear / visibility return stay denied.
     - stored absent: a previously persisted choice removed
       elsewhere re-asks; an own unpersisted in-memory choice
       (write failed here) is kept.
     - stored unreadable/invalid: an accepted grant is not
       trusted. */
  function revalidate(source){
    var raw = peekRaw();
    var stored = peekStored();
    if(denialMarkerPresent()){
      if(choice === "accepted"){
        suppressedRaw = (typeof raw === "string") ? raw : suppressedRaw;
        choice = null;
        persisted = false;
        persistenceError = "stale-grant-suppressed";
        reflect();
        notify(source);
      }
      return;
    }
    if(stored === "declined"){
      /* An own Accept whose write failed (in-memory only) is
         not silently reverted by a focus/visibility pass; a
         real cross-tab decline arrives via storage/Broadcast
         and still wins. */
      if(choice === "accepted" && !persisted &&
         (source === "visibility" || source === "pageshow" || source === "focus")){
        return;
      }
      if(choice === "accepted"){
        choice = "declined";
        persisted = true;
        persistenceError = null;
        reflect();
        notify(source);
      }
      return;
    }
    if(stored === "accepted"){
      /* An own Decline/withdrawal whose persistence failed
         must never be overridden by re-reading the stale
         stored record on focus/visibility/storage passes. */
      if(choice === "declined" && !persisted) return;
      if(choice !== "accepted" && raw !== suppressedRaw){
        if(suppressedRaw !== null && !probeStorageWritable()){
          return; /* cannot verify persistence; stay denied */
        }
        suppressedRaw = null;
        choice = "accepted";
        persisted = true;
        persistenceError = null;
        reflect();
        notify(source);
      }
      return;
    }
    if(stored === null){
      if(choice !== null && persisted){
        choice = null;
        persisted = false;
        persistenceError = null;
        reflect();
        notify(source);
      }
      return;
    }
    /* "unknown": unreadable or invalid value present. */
    if(choice === "accepted" && persisted){
      suppressedRaw = (typeof raw === "string") ? raw : suppressedRaw;
      choice = null;
      persisted = false;
      persistenceError = "stale-grant-suppressed";
      reflect();
      notify(source);
    }
  }

  choice = readStored();
  persisted = choice !== null;
  if(choice === "accepted" && denialMarkerPresent()){
    /* Withdrawal that could not remove this record left a
       denial marker: suppress the stale grant, re-ask. */
    suppressedRaw = peekRaw() || null;
    choice = null;
    persisted = false;
    persistenceError = "stale-grant-suppressed";
  }else if(choice === "accepted" && !probeStorageWritable()){
    suppressedRaw = peekRaw() || null;
    /* Storage cannot currently write/remove: do not trust the
       stored grant (it may be one the visitor already tried to
       withdraw). Deny and re-request. */
    choice = null;
    persisted = false;
    storageAvailable = false;
    persistenceError = "storage-unwritable-grant-suppressed";
  }
  reflect();

  /* A choice, withdrawal, denial marker, or cleared/invalid
     value in another tab of this origin applies here
     immediately — including a denial marker written when the
     main record could not be overwritten/removed (that event
     is KEY + ".denied", not KEY). A marker-clearing event goes
     through the same revalidation, which refuses to resurrect
     the suppressed stale record. */
  window.addEventListener("storage", function(e){
    if(e.key !== KEY && e.key !== DENY_KEY && e.key !== null) return;
    revalidate("storage");
  });
  /* Cookie/session-only markers fire no storage event, and a
     tab may have been hidden/asleep during a change: reconcile
     whenever this tab becomes visible, is restored from the
     back/forward cache, or regains focus. */
  try{
    document.addEventListener("visibilitychange", function(){
      if(!document.hidden) revalidate("visibility");
    });
  }catch(ignore){}
  window.addEventListener("pageshow", function(){ revalidate("pageshow"); });
  window.addEventListener("focus", function(){ revalidate("focus"); });

  window.ClarimeldConsent = {
    version: VERSION,
    getChoice: function(){ return choice; },
    analyticsAllowed: function(){ return choice === "accepted"; },
    isStorageAvailable: function(){ return storageAvailable; },
    onChange: function(cb){
      listeners.push(cb);
      try{ cb(snapshot("initial")); }catch(ignore){}
      return function(){
        var i = listeners.indexOf(cb);
        if(i !== -1) listeners.splice(i, 1);
      };
    },
    setChoice: setChoice
  };
})();


/* Production analytics adapter (release build).
   Based on the existing production implementation (redesign-cookie
   bundle): GA4 measurement ID G-R9ETYN5H64, gtag.js from
   www.googletagmanager.com, anonymize_ip, Google Signals and ad
   personalisation signals off, send_page_view on config.
   Difference: loading is driven by the fail-closed ClarimeldConsent
   gate (probe + denial markers + cross-tab) instead of a plain
   localStorage flag. No Google script is requested, no analytics
   cookie is set and no hit is sent unless consent is accepted.
   Withdrawal/decline sets ga-disable, updates consent mode to
   denied and deletes _ga cookies immediately. */
(function(){
  "use strict";
  var ID = "G-R9ETYN5H64";
  window.CLARIMELD_ANALYTICS_ID = ID;
  window.dataLayer = window.dataLayer || [];
  window["ga-disable-" + ID] = true;
  var loaded = false;
  function gtag(){ window.dataLayer.push(arguments); }
  window.gtag = gtag;
  gtag("consent", "default", {
    analytics_storage: "denied", ad_storage: "denied",
    ad_user_data: "denied", ad_personalization: "denied"
  });
  function deleteGaCookies(){
    try{
      document.cookie.split(";").forEach(function(c){
        var name = c.split("=")[0].trim();
        if(name === "_ga" || name.indexOf("_ga_") === 0){
          document.cookie = name + "=; Max-Age=0; path=/; domain=" + location.hostname;
          document.cookie = name + "=; Max-Age=0; path=/; domain=." + location.hostname;
          document.cookie = name + "=; Max-Age=0; path=/";
        }
      });
    }catch(ignore){}
  }
  function load(){
    window["ga-disable-" + ID] = false;
    gtag("consent", "update", { analytics_storage: "granted" });
    if(loaded){
      gtag("config", ID, { anonymize_ip: true,
        allow_google_signals: false,
        allow_ad_personalization_signals: false,
        send_page_view: true });
      return;
    }
    loaded = true;
    gtag("js", new Date());
    gtag("config", ID, { anonymize_ip: true,
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      send_page_view: true });
    var script = document.createElement("script");
    script.async = true;
    script.src = "https://www.googletagmanager.com/gtag/js?id=" +
      encodeURIComponent(ID);
    document.head.appendChild(script);
  }
  function deny(){
    window["ga-disable-" + ID] = true;
    gtag("consent", "update", { analytics_storage: "denied" });
    deleteGaCookies();
  }
  if(window.ClarimeldConsent){
    window.ClarimeldConsent.onChange(function(state){
      document.documentElement.setAttribute("data-analytics-state",
        state.analyticsAllowed ? "allowed" : "denied");
      if(state.analyticsAllowed) load(); else deny();
    });
  }
})();
