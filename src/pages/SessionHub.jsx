import { WORLD_ENABLED } from '../lib/features'
import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useRetrokeFont } from '../lib/fonts'
import RetroNeonBg from '../components/RetroNeonBg'
import MicStage from '../components/MicStage'
import RetrokeSkeleton from '../components/retroke/RetrokeSkeleton'
import RetrokeIcon from '../components/retroke/RetrokeIcon'
import { RETROKE_STYLES } from '../components/retroke/retrokeStyles'
import RetrokeNavbar from '../components/RetrokeNavbar'
import SelectionHero from '../components/SelectionHero'
import RoomExperienceCard from '../components/RoomExperienceCard'
import RetroEqualizer from '../components/RetroEqualizer'
import HeroBackdropPhoto from '../components/HeroBackdropPhoto'

// SessionHub -- rediseño maestro de la pantalla de seleccion (retroke.cl
// sin ?bar/?ws) y de la navegacion global. Ver conversacion "REDISEÑO
// MAESTRO DE EXPERIENCIA" -- transformacion visual, sin regresion
// funcional: toda la logica de abajo (useActiveSessions, PinGate,
// saveRoom, el sonido de bienvenida, el boton de descarga del APK) sigue
// siendo exactamente la misma que ya funcionaba, solo cambia la capa
// visual que la envuelve, ahora conectada al mismo sistema (Retroke
// Visual System 2.0 / tokens --rk-*) que ya usa Retroke World, en vez de
// tener su propio lenguaje aislado.

// Mismos 3 links de siempre (RetrokeNavbar.DEFAULT_LINKS) + un acceso
// directo a "Ingresar a Retroke" (/dj, la misma pantalla de login que ya usan
// LandingPage/WelcomePage) -- pedido explicito: alguien que llega a la
// pantalla de seleccion de salas y quiere ABRIR una sala como DJ no tenia
// forma de hacerlo sin salir a /inicio primero. Se arma esta lista aca (no
// se toca el default de RetrokeNavbar) porque ese componente es
// compartido y el resto de las pantallas que lo usen a futuro no
// necesariamente quieren este link.
var SESSION_HUB_NAV_LINKS = [
  { key: 'inicio', label: 'Inicio', href: '/inicio' },
  ...(WORLD_ENABLED ? [{ key: 'world', label: 'Retroke World', href: '/world', pulse: true }] : []),
  { key: 'precios', label: 'Precio', href: '/precios' },
  { key: 'dj', label: 'Karaoke DJ', href: '/dj' }
]

function saveRoom(href) {
  try {
    localStorage.setItem('retroke_last_room', href)
  } catch (e) {}
}

function useActiveSessions() {
  var listState = useState(null)
  var list = listState[0]
  var setList = listState[1]

  useEffect(function () {
    var cancelled = false

    function load() {
      supabase
        .from('sessions')
        .select('*, bars(name, slug), workspaces(name, type)')
        .eq('status', 'active')
        .order('started_at', { ascending: false })
        .then(function (result) {
          if (cancelled) return
          var rows = result.data || []
          var mapped = rows.map(function (r) {
            var isBar = !!r.bars
            return {
              id: r.id,
              name: r.name,
              pin: r.pin || null,
              screenMode: r.screen_mode,
              song: r.current_singer ? r.current_singer.song : null,
              artworkUrl: r.current_singer ? r.current_singer.artworkUrl : null,
              placeName: isBar ? r.bars.name : (r.workspaces ? r.workspaces.name : 'Sin nombre'),
              kind: isBar ? 'bar' : (r.workspaces && r.workspaces.type === 'HOME' ? 'home' : 'dj'),
              href: isBar ? '/?bar=' + r.bars.slug : '/?ws=' + r.workspace_id
            }
          })
          setList(mapped)
        })
        .catch(function () {
          if (!cancelled) setList([])
        })
    }

    load()
    var interval = setInterval(load, 12000)
    return function () {
      cancelled = true
      clearInterval(interval)
    }
  }, [])

  return list
}

function PinGate(props) {
  var session = props.session
  var onCancel = props.onCancel

  var digitsState = useState(['', '', '', ''])
  var digits = digitsState[0]
  var setDigits = digitsState[1]

  var errorState = useState(false)
  var error = errorState[0]
  var setError = errorState[1]

  function updateDigit(index, value) {
    var clean = value.replace(/\D/g, '').slice(0, 1)
    var next = digits.slice()
    next[index] = clean
    setDigits(next)
    setError(false)

    if (clean && index < 3) {
      var el = document.getElementById('pin-digit-' + (index + 1))
      if (el) el.focus()
    }

    if (clean && index === 3) {
      var fullPin = next.join('')
      if (fullPin.length === 4) {
        checkPin(fullPin, next)
      }
    }
  }

  function checkPin(fullPin, digitsUsed) {
    if (fullPin === session.pin) {
      saveRoom(session.href)
      window.location.href = session.href
    } else {
      setError(true)
      setDigits(['', '', '', ''])
      var el = document.getElementById('pin-digit-0')
      if (el) el.focus()
    }
  }

  return (
    <div className="pin-gate" role="dialog" aria-modal="true" aria-label={'PIN de ' + session.placeName}>
      <div className="pin-card">
        <h2>{session.placeName}</h2>
        <p>Pide el PIN de 4 números al DJ</p>
        <div className="pin-digits">
          {digits.map(function (d, i) {
            return (
              <input
                key={i}
                id={'pin-digit-' + i}
                type="text"
                inputMode="numeric"
                autoComplete="off"
                aria-label={'Número ' + (i + 1) + ' del PIN'}
                value={d}
                autoFocus={i === 0}
                className={error ? 'has-error' : ''}
                onChange={function (e) { updateDigit(i, e.target.value) }}
                onKeyDown={function (e) {
                  if (e.key === 'Escape') onCancel()
                  if (e.key === 'Backspace' && !d && i > 0) {
                    var el = document.getElementById('pin-digit-' + (i - 1))
                    if (el) el.focus()
                  }
                }}
              />
            )
          })}
        </div>
        {error && <p className="pin-error" role="alert">Ese PIN no es. Revísalo e intenta de nuevo.</p>}
        <button type="button" onClick={onCancel}>Volver a las salas</button>
      </div>
      <style>{`
        .pin-gate { position: fixed; inset: 0; z-index: 50; display: flex; align-items: center; justify-content: center; padding: 20px; background: rgba(5,3,10,0.85); backdrop-filter: blur(6px); }
        .pin-card { width: 100%; max-width: 360px; padding: 32px 24px 20px; border-radius: 24px; text-align: center; color: #fff; background: radial-gradient(circle at 0 0, rgba(233,30,140,0.34), transparent 55%), radial-gradient(circle at 100% 100%, rgba(139,92,246,0.4), transparent 55%), #0b0714; border: 1px solid rgba(139,92,246,0.45); animation: pinGateIn 0.25s ease-out; }
        .pin-card h2 { margin: 0; font-size: 24px; font-weight: 700; line-height: 1.2; overflow-wrap: anywhere; }
        .pin-card p { margin: 8px 0 0; font-size: 15px; color: rgba(255,255,255,0.72); }
        .pin-digits { display: flex; justify-content: center; gap: 10px; margin-top: 24px; }
        .pin-digits input { width: 58px; height: 68px; border-radius: 16px; border: 2px solid rgba(139,92,246,0.6); background: rgba(255,255,255,0.07); color: #F4D03F; font-size: 30px; font-weight: 700; text-align: center; outline: none; }
        .pin-digits input:focus { border-color: #F4D03F; }
        .pin-digits input.has-error { border-color: #FF5DB4; }
        .pin-card .pin-error { margin-top: 14px; font-weight: 600; color: #FF5DB4; }
        .pin-card button { min-height: 44px; margin-top: 16px; padding: 0 16px; border-radius: 12px; font-size: 15px; font-weight: 500; color: rgba(255,255,255,0.88); }
        .pin-card button:hover { background: rgba(255,255,255,0.1); }
        .pin-card button:focus-visible { outline: 3px solid #F4D03F; }
        @keyframes pinGateIn { from { opacity: 0; transform: scale(0.94); } }
        @media (prefers-reduced-motion: reduce) { .pin-card { animation: none; } }
      `}</style>
    </div>
  )
}

export default function SessionHub() {
  var sessions = useActiveSessions()

  useRetrokeFont()

  useEffect(function () {
    var played = false
    var audio = new Audio('/sounds/welcome.mp3')
    var timeoutId = null

    function playOnce() {
      if (played) return
      played = true
      audio.play().catch(function () {})
      document.removeEventListener('pointerdown', playOnce)
      document.removeEventListener('keydown', playOnce)
    }

    timeoutId = setTimeout(playOnce, 3000)
    document.addEventListener('pointerdown', playOnce)
    document.addEventListener('keydown', playOnce)

    return function () {
      clearTimeout(timeoutId)
      document.removeEventListener('pointerdown', playOnce)
      document.removeEventListener('keydown', playOnce)
    }
  }, [])

  var selectedState = useState(null)
  var selected = selectedState[0]
  var setSelected = selectedState[1]

  var queryState = useState('')
  var query = queryState[0]
  var setQuery = queryState[1]

  var filteredSessions = sessions
    ? sessions.filter(function (s) {
        if (!query.trim()) return true
        var q = query.trim().toLowerCase()
        return (s.placeName && s.placeName.toLowerCase().indexOf(q) !== -1) ||
          (s.name && s.name.toLowerCase().indexOf(q) !== -1)
      })
    : null

  function handlePick(s) {
    if (s.pin) {
      setSelected(s)
    } else {
      saveRoom(s.href)
      window.location.href = s.href
    }
  }

  var activeCount = sessions === null ? null : sessions.length

  return (
    <div className="min-h-screen relative overflow-x-hidden flex flex-col items-center px-5 sm:px-8 lg:px-14 pt-20 sm:pt-24 pb-12" style={{ background: 'var(--rk-bg-gradient, #05030a)' }}>
      <style>{RETROKE_STYLES}</style>
      <RetroNeonBg />
      {/* HeroBackdropPhoto vive ahora como hijo directo de la raiz (no
          dentro de rk-hub-page) a proposito -- ver comentario largo en
          HeroBackdropPhoto.jsx: es la unica forma de que el ecualizador
          quede delante de la foto pero detras del texto del hero. */}
      <HeroBackdropPhoto />
      <RetroEqualizer />

      <RetrokeNavbar active={null} links={SESSION_HUB_NAV_LINKS} />

      <div className="rk-hub-page">
        <div className="rk-hub-hero-wrap">
          <SelectionHero />
        </div>

        <main className="rk-hub-rooms">
          {sessions === null && (
            <div className="w-full max-w-sm mx-auto">
              <RetrokeSkeleton lines={3} />
            </div>
          )}

          {sessions !== null && sessions.length === 0 && (
            <section className="rk-hub-empty">
              <div className="rk-hub-empty-deck"><MicStage /></div>
              <h2>No hay salas activas</h2>
              <p>Cuando un DJ abra una, aparecerá aquí sola.</p>
              <a href="/dj">Abrir mi sala</a>
            </section>
          )}

          {sessions !== null && sessions.length > 0 && (
            <>
              <div className="rk-hub-top">
                <h1>
                  <span className="rk-hub-live-dot" aria-hidden="true" />
                  {activeCount === 1 ? '1 sala activa ahora' : activeCount + ' salas activas ahora'}
                </h1>
                <div className="rk-hub-search">
                  <RetrokeIcon name="search" size={18} className="rk-hub-search-icon" />
                  <input
                    type="search"
                    value={query}
                    onChange={function (e) { setQuery(e.target.value) }}
                    placeholder="Busca tu sala"
                    aria-label="Busca tu sala por nombre"
                  />
                </div>
              </div>

              {filteredSessions.length === 0 && (
                <p className="rk-hub-none">No encontramos ninguna sala con ese nombre.</p>
              )}

              <div className={'rk-hub-grid' + (filteredSessions.length > 1 ? ' has-multiple' : '') + (filteredSessions.length === 4 ? ' is-four' : '')}>
                {filteredSessions.map(function (s) {
                  return (
                    <RoomExperienceCard
                      key={s.id}
                      session={s}
                      variant={filteredSessions.length === 1 ? 'hero' : 'default'}
                      onSelect={handlePick}
                    />
                  )
                })}
              </div>
            </>
          )}
        </main>
      </div>

      {selected && (
        <PinGate session={selected} onCancel={function () { setSelected(null) }} />
      )}

      <a
        href="/downloads/retroke.apk"
        download
        className="apk-download-btn"
        title="Descargar la app de Retroke para Android"
      >
        <span className="apk-download-inner">
          <img src="/landing/retroke-mic-icon.png" alt="" className="apk-download-icon" />
          <span className="apk-download-text">
            <span className="apk-download-line1">Descarga</span>
            <span className="apk-download-line2">APK</span>
          </span>
        </span>
        <span className="apk-download-ring" />
      </a>

      <style>{`
        .rk-hub-page {
          position: relative;
          /* z-index 25: por encima del ecualizador (z:20) -- todo lo de
             aca adentro (texto del hero, busqueda, grilla de salas) debe
             pintarse por delante de las barras del ecualizador. La foto
             de fondo (HeroBackdropPhoto) ya no vive aca adentro, quedo
             como hermano a nivel raiz con z-index 15 (ver SessionHub
             arriba y el comentario en HeroBackdropPhoto.jsx). */
          z-index: 25;
          width: 100%;
          max-width: 1280px;
          display: flex;
          flex-direction: column;
          align-items: center;
        }

        .rk-hub-hero-wrap {
          position: relative;
          z-index: 1;
          width: 100%;
          max-width: 860px;
          min-height: 420px;
          display: flex;
          align-items: center;
          justify-content: center;
          padding-bottom: 36px;
        }
        @media (min-width: 1024px) {
          .rk-hub-hero-wrap { max-width: 980px; min-height: 520px; padding-bottom: 44px; }
        }

        /* Zona de salas: mismo estilo del panel Karaoke DJ y las tarjetas. */
        .rk-hub-rooms { width: 100%; padding-top: 14px; max-width: 1040px; font-family: 'Poppins', system-ui, sans-serif; color: #fff; padding-bottom: 72px; }
        .rk-hub-top { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 14px 24px; margin-bottom: 18px; }
        .rk-hub-top h1 { margin: 0; display: flex; align-items: center; gap: 12px; font-size: 22px; font-weight: 700; line-height: 1.2; }
        .rk-hub-live-dot { width: 11px; height: 11px; flex: none; border-radius: 50%; background: #7ED957; box-shadow: 0 0 10px 2px rgba(126,217,87,0.7); animation: rkHubDotPulse 1.8s ease-in-out infinite; }
        @keyframes rkHubDotPulse { 50% { opacity: 0.4; } }
        .rk-hub-search { position: relative; display: flex; align-items: center; flex: 0 1 340px; }
        .rk-hub-search-icon { position: absolute; left: 18px; color: rgba(255,255,255,0.72); pointer-events: none; }
        .rk-hub-search input { width: 100%; height: 52px; padding: 0 18px 0 48px; border-radius: 16px; border: 1px solid rgba(139,92,246,0.6); background: #140d20; color: #fff; font-size: 16px; font-weight: 500; outline: none; }
        .rk-hub-search input::placeholder { color: rgba(255,255,255,0.72); }
        .rk-hub-search input:focus { border-color: #F4D03F; }
        .rk-hub-none { margin: 24px 0; text-align: center; font-size: 16px; color: rgba(255,255,255,0.72); }
        .rk-hub-grid { display: grid; grid-template-columns: minmax(0, 1fr); gap: 16px; }
        .rk-hub-grid.has-multiple { grid-template-columns: repeat(auto-fit, minmax(min(100%, 320px), 1fr)); }
        /* Con cuatro, dos y dos: en tres columnas quedaba una sola abajo. */
        @media (min-width: 768px) { .rk-hub-grid.is-four { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
        .rk-hub-empty { max-width: 520px; margin: 0 auto; padding: 28px 24px; border-radius: 24px; display: flex; flex-direction: column; align-items: center; text-align: center; background: radial-gradient(circle at 0 0, rgba(233,30,140,0.34), transparent 55%), radial-gradient(circle at 100% 100%, rgba(139,92,246,0.4), transparent 55%), #0b0714; border: 1px solid rgba(139,92,246,0.45); }
        .rk-hub-empty-deck { width: 180px; }
        .rk-hub-empty h2 { margin: 18px 0 0; font-size: 24px; font-weight: 700; line-height: 1.2; }
        .rk-hub-empty p { margin: 6px 0 0; font-size: 16px; color: rgba(255,255,255,0.72); }
        .rk-hub-empty a { width: 100%; min-height: 56px; margin-top: 20px; display: grid; place-items: center; border-radius: 18px; font-size: 17px; font-weight: 700; color: #fff; text-decoration: none; background: linear-gradient(90deg, #D4187E, #7C4DEB); }
        .rk-hub-empty a:focus-visible { outline: 3px solid #F4D03F; outline-offset: 3px; }
        @media (max-width: 639px) {
          .rk-hub-top h1 { width: 100%; justify-content: center; }
          .rk-hub-search { flex: 1 1 100%; }
        }
        @media (prefers-reduced-motion: reduce) { .rk-hub-live-dot { animation: none; } }

        .apk-download-btn {
          position: fixed;
          right: clamp(14px, 3vw, 32px);
          bottom: clamp(14px, 3vh, 32px);
          z-index: 40;
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 10px 20px 10px 12px;
          border-radius: 999px;
          text-decoration: none;
          background: linear-gradient(160deg, rgba(20,10,30,0.95), rgba(10,6,16,0.95));
          border: 2px solid rgba(233,30,140,0.7);
          box-shadow:
            0 0 18px 2px rgba(233,30,140,0.55),
            0 0 36px 6px rgba(139,92,246,0.35),
            0 10px 24px -10px rgba(0,0,0,0.8);
          animation: apkFloat3d 3.6s ease-in-out infinite;
          transform-style: preserve-3d;
          perspective: 600px;
        }
        .apk-download-btn:hover {
          animation-play-state: paused;
          transform: rotateY(0deg) rotateX(0deg) translateY(-4px) scale(1.05);
          box-shadow:
            0 0 26px 4px rgba(233,30,140,0.8),
            0 0 48px 10px rgba(139,92,246,0.5),
            0 14px 28px -10px rgba(0,0,0,0.85);
        }
        @keyframes apkFloat3d {
          0%, 100% { transform: rotateY(-8deg) rotateX(3deg) translateY(0px); }
          25% { transform: rotateY(4deg) rotateX(-2deg) translateY(-6px); }
          50% { transform: rotateY(8deg) rotateX(3deg) translateY(0px); }
          75% { transform: rotateY(-4deg) rotateX(-2deg) translateY(-6px); }
        }
        .apk-download-inner {
          display: flex;
          align-items: center;
          gap: 10px;
        }
        .apk-download-icon {
          width: 34px;
          height: 34px;
          object-fit: contain;
          filter: drop-shadow(0 0 6px rgba(233,30,140,0.9));
          animation: apkIconPulse 2.2s ease-in-out infinite;
        }
        @keyframes apkIconPulse {
          0%, 100% { filter: drop-shadow(0 0 6px rgba(233,30,140,0.9)); }
          50% { filter: drop-shadow(0 0 12px rgba(244,208,63,1)); }
        }
        .apk-download-text {
          display: flex;
          flex-direction: column;
          line-height: 1.05;
        }
        .apk-download-line1 {
          font-size: 10px;
          font-weight: 700;
          letter-spacing: 2px;
          text-transform: uppercase;
          color: #c3bcd4;
        }
        .apk-download-line2 {
          font-size: 16px;
          font-weight: 900;
          letter-spacing: 1px;
          background: linear-gradient(90deg, #F4D03F, #E91E8C, #8B5CF6, #F4D03F);
          background-size: 300% auto;
          -webkit-background-clip: text;
          background-clip: text;
          color: transparent;
          animation: apkTextShimmer 3s linear infinite;
        }
        @keyframes apkTextShimmer {
          0% { background-position: 0% center; }
          100% { background-position: 300% center; }
        }
        .apk-download-ring {
          position: absolute;
          inset: -3px;
          border-radius: 999px;
          border: 1.5px solid rgba(244,208,63,0.5);
          pointer-events: none;
          animation: apkRingPulse 2.2s ease-out infinite;
        }
        @keyframes apkRingPulse {
          0% { opacity: 0.8; transform: scale(1); }
          100% { opacity: 0; transform: scale(1.18); }
        }
        @media (max-width: 480px) {
          .apk-download-line1 { font-size: 9px; }
          .apk-download-line2 { font-size: 14px; }
          .apk-download-icon { width: 28px; height: 28px; }
        }
      `}</style>
    </div>
  )
}
