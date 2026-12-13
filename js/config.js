/* =====================================================================
   CONFIGURACIÓN DEL SITIO — edita SOLO este archivo para cambiar
   nombre comercial, WhatsApp, precios y textos comerciales básicos.
   ===================================================================== */
window.SITE_CONFIG = {
  /* ---------- Identidad (provisional, editable) ---------- */
  BRAND_NAME: "Edición Fotográfica",          // Nombre comercial definitivo
  BRAND_TAGLINE: "Postproducción para fotógrafos",

  /* ---------- Contacto ----------
     Escribe el número con código de país, solo dígitos.
     Ejemplo México: "521234567890" (52 + 10 dígitos).
     Mientras contenga "X", el botón de WhatsApp NO abrirá enlaces
     y mostrará un aviso de que falta configurar el contacto. */
  WHATSAPP_NUMBER: "52XXXXXXXXXX",

  /* ---------- Formato de moneda ---------- */
  LOCALE: "es-MX",
  CURRENCY: "MXN",

  /* ---------- Condiciones ---------- */
  DEPOSIT_PERCENT: 50,         // Anticipo para comenzar (el resto al concluir)
  DELIVERY_DAYS_REFERENCE: 3,  // Tiempo de referencia (se confirma por proyecto)
  MAX_PHOTOS: 20000,           // Límite de validación del cotizador

  /* ---------- Servicios y tarifas (MXN) ---------- */
  SERVICES: {
    revelado: {
      name: "Revelado profesional por volumen",
      short: "Revelado por volumen",
      software: "Lightroom Classic",
      type: "tiered",
      minimumPrice: 500,   // Tarifa mínima…
      minimumUpTo: 100,    // …que cubre de 1 a 100 fotografías
      tierRate: 2.5,       // Por cada foto de 101 hasta packageQty
      packageQty: 500,     // Paquete de referencia (500 fotos = $1,500)
      overRate: 3          // Por cada foto que exceda packageQty
    },
    retrato: {
      name: "Retoque de retrato y graduación",
      short: "Retoque retrato / graduación",
      software: "Photoshop",
      type: "perPhoto",
      unitPrice: 30
    },
    editorial: {
      name: "Retoque editorial profesional",
      short: "Retoque editorial",
      software: "Photoshop",
      type: "perPhoto",
      unitPrice: 50
    }
  },

  /* ---------- Trabajos que requieren valoración manual (sin precio) ---------- */
  EXTRAS: [
    { id: "objetos", label: "Eliminar objetos grandes" },
    { id: "fondo", label: "Reconstruir / sustituir fondo" },
    { id: "fotomontaje", label: "Fotomontaje" },
    { id: "prendas", label: "Retoque de prendas complejo" },
    { id: "otro", label: "Otro trabajo especial" }
  ]
};
