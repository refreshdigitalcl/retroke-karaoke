// Artista real de una cancion. El titulo solo no alcanza ("Angels" o "La
// Playa" existen en muchos artistas), asi que un artista vale unicamente si
// aparece escrito: en lo que puso la persona o en el titulo del video.

// Minusculas, sin acentos ni signos, para comparar nombres.
export function plain(text) {
  return String(text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/['’]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
}

// "Angels (Remastered 2010)" y "Angels - Live" son la misma cancion.
export function songTitle(title) {
  const clean = String(title || '')
    .replace(/\s*[([][^)\]]*[)\]]/g, '')
    .replace(/\s+-\s+.*$/, '')
    .trim()
  return clean || String(title || '')
}

// "Lady Gaga & Bruno Mars": primero el nombre completo (Simon & Garfunkel es
// un solo artista) y despues cada uno por separado.
export function artistParts(name) {
  const parts = String(name || '').split(/\s*(?:,|&|\bfeat\.?|\bft\.?|\s[xy]\s|\swith\s|\scon\s)\s*/i).filter(Boolean)
  return [...new Set([String(name || '').trim(), ...parts])].slice(0, 3)
}

export async function findSongArtists(query) {
  const res = await fetch('https://itunes.apple.com/search?term=' + encodeURIComponent(query) + '&entity=song&limit=15')
  if (!res.ok) return []
  const data = await res.json()
  return (data.results || [])
    .filter((r) => r.trackName && r.artistName)
    .map((r) => ({
      artist: r.artistName,
      artistId: r.artistId,
      song: songTitle(r.trackName),
      artwork: r.artworkUrl100 ? r.artworkUrl100.replace('100x100', '300x300') : null,
      year: r.releaseDate ? r.releaseDate.slice(0, 4) : ''
    }))
}

const has = (text, words) => !!words && (' ' + text + ' ').includes(' ' + words + ' ')

// Busca una coincidencia cuyo titulo Y artista esten en el texto. El titulo se
// quita antes de buscar al artista, para que "Kiss" no confirme a Kiss.
export function pickWrittenMatch(text, matches) {
  const written = plain(text)
  return matches.find((m) => {
    const title = plain(m.song)
    if (!has(written, title)) return false
    const rest = (' ' + written + ' ').replace(' ' + title + ' ', '  ')
    return artistParts(m.artist).some((name) => has(rest, plain(name)))
  }) || null
}

async function videoTitle(videoId) {
  try {
    const url = 'https://www.youtube.com/watch?v=' + videoId
    const res = await fetch('https://www.youtube.com/oembed?format=json&url=' + encodeURIComponent(url))
    return res.ok ? (await res.json()).title || '' : ''
  } catch (e) {
    return ''
  }
}

// null si no se pudo confirmar.
export async function fetchArtistNameForSong(song, videoId) {
  if (!song || !song.trim()) return null
  try {
    const typed = pickWrittenMatch(song, await findSongArtists(song))
    const title = !typed && videoId ? await videoTitle(videoId) : ''
    const match = typed || (title && pickWrittenMatch(title, await findSongArtists(
      title.replace(/karaoke|instrumental|official|oficial|video|lyrics?|letra|versi[oó]n|\bHD\b|\b4K\b|[()[\]|]/gi, ' ')
    )))
    return match ? { artistName: match.artist, artworkUrl: match.artwork, year: match.year } : null
  } catch (e) {
    return null
  }
}
