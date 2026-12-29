import { useEffect, useState } from 'react'

// Micrófono de mano en neón dentro de un aro de luces, para las salas de la portada.
// Usa las mismas luces de la tornamesa del panel DJ. La carátula de la canción
// va detrás, oscurecida. Cuando alguien canta (singing) el aro se mueve como un
// ecualizador y salen ondas; si no, queda quieto y más tenue. En la sala de espera
// de la tele (live) gira el aro completo, que pesa menos que animar cada luz.
const TICKS = 60

function tickColor(i) {
  const step = Math.min(i, TICKS - i)
  return step < 12 ? '#E91E8C' : step < 22 ? '#8B5CF6' : '#F4D03F'
}

// Trazos del micrófono, en vertical; el grupo completo va inclinado. Se dibujan
// dos veces: una ancha y suave (el resplandor) y una fina encima (el tubo).
function MicLines() {
  return (
    <>
      <g stroke="url(#mic-head)">
        <circle cx="50" cy="27" r="17" />
        <path d="M34.5 20 Q50 27 65.5 20 M33 28 Q50 35.5 67 28 M50 10 V44 M41 12.5 Q36 27 41 41.5 M59 12.5 Q64 27 59 41.5" className="mic-mesh" />
      </g>
      <g stroke="url(#mic-body)">
        <rect x="37" y="44" width="26" height="7" rx="3" />
        <path d="M39.5 51 L44 87 Q44.4 90 47.4 90 H52.6 Q55.6 90 56 87 L60.5 51" />
        <path d="M50 59 V66" />
      </g>
    </>
  )
}

function HandMic() {
  return (
    <svg className="mic-neon" viewBox="0 0 100 100" fill="none" strokeLinecap="round" strokeLinejoin="round">
      <defs>
        <linearGradient id="mic-head" gradientUnits="userSpaceOnUse" x1="50" y1="10" x2="50" y2="44">
          <stop offset="0" stopColor="#FFE46B" />
          <stop offset="1" stopColor="#FF5DB4" />
        </linearGradient>
        <linearGradient id="mic-body" gradientUnits="userSpaceOnUse" x1="50" y1="44" x2="50" y2="90">
          <stop offset="0" stopColor="#FF4FAE" />
          <stop offset="1" stopColor="#9B72FF" />
        </linearGradient>
      </defs>
      <g transform="rotate(38 50 50)">
        <circle cx="50" cy="27" r="17" fill="rgba(11,7,20,0.55)" />
        <path d="M37 44 H63 L56 90 H44 Z" fill="rgba(11,7,20,0.55)" />
        <g className="mic-glow"><MicLines /></g>
        <g className="mic-tube"><MicLines /></g>
      </g>
    </svg>
  )
}

export default function MicStage({ artwork, singing, live }) {
  const [failed, setFailed] = useState(false)
  useEffect(() => setFailed(false), [artwork])

  return (
    <div className={'mic' + (singing ? ' is-singing' : '') + (live ? ' is-live' : '')} aria-hidden="true">
      {(singing || live) && <><span className="mic-wave" /><span className="mic-wave mic-wave-2" /></>}
      <svg className="mic-ring" viewBox="0 0 100 100">
        {Array.from({ length: TICKS }).map((_, i) => (
          <line
            key={i}
            x1="50"
            x2="50"
            y1="92.5"
            y2="97"
            transform={`rotate(${(i * 360) / TICKS} 50 50)`}
            stroke={tickColor(i)}
            strokeWidth="1.5"
            strokeLinecap="round"
            style={{ animationDelay: -((i * 7) % 12) / 10 + 's' }}
          />
        ))}
      </svg>
      <div className="mic-disc">
        {artwork && !failed && <img className="mic-art" src={artwork} alt="" onError={() => setFailed(true)} />}
        <HandMic />
      </div>
      <style>{`
        .mic { position: relative; width: 100%; }
        .mic::before { content: ''; display: block; padding-top: 100%; }
        .mic-ring { position: absolute; top: 0; left: 0; width: 100%; height: 100%; }
        .mic-ring line { opacity: 0.4; }
        .is-singing .mic-ring line { animation: micTick 1.2s ease-in-out infinite; }
        .mic-disc { position: absolute; top: 10%; right: 10%; bottom: 10%; left: 10%; border-radius: 50%; overflow: hidden; background: radial-gradient(circle at 50% 35%, #3a1450, #0b0714 75%); }
        .mic-art { position: absolute; top: 0; left: 0; display: block; width: 100%; height: 100%; object-fit: cover; filter: brightness(0.34) saturate(1.25); }
        .mic-neon { position: absolute; top: 0; left: 0; width: 100%; height: 100%; overflow: visible; }
        .mic-glow { stroke-width: 7; opacity: 0.28; }
        .mic-tube { stroke-width: 2.6; }
        .mic-tube .mic-mesh { stroke-width: 1.5; opacity: 0.85; }
        .mic-glow .mic-mesh { stroke-width: 3; }
        .is-singing .mic-neon { animation: micBeat 1.2s ease-in-out infinite; }
        .mic-wave { position: absolute; top: 8%; right: 8%; bottom: 8%; left: 8%; border-radius: 50%; border: 2px solid #E91E8C; opacity: 0; animation: micWave 2.4s ease-out infinite; }
        .mic-wave-2 { border-color: #8B5CF6; animation-delay: 1.2s; }
        .is-live .mic-ring { animation: micTurn 24s linear infinite; }
        .is-live .mic-ring line { opacity: 1; }
        .is-live .mic-neon { animation: micSway 3.6s ease-in-out infinite; }
        @keyframes micTurn { to { transform: rotate(360deg); } }
        @keyframes micSway { 0%, 100% { transform: rotate(-9deg) scale(1); } 50% { transform: rotate(9deg) scale(1.08); } }
        @keyframes micTick { 0%, 100% { opacity: 0.3; } 50% { opacity: 1; } }
        @keyframes micBeat { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.06); } }
        @keyframes micWave { 0% { opacity: 0.7; transform: scale(1); } 100% { opacity: 0; transform: scale(1.3); } }
        @media (prefers-reduced-motion: reduce) {
          .is-singing .mic-ring line, .is-singing .mic-neon, .mic-wave, .is-live .mic-ring, .is-live .mic-neon { animation: none; }
          .is-singing .mic-ring line { opacity: 1; }
        }
      `}</style>
    </div>
  )
}
