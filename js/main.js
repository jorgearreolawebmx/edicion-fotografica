/* Navegación, marca, enlaces de WhatsApp y animaciones de aparición */
(function () {
  "use strict";
  var CFG = window.SITE_CONFIG || {};
  document.documentElement.classList.add("js");

  /* ---- WhatsApp: utilidades compartidas ---- */
  var WA = {
    number: function () { return String(CFG.WHATSAPP_NUMBER || "").replace(/[\s+()-]/g, ""); },
    isConfigured: function () { return /^\d{10,15}$/.test(WA.number()); },
    url: function (text) {
      return "https://wa.me/" + WA.number() + (text ? "?text=" + encodeURIComponent(text) : "");
    }
  };
  window.WA = WA;

  /* ---- Marca y datos de configuración ---- */
  if (CFG.BRAND_NAME) {
    document.querySelectorAll("[data-brand]").forEach(function (el) { el.textContent = CFG.BRAND_NAME; });
    document.title = document.title.replace("Edición Fotográfica", CFG.BRAND_NAME);
  }
  if (CFG.BRAND_TAGLINE) document.querySelectorAll("[data-tagline]").forEach(function (el) { el.textContent = CFG.BRAND_TAGLINE; });
  var dep = Number(CFG.DEPOSIT_PERCENT) || 50;
  document.querySelectorAll("[data-deposit]").forEach(function (el) { el.textContent = dep; });
  document.querySelectorAll("[data-balance-pct]").forEach(function (el) { el.textContent = 100 - dep; });
  if (CFG.DELIVERY_DAYS_REFERENCE) document.querySelectorAll("[data-days]").forEach(function (el) { el.textContent = CFG.DELIVERY_DAYS_REFERENCE; });
  var y = document.getElementById("year");
  if (y) y.textContent = new Date().getFullYear();

  /* ---- Enlaces generales de WhatsApp ---- */
  document.querySelectorAll("[data-wa-link]").forEach(function (a) {
    if (WA.isConfigured()) {
      a.href = WA.url("Hola, me interesa cotizar un servicio de edición fotográfica.");
      a.target = "_blank";
      a.rel = "noopener";
    } else {
      a.href = "#cotizador";
      a.title = "WhatsApp pendiente de configurar";
      var t = a.querySelector("[data-wa-text]");
      if (t && a.classList.contains("footer__wa")) t.textContent = "WhatsApp (pendiente de configurar)";
    }
  });

  /* ---- Navegación ---- */
  var nav = document.getElementById("nav");
  var toggle = document.getElementById("menuToggle");
  var menu = document.getElementById("menu");

  function setMenu(open) {
    nav.classList.toggle("is-open", open);
    document.body.classList.toggle("menu-open", open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
  }
  toggle.addEventListener("click", function () { setMenu(!nav.classList.contains("is-open")); });
  menu.addEventListener("click", function (e) { if (e.target.closest("a")) setMenu(false); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && nav.classList.contains("is-open")) { setMenu(false); toggle.focus(); }
  });
  window.addEventListener("resize", function () { if (window.innerWidth > 980) setMenu(false); });

  function onScroll() { nav.classList.toggle("is-scrolled", window.scrollY > 24); }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* Sección activa en el menú */
  var links = Array.prototype.slice.call(menu.querySelectorAll('a[href^="#"]:not(.btn)'));
  if ("IntersectionObserver" in window) {
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        links.forEach(function (l) { l.classList.toggle("is-current", l.getAttribute("href") === "#" + en.target.id); });
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    links.forEach(function (l) {
      var s = document.querySelector(l.getAttribute("href"));
      if (s) spy.observe(s);
    });
  }

  /* ---- Aparición al hacer scroll ---- */
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var items = document.querySelectorAll(".reveal");
  if (reduce || !("IntersectionObserver" in window)) {
    items.forEach(function (el) { el.classList.add("is-visible"); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("is-visible"); io.unobserve(en.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    items.forEach(function (el) { io.observe(el); });
  }
})();
