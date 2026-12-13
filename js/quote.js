/* Cotizador automático: tarifas leídas exclusivamente de js/config.js */
(function () {
  "use strict";
  var CFG = window.SITE_CONFIG;
  var S = CFG.SERVICES;
  var fmt = new Intl.NumberFormat(CFG.LOCALE || "es-MX", { style: "currency", currency: CFG.CURRENCY || "MXN" });
  var fmtShort = new Intl.NumberFormat(CFG.LOCALE || "es-MX", { style: "currency", currency: CFG.CURRENCY || "MXN", minimumFractionDigits: 0, maximumFractionDigits: 2 });
  var nf = new Intl.NumberFormat(CFG.LOCALE || "es-MX");
  var MAX = Number(CFG.MAX_PHOTOS) || 20000;
  var DEP = Number(CFG.DEPOSIT_PERCENT) || 50;

  /* ---------- Motor de precios (centavos enteros, sin errores de redondeo) ---------- */
  var Pricing = {
    /** Devuelve el total en centavos o null si la cantidad no es válida */
    totalCents: function (key, qty) {
      var s = S[key];
      if (!s || !Number.isInteger(qty) || qty < 1 || qty > MAX) return null;
      var c = function (mxn) { return Math.round(mxn * 100); };
      if (s.type === "perPhoto") return qty * c(s.unitPrice);
      // Revelado escalonado
      if (qty <= s.minimumUpTo) return c(s.minimumPrice);
      if (qty <= s.packageQty) return c(s.minimumPrice) + (qty - s.minimumUpTo) * c(s.tierRate);
      return Pricing.totalCents(key, s.packageQty) + (qty - s.packageQty) * c(s.overRate);
    },
    split: function (cents) {
      var deposit = Math.round(cents * DEP / 100);
      return { deposit: deposit, balance: cents - deposit };
    }
  };
  window.Pricing = Pricing;
  var money = function (cents) { return fmt.format(cents / 100); };
  var moneyShort = function (cents) { return fmtShort.format(cents / 100); };

  /* ---------- Precios en el resto de la página (desde config) ---------- */
  var R = S.revelado;
  var priceMap = {
    "revelado-package": Pricing.totalCents("revelado", R.packageQty),
    "revelado-min": Math.round(R.minimumPrice * 100),
    retrato: Math.round(S.retrato.unitPrice * 100),
    editorial: Math.round(S.editorial.unitPrice * 100)
  };
  var qtyMap = { "revelado-package": R.packageQty, "revelado-minupto": R.minimumUpTo, "revelado-min": 1 };
  document.querySelectorAll("[data-price]").forEach(function (el) {
    var v = priceMap[el.getAttribute("data-price")];
    if (v != null) el.textContent = moneyShort(v);
  });
  document.querySelectorAll("[data-qty]").forEach(function (el) {
    var v = qtyMap[el.getAttribute("data-qty")];
    if (v != null) el.textContent = nf.format(v);
  });

  /* ---------- Construcción del formulario ---------- */
  var form = document.getElementById("quoteForm");
  if (!form) return;
  var choices = document.getElementById("serviceChoices");
  var extrasBox = document.getElementById("extras");
  var qtyInput = document.getElementById("qty");
  var qtyWrap = qtyInput.closest(".qty");
  var help = document.getElementById("qtyHelp");
  var quick = document.getElementById("quickQty");
  var out = {};
  form.querySelectorAll("[data-out]").forEach(function (el) { out[el.getAttribute("data-out")] = el; });
  out.depositPct.textContent = DEP;

  var desc = {
    revelado: "Lightroom Classic · " + nf.format(R.packageQty) + " fotos por " + moneyShort(priceMap["revelado-package"]),
    retrato: "Photoshop · por fotografía",
    editorial: "Photoshop · por fotografía"
  };
  var priceTag = {
    revelado: "desde " + moneyShort(priceMap["revelado-min"]),
    retrato: moneyShort(priceMap.retrato) + " / foto",
    editorial: moneyShort(priceMap.editorial) + " / foto"
  };
  choices.innerHTML = Object.keys(S).map(function (k, i) {
    return '<div class="choice"><input type="radio" name="service" id="svc-' + k + '" value="' + k + '"' + (i === 0 ? " checked" : "") + '>' +
      '<label for="svc-' + k + '"><strong>' + S[k].short + '</strong><span>' + desc[k] + '</span><em>' + priceTag[k] + '</em></label></div>';
  }).join("");
  extrasBox.innerHTML = CFG.EXTRAS.map(function (x) {
    return '<label class="check"><input type="checkbox" name="extras" value="' + x.id + '"> <span>' + x.label + "</span></label>";
  }).join("");

  var QUICK = { revelado: [100, 300, 500, 1000], retrato: [10, 25, 50, 100], editorial: [5, 10, 20, 50] };
  var DEFAULT_QTY = { revelado: 500, retrato: 10, editorial: 10 };
  var lastQty = {};

  function service() { var r = form.querySelector('input[name="service"]:checked'); return r ? r.value : "revelado"; }
  function readQty() {
    var raw = String(qtyInput.value).trim();
    if (raw === "" || !/^\d+$/.test(raw)) return NaN;
    return parseInt(raw, 10);
  }
  function selectedExtras() {
    return Array.prototype.map.call(form.querySelectorAll('input[name="extras"]:checked'), function (c) {
      return CFG.EXTRAS.filter(function (x) { return x.id === c.value; })[0].label;
    });
  }
  function renderQuick(key) {
    quick.innerHTML = QUICK[key].map(function (q) { return '<button type="button" data-q="' + q + '">' + nf.format(q) + " fotos</button>"; }).join("");
  }

  function ruleText(key, qty) {
    var s = S[key];
    if (s.type === "perPhoto") return moneyShort(s.unitPrice * 100) + " MXN por fotografía. Sin descuentos por volumen.";
    if (qty && qty <= s.minimumUpTo) return "Tarifa mínima de " + moneyShort(s.minimumPrice * 100) + " MXN de 1 a " + nf.format(s.minimumUpTo) + " fotografías.";
    if (qty && qty <= s.packageQty) return moneyShort(s.minimumPrice * 100) + " (primeras " + nf.format(s.minimumUpTo) + ") + " + moneyShort(s.tierRate * 100) + " por cada foto adicional hasta " + nf.format(s.packageQty) + ".";
    if (qty) return "Paquete de " + nf.format(s.packageQty) + " fotos (" + moneyShort(priceMap["revelado-package"]) + ") + " + moneyShort(s.overRate * 100) + " por cada foto adicional.";
    return "Mínimo " + moneyShort(s.minimumPrice * 100) + " hasta " + nf.format(s.minimumUpTo) + " fotos · " + nf.format(s.packageQty) + " fotos por " + moneyShort(priceMap["revelado-package"]) + ".";
  }

  var state = null;
  function update() {
    var key = service(), s = S[key], qty = readQty();
    var cents = Pricing.totalCents(key, qty);
    var extras = selectedExtras();
    out.service.textContent = s.name;
    out.rule.textContent = ruleText(key, cents === null ? 0 : qty);

    if (cents === null) {
      var msg = isNaN(qty) || qty < 1 ? "Introduce una cantidad válida de fotografías (número entero, mínimo 1)." : "Para más de " + nf.format(MAX) + " fotografías solicita una cotización personalizada.";
      help.textContent = msg; help.classList.add("is-error"); qtyWrap.classList.add("is-invalid");
      qtyInput.setAttribute("aria-invalid", "true");
      ["total", "qty", "unit", "deposit", "balance"].forEach(function (k) { out[k].textContent = "—"; out[k].classList.add("is-empty-value"); });
      out.unitLabel.textContent = s.type === "perPhoto" ? "Precio por foto" : "Promedio por foto";
      state = null;
    } else {
      help.classList.remove("is-error"); qtyWrap.classList.remove("is-invalid"); qtyInput.removeAttribute("aria-invalid");
      if (s.type === "tiered" && qty <= s.minimumUpTo) help.textContent = "Hasta " + nf.format(s.minimumUpTo) + " fotografías aplica la tarifa mínima de " + moneyShort(s.minimumPrice * 100) + " MXN.";
      else if (s.type === "tiered") help.textContent = "Promedio de " + money(Math.round(cents / qty)) + " por fotografía.";
      else help.textContent = nf.format(qty) + " × " + moneyShort(s.unitPrice * 100) + " = " + money(cents);
      var sp = Pricing.split(cents);
      ["total", "qty", "unit", "deposit", "balance"].forEach(function (k) { out[k].classList.remove("is-empty-value"); });
      out.total.textContent = money(cents);
      out.qty.textContent = nf.format(qty);
      out.unitLabel.textContent = s.type === "perPhoto" ? "Precio por foto" : "Promedio por foto";
      out.unit.textContent = s.type === "perPhoto" ? money(s.unitPrice * 100) : money(Math.round(cents / qty));
      out.deposit.textContent = money(sp.deposit);
      out.balance.textContent = money(sp.balance);
      state = { key: key, qty: qty, cents: cents, deposit: sp.deposit, balance: sp.balance };
    }
    out.extrasBox.hidden = extras.length === 0;
    out.extrasList.innerHTML = extras.map(function (x) { return "<li>" + x + "</li>"; }).join("");
    setStatus("");
  }

  function buildMessage() {
    var key = service(), s = S[key];
    var name = document.getElementById("clientName").value.trim();
    var notes = document.getElementById("clientNotes").value.trim();
    var extras = selectedExtras();
    var L = [];
    L.push("Hola, quiero solicitar una cotización de edición fotográfica.");
    L.push("");
    if (name) L.push("Nombre: " + name);
    L.push("Servicio: " + s.name + " (" + s.software + ")");
    L.push("Cantidad: " + nf.format(state.qty) + " fotografías");
    if (s.type === "perPhoto") L.push("Precio unitario: " + money(s.unitPrice * 100) + " MXN");
    else L.push("Regla: " + ruleText(key, state.qty));
    L.push("Subtotal: " + money(state.cents) + " MXN");
    L.push("Anticipo (" + DEP + "%): " + money(state.deposit) + " MXN");
    L.push("Saldo al entregar (" + (100 - DEP) + "%): " + money(state.balance) + " MXN");
    if (extras.length) {
      L.push("");
      L.push("Trabajos adicionales (requieren revisión y cotización personalizada):");
      extras.forEach(function (x) { L.push("- " + x); });
    }
    if (notes) { L.push(""); L.push("Descripción: " + notes); }
    return L.join("\n");
  }

  var status = document.getElementById("waStatus");
  function setStatus(msg, warn) {
    status.textContent = msg;
    status.classList.toggle("is-warn", !!warn);
  }

  /* ---------- Eventos ---------- */
  form.addEventListener("change", function (e) {
    if (e.target.name === "service") {
      var prevKey = form.getAttribute("data-prev") || "revelado";
      lastQty[prevKey] = readQty();
      var k = service();
      var q = lastQty[k];
      qtyInput.value = Number.isInteger(q) && q > 0 ? q : DEFAULT_QTY[k];
      form.setAttribute("data-prev", k);
      renderQuick(k);
    }
    update();
  });
  form.addEventListener("input", function (e) { if (e.target === qtyInput) update(); });
  form.addEventListener("submit", function (e) { e.preventDefault(); });
  qtyInput.addEventListener("blur", function () {
    var q = readQty();
    if (!isNaN(q) && q > MAX) { qtyInput.value = MAX; update(); }
  });

  form.querySelectorAll(".qty__btn").forEach(function (b) {
    b.addEventListener("click", function () {
      var q = readQty();
      if (isNaN(q)) q = 0;
      q = Math.max(1, Math.min(MAX, q + Number(b.getAttribute("data-step"))));
      qtyInput.value = q;
      update();
    });
  });
  quick.addEventListener("click", function (e) {
    var b = e.target.closest("[data-q]");
    if (b) { qtyInput.value = b.getAttribute("data-q"); update(); }
  });

  document.getElementById("waSend").addEventListener("click", function () {
    if (!state) { setStatus("Introduce una cantidad válida antes de enviar la cotización.", true); qtyInput.focus(); return; }
    if (!window.WA || !window.WA.isConfigured()) {
      setStatus("El número de WhatsApp aún no está configurado. Mientras tanto puedes copiar el resumen con el botón de arriba.", true);
      return;
    }
    var url = window.WA.url(buildMessage());
    window.open(url, "_blank", "noopener");
    setStatus("Abriendo WhatsApp con tu cotización…");
  });

  document.getElementById("copySummary").addEventListener("click", function () {
    if (!state) { setStatus("Introduce una cantidad válida para generar el resumen.", true); return; }
    var text = buildMessage();
    var done = function () { setStatus("Resumen copiado al portapapeles."); };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(done, function () { fallbackCopy(text); done(); });
    } else { fallbackCopy(text); done(); }
  });
  function fallbackCopy(text) {
    var ta = document.createElement("textarea");
    ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select();
    try { document.execCommand("copy"); } catch (err) { /* sin soporte */ }
    document.body.removeChild(ta);
  }

  /* Botones "Cotizar …" de las tarjetas de servicio */
  document.querySelectorAll("[data-select-service]").forEach(function (a) {
    a.addEventListener("click", function () {
      var r = document.getElementById("svc-" + a.getAttribute("data-select-service"));
      if (r && !r.checked) { r.checked = true; r.dispatchEvent(new Event("change", { bubbles: true })); }
    });
  });

  /* Exponer para pruebas */
  window.QuoteDebug = { buildMessage: function () { return state ? buildMessage() : null; }, state: function () { return state; } };

  renderQuick(service());
  form.setAttribute("data-prev", service());
  update();
})();
