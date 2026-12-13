/* Portafolio con filtros + visor (lightbox) accesible */
(function () {
  "use strict";

  /* Fotografías del kit (nombres únicos del manifiesto).
     tags: eventos | xv | retrato | editorial */
  var PHOTOS = [
    { f: "galeria_retoque/valeria_retoque_img_4462", w: 1200, h: 1800, tags: ["xv", "retrato"], alt: "Quinceañera con ramo de rosas y corona sobre fondo gris" },
    { f: "galeria_eventos/evento_xv_referencia_dsc01396_toma_02", w: 1200, h: 1800, tags: ["eventos", "xv"], alt: "Quinceañera con vestido rosa en un kiosco blanco rodeado de árboles de otoño" },
    { f: "galeria_retoque/editorial_referencia_retrato_estudio", w: 1800, h: 1200, tags: ["editorial", "retrato"], alt: "Retrato editorial de perfil sobre fondo blanco con gargantilla roja" },
    { f: "galeria_retoque/valeria_retoque_img_4619", w: 1200, h: 1800, tags: ["xv", "editorial"], alt: "Quinceañera recostada sobre la falda del vestido con una rosa roja" },
    { f: "galeria_retoque/valeria_retoque_img_4805", w: 1800, h: 1200, tags: ["eventos", "xv"], alt: "Quinceañera sonriendo frente a su pastel de XV años" },
    { f: "galeria_retoque/valeria_retoque_img_4557", w: 1439, h: 1800, tags: ["xv", "retrato", "editorial"], alt: "Quinceañera con una rosa en clave alta" },
    { f: "galeria_eventos/evento_xv_referencia_img4978_toma_01", w: 1800, h: 1200, tags: ["eventos", "xv"], alt: "Quinceañera con vestido rojo extendido sobre piso de madera" },
    { f: "galeria_retoque/valeria_retoque_img_4859", w: 1200, h: 1800, tags: ["eventos", "xv"], alt: "Retrato familiar de quinceañera con sus padres y hermana" },
    { f: "galeria_retoque/valeria_retoque_img_4635", w: 1200, h: 1800, tags: ["xv", "editorial"], alt: "Quinceañera recostada con una rosa roja, tonos rosados" },
    { f: "galeria_retoque/valeria_retoque_img_4423", w: 1200, h: 1800, tags: ["xv", "retrato"], alt: "Quinceañera con corona sosteniendo un ramo de rosas" },
    { f: "galeria_retoque/valeria_retoque_img_4882", w: 1800, h: 1200, tags: ["eventos", "xv"], alt: "Quinceañera junto a sus padres en estudio blanco" },
    { f: "galeria_eventos/evento_xv_referencia_dsc01396_toma_01", w: 1200, h: 1800, tags: ["eventos", "xv"], alt: "Quinceañera con vestido rosa sentada en un kiosco" },
    { f: "galeria_retoque/valeria_retoque_img_4621", w: 1548, h: 1800, tags: ["xv", "editorial"], alt: "Vista cenital de quinceañera sobre tul rosa" },
    { f: "galeria_retoque/valeria_retoque_img_4959", w: 1200, h: 1800, tags: ["eventos", "xv", "retrato"], alt: "Padre besando la frente de la quinceañera" },
    { f: "galeria_retoque/editorial_referencia_retrato_original", w: 1800, h: 1200, tags: ["editorial", "retrato"], alt: "Retrato editorial de perfil sobre fondo oscuro con gargantilla roja" },
    { f: "galeria_retoque/valeria_retoque_img_4901", w: 1800, h: 1200, tags: ["eventos", "xv"], alt: "Quinceañera y su madre frente a frente con destello de luz" },
    { f: "galeria_eventos/evento_xv_referencia_img4978_toma_02", w: 1800, h: 1200, tags: ["eventos", "xv"], alt: "Quinceañera con vestido rojo frente a ventanales" },
    { f: "galeria_retoque/valeria_retoque_img_4967", w: 1800, h: 1283, tags: ["eventos", "xv"], alt: "Quinceañera abrazada de su hermana en estudio blanco" }
  ];
  var LABEL = { eventos: "Eventos", xv: "XV años", retrato: "Retrato", editorial: "Editorial" };

  /* ---- Render del portafolio ---- */
  var grid = document.getElementById("gallery");
  if (grid) {
    var html = PHOTOS.map(function (p) {
      var base = p.f.split("/")[1];
      var tw = p.w >= p.h ? 900 : 720;
      var th = Math.round(tw * p.h / p.w);
      return '<figure class="gallery__item" data-tags="' + p.tags.join(" ") + '">' +
        '<button type="button" class="gallery__btn" data-lightbox="portafolio" data-full="assets/' + p.f + '.webp" data-caption="' + p.alt + '" data-label="' + LABEL[p.tags[p.tags.length > 1 && p.tags[0] === "eventos" ? 1 : 0]] + '" aria-label="Ampliar: ' + p.alt + '">' +
        '<img src="assets/miniaturas/' + base + '_min.webp" width="' + tw + '" height="' + th + '" alt="' + p.alt + '" loading="lazy" decoding="async">' +
        "</button></figure>";
    }).join("");
    grid.innerHTML = html;

    var filters = document.querySelectorAll(".filter");
    filters.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var f = btn.getAttribute("data-filter");
        filters.forEach(function (b) {
          var on = b === btn;
          b.classList.toggle("is-active", on);
          b.setAttribute("aria-pressed", String(on));
        });
        grid.querySelectorAll(".gallery__item").forEach(function (it) {
          var show = f === "todos" || it.getAttribute("data-tags").split(" ").indexOf(f) > -1;
          it.hidden = !show;
          it.classList.remove("is-in");
          if (show) { void it.offsetWidth; it.classList.add("is-in"); }
        });
      });
    });
  }

  /* ---- Visor ---- */
  var dlg = document.getElementById("lightbox");
  if (!dlg) return;
  var img = document.getElementById("lbImg");
  var cap = document.getElementById("lbCaption");
  var count = document.getElementById("lbCount");
  var list = [], idx = 0, opener = null;

  function visibleGroup(group) {
    return Array.prototype.filter.call(document.querySelectorAll('[data-lightbox="' + group + '"]'), function (b) {
      return !b.closest("[hidden]");
    });
  }
  function show(i) {
    idx = (i + list.length) % list.length;
    var b = list[idx];
    img.src = b.getAttribute("data-full");
    img.alt = (b.querySelector("img") || {}).alt || "";
    cap.textContent = b.getAttribute("data-caption") || "";
    count.textContent = (idx + 1) + " / " + list.length;
    var multi = list.length > 1;
    dlg.querySelector(".lightbox__prev").hidden = !multi;
    dlg.querySelector(".lightbox__next").hidden = !multi;
    // Precarga de la siguiente
    if (multi) { var n = new Image(); n.src = list[(idx + 1) % list.length].getAttribute("data-full"); }
  }
  function open(btn) {
    list = visibleGroup(btn.getAttribute("data-lightbox"));
    opener = btn;
    show(list.indexOf(btn));
    if (typeof dlg.showModal === "function") dlg.showModal(); else dlg.setAttribute("open", "");
    document.body.style.overflow = "hidden";
    dlg.querySelector(".lightbox__close").focus();
  }
  function close() {
    if (dlg.open && typeof dlg.close === "function") dlg.close(); else dlg.removeAttribute("open");
  }
  dlg.addEventListener("close", function () {
    document.body.style.overflow = "";
    img.src = "data:,";
    if (opener) opener.focus();
  });

  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-lightbox]");
    if (b) { e.preventDefault(); open(b); }
  });
  dlg.addEventListener("click", function (e) {
    var act = e.target.closest("[data-lb]");
    if (act) {
      var a = act.getAttribute("data-lb");
      if (a === "close") close(); else show(idx + (a === "next" ? 1 : -1));
      return;
    }
    if (e.target === dlg || e.target.classList.contains("lightbox__fig")) close();
  });
  dlg.addEventListener("keydown", function (e) {
    if (e.key === "ArrowRight") { e.preventDefault(); show(idx + 1); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); show(idx - 1); }
    else if (e.key === "Escape" && !dlg.showModal) close();
  });

  /* Deslizar en móvil */
  var sx = null, sy = null;
  dlg.addEventListener("touchstart", function (e) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
  dlg.addEventListener("touchend", function (e) {
    if (sx === null) return;
    var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) && list.length > 1) show(idx + (dx < 0 ? 1 : -1));
    sx = sy = null;
  }, { passive: true });
})();
