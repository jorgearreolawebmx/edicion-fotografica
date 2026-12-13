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

  /* ---------- Panel administrativo (ícono de engranaje) ----------
     Dirección del web app de Google Apps Script que guarda los precios
     editados desde el panel. Si queda vacío o no responde, el sitio usa
     los valores de este archivo. */
  APPS_SCRIPT_URL: "https://script.google.com/macros/s/AKfycbwAtaoQk40DOb5_nAkmqZkREgpFgz65mD2aJ4vGOitvkzyPaZ_9t0-soUjI13jde06R/exec",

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
      unitPrice: 30,          // Precio por foto a partir de minQty fotos
      minQty: 50,             // Mínimo de fotos para la tarifa normal
      belowMinUnitPrice: 40   // Precio por foto si son menos de minQty
    },
    editorial: {
      name: "Retoque editorial profesional",
      short: "Retoque editorial",
      software: "Photoshop",
      type: "perPhoto",
      unitPrice: 50,
      minQty: 0,              // 0 = sin mínimo
      belowMinUnitPrice: 50
    }
  },

  /* ---------- Precio base de extras (MXN por foto; puede subir según complejidad) ---------- */
  EXTRA_PRICES: {
    fotomontaje: 300
  },

  /* ---------- Trabajos adicionales (los que no tienen precio requieren valoración) ---------- */
  EXTRAS: [
    { id: "objetos", label: "Eliminar objetos grandes" },
    { id: "fondo", label: "Reconstruir / sustituir fondo" },
    { id: "fotomontaje", label: "Fotomontaje", priced: true },
    { id: "prendas", label: "Retoque de prendas complejo" },
    { id: "otro", label: "Otro trabajo especial" }
  ]
};
