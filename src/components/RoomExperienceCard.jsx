import { Turntable, TURNTABLE_STEPS, largeArtwork } from './TurntableStage'

// Sala activa en la portada, con el mismo estilo del panel Karaoke DJ: la
// tornamesa muestra la caratula de lo que suena y el brazo baja cuando alguien
// esta cantando. No se muestra el nombre de quien canta: la portada es publica.
//
// Con una sola sala activa (variant="hero") ocupa todo el ancho; con varias es
// una tarjeta compacta. onSelect decide si pide el PIN o entra directo.
const KIND = { bar: 'Karaoke en un bar', dj: 'Karaoke con DJ', home: 'Karaoke en casa' }

// Que decir de la cancion segun el momento de la noche (sessions.screen_mode).
const NOW = { called: 'Ya viene: ', countdown: 'Ya viene: ', reactions: 'Suena ahora: ', rating: 'Recién cantaron: ', result: 'Recién cantaron: ' }

export default function RoomExperienceCard({ session, variant, onSelect }) {
  const isHero = variant === 'hero'
  const artwork = largeArtwork(session.artworkUrl)
  const singing = session.screenMode === 'reactions'
  const nowLabel = session.song ? NOW[session.screenMode] : null
  const showSession = session.name && session.name !== session.placeName

  return (
    <article className={'room' + (isHero ? ' is-hero' : '')}>
      {artwork && <div className="room-backdrop" style={{ backgroundImage: `url("${artwork}")` }} aria-hidden="true" />}

      <div className="room-deck">
        <Turntable artwork={artwork} phase={singing ? 'singing' : 'ready'} lit={Math.round(TURNTABLE_STEPS * (singing ? 0.75 : 0.3))} />
      </div>

      <div className="room-info">
        <p className="room-kind">{KIND[session.kind] || KIND.bar}</p>
        <h2 className="room-name">{session.placeName}</h2>
        {showSession && <p className="room-session">{session.name}</p>}
        <p className="room-now">
          {nowLabel ? <>{nowLabel}<strong>{session.song}</strong></> : 'La próxima canción puede ser la tuya'}
        </p>
      </div>

      <div className="room-enter">
        <button type="button" onClick={() => onSelect(session)} aria-label={'Entrar a ' + session.placeName}>Entrar a la sala</button>
        {session.pin && <p>Pide el PIN de 4 números al DJ</p>}
      </div>

      <style>{`
        .room { position: relative; overflow: hidden; container-type: inline-size; display: grid; grid-template-columns: 116px minmax(0, 1fr); grid-template-rows: 1fr auto; align-items: center; gap: 16px; padding: 20px; border-radius: 24px; color: #fff; text-align: left; background: radial-gradient(circle at 0 0, rgba(233,30,140,0.34), transparent 55%), radial-gradient(circle at 100% 100%, rgba(139,92,246,0.4), transparent 55%), #0b0714; border: 1px solid rgba(139,92,246,0.45); }
        .room p { margin: 0; }
        .room-backdrop { position: absolute; inset: -60px; background-size: cover; background-position: center; filter: blur(48px) saturate(1.6); opacity: 0.18; }
        .room-deck, .room-info, .room-enter { position: relative; min-width: 0; }
        .room-kind { color: #F4D03F; font-size: 14px; font-weight: 600; line-height: 1.3; }
        .room-name { margin: 4px 0 0; font-size: 21px; font-weight: 700; line-height: 1.2; overflow-wrap: anywhere; }
        .room-session { margin-top: 2px !important; font-size: 14px; color: rgba(255,255,255,0.72); overflow-wrap: anywhere; }
        .room-now { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 3; overflow: hidden; margin-top: 10px !important; font-size: 14px; line-height: 1.4; color: rgba(255,255,255,0.72); overflow-wrap: anywhere; }
        .room-now strong { color: #fff; font-weight: 600; }
        .room-enter { grid-column: 1 / -1; text-align: center; }
        .room-enter button { width: 100%; min-height: 52px; padding: 10px 20px; border-radius: 16px; color: #fff; font-size: 16px; font-weight: 700; line-height: 1.2; background: linear-gradient(90deg, #D4187E, #7C4DEB); box-shadow: 0 10px 34px -10px rgba(233,30,140,0.8); transition: transform 0.12s ease, filter 0.12s ease; }
        .room-enter button:hover { filter: brightness(1.1); }
        .room-enter button:active { transform: scale(0.98); }
        .room-enter button:focus-visible { outline: 3px solid #F4D03F; outline-offset: 3px; }
        .room-enter p { margin-top: 10px; font-size: 14px; color: rgba(255,255,255,0.72); }

        .room.is-hero { grid-template-columns: minmax(200px, 320px) minmax(0, 1fr); grid-template-rows: auto auto; gap: 20px 40px; padding: 32px 36px; }
        .is-hero .room-deck { grid-row: 1 / 3; display: flex; justify-content: center; }
        .is-hero .room-info { align-self: end; }
        .is-hero .room-enter { grid-column: 2; align-self: start; }
        .is-hero .room-kind { font-size: 20px; font-weight: 700; text-shadow: 0 0 22px rgba(244,208,63,0.4); }
        .is-hero .room-name { font-size: 40px; line-height: 1.1; }
        .is-hero .room-session { font-size: 17px; margin-top: 6px !important; }
        .is-hero .room-now { font-size: 17px; margin-top: 14px !important; }
        .is-hero .room-enter button { min-height: 64px; border-radius: 18px; font-size: 19px; }
        @media (max-width: 767px) {
          .room.is-hero { grid-template-columns: minmax(0, 1fr); padding: 24px 20px; text-align: center; }
          .is-hero .room-deck { grid-row: auto; justify-self: center; width: min(100%, 240px); }
          .is-hero .room-enter { grid-column: 1; }
          .is-hero .room-name { font-size: 30px; }
          .is-hero .room-kind { font-size: 18px; }
        }
      `}</style>
    </article>
  )
}
