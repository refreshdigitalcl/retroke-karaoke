import { useEffect, useState } from 'react'
import { fetchArtistNameForSong } from './artistLookup'

// Artista y portada de una cancion (de la cola o la que esta sonando): lo que
// eligio la persona manda, y si no eligio, solo lo que se pueda confirmar.
export function useSongArtist(entry) {
  const song = entry ? entry.song : ''
  const videoId = entry ? entry.videoId || '' : ''
  const chosen = entry ? (entry.artistName || '').trim() : ''
  const key = song + '|' + videoId
  const [found, setFound] = useState({ key: null, info: null })

  useEffect(() => {
    if (!song || chosen) return
    let cancelled = false
    fetchArtistNameForSong(song, videoId).then((info) => {
      if (!cancelled) setFound({ key, info })
    })
    return () => { cancelled = true }
  }, [key, chosen])

  const info = found.key === key ? found.info : null
  return {
    artist: chosen || (info ? info.artistName : ''),
    artwork: (entry && entry.artworkUrl) || (info ? info.artworkUrl : '') || '',
    year: !chosen && info ? info.year : '',
    loading: !!song && !chosen && found.key !== key
  }
}
