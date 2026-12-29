import { useEffect, useState } from 'react'
import { useKaraokeSession } from '../contexts/KaraokeSessionContext'
import QRCode from '../components/QRCode'
import FullscreenButton from '../components/FullscreenButton'
import { Turntable, TURNTABLE_STEPS, largeArtwork } from '../components/TurntableStage'
import { useLanguage } from '../lib/i18n'
import { useSongArtist } from '../lib/useSongArtist'

// Sala de espera de la tele. Queda horas encendida y se abre en televisores con
// navegadores viejos, asi que a proposito:
//   - solo se mueven el disco (transform) y las luces del plato; nada de blur,
//     mascaras ni sombras animadas.
//   - las medidas van en em sobre una unidad calculada segun la pantalla, sin
//     clamp(), inset, aspect-ratio ni gap en flex, que esos navegadores ignoran.

var MAX_ROWS = 4

// El indice rota (y persiste en localStorage) independiente del idioma --
// solo se guarda la POSICION, nunca el texto. Asi, si alguien cambia de
// ES a EN a mitad de la noche, se seguia mostrando la frase de la MISMA
// posicion pero en el otro idioma, en vez de saltar a una frase distinta.
function nextHeroPhraseIndex() {
  var idx = 0
  try {
    var stored = parseInt(localStorage.getItem('retroke_phrase_idx') || '0', 10)
    if (!isNaN(stored)) idx = stored
  } catch (e) {}
  try {
    localStorage.setItem('retroke_phrase_idx', String(idx + 1))
  } catch (e) {}
  return idx
}
function groupRatings(ratings) {
  var map = {}
  var order = []
  var i = 0
  while (i < ratings.length) {
    var r = ratings[i]
    if (!map[r.singerId]) {
      map[r.singerId] = { name: r.name, total: 0, count: 0 }
      order.push(r.singerId)
    }
    map[r.singerId].total = map[r.singerId].total + r.score
    map[r.singerId].count = map[r.singerId].count + 1
    i = i + 1
  }
  var result = []
  var j = 0
  while (j < order.length) {
    var id = order[j]
    var e = map[id]
    result.push({ id: id, name: e.name, average: (e.total / e.count).toFixed(1) })
    j = j + 1
  }
  return result
}

// 1em = 20px en una tele de 1920x1080, y la misma proporcion en cualquier otra.
// En vertical (celular, tablet parada) las dos mitades van una bajo la otra.
function measure() {
  var w = window.innerWidth
  var h = window.innerHeight
  var stacked = w < 700 || h > w
  return { stacked: stacked, unit: stacked ? Math.max(12, Math.min(20, w / 28)) : Math.max(8, Math.min(w / 96, h / 54)) }
}

function useScreenUnit() {
  var state = useState(measure)
  useEffect(function () {
    function onResize() { state[1](measure()) }
    window.addEventListener('resize', onResize)
    return function () { window.removeEventListener('resize', onResize) }
  }, [])
  return state[0]
}

// Las luces del plato suben y bajan solas, como esperando a quien canta.
function useIdleLights() {
  var state = useState(0)
  useEffect(function () {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      state[1](Math.round(TURNTABLE_STEPS / 2))
      return
    }
    var beat = 0
    var id = setInterval(function () {
      beat = beat + 1
      state[1](Math.round((0.55 + 0.38 * Math.sin(beat / 2.2) + 0.07 * Math.sin(beat * 1.9)) * TURNTABLE_STEPS))
    }, 220)
    return function () { clearInterval(id) }
  }, [])
  return state[0]
}

function IdleTurntable(props) {
  var lit = useIdleLights()
  return <Turntable artwork={props.artwork} phase="ready" lit={lit} />
}

function Face(props) {
  var entry = props.entry
  return (
    <span className="wr-face">
      {entry.photo ? <img src={entry.photo} alt="" /> : entry.avatar}
    </span>
  )
}

function NextUp(props) {
  var entry = props.entry
  var T = props.T
  var found = useSongArtist(entry)
  return (
    <section className={props.alone ? 'wr-next wr-alone' : 'wr-next'}>
      <div className="wr-deck"><IdleTurntable artwork={largeArtwork(found.artwork)} /></div>
      <div className="wr-next-info wr-in" key={entry.id}>
        <p className="wr-label">{T.queue.upNext}</p>
        <div className="wr-person">
          <Face entry={entry} />
          <h2 className={entry.name.length > 12 ? 'wr-name wr-name-long' : 'wr-name'}>{entry.name}</h2>
        </div>
        <p className="wr-song">{entry.song}</p>
        {found.artist && <p className="wr-artist">{found.artist}</p>}
      </div>
    </section>
  )
}

function QueueRow(props) {
  var entry = props.entry
  var found = useSongArtist(entry)
  return (
    <li className="wr-row wr-in">
      <span className="wr-pos">{props.position}</span>
      <Face entry={entry} />
      <span className="wr-row-text">
        <strong>{entry.name}</strong>
        <span>{entry.song}{found.artist ? ', ' + found.artist : ''}</span>
      </span>
    </li>
  )
}

function Icon(props) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {props.children}
    </svg>
  )
}

export default function DisplayQueue(props) {
  var muted = props.muted
  var session = useKaraokeSession()
  var language = useLanguage()
  var T = language.T
  var barName = session.barName
  var queue = session.queue
  var screen = useScreenUnit()
  var speedTestState = useState(false)
  var setSpeedTestOpen = speedTestState[1]

  // El logo propio es de Pro; en gratis va el de Retroke.
  var isPro = session.workspacePlan === 'PRO'
  var logoUrl = isPro && session.hasFeature('custom_branding') ? session.logoUrl : null

  var phraseIndexState = useState(nextHeroPhraseIndex)
  var phrase = T.queue.heroPhrases[phraseIndexState[0] % T.queue.heroPhrases.length]

  var sung = groupRatings(session.ratings).slice(-4).reverse()
  var rows = queue.slice(1, 1 + MAX_ROWS)
  var hidden = queue.length - 1 - rows.length
  var registerUrl = window.location.origin + '/registro?' + session.spaceParam

  return (
    <div className={'wr' + (screen.stacked ? ' wr-stacked' : '')} style={{ fontSize: screen.unit + 'px' }}>
      <header className="wr-top">
        <div className="wr-room">
          {!isPro && <img src="/landing/retroke-logo-neon-480.png" alt="Retroke" />}
          {logoUrl ? <img src={logoUrl} alt={barName} /> : <p>{barName}</p>}
        </div>
        <div className="wr-tools">
          <FullscreenButton />
          {props.musicEnabled && (
            <button type="button" onClick={props.toggleMute} title={muted ? T.queue.muteOn : T.queue.muteOff} aria-label={muted ? T.queue.muteOn : T.queue.muteOff}>
              <Icon>
                <path d="M4 9v6h4l5 4V5L8 9H4z" />
                {muted ? <path d="M16 9l5 6M21 9l-5 6" /> : <path d="M16.5 8.5a5 5 0 0 1 0 7M19.2 6a9 9 0 0 1 0 12" />}
              </Icon>
            </button>
          )}
          <button type="button" onClick={function () { setSpeedTestOpen(true) }} title={T.queue.speedTestTitle} aria-label={T.queue.speedTestTitle}>
            <Icon>
              <path d="M2 8.5C7 3.5 17 3.5 22 8.5M5.5 12C9 8.5 15 8.5 18.5 12M9 15.5C10.5 14 13.5 14 15 15.5M12 19h.01" />
            </Icon>
          </button>
          <button type="button" onClick={language.toggleLang} title={T.queue.langToggleTitle} aria-label={T.queue.langToggleTitle}>
            {language.lang === 'es' ? 'EN' : 'ES'}
          </button>
          <button
            type="button"
            onClick={function () {
              try { localStorage.removeItem('retroke_last_room') } catch (e) {}
              window.location.href = '/'
            }}
            title={T.queue.changeRoom}
            aria-label={T.queue.changeRoom}
          >
            <Icon><path d="M4 11L12 4l8 7M6 10v9a1 1 0 0 0 1 1h3v-5h4v5h3a1 1 0 0 0 1-1v-9" /></Icon>
          </button>
        </div>
      </header>

      <main className="wr-main">
        <section className="wr-scan">
          <h1>{T.queue.scanTitle}</h1>
          <p>{T.queue.scanText}</p>
          <div className="wr-qr"><QRCode url={registerUrl} size={Math.round(screen.unit * 24)} /></div>
        </section>

        <div className="wr-stage">
          {queue.length === 0 ? (
            <section className="wr-empty">
              <div className="wr-deck wr-deck-big"><IdleTurntable artwork="" /></div>
              <h2>{phrase}</h2>
              <p>{T.queue.stageFree}</p>
            </section>
          ) : (
            <>
              <NextUp entry={queue[0]} alone={rows.length === 0} T={T} />
              {rows.length > 0 && (
                <ol className="wr-list" start={2}>
                  {rows.map(function (entry, i) {
                    return <QueueRow key={entry.id} entry={entry} position={i + 2} />
                  })}
                </ol>
              )}
              {hidden > 0 && <p className="wr-more">{T.queue.more(hidden)}</p>}
            </>
          )}
        </div>
      </main>

      {sung.length > 0 && (
        <footer className="wr-sung">
          <span className="wr-label">{T.queue.sungTonight}</span>
          {sung.map(function (s) {
            return <span key={s.id} className="wr-sung-item">{s.name} <strong>{language.lang === 'es' ? s.average.replace('.', ',') : s.average}</strong></span>
          })}
        </footer>
      )}

      {speedTestState[0] && <SpeedTestModal onClose={function () { setSpeedTestOpen(false) }} />}

      <style>{`
        .wr { position: relative; height: 100vh; overflow: hidden; box-sizing: border-box; padding: 2em 3.6em 2.2em; display: flex; flex-direction: column; color: #fff; font-family: 'Poppins', system-ui, sans-serif; background: radial-gradient(circle at 0 0, rgba(233,30,140,0.36), rgba(233,30,140,0) 48%), radial-gradient(circle at 100% 100%, rgba(139,92,246,0.42), rgba(139,92,246,0) 55%), #07040d; }
        .wr p, .wr h1, .wr h2, .wr ol { margin: 0; padding: 0; }
        .wr-top { flex: none; display: flex; align-items: center; justify-content: space-between; }
        .wr-room { min-width: 0; display: flex; align-items: center; }
        .wr-room img { height: 3.8em; width: auto; max-width: 14em; object-fit: contain; margin-right: 1.2em; }
        .wr-room p { font-size: 1.9em; font-weight: 700; line-height: 1.2; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .wr-tools { flex: none; display: flex; }
        .wr-tools button { width: 44px; height: 44px; margin-left: 10px; border-radius: 14px; display: flex; align-items: center; justify-content: center; color: rgba(255,255,255,0.85); font-size: 15px; font-weight: 700; background: rgba(255,255,255,0.07); border: 1px solid rgba(255,255,255,0.2); box-shadow: none; }
        .wr-tools button svg { stroke: currentColor; }
        .wr-tools button:hover { background: rgba(255,255,255,0.16); }
        .wr-tools button:focus { outline: 3px solid #F4D03F; outline-offset: 3px; }
        .wr-tools button:focus:not(:focus-visible) { outline: none; }

        .wr-main { flex: 1; min-height: 0; display: flex; align-items: center; }
        .wr-scan { flex: none; width: 35em; text-align: center; }
        .wr-scan h1 { white-space: nowrap; font-size: 4em; font-weight: 700; line-height: 1.05; letter-spacing: -0.02em; }
        .wr-scan p { max-width: 16.5em; margin: 0.5em auto 1.1em; font-size: 1.6em; line-height: 1.4; color: rgba(255,255,255,0.86); }
        .wr-qr { display: inline-block; padding: 0.35em; border-radius: 1.7em; background: linear-gradient(120deg, #E91E8C, #F4D03F, #8B5CF6); }
        .wr-qr > div { border-radius: 1.4em !important; }

        .wr-stage { flex: 1; min-width: 0; margin-left: 4.5em; }
        .wr-label { color: #F4D03F; font-size: 1.5em; font-weight: 700; line-height: 1.2; }
        .wr-deck { flex: none; width: 21em; }
        .wr-deck .tt-deck { width: 100%; max-width: none; }
        .wr-deck .tt-disc { box-shadow: 0 0 2.6em rgba(139,92,246,0.45); }

        .wr-empty { text-align: center; }
        .wr-deck-big { width: 30em; margin: 0 auto; }
        .wr-empty h2 { max-width: 18em; margin: 0.7em auto 0; text-wrap: balance; font-size: 2.1em; font-weight: 700; line-height: 1.2; }
        .wr-empty p { margin-top: 0.4em; font-size: 1.5em; color: rgba(255,255,255,0.82); }

        .wr-next { display: flex; align-items: center; }
        .wr-alone .wr-deck { width: 27em; }
        .wr-next-info { flex: 1; min-width: 0; margin-left: 2.4em; }
        .wr-person { display: flex; align-items: center; margin-top: 0.7em; }
        .wr-face { flex: none; width: 2em; height: 2em; font-size: 1.6em; border-radius: 50%; overflow: hidden; display: flex; align-items: center; justify-content: center; background: linear-gradient(135deg, #8B5CF6, #E91E8C); }
        .wr-face img { width: 100%; height: 100%; object-fit: cover; }
        .wr-person .wr-face { font-size: 2.1em; }
        .wr-name { flex: 1; min-width: 0; margin-left: 0.35em !important; font-size: 3.4em; font-weight: 700; line-height: 1.1; overflow-wrap: anywhere; word-break: break-word; }
        .wr-name-long { font-size: 2.3em; }
        .wr-song { margin-top: 0.7em !important; font-size: 1.9em; font-weight: 600; line-height: 1.25; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
        .wr-artist { margin-top: 0.2em !important; font-size: 1.5em; color: rgba(255,255,255,0.8); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

        .wr-list { margin-top: 1.3em !important; list-style: none; }
        .wr-row { display: flex; align-items: center; padding: 0.55em 0; border-top: 1px solid rgba(255,255,255,0.14); }
        .wr-row .wr-face { width: 1.75em; height: 1.75em; font-size: 1.5em; }
        .wr-pos { flex: none; width: 1.5em; font-size: 1.6em; font-weight: 700; color: #B79CFF; }
        .wr-row-text { flex: 1; min-width: 0; margin-left: 1em; }
        .wr-row-text strong, .wr-row-text span { display: block; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .wr-row-text strong { font-size: 1.5em; font-weight: 700; line-height: 1.25; }
        .wr-row-text span { font-size: 1.2em; line-height: 1.35; color: rgba(255,255,255,0.8); }
        .wr-more { padding-top: 0.6em !important; font-size: 1.3em; font-weight: 600; color: #F4D03F; border-top: 1px solid rgba(255,255,255,0.14); }

        .wr-sung { flex: none; margin-top: 1em; display: flex; align-items: baseline; justify-content: center; white-space: nowrap; overflow: hidden; }
        .wr-sung .wr-label { font-size: 1.3em; }
        .wr-sung-item { margin-left: 1.8em; font-size: 1.3em; font-weight: 500; }
        .wr-sung-item strong { color: #7ED957; font-weight: 700; }

        .wr-in { animation: wrIn 0.5s ease-out both; }
        /* Sin opacidad: si la tele va lenta, el texto igual se lee desde el inicio. */
        @keyframes wrIn { from { transform: translateX(1.4em); } to { transform: none; } }
        @media (prefers-reduced-motion: reduce) { .wr-in { animation: none; } }

        .wr-stacked { height: auto; min-height: 100vh; padding: 16px 20px 28px; }
        .wr-stacked .wr-top { flex-wrap: wrap; justify-content: center; }
        .wr-stacked .wr-room { width: 100%; justify-content: center; margin-bottom: 12px; }
        .wr-stacked .wr-tools button:first-child { margin-left: 0; }
        .wr-stacked .wr-main { display: block; padding-top: 28px; }
        .wr-stacked .wr-scan { width: auto; }
        .wr-stacked .wr-scan h1 { font-size: 3em; }
        .wr-stacked .wr-stage { margin: 32px 0 0; }
        .wr-stacked .wr-next .wr-deck { width: 18em; margin: 0 auto; }
        .wr-stacked .wr-deck-big { width: 20em; }
        .wr-stacked .wr-next { display: block; text-align: center; }
        .wr-stacked .wr-next-info { margin: 16px 0 0; }
        .wr-stacked .wr-person { justify-content: center; }
        .wr-stacked .wr-name { flex: 0 1 auto; font-size: 2em; }
        .wr-stacked .wr-song { font-size: 1.4em; }
        .wr-stacked .wr-sung { flex-wrap: wrap; margin-top: 24px; }
      `}</style>
    </div>
  )
}

function SpeedTestModal(props) {
  var onClose = props.onClose
  var T = useLanguage().T
  var statusState = useState('testing')
  var status = statusState[0]
  var setStatus = statusState[1]
  var mbpsState = useState(null)
  var mbps = mbpsState[0]
  var setMbps = mbpsState[1]

  useEffect(function () {
    var cancelled = false
    var PARALLEL_CONNECTIONS = 6
    var BYTES_PER_CONNECTION = 4 * 1024 * 1024 // 4MB cada una, 24MB en total

    function runTest() {
      var startTime = performance.now()
      var requests = []
      for (var i = 0; i < PARALLEL_CONNECTIONS; i++) {
        requests.push(
          fetch('https://speed.cloudflare.com/__down?bytes=' + BYTES_PER_CONNECTION + '&i=' + i, { cache: 'no-store' })
            .then(function (res) { return res.arrayBuffer() })
        )
      }
      Promise.all(requests)
        .then(function (buffers) {
          if (cancelled) return
          var totalBytes = buffers.reduce(function (sum, b) { return sum + b.byteLength }, 0)
          var seconds = (performance.now() - startTime) / 1000
          var bits = totalBytes * 8
          var result = (bits / seconds) / 1000000
          setMbps(Math.round(result * 10) / 10)
          setStatus('done')
        })
        .catch(function () {
          if (!cancelled) setStatus('error')
        })
    }

    runTest()
    return function () { cancelled = true }
  }, [])

  function calidad(v) {
    if (v === null) return null
    if (v >= 15) return { label: T.queue.speedModal.excellent, color: '#7ED957' }
    if (v >= 5) return { label: T.queue.speedModal.enough, color: '#F4D03F' }
    return { label: T.queue.speedModal.maybeCuts, color: '#E9544A' }
  }

  var q = calidad(mbps)

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center px-6"
      style={{ background: 'rgba(0,0,0,0.75)' }}
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-3xl border-2 px-8 py-9 text-center"
        style={{ borderColor: '#F4D03F', background: 'rgba(15,10,20,0.96)', boxShadow: '0 0 40px -8px rgba(244,208,63,0.5)' }}
        onClick={function (e) { e.stopPropagation() }}
      >
        <p className="text-2xl font-extrabold text-white mb-1">{T.queue.speedModal.title}</p>
        <p className="text-sm text-neutral-400 mb-6">{T.queue.speedModal.subtitle}</p>

        {status === 'testing' && (
          <>
            <div className="w-10 h-10 mx-auto rounded-full border-4 border-t-transparent animate-spin mb-5" style={{ borderColor: '#8B5CF6', borderTopColor: 'transparent' }} />
            <p className="text-neutral-300 text-sm">{T.queue.speedModal.measuring}</p>
          </>
        )}

        {status === 'done' && (
          <>
            <p className="text-6xl font-extrabold leading-none mb-2" style={{ color: '#F4D03F' }}>
              {mbps}
            </p>
            <p className="text-sm uppercase tracking-widest text-neutral-400 mb-4">{T.queue.speedModal.mbpsLabel}</p>
            {q && (
              <p className="text-base font-bold mb-6" style={{ color: q.color }}>
                {q.label}
              </p>
            )}
          </>
        )}

        {status === 'error' && (
          <p className="text-base text-red-400 mb-6">{T.queue.speedModal.error}</p>
        )}

        <button
          onClick={onClose}
          className="w-full h-11 rounded-xl font-bold text-white"
          style={{ background: 'linear-gradient(90deg, #E91E8C, #8B5CF6)' }}
        >
          {T.queue.speedModal.close}
        </button>
      </div>
    </div>
  )
}
