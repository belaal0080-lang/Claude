/* Axium Media Press: site behaviour (no dependencies) */
(function () {
  "use strict";

  var C = window.AXIUM || {};
  var doc = document;
  doc.documentElement.classList.remove("no-js");

  var $ = function (s, ctx) { return (ctx || doc).querySelector(s); };
  var $$ = function (s, ctx) { return Array.prototype.slice.call((ctx || doc).querySelectorAll(s)); };

  function money(n) {
    var cur = C.currency || "$";
    return cur + Number(n).toLocaleString("en-US");
  }

  /* ---------- Fill prices, emails and booking links from config ---------- */
  $$("[data-price]").forEach(function (el) {
    var key = el.getAttribute("data-price");
    var p = C.packages && C.packages[key];
    if (p) el.textContent = Number(p.price).toLocaleString("en-US");
  });
  $$("[data-price-label]").forEach(function (el) {
    var p = C.packages && C.packages[el.getAttribute("data-price-label")];
    if (p) { el.textContent = p.priceLabel || ""; el.hidden = !p.priceLabel; }
  });
  $$("[data-addon-price]").forEach(function (el) {
    var a = C.addons && C.addons[el.getAttribute("data-addon-price")];
    if (a) el.textContent = money(a.price);
  });
  $$("[data-currency]").forEach(function (el) { el.textContent = C.currency || "$"; });
  if (C.email) {
    $$("[data-email]").forEach(function (el) {
      el.setAttribute("href", "mailto:" + C.email);
      if (el.hasAttribute("data-email-text")) el.textContent = C.email;
    });
  }
  $$("[data-book]").forEach(function (el) {
    if (C.bookingUrl) {
      el.setAttribute("href", C.bookingUrl);
      el.setAttribute("target", "_blank");
      el.setAttribute("rel", "noopener");
    }
  });
  $$("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });

  /* ---------- Announcement bar ---------- */
  var announce = $(".announce");
  if (announce) {
    try { if (sessionStorage.getItem("axium-announce") === "hidden") announce.classList.add("is-hidden"); } catch (e) {}
    var close = $(".announce-close", announce);
    if (close) close.addEventListener("click", function () {
      announce.classList.add("is-hidden");
      try { sessionStorage.setItem("axium-announce", "hidden"); } catch (e) {}
    });
  }

  /* ---------- Mobile menu ---------- */
  var menu = $(".mobile-menu");
  var toggle = $(".menu-toggle");
  var lastFocus = null;
  function openMenu() {
    if (!menu) return;
    lastFocus = doc.activeElement;
    menu.classList.add("is-open");
    menu.setAttribute("aria-hidden", "false");
    toggle && toggle.setAttribute("aria-expanded", "true");
    doc.body.style.overflow = "hidden";
    var first = $("a, button", $(".mobile-menu-panel", menu));
    first && first.focus();
  }
  function closeMenu() {
    if (!menu) return;
    menu.classList.remove("is-open");
    menu.setAttribute("aria-hidden", "true");
    toggle && toggle.setAttribute("aria-expanded", "false");
    doc.body.style.overflow = "";
    lastFocus && lastFocus.focus();
  }
  toggle && toggle.addEventListener("click", openMenu);
  $$("[data-close-menu]").forEach(function (el) { el.addEventListener("click", closeMenu); });
  doc.addEventListener("keydown", function (e) { if (e.key === "Escape" && menu && menu.classList.contains("is-open")) closeMenu(); });

  /* ---------- Reveal on scroll ---------- */
  var revealEls = $$(".reveal");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add("is-in"); });
  }

  /* ---------- Count-up numbers ---------- */
  var counters = $$("[data-count]");
  function runCount(el) {
    var target = parseFloat(el.getAttribute("data-count"));
    var suffix = el.getAttribute("data-suffix") || "";
    var dur = 1400, start = null;
    function tick(ts) {
      if (!start) start = ts;
      var p = Math.min((ts - start) / dur, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(target * eased).toLocaleString("en-US") + suffix;
      if (p < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }
  if (counters.length && "IntersectionObserver" in window && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { runCount(en.target); cio.unobserve(en.target); } });
    }, { threshold: 0.4 });
    counters.forEach(function (el) { cio.observe(el); });
  }

  /* ---------- Sticky mobile CTA ---------- */
  var sticky = $(".sticky-cta");
  if (sticky) {
    doc.body.classList.add("has-sticky");
    var heroEl = $(".hero");
    var hideZones = $$("[data-hide-sticky]");
    var onScroll = function () {
      var y = window.scrollY;
      var heroBottom = heroEl ? heroEl.offsetTop + heroEl.offsetHeight - 80 : 500;
      var inHide = hideZones.some(function (z) {
        var r = z.getBoundingClientRect();
        return r.top < window.innerHeight && r.bottom > 0;
      });
      sticky.classList.toggle("is-visible", y > heroBottom && !inHide);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  /* ---------- Services jump nav: highlight current section ---------- */
  var jumpLinks = $$(".jump-nav a");
  if (jumpLinks.length && "IntersectionObserver" in window) {
    var map = {};
    jumpLinks.forEach(function (a) { map[a.getAttribute("href").slice(1)] = a; });
    var jio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting && map[en.target.id]) {
          jumpLinks.forEach(function (a) { a.classList.remove("active"); });
          map[en.target.id].classList.add("active");
          map[en.target.id].scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
        }
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    Object.keys(map).forEach(function (id) { var s = doc.getElementById(id); s && jio.observe(s); });
  }

  /* ---------- Form helpers ---------- */
  function validateField(input) {
    var field = input.closest(".field");
    var ok = input.checkValidity();
    if (input.type === "email" && input.value) ok = ok && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.value);
    input.classList.toggle("invalid", !ok);
    field && field.classList.toggle("has-error", !ok);
    return ok;
  }
  function validateScope(scope) {
    var inputs = $$("input[required], select[required], textarea[required], input[type=email]", scope);
    var firstBad = null;
    inputs.forEach(function (i) { if (!validateField(i) && !firstBad) firstBad = i; });
    if (firstBad) firstBad.focus();
    return !firstBad;
  }
  $$("input, select, textarea").forEach(function (i) {
    i.addEventListener("blur", function () { if (i.value || i.classList.contains("invalid")) validateField(i); });
    i.addEventListener("input", function () { if (i.classList.contains("invalid")) validateField(i); });
  });

  function sendLead(subject, data) {
    // Returns a promise that resolves true if sent to the endpoint,
    // or opens the email app (mailto fallback) and resolves false.
    var lines = Object.keys(data).map(function (k) { return k + ": " + data[k]; });
    var mailto = function () {
      var href = "mailto:" + (C.email || "") + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(lines.join("\n"));
      window.location.href = href;
      return false;
    };
    if (!C.formEndpoint) return Promise.resolve(mailto());
    var payload = Object.assign({ _subject: subject }, data);
    return fetch(C.formEndpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify(payload)
    }).then(function (r) { if (!r.ok) throw new Error("bad status"); return true; })
      .catch(function () { return mailto(); });
  }

  /* ---------- Contact form ---------- */
  var contactForm = $("[data-form='contact']");

  // "Book a call" without a booking URL: turn the contact form into a call request
  function prefillCall() {
    if (!contactForm) return;
    var sel = $("#c-interest", contactForm);
    if (sel) sel.value = "A free strategy call";
    var msg = $("#c-msg", contactForm);
    if (msg && !msg.value) msg.value = "I'd like to book a free 20-minute strategy call. Times that usually suit me: ";
    var h = $("h2", contactForm);
    if (h) h.textContent = "Request your free strategy call";
  }
  if (contactForm) {
    if (new URLSearchParams(window.location.search).get("call") === "1") prefillCall();
    if (!C.bookingUrl) {
      $$("[data-book]").forEach(function (a) {
        a.addEventListener("click", function (e) {
          e.preventDefault();
          prefillCall();
          var target = $("#book");
          if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
          setTimeout(function () { var n = $("#c-name"); n && n.focus({ preventScroll: true }); }, 450);
        });
      });
    }
  }

  if (contactForm) {
    contactForm.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!validateScope(contactForm)) return;
      var fd = new FormData(contactForm);
      var data = {};
      fd.forEach(function (v, k) { data[k] = v; });
      var btn = $("button[type=submit]", contactForm);
      btn.disabled = true; btn.textContent = "Sending…";
      sendLead("New enquiry from " + (data.Name || "website"), data).then(function () {
        contactForm.hidden = true;
        var ok = $("[data-contact-success]");
        if (ok) { ok.hidden = false; ok.focus(); }
      });
    });
  }

  /* ---------- Order / brief form (get-featured.html) ---------- */
  var order = $("[data-form='order']");
  if (order) initOrder(order);

  function initOrder(form) {
    var steps = $$(".form-step", form);
    var stepperItems = $$(".stepper li");
    var current = 0;

    // Pre-select package from ?package=
    var params = new URLSearchParams(window.location.search);
    var pre = params.get("package");
    if (pre && C.packages && C.packages[pre]) {
      var r = $("input[name='package'][value='" + pre + "']", form);
      if (r) r.checked = true;
    }
    var preService = params.get("service");
    if (preService) {
      var g = $("select[name='goal']", form);
      if (g) { Array.prototype.forEach.call(g.options, function (o) { if (o.value === preService) g.value = preService; }); }
    }

    function selectedPackage() {
      var r = $("input[name='package']:checked", form);
      return r ? r.value : null;
    }
    function selectedAddons() {
      return $$("input[name='addons']:checked", form).map(function (i) { return i.value; });
    }

    function renderSummary() {
      var key = selectedPackage();
      var p = key && C.packages[key];
      var list = $("[data-summary-lines]");
      var total = 0;
      var html = "";
      if (p) {
        total += p.price;
        html += '<div class="summary-line"><span><b>' + p.name + " package</b><br><span class=\"muted small\">" + p.turnaround + "</span></span><b>" + (p.priceLabel ? p.priceLabel + " " : "") + money(p.price) + "</b></div>";
      } else {
        html += '<div class="summary-line"><span class="muted">Choose a package to see your total</span></div>';
      }
      selectedAddons().forEach(function (k) {
        var a = C.addons[k];
        if (!a) return;
        total += a.price;
        html += '<div class="summary-line"><span>' + a.name + "</span><b>" + money(a.price) + "</b></div>";
      });
      html += '<div class="summary-line"><span>Strategy call + editor-written draft</span><span class="free">INCLUDED</span></div>';
      html += '<div class="summary-line"><span>Unlimited revisions before publishing</span><span class="free">INCLUDED</span></div>';
      html += '<div class="summary-line"><span>“As Featured In” badge kit</span><span class="free">INCLUDED</span></div>';
      if (list) list.innerHTML = html;
      var t = $("[data-summary-total]");
      if (t) t.textContent = (p && p.priceLabel ? p.priceLabel + " " : "") + money(total);
      var cta = $("[data-submit-label]");
      if (cta) cta.textContent = p ? "Send my brief · " + money(total) : "Send my brief";
    }
    $$("input[name='package'], input[name='addons']", form).forEach(function (i) { i.addEventListener("change", renderSummary); });
    renderSummary();

    function showStep(i) {
      current = Math.max(0, Math.min(i, steps.length - 1));
      steps.forEach(function (s, idx) { s.classList.toggle("active", idx === current); });
      stepperItems.forEach(function (li, idx) {
        li.classList.toggle("active", idx === current);
        li.classList.toggle("done", idx < current);
      });
      if (current === steps.length - 1) renderReview();
      var top = form.getBoundingClientRect().top + window.scrollY - 110;
      if (window.scrollY > top) window.scrollTo({ top: top, behavior: "smooth" });
      var h = $("h2", steps[current]);
      if (h) { h.setAttribute("tabindex", "-1"); h.focus({ preventScroll: true }); }
    }

    function stepValid(idx) {
      var s = steps[idx];
      if ($("input[name='package']", s) && !selectedPackage()) {
        var err = $("[data-package-error]", s);
        if (err) err.hidden = false;
        return false;
      }
      return validateScope(s);
    }
    $$("[data-next]", form).forEach(function (b) {
      b.addEventListener("click", function () { if (stepValid(current)) showStep(current + 1); });
    });
    $$("[data-prev]", form).forEach(function (b) { b.addEventListener("click", function () { showStep(current - 1); }); });
    $$("input[name='package']", form).forEach(function (i) {
      i.addEventListener("change", function () { var err = $("[data-package-error]", form); if (err) err.hidden = true; });
    });

    function collect() {
      var fd = new FormData(form);
      var key = selectedPackage();
      var p = C.packages[key] || {};
      var addons = selectedAddons().map(function (k) { return C.addons[k] ? C.addons[k].name : k; });
      var total = (p.price || 0) + selectedAddons().reduce(function (s, k) { return s + (C.addons[k] ? C.addons[k].price : 0); }, 0);
      return {
        "Package": p.name ? p.name + " (" + money(p.price) + ")" : "",
        "Add-ons": addons.length ? addons.join(", ") : "None",
        "Estimated total": money(total),
        "Name": fd.get("name") || "",
        "Email": fd.get("email") || "",
        "Phone": fd.get("phone") || "",
        "Brand / business": fd.get("brand") || "",
        "Website": fd.get("website") || "",
        "Main goal": fd.get("goal") || "",
        "Story / angle": fd.get("story") || "",
        "Dream outlets": fd.get("outlets") || "",
        "Timing": fd.get("timing") || ""
      };
    }
    function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
    function renderReview() {
      var box = $("[data-review]");
      if (!box) return;
      var d = collect();
      box.innerHTML = "<dl>" + Object.keys(d).filter(function (k) { return d[k]; }).map(function (k) {
        return "<dt>" + esc(k) + "</dt><dd>" + esc(d[k]) + "</dd>";
      }).join("") + "</dl>";
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!validateScope(steps[current])) return;
      var data = collect();
      var key = selectedPackage();
      var btn = $("button[type=submit]", form);
      btn.disabled = true;
      var lbl = $("[data-submit-label]", form);
      if (lbl) lbl.textContent = "Sending…";
      sendLead("New feature order: " + (data["Package"] || "") + " · " + (data["Brand / business"] || data["Name"]), data).then(function (sent) {
        var pay = C.paymentLinks && C.paymentLinks[key];
        if (sent && pay) { window.location.href = pay; return; }
        form.hidden = true;
        $$(".stepper").forEach(function (s) { s.hidden = true; });
        var ok = $("[data-order-success]");
        if (ok) { ok.hidden = false; ok.focus(); }
        var payBtn = $("[data-pay-link]");
        if (payBtn && pay) { payBtn.href = pay; payBtn.hidden = false; }
      });
    });
  }
})();
