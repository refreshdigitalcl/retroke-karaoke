import { useEffect, useState } from 'react'
import { useKaraokeSession } from '../contexts/KaraokeSessionContext'
import QRCode from '../components/QRCode'
import FullscreenButton from '../components/FullscreenButton'
import MicStage from '../components/MicStage'
import { largeArtwork } from '../components/TurntableStage'
import { useLanguage } from '../lib/i18n'
import { useSongArtist } from '../lib/useSongArtist'

// Sala de espera de la tele. Queda horas encendida y se abre en televisores con
// navegadores viejos, asi que a proposito:
//   - solo se anima transform y opacity, en pocas capas; nada de blur ni
//     sombras animadas.
//   - las medidas van en em sobre una unidad calculada segun la pantalla, sin
//     clamp(), inset, aspect-ratio ni gap en flex, que esos navegadores ignoran.

var MAX_ROWS = 5
var RETROKE_LOGO = '/landing/retroke-logo-neon-480.png'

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

// Quienes ya cantaron, con foto y promedio. Se vuelve a pedir con cada nota nueva.
function useSungTonight(session) {
  var state = useState([])
  var setList = state[1]
  var sessionId = session.sessionId
  var load = session.loadSessionLeaderboard
  var votes = session.ratings.length
  useEffect(function () {
    if (!sessionId || !votes) {
      setList([])
      return
    }
    var cancelled = false
    load(sessionId).then(function (list) { if (!cancelled) setList(list) }).catch(function () {})
    return function () { cancelled = true }
  }, [sessionId, votes, load])
  return state[0]
}

// Imagen redonda; si no hay o no carga, muestra el respaldo.
function Round(props) {
  var failedState = useState(null)
  var ok = props.src && failedState[0] !== props.src
  return (
    <span className={'wr-round ' + props.className}>
      {ok ? <img src={props.src} alt="" onError={function () { failedState[1](props.src) }} /> : props.fallback}
    </span>
  )
}

function Note() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M9 17V6l10-2v11" /><circle cx="6.5" cy="17" r="2.5" /><circle cx="16.5" cy="15" r="2.5" />
    </svg>
  )
}

// Logo de quien organiza. Sin logo propio no se dibuja nada: el de Retroke ya
// esta fijo en la esquina.
function Host(props) {
  var failedState = useState(null)
  var own = props.logoUrl && failedState[0] !== props.logoUrl
  return (
    <div className="wr-host">
      {own && <img src={props.logoUrl} alt="" onError={function () { failedState[1](props.logoUrl) }} />}
      <p>{props.name}</p>
    </div>
  )
}

// El nombre va lo mas grande posible sin que se corte su palabra mas larga.
function nameSize(name) {
  var longest = name.split(/[\s-]+/).reduce(function (max, word) { return Math.max(max, word.length) }, 1)
  return Math.max(1.8, Math.min(name.length > 12 ? 2.7 : 4.4, 33 / longest))
}

// Quien sigue: la caratula gira como un vinilo, con el microfono quieto encima.
function NextCard(props) {
  var entry = props.entry
  var found = useSongArtist(entry)
  return (
    <section className="wr-panel wr-next">
      <h2 className="wr-title">{props.title}</h2>
      <div className="wr-disc">
        <Round className="wr-vinyl" src={largeArtwork(found.artwork)} fallback={<Note />} />
        <span className="wr-badge"><MicStage live /></span>
      </div>
      <p className="wr-name" style={{ fontSize: nameSize(entry.name) + 'em' }}>{entry.name}</p>
      <p className="wr-song">{entry.song}</p>
      {found.artist && <p className="wr-artist">{found.artist}</p>}
    </section>
  )
}

// La caratula, en miniatura y estirada a toda la pantalla: al agrandarse se
// difumina sola y tine el fondo, sin el filtro blur que traba a las teles.
function Backdrop(props) {
  var found = useSongArtist(props.entry)
  if (!found.artwork) return null
  return <img className="wr-backdrop" src={found.artwork.replace(/\/\d+x\d+/, '/30x30')} alt="" key={found.artwork} />
}

function QueueRow(props) {
  var entry = props.entry
  var found = useSongArtist(entry)
  return (
    <li className="wr-row wr-in">
      <span className="wr-pos">{props.position}</span>
      <Round className="wr-row-cover" src={largeArtwork(found.artwork)} fallback={<Note />} />
      <span className="wr-row-text">
        <strong>{entry.name}</strong>
        <span>{entry.song}</span>
        {found.artist && <span>{found.artist}</span>}
      </span>
    </li>
  )
}

// Barra que corre a todo el ancho. Son dos mitades iguales y se desplaza justo
// una, asi el ciclo no tiene corte; cada mitad se repite hasta llenar la tele.
function Ticker(props) {
  var repeat = Math.max(1, Math.ceil(9 / props.count))
  var copies = []
  for (var i = 0; i < repeat; i++) copies.push(i)
  var half = copies.map(function (n) { return <span className="wr-ticker-set" key={n}>{props.children}</span> })
  return (
    <footer className="wr-ticker">
      <div className="wr-ticker-track" style={{ animationDuration: repeat * props.count * 5 + 's' }}>
        <div className="wr-ticker-half">{half}</div>
        <div className="wr-ticker-half" aria-hidden="true">{half}</div>
      </div>
    </footer>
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
  var queue = session.queue
  var screen = useScreenUnit()
  var speedTestState = useState(false)
  var setSpeedTestOpen = speedTestState[1]

  // El logo propio es de Pro; sin logo (o en gratis) va el de Retroke.
  var logoUrl = session.workspacePlan === 'PRO' && session.hasFeature('custom_branding') ? session.logoUrl : null

  var sung = useSungTonight(session)
  var rows = queue.slice(1, 1 + MAX_ROWS)
  var hidden = queue.length - 1 - rows.length
  var free = []
  for (var n = rows.length; n < MAX_ROWS; n++) free.push(n + (queue.length ? 2 : 1))
  var registerUrl = window.location.origin + '/registro?' + session.spaceParam

  function score(value) {
    var text = value.toFixed(1)
    return language.lang === 'es' ? text.replace('.', ',') : text
  }

  return (
    <div className={'wr' + (screen.stacked ? ' wr-stacked' : '')} style={{ fontSize: screen.unit + 'px' }}>
      {queue.length > 0 && <Backdrop entry={queue[0]} />}
      <div className="wr-shade" />
      <span className="wr-beam wr-beam-1" />
      <span className="wr-beam wr-beam-2" />

      <header className="wr-top">
        <img className="wr-logo" src={RETROKE_LOGO} alt="Retroke" />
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
        {queue.length > 0 ? (
          <NextCard key={queue[0].id} entry={queue[0]} title={T.queue.upNext} />
        ) : (
          <section className="wr-panel wr-next">
            <div className="wr-free-mic"><MicStage live /></div>
            <h2 className="wr-free">{T.queue.stageFree}</h2>
            <p className="wr-song">{T.queue.stageFreeText}</p>
          </section>
        )}

        <section className="wr-scan">
          <Host logoUrl={logoUrl} name={session.barName} />
          <h1>{T.queue.scanTitle[0]} <span>{T.queue.scanTitle[1]}</span></h1>
          <div className="wr-qr"><QRCode url={registerUrl} size={Math.round(screen.unit * 24)} /></div>
          <p className="wr-scan-text">{T.queue.scanText}</p>
        </section>

        <section className="wr-panel wr-line">
          <h2 className="wr-title">{T.queue.waiting}</h2>
          <ol>
            {rows.map(function (entry, i) {
              return <QueueRow key={entry.id} entry={entry} position={i + 2} />
            })}
            {/* Los turnos que sobran se muestran libres, como invitacion. */}
            {free.map(function (position, i) {
              return (
                <li className="wr-row wr-row-free" key={'libre' + position}>
                  <span className="wr-pos">{position}</span>
                  <span className="wr-slot"><b>+</b></span>
                  <span className="wr-row-text"><strong>{i === 0 ? T.queue.slotYours : T.queue.slotFree}</strong></span>
                </li>
              )
            })}
          </ol>
          {hidden > 0 && <p className="wr-more">{T.queue.more(hidden)}</p>}
        </section>
      </main>

      {sung.length > 0 ? (
        <Ticker count={sung.length + 1}>
          <span className="wr-ticker-label">{T.queue.sungTonight}</span>
          {sung.map(function (s) {
            return (
              <span key={s.id} className="wr-ticker-item">
                <Round className="wr-ticker-face" src={s.photo} fallback={s.avatar || '🎤'} />
                <span>{s.name}</span>
                <strong>{score(s.average)}</strong>
              </span>
            )
          })}
        </Ticker>
      ) : (
        <Ticker count={T.queue.heroPhrases.length}>
          {T.queue.heroPhrases.map(function (phrase) {
            return <span key={phrase} className="wr-ticker-phrase">{phrase}</span>
          })}
        </Ticker>
      )}

      {speedTestState[0] && <SpeedTestModal onClose={function () { setSpeedTestOpen(false) }} />}

      <style>{`
        .wr { position: relative; height: 100vh; overflow: hidden; box-sizing: border-box; display: flex; flex-direction: column; color: #fff; font-family: 'Poppins', system-ui, sans-serif; background: #0a0512; }
        .wr p, .wr h1, .wr h2, .wr ol { margin: 0; padding: 0; }
        .wr-backdrop, .wr-shade { position: absolute; top: 0; left: 0; width: 100%; height: 100%; }
        .wr-backdrop { object-fit: cover; opacity: 0.42; }
        .wr-shade { background: linear-gradient(rgba(10,5,18,0.8), rgba(10,5,18,0) 18%), radial-gradient(circle at 0 100%, rgba(233,30,140,0.6), rgba(233,30,140,0) 52%), radial-gradient(circle at 100% 100%, rgba(124,77,235,0.66), rgba(124,77,235,0) 52%), rgba(10,5,18,0.45); }
        .wr-beam { position: absolute; top: -6em; left: 12%; width: 22em; height: 62em; transform-origin: 50% 0; opacity: 0.2; -webkit-clip-path: polygon(49% 0, 51% 0, 100% 100%, 0 100%); clip-path: polygon(49% 0, 51% 0, 100% 100%, 0 100%); background: linear-gradient(#FF5DB4, rgba(255,93,180,0) 85%); animation: wrBeam 9s ease-in-out infinite; }
        .wr-beam-2 { left: auto; right: 12%; background: linear-gradient(#9B72FF, rgba(155,114,255,0) 85%); animation-name: wrBeam2; animation-duration: 11s; }
        @keyframes wrBeam { 0%, 100% { transform: rotate(-34deg); } 50% { transform: rotate(-10deg); } }
        @keyframes wrBeam2 { 0%, 100% { transform: rotate(10deg); } 50% { transform: rotate(34deg); } }

        .wr-top { position: relative; flex: none; display: flex; align-items: center; justify-content: space-between; padding: 1.6em 3em 0; }
        .wr-logo { height: 2.8em; min-height: 44px; width: auto; }
        .wr-tools { display: flex; }
        .wr-tools button { width: 44px; height: 44px; margin-left: 10px; border-radius: 14px; display: flex; align-items: center; justify-content: center; color: rgba(255,255,255,0.85); font-size: 15px; font-weight: 700; background: rgba(255,255,255,0.07); border: 1px solid rgba(255,255,255,0.2); box-shadow: none; }
        .wr-tools button svg { stroke: currentColor; }
        .wr-tools button:hover { background: rgba(255,255,255,0.16); }
        .wr-tools button:focus { outline: 3px solid #F4D03F; outline-offset: 3px; }
        .wr-tools button:focus:not(:focus-visible) { outline: none; }

        .wr-main { position: relative; flex: 1; min-height: 0; display: flex; align-items: stretch; padding: 1em 3em 1.6em; }
        .wr-panel { flex: 1 1 0; min-width: 0; box-sizing: border-box; padding: 1.8em; border-radius: 1.8em; background: rgba(11,7,20,0.72); border: 1px solid rgba(155,114,255,0.5); overflow: hidden; }
        .wr-title { font-size: 1.7em; font-weight: 700; line-height: 1.2; color: #FF5DB4; }

        .wr-next { display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; }
        .wr-next > * { flex: none; max-width: 100%; }
        .wr-next .wr-title { max-width: 10em; }
        .wr-disc { position: relative; width: 16em; margin: 1.3em 0 1em; }
        .wr-vinyl { width: 16em; height: 16em; box-sizing: border-box; border: 1.1em solid #16111f; box-shadow: 0 0 0 0.2em #9B72FF; animation: wrSpin 14s linear infinite; }
        .wr-vinyl img { border-radius: 50%; }
        .wr-badge { position: absolute; right: -1.4em; bottom: -0.9em; width: 7em; }
        @keyframes wrSpin { to { transform: rotate(360deg); } }
        .wr-name { font-weight: 700; line-height: 1.08; letter-spacing: -0.01em; color: #F4D03F; overflow-wrap: break-word; word-break: break-word; }
        .wr-song { margin-top: 0.3em !important; font-size: 1.7em; font-weight: 600; line-height: 1.25; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
        .wr-artist { margin-top: 0.15em !important; font-size: 1.4em; line-height: 1.3; color: rgba(255,255,255,0.85); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .wr-free-mic { width: 19em; }
        .wr-free { margin-top: 0.5em !important; font-size: 2.8em; font-weight: 700; line-height: 1.1; color: #F4D03F; }

        .wr-scan { flex: none; width: 34em; margin: 0 1.6em; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; }
        .wr-host { max-width: 100%; }
        .wr-host img { display: block; margin: 0 auto 0.3em; width: 5em; height: 5em; box-sizing: border-box; border-radius: 50%; object-fit: cover; border: 0.2em solid #fff; background: #0b0714; }
        .wr-host p { font-size: 1.7em; font-weight: 700; line-height: 1.2; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .wr-scan h1 { margin-bottom: 0.2em; white-space: nowrap; font-size: 3.9em; font-weight: 700; line-height: 1.15; letter-spacing: -0.02em; color: #F4D03F; }
        .wr-scan h1 span { color: #FF5DB4; }
        .wr-scan-text { margin-top: 0.6em !important; font-size: 1.3em; line-height: 1.4; }
        .wr-qr { padding: 0.75em; border-radius: 2em; background: linear-gradient(120deg, #E91E8C, #F4D03F, #8B5CF6); }
        .wr-qr > div { border-radius: 1.3em !important; }

        .wr-round { flex: none; border-radius: 50%; overflow: hidden; display: flex; align-items: center; justify-content: center; background: linear-gradient(135deg, #8B5CF6, #E91E8C); }
        .wr-round img { width: 100%; height: 100%; object-fit: cover; }
        .wr-round svg { width: 50%; height: 50%; }

        .wr-line { display: flex; flex-direction: column; }
        .wr-line ol { flex: 1; min-height: 0; margin-top: 0.6em; display: flex; flex-direction: column; list-style: none; }
        .wr-row { flex: 1 1 0; min-height: 0; display: flex; align-items: center; border-top: 1px solid rgba(255,255,255,0.14); }
        .wr-row:first-child { border-top: 0; }
        .wr-pos { flex: none; width: 1.2em; font-size: 1.6em; font-weight: 700; color: #B79CFF; }
        .wr-row-cover, .wr-slot { width: 4em; height: 4em; }
        .wr-slot { flex: none; box-sizing: border-box; border-radius: 50%; border: 0.15em dashed rgba(183,156,255,0.6); display: flex; align-items: center; justify-content: center; color: #B79CFF; }
        .wr-slot b { font-size: 1.9em; font-weight: 500; line-height: 1; }
        .wr-row-text { flex: 1; min-width: 0; margin-left: 0.8em; }
        .wr-row-text strong, .wr-row-text span { display: block; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .wr-row-text strong { font-size: 1.25em; font-weight: 700; line-height: 1.3; }
        .wr-row-text span { font-size: 1.1em; line-height: 1.35; color: rgba(255,255,255,0.85); }
        .wr-row-free .wr-row-text strong { font-size: 1.35em; font-weight: 500; color: rgba(255,255,255,0.75); }
        .wr-more { flex: none; padding-top: 0.6em !important; font-size: 1.3em; font-weight: 600; color: #F4D03F; }

        .wr-ticker { position: relative; flex: none; overflow: hidden; background: #0b0714; border-top: 0.15em solid #8B5CF6; }
        .wr-ticker-track { display: flex; width: max-content; min-width: 200%; animation: wrTicker 45s linear infinite; }
        .wr-ticker-half { flex: 1 0 50%; display: flex; justify-content: space-around; }
        .wr-ticker-set { flex: 1 0 auto; display: flex; align-items: center; justify-content: space-around; height: 5em; white-space: nowrap; }
        .wr-ticker-label, .wr-ticker-phrase { padding: 0 1.4em; font-size: 1.45em; font-weight: 700; }
        .wr-ticker-item { display: flex; align-items: center; padding: 0 1.8em; }
        .wr-ticker-face { width: 2em; height: 2em; font-size: 1.6em; }
        .wr-ticker-item > span + span { margin-left: 0.5em; font-size: 1.45em; font-weight: 600; }
        .wr-ticker-item strong { margin-left: 0.5em; padding: 0.1em 0.65em; border-radius: 1em; font-size: 1.5em; font-weight: 700; background: linear-gradient(90deg, #D4187E, #7C4DEB); }
        @keyframes wrTicker { from { transform: translateX(0); } to { transform: translateX(-50%); } }

        .wr-in { animation: wrIn 0.5s ease-out both; }
        /* Sin opacidad: si la tele va lenta, el texto igual se lee desde el inicio. */
        @keyframes wrIn { from { transform: translateX(1.4em); } to { transform: none; } }
        @media (prefers-reduced-motion: reduce) { .wr-in, .wr-ticker-track, .wr-beam, .wr-vinyl { animation: none; } }

        .wr-stacked { height: auto; min-height: 100vh; }
        .wr-stacked .wr-top { padding: 16px 20px 20px; }
        .wr-stacked .wr-main { display: block; padding: 0 20px 28px; }
        .wr-stacked .wr-scan { width: auto; margin: 28px 0; }
        .wr-stacked .wr-scan h1 { font-size: 3em; }
        .wr-stacked .wr-row { padding: 10px 0; }
        .wr-stacked .wr-line ol { display: block; }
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
