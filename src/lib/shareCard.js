// Utilidades para compartir el resultado de una presentacion: como link
// (texto) y como imagen real, lista para pegarse directo en una story de
// Instagram/WhatsApp/TikTok.
//
// IMPORTANTE (fase de rediseño del mecanismo de exportacion): la tarjeta
// "Momento Retroke" (ShareResultCard) YA NO SE CAPTURA EN EL NAVEGADOR DE
// QUIEN COMPARTE. Ver api/momento-card.jsx para la razon completa -- en
// pruebas reales, la MISMA pagina con los MISMOS datos a veces capturaba
// perfecto con html2canvas y a veces devolvia un PNG en blanco, sin ningun
// cambio de codigo entre intentos (condicion de carrera imposible de
// eliminar de forma confiable desde el cliente). Ahora ese endpoint arma el
// PNG 1080x1920 en el servidor de forma deterministica, y las funciones
// nuevas de aca abajo (fetchServerCardBlob/downloadServerCard/
// shareServerCard) solo lo piden y lo entregan.
//
// Las funciones VIEJAS basadas en html2canvas (downloadCardAsImageFromNode/
// shareCardAsImageFromNode/renderCardToBlobFromNode) se MANTIENEN tal cual
// para las otras tarjetas que ShareButton.jsx tambien maneja (ranking,
// logro, desafio -- ShareRankCard.jsx, ShareAchievementCard.jsx,
// ShareChallengeCard.jsx via Profile.jsx/Challenges.jsx), que no tienen un
// "performanceId" ni datos en la tabla performances y por ahora siguen
// necesitando capturar el DOM. Quedan documentadas las lecciones
// aprendidas de esa via por si hace falta tocarlas de nuevo.
//
// LECCIONES APRENDIDAS sobre html2canvas (para no repetir bugs):
// 1. -webkit-background-clip: text NO se soporta bien -> usar color solido.
// 2. Los <img> (logo, portada de album, foto de perfil) tienen que estar
//    completamente cargados ANTES de llamar a html2canvas, si no la
//    captura sale con el layout roto/corrido (el navegador reserva un
//    tamaño de 0 para la imagen y despues hace reflow, pero html2canvas ya
//    saco la foto). Por eso esperamos explicitamente cada <img> con
//    waitForImages() antes de capturar.
// 3. useCORS: true es necesario para que la portada de album (que viene de
//    un dominio externo, itunes) se dibuje en el canvas en vez de quedar
//    en blanco/tinted.
// 4. box-shadow (sobre todo "inset") y bordes multiples se rasterizan mal
//    en algunos casos -> preferir bordes solidos simples en lo que se vaya
//    a capturar (ver ShareResultCard.jsx).
// 5. object-fit (cover/contain) en <img> NO se respeta de forma confiable
//    en html2canvas -- la imagen puede salir estirada/deformada en vez de
//    recortada, aunque en el navegador se vea perfecta antes de capturar.
//    Por eso ShareResultCard.jsx arma sus fotos "de recorte" (foto del
//    cantante en el hero, portada del album) como un <div> con
//    background-image + background-size:cover en vez de un <img>, que
//    html2canvas si rasteriza bien. waitForImages() de abajo tiene que
//    esperar esos divs tambien (marcados con data-bg-src), no solo los
//    <img> reales -- si no, la captura puede salir sin esas fotos.
// 6. backgroundColor: null (transparente) hace que las 4 esquinas de la
//    tarjeta (que tiene border-radius) salgan con alpha=0 en vez de negro
//    solido. La mayoria de apps lo manejan bien, pero componer un PNG con
//    transparencia real sobre otra superficie (p.ej. el editor de Stories
//    de Instagram) es una variable de mas sin ningun beneficio real acá --
//    la tarjeta nunca se ve sobre otro fondo. Se cambio a un color solido
//    (el mismo fondo de la tarjeta) para eliminar esa fuente de diferencias
//    entre lo que se ve en pantalla y lo que compone cada app al recibir el
//    archivo.
// 7. EL BUG MAS IMPORTANTE, causante de "se descuadra/no funciona al
//    guardar y compartir por Instagram": no era la captura en si (el
//    canvas siempre salia bien, dimensiones correctas, sin errores) sino
//    COMO se entregaba el archivo despues. downloadCardAsImage() usaba un
//    <a download="..." href="data:image/png;base64,..."> -- ese patron NO
//    funciona en Safari/iOS ni en la enorme mayoria de "in-app browsers"
//    (el navegador embebido que abre Instagram/WhatsApp/TikTok cuando el
//    link se toca desde ahi dentro): el atributo "download" se ignora
//    silenciosamente y el navegador simplemente navega al data-URL en vez
//    de guardar nada, y con un PNG de 1080x1920 ese data-URL pesa varios MB
//    en texto base64, lo que en varios WebViews de iOS directamente falla
//    o queda en blanco. La forma robusta -- y la que ahora se usa siempre
//    que esta disponible -- es navigator.share({ files: [...] }) (Web
//    Share API con archivo real, no data-URL): eso abre la hoja de
//    compartir NATIVA del sistema operativo, con Instagram como una opcion
//    directa ahi, y es el mismo mecanismo que usan las apps nativas para
//    "compartir a Stories". El fallback (cuando el navegador no soporta
//    compartir archivos) ahora usa un blob URL (URL.createObjectURL) en
//    vez de un data-URL gigante, mas liviano y mejor soportado.
// 8. EL BUG DEL "TEXTO FANTASMA/DUPLICADO" (confirmado con capturas reales,
//    tanto en Instagram como al descargar directo): la tipografia Space
//    Grotesk se carga via <link> a Google Fonts con &display=swap (ver
//    lib/fonts.js) -- eso hace que el navegador pinte el texto de
//    INMEDIATO con la fuente de reserva y lo reemplace recien cuando la
//    fuente real termina de bajar. waitForImages() nunca esperaba ese
//    swap. Si la persona tocaba "compartir" apenas se abria la tarjeta
//    (justo cuando recien se dispara la descarga de la fuente),
//    html2canvas podia capturar en el momento exacto del cambio de
//    fuente y dibujar el texto dos veces con metricas distintas
//    superpuestas -- se notaba mucho en texto con letras variadas
//    (titulo de cancion, chip de modo) y casi nada en numeros como la
//    Nota. Fix: waitForFonts() espera primero el <link> de la fuente y
//    despues document.fonts.ready antes de capturar (ver mas abajo).

import { trackEvent } from './analytics'

let html2canvasPromise = null

function loadHtml2Canvas() {
  if (typeof window === 'undefined') return Promise.resolve(null)
  if (window.html2canvas) return Promise.resolve(window.html2canvas)
  if (html2canvasPromise) return html2canvasPromise
  html2canvasPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js'
    script.onload = () => resolve(window.html2canvas)
    script.onerror = () => reject(new Error('No se pudo cargar html2canvas'))
    document.head.appendChild(script)
  })
  return html2canvasPromise
}

function waitForImages(node) {
  if (!node) return Promise.resolve()
  const imgs = Array.from(node.querySelectorAll('img'))
  const bgEls = Array.from(node.querySelectorAll('[data-bg-src]'))

  const imgPromises = imgs.map((img) => {
    if (img.complete && img.naturalWidth > 0) return Promise.resolve()
    return new Promise((resolve) => {
      img.addEventListener('load', resolve, { once: true })
      img.addEventListener('error', resolve, { once: true })
      // Timeout de seguridad: si una imagen nunca carga (ej. sin
      // internet), igual dejamos que se comparta el resto de la tarjeta.
      setTimeout(resolve, 4000)
    })
  })

  // Fotos "de recorte" (background-image, ver nota mas arriba): el
  // navegador ya las esta pintando via CSS, pero necesitamos saber cuando
  // el archivo termino de descargar para no capturar antes de tiempo --
  // se precarga la misma URL con un Image() nuevo solo para esperar su
  // evento load/error.
  const bgPromises = bgEls.map((el) => {
    const src = el.getAttribute('data-bg-src')
    if (!src) return Promise.resolve()
    return new Promise((resolve) => {
      const probe = new Image()
      probe.addEventListener('load', resolve, { once: true })
      probe.addEventListener('error', resolve, { once: true })
      probe.src = src
      if (probe.complete && probe.naturalWidth > 0) resolve()
      setTimeout(resolve, 4000)
    })
  })

  return Promise.all(imgPromises.concat(bgPromises))
}

// EL BUG REAL detras del "texto fantasma/duplicado" que se veia en las
// tarjetas exportadas (Instagram Stories y tambien al descargar directo,
// segun se confirmo con capturas reales): la tipografia Space Grotesk se
// carga con un <link> a Google Fonts con &display=swap (ver lib/fonts.js).
// font-display:swap hace que el navegador dibuje el texto INMEDIATAMENTE
// con la fuente de reserva (system-ui) y lo reemplace recien cuando la
// fuente real termina de descargar -- y waitForImages() de arriba nunca
// esperaba ese swap, solo <img>/[data-bg-src]. Si la persona tocaba
// "compartir" apenas se abria la tarjeta (que es exactamente cuando
// useRetrokeFont() recien dispara la descarga de la fuente), html2canvas
// podia empezar a capturar el nodo justo en el momento del cambio de
// fuente, y el resultado era texto dibujado dos veces con metricas
// distintas (fuente de reserva + fuente real superpuestas) -- se notaba
// mucho en texto con letras variadas (titulo de cancion, chip de modo) y
// casi nada en numeros como la Nota, porque los digitos ocupan casi lo
// mismo en ambas fuentes. La foto/caratula SI se veia perfecta porque las
// imagenes ya se esperaban aparte -- por eso el archivo final se veia bien
// en unos casos (fuente ya cargada a tiempo) y mal en otros (carrera
// perdida contra la red), sin relacion con Instagram en si.
// document.fonts.ready solo espera fuentes que el navegador YA empezo a
// pedir -- si el <link> de Google Fonts (ver lib/fonts.js, marcado con
// data-retroke-font) todavia no termina de descargarse/parsearse, el
// @font-face de Space Grotesk ni siquiera existe todavia en document.fonts,
// asi que .ready podria resolver de inmediato sin haber esperado nada.
// Por eso primero se espera el <link> en si, y RECIEN despues
// document.fonts.ready (que ahi si va a incluir el font-face real).
function waitForFontLink() {
  if (typeof document === 'undefined') return Promise.resolve()
  const link = document.querySelector('link[data-retroke-font]')
  if (!link || link.sheet) return Promise.resolve()
  return new Promise(function (resolve) {
    link.addEventListener('load', resolve, { once: true })
    link.addEventListener('error', resolve, { once: true })
    setTimeout(resolve, 3000)
  })
}

function waitForFonts() {
  if (typeof document === 'undefined') return Promise.resolve()
  return waitForFontLink().then(function () {
    if (!document.fonts) return
    const ready = document.fonts.ready.catch(function () {})
    const timeout = new Promise(function (resolve) { setTimeout(resolve, 3000) })
    return Promise.race([ready, timeout])
  })
}

// EL BUG DEL "COLOR APAGADO" (confirmado inspeccionando byte a byte un PNG
// real exportado desde produccion, no una suposicion): canvas.toBlob('image
// /png') genera un PNG SIN NINGUN chunk de perfil de color -- ni sRGB, ni
// iCCP, ni gAMA. Un PNG asi es tecnicamente valido, pero cuando no declara
// su espacio de color, algunos visores/apps con manejo de color estricto
// (sobre todo en iOS, por las pantallas de gama ancha P3) no asumen sRGB
// por defecto y terminan mostrando la imagen desaturada/apagada -- exactamente
// el sintoma reportado ("se pierde todo el color intenso"), y consistente
// con que la tarjeta en el navegador (que si sabe que todo es sRGB) se vea
// perfecta pero el PNG guardado no. Fix: se inserta un chunk "sRGB" estandar
// justo despues del chunk IHDR (que siempre son los primeros 33 bytes de
// cualquier PNG: 8 de firma + 25 del propio IHDR) -- eso le dice explicitamente
// a cualquier decodificador "esta imagen es sRGB", sin tener que tocar ni
// un pixel de los datos ya generados. Probado manualmente contra un export
// real: la imagen con el chunk agregado carga perfecto (no se corrompe).
function crc32(bytes) {
  let c
  let crc = 0xFFFFFFFF
  for (let i = 0; i < bytes.length; i++) {
    c = (crc ^ bytes[i]) & 0xFF
    for (let k = 0; k < 8; k++) {
      c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1)
    }
    crc = (crc >>> 8) ^ c
  }
  return (crc ^ 0xFFFFFFFF) >>> 0
}

async function tagPngAsSRGB(blob) {
  try {
    const buf = await blob.arrayBuffer()
    const bytes = new Uint8Array(buf)
    // 8 bytes de firma PNG + chunk IHDR completo (4 largo + 4 tipo + 13
    // datos + 4 crc = 25) = 33 bytes exactos antes de cualquier otro chunk.
    const IHDR_END = 33
    const typeAndData = new Uint8Array([0x73, 0x52, 0x47, 0x42, 0]) // "sRGB" + intent=perceptual
    const crc = crc32(typeAndData)
    const chunk = new Uint8Array(4 + typeAndData.length + 4)
    new DataView(chunk.buffer).setUint32(0, 1, false) // largo del chunk: 1 byte de datos
    chunk.set(typeAndData, 4)
    new DataView(chunk.buffer).setUint32(4 + typeAndData.length, crc, false)
    const result = new Uint8Array(bytes.length + chunk.length)
    result.set(bytes.subarray(0, IHDR_END), 0)
    result.set(chunk, IHDR_END)
    result.set(bytes.subarray(IHDR_END), IHDR_END + chunk.length)
    return new Blob([result], { type: 'image/png' })
  } catch (e) {
    // Si algo sale mal tocando los bytes a mano, mejor devolver el PNG
    // original (sin el chunk) que romper la exportacion entera.
    return blob
  }
}

// Fase H: registra en analytics_events que se comparti/descargo la
// tarjeta. No requiere que quien llama pase contexto (participantId,
// sessionId, barId, workspaceId) — si no se pasa, el evento igual se
// guarda, solo queda sin ese detalle adicional.
function trackCardShared(method, ctx) {
  const c = ctx || {}
  trackEvent('card_shared', {
    participantId: c.participantId || null,
    sessionId: c.sessionId || null,
    barId: c.barId || null,
    workspaceId: c.workspaceId || null,
    payload: { method: method, song: c.song || null }
  })
}

// Ancho de exportacion fijo para la tarjeta "Momento Retroke"
// (ShareResultCard): 1080px, que combinado con su aspect-ratio 9:16 fijo
// (.share-card-frame) da siempre 1080x1920 exacto -- el tamaño que pide
// Instagram/TikTok/WhatsApp Stories. Antes se usaba un "scale: 3" fijo, que
// dependia del ancho RESPONSIVE en el que estuviera renderizada la tarjeta
// en ese momento (celular chico vs. celular grande vs. el preview de
// escritorio en /r/:id, que tiene max-width:440px pero puede ser mas
// angosto en pantallas chicas) -- eso daba un PNG de tamaño distinto cada
// vez. Ahora el escalado se calcula segun el ancho REAL ya renderizado del
// nodo (node.offsetWidth), para que el resultado sea siempre exactamente
// EXPORT_WIDTH de ancho sin importar el viewport.
const EXPORT_WIDTH = 1080

export async function renderCardToBlobFromNode(node, options) {
  if (!node) return { canvas: null, blob: null }
  await Promise.all([waitForImages(node), waitForFonts()])
  const html2canvas = await loadHtml2Canvas()
  if (!html2canvas) return { canvas: null, blob: null }
  const targetWidth = (options && options.targetWidth) || EXPORT_WIDTH
  const renderedWidth = node.offsetWidth || 440
  const scale = targetWidth / renderedWidth
  // html2canvas mide la linea base de cada letra con un <img> dentro de un div
  // al final del body. Tailwind deja los <img> en display:block, la medida sale
  // mal y todo el texto baja unos pixeles. Se corrige solo durante la captura.
  const baseline = document.createElement('style')
  baseline.textContent = 'body > div > img { display: inline !important; }'
  document.head.appendChild(baseline)
  const canvas = await html2canvas(node, {
    // Solido, no null -- ver lección 6 arriba. Mismo tono que el fondo real
    // de la tarjeta (.wcard-frame en ShareCardFrame).
    backgroundColor: '#0b0714',
    scale: scale,
    useCORS: true,
    allowTaint: false,
    imageTimeout: 5000
  }).finally(() => baseline.remove())
  const rawBlob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'))
  const blob = rawBlob ? await tagPngAsSRGB(rawBlob) : rawBlob
  return { canvas, blob }
}

// Descarga el PNG via blob URL (no data-URL, ver lección 7 arriba). Sigue
// siendo el fallback cuando el navegador no soporta compartir archivos, y
// el metodo directo en escritorio (donde no hay "hoja de compartir" del
// sistema operativo y descargar a la carpeta de Descargas es lo esperado).
function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename || 'retroke-resultado.png'
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  // Revocar despues de un tick, no inmediato -- algunos navegadores todavia
  // estan procesando la descarga cuando click() retorna.
  setTimeout(() => URL.revokeObjectURL(url), 4000)
}

// --- Mecanismo NUEVO: la imagen viene ya armada del servidor -----------

export function buildCardImageUrl(performanceId) {
  if (!performanceId || typeof window === 'undefined') return null
  return window.location.origin + '/api/momento-card?id=' + encodeURIComponent(performanceId)
}

async function fetchServerCardBlob(performanceId) {
  const url = buildCardImageUrl(performanceId)
  if (!url) return null
  try {
    const resp = await fetch(url)
    if (!resp.ok) return null
    return await resp.blob()
  } catch (e) {
    return null
  }
}

export async function downloadServerCard(performanceId, filename, ctx) {
  const blob = await fetchServerCardBlob(performanceId)
  if (!blob) return { error: 'No se pudo generar la imagen' }
  downloadBlob(blob, filename)
  trackCardShared('download', ctx)
  return { method: 'download' }
}

// Mismo mecanismo de guardar/compartir que la version anterior (Web Share
// API con archivo real primero, descarga como fallback -- ver lección 7 en
// el comentario grande de arriba), pero pidiendo el PNG ya armado al
// servidor en vez de capturar el DOM.
export async function shareServerCard(performanceId, { filename, title, text, ctx } = {}) {
  if (!performanceId) return { error: 'No hay presentacion para compartir' }
  const blob = await fetchServerCardBlob(performanceId)
  if (!blob) return { error: 'No se pudo generar la imagen' }
  const file = new File([blob], filename || 'retroke-resultado.png', { type: 'image/png' })

  if (typeof navigator !== 'undefined' && navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: title || 'Retroke', text: text || '' })
      trackCardShared('share-image', ctx)
      return { method: 'share-image' }
    } catch (err) {
      if (err && err.name === 'AbortError') return { method: 'cancelled' }
    }
  }

  downloadBlob(blob, filename)
  trackCardShared('download', ctx)
  return { method: 'download' }
}

// --- Mecanismo VIEJO (html2canvas): solo para ranking/logro/desafio ----

export async function downloadCardAsImageFromNode(node, filename, ctx) {
  const { blob } = await renderCardToBlobFromNode(node)
  if (!blob) return { error: 'No se pudo generar la imagen' }
  downloadBlob(blob, filename)
  trackCardShared('download', ctx)
  return { method: 'download' }
}

// Comparte la tarjeta como imagen real (archivo, no link). En celular esto
// es lo que hace que "guardar y compartir por Instagram" funcione: abre la
// hoja de compartir nativa del sistema con el archivo PNG, e Instagram
// aparece ahi como una opcion que va directo a Stories con la imagen ya
// puesta. Si el navegador no soporta compartir archivos (algunos
// navegadores de escritorio, o alguna version vieja), cae a descargar el
// PNG normal -- y si el share nativo se cancela o falla por cualquier otra
// razon que no sea que el usuario lo cerro (AbortError), tambien cae a
// descargar en vez de simplemente mostrar un error, para que la persona
// siempre se lleve la imagen de una forma u otra.
export async function shareCardAsImageFromNode(node, { filename, title, text, ctx } = {}) {
  if (!node) return { error: 'No hay tarjeta para compartir' }
  const { blob } = await renderCardToBlobFromNode(node)
  if (!blob) return { error: 'No se pudo generar la imagen' }
  const file = new File([blob], filename || 'retroke-resultado.png', { type: 'image/png' })

  if (typeof navigator !== 'undefined' && navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: title || 'Retroke', text: text || '' })
      trackCardShared('share-image', ctx)
      return { method: 'share-image' }
    } catch (err) {
      if (err && err.name === 'AbortError') return { method: 'cancelled' }
      // Cualquier otro error del share nativo (poco frecuente, pero pasa
      // en algunos WebViews de Android): no dejamos a la persona sin nada,
      // caemos a descarga normal en vez de devolver error.
    }
  }

  downloadBlob(blob, filename)
  trackCardShared('download', ctx)
  return { method: 'download' }
}

export function buildShareUrl(performanceId) {
  if (typeof window === 'undefined') return ''
  return window.location.origin + '/r/' + performanceId
}

export function buildShareText({ song, artistName, notaFinal }) {
  const notaTxt = notaFinal !== null && notaFinal !== undefined ? notaFinal.toFixed(1) : null
  let text = '🎤 Acabo de cantar'
  if (song) text += ' "' + song + '"'
  if (artistName) text += ' de ' + artistName
  text += ' en Retroke'
  if (notaTxt) text += ' y saqué ' + notaTxt + '/10'
  text += ' 🔥'
  return text
}

export async function shareResult({ performanceId, song, artistName, notaFinal, ctx }) {
  const url = buildShareUrl(performanceId)
  const text = buildShareText({ song, artistName, notaFinal })
  try {
    if (typeof navigator !== 'undefined' && navigator.share) {
      await navigator.share({ title: 'Mi resultado en Retroke', text, url })
      trackCardShared('share-link', Object.assign({ song: song || null }, ctx))
      return { method: 'share' }
    }
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      await navigator.clipboard.writeText(text + ' ' + url)
      trackCardShared('clipboard', Object.assign({ song: song || null }, ctx))
      return { method: 'clipboard' }
    }
    return { method: 'none', url }
  } catch (err) {
    if (err && err.name === 'AbortError') return { method: 'cancelled' }
    return { error: err.message || 'No se pudo compartir' }
  }
}
