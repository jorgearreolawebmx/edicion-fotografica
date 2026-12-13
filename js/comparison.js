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
  });
})();
