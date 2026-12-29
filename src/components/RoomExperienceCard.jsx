import MicStage from './MicStage'
import { largeArtwork } from './TurntableStage'

// Sala encontrada desde la portada (RoomFinder), con el mismo estilo del panel
// Karaoke DJ: un microfono con la caratula de lo que suena detras, que se mueve
// cuando alguien esta cantando. No se muestra el nombre de quien canta.
const KIND = { bar: 'Karaoke en un bar', dj: 'Karaoke con DJ', home: 'Karaoke en casa' }

// Que decir de la cancion segun el momento de la noche (sessions.screen_mode).
const NOW = { called: 'Ya viene: ', countdown: 'Ya viene: ', reactions: 'Suena ahora: ', rating: 'Recién cantaron: ', result: 'Recién cantaron: ' }

export default function RoomExperienceCard({ session, onSelect }) {
  const artwork = largeArtwork(session.artworkUrl)
  const singing = session.screenMode === 'reactions'
  const nowLabel = session.song ? NOW[session.screenMode] : null
  const showSession = session.name && session.name !== session.placeName

  return (
    <article className="room">
      {artwork && <div className="room-backdrop" style={{ backgroundImage: `url("${artwork}")` }} aria-hidden="true" />}

      <div className="room-deck">
        <MicStage artwork={artwork} singing={singing} />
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
      </div>

      <style>{`
        .room { position: relative; overflow: hidden; container-type: inline-size; display: grid; grid-template-columns: minmax(104px, 34%) minmax(0, 1fr); grid-template-rows: 1fr auto; align-items: center; gap: 20px; padding: 24px; border-radius: 24px; color: #fff; text-align: left; background: radial-gradient(circle at 0 0, rgba(233,30,140,0.34), transparent 55%), radial-gradient(circle at 100% 100%, rgba(139,92,246,0.4), transparent 55%), rgba(11,7,20,0.92); border: 1px solid rgba(139,92,246,0.45); }
        .room p { margin: 0; }
        .room-backdrop { position: absolute; inset: -60px; background-size: cover; background-position: center; filter: blur(48px) saturate(1.6); opacity: 0.18; }
        .room-deck, .room-info, .room-enter { position: relative; min-width: 0; }
        .room-kind { color: #F4D03F; font-size: 14px; font-weight: 600; line-height: 1.3; }
        .room-name { margin: 4px 0 0; font-size: 21px; font-weight: 700; line-height: 1.2; overflow-wrap: anywhere; }
        .room-session { margin-top: 2px !important; font-size: 14px; color: rgba(255,255,255,0.72); overflow-wrap: anywhere; }
        .room-now { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 3; overflow: hidden; margin-top: 10px !important; font-size: 14px; line-height: 1.4; color: rgba(255,255,255,0.72); overflow-wrap: anywhere; }
        .room-now strong { color: #fff; font-weight: 600; }
        .room-enter { grid-column: 1 / -1; text-align: center; }
        .room-enter button { width: 100%; min-height: 56px; padding: 10px 20px; border-radius: 16px; color: #fff; font-size: 16px; font-weight: 700; line-height: 1.2; background: linear-gradient(90deg, #D4187E, #7C4DEB); box-shadow: 0 10px 34px -10px rgba(233,30,140,0.8); transition: transform 0.12s ease, filter 0.12s ease; }
        .room-enter button:hover { filter: brightness(1.1); }
        .room-enter button:active { transform: scale(0.98); }
        .room-enter button:focus-visible { outline: 3px solid #F4D03F; outline-offset: 3px; }

        @container (min-width: 380px) {
          .room-name { font-size: 26px; }
        }
      `}</style>
    </article>
  )
}
