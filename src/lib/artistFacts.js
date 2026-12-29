import { artistParts, findSongArtists, plain } from './artistLookup'

// Datos curiosos para la pantalla de karaoke. Solo se muestran cuando hay dos
// confirmaciones de que el articulo es de quien canta la cancion:
//   1. Wikidata tiene un musico o grupo con ese mismo nombre exacto.
//   2. Su identificador de Apple Music es el del artista de la cancion, o el
//      articulo de Wikipedia menciona esa cancion.
// Si algo no calza no se muestra ningun dato: antes se usaba el primer
// resultado de Wikipedia, y "Kalimba" traia la historia del instrumento.

const cache = new Map()

// Wikipedia limita las consultas muy seguidas: se espera y se reintenta.
async function api(host, params) {
  const query = new URLSearchParams({ ...params, format: 'json', origin: '*' })
  for (let attempt = 0; attempt < 5; attempt++) {
    if (attempt) await new Promise((r) => setTimeout(r, 3000 * attempt))
    const res = await fetch('https://' + host + '/w/api.php?' + query)
    if (res.status === 429) continue
    if (!res.ok) throw new Error('wiki ' + res.status)
    const data = await res.json()
    if (!data.error) return data
  }
  throw new Error('wiki ocupada')
}

const claimValues = (entity, property) =>
  ((entity.claims && entity.claims[property]) || [])
    .map((c) => c.mainsnak && c.mainsnak.datavalue && c.mainsnak.datavalue.value)
    .filter((v) => typeof v === 'string')

function hasExactName(entity, name) {
  const wanted = plain(name).replace(/^the /, '')
  const labels = Object.values(entity.labels || {}).map((l) => l.value)
  const aliases = Object.values(entity.aliases || {}).flat().map((a) => a.value)
  return labels.concat(aliases).some((n) => plain(n).replace(/^the /, '') === wanted)
}

async function findMusicians(name) {
  const found = await api('www.wikidata.org', { action: 'wbsearchentities', search: name, language: 'es', uselang: 'es', limit: 15 })
  const ids = (found.search || []).map((s) => s.id)
  if (!ids.length) return []
  const data = await api('www.wikidata.org', {
    action: 'wbgetentities',
    ids: ids.join('|'),
    props: 'claims|labels|aliases|sitelinks',
    languages: 'es|en|mul',
    sitefilter: 'eswiki|enwiki'
  })
  // P434 (artista en MusicBrainz) y P2850 (artista en Apple Music) solo los
  // tienen musicos y grupos: dejan fuera instrumentos, ciudades y peliculas.
  return ids
    .map((id) => data.entities[id])
    .filter((e) => e && hasExactName(e, name) && (claimValues(e, 'P434').length || claimValues(e, 'P2850').length))
}

async function readArticle(lang, title) {
  const data = await api(lang + '.wikipedia.org', { action: 'query', prop: 'extracts', explaintext: 1, titles: title })
  const page = Object.values((data.query && data.query.pages) || {})[0]
  return (page && page.extract) || ''
}

export function mentions(text, name) {
  const wanted = plain(name)
  return wanted.length > 2 && (' ' + plain(text) + ' ').includes(' ' + wanted + ' ')
}

// Comienzos que dependen de la frase anterior, o restos de una frase cortada.
const NEEDS_CONTEXT = /^(\d|[IVX]+ |(además|también|sin embargo|asimismo|no obstante|por (ello|eso|otro|ser)|entonces|luego|después|tras|ahí|allí|así|aunque|si bien|ya que|una vez|su siguiente|al (año|mes)|(un|dos|tres|cuatro) (años?|mes(es)?) |(meses|años|días) (después|más)|el único|el (álbum|disco|sencillo|tema)|a pesar de(l| ello| eso)|est[aeo]s?|es[ae]s?|dich[ao]s?|however|also|it|this|these|they|then|after)(?![a-záéíóúñ]))/i

// Frases que se entienden solas. De la introduccion sirven todas; del resto,
// solo las que nombran al artista, porque las demas suelen hablar de otros.
export function pickFacts(text, name) {
  const [intro, ...sections] = text.replace(/[\u200b\u00ad]/g, '').split(/\n=+ .*? =+\n?/)
  const sentences = (block) =>
    block
      .split('\n')
      .flatMap((line) => line.split(/(?<=[^\s.]{3}[.!?]["»”)]?)\s+(?=["«“¿¡]?[A-ZÁÉÍÓÚÑ])/))
      .map((s) => s.trim())
      .filter((s) =>
        s.length > 25 && s.length <= 135 && /[.!?]["»”)]?$/.test(s) &&
        !/https?:/.test(s) && !NEEDS_CONTEXT.test(s))
  const own = sections.flatMap(sentences).filter((s) => mentions(s, name))
  return [...new Set([...sentences(intro), ...own])].slice(0, 4)
}

async function confirmedFacts(name, song, appleIds) {
  const musicians = await findMusicians(name)
  const byId = musicians.filter((m) => claimValues(m, 'P2850').some((id) => appleIds.includes(id)))
  for (const musician of byId.length ? byId : musicians) {
    const links = musician.sitelinks || {}
    let mentioned = byId.length > 0
    for (const lang of ['es', 'en']) {
      const link = links[lang + 'wiki']
      if (!link) continue
      const text = await readArticle(lang, link.title)
      mentioned = mentioned || mentions(text, song)
      if (!mentioned) continue
      const facts = pickFacts(text, name)
      if (facts.length) return { artist: name, facts }
    }
  }
  return null
}

async function load(artistName, song) {
  const matches = await findSongArtists(song + ' ' + artistName)
  for (const name of artistParts(artistName)) {
    const appleIds = matches.filter((m) => plain(m.artist) === plain(name)).map((m) => String(m.artistId))
    const result = await confirmedFacts(name, song, appleIds)
    if (result) return result
  }
  return { artist: '', facts: [] }
}

// Devuelve { artist, facts }: artist es de quien hablan los datos (en un dueto
// es uno de los dos). Sin confirmacion, facts viene vacio.
export function fetchArtistFacts(artistName, song) {
  const key = plain(artistName) + '|' + plain(song)
  if (!cache.has(key)) {
    cache.set(key, load(artistName, song).catch(() => {
      cache.delete(key)
      return { artist: '', facts: [] }
    }))
  }
  return cache.get(key)
}
