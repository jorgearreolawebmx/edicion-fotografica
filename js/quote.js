/* Cotizador automático: tarifas leídas de js/config.js (o del panel administrativo) */
(function () {
  "use strict";
  var CFG = window.SITE_CONFIG;
  var S = CFG.SERVICES;
  var fmt = new Intl.NumberFormat(CFG.LOCALE || "es-MX", { style: "currency", currency: CFG.CURRENCY || "MXN" });
  var fmtShort = new Intl.NumberFormat(CFG.LOCALE || "es-MX", { style: "currency", currency: CFG.CURRENCY || "MXN", minimumFractionDigits: 0, maximumFractionDigits: 2 });
  var nf = new Intl.NumberFormat(CFG.LOCALE || "es-MX");
  var MAX = Number(CFG.MAX_PHOTOS) || 20000;
  var c = function (mxn) { return Math.round(Number(mxn) * 100); };
  var dep = function () { var d = Number(CFG.DEPOSIT_PERCENT); return isFinite(d) ? d : 50; };

  /* ---------- Motor de precios (centavos enteros, sin errores de redondeo) ---------- */
  var Pricing = {
    /** Precio unitario (centavos) de un servicio por foto según la cantidad */
    unitCents: function (key, qty) {
      var s = S[key];
      var min = Number(s.minQty) || 0;
      return (min > 0 && qty < min) ? c(s.belowMinUnitPrice) : c(s.unitPrice);
    },
    /** Total del servicio base en centavos, o null si la cantidad no es válida */
    totalCents: function (key, qty) {
      var s = S[key];
      if (!s || !Number.isInteger(qty) || qty < 1 || qty > MAX) return null;
      if (s.type === "perPhoto") return qty * Pricing.unitCents(key, qty);
      if (qty <= s.minimumUpTo) return c(s.minimumPrice);
      if (qty <= s.packageQty) return c(s.minimumPrice) + (qty - s.minimumUpTo) * c(s.tierRate);
      return Pricing.totalCents(key, s.packageQty) + (qty - s.packageQty) * c(s.overRate);
    },
    montageCents: function (n) { return n * c(CFG.EXTRA_PRICES.fotomontaje); },
    split: function (cents) {
      var deposit = Math.round(cents * dep() / 100);
      return { deposit: deposit, balance: cents - deposit };
    }
  };
  window.Pricing = Pricing;
  var money = function (cents) { return fmt.format(cents / 100); };
  var moneyShort = function (cents) { return fmtShort.format(cents / 100); };

  /* ---------- Precios en el resto de la página ---------- */
  function fillPagePrices() {
    var R = S.revelado, T = S.retrato;
    var priceMap = {
      "revelado-package": Pricing.totalCents("revelado", R.packageQty),
      "revelado-min": c(R.minimumPrice),
      retrato: c(T.unitPrice),
      "retrato-below": c(T.belowMinUnitPrice),
      editorial: c(S.editorial.unitPrice),
      fotomontaje: c(CFG.EXTRA_PRICES.fotomontaje)
    };
    var qtyMap = { "revelado-package": R.packageQty, "revelado-minupto": R.minimumUpTo, "revelado-min": 1, "retrato-min": T.minQty };
    document.querySelectorAll("[data-price]").forEach(function (el) {
      var v = priceMap[el.getAttribute("data-price")];
      if (v != null) el.textContent = moneyShort(v);
    });
    document.querySelectorAll("[data-qty]").forEach(function (el) {
      var v = qtyMap[el.getAttribute("data-qty")];
      if (v != null) el.textContent = nf.format(v);
    });
    document.querySelectorAll("[data-if-retrato-min]").forEach(function (el) { el.hidden = !(Number(T.minQty) > 0); });
    return priceMap;
  }

  /* ---------- Formulario ---------- */
  var form = document.getElementById("quoteForm");
  if (!form) { fillPagePrices(); return; }
  var choices = document.getElementById("serviceChoices");
  var extrasBox = document.getElementById("extras");
  var qtyInput = document.getElementById("qty");
  var qtyWrap = qtyInput.closest(".qty");
  var help = document.getElementById("qtyHelp");
  var quick = document.getElementById("quickQty");
  var out = {};
  form.querySelectorAll("[data-out]").forEach(function (el) { out[el.getAttribute("data-out")] = el; });

  var QUICK = { revelado: [100, 300, 500, 1000], retrato: [10, 25, 50, 100], editorial: [5, 10, 20, 50] };
  var DEFAULT_QTY = { revelado: 500, retrato: 50, editorial: 10 };
  var lastQty = {};

  function service() { var r = form.querySelector('input[name="service"]:checked'); return r ? r.value : "revelado"; }
  function intVal(input) {
    var raw = String(input.value).trim();
    return /^\d+$/.test(raw) ? parseInt(raw, 10) : NaN;
  }
  function selected() {
    return Array.prototype.map.call(form.querySelectorAll('input[name="extras"]:checked'), function (cb) {
      return CFG.EXTRAS.filter(function (x) { return x.id === cb.value; })[0];
    });
  }
  function renderQuick(key) {
    quick.innerHTML = QUICK[key].map(function (q) { return '<button type="button" data-q="' + q + '">' + nf.format(q) + " fotos</button>"; }).join("");
  }

  function renderChoices(priceMap) {
    var R = S.revelado, T = S.retrato, E = S.editorial;
    var current = service();
    var desc = {
      revelado: "Lightroom Classic · " + nf.format(R.packageQty) + " fotos por " + moneyShort(priceMap["revelado-package"]),
      retrato: Number(T.minQty) > 0 ? moneyShort(c(T.unitPrice)) + "/foto a partir de " + nf.format(T.minQty) + " fotos en adelante · menos: " + moneyShort(c(T.belowMinUnitPrice)) + "/foto" : "Photoshop · por fotografía",
      editorial: Number(E.minQty) > 0 ? moneyShort(c(E.unitPrice)) + "/foto a partir de " + nf.format(E.minQty) + " fotos en adelante · menos: " + moneyShort(c(E.belowMinUnitPrice)) + "/foto" : "Photoshop · por fotografía"
    };
    var tag = {
      revelado: "desde " + moneyShort(priceMap["revelado-min"]),
      retrato: moneyShort(priceMap.retrato) + " / foto",
      editorial: moneyShort(priceMap.editorial) + " / foto"
    };
    choices.innerHTML = Object.keys(S).map(function (k) {
      return '<div class="choice"><input type="radio" name="service" id="svc-' + k + '" value="' + k + '"' + (k === current || (!form.querySelector('input[name="service"]') && k === "revelado") ? " checked" : "") + ">" +
        '<label for="svc-' + k + '"><strong>' + S[k].short + "</strong><span>" + desc[k] + "</span><em>" + tag[k] + "</em></label></div>";
    }).join("");
  }

  function renderExtras() {
    var checked = selected().map(function (x) { return x.id; });
    var mq = document.getElementById("montageQty");
    var mqv = mq ? mq.value : "1";
    extrasBox.innerHTML = CFG.EXTRAS.map(function (x) {
      var price = x.priced && CFG.EXTRA_PRICES[x.id] != null ? ' <small class="check__price">desde ' + moneyShort(c(CFG.EXTRA_PRICES[x.id])) + "/foto</small>" : "";
      return '<label class="check"><input type="checkbox" name="extras" value="' + x.id + '"' + (checked.indexOf(x.id) > -1 ? " checked" : "") + "> <span>" + x.label + price + "</span></label>";
    }).join("") +
      '<div class="montage" id="montageBox" hidden><label for="montageQty">¿Cuántas fotos llevan fotomontaje?</label>' +
      '<input id="montageQty" type="number" inputmode="numeric" min="1" step="1" value="' + mqv + '">' +
      '<p>Precio base de ' + moneyShort(c(CFG.EXTRA_PRICES.fotomontaje)) + ' MXN por foto. Puede aumentar según la complejidad; se confirma al revisar las imágenes.</p></div>';
  }

  function ruleText(key, qty) {
    var s = S[key];
    if (s.type === "perPhoto") {
      var min = Number(s.minQty) || 0;
      if (!min) return moneyShort(c(s.unitPrice)) + " MXN por fotografía.";
      if (qty && qty < min) return "Menos de " + nf.format(min) + " fotos: " + moneyShort(c(s.belowMinUnitPrice)) + " MXN por foto. A partir de " + nf.format(min) + " fotos en adelante: " + moneyShort(c(s.unitPrice)) + " MXN por foto.";
      return moneyShort(c(s.unitPrice)) + " MXN por foto a partir de " + nf.format(min) + " fotografías.";
    }
    if (qty && qty <= s.minimumUpTo) return "Tarifa mínima de " + moneyShort(c(s.minimumPrice)) + " MXN de 1 a " + nf.format(s.minimumUpTo) + " fotografías.";
    if (qty && qty <= s.packageQty) return moneyShort(c(s.minimumPrice)) + " (primeras " + nf.format(s.minimumUpTo) + ") + " + moneyShort(c(s.tierRate)) + " por cada foto adicional hasta " + nf.format(s.packageQty) + ".";
    if (qty) return "Paquete de " + nf.format(s.packageQty) + " fotos (" + moneyShort(Pricing.totalCents(key, s.packageQty)) + ") + " + moneyShort(c(s.overRate)) + " por cada foto adicional.";
    return "Mínimo " + moneyShort(c(s.minimumPrice)) + " hasta " + nf.format(s.minimumUpTo) + " fotos.";
  }

  var state = null;
  function update() {
    var key = service(), s = S[key], qty = intVal(qtyInput);
    var base = Pricing.totalCents(key, qty);
    var ex = selected();
    var hasMontage = ex.some(function (x) { return x.id === "fotomontaje"; });
    var unpriced = ex.filter(function (x) { return !x.priced; });
    var mBox = document.getElementById("montageBox"), mInput = document.getElementById("montageQty");
    mBox.hidden = !hasMontage;
    var mQty = hasMontage ? intVal(mInput) : 0;
    var mValid = !hasMontage || (Number.isInteger(mQty) && mQty >= 1 && mQty <= MAX);
    mInput.classList.toggle("is-invalid", hasMontage && !mValid);

    out.service.textContent = s.name;
    out.rule.textContent = ruleText(key, base === null ? 0 : qty);
    out.depositPct.textContent = dep();
    out.unitLabel.textContent = s.type === "perPhoto" ? "Precio por foto" : "Promedio por foto";

    var empty = function () {
      ["total", "qty", "unit", "deposit", "balance", "montage"].forEach(function (k) { out[k].textContent = "—"; out[k].classList.add("is-empty-value"); });
      state = null;
    };
    if (base === null) {
      help.textContent = isNaN(qty) || qty < 1 ? "Introduce una cantidad válida de fotografías (número entero, mínimo 1)." : "Para más de " + nf.format(MAX) + " fotografías solicita una cotización personalizada.";
      help.classList.add("is-error"); qtyWrap.classList.add("is-invalid"); qtyInput.setAttribute("aria-invalid", "true");
      empty();
    } else if (!mValid) {
      help.textContent = "Indica cuántas fotos llevan fotomontaje (mínimo 1).";
      help.classList.add("is-error");
      empty();
    } else {
      help.classList.remove("is-error"); qtyWrap.classList.remove("is-invalid"); qtyInput.removeAttribute("aria-invalid");
      var unit = s.type === "perPhoto" ? Pricing.unitCents(key, qty) : null;
      if (s.type === "tiered" && qty <= s.minimumUpTo) help.textContent = "Hasta " + nf.format(s.minimumUpTo) + " fotografías aplica la tarifa mínima de " + moneyShort(c(s.minimumPrice)) + " MXN.";
      else if (s.type === "tiered") help.textContent = "Promedio de " + money(Math.round(base / qty)) + " por fotografía.";
      else if (Number(s.minQty) > 0 && qty < s.minQty) help.textContent = "Con menos de " + nf.format(s.minQty) + " fotos el precio es de " + moneyShort(unit) + " por foto. A partir de " + nf.format(s.minQty) + " fotos en adelante baja a " + moneyShort(c(s.unitPrice)) + ".";
      else help.textContent = nf.format(qty) + " × " + moneyShort(unit) + " = " + money(base);

      var montage = hasMontage ? Pricing.montageCents(mQty) : 0;
      var total = base + montage;
      var sp = Pricing.split(total);
      ["total", "qty", "unit", "deposit", "balance", "montage"].forEach(function (k) { out[k].classList.remove("is-empty-value"); });
      out.total.textContent = money(total);
      out.qty.textContent = nf.format(qty);
      out.unit.textContent = s.type === "perPhoto" ? money(unit) : money(Math.round(base / qty));
      out.montage.textContent = hasMontage ? nf.format(mQty) + " × " + moneyShort(c(CFG.EXTRA_PRICES.fotomontaje)) + " = " + money(montage) : "—";
      out.deposit.textContent = money(sp.deposit);
      out.balance.textContent = money(sp.balance);
      state = { key: key, qty: qty, base: base, unit: unit, montageQty: hasMontage ? mQty : 0, montage: montage, cents: total, deposit: sp.deposit, balance: sp.balance };
    }
    out.montageRow.hidden = !hasMontage;
    out.totalLabel.textContent = hasMontage ? "Total desde" : "Total";
    out.extrasBox.hidden = unpriced.length === 0 && !hasMontage;
    out.extrasNote.textContent = unpriced.length ? "El trabajo adicional requiere revisión y cotización personalizada." : "El fotomontaje puede aumentar según la complejidad; se confirma al revisar las imágenes.";
    out.extrasList.innerHTML = ex.map(function (x) { return "<li>" + x.label + (x.priced ? " (desde " + moneyShort(c(CFG.EXTRA_PRICES[x.id])) + "/foto)" : "") + "</li>"; }).join("");
    setStatus("");
  }

  function buildMessage() {
    var key = service(), s = S[key];
    var name = document.getElementById("clientName").value.trim();
    var notes = document.getElementById("clientNotes").value.trim();
    var ex = selected();
    var L = ["Hola, quiero solicitar una cotización de edición fotográfica.", ""];
    if (name) L.push("Nombre: " + name);
    L.push("Servicio: " + s.name + " (" + s.software + ")");
    L.push("Cantidad: " + nf.format(state.qty) + " fotografías");
    if (s.type === "perPhoto") L.push("Precio unitario: " + money(state.unit) + " MXN");
    else L.push("Regla: " + ruleText(key, state.qty));
    L.push("Subtotal del servicio: " + money(state.base) + " MXN");
    if (state.montageQty) L.push("Fotomontaje: " + nf.format(state.montageQty) + " foto(s) × " + moneyShort(c(CFG.EXTRA_PRICES.fotomontaje)) + " = " + money(state.montage) + " MXN (precio base, puede subir según complejidad)");
    L.push((state.montageQty ? "Total desde: " : "Total: ") + money(state.cents) + " MXN");
    L.push("Anticipo (" + dep() + "%): " + money(state.deposit) + " MXN");
    L.push("Saldo al entregar (" + (100 - dep()) + "%): " + money(state.balance) + " MXN");
    var unpriced = ex.filter(function (x) { return !x.priced; });
    if (unpriced.length) {
      L.push("", "Trabajos adicionales (requieren revisión y cotización personalizada):");
      unpriced.forEach(function (x) { L.push("- " + x.label); });
    }
    if (notes) L.push("", "Descripción: " + notes);
    return L.join("\n");
  }

  var status = document.getElementById("waStatus");
  function setStatus(msg, warn) { status.textContent = msg; status.classList.toggle("is-warn", !!warn); }

  /* ---------- Eventos ---------- */
  form.addEventListener("change", function (e) {
    if (e.target.name === "service") {
      var prevKey = form.getAttribute("data-prev") || "revelado";
      lastQty[prevKey] = intVal(qtyInput);
      var k = service(), q = lastQty[k];
      qtyInput.value = Number.isInteger(q) && q > 0 ? q : DEFAULT_QTY[k];
      form.setAttribute("data-prev", k);
      renderQuick(k);
    }
    update();
  });
  form.addEventListener("input", function (e) { if (e.target === qtyInput || e.target.id === "montageQty") update(); });
  form.addEventListener("submit", function (e) { e.preventDefault(); });
  qtyInput.addEventListener("blur", function () { var q = intVal(qtyInput); if (!isNaN(q) && q > MAX) { qtyInput.value = MAX; update(); } });
  form.querySelectorAll(".qty__btn").forEach(function (b) {
    b.addEventListener("click", function () {
      var q = intVal(qtyInput); if (isNaN(q)) q = 0;
      qtyInput.value = Math.max(1, Math.min(MAX, q + Number(b.getAttribute("data-step"))));
      update();
    });
  });
  quick.addEventListener("click", function (e) { var b = e.target.closest("[data-q]"); if (b) { qtyInput.value = b.getAttribute("data-q"); update(); } });

  document.getElementById("waSend").addEventListener("click", function () {
    if (!state) { setStatus("Revisa la cantidad de fotografías antes de enviar la cotización.", true); qtyInput.focus(); return; }
    if (!window.WA || !window.WA.isConfigured()) {
      setStatus("El número de WhatsApp aún no está configurado. Mientras tanto puedes copiar el resumen con el botón de arriba.", true);
      return;
    }
    window.open(window.WA.url(buildMessage()), "_blank", "noopener");
    setStatus("Abriendo WhatsApp con tu cotización…");
  });
  document.getElementById("copySummary").addEventListener("click", function () {
    if (!state) { setStatus("Revisa la cantidad de fotografías para generar el resumen.", true); return; }
    var text = buildMessage(), done = function () { setStatus("Resumen copiado al portapapeles."); };
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(done, function () { fallbackCopy(text); done(); });
    else { fallbackCopy(text); done(); }
  });
  function fallbackCopy(text) {
    var ta = document.createElement("textarea");
    ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select();
    try { document.execCommand("copy"); } catch (err) { /* sin soporte */ }
    document.body.removeChild(ta);
  }
  document.addEventListener("click", function (e) {
    var a = e.target.closest("[data-select-service]");
    if (!a) return;
    var r = document.getElementById("svc-" + a.getAttribute("data-select-service"));
    if (r && !r.checked) { r.checked = true; r.dispatchEvent(new Event("change", { bubbles: true })); }
  });

  window.QuoteDebug = { buildMessage: function () { return state ? buildMessage() : null; }, state: function () { return state; } };

  function renderAll() {
    var pm = fillPagePrices();
    renderChoices(pm);
    renderExtras();
    update();
  }
  window.addEventListener("siteconfig", renderAll);
  renderAll();
  renderQuick(service());
  form.setAttribute("data-prev", service());
  update();
})();
