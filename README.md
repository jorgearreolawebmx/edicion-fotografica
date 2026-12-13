# Edición Fotográfica — sitio web

Sitio estático (HTML5 + CSS3 + JavaScript vanilla) para vender servicios de postproducción a fotógrafos:
revelado por volumen en Lightroom Classic y retoque de retrato / editorial en Photoshop.
Sin frameworks, sin servidor, sin base de datos. Se publica con GitHub Pages desde la raíz del repositorio.

**Sitio publicado:** https://jorgearreolawebmx.github.io/edicion-fotografica/

## Estructura

```
index.html            Página completa (todas las secciones)
css/styles.css        Estilos; paleta y tipografía en :root (arriba del archivo)
js/config.js          ← ÚNICO archivo a editar para nombre, WhatsApp y precios
js/main.js            Menú, marca, enlaces de WhatsApp, animaciones
js/comparison.js      Comparador antes/después (mouse, tacto y teclado)
js/gallery.js         Portafolio con filtros + visor de imágenes (lista de fotos aquí)
js/quote.js           Cotizador y mensaje de WhatsApp
js/admin.js           Panel administrativo (engranaje)
apps-script/          Código del servidor del panel (Google Apps Script)
assets/comparador/    4 parejas reales antes/después (pareja_01 … pareja_04, alineadas)
assets/galeria_*      Fotos del kit para el portafolio
assets/jorge_arreola/ Muestrario: 10 fotos editadas de Jorge Arreola Fotografía
assets/referencias/   Composiciones antes/después estáticas (ref_02, 03, 04, 11)
assets/miniaturas/    Versiones ligeras para cuadrículas (*_min.webp)
assets/iconos/        favicon.svg
```

## Panel administrativo (ícono de engranaje)

En el pie de página hay un ícono de engranaje (también se abre con `…/edicion-fotografica/#admin`).
Con tu contraseña puedes cambiar todas las tarifas, el mínimo de fotos de retrato, el precio base del
fotomontaje, el anticipo, los días de entrega, el nombre comercial y el WhatsApp. Al guardar, los cambios
se ven al instante para todos los visitantes. También puedes cambiar la contraseña desde ahí.

- Los datos se guardan en el proyecto de Google Apps Script **“Edicion Fotografica - Panel de precios”**
  (código en `apps-script/Code.gs`, web app en `APPS_SCRIPT_URL` de `js/config.js`).
- La contraseña solo existe como hash con sal; `apps-script/Secreto.gs` (hash inicial) no se sube a GitHub.
- Si el panel no responde, la página usa los valores de `js/config.js`.
- Para actualizar el script: `cd apps-script`, `clasp push -f` y `clasp update-deployment <ID> -d "nota"` (la URL no cambia).

## Cambiar datos (js/config.js)

- `BRAND_NAME` / `BRAND_TAGLINE`: nombre comercial que aparece en menú, pie y título.
- `WHATSAPP_NUMBER`: número con código de país, solo dígitos (México: `52` + 10 dígitos, p. ej. `521234567890`).
  Mientras contenga `X`, el botón de WhatsApp **no abre ningún enlace** y muestra un aviso.
- `SERVICES`: tarifas. El revelado usa `minimumPrice` (500), `minimumUpTo` (100), `tierRate` (2.50),
  `packageQty` (500) y `overRate` (3.00). Retrato y editorial usan `unitPrice` (30 / 50),
  `minQty` (retrato: 50) y `belowMinUnitPrice` (retrato: $40 por foto si son menos de 50).
  `EXTRA_PRICES.fotomontaje`: $300 por foto (precio base; puede subir según complejidad).
  Todos los precios visibles en la página se generan desde aquí.
- `DEPOSIT_PERCENT`, `DELIVERY_DAYS_REFERENCE`, `EXTRAS` (trabajos que requieren valoración, sin precio).

## Fórmula del revelado por volumen

| Cantidad | Cálculo |
|---|---|
| 1–100 | $500 (tarifa mínima) |
| 101–500 | $500 + (cantidad − 100) × $2.50 |
| > 500 | $1,500 + (cantidad − 500) × $3.00 |

Los cálculos se hacen en centavos enteros (sin errores de redondeo); anticipo + saldo = total siempre.

## Cambiar o agregar fotos

- **Portafolio:** copia la foto `.webp` en `assets/galeria_retoque/` (o `galeria_eventos/`), crea su miniatura
  `assets/miniaturas/<nombre>_min.webp` (≈720 px de ancho) y agrega una línea en la lista `PHOTOS` de `js/gallery.js`
  con sus etiquetas (`eventos`, `xv`, `retrato`, `editorial`).
- **Muestrario:** sustituye los archivos de `assets/jorge_arreola/` y su miniatura conservando el mismo nombre,
  o edita la sección `#muestrario` de `index.html`.
- Usa siempre nombres únicos; no sobrescribas fotos distintas con el mismo nombre.

## Vista previa local

```
python -m http.server 8000
```
y abre http://localhost:8000 (o abre `index.html` directamente en el navegador).

## Publicar / actualizar en GitHub Pages

1. Sube los cambios a la rama `main` del repositorio (`git add -A`, `git commit -m "..."`, `git push`),
   o edita los archivos directamente en github.com.
2. GitHub Pages está configurado en **Settings → Pages → Deploy from a branch → main / (root)**.
3. En 1–2 minutos los cambios aparecen en la dirección pública. Si no ves el cambio, recarga con Ctrl+F5.

## Notas

- Las imágenes del kit `fichas_tecnicas/*.png` no se publicaron: son copias PNG más pesadas de fotos que ya están en la galería.
- Las gráficas antiguas con precios ($15/foto, panorámica $350) y el teléfono anterior no se publicaron, según el tarifario.
- `evento_xv_referencia_img4423_export_original.webp` es idéntica byte a byte a `valeria_retoque_img_4423.webp`; en la galería se muestra solo una vez.
- La tipografía Manrope se carga de Google Fonts; si no está disponible se usa la fuente del sistema.
