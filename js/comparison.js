/* Comparador antes / después con zoom: mouse, tacto (pellizco), rueda y teclado */
(function () {
  "use strict";

  /* Todas las parejas son la misma toma: archivo original y versión entregada */
  var PAIRS = [
    { b: "pareja_01_antes_original", a: "pareja_01_despues_retoque", w: 1333, h: 2000, service: "retrato", label: "Retoque de retrato",
      title: "Retrato de pareja", alt: "retrato de pareja",
      notes: [["Piel", "tono unificado y limpieza de imperfecciones, conservando la textura."], ["Color", "balance más cálido y tonos de piel equilibrados entre ambos rostros."], ["Luz y fondo", "exposición corregida y fondo limpio para una imagen lista para entregar."], ["Detalle", "prendas y accesorios con mejor definición y contraste."]] },
    { b: "pareja_02_editorial_antes", a: "pareja_02_editorial_despues", w: 1800, h: 1200, service: "editorial", label: "Retoque editorial",
      title: "Retrato editorial", alt: "retrato editorial de perfil",
      notes: [["Fondo", "sustitución del fondo oscuro por un blanco limpio de estudio."], ["Piel", "retoque detallado y natural, con tono y textura cuidados."], ["Color", "rojos intensos en labios, gargantilla y aretes; cabello con brillo cálido."], ["Acabado", "iluminación y contraste de estilo editorial, listo para impresión."]] },
    { b: "pareja_03_xv_kiosco_antes", a: "pareja_03_xv_kiosco_despues", w: 1067, h: 1600, service: "revelado", label: "Revelado y retoque de evento",
      title: "XV años · kiosco", alt: "quinceañera en un kiosco",
      notes: [["Encuadre", "corrección de perspectiva y recorte para centrar a la quinceañera."], ["Cielo y árboles", "recuperación de colores de otoño y luz del atardecer."], ["Piso", "limpieza de hojas y manchas para un suelo uniforme."], ["Vestido", "tonos rosas más vivos y brillo de la pedrería."]] },
    { b: "pareja_04_xv_vestido_rojo_antes", a: "pareja_04_xv_vestido_rojo_despues", w: 1800, h: 1200, service: "revelado", label: "Revelado y limpieza de fondo",
      title: "XV años · vestido rojo", alt: "quinceañera con vestido rojo",
      notes: [["Fondo", "ventanales y reflejos limpiados para un fondo blanco luminoso."], ["Exposición", "luz pareja en toda la escena, sin zonas oscuras."], ["Color", "rojo del vestido más profundo y madera con tono cálido."], ["Piso", "madera con brillo y tono uniforme en todo el encuadre."]] }
  ];
  var DIR = "assets/comparador/";
  var MAX_Z = 5;

  var box = document.getElementById("compare");
  if (!box) return;
  var range = box.querySelector(".compare__range");
  var imgA = box.querySelector(".compare__after"), imgB = box.querySelector(".compare__before img");
  var levelEl = box.querySelector(".zoom__level");
  var fullBtn = box.querySelector('[data-zoom="full"]');

  var pos = 50, z = 1, tx = 0, ty = 0;
  var pointers = new Map();
  var mode = null;            // "divide" | "pan" | "pinch" | "undecided"
  var start = null;
  var lastTap = { t: 0, x: 0, y: 0 };
  var levelTimer = 0;

  function rect() { return box.getBoundingClientRect(); }

  function setPos(p) {
    pos = Math.max(0, Math.min(100, p));
    box.style.setProperty("--pos", pos + "%");
    range.value = Math.round(pos);
    range.setAttribute("aria-valuetext", Math.round(pos) + "% original visible");
  }
  function posFrom(e) { var r = rect(); return ((e.clientX - r.left) / r.width) * 100; }

  function clampPan() {
    var r = rect();
    tx = Math.min(0, Math.max(r.width - r.width * z, tx));
    ty = Math.min(0, Math.max(r.height - r.height * z, ty));
  }
  function applyZoom(quiet) {
    clampPan();
    box.style.setProperty("--zt", "translate(" + tx.toFixed(1) + "px," + ty.toFixed(1) + "px) scale(" + z.toFixed(3) + ")");
    box.classList.toggle("is-zoomed", z > 1.01);
    if (quiet) return;
    levelEl.textContent = z > 1.01 ? z.toFixed(1).replace(".0", "") + "×" : "1×";
    levelEl.classList.add("is-on");
    clearTimeout(levelTimer);
    levelTimer = setTimeout(function () { levelEl.classList.remove("is-on"); }, 1100);
  }
  function zoomAt(nz, px, py) {
    nz = Math.max(1, Math.min(MAX_Z, nz));
    tx = px - (px - tx) * (nz / z);
    ty = py - (py - ty) * (nz / z);
    z = nz;
    if (z <= 1.01) { z = 1; tx = 0; ty = 0; }
    applyZoom();
  }
  function zoomCenter(factor) { var r = rect(); zoomAt(z * factor, r.width / 2, r.height / 2); }
  function resetZoom(quiet) { z = 1; tx = 0; ty = 0; applyZoom(quiet); }

  function nearHandle(e) {
    var r = rect();
    return Math.abs(e.clientX - (r.left + r.width * pos / 100)) < 34;
  }

  /* ---------- Gestos ---------- */
  box.addEventListener("pointerdown", function (e) {
    if (e.target.closest(".zoom")) return;
    if (e.button !== undefined && e.button !== 0) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointers.size === 2) {
      var p = Array.from(pointers.values()), r = rect();
      mode = "pinch";
      start = { d: Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) || 1, z: z,
        mx: (p[0].x + p[1].x) / 2 - r.left, my: (p[0].y + p[1].y) / 2 - r.top, tx: tx, ty: ty };
      box.classList.remove("is-dragging");
      return;
    }
    if (pointers.size > 2) return;

    start = { x: e.clientX, y: e.clientY, tx: tx, ty: ty, id: e.pointerId };
    if (z > 1.01 && !nearHandle(e)) {
      mode = "pan";
      box.setPointerCapture(e.pointerId);
      box.classList.add("is-panning");
    } else if (e.pointerType === "touch" && z <= 1.01) {
      mode = "undecided";
    } else {
      mode = "divide";
      box.setPointerCapture(e.pointerId);
      box.classList.add("is-dragging");
      setPos(posFrom(e));
    }
  });

  box.addEventListener("pointermove", function (e) {
    if (!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (mode === "pinch" && pointers.size >= 2) {
      e.preventDefault();
      var p = Array.from(pointers.values()), r = rect();
      var d = Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y);
      var mx = (p[0].x + p[1].x) / 2 - r.left, my = (p[0].y + p[1].y) / 2 - r.top;
      var nz = Math.max(1, Math.min(MAX_Z, start.z * d / start.d));
      tx = mx - (start.mx - start.tx) * (nz / start.z);
      ty = my - (start.my - start.ty) * (nz / start.z);
      z = nz;
      applyZoom();
      return;
    }
    if (mode === "undecided") {
      var dx = Math.abs(e.clientX - start.x), dy = Math.abs(e.clientY - start.y);
      if (dx < 6 && dy < 6) return;
      if (dy >= dx) { mode = null; pointers.delete(e.pointerId); return; } // deja hacer scroll a la página
      mode = "divide";
      box.setPointerCapture(e.pointerId);
      box.classList.add("is-dragging");
    }
    if (mode === "divide") { e.preventDefault(); setPos(posFrom(e)); }
    else if (mode === "pan") {
      e.preventDefault();
      tx = start.tx + (e.clientX - start.x);
      ty = start.ty + (e.clientY - start.y);
      applyZoom(true);
    }
  });

  function end(e) {
    var had = pointers.has(e.pointerId);
    pointers.delete(e.pointerId);
    if (!had) return;
    if (e.type === "pointerup" && start && start.id === e.pointerId) {
      var moved = Math.hypot(e.clientX - start.x, e.clientY - start.y);
      if (moved < 8) {
        var now = Date.now();
        if (e.pointerType === "touch" && now - lastTap.t < 320 && Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < 30) {
          toggleZoomAt(e); lastTap.t = 0;
        } else {
          if (mode === "undecided") setPos(posFrom(e));
          lastTap = { t: now, x: e.clientX, y: e.clientY };
        }
      }
    }
    if (pointers.size === 1 && mode === "pinch") {
      var rest = Array.from(pointers.entries())[0];
      start = { x: rest[1].x, y: rest[1].y, tx: tx, ty: ty, id: rest[0] };
      mode = z > 1.01 ? "pan" : null;
      return;
    }
    if (pointers.size === 0) {
      mode = null; start = null;
      box.classList.remove("is-dragging", "is-panning");
    }
  }
  box.addEventListener("pointerup", end);
  box.addEventListener("pointercancel", end);

  function toggleZoomAt(e) {
    var r = rect();
    if (z > 1.01) resetZoom(); else zoomAt(2.5, e.clientX - r.left, e.clientY - r.top);
  }
  box.addEventListener("dblclick", function (e) {
    if (e.target.closest(".zoom")) return;
    e.preventDefault();
    toggleZoomAt(e);
  });

  box.addEventListener("wheel", function (e) {
    if (!e.ctrlKey && z <= 1.01) return;
    e.preventDefault();
    var r = rect();
    zoomAt(z * Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0025)), e.clientX - r.left, e.clientY - r.top);
  }, { passive: false });

  /* ---------- Botones ---------- */
  function setFull(on) {
    box.classList.toggle("is-full", on);
    document.body.classList.toggle("compare-full", on);
    fullBtn.setAttribute("aria-label", on ? "Salir de pantalla completa" : "Pantalla completa");
    fullBtn.setAttribute("aria-pressed", String(on));
    requestAnimationFrame(function () { applyZoom(true); });
  }
  box.querySelector(".zoom").addEventListener("click", function (e) {
    var b = e.target.closest("[data-zoom]");
    if (!b) return;
    var k = b.getAttribute("data-zoom");
    if (k === "in") zoomCenter(1.6);
    else if (k === "out") zoomCenter(1 / 1.6);
    else setFull(!box.classList.contains("is-full"));
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && box.classList.contains("is-full")) setFull(false);
  });
  window.addEventListener("resize", function () { applyZoom(true); });

  range.addEventListener("input", function () { setPos(Number(range.value)); });
  range.addEventListener("keydown", function (e) {
    if (e.key === "+" || e.key === "=") { e.preventDefault(); zoomCenter(1.6); }
    else if (e.key === "-" || e.key === "_") { e.preventDefault(); zoomCenter(1 / 1.6); }
    else if (e.key === "0") { e.preventDefault(); resetZoom(); }
  });
  range.style.pointerEvents = "none";
  setPos(Number(range.value) || 50);
  applyZoom(true);
  box._set = setPos;
  box._state = function () { return { pos: pos, z: z, tx: tx, ty: ty }; };

  /* ---------- Selector de parejas ---------- */
  var tabs = document.querySelectorAll(".pair");
  var svc = document.getElementById("pairService");
  var esc = function (t) { return String(t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var current = 0;

  function choose(i) {
    var p = PAIRS[i];
    current = i;
    tabs.forEach(function (t, k) { t.classList.toggle("is-active", k === i); t.setAttribute("aria-selected", String(k === i)); });
    box.classList.add("is-loading");
    var nb = new Image(), na = new Image(), loaded = 0;
    function ready() {
      if (++loaded < 2 || current !== i) return;
      imgB.src = nb.src; imgA.src = na.src;
      imgA.width = imgB.width = p.w; imgA.height = imgB.height = p.h;
      imgA.alt = "Después: " + p.alt + " editada";
      box.style.setProperty("--ratio", p.w + "/" + p.h);
      box.classList.toggle("is-landscape", p.w > p.h);
      resetZoom(true);
      setPos(50);
      box.classList.remove("is-loading");
    }
    nb.onload = na.onload = nb.onerror = na.onerror = ready;
    nb.src = DIR + p.b + ".webp";
    na.src = DIR + p.a + ".webp";
    if (svc) svc.textContent = p.label;
  }
  tabs.forEach(function (t, i) { t.addEventListener("click", function () { choose(i); }); });

  /* Tarjetas con el detalle de cada edición */
  var cards = document.getElementById("pairCards");
  if (cards) {
    cards.innerHTML = PAIRS.map(function (p, i) {
      return '<article class="pair-card">' +
        '<button type="button" class="pair-card__media" data-show-pair="' + i + '" aria-label="Ver ' + esc(p.title) + ' en el comparador">' +
          '<img src="' + DIR + p.b + '.webp" alt="" loading="lazy" width="' + p.w + '" height="' + p.h + '">' +
          '<img src="' + DIR + p.a + '.webp" alt="' + esc("Después: " + p.alt + " editada") + '" loading="lazy" width="' + p.w + '" height="' + p.h + '">' +
          '<span class="pair-card__tag pair-card__tag--b">Antes</span><span class="pair-card__tag pair-card__tag--a">Después</span>' +
        '</button>' +
        '<div class="pair-card__body">' +
          '<p class="pair__service">' + esc(p.label) + '</p>' +
          '<h3>' + esc(p.title) + '</h3>' +
          '<ul class="list list--compact">' + p.notes.map(function (n) { return "<li><strong>" + esc(n[0]) + ":</strong> " + esc(n[1]) + "</li>"; }).join("") + '</ul>' +
          '<div class="pair-card__actions">' +
            '<button type="button" class="btn btn--ghost btn--sm" data-show-pair="' + i + '">Ver con la barrita</button>' +
            '<a class="btn btn--primary btn--sm" href="#cotizador" data-select-service="' + p.service + '">Cotizar este servicio</a>' +
          '</div>' +
        '</div>' +
      '</article>';
    }).join("");
    cards.addEventListener("click", function (e) {
      var b = e.target.closest("[data-show-pair]");
      if (!b) return;
      choose(Number(b.getAttribute("data-show-pair")));
      document.getElementById("inicio").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    });
  }

  window.addEventListener("load", function () {
    setTimeout(function () {
      PAIRS.slice(1).forEach(function (p) { new Image().src = DIR + p.b + ".webp"; new Image().src = DIR + p.a + ".webp"; });
    }, 800);
  });
})();
