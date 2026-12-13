/* Panel administrativo: edita precios y datos guardados en Google Apps Script.
   La contraseña se valida en el servidor (Apps Script); aquí solo se conserva
   en memoria mientras el panel está abierto. */
(function () {
  "use strict";
  var CFG = window.SITE_CONFIG;
  var dlg = document.getElementById("admin");
  var openBtn = document.getElementById("adminOpen");
  if (!dlg || !openBtn) return;
  var loginForm = document.getElementById("adminLogin");
  var form = document.getElementById("adminForm");
  var passInput = document.getElementById("adminPass");
  var loginMsg = document.getElementById("adminLoginMsg");
  var msg = document.getElementById("adminMsg");
  var pkg = document.getElementById("adminPkg");
  var password = null;

  function get(obj, path) { return path.split(".").reduce(function (o, k) { return o == null ? o : o[k]; }, obj); }
  function setPath(obj, path, v) {
    var ks = path.split("."), last = ks.pop();
    ks.forEach(function (k) { obj = obj[k] = obj[k] || {}; });
    obj[last] = v;
  }
  function say(el, text, kind) { el.textContent = text; el.className = "admin__msg" + (kind ? " is-" + kind : ""); }

  function call(body) {
    if (!CFG.APPS_SCRIPT_URL) return Promise.reject(new Error("Falta APPS_SCRIPT_URL en js/config.js"));
    return fetch(CFG.APPS_SCRIPT_URL, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(body)
    }).then(function (r) { return r.json(); });
  }

  function fill() {
    form.querySelectorAll("[data-k]").forEach(function (inp) {
      var v = get(CFG, inp.getAttribute("data-k"));
      if (inp.getAttribute("data-k") === "WHATSAPP_NUMBER" && /X/i.test(String(v))) v = "";
      inp.value = v == null ? "" : v;
    });
    calcPkg();
  }
  function calcPkg() {
    var v = function (k) { return Number(form.querySelector('[data-k="SERVICES.revelado.' + k + '"]').value); };
    var total = v("minimumPrice") + (v("packageQty") - v("minimumUpTo")) * v("tierRate");
    pkg.textContent = isFinite(total) ? "Precio resultante del paquete de " + v("packageQty") + " fotos: $" + total.toLocaleString("es-MX", { minimumFractionDigits: 2 }) + " MXN" : "";
  }
  form.addEventListener("input", calcPkg);

  function collect() {
    var d = { SERVICES: { revelado: {}, retrato: {}, editorial: {} }, EXTRA_PRICES: {} };
    var bad = [];
    form.querySelectorAll("[data-k]").forEach(function (inp) {
      var k = inp.getAttribute("data-k");
      if (inp.hasAttribute("data-text")) { setPath(d, k, inp.value.trim()); return; }
      var n = Number(inp.value);
      if (inp.value === "" || !isFinite(n) || n < 0) { bad.push(inp); return; }
      setPath(d, k, n);
    });
    form.querySelectorAll("[data-k]").forEach(function (inp) { inp.classList.toggle("is-invalid", bad.indexOf(inp) > -1); });
    if (bad.length) { say(msg, "Revisa los campos marcados: deben ser números válidos.", "error"); return null; }
    d.WHATSAPP_NUMBER = d.WHATSAPP_NUMBER.replace(/\D/g, "");
    if (d.WHATSAPP_NUMBER && !/^\d{10,15}$/.test(d.WHATSAPP_NUMBER)) { say(msg, "El WhatsApp debe tener de 10 a 15 dígitos, con código de país.", "error"); return null; }
    return d;
  }

  function open() {
    showLogin();
    if (typeof dlg.showModal === "function") dlg.showModal(); else dlg.setAttribute("open", "");
    setTimeout(function () { (password ? form.querySelector("input") : passInput).focus(); }, 50);
  }
  function close() { if (dlg.open && dlg.close) dlg.close(); else dlg.removeAttribute("open"); }
  function showLogin() {
    var logged = !!password;
    loginForm.hidden = logged; form.hidden = !logged;
    if (logged) fill();
  }

  openBtn.addEventListener("click", open);
  if (/[#&]admin\b/.test(location.hash)) open();

  loginForm.addEventListener("submit", function (e) {
    e.preventDefault();
    var p = passInput.value;
    if (!p) return;
    say(loginMsg, "Verificando…");
    call({ action: "login", password: p }).then(function (r) {
      if (!r.ok) { say(loginMsg, r.error || "No se pudo entrar.", "error"); return; }
      password = p; passInput.value = "";
      say(loginMsg, "");
      if (r.data && window.SiteData) window.SiteData.apply(r.data);
      showLogin();
      say(msg, r.data ? "Datos actuales cargados." : "Aún no hay cambios guardados: se muestran los valores iniciales del sitio.");
    }).catch(function () { say(loginMsg, "No hay conexión con el servidor del panel. Intenta de nuevo.", "error"); });
  });

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var d = collect();
    if (!d) return;
    say(msg, "Guardando…");
    call({ action: "save", password: password, data: d }).then(function (r) {
      if (!r.ok) { say(msg, r.error || "No se pudo guardar.", "error"); return; }
      if (window.SiteData) window.SiteData.apply(r.data);
      fill();
      say(msg, "Cambios guardados. Ya se ven en la página para todos los visitantes.", "ok");
    }).catch(function () { say(msg, "No hay conexión con el servidor del panel. Intenta de nuevo.", "error"); });
  });

  dlg.addEventListener("click", function (e) {
    var a = e.target.closest("[data-admin]");
    if (!a) { if (e.target === dlg) close(); return; }
    var act = a.getAttribute("data-admin");
    if (act === "close") close();
    if (act === "logout") { password = null; showLogin(); say(msg, ""); }
    if (act === "password") {
      var np = document.getElementById("adminNewPass");
      if (np.value.length < 8) { say(msg, "La nueva contraseña debe tener al menos 8 caracteres.", "error"); return; }
      say(msg, "Actualizando contraseña…");
      call({ action: "password", password: password, newPassword: np.value }).then(function (r) {
        if (!r.ok) { say(msg, r.error || "No se pudo cambiar la contraseña.", "error"); return; }
        password = np.value; np.value = "";
        say(msg, "Contraseña actualizada.", "ok");
      }).catch(function () { say(msg, "No hay conexión con el servidor del panel.", "error"); });
    }
  });
})();
