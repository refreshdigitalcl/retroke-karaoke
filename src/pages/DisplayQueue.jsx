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

var MAX_ROWS = 4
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

function Host(props) {
  var failedState = useState(null)
  var own = props.logoUrl && failedState[0] !== props.logoUrl
  return (
    <div className="wr-host">
      {own
        ? <img className="wr-host-own" src={props.logoUrl} alt="" onError={function () { failedState[1](props.logoUrl) }} />
        : <img className="wr-host-retroke" src={RETROKE_LOGO} alt="Retroke" />}
      <p>{props.name}</p>
    </div>
  )
}

function NextSinger(props) {
  var entry = props.entry
  var found = useSongArtist(entry)
  return (
    <section className="wr-next">
      <h2 className="wr-title">{props.title}</h2>
      <div className="wr-next-row wr-in" key={entry.id}>
        <Round className="wr-cover" src={largeArtwork(found.artwork)} fallback={<Note />} />
        <div className="wr-next-info">
          <p className={entry.name.length > 16 ? 'wr-name wr-name-long' : 'wr-name'}>{entry.name}</p>
          <p className="wr-song">{entry.song}</p>
          {found.artist && <p className="wr-artist">{found.artist}</p>}
        </div>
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
      <Round className="wr-row-cover" src={found.artwork} fallback={<Note />} />
      <span className="wr-row-text">
        <strong>{entry.name}</strong>
        <span>{entry.song}{found.artist ? ', ' + found.artist : ''}</span>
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
  var registerUrl = window.location.origin + '/registro?' + session.spaceParam

  function score(value) {
    var text = value.toFixed(1)
    return language.lang === 'es' ? text.replace('.', ',') : text
  }

  return (
    <div className={'wr' + (screen.stacked ? ' wr-stacked' : '')} style={{ fontSize: screen.unit + 'px' }}>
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

      <main className="wr-main">
        <section className="wr-scan">
          <Host logoUrl={logoUrl} name={session.barName} />
          <h1>{T.queue.scanTitle[0]} <span>{T.queue.scanTitle[1]}</span></h1>
          <p className="wr-scan-text">{T.queue.scanText}</p>
          <div className="wr-qr"><QRCode url={registerUrl} size={Math.round(screen.unit * 24)} /></div>
        </section>

        <div className="wr-stage">
          <div className={rows.length > 0 ? 'wr-show' : 'wr-show wr-show-solo'}>
            <div className="wr-mic"><MicStage live /></div>
            {rows.length > 0 && (
              <section className="wr-line">
                <h2 className="wr-title wr-title-pink">{T.queue.waiting}</h2>
                <ol start={2}>
                  {rows.map(function (entry, i) {
                    return <QueueRow key={entry.id} entry={entry} position={i + 2} />
                  })}
                </ol>
                {hidden > 0 && <p className="wr-more">{T.queue.more(hidden)}</p>}
              </section>
            )}
          </div>
          {queue.length > 0 ? (
            <NextSinger entry={queue[0]} title={T.queue.upNext} />
          ) : (
            <section className="wr-empty">
              <h2>{T.queue.stageFree}</h2>
              <p>{T.queue.stageFreeText}</p>
            </section>
          )}
        </div>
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
          {T.queue.heroPhrases.map(function (phrase, i) {
            return <span key={phrase} className={'wr-ticker-phrase wr-ticker-phrase-' + (i % 3)}>{phrase}</span>
          })}
        </Ticker>
      )}

      {speedTestState[0] && <SpeedTestModal onClose={function () { setSpeedTestOpen(false) }} />}

      <style>{`
        .wr { position: relative; height: 100vh; overflow: hidden; box-sizing: border-box; display: flex; flex-direction: column; color: #fff; font-family: 'Poppins', system-ui, sans-serif; background: radial-gradient(circle at 0 0, rgba(233,30,140,0.36), rgba(233,30,140,0) 48%), radial-gradient(circle at 100% 100%, rgba(139,92,246,0.42), rgba(139,92,246,0) 55%), #07040d; }
        .wr p, .wr h1, .wr h2, .wr ol { margin: 0; padding: 0; }
        .wr-tools { position: absolute; z-index: 2; top: 1.6em; right: 3em; display: flex; }
        .wr-tools button { width: 44px; height: 44px; margin-left: 10px; border-radius: 14px; display: flex; align-items: center; justify-content: center; color: rgba(255,255,255,0.85); font-size: 15px; font-weight: 700; background: rgba(255,255,255,0.07); border: 1px solid rgba(255,255,255,0.2); box-shadow: none; }
        .wr-tools button svg { stroke: currentColor; }
        .wr-tools button:hover { background: rgba(255,255,255,0.16); }
        .wr-tools button:focus { outline: 3px solid #F4D03F; outline-offset: 3px; }
        .wr-tools button:focus:not(:focus-visible) { outline: none; }

        .wr-main { flex: 1; min-height: 0; display: flex; align-items: center; padding: 0 3em; }
        .wr-scan { flex: none; width: 35em; text-align: center; }
        .wr-host img { display: block; margin: 0 auto; }
        .wr-host-own { width: 6.4em; height: 6.4em; box-sizing: border-box; border-radius: 50%; object-fit: cover; border: 0.2em solid #F4D03F; background: #0b0714; }
        .wr-host-retroke { height: 5em; width: auto; }
        .wr-host p { margin-top: 0.25em; font-size: 1.8em; font-weight: 700; line-height: 1.2; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .wr-scan h1 { margin-top: 0.2em; white-space: nowrap; font-size: 4em; font-weight: 700; line-height: 1.1; letter-spacing: -0.02em; color: #F4D03F; }
        .wr-scan h1 span { color: #FF5DB4; }
        .wr-scan-text { margin: 0.3em 0 0.9em !important; font-size: 1.35em; line-height: 1.4; color: rgba(255,255,255,0.88); }
        .wr-qr { display: inline-block; padding: 0.75em; border-radius: 2em; background: linear-gradient(120deg, #E91E8C, #F4D03F, #8B5CF6); }
        .wr-qr > div { border-radius: 1.3em !important; }

        .wr-stage { flex: 1; min-width: 0; margin-left: 4em; padding-top: 4.6em; }
        .wr-show { display: flex; align-items: center; }
        .wr-show-solo { justify-content: center; }
        .wr-mic { flex: none; width: 19.5em; }
        .wr-show-solo .wr-mic { width: 24em; }
        .wr-title { color: #F4D03F; font-size: 1.7em; font-weight: 700; line-height: 1.2; }
        .wr-title-pink { color: #FF5DB4; }

        .wr-round { flex: none; border-radius: 50%; overflow: hidden; display: flex; align-items: center; justify-content: center; background: linear-gradient(135deg, #8B5CF6, #E91E8C); }
        .wr-round img { width: 100%; height: 100%; object-fit: cover; }
        .wr-round svg { width: 56%; height: 56%; }

        .wr-line { flex: 1; min-width: 0; margin-left: 2.6em; }
        .wr-line ol { margin-top: 0.5em; list-style: none; }
        .wr-row { display: flex; align-items: center; padding: 0.5em 0; border-top: 1px solid rgba(255,255,255,0.14); }
        .wr-row:first-child { border-top: 0; }
        .wr-pos { flex: none; width: 1.4em; font-size: 1.6em; font-weight: 700; color: #B79CFF; }
        .wr-row-cover { width: 3.1em; height: 3.1em; }
        .wr-row-text { flex: 1; min-width: 0; margin-left: 1em; }
        .wr-row-text strong, .wr-row-text span { display: block; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .wr-row-text strong { font-size: 1.4em; font-weight: 700; line-height: 1.25; }
        .wr-row-text span { font-size: 1.15em; line-height: 1.35; color: rgba(255,255,255,0.8); }
        .wr-more { padding-top: 0.3em !important; font-size: 1.25em; font-weight: 600; color: #F4D03F; }

        .wr-next { margin-top: 1.6em; padding: 1.4em 2em 1.6em; border-radius: 1.6em; border: 1px solid rgba(139,92,246,0.55); background: radial-gradient(circle at 0 0, rgba(233,30,140,0.34), rgba(233,30,140,0) 55%), radial-gradient(circle at 100% 100%, rgba(139,92,246,0.4), rgba(139,92,246,0) 55%), #0b0714; }
        .wr-next-row { display: flex; align-items: center; margin-top: 0.8em; }
        .wr-cover { width: 9em; height: 9em; }
        .wr-next-info { flex: 1; min-width: 0; margin-left: 2em; }
        .wr-name { font-size: 3.2em; font-weight: 700; line-height: 1.12; overflow-wrap: anywhere; word-break: break-word; }
        .wr-name-long { font-size: 2.3em; }
        .wr-song { margin-top: 0.15em !important; font-size: 1.8em; font-weight: 600; line-height: 1.25; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .wr-artist { font-size: 1.45em; color: rgba(255,255,255,0.82); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

        .wr-empty { margin-top: 1.6em; text-align: center; }
        .wr-empty h2 { font-size: 2.8em; font-weight: 700; line-height: 1.15; color: #F4D03F; }
        .wr-empty p { margin-top: 0.4em; font-size: 1.6em; color: rgba(255,255,255,0.88); }

        .wr-ticker { flex: none; overflow: hidden; background: #0b0714; border-top: 0.15em solid #8B5CF6; }
        .wr-ticker-track { display: flex; width: max-content; min-width: 200%; animation: wrTicker 45s linear infinite; }
        .wr-ticker-half { flex: 1 0 50%; display: flex; justify-content: space-around; }
        .wr-ticker-set { flex: 1 0 auto; display: flex; align-items: center; justify-content: space-around; height: 5em; white-space: nowrap; }
        .wr-ticker-label, .wr-ticker-phrase { padding: 0 1.4em; font-size: 1.45em; font-weight: 700; color: #F4D03F; }
        .wr-ticker-phrase-1 { color: #FF5DB4; }
        .wr-ticker-phrase-2 { color: #B79CFF; }
        .wr-ticker-item { display: flex; align-items: center; padding: 0 1.8em; }
        .wr-ticker-face { width: 2em; height: 2em; font-size: 1.6em; }
        .wr-ticker-item > span + span { margin-left: 0.5em; font-size: 1.45em; font-weight: 600; }
        .wr-ticker-item strong { margin-left: 0.4em; font-size: 1.8em; font-weight: 700; color: #7ED957; }
        @keyframes wrTicker { from { transform: translateX(0); } to { transform: translateX(-50%); } }

        .wr-in { animation: wrIn 0.5s ease-out both; }
        /* Sin opacidad: si la tele va lenta, el texto igual se lee desde el inicio. */
        @keyframes wrIn { from { transform: translateX(1.4em); } to { transform: none; } }
        @media (prefers-reduced-motion: reduce) { .wr-in, .wr-ticker-track { animation: none; } }

        .wr-stacked { height: auto; min-height: 100vh; }
        .wr-stacked .wr-tools { position: static; justify-content: center; padding: 16px 0 20px; }
        .wr-stacked .wr-tools button:first-child { margin-left: 0; }
        .wr-stacked .wr-main { display: block; padding: 0 20px 28px; }
        .wr-stacked .wr-scan { width: auto; }
        .wr-stacked .wr-scan h1 { font-size: 3em; }
        .wr-stacked .wr-stage { margin: 28px 0 0; padding: 0; }
        .wr-stacked .wr-show { display: block; }
        .wr-stacked .wr-mic { width: 18em; margin: 0 auto; }
        .wr-stacked .wr-line { margin: 24px 0 0; }
        .wr-stacked .wr-next { padding: 1.2em; }
        .wr-stacked .wr-cover { width: 6em; height: 6em; }
        .wr-stacked .wr-next-info { margin-left: 1em; }
        .wr-stacked .wr-name { font-size: 1.9em; }
        .wr-stacked .wr-song { font-size: 1.4em; white-space: normal; }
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
