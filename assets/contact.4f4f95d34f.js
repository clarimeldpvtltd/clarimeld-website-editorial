/* Contact variants/validation/transport extracted verbatim from the
   accepted preview, with explicit staging-sink transport mode added.
   Modes: preview = never transmits; staging-sink = POSTs the same
   contract to /api/contact.php which must be configured with an
   isolated sink (fail-closed server-side, never emails); live =
   release only, separate gate. */
(function(){
"use strict";
var contactMain = document.getElementById("contactMain");
if(!document.getElementById("contact")) return;
function closeMenus(){}
  /* ---------- /contact variants, validation and transport ----------
     Title/CTA variants per the approved brief (demo,
     pricing, interest, general). Preselection preserves
     the live behaviour verified against the original
     code: intent=demo selects "Request a demo",
     intent=pricing selects "PM OS pricing", and the
     legacy intent=writer / public / suite / connector
     values select their waitlist topics. The product
     CTAs' intent=waitlist&product=writer-os / public-os /
     suite / connector now preselect only their own
     product (the deferred live fix) in the short waitlist
     form; generic intent=waitlist and the general enquiry
     leave the interest select unselected rather than
     guessing. Demo, pricing and general keep the full
     form with every required check.
     Field names, option values, maxlengths, the honeypot,
     work-email blocking, message rules and the
     /api/contact.php FormData contract are the existing
     production ones. This build is non-transmitting by
     explicit build configuration, not by URL shape: the
     form ships data-contact-transport="preview" (see the
     markup comment for the release-gate flip), so a valid
     preview submit validates locally and says plainly
     that nothing was sent. Only a release build that sets
     "live" may fetch, and then only on the canonical
     /contact path as a second guard.
     Consent is never carried between enquiries: every
     fresh intent/route arrival and every deliberate
     interest change unticks it and clears stale errors,
     status and fallback. Editable values are kept only
     across a deliberate same-form interest change; a
     fresh arrival starts from the variant defaults, so
     hidden or previous-enquiry data cannot leak forward. */
  var contactForm = document.getElementById("contact");
  var contactEyebrow = document.getElementById("contactEyebrow");
  var contactTitle = document.getElementById("contactTitle");
  var contactSub = document.getElementById("contactSub");
  var contactFormTitle =
    document.getElementById("contactFormTitle");
  var contactSubmit = document.getElementById("contactSubmit");
  var contactStatus = document.getElementById("formStatus");
  var contactFallback = document.getElementById("formFallback");
  var contactNameEl = document.getElementById("f-name");
  var contactEmailEl = document.getElementById("f-email");
  var contactCompanyEl = document.getElementById("f-company");
  var contactRoleEl = document.getElementById("f-role");
  var contactTeamEl = document.getElementById("f-team");
  var contactTopicEl = document.getElementById("f-topic");
  var contactToolsEl = document.getElementById("f-tools");
  var contactMsgEl = document.getElementById("f-msg");
  var contactConsentEl = document.getElementById("f-consent");
  var contactConsentLabel =
    document.getElementById("consentLabel");
  var contactShownAt = 0;
  var contactInteracted = {};
  var contactSending = false;
  var contactLastMessage = "";
  var contactKind = "general";
  var contactStarters = {
    demo: "Hi Clarimeld,\n\nWe would like a demo.\n\n" +
      "What we are building: \nWhat we most want to see: ",
    pricing: "Hi Clarimeld,\n\nPlease send us PM OS pricing.\n\n" +
      "Products we are interested in: \n" +
      "Rollout / onboarding needs: ",
    writer: "Hi Clarimeld,\n\nPlease add us to the Writer OS " +
      "waitlist.\n\nWhat we would use it for: ",
    public: "Hi Clarimeld,\n\nPlease add us to the Public OS " +
      "waitlist.\n\nWhat we would use it for: ",
    suite: "Hi Clarimeld,\n\nPlease add us to the Suite " +
      "waitlist.\n\nWhat we would connect first: ",
    connector: "Hi Clarimeld,\n\nPlease add us to the Connector " +
      "waitlist.\n\nTools we would connect first: ",
    waitlist: "Hi Clarimeld,\n\nPlease add us to the waitlist.\n\n" +
      "Product we are waiting for: \n" +
      "What we would use it for: ",
    general: ""
  };
  var contactStarterTexts = Object.keys(contactStarters).map(
    function(key){ return contactStarters[key]; });
  /* Explicit build configuration, fail-closed: anything
     other than the release build's "live" is preview and
     never transmits, wherever this file is served. */
  var contactTransportMode =
    (function(v){ return (v==="live"||v==="staging-sink") ? v : "preview"; })(contactForm.getAttribute("data-contact-transport"));
  /* Allowlisted product values as a Map, so inherited
     Object.prototype keys (__proto__, constructor,
     toString, ...) can never resolve to a product: an
     unknown or generic product leaves the interest select
     on its "Select interest…" placeholder. */
  var contactProducts = new Map([
    ["writer-os", {label: "Writer OS",
      topic: "Writer OS waitlist (coming soon)",
      starter: "writer"}],
    ["public-os", {label: "Public OS",
      topic: "Public OS waitlist (coming soon)",
      starter: "public"}],
    ["suite", {label: "Suite",
      topic: "Suite (coming soon)", starter: "suite"}],
    ["connector", {label: "Connector",
      topic: "Connector waitlist (coming soon)",
      starter: "connector"}]
  ]);
  var contactVariants = {
    demo: {
      eyebrow: "Contact · Request a demo",
      titleLead: "Tell us about a decision your team ",
      titleAccent: "needs to make.",
      lede: "Request a guided PM OS demonstration. We’d like " +
        "to understand the workflow you’re trying to improve " +
        "so we can explain which current capabilities fit.",
      formTitle: "Request a demo", submit: "Request demo",
      docTitle: "Contact — Request a demo | Clarimeld",
      next: [
        ["Reply by email",
         "We’ll reply to your work email to arrange your demo."],
        ["Work email only",
         "Use a company or workspace address — personal " +
         "addresses can’t submit."],
        ["No booking yet",
         "No time slot is booked by this form."]
      ]
    },
    pricing: {
      eyebrow: "Contact · Request pricing",
      titleLead: "Tell us what your team needs ",
      titleAccent: "a quote for.",
      lede: "Share the product interest, intended team size " +
        "and rollout requirements. We’ll follow up by email " +
        "to discuss the fit and pricing.",
      formTitle: "Request pricing", submit: "Request pricing",
      docTitle: "Contact — Request pricing | Clarimeld",
      next: [
        ["Reply by email",
         "We’ll follow up by email to discuss the fit and pricing."],
        ["What helps",
         "Product interest, intended team size and rollout " +
         "requirements."],
        ["Work email only",
         "Use a company or workspace address — personal " +
         "addresses can’t submit."]
      ]
    },
    interest: {
      eyebrow: "Contact · Register interest",
      titleLead: "Tell us which planned workflow ",
      titleAccent: "interests you.",
      lede: "Writer OS, Public OS, Suite and Connector are " +
        "coming soon. Register your interest with your work " +
        "email. No launch date or purchase commitment is " +
        "implied.",
      formTitle: "Register interest", submit: "Register interest",
      docTitle: "Contact — Register interest | Clarimeld",
      next: [
        ["Coming soon",
         "Writer OS, Public OS, Suite and Connector are coming soon."],
        ["No commitment",
         "Registering interest does not imply a launch date " +
         "or purchase commitment."],
        ["Work email only",
         "Use a company or workspace address — personal " +
         "addresses can’t submit."]
      ]
    },
    general: {
      eyebrow: "Contact · Make the next step useful",
      titleLead: "Make the next step ",
      titleAccent: "useful.",
      lede: "Tell us who you are and what you’d like to talk " +
        "about. We’ll reply to your work email.",
      formTitle: "Send an enquiry", submit: "Send enquiry",
      docTitle: "Contact — Make the next step useful | Clarimeld",
      next: [
        ["Reply by email",
         "We’ll respond to your work email."],
        ["Work email only",
         "Use a company or workspace address — personal " +
         "addresses can’t submit."],
        ["Used only to reply",
         "Your details go to info@clarimeld.com and are used " +
         "only to reply."]
      ]
    }
  };
  function contactShowStatus(kind, message, moveFocus){
    contactStatus.className = "ctc-status is-" + kind;
    contactStatus.textContent = message;
    contactStatus.hidden = !message;
    if(message && moveFocus) contactStatus.focus();
  }
  function contactClearStatus(){
    if(contactSending) return;
    contactShowStatus("preview", "", false);
    contactFallback.hidden = true;
    var copyStatus = document.getElementById("copyStatus");
    if(copyStatus) copyStatus.hidden = true;
  }
  function applyContactVariant(kind, topic, productLabel,
                               starter, freshArrival){
    var cfg = contactVariants[kind] || contactVariants.general;
    contactKind = kind;
    contactMain.setAttribute("data-variant", kind);
    /* Short waitlist form: only work email, interest and
       consent stay visible and required. Hidden values are
       retained in the DOM (switching back to a full-form
       topic restores them) but never required. */
    var shortForm = kind === "interest";
    contactForm.classList.toggle("is-interest", shortForm);
    [contactNameEl, contactCompanyEl, contactRoleEl,
     contactTeamEl, contactToolsEl, contactMsgEl]
      .forEach(function(el){
        var field = el.closest(".ctc-field");
        if(field) field.hidden = shortForm;
      });
    Array.prototype.forEach.call(
      contactForm.querySelectorAll(".ctc-row"), function(row){
        var fields = row.querySelectorAll(".ctc-field");
        var allHidden = fields.length > 0;
        Array.prototype.forEach.call(fields, function(field){
          if(!field.hidden) allHidden = false;
        });
        row.hidden = allHidden;
      });
    [contactNameEl, contactCompanyEl, contactMsgEl]
      .forEach(function(el){
        if(shortForm) el.removeAttribute("required");
        else el.setAttribute("required", "");
      });
    contactEyebrow.textContent = (kind === "interest" &&
      productLabel)
      ? "Contact · " + productLabel + " interest" : cfg.eyebrow;
    var accent = document.createElement("span");
    accent.className = "accent";
    accent.textContent = cfg.titleAccent;
    contactTitle.textContent = cfg.titleLead;
    contactTitle.appendChild(accent);
    contactSub.textContent = cfg.lede;
    contactFormTitle.textContent = cfg.formTitle;
    contactSubmit.textContent = cfg.submit + " ";
    var arrow = document.createElement("span");
    arrow.setAttribute("aria-hidden", "true");
    arrow.textContent = "→";
    contactSubmit.appendChild(arrow);
    cfg.next.forEach(function(row, i){
      document.getElementById("contactNext" + (i + 1) + "Title")
        .textContent = row[0];
      document.getElementById("contactNext" + (i + 1) + "Text")
        .textContent = (kind === "interest" && i === 0 &&
          productLabel)
          ? productLabel + " is coming soon." : row[1];
    });
    document.title = (kind === "interest" && productLabel)
      ? "Contact — " + productLabel + " interest | Clarimeld"
      : cfg.docTitle;
    /* Only a real option value may be selected; anything
       else falls back to the placeholder rather than an
       empty select with no visible choice. */
    var topicKnown = Array.prototype.some.call(
      contactTopicEl.options, function(option){
        return option.value === topic;
      });
    contactTopicEl.value = topicKnown ? topic : "";
    var starterText = contactStarters[starter] || "";
    if(freshArrival){
      /* A fresh intent/route arrival is a new enquiry:
         start from the variant defaults so no editable or
         hidden value from a previous enquiry leaks into
         this one, and restart the time-to-submit clock. */
      [contactNameEl, contactEmailEl, contactCompanyEl,
       contactRoleEl, contactToolsEl].forEach(function(el){
        el.value = "";
      });
      contactTeamEl.value = "";
      document.getElementById("f-website").value = "";
      contactMsgEl.value = starterText;
      contactInteracted = {};
      contactShownAt = Date.now();
    } else if(!contactMsgEl.value.trim() ||
       contactStarterTexts.indexOf(contactMsgEl.value) !== -1){
      /* Deliberate same-form interest change: keep the
         useful editable values, refresh only an untouched
         starter message. */
      contactMsgEl.value = starterText;
    }
    /* Consent belongs to one enquiry only: untick it on
       every fresh arrival and every interest change, and
       clear stale validation, status and fallback (whose
       prefilled email could carry the previous enquiry). */
    contactConsentEl.checked = false;
    contactLastMessage = "";
    var fallbackMail = document.getElementById("fallbackMail");
    if(fallbackMail){
      fallbackMail.href = "mailto:info@clarimeld.com";
    }
    contactClearAllErrors();
    contactClearStatus();
  }
  function contactParamsFromUrl(){
    var params = new URLSearchParams(location.search);
    if(params.get("intent")) return params;
    var hashQuery = location.hash.indexOf("?");
    if(hashQuery !== -1){
      return new URLSearchParams(
        location.hash.slice(hashQuery + 1));
    }
    return params;
  }
  function applyContactFromUrl(){
    var params = contactParamsFromUrl();
    var intent = params.get("intent") || "";
    var product = params.get("product") || "";
    /* Map.get: __proto__ / constructor / toString / any
       unknown product is simply absent, so generic and
       unknown waitlists stay on "Select interest…". */
    var chosen = intent === "waitlist"
      ? contactProducts.get(product) : undefined;
    if(intent === "demo"){
      applyContactVariant("demo", "Request a demo", null,
        "demo", true);
    } else if(intent === "pricing"){
      applyContactVariant("pricing", "PM OS pricing", null,
        "pricing", true);
    } else if(chosen){
      applyContactVariant("interest", chosen.topic,
        chosen.label, chosen.starter, true);
    } else if(intent === "waitlist"){
      applyContactVariant("interest", "", null, "waitlist",
        true);
    } else if(intent === "writer" || intent === "public" ||
              intent === "suite" || intent === "connector"){
      var legacyKey = intent === "writer" ? "writer-os"
        : intent === "public" ? "public-os" : intent;
      var legacy = contactProducts.get(legacyKey);
      applyContactVariant("interest", legacy.topic,
        legacy.label, legacy.starter, true);
    } else {
      applyContactVariant("general", "", null, "general",
        true);
    }
  }
  function contactSyncUrlForTopic(topic){
    var params = new URLSearchParams(location.search);
    params.delete("intent");
    params.delete("product");
    if(topic === "Request a demo"){
      params.set("intent", "demo");
    } else if(topic === "PM OS pricing"){
      params.set("intent", "pricing");
    } else {
      contactProducts.forEach(function(product, key){
        if(product.topic === topic){
          params.set("intent", "waitlist");
          params.set("product", key);
        }
      });
    }
    var query = params.toString();
    history.replaceState(null, "", location.pathname +
      (query ? "?" + query : "") + "#contact");
  }
  function contactVariantForTopic(topic){
    if(topic === "Request a demo"){
      return {kind: "demo", label: null, starter: "demo"};
    }
    if(topic === "PM OS pricing"){
      return {kind: "pricing", label: null, starter: "pricing"};
    }
    var found = null;
    contactProducts.forEach(function(product){
      if(product.topic === topic){
        found = {kind: "interest", label: product.label,
          starter: product.starter};
      }
    });
    return found || {kind: "general", label: null,
      starter: "general"};
  }
  contactTopicEl.addEventListener("change", function(){
    var topic = contactTopicEl.value;
    var variant = contactVariantForTopic(topic);
    /* Same-form change: editable values are kept, but
       applyContactVariant still unticks consent and clears
       stale validation/status for the changed interest. */
    applyContactVariant(variant.kind, topic, variant.label,
      variant.starter, false);
    contactSyncUrlForTopic(topic);
  });

  /* Field errors: one message per field, described by the
     control, announced once through the form status. */
  var contactErrorEls = {
    "f-name": document.getElementById("nameError"),
    "f-email": document.getElementById("emailError"),
    "f-company": document.getElementById("companyError"),
    "f-team": document.getElementById("teamError"),
    "f-topic": document.getElementById("topicError"),
    "f-msg": document.getElementById("messageError"),
    "f-consent": document.getElementById("consentError")
  };
  function contactSetError(el, message){
    var error = contactErrorEls[el.id];
    if(error){
      error.textContent = message;
      error.hidden = !message;
    }
    if(message) el.setAttribute("aria-invalid", "true");
    else el.removeAttribute("aria-invalid");
    if(el === contactConsentEl){
      if(message){
        contactConsentLabel.setAttribute("aria-invalid", "true");
      } else {
        contactConsentLabel.removeAttribute("aria-invalid");
      }
    }
  }
  function contactClearAllErrors(){
    [contactNameEl, contactEmailEl, contactCompanyEl,
     contactTeamEl, contactTopicEl, contactMsgEl,
     contactConsentEl].forEach(function(el){
      contactSetError(el, "");
    });
  }
  contactForm.addEventListener("input", function(e){
    if(e.target && e.target.id){
      contactInteracted[e.target.id] = true;
      if(contactErrorEls[e.target.id] &&
         e.target !== contactEmailEl){
        contactSetError(e.target, "");
      }
    }
  });
  contactForm.addEventListener("change", function(e){
    if(e.target && e.target.id){
      contactInteracted[e.target.id] = true;
      if(contactErrorEls[e.target.id]){
        contactSetError(e.target, "");
      }
    }
  });

  /* Work-email-only validation, preserved from the live
     form: personal/free/disposable provider domains (and
     their subdomains) cannot submit; a workspace address
     on a company domain is unaffected. */
  var contactBlockedDomains = [
    "gmail.com","googlemail.com",
    "yahoo.com","yahoo.co.in","yahoo.co.uk","yahoo.in",
    "yahoo.ca","yahoo.com.au","yahoo.de","yahoo.fr",
    "yahoo.es","yahoo.it","yahoo.co.jp","ymail.com",
    "rocketmail.com",
    "outlook.com","outlook.in","hotmail.com","hotmail.co.uk",
    "hotmail.in","live.com","live.in","live.co.uk","msn.com",
    "passport.com",
    "icloud.com","me.com","mac.com",
    "proton.me","protonmail.com","protonmail.ch","pm.me",
    "aol.com","aim.com","zoho.com","zohomail.in",
    "zohomail.com","rediffmail.com","rediff.com",
    "gmx.com","gmx.net","gmx.de","mail.com","email.com",
    "usa.com","post.com",
    "yandex.com","yandex.ru","ya.ru","qq.com","163.com",
    "126.com","sina.com","sohu.com","naver.com","daum.net",
    "hanmail.net",
    "tutanota.com","tuta.io","tutamail.com","keemail.me",
    "fastmail.com","fastmail.fm","hey.com","duck.com",
    "inbox.com","lycos.com","excite.com","mail.ru","bk.ru",
    "list.ru","inbox.ru","rambler.ru",
    "hushmail.com","startmail.com","runbox.com","posteo.de",
    "mailbox.org","disroot.org","riseup.net",
    "mailinator.com","mailinator.net","guerrillamail.com",
    "guerrillamail.net","guerrillamail.org",
    "guerrillamail.biz","guerrillamail.de",
    "guerrillamail.info","guerrillamailblock.com","grr.la",
    "sharklasers.com","spam4.me",
    "10minutemail.com","10minutemail.net","10minutemail.org",
    "10minutemail.co.uk","10minutemail.de","10minutemail.be",
    "tempmail.com","tempmail.net","tempmail.org",
    "temp-mail.org","temp-mail.com","tempmailo.com",
    "tempmailaddress.com",
    "yopmail.com","yopmail.fr","yopmail.net",
    "throwawaymail.com","throwaway.email","trashmail.com",
    "trashmail.net","trashmail.org","trash-mail.com",
    "getnada.com","nada.email","maildrop.cc",
    "dispostable.com","fakeinbox.com","mohmal.com",
    "emailondeck.com","tempinbox.com","mytemp.email",
    "disposablemail.com","mailnesia.com","mailcatch.com",
    "inboxbear.com","mintemail.com","tempemail.com",
    "tempemail.net","tmpmail.org","tmpmail.net",
    "1secmail.com","1secmail.org","1secmail.net",
    "burnermail.io","spambog.com","mailnull.com",
    "spamgourmet.com","dropmail.me","tempail.com",
    "discard.email","discardmail.com","jetable.org",
    "anonbox.net","mailsac.com","pookmail.com",
    "sneakemail.com","spambox.us","tempalias.com",
    "temporaryemail.net","temporaryinbox.com",
    "thisisnotmyrealemail.com","tmailinator.com",
    "trashemail.de","trashymail.com","mailpoof.com",
    "tempr.email"
  ];
  var contactBlocked = {};
  contactBlockedDomains.forEach(function(domain){
    contactBlocked[domain] = true;
  });
  var contactBlockedPatterns = [/tempmail/, /temp-mail/,
    /throwaway/, /disposable/, /mailinator/, /guerrilla/,
    /10minute/, /yopmail/, /trashmail/, /fakeinbox/,
    /fake-email/, /spambox/, /burnermail/, /getnada/,
    /maildrop/, /inboxbear/, /mintemail/];
  var contactTrimRe = /^[\u0009-\u000D\u0020\u00A0\u1680\u2000-\u200A\u2028\u2029\u202F\u205F\u3000\uFEFF]+|[\u0009-\u000D\u0020\u00A0\u1680\u2000-\u200A\u2028\u2029\u202F\u205F\u3000\uFEFF]+$/g;
  function contactTrim(value){
    return value.replace(contactTrimRe, "");
  }
  function contactCodePoints(value){
    return Array.from(value).length;
  }
  function contactCleanSingle(value){
    return contactTrim(value
      .replace(/[\u0000-\u001F\u007F]/g, " ")
      .replace(/[\u0009-\u000D\u0020\u00A0\u1680\u2000-\u200A\u2028\u2029\u202F\u205F\u3000\uFEFF]+/g, " "));
  }
  function contactCleanBody(value){
    return contactTrim(value.replace(/\r\n?/g, "\n")
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, ""));
  }
  function contactEncode(value){
    var out = "";
    for(var i = 0; i < value.length; i++){
      var code = value.charCodeAt(i);
      if(code >= 0xD800 && code <= 0xDBFF){
        var next = i + 1 < value.length
          ? value.charCodeAt(i + 1) : 0;
        if(next >= 0xDC00 && next <= 0xDFFF){
          out += value[i] + value[i + 1]; i++;
        } else { out += "\uFFFD"; }
      } else if(code >= 0xDC00 && code <= 0xDFFF){
        out += "\uFFFD";
      } else { out += value[i]; }
    }
    return encodeURIComponent(out);
  }
  function contactEmailProblem(raw){
    var email = contactCleanSingle(raw).toLowerCase();
    if(!email) return "missing";
    if(email.length > 254 || /\s/.test(email)) return "invalid";
    var at = email.lastIndexOf("@");
    if(at < 1 || at === email.length - 1) return "invalid";
    var local = email.slice(0, at);
    var domain = email.slice(at + 1);
    if(local.length > 64 || local.charAt(0) === "." ||
       local.charAt(local.length - 1) === "." ||
       local.indexOf("..") !== -1) return "invalid";
    if(!/^[a-z0-9.!#$%&'*+\/=?^_`{|}~-]+$/.test(local)){
      return "invalid";
    }
    if(domain.indexOf(".") === -1 ||
       domain.charAt(0) === "." ||
       domain.charAt(domain.length - 1) === "." ||
       domain.indexOf("..") !== -1) return "invalid";
    var labels = domain.split(".");
    for(var i = 0; i < labels.length; i++){
      if(!/^[a-z0-9]([a-z0-9-]*[a-z0-9])?$/.test(labels[i])){
        return "invalid";
      }
    }
    if(!/^[a-z]{2,}$/.test(labels[labels.length - 1])){
      return "invalid";
    }
    for(var j = 0; j < labels.length - 1; j++){
      if(contactBlocked[labels.slice(j).join(".")]){
        return "personal";
      }
    }
    for(var k = 0; k < contactBlockedPatterns.length; k++){
      if(contactBlockedPatterns[k].test(domain)){
        return "personal";
      }
    }
    return "";
  }
  function contactBlockedMessage(){
    if(contactKind === "interest"){
      return "Please use your work email — waitlist " +
        "sign-ups need a company email address.";
    }
    if(contactKind === "pricing"){
      return "Please use your work email — pricing " +
        "requests need a company email address.";
    }
    if(contactKind === "general"){
      return "Please use your work email — enquiries " +
        "need a company email address.";
    }
    return "Please use your work email — demo requests " +
      "need a company email address.";
  }
  function contactValidateEmailField(){
    var problem = contactEmailProblem(contactEmailEl.value);
    if(!contactTrim(contactEmailEl.value)){
      contactSetError(contactEmailEl, "");
      return problem;
    }
    if(problem === "personal"){
      contactSetError(contactEmailEl, contactBlockedMessage());
    } else if(problem){
      contactSetError(contactEmailEl,
        "That email address doesn’t look complete — please " +
        "check it and use your work email.");
    } else {
      contactSetError(contactEmailEl, "");
    }
    return problem;
  }
  contactEmailEl.addEventListener("blur", function(){
    contactValidateEmailField();
  });
  contactEmailEl.addEventListener("input", function(){
    var error = contactErrorEls["f-email"];
    if(error && !error.hidden) contactValidateEmailField();
  });
  function contactLinkCount(text){
    var matches = text.match(/https?:\/\/|www\./gi);
    return matches ? matches.length : 0;
  }
  function contactLooksGibberish(text){
    if(/(.)\1{7,}/.test(text)) return true;
    if(/\b(\w+)(\s+\1\b){4,}/i.test(text)) return true;
    var tokens = text.split(/\s+/);
    for(var i = 0; i < tokens.length; i++){
      var token = tokens[i].replace(/[^a-z]/gi, "");
      if(token.length > 18 && !/[aeiou]/i.test(token)){
        return true;
      }
    }
    return false;
  }
  function contactShowFallback(href){
    var mail = document.getElementById("fallbackMail");
    if(mail && href) mail.href = href;
    var copyStatus = document.getElementById("copyStatus");
    if(copyStatus) copyStatus.hidden = true;
    contactFallback.hidden = false;
  }
  document.getElementById("copyMessage")
    .addEventListener("click", function(){
      var copyStatus = document.getElementById("copyStatus");
      function copied(ok){
        copyStatus.textContent = ok
          ? "Copied ✓ message"
          : "Copy didn’t work — select the message text " +
            "above and copy it manually.";
        copyStatus.hidden = false;
      }
      if(navigator.clipboard &&
         navigator.clipboard.writeText){
        navigator.clipboard.writeText(contactLastMessage)
          .then(function(){ copied(true); },
                function(){ copied(false); });
      } else {
        var area = document.createElement("textarea");
        area.value = contactLastMessage;
        area.setAttribute("readonly", "");
        area.style.position = "absolute";
        area.style.left = "-9999px";
        document.body.appendChild(area);
        area.select();
        var ok = false;
        try { ok = document.execCommand("copy"); }
        catch(ignore){ ok = false; }
        document.body.removeChild(area);
        copied(ok);
      }
    });
  contactForm.addEventListener("submit", function(e){
    e.preventDefault();
    if(contactSending) return;
    contactFallback.hidden = true;
    function fail(el, message){
      if(el) contactSetError(el, message);
      contactShowStatus("error", message, false);
      if(el) el.focus();
      return false;
    }
    /* Honeypot: real visitors never see or fill this field. */
    if(document.getElementById("f-website").value.trim()){
      return fail(null, "Something looks off with that " +
        "submission. Please check your details and try again.");
    }
    var required = contactKind === "interest"
      ? [[contactEmailEl, "Please add your work email."],
         [contactTopicEl,
          "Please select what you are interested in."]]
      : [[contactNameEl, "Please add your full name."],
         [contactEmailEl, "Please add your work email."],
         [contactCompanyEl, "Please add your company name."],
         [contactTopicEl,
          "Please select what you are interested in."],
         [contactMsgEl, "Please add a short message."]];
    for(var i = 0; i < required.length; i++){
      if(!contactTrim(required[i][0].value)){
        return fail(required[i][0], required[i][1]);
      }
      contactSetError(required[i][0], "");
    }
    if(!contactConsentEl.checked){
      return fail(contactConsentEl,
        "Please tick the box so we can reply to you.");
    }
    contactSetError(contactConsentEl, "");
    var problem = contactValidateEmailField();
    if(problem === "personal"){
      return fail(contactEmailEl, contactBlockedMessage());
    }
    if(problem){
      return fail(contactEmailEl,
        "That email address doesn’t look complete — please " +
        "check it and use your work email.");
    }
    var name = contactCleanSingle(contactNameEl.value);
    var company = contactCleanSingle(contactCompanyEl.value);
    var role = contactCleanSingle(contactRoleEl.value);
    var tools = contactCleanSingle(contactToolsEl.value);
    var message = contactCleanBody(contactMsgEl.value);
    var topic = contactTopicEl.value;
    var topics = ["Request a demo", "PM OS pricing",
      "PM OS (demos now open)",
      "Writer OS waitlist (coming soon)",
      "Public OS waitlist (coming soon)",
      "Suite (coming soon)",
      "Connector waitlist (coming soon)",
      "Partnership", "Other"];
    if(topics.indexOf(topic) === -1){
      return fail(contactTopicEl,
        "Please select what you are interested in.");
    }
    if(contactKind !== "interest" &&
       (contactCodePoints(name) < 2 ||
        !/\p{L}/u.test(name) || /https?:|www\.|@/i.test(name))){
      return fail(contactNameEl, "Please add your full name.");
    }
    if(contactKind !== "interest" &&
       (contactCodePoints(company) < 2 ||
        /https?:|www\.|@/i.test(company))){
      return fail(contactCompanyEl,
        "Please add your company name.");
    }
    var team = contactTeamEl.value;
    /* Data minimisation for the short waitlist form: only
       work email, interest and consent are submitted, with
       the backend's name/message defaults. Anything typed
       into the full form before switching to a waitlist
       topic is neither sent nor put in the email fallback. */
    if(contactKind === "interest"){
      var interestVariant = contactVariantForTopic(topic);
      name = "Waitlist sign-up";
      company = "";
      role = "";
      team = "";
      tools = "";
      message = contactStarters[interestVariant.starter] ||
        "Please add me to the waitlist.";
    }
    var teamSizes = ["1 PM", "2 PMs", "3–5 PMs", "6–10 PMs",
      "10+ PMs", "No PMs yet / other team"];
    if(team && teamSizes.indexOf(team) === -1){
      return fail(contactTeamEl,
        "Please select your product team size.");
    }
    if(contactKind === "interest" && !name){
      name = "Waitlist sign-up";
    }
    if(contactKind === "interest" && !message){
      message = "Please add me to the waitlist.";
    }
    if(contactKind !== "interest" &&
       contactCodePoints(message) < 10){
      return fail(contactMsgEl, "Please add a little more " +
        "detail so we can reply usefully.");
    }
    if(contactLinkCount(message) + contactLinkCount(tools) > 2){
      return fail(contactMsgEl, "Please remove the extra " +
        "links — two at most — and send again.");
    }
    if(contactLooksGibberish(message) ||
       contactLooksGibberish(name) ||
       contactLooksGibberish(company)){
      return fail(contactMsgEl, "That message looks garbled — " +
        "please write a sentence or two about your team.");
    }
    /* Minimum time-to-submit: bots submit instantly. */
    if(contactShownAt &&
       Date.now() - contactShownAt < 2500 &&
       Object.keys(contactInteracted).length < 4){
      return fail(null, "Please take a moment to check your " +
        "details, then send again.");
    }
    var email = contactCleanSingle(contactEmailEl.value);
    var subject = "Clarimeld enquiry — " + topic + " — " + company;
    var body = "New enquiry via clarimeld.com\n" +
      "--------------------------------\n" +
      "Name: " + name + "\n" +
      "Work email: " + email + "\n" +
      "Company: " + company + "\n" +
      "Role / title: " + role + "\n" +
      "Product team size: " + team + "\n" +
      "Interested in: " + topic + "\n" +
      "Current tools / pain point: " + (tools || "—") + "\n" +
      "--------------------------------\n\n" + message;
    contactLastMessage = "To: info@clarimeld.com\nSubject: " +
      subject + "\n\n" + body;
    var mailHref = "mailto:info@clarimeld.com?subject=" +
      contactEncode(subject) + "&body=" + contactEncode(body);
    /* Non-transmitting unless this is explicitly a live
       build: the shipped private preview carries
       data-contact-transport="preview", so it validates
       locally, transmits nothing and never claims
       delivery wherever it is served. A release build
       sets "live" (separate gate: authorised sandbox
       transport proof first); even then the canonical
       /contact path is required as a second guard before
       posting the existing field contract to the existing
       /api/contact.php endpoint. */
    if(contactTransportMode === "preview" ||
       !/(^|\/)contact(\.html)?$/.test(location.pathname)){
      contactShowStatus("preview",
        "This private preview does not send enquiries, so " +
        "nothing has been submitted. You can email " +
        "info@clarimeld.com instead.", true);
      contactShowFallback(mailHref);
      return;
    }
    contactSending = true;
    contactForm.setAttribute("aria-busy", "true");
    contactSubmit.disabled = true;
    contactSubmit.setAttribute("aria-disabled", "true");
    contactShowStatus("pending", "Sending your request…", false);
    function finish(ok){
      contactSending = false;
      contactForm.removeAttribute("aria-busy");
      contactSubmit.disabled = false;
      contactSubmit.removeAttribute("aria-disabled");
      if(ok){
        contactFallback.hidden = true;
        contactForm.reset();
        contactClearAllErrors();
        contactShowStatus("success",
          contactTransportMode === "staging-sink" ? "Thank you. Your enquiry was received by the staging test sink. Nothing was emailed." : "Thank you. Your enquiry has been received. We'll respond by email.", true);
      } else {
        contactShowStatus("error",
          "We couldn't send your request. Please try again " +
          "or email info@clarimeld.com.", true);
        contactShowFallback(mailHref);
      }
    }
    var data = new FormData();
    data.append("name", name);
    data.append("email", email);
    data.append("company", company);
    data.append("role", role);
    data.append("team_size", team);
    data.append("interest", topic);
    data.append("tools", tools);
    data.append("message", message);
    data.append("website", "");
    data.append("consent", "yes");
    if(typeof fetch !== "function"){
      finish(false);
      return;
    }
    /* Delivery is claimed only on the backend's explicit
       positive acknowledgement. Exact original contract
       (api/contact-lib.php contact_handle +
       contact_render_body): the JSON body is
       {"message": "…"}; HTTP 200 with message "Thank you.
       Your message has been sent." is returned only after
       the send succeeds, and every failure is a non-200
       status with a different message. So success requires
       all of: status 200, a JSON content type, a body that
       parses as a JSON object, and that exact message.
       A 200 HTML page, malformed/non-JSON body, a logical
       failure message, any 4xx/5xx, or a network error is
       an error state with the email fallback — never a
       claimed delivery. */
    fetch(contactForm.getAttribute("action"), {
      method: "POST", body: data,
      headers: {"Accept": "application/json"}
    }).then(function(response){
      var contentType = "";
      try {
        contentType = response.headers.get("content-type") || "";
      } catch(ignore){ contentType = ""; }
      return response.text().then(function(text){
        var acknowledged = false;
        if(response.status === 200 &&
           /application\/json/i.test(contentType)){
          try {
            var body = JSON.parse(text);
            acknowledged = !!body &&
              typeof body === "object" &&
              body.message ===
                "Thank you. Your message has been sent.";
          } catch(ignore){ acknowledged = false; }
        }
        return acknowledged;
      });
    }).then(function(acknowledged){
      finish(acknowledged);
    }).catch(function(){
      finish(false);
    });
  });
  /* The button ships disabled so no-JS cannot POST from
     the preview; enable it only now that the submit
     handler above is attached and will intercept. */
  contactSubmit.disabled = false;

  applyContactFromUrl();
  window.addEventListener("popstate", applyContactFromUrl);
})();
