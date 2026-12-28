import { useEffect, useRef, useState } from 'react'
import { searchSimilarVideos } from '../lib/videoSearch'

// YouTube cobra la misma cuota por pedir 6 que 20 resultados, asi que se
// piden los 20 de una sola vez en lugar de ir paginando.
var MAX_RESULTS = 20
var SEARCH_TIMEOUT_MS = 8000

// La búsqueda nunca debe dejar la UI colgada: si la promesa no responde
// dentro del plazo (wifi lento, YouTube caído, etc.) se resuelve igual
// con un resultado vacío para que la pantalla pueda reaccionar.
function withTimeout(promise, ms) {
  return new Promise(function (resolve) {
    var timer = setTimeout(function () { resolve({ items: [], error: 'timeout' }) }, ms)
    promise
      .then(function (data) {
        clearTimeout(timer)
        resolve(data && data.items ? data : { items: [], error: 'upstream' })
      })
      .catch(function () {
        clearTimeout(timer)
        resolve({ items: [], error: 'upstream' })
      })
  })
}

var MESSAGES = {
  empty: 'No encontramos videos. Prueba agregando el artista.',
  failed: 'No pudimos buscar en YouTube. Revisa tu conexión e intenta de nuevo.',
  quota: 'Se alcanzó el límite diario de búsquedas de YouTube. Puedes pegar el link, o intentar más tarde.'
}

// props:
//   query: cancion con la que parte el buscador (editable)
//   onSelect(url, videoId, item)
export default function SimilarTrackSearch(props) {
  var onSelect = props.onSelect

  var [text, setText] = useState(props.query || '')
  var [status, setStatus] = useState('idle')
  var [results, setResults] = useState([])

  // Numero de busqueda vigente: si llega tarde la respuesta de una busqueda
  // anterior, se descarta en vez de pisar los resultados nuevos.
  var searchIdRef = useRef(0)

  useEffect(function () {
    searchIdRef.current++
    setText(props.query || '')
    setResults([])
    setStatus('idle')
  }, [props.query])

  function handleSearch() {
    var clean = text.trim()
    if (!clean) return
    var searchId = ++searchIdRef.current
    setStatus('loading')
    var fullQuery = /karaoke/i.test(clean) ? clean : clean + ' karaoke'
    withTimeout(searchSimilarVideos(fullQuery), SEARCH_TIMEOUT_MS).then(function (data) {
      if (searchId !== searchIdRef.current) return
      var items = data.items.slice(0, MAX_RESULTS)
      setResults(items)
      if (items.length > 0) setStatus('done')
      else if (data.error === 'quota') setStatus('quota')
      else setStatus(data.error ? 'failed' : 'empty')
    })
  }

  function handleKeyDown(e) {
    // Este buscador tambien vive dentro del formulario de registro: Enter
    // debe buscar, no enviar el formulario.
    if (e.key !== 'Enter') return
    e.preventDefault()
    handleSearch()
  }

  function handlePick(item) {
    searchIdRef.current++
    onSelect('https://www.youtube.com/watch?v=' + item.videoId, item.videoId, item)
    setStatus('idle')
    setResults([])
  }

  return (
    <div className="mt-3">
      <div className="flex gap-2">
        <input
          type="search"
          value={text}
          onChange={function (e) { setText(e.target.value) }}
          onKeyDown={handleKeyDown}
          placeholder="Canción y artista"
          aria-label="Buscar video de karaoke"
          className="flex-1 min-w-0 h-10 rounded-lg px-3 border outline-none text-sm"
          style={{ background: 'var(--bg-page)', borderColor: 'var(--border)', color: 'var(--text-primary)' }}
        />
        <button
          type="button"
          onClick={handleSearch}
          disabled={!text.trim() || status === 'loading'}
          className="h-10 px-3 rounded-lg border text-sm font-medium shrink-0 disabled:opacity-50"
          style={{ borderColor: 'var(--accent-yellow)', color: 'var(--accent-yellow)' }}
        >
          {status === 'loading' ? 'Buscando...' : 'Buscar video'}
        </button>
      </div>

      <div aria-live="polite">
        {MESSAGES[status] && (
          <p className="text-xs mt-2" style={{ color: status === 'empty' ? 'var(--text-muted)' : 'var(--accent-magenta)' }}>
            {MESSAGES[status]}
          </p>
        )}
        {status === 'done' && (
          <p className="text-xs mt-2" style={{ color: 'var(--text-muted)' }}>
            {results.length === 1 ? '1 video. Toca para elegirlo.' : results.length + ' videos. Toca el que prefieras.'}
          </p>
        )}
      </div>

      {status === 'done' && (
        <div
          className="grid gap-2 mt-2 overflow-y-auto pr-1"
          style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))', maxHeight: '380px', scrollbarWidth: 'thin' }}
        >
          {results.map(function (r) {
            return (
              <button
                type="button"
                key={r.videoId}
                onClick={function () { handlePick(r) }}
                className="text-left rounded-xl overflow-hidden border"
                style={{ borderColor: 'var(--border)', background: 'var(--bg-card-alt)' }}
              >
                <span className="block w-full" style={{ aspectRatio: '16 / 9', background: '#000' }}>
                  {r.thumbnail && <img src={r.thumbnail} alt="" loading="lazy" className="w-full h-full object-cover" />}
                </span>
                <span className="block text-xs px-2 pt-1.5 leading-snug line-clamp-2" style={{ color: 'var(--text-primary)' }}>
                  {r.title}
                </span>
                <span className="block text-[11px] px-2 pb-2 pt-0.5 truncate" style={{ color: 'var(--text-muted)' }}>
                  {r.author}
                </span>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
