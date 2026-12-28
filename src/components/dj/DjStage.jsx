import { useEffect, useRef } from 'react'
import { Turntable, TURNTABLE_STEPS, largeArtwork } from '../TurntableStage'
import SimilarTrackSearch from '../SimilarTrackSearch'

// Escenario del DJ: quien canta (o quien sigue) en la tornamesa, y un solo boton
// principal que cambia segun el momento de la noche. Las luces del disco
// muestran cuanto se ha avanzado: llamar, cantar, votar, resultado.
const STEPS = {
  queue: { title: 'Sigue en la cola', progress: 0 },
  called: { title: 'Le toca a', progress: 0.25 },
  countdown: { title: 'Empieza en segundos', progress: 0.4 },
  reactions: { title: 'Está cantando', progress: 0.6 },
  rating: { title: 'El público vota por', progress: 0.8 },
  result: { title: 'Resultado en la tele', progress: 1 }
}

function MicStatus({ ready, name }) {
  return (
    <p className="djs-status" role="status" style={{ color: ready ? '#7ED957' : '#F4D03F' }}>
      {ready ? 'Micrófono listo' : 'Esperando el micrófono de ' + name + '...'}
    </p>
  )
}

export default function DjStage(props) {
  const { singer, next, screenMode, needsMic, micReady, checkStatus, children } = props
  const mode = singer ? (STEPS[screenMode] ? screenMode : 'called') : 'queue'
  const step = STEPS[mode]
  const person = singer || next
  const artwork = largeArtwork(person && person.artworkUrl)
  const waitingMic = mode === 'called' && needsMic && !micReady

  // El boton principal cambia de funcion sin moverse de lugar. Un doble toque no
  // debe saltarse un paso, asi que se ignora un momento tras cada cambio.
  const lockUntil = useRef(0)
  const personId = person ? person.id : null
  useEffect(() => { lockUntil.current = Date.now() + 700 }, [mode, personId])
  function runMain() {
    if (Date.now() < lockUntil.current) return
    lockUntil.current = Date.now() + 1500
    main.onClick()
  }

  let main = null
  if (mode === 'queue') {
    main = next
      ? { label: 'Llamar a ' + next.name, onClick: () => props.onCall(next.id) }
      : { label: 'Abrir Sala de Karaoke', onClick: props.onOpenScreen }
  } else if (mode === 'called') main = { label: 'Iniciar presentación', onClick: props.onStart, disabled: waitingMic }
  else if (mode === 'reactions') main = { label: 'Terminar y pedir votos', onClick: props.onFinish }
  else if (mode === 'rating') main = { label: 'Cerrar votación', onClick: props.onCloseVoting }
  else if (mode === 'result') main = { label: 'Siguiente cantante', onClick: props.onRelease }

  // onRelease devuelve a la cola a quien todavia no canta; a quien ya canto lo
  // da por terminado. El texto dice lo que de verdad pasa.
  const release =
    mode === 'called' || mode === 'countdown' ? 'Devolver a la cola'
      : mode === 'reactions' ? 'Terminar sin votación'
        : mode === 'rating' ? 'Saltar resultado' : null

  return (
    <section className="djs" aria-label="Escenario">
      {artwork && <div className="djs-backdrop" style={{ backgroundImage: `url("${artwork}")` }} aria-hidden="true" />}

      <div className="djs-deck">
        <Turntable artwork={artwork} phase={mode === 'reactions' ? 'singing' : 'ready'} lit={Math.round(step.progress * TURNTABLE_STEPS)} />
      </div>

      <div className="djs-info">
        <p className="djs-step">{person ? step.title : 'La cola está vacía'}</p>
        {person ? (
          <>
            <div className="djs-person">
              <span className="djs-photo">
                {person.photo ? <img src={person.photo} alt="" /> : person.avatar}
              </span>
              <h2 className={'djs-name' + (person.name.length > 11 ? ' djs-long' : '')}>{person.name}</h2>
            </div>
            <p className="djs-song">{person.song}</p>
            <p className="djs-artist">{person.artistName || (singer ? 'Buscando al artista...' : '')}</p>
          </>
        ) : (
          <p className="djs-artist">Abre la sala en la tele: tus invitados escanean el QR y se anotan solos.</p>
        )}

        {mode === 'called' && needsMic && <MicStatus ready={micReady} name={singer.name} />}
        {mode === 'countdown' && <p className="djs-status" role="status" style={{ color: '#F4D03F' }}>Cuenta regresiva en la tele...</p>}

        {singer && mode === 'called' && !singer.videoId && (
          <p className="djs-status" style={{ color: '#FF5DB4' }}>Falta elegir el video</p>
        )}
        {singer && mode === 'called' && checkStatus === 'ok' && (
          <p className="djs-status" role="status" style={{ color: '#7ED957' }}>Video verificado, listo para reproducir</p>
        )}
        {singer && singer.videoError && (
          <p className="djs-status" role="alert" style={{ color: '#FF5DB4' }}>
            Este video no se puede reproducir aquí. Devuelve a {singer.name} a la cola y cambia el video.
          </p>
        )}
        {singer && mode === 'called' && checkStatus === 'blocked' && (
          <div className="djs-fix">
            <p className="djs-status" role="alert" style={{ color: '#FF5DB4' }}>Este video no se puede reproducir aquí. Elige otro:</p>
            <SimilarTrackSearch query={singer.song} onSelect={props.onSelectVideo} />
          </div>
        )}
        {children}

        {main && (
          <button type="button" className="djs-main" onClick={runMain} disabled={main.disabled}>
            {main.label}
          </button>
        )}

        {person && (
          <div className="djs-more">
            {waitingMic && (
              <button type="button" onClick={props.onStart} title="Úsalo si la persona ya está lista pero la señal no llegó">
                Iniciar sin micrófono
              </button>
            )}
            {mode === 'called' && person.videoId && (
              <button type="button" onClick={props.onCheckVideo} disabled={checkStatus === 'checking'}>
                {checkStatus === 'checking' ? 'Verificando...' : 'Verificar video'}
              </button>
            )}
            {release && <button type="button" onClick={props.onRelease}>{release}</button>}
            <button type="button" onClick={props.onOpenScreen}>Abrir Sala de Karaoke</button>
          </div>
        )}
      </div>

      <style>{`
        .djs { position: relative; overflow: hidden; container-type: inline-size; display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 20px 32px; padding: 24px 20px; border-radius: 24px; color: #fff; background: radial-gradient(circle at 0 0, rgba(233,30,140,0.34), transparent 55%), radial-gradient(circle at 100% 100%, rgba(139,92,246,0.4), transparent 55%), #0b0714; border: 1px solid rgba(139,92,246,0.45); }
        .djs-backdrop { position: absolute; inset: -60px; background-size: cover; background-position: center; filter: blur(48px) saturate(1.6); opacity: 0.18; }
        .djs-deck { position: relative; flex: 0 1 300px; min-width: 200px; display: flex; justify-content: center; }
        .djs-info { position: relative; flex: 1 1 280px; min-width: 0; }
        .djs-step { margin: 0 0 10px; color: #F4D03F; font-size: 22px; font-weight: 700; line-height: 1.15; text-shadow: 0 0 22px rgba(244,208,63,0.4); }
        .djs-person { display: flex; align-items: center; gap: 12px; }
        .djs-photo { width: 48px; height: 48px; flex: none; border-radius: 50%; overflow: hidden; display: grid; place-items: center; font-size: 24px; background: #E91E8C; }
        .djs-photo img { width: 100%; height: 100%; object-fit: cover; }
        .djs-name { margin: 0; min-width: 0; font-size: clamp(28px, 7cqw, 42px); font-weight: 700; line-height: 1.1; overflow-wrap: anywhere; }
        .djs-name.djs-long { font-size: 25px; }
        .djs-song { margin: 14px 0 0; font-size: 19px; font-weight: 600; line-height: 1.3; overflow-wrap: anywhere; }
        .djs-artist { margin: 2px 0 0; min-height: 22px; color: rgba(255,255,255,0.72); font-size: 15px; }
        .djs-status { margin: 12px 0 0; font-size: 15px; font-weight: 600; }
        .djs-main { width: 100%; min-height: 64px; margin-top: 20px; padding: 10px 20px; border-radius: 18px; color: #fff; font-size: 19px; font-weight: 700; line-height: 1.2; overflow-wrap: anywhere; background: linear-gradient(90deg, #D4187E, #7C4DEB); box-shadow: 0 10px 34px -10px rgba(233,30,140,0.8); transition: transform 0.12s ease, filter 0.12s ease; }
        .djs-main:hover:not(:disabled) { filter: brightness(1.1); }
        .djs-main:active:not(:disabled) { transform: scale(0.98); }
        .djs-main:disabled { opacity: 0.45; cursor: not-allowed; }
        .djs-more { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
        .djs-more button { min-height: 44px; padding: 0 14px; border-radius: 12px; border: 1px solid rgba(255,255,255,0.25); color: rgba(255,255,255,0.88); font-size: 14px; font-weight: 500; }
        .djs-more button:hover:not(:disabled) { background: rgba(255,255,255,0.1); }
        .djs-more button:disabled { opacity: 0.5; }
        .djs-main:focus-visible, .djs-more button:focus-visible { outline: 3px solid #F4D03F; outline-offset: 3px; }
        @container (max-width: 560px) {
          .djs-info { text-align: center; }
          .djs-person, .djs-more { justify-content: center; }
          .djs-deck { flex-basis: 250px; }
        }
      `}</style>
    </section>
  )
}
