/* Comparador antes / después: mouse, tacto y teclado */
(function () {
  "use strict";
  document.querySelectorAll(".compare").forEach(function (box) {
    var range = box.querySelector(".compare__range");
    var dragging = false;
    var startX = 0, startY = 0, decided = false, horizontal = false;

    function set(p) {
      p = Math.max(0, Math.min(100, p));
      box.style.setProperty("--pos", p + "%");
      range.value = Math.round(p);
      range.setAttribute("aria-valuetext", Math.round(p) + "% original visible");
    }
    function fromEvent(e) {
      var r = box.getBoundingClientRect();
      return ((e.clientX - r.left) / r.width) * 100;
    }

    box.addEventListener("pointerdown", function (e) {
      if (e.button !== undefined && e.button !== 0) return;
      dragging = true; decided = e.pointerType !== "touch"; horizontal = decided;
      startX = e.clientX; startY = e.clientY;
      if (decided) {
        box.setPointerCapture(e.pointerId);
        box.classList.add("is-dragging");
        set(fromEvent(e));
      }
    });
    box.addEventListener("pointermove", function (e) {
      if (!dragging) return;
      if (!decided) {
        var dx = Math.abs(e.clientX - startX), dy = Math.abs(e.clientY - startY);
        if (dx < 6 && dy < 6) return;
        decided = true; horizontal = dx > dy;
        if (!horizontal) { dragging = false; return; } // deja que la página haga scroll
        box.setPointerCapture(e.pointerId);
        box.classList.add("is-dragging");
      }
      if (horizontal) { e.preventDefault(); set(fromEvent(e)); }
    });
    function end(e) {
      if (dragging && !decided && e.type === "pointerup") set(fromEvent(e)); // toque simple
      dragging = false; box.classList.remove("is-dragging");
    }
    box.addEventListener("pointerup", end);
    box.addEventListener("pointercancel", end);

    range.addEventListener("input", function () { set(Number(range.value)); });
    // Accesibilidad: permitir foco por teclado aunque el rango no reciba clics
    range.style.pointerEvents = "none";
    set(Number(range.value) || 50);
    box._set = set;
  });

  /* ---- Selector de parejas (todas son la misma toma: original y editada) ---- */
  var PAIRS = [
    { b: "pareja_01_antes_original", a: "pareja_01_despues_retoque", w: 1333, h: 2000, service: "retrato", label: "Retoque de retrato",
      alt: "retrato de pareja",
      notes: [["Piel", "tono unificado y limpieza de imperfecciones, conservando la textura."], ["Color", "balance más cálido y tonos de piel equilibrados entre ambos rostros."], ["Luz y fondo", "exposición corregida y fondo limpio para una imagen lista para entregar."], ["Detalle", "prendas y accesorios con mejor definición y contraste."]] },
    { b: "pareja_02_editorial_antes", a: "pareja_02_editorial_despues", w: 1800, h: 1200, service: "editorial", label: "Retoque editorial",
      alt: "retrato editorial de perfil",
      notes: [["Fondo", "sustitución del fondo oscuro por un blanco limpio de estudio."], ["Piel", "retoque detallado y natural, con tono y textura cuidados."], ["Color", "rojos intensos en labios, gargantilla y aretes; cabello con brillo cálido."], ["Acabado", "iluminación y contraste de estilo editorial, listo para impresión."]] },
    { b: "pareja_03_xv_kiosco_antes", a: "pareja_03_xv_kiosco_despues", w: 1067, h: 1600, service: "revelado", label: "Revelado y retoque de evento",
      alt: "quinceañera en un kiosco",
      notes: [["Encuadre", "corrección de perspectiva y recorte para centrar a la quinceañera."], ["Cielo y árboles", "recuperación de colores de otoño y luz del atardecer."], ["Piso", "limpieza de hojas y manchas para un suelo uniforme."], ["Vestido", "tonos rosas más vivos y brillo de la pedrería."]] },
    { b: "pareja_04_xv_vestido_rojo_antes", a: "pareja_04_xv_vestido_rojo_despues", w: 1800, h: 1200, service: "revelado", label: "Revelado y limpieza de fondo",
      alt: "quinceañera con vestido rojo",
      notes: [["Fondo", "ventanales y reflejos limpiados para un fondo blanco luminoso."], ["Exposición", "luz pareja en toda la escena, sin zonas oscuras."], ["Color", "rojo del vestido más profundo y madera con tono cálido."], ["Piso", "madera con brillo y tono uniforme en todo el encuadre."]] }
  ];
  var box = document.getElementById("compare");
  var tabs = document.querySelectorAll(".pair");
  if (!box || !tabs.length) return;
  var imgA = box.querySelector(".compare__after"), imgB = box.querySelector(".compare__before img");
  var notes = document.getElementById("pairNotes"), svc = document.getElementById("pairService"), cta = document.getElementById("pairCta");
  var esc = function (t) { return t.replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };

  function choose(i) {
    var p = PAIRS[i];
    tabs.forEach(function (t, k) { t.classList.toggle("is-active", k === i); t.setAttribute("aria-selected", String(k === i)); });
    box.classList.add("is-loading");
    var nb = new Image(), na = new Image(), loaded = 0;
    function ready() {
      if (++loaded < 2) return;
      imgB.src = nb.src; imgA.src = na.src;
      imgA.width = imgB.width = p.w; imgA.height = imgB.height = p.h;
      imgA.alt = "Después: " + p.alt + " editada";
      box.style.setProperty("--ratio", p.w + "/" + p.h);
      box.classList.toggle("is-landscape", p.w > p.h);
      box._set(50);
      box.classList.remove("is-loading");
    }
    nb.onload = na.onload = nb.onerror = na.onerror = ready;
    nb.src = "assets/comparador/" + p.b + ".webp";
    na.src = "assets/comparador/" + p.a + ".webp";
    svc.textContent = p.label;
    notes.innerHTML = p.notes.map(function (n) { return "<li><strong>" + esc(n[0]) + ":</strong> " + esc(n[1]) + "</li>"; }).join("");
    cta.setAttribute("data-select-service", p.service);
  }
  tabs.forEach(function (t, i) { t.addEventListener("click", function () { choose(i); }); });
  // Precarga ligera de las demás parejas cuando la sección está cerca
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (en) {
      if (!en[0].isIntersecting) return;
      io.disconnect();
      PAIRS.slice(1).forEach(function (p) { new Image().src = "assets/comparador/" + p.b + ".webp"; new Image().src = "assets/comparador/" + p.a + ".webp"; });
    }, { rootMargin: "400px" });
    io.observe(box);
  }
})();
