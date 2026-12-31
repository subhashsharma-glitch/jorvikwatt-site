/* Jorvik Watt: small progressive-enhancement script. No tracking. */
(function () {
  "use strict";
  var cfg = window.JORVIK_CONFIG || {};
  var EMAIL = "hello@jorvikwatt.co.uk";

  // Pricing toggle (see assets/js/site-config.js)
  if (cfg.showPricing === false) {
    document.querySelectorAll("[data-pricing]").forEach(function (el) { el.hidden = true; });
  }

  // Mobile navigation
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.getElementById("site-nav");
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && nav.classList.contains("is-open")) {
        nav.classList.remove("is-open");
        toggle.setAttribute("aria-expanded", "false");
        toggle.focus();
      }
    });
  }

  // Enquiry form: POSTs JSON to the Cloudflare Worker set in enquiryEndpoint.
  var form = document.getElementById("enquiry-form");
  if (!form) { return; }
  var status = document.getElementById("form-status");
  var started = document.getElementById("form_started");
  if (started) { started.value = String(Date.now()); }

  function show(msg, kind) {
    if (!status) { return; }
    status.textContent = "";
    status.className = "form-status " + (kind || "");
    if (typeof msg === "string") { status.textContent = msg; }
    else { status.appendChild(msg); }
  }
  function emailFallback(prefix) {
    var span = document.createElement("span");
    span.appendChild(document.createTextNode(prefix + " "));
    var a = document.createElement("a");
    a.href = "mailto:" + EMAIL;
    a.textContent = EMAIL;
    span.appendChild(a);
    span.appendChild(document.createTextNode("."));
    return span;
  }

  // Optional Turnstile widget
  var turnstileLoaded = false;
  if (cfg.turnstileSiteKey) {
    var slot = document.getElementById("turnstile-slot");
    if (slot) {
      var w = document.createElement("div");
      w.className = "cf-turnstile";
      w.setAttribute("data-sitekey", cfg.turnstileSiteKey);
      slot.appendChild(w);
      var s = document.createElement("script");
      s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js";
      s.async = true; s.defer = true;
      s.onload = function () { turnstileLoaded = true; };
      document.head.appendChild(s);
    }
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (!form.checkValidity()) { form.reportValidity(); return; }

    var endpoint = (cfg.enquiryEndpoint || "").trim();
    if (!endpoint) {
      show(emailFallback("The online enquiry form isn't connected yet. Please email us at"), "warn");
      return;
    }

    var v = function (n) { var el = form.elements[n]; return el ? String(el.value || "").trim() : ""; };
    var payload = {
      name: v("name"),
      email: v("email"),
      phone: v("phone"),
      type: v("type"),
      setup: v("setup"),
      message: v("message"),
      consent: !!(form.elements["consent"] && form.elements["consent"].checked),
      website: v("website"),
      form_started: v("form_started"),
      turnstileToken: v("cf-turnstile-response")
    };

    var btn = form.querySelector("button[type=submit]");
    if (btn) { btn.disabled = true; }
    show("Sending your enquiry…", "");

    fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify(payload)
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (data) { return { res: res, data: data }; });
    }).then(function (r) {
      if (r.res.ok && r.data && r.data.ok) {
        form.reset();
        if (started) { started.value = String(Date.now()); }
        show("Thank you. Your enquiry has been sent. We'll reply by email.", "ok");
      } else if (r.res.status === 429) {
        show(emailFallback("Too many enquiries were sent just now. Please wait a minute and try again, or email"), "warn");
      } else if (r.data && r.data.error) {
        show(r.data.error, "warn");
      } else {
        show(emailFallback("Sorry, your enquiry couldn't be sent. Please try again, or email"), "warn");
      }
    }).catch(function () {
      show(emailFallback("Sorry, your enquiry couldn't be sent. Please try again, or email"), "warn");
    }).then(function () {
      if (btn) { btn.disabled = false; }
      if (window.turnstile && turnstileLoaded) { try { window.turnstile.reset(); } catch (err) {} }
      if (status) { status.focus(); }
    });
  });
})();
