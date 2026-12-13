/**
 * Panel de precios — Edición Fotográfica
 * Web app de Google Apps Script que guarda los precios y datos editables del sitio.
 *  - GET  ?action=get           → datos públicos (precios, WhatsApp, nombre)
 *  - POST {action:"login",password}
 *  - POST {action:"save",password,data}
 *  - POST {action:"password",password,newPassword}
 * La contraseña nunca se guarda en texto: solo su hash SHA-256 con sal.
 * El hash inicial vive en Secreto.gs (no se publica en GitHub).
 */

var PROPS = PropertiesService.getScriptProperties();

function doGet(e) {
  return json_({ ok: true, data: getData_() });
}

function doPost(e) {
  var body;
  try { body = JSON.parse(e.postData.contents); } catch (err) { return json_({ ok: false, error: "Solicitud no válida." }); }

  var cache = CacheService.getScriptCache();
  var fails = Number(cache.get("fails") || 0);
  if (fails >= 8) return json_({ ok: false, error: "Demasiados intentos. Espera 15 minutos." });

  if (!checkPassword_(body.password)) {
    cache.put("fails", String(fails + 1), 900);
    Utilities.sleep(700);
    return json_({ ok: false, error: "Contraseña incorrecta." });
  }
  cache.remove("fails");

  if (body.action === "login") return json_({ ok: true, data: getData_() });

  if (body.action === "save") {
    var res = validate_(body.data);
    if (!res.ok) return json_(res);
    res.data.updatedAt = new Date().toISOString();
    PROPS.setProperty("SITE_DATA", JSON.stringify(res.data));
    return json_({ ok: true, data: res.data });
  }

  if (body.action === "password") {
    var np = String(body.newPassword || "");
    if (np.length < 8) return json_({ ok: false, error: "La nueva contraseña debe tener al menos 8 caracteres." });
    var salt = Utilities.getUuid();
    PROPS.setProperty("PASS_SALT", salt);
    PROPS.setProperty("PASS_HASH", hash_(salt, np));
    return json_({ ok: true });
  }

  return json_({ ok: false, error: "Acción no reconocida." });
}

/** Ejecutar UNA vez desde el editor para autorizar el almacenamiento. */
function autorizar() {
  PROPS.setProperty("AUTORIZADO", new Date().toISOString());
  Logger.log("Listo: el panel de precios ya puede guardar datos.");
}

/* ---------------- utilidades ---------------- */

function getData_() {
  var raw = PROPS.getProperty("SITE_DATA");
  return raw ? JSON.parse(raw) : null; // null → el sitio usa los valores de js/config.js
}

function hash_(salt, pass) {
  var bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, salt + "|" + pass, Utilities.Charset.UTF_8);
  return bytes.map(function (b) { return ("0" + (b & 255).toString(16)).slice(-2); }).join("");
}

function checkPassword_(pass) {
  if (typeof pass !== "string" || !pass) return false;
  var salt = PROPS.getProperty("PASS_SALT") || INITIAL_SALT;
  var stored = PROPS.getProperty("PASS_HASH") || INITIAL_HASH;
  return hash_(salt, pass) === stored;
}

function num_(v, min, max, integer) {
  var n = Number(v);
  if (!isFinite(n) || n < min || n > max) return null;
  if (integer && Math.floor(n) !== n) return null;
  return Math.round(n * 100) / 100;
}

function validate_(d) {
  if (!d || typeof d !== "object") return { ok: false, error: "Datos vacíos." };
  var out = { SERVICES: {} }, e = [];
  var r = d.SERVICES && d.SERVICES.revelado, t = d.SERVICES && d.SERVICES.retrato, ed = d.SERVICES && d.SERVICES.editorial;
  if (!r || !t || !ed) return { ok: false, error: "Faltan servicios." };

  out.SERVICES.revelado = {
    minimumPrice: num_(r.minimumPrice, 0, 1000000),
    minimumUpTo: num_(r.minimumUpTo, 0, 100000, true),
    tierRate: num_(r.tierRate, 0, 100000),
    packageQty: num_(r.packageQty, 1, 100000, true),
    overRate: num_(r.overRate, 0, 100000)
  };
  [["retrato", t], ["editorial", ed]].forEach(function (p) {
    out.SERVICES[p[0]] = {
      unitPrice: num_(p[1].unitPrice, 0, 100000),
      minQty: num_(p[1].minQty, 0, 100000, true),
      belowMinUnitPrice: num_(p[1].belowMinUnitPrice, 0, 100000)
    };
  });
  Object.keys(out.SERVICES).forEach(function (k) {
    Object.keys(out.SERVICES[k]).forEach(function (f) { if (out.SERVICES[k][f] === null) e.push(k + "." + f); });
  });
  if (!e.length && out.SERVICES.revelado.packageQty <= out.SERVICES.revelado.minimumUpTo) e.push("revelado.packageQty debe ser mayor que minimumUpTo");

  out.EXTRA_PRICES = { fotomontaje: num_(d.EXTRA_PRICES && d.EXTRA_PRICES.fotomontaje, 0, 1000000) };
  if (out.EXTRA_PRICES.fotomontaje === null) e.push("EXTRA_PRICES.fotomontaje");

  out.DEPOSIT_PERCENT = num_(d.DEPOSIT_PERCENT, 0, 100, true);
  out.DELIVERY_DAYS_REFERENCE = num_(d.DELIVERY_DAYS_REFERENCE, 1, 365, true);
  if (out.DEPOSIT_PERCENT === null) e.push("DEPOSIT_PERCENT");
  if (out.DELIVERY_DAYS_REFERENCE === null) e.push("DELIVERY_DAYS_REFERENCE");

  var wa = String(d.WHATSAPP_NUMBER || "").replace(/\D/g, "");
  if (wa && !/^\d{10,15}$/.test(wa)) e.push("WHATSAPP_NUMBER (10 a 15 dígitos con código de país)");
  out.WHATSAPP_NUMBER = wa;
  out.BRAND_NAME = String(d.BRAND_NAME || "").trim().slice(0, 60);

  if (e.length) return { ok: false, error: "Revisa estos campos: " + e.join(", ") };
  return { ok: true, data: out };
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
