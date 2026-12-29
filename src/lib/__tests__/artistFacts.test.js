import { afterEach, describe, expect, it, vi } from 'vitest'
import { fetchArtistFacts, pickFacts } from '../artistFacts'
import { artistParts, pickWrittenMatch, songTitle } from '../artistLookup'

const claim = (v) => [{ mainsnak: { datavalue: { value: v } } }]
const entity = (name, claims, title) => ({ labels: { es: { value: name } }, aliases: {}, claims, sitelinks: title ? { eswiki: { title } } : {} })

// Responde como iTunes, Wikidata y Wikipedia.
function fakeWeb({ songs = [], entities, articles }) {
  vi.stubGlobal('fetch', vi.fn(async (url) => {
    const u = new URL(url)
    const action = u.searchParams.get('action')
    const body = u.host === 'itunes.apple.com' ? { results: songs }
      : action === 'wbsearchentities' ? { search: Object.keys(entities).map((id) => ({ id })) }
      : action === 'wbgetentities' ? { entities }
      : { query: { pages: { 1: { extract: articles[u.searchParams.get('titles')] } } } }
    return { ok: true, status: 200, json: async () => body }
  }))
}
afterEach(() => vi.unstubAllGlobals())

describe('datos curiosos confirmados', () => {
  it('Kalimba es el cantante, no el instrumento', async () => {
    fakeWeb({
      songs: [{ trackName: 'Tocando Fondo', artistName: 'Kalimba', artistId: 80 }],
      entities: { Q1: entity('kalimba', {}, 'Mbira'), Q2: entity('Kalimba', { P434: claim('x'), P2850: claim('80') }, 'Kalimba (cantante)') },
      articles: { Mbira: 'La mbira es un instrumento musical de África.', 'Kalimba (cantante)': 'Kalimba es un cantante mexicano de pop.' }
    })
    expect(await fetchArtistFacts('Kalimba', 'Tocando Fondo')).toEqual({ artist: 'Kalimba', facts: ['Kalimba es un cantante mexicano de pop.'] })
  })

  it('un homónimo sin relación con la canción no muestra nada', async () => {
    fakeWeb({
      songs: [{ trackName: 'Mi Tema', artistName: 'Toto', artistId: 5 }],
      entities: { Q1: entity('Toto', { P434: claim('x'), P2850: claim('462614') }, 'Toto (banda)') },
      articles: { 'Toto (banda)': 'Toto es una banda estadounidense de rock formada en 1977.' }
    })
    expect((await fetchArtistFacts('Toto', 'Mi Tema')).facts).toEqual([])
  })

  it('sin identificador vale si el artículo menciona la canción', async () => {
    fakeWeb({
      entities: { Q1: entity('Glup!', { P434: claim('x') }, 'Glup!') },
      articles: { 'Glup!': 'Glup! es una banda chilena de pop rock.\n\n== Historia ==\nSu mayor éxito fue «Freebola» en 1998.' }
    })
    expect((await fetchArtistFacts('Glup!', 'Freebola')).facts).toEqual(['Glup! es una banda chilena de pop rock.'])
  })

  it('no mezcla títulos de sección ni frases que hablan de otros', () => {
    const text = 'Cher es una cantante y actriz estadounidense.\n\n== Vida ==\nSu padre era camionero en California.\nCher ganó un Óscar como actriz en 1988.\nAdemás, Cher tuvo otro proyecto en televisión.'
    expect(pickFacts(text, 'Cher')).toEqual(['Cher es una cantante y actriz estadounidense.', 'Cher ganó un Óscar como actriz en 1988.'])
  })
})

describe('artista de la canción', () => {
  const matches = [
    { song: 'Kiss', artist: 'Kiss' },
    { song: 'Kiss', artist: 'Prince' },
    { song: 'Die With A Smile', artist: 'Lady Gaga & Bruno Mars' }
  ]
  it('solo vale si está escrito junto al título', () => {
    expect(pickWrittenMatch('Kiss', matches)).toBe(null)
    expect(pickWrittenMatch('kiss - prince (Karaoke)', matches).artist).toBe('Prince')
    expect(pickWrittenMatch('Lady Gaga, Bruno Mars - Die With A Smile', matches).artist).toBe('Lady Gaga & Bruno Mars')
  })
  it('separa duetos y limpia títulos', () => {
    expect(artistParts('Lady Gaga & Bruno Mars')).toEqual(['Lady Gaga & Bruno Mars', 'Lady Gaga', 'Bruno Mars'])
    expect(songTitle('No Puedo Dejarte de Amar (with Jesús Navarro)')).toBe('No Puedo Dejarte de Amar')
  })
})
