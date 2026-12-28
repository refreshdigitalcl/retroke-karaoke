import { createRequire } from 'node:module'
import path from 'node:path'
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'

// FIX CRITICO (causaba el 500 "Dynamic require of fs is not supported" /
// luego "__dirname is not defined" en produccion, confirmado con los logs
// reales de Vercel): @vercel/og trae empaquetada una version vieja de
// harfbuzzjs (usada por Satori para dar forma al texto) que asume que se
// ejecuta en CommonJS -- usa "require", "__filename" y "__dirname" como si
// fueran globals ambiente. Este proyecto usa ESM real ("type":"module" en
// package.json), donde esos tres NO existen, asi que @vercel/og se caia
// apenas se importaba (antes de que se llegue a pedir ninguna tarjeta).
// La solucion estandar de Node para consumir un paquete asi desde ESM es
// "poliyenar" esos tres globals ANTES de importar el paquete. __dirname se
// apunta a la carpeta real de harfbuzzjs (ahi vive hb.wasm, que el paquete
// intenta leer con esa ruta) resuelta dinamicamente con require.resolve
// para que funcione sin importar donde Vercel copie node_modules.
const require = createRequire(import.meta.url)
const harfbuzzDir = path.dirname(require.resolve('harfbuzzjs/package.json'))
globalThis.require = require
globalThis.__filename = path.join(harfbuzzDir, 'hb.js')
globalThis.__dirname = harfbuzzDir

const { ImageResponse } = await import('@vercel/og')
const { createClient } = await import('@supabase/supabase-js')
const React = (await import('react')).default
const { getGlobalXpRank } = await import('../src/lib/ranking.js')
const { loadFollowCounts } = await import('../src/lib/follows.js')
const { CARD, CARD_ART, CARD_BARS, CARD_REACTIONS, CARD_SAFE, CARD_URL, cardNameSize, cardScoreColor, cardSongSize, reactionsLabel } = await import('../src/lib/cardTheme.js')

// Genera la tarjeta "Momento Retroke" como PNG 1080x1920 EN EL SERVIDOR, no
// en el navegador de quien la comparte.
//
// POR QUE EXISTE ESTE ARCHIVO (no es una mejora cosmetica, es un cambio de
// mecanismo completo): la version anterior armaba la tarjeta como un <div>
// real en el DOM del celular de la persona y la "fotografiaba" con
// html2canvas antes de guardarla/compartirla. Ese enfoque demostro ser
// estructuralmente fragil -- en pruebas reales, la MISMA pagina con los
// MISMOS datos a veces capturaba perfecto y a veces devolvia un PNG en
// blanco (nada de imagen ni texto, solo el fondo), sin ningun cambio de
// codigo entre un intento y otro. Eso es una condicion de carrera dentro de
// html2canvas (fuentes web, carga de imagenes cross-origin, reflows) que no
// se puede eliminar de forma confiable desde el lado del cliente porque
// depende del navegador/dispositivo de cada persona. Ademas, cada PNG
// exportado asi salia sin ningun perfil de color (sin sRGB), lo que en
// visores estrictos (sobre todo iOS) se veia con los colores apagados.
//
// La solucion de fondo es que el navegador de la persona nunca vuelva a
// "fotografiar" nada: este endpoint arma la imagen entera con Satori
// (@vercel/og) a partir de los datos reales guardados en Supabase, de forma
// 100% deterministica -- mismo resultado siempre, sin depender de fuentes
// tardando en cargar en el celular de nadie. El cliente (shareCard.js) solo
// hace un fetch a esta URL y comparte el archivo que llega.
//
// SIN JSX A PROPOSITO: la primera version de este archivo era .jsx con
// sintaxis JSX normal, pero Vercel no lo reconocio como funcion (el resto
// de api/*.js del proyecto son .js planos) y la ruta caia en el rewrite
// de SPA de vercel.json, devolviendo el index.html de la app en vez de la
// imagen. Se reescribio con React.createElement (alias "e" mas abajo) en
// un archivo .js normal para no depender de que Vercel reconozca .jsx.

const e = React.createElement

// Mismo truco que el cliente (ver ShareResultCard.jsx): la busqueda de
// iTunes devuelve un thumbnail chico (.../60x60bb.jpg) pensado para una
// lista de resultados. Apple sirve el mismo asset en resoluciones mas
// grandes cambiando ese segmento de la URL.
function getHiResArtwork(url) {
  if (!url) return url
  return url.replace(/\/\d+x\d+(bb)?\.(jpg|jpeg|png)(\?.*)?$/i, '/1200x1200bb.$2')
}

function isMemeReaction(value) {
  return typeof value === 'string' && value.indexOf('meme:') === 0
}

// Tipografia: Poppins, la misma del resto de Retroke. Orden de busqueda:
//   1. Los .ttf empaquetados en api/fonts (sin depender de la red).
//   2. Google Fonts. Satori no lee WOFF2, asi que se pide con un User-Agent muy
//      viejo para que responda un TTF completo (con uno de Chrome antiguo la
//      parte en alfabetos y el primero es devanagari, sin nuestras letras). Cada
//      peso va por separado: un ";" en la URL puede truncarla a uno solo.
//   3. Space Grotesk empaquetada: antes otra letra de Retroke que la generica
//      de Satori.
// Si falta un peso se usa otro de la misma familia.
const FONT_WEIGHTS = [400, 600, 700]
const FONT_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), 'fonts')
const FONT_USER_AGENT = 'Mozilla/4.0'

function toFontList(buffers) {
  const backup = buffers.find(Boolean)
  if (!backup) return null
  return FONT_WEIGHTS.map((weight, i) => ({ name: 'Poppins', data: buffers[i] || backup, weight, style: 'normal' }))
}

function readLocalFonts(family) {
  return toFontList(FONT_WEIGHTS.map((weight) => {
    try {
      return fs.readFileSync(path.join(FONT_DIR, family + '-' + weight + '.ttf'))
    } catch (err) {
      return null
    }
  }))
}

async function fetchPoppinsWeight(weight) {
  const cssUrl = 'https://fonts.googleapis.com/css2?family=Poppins:wght@' + weight + '&display=swap'
  const css = await fetch(cssUrl, { headers: { 'User-Agent': FONT_USER_AGENT } }).then((r) => r.text())
  const match = css.match(/src:\s*url\(([^)]+)\) format\('truetype'\)/)
  if (!match) throw new Error('Google Fonts no devolvio una URL de TTF para el peso ' + weight)
  const resp = await fetch(match[1])
  if (!resp.ok) throw new Error('Google Fonts respondio ' + resp.status)
  return resp.arrayBuffer()
}

let fontsPromise = null
function loadFonts() {
  if (fontsPromise) return fontsPromise
  fontsPromise = (async () => {
    const local = readLocalFonts('Poppins')
    if (local) return local
    const settled = await Promise.allSettled(FONT_WEIGHTS.map(fetchPoppinsWeight))
    const remote = toFontList(settled.map((r) => (r.status === 'fulfilled' ? r.value : null)))
    if (remote) return remote
    fontsPromise = null // que la proxima tarjeta vuelva a intentar
    return readLocalFonts('SpaceGrotesk') || []
  })()
  return fontsPromise
}

async function toDataUri(url, fallbackType) {
  if (!url) return null
  try {
    const resp = await fetch(url)
    if (!resp.ok) return null
    const buf = await resp.arrayBuffer()
    const type = resp.headers.get('content-type') || fallbackType || 'image/png'
    const b64 = Buffer.from(buf).toString('base64')
    return 'data:' + type + ';base64,' + b64
  } catch (err) {
    return null
  }
}

// Bloque y texto para Satori, que exige display:flex en todo.
const box = (key, style, children) => e('div', { key, style: Object.assign({ display: 'flex' }, style) }, children)
const ONE_LINE = { display: 'block', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '100%' }

// Misma tarjeta que ShareResultCard.jsx, con los mismos numeros: si cambia una,
// tiene que cambiar la otra. La unica diferencia: la imagen va sin borde ni
// esquinas redondeadas, para llenar la historia de lado a lado.
export function buildCardElement({ perf, levelName, topReactions, totalReactions, artworkDataUri, avatarEmoji, avatarPhotoDataUri, rank, followCounts, subScores, confidence }) {
  const name = perf.singer_name || 'Cantante Retroke'
  const song = perf.song || 'Canción'
  const nota = perf.nota_final !== null && perf.nota_final !== undefined ? Number(perf.nota_final).toFixed(1) : '-'
  const hasVocalScore = perf.vocal_score !== null && perf.vocal_score !== undefined
  const details = subScores
    ? [['Afinación', subScores.pitchScore], ['Ritmo', subScores.rhythmScore], ['Estabilidad', subScores.stabilityScore], ['Energía', subScores.energyScore]]
    : []
  const hasDetails = hasVocalScore && details.length > 0 && details.every((d) => typeof d[1] === 'number')

  const tag = (text, yellow) => box(text, {
    padding: '8px 24px', borderRadius: 24, fontSize: 29, fontWeight: 600, lineHeight: 1.4,
    color: yellow ? CARD.yellow : '#fff', backgroundColor: 'rgba(11,7,20,0.65)',
    border: '3px solid ' + (yellow ? 'rgba(244,208,63,0.6)' : 'rgba(255,255,255,0.28)')
  }, text)
  const tags = [
    levelName && tag(levelName, true),
    rank && tag('#' + rank.rank + ' en Retroke', true),
    followCounts && tag(followCounts.followers + ' seguidores'),
    followCounts && tag(followCounts.following + ' seguidos')
  ].filter(Boolean)

  const hero = box('hero', { position: 'relative', width: '100%', flex: 1, overflow: 'hidden', background: CARD.hero }, [
    artworkDataUri
      ? e('img', { key: 'art', src: artworkDataUri, width: 1080, height: CARD_ART, style: { position: 'absolute', top: 0, left: 0, objectFit: 'cover', objectPosition: '50% 0%' } })
      : box('noart', { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center', fontSize: 120 }, '🎵'),
    box('scrim', { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', background: CARD.scrim }),
    box('fade', { position: 'absolute', left: 0, bottom: 0, width: '100%', height: '65%', background: CARD.fade }),
    box('who', { position: 'absolute', left: CARD_SAFE.side, right: CARD_SAFE.side, bottom: 20, flexDirection: 'column' }, [
      box('person', { alignItems: 'center', gap: 28 }, [
        box('avatar', { width: 132, height: 132, flexShrink: 0, borderRadius: 66, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', fontSize: 68, backgroundColor: CARD.pink },
          avatarPhotoDataUri ? e('img', { src: avatarPhotoDataUri, width: 132, height: 132, style: { objectFit: 'cover' } }) : (avatarEmoji || '🎤')),
        box('name', Object.assign({}, ONE_LINE, { maxWidth: 770, fontSize: cardNameSize(name), fontWeight: 700, lineHeight: 1.2 }), name)
      ]),
      tags.length > 0 && box('tags', { flexWrap: 'wrap', gap: 14, marginTop: 24 }, tags)
    ].filter(Boolean))
  ].filter(Boolean))

  const label = (text, size) => box('label', { fontSize: size || 32, lineHeight: 1.3, color: CARD.soft }, text)
  const col = (key, children) => box(key, { flexDirection: 'column', flex: 1 }, children)
  const big = (value, color) => box('big', { fontSize: 124, fontWeight: 700, lineHeight: 1.15, color }, value)

  const results = box('box', { flexDirection: 'column', marginTop: 24, padding: '30px 36px', borderRadius: 48, backgroundColor: CARD.panel }, [
    box('top', {}, [
      col('nota', [label('Nota final'), big(nota, CARD.yellow)]),
      hasVocalScore && col('score', [
        label('Retroke Score'),
        box('line', { alignItems: 'flex-end' }, [
          big(String(perf.vocal_score), cardScoreColor(perf.vocal_score)),
          box('of', { marginLeft: 14, marginBottom: 24, fontSize: 34, color: CARD.soft }, 'de 100')
        ])
      ])
    ].filter(Boolean)),
    hasDetails && box('details', { marginTop: 18 }, details.map(([text, value]) =>
      col(text, [label(text, 30), box('v', { fontSize: 54, fontWeight: 600, lineHeight: 1.25 }, String(value))])
    ))
  ].filter(Boolean))

  const foot = box('foot', { flexDirection: 'column', alignItems: 'center', marginTop: 40 }, [
    box('claim', { fontSize: 36, fontWeight: 600, lineHeight: 1.4 }, 'El karaoke cambió para siempre'),
    box('site', { fontSize: 34, fontWeight: 600, lineHeight: 1.3, color: CARD.yellow }, CARD_URL)
  ])

  const bars = box('bars', { position: 'absolute', left: 0, right: 0, bottom: 0, alignItems: 'flex-end', justifyContent: 'center', gap: 12, opacity: 0.75 },
    CARD_BARS.map((height, i) => box('b' + i, { width: 24, height, flexShrink: 0, borderRadius: '12px 12px 0 0', background: 'linear-gradient(180deg, ' + CARD.pink + ', ' + CARD.violet + ')' })))

  const sheet = box('sheet', { position: 'relative', flexShrink: 0, flexDirection: 'column', padding: '10px ' + CARD_SAFE.side + 'px ' + CARD_SAFE.bottom + 'px' }, [
    box('glow1', { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, background: CARD.glowPink }),
    box('glow2', { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, background: CARD.glowViolet }),
    box('song', Object.assign({}, ONE_LINE, { fontSize: cardSongSize(song), fontWeight: 700, lineHeight: 1.3 }), song),
    perf.artist_name && box('artist', Object.assign({}, ONE_LINE, { fontSize: 36, lineHeight: 1.4, color: CARD.soft }), perf.artist_name),
    results,
    topReactions.length > 0 && box('reactions', { alignItems: 'center', justifyContent: 'space-between', marginTop: 18, padding: '18px 36px', borderRadius: 48, backgroundColor: CARD.panel, fontSize: 34, lineHeight: 1.4, color: CARD.soft }, [
      box('emojis', { gap: 4, fontSize: 60, lineHeight: 1.2 }, topReactions.map((r) => box(r.emoji, {}, r.emoji))),
      totalReactions > 0 && box('count', {}, reactionsLabel(totalReactions))
    ].filter(Boolean)),
    confidence === 'baja' && box('note', { marginTop: 14, fontSize: 28, lineHeight: 1.4, color: CARD.soft }, 'Medición con señal limitada'),
    bars,
    foot
  ].filter(Boolean))

  return box('card', {
    width: 1080, height: 1920, flexDirection: 'column', boxSizing: 'border-box', overflow: 'hidden',
    backgroundColor: CARD.bg, color: '#fff', fontFamily: 'Poppins'
  }, [hero, sheet])
}

export { loadFonts, toDataUri }

export default async function handler(req, res) {
  const performanceId = req.query && req.query.id
  if (!performanceId) {
    res.status(400).json({ error: 'Falta el id de la presentacion' })
    return
  }

  const supabaseUrl = process.env.SUPABASE_URL || 'https://koaayhnqgcyemnzkzffq.supabase.co'
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!serviceKey) {
    res.status(500).json({ error: 'El servidor todavia no tiene configuradas las credenciales de Supabase.' })
    return
  }
  const supabase = createClient(supabaseUrl, serviceKey)

  const { data: perf, error: perfError } = await supabase
    .from('performances')
    .select('*')
    .eq('id', performanceId)
    .maybeSingle()

  if (perfError || !perf) {
    res.status(404).json({ error: 'No encontramos esa presentacion' })
    return
  }

  // Mismo criterio que SharePerformance.jsx (pagina publica /r/:id): un bar
  // fisico siempre es modo BAR; sin bar_id pero con workspace_id, el tipo
  // real (DJ u HOME) vive en esa tabla.
  const lookups = await Promise.all([
    perf.participant_id
      ? supabase.from('participant_stats').select('level_name, xp').eq('participant_id', perf.participant_id).maybeSingle()
      : Promise.resolve({ data: null }),
    perf.session_id && perf.queue_entry_id
      ? supabase.from('reactions').select('emoji').eq('session_id', perf.session_id).eq('queue_entry_id', perf.queue_entry_id)
      : Promise.resolve({ data: [] }),
    perf.participant_id
      ? supabase.from('participants').select('avatar, photo_url').eq('id', perf.participant_id).maybeSingle()
      : Promise.resolve({ data: null }),
    // Desglose de voz (Afinacion/Ritmo/Estabilidad/Energia) -- mismo query
    // que el cliente (ver RegisterForm.jsx/SharePerformance.jsx), solo
    // existe cuando hubo analisis de voz real (Retroke Home).
    perf.queue_entry_id
      ? supabase.from('vocal_results').select('pitch_score, rhythm_score, stability_score, energy_score').eq('queue_entry_id', perf.queue_entry_id).order('created_at', { ascending: false }).limit(1).maybeSingle()
      : Promise.resolve({ data: null })
  ])

  const levelName = lookups[0].data ? lookups[0].data.level_name : null
  const xp = lookups[0].data ? lookups[0].data.xp : 0
  const reactionRows = lookups[1].data || []
  const avatarEmoji = lookups[2].data ? lookups[2].data.avatar : null
  const avatarPhotoUrl = lookups[2].data ? lookups[2].data.photo_url : null
  const subScores = lookups[3].data
    ? {
        pitchScore: lookups[3].data.pitch_score,
        rhythmScore: lookups[3].data.rhythm_score,
        stabilityScore: lookups[3].data.stability_score,
        energyScore: lookups[3].data.energy_score
      }
    : null

  // Top 3 emojis mas usados, memes excluidos -- mismo tally que
  // reactionStats.top en DisplayResult.jsx (pantalla de resultado del TV).
  const reactionCounts = {}
  reactionRows.forEach((row) => {
    if (isMemeReaction(row.emoji)) return
    reactionCounts[row.emoji] = (reactionCounts[row.emoji] || 0) + 1
  })
  const topReactions = Object.keys(reactionCounts)
    .map((emoji) => ({ emoji, count: reactionCounts[emoji] }))
    .sort((a, b) => b.count - a.count)
    .slice(0, CARD_REACTIONS)
  const totalReactions = reactionRows.filter((row) => !isMemeReaction(row.emoji)).length

  const hiResArtwork = getHiResArtwork(perf.artwork_url)

  // Puesto en el ranking global y seguidores/seguidos reales -- mismo
  // criterio de "nunca inventar" que el resto de la app: si no hay
  // participant_id, ambos quedan null y la tarjeta no muestra ese bloque.
  const [fonts, artworkDataUri, avatarPhotoDataUri, rank, followCounts] = await Promise.all([
    loadFonts(),
    toDataUri(hiResArtwork, 'image/jpeg'),
    toDataUri(avatarPhotoUrl, 'image/jpeg'),
    perf.participant_id ? getGlobalXpRank(supabase, xp) : Promise.resolve(null),
    perf.participant_id ? loadFollowCounts(supabase, perf.participant_id) : Promise.resolve(null)
  ])

  let image
  try {
    image = new ImageResponse(
      buildCardElement({ perf, levelName, topReactions, totalReactions, artworkDataUri, avatarEmoji, avatarPhotoDataUri, rank, followCounts, subScores, confidence: perf.vocal_confidence }),
      {
        width: 1080,
        height: 1920,
        fonts: fonts && fonts.length ? fonts : undefined,
        emoji: 'twemoji'
      }
    )
  } catch (err) {
    res.status(500).json({ error: 'No se pudo generar la imagen', detail: err.message })
    return
  }

  const buffer = Buffer.from(await image.arrayBuffer())
  res.setHeader('Content-Type', 'image/png')
  // Los datos de una presentacion ya terminada no cambian -- se puede
  // cachear agresivamente en el CDN de Vercel sin riesgo de servir algo
  // desactualizado.
  res.setHeader('Cache-Control', 'public, max-age=3600, s-maxage=31536000, immutable')
  res.status(200).send(buffer)
}
