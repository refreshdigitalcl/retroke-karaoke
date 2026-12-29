import { memo, useEffect, useRef, useState } from 'react'

// Pantalla "¡Es tu turno!" del celular: una tornamesa con la carátula de la
// canción girando. El brazo baja al disco cuando empieza la presentación y las
// luces alrededor del plato responden al volumen real del micrófono.
//
// phase: 'waiting' (preparando el micrófono) | 'ready' | 'singing'
// level: 0-100, volumen actual del micrófono.

const TICKS = 60
const CX = 47
const CY = 51

// iTunes entrega miniaturas de 60 o 100 px; la misma dirección sirve la
// versión grande cambiando el tamaño.
export function largeArtwork(url) {
  if (!url) return ''
  return url.replace(/\/\d+x\d+(bb)?(\.\w+)$/, '/600x600$1$2')
}

const Disc = memo(function Disc({ artwork, phase }) {
  const spinRef = useRef(null)
  const animRef = useRef(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => setFailed(false), [artwork])

  useEffect(() => {
    const el = spinRef.current
    if (!el || !el.animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const anim = el.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(360deg)' }], {
      duration: 5000,
      iterations: Infinity
    })
    animRef.current = anim
    return () => anim.cancel()
  }, [])

  // Cambia la velocidad sin que el disco salte de posición.
  useEffect(() => {
    // Los televisores viejos no tienen updatePlaybackRate.
    const anim = animRef.current
    const rate = phase === 'singing' ? 1 : 0.45
    if (anim && anim.updatePlaybackRate) anim.updatePlaybackRate(rate)
    else if (anim) anim.playbackRate = rate
  }, [phase])

  return (
    <div className="tt-disc">
      <div ref={spinRef} className="tt-vinyl">
        <div className="tt-label">
          {artwork && !failed ? (
            <img src={artwork} alt="" onError={() => setFailed(true)} />
          ) : (
            <img className="tt-logo" src="/landing/retroke-logo-neon-480.png" alt="" />
          )}
        </div>
      </div>
      <div className="tt-shine" />
      <div className="tt-spindle" />
    </div>
  )
})

const VoiceRing = memo(function VoiceRing({ lit }) {
  return (
    <g>
      {Array.from({ length: TICKS }).map((_, i) => {
        // Se encienden desde abajo hacia arriba, por los dos lados a la vez.
        const step = Math.min(i, TICKS - i)
        const on = step < lit
        const color = step < 12 ? '#E91E8C' : step < 22 ? '#8B5CF6' : '#F4D03F'
        return (
          <line
            key={i}
            x1={CX}
            x2={CX}
            y1={CY + 42.4}
            y2={CY + 45.6}
            transform={`rotate(${(i * 360) / TICKS} ${CX} ${CY})`}
            stroke={on ? color : 'rgba(255,255,255,0.16)'}
            strokeWidth="1.3"
            strokeLinecap="round"
          />
        )
      })}
    </g>
  )
})

export const TURNTABLE_STEPS = TICKS / 2 + 1

// La tornamesa sola, para usarla tambien fuera del celular (panel del DJ).
// lit: cuantas luces van encendidas por lado, de 0 a TURNTABLE_STEPS.
export function Turntable({ artwork, phase, lit }) {
  return (
    <div className={'tt-deck tt-' + phase} aria-hidden="true">
      <Disc artwork={artwork} phase={phase} />
      <svg className="tt-overlay" viewBox="0 0 104 100">
        <defs>
          <linearGradient id="tt-metal" x1="0" x2="1">
            <stop offset="0" stopColor="#8d8799" />
            <stop offset="0.45" stopColor="#ffffff" />
            <stop offset="1" stopColor="#77718a" />
          </linearGradient>
        </defs>
        <VoiceRing lit={lit} />
        <circle cx="96" cy="11" r="7" fill="#17101f" stroke="#8B5CF6" strokeWidth="0.8" />
        <g className="tt-arm">
          <rect x="94.2" y="1.5" width="3.6" height="6" rx="1" fill="#4b4557" />
          <rect x="95.2" y="6" width="1.6" height="55" rx="0.8" fill="url(#tt-metal)" />
          <rect x="93.8" y="59" width="4.4" height="9" rx="1.2" fill="#E91E8C" />
          <rect x="95.6" y="68" width="0.8" height="2" fill="#ffffff" />
        </g>
        <circle cx="96" cy="11" r="3.4" fill="url(#tt-metal)" />
      </svg>
      <style>{`
        /* Sin aspect-ratio, inset ni min(): los televisores viejos los ignoran. */
        .tt-deck { position: relative; width: 100%; max-width: 46vh; }
        .tt-deck::before, .tt-disc::before { content: ''; display: block; padding-top: 96.154%; }
        .tt-disc::before { padding-top: 100%; }
        .tt-overlay { position: absolute; top: 0; left: 0; width: 100%; height: 100%; overflow: visible; }
        .tt-disc { position: absolute; left: 6.73%; top: 11%; width: 76.92%; border-radius: 50%; box-shadow: 0 18px 50px rgba(0,0,0,0.6), 0 0 44px rgba(139,92,246,0.4); transition: box-shadow 0.8s ease; }
        .tt-singing .tt-disc { box-shadow: 0 18px 50px rgba(0,0,0,0.6), 0 0 64px rgba(233,30,140,0.65); }
        .tt-vinyl { position: absolute; top: 0; right: 0; bottom: 0; left: 0; border-radius: 50%; background: repeating-radial-gradient(circle, #0b090f 0 1.5px, #1d1925 2px 3px); background-color: #0f0c15; }
        .tt-label { position: absolute; top: 19%; right: 19%; bottom: 19%; left: 19%; border-radius: 50%; overflow: hidden; background: #1D0B2B; box-shadow: 0 0 0 3px #0b090f, 0 0 0 4px rgba(244,208,63,0.75); display: flex; align-items: center; }
        .tt-label img { width: 100%; height: 100%; object-fit: cover; display: block; }
        .tt-label .tt-logo { height: auto; padding: 4%; }
        .tt-shine { position: absolute; top: 0; right: 0; bottom: 0; left: 0; border-radius: 50%; background: conic-gradient(from 28deg, transparent 0deg, rgba(255,255,255,0.2) 22deg, transparent 48deg, transparent 180deg, rgba(255,255,255,0.15) 204deg, transparent 230deg); }
        .tt-spindle { position: absolute; left: 50%; top: 50%; width: 4.5%; height: 4.5%; transform: translate(-50%, -50%); border-radius: 50%; background: #e9e6f0; box-shadow: 0 0 0 3px #0b090f; }
        .tt-arm { transform-box: view-box; transform-origin: 96px 11px; transition: transform 1.2s cubic-bezier(0.3, 0.8, 0.3, 1); }
        .tt-singing .tt-arm { transform: rotate(22deg); }
        @media (prefers-reduced-motion: reduce) { .tt-arm, .tt-disc { transition: none; } }
      `}</style>
    </div>
  )
}

export default function TurntableStage({ name, song, artistName, artworkUrl, phase, level = 0, children }) {
  const artwork = largeArtwork(artworkUrl)
  const lit = Math.round((Math.min(100, level) / 100) * TURNTABLE_STEPS)

  return (
    <div className="tt-stage">
      {artwork && <div className="tt-backdrop" style={{ backgroundImage: `url("${artwork}")` }} aria-hidden="true" />}

      <div className="tt-content">
        <div>
          <h1 className="tt-title">¡Es tu turno!</h1>
          <p className="tt-name">{name}</p>
        </div>

        <Turntable artwork={artwork} phase={phase} lit={lit} />

        <div>
          <p className="tt-song">{song}</p>
          {artistName && <p className="tt-artist">{artistName}</p>}
        </div>

        <div className="tt-controls">{children}</div>
      </div>

      <style>{`
        .tt-stage { position: relative; z-index: 10; width: 100%; min-height: 100vh; min-height: 100dvh; display: flex; justify-content: center; overflow: hidden; }
        .tt-backdrop { position: absolute; inset: -60px; background-size: cover; background-position: center; filter: blur(48px) saturate(1.6); opacity: 0.18; }
        .tt-content { position: relative; width: 100%; max-width: 460px; padding: 24px 20px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: clamp(12px, 2.6vh, 26px); text-align: center; }
        .tt-title { margin: 0; color: #F4D03F; font-size: clamp(32px, 10vw, 46px); font-weight: 800; line-height: 1.05; text-transform: uppercase; text-shadow: 0 0 26px rgba(244,208,63,0.45); }
        .tt-name { margin: 6px 0 0; color: #fff; font-size: 20px; font-weight: 600; overflow-wrap: anywhere; }
        .tt-song { margin: 0; color: #fff; font-size: clamp(19px, 5.4vw, 24px); font-weight: 700; line-height: 1.2; overflow-wrap: anywhere; }
        .tt-artist { margin: 4px 0 0; color: rgba(255,255,255,0.72); font-size: 15px; }
        .tt-controls { width: 100%; max-width: 360px; min-height: 96px; }
      `}</style>
    </div>
  )
}
