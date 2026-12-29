import { useEffect, useRef, useState } from 'react'
import { findRooms } from '../lib/roomSearch'
import RoomExperienceCard from './RoomExperienceCard'

// Portada: primero el nombre y el PIN, despues la sala. El aviso de error no
// dice cual de los dos esta mal, para no confirmar que una sala existe.
function enter(room) {
  try {
    localStorage.setItem('retroke_last_room', room.href)
  } catch (e) {}
  window.location.href = room.href
}

export default function RoomFinder() {
  const [name, setName] = useState('')
  const [pin, setPin] = useState('')
  const [rooms, setRooms] = useState([])
  const [searching, setSearching] = useState(false)
  const [error, setError] = useState('')
  const nameRef = useRef(null)
  const pinRef = useRef(null)
  const foundRef = useRef(null)
  const found = rooms.length > 0

  // Con la sala a la vista, la cancion que suena se mantiene al dia.
  useEffect(() => {
    if (!found) return
    if (foundRef.current) foundRef.current.focus()
    let cancelled = false
    const timer = setInterval(() => {
      findRooms(name, pin)
        .then((next) => {
          if (cancelled) return
          setRooms(next)
          if (!next.length) setError('Esa sala acaba de cerrar.')
        })
        .catch(() => {})
    }, 12000)
    return () => {
      cancelled = true
      clearInterval(timer)
    }
  }, [found, name, pin])

  async function search(e) {
    e.preventDefault()
    if (searching) return
    if (!name.trim()) {
      setError('Escribe el nombre de la sala.')
      nameRef.current.focus()
      return
    }
    if (pin.length !== 4) {
      setError('El PIN tiene 4 números.')
      pinRef.current.focus()
      return
    }
    setError('')
    setSearching(true)
    try {
      const result = await findRooms(name, pin)
      setRooms(result)
      if (!result.length) setError('No encontramos una sala activa con ese nombre y PIN. Revísalos con el DJ.')
    } catch (err) {
      setError('No pudimos buscar. Revisa tu conexión e intenta de nuevo.')
    }
    setSearching(false)
  }

  function reset() {
    setRooms([])
    setName('')
    setPin('')
    setError('')
  }

  return (
    <div className="finder">
      {found ? (
        <section ref={foundRef} tabIndex={-1} className="finder-found" aria-label="Sala encontrada">
          {rooms.map((room) => (
            <RoomExperienceCard key={room.id} session={room} onSelect={enter} />
          ))}
          <button type="button" className="finder-again" onClick={reset}>Buscar otra sala</button>
        </section>
      ) : (
        <form className="finder-card" onSubmit={search} noValidate>
          <h1>Busca tu sala</h1>
          <p className="finder-help">Pide el nombre y el PIN al DJ</p>
          <div className="finder-row">
            <label>
              Nombre de la sala
              <input
                ref={nameRef}
                type="text"
                value={name}
                maxLength={80}
                autoComplete="off"
                onChange={(e) => { setName(e.target.value); setError('') }}
              />
            </label>
            <label className="finder-pin">
              PIN
              <input
                ref={pinRef}
                type="text"
                inputMode="numeric"
                autoComplete="off"
                placeholder="0000"
                value={pin}
                onChange={(e) => { setPin(e.target.value.replace(/\D/g, '').slice(0, 4)); setError('') }}
              />
            </label>
          </div>
          <p className="finder-error" role="alert">{error}</p>
          <button type="submit" disabled={searching}>{searching ? 'Buscando…' : 'Buscar sala'}</button>
        </form>
      )}

      <style>{`
        /* 440px: el ancho visible del logo que va justo arriba. */
        .finder { width: 100%; max-width: 440px; margin: 0 auto; }
        .finder p, .finder h1 { margin: 0; }
        .finder-card { padding: 28px; border-radius: 24px; text-align: center; background: radial-gradient(circle at 0 0, rgba(233,30,140,0.34), transparent 55%), radial-gradient(circle at 100% 100%, rgba(139,92,246,0.4), transparent 55%), rgba(11,7,20,0.92); border: 1px solid rgba(139,92,246,0.45); }
        .finder-card h1 { font-size: 26px; font-weight: 700; line-height: 1.2; }
        .finder-help { margin-top: 4px !important; font-size: 16px; color: rgba(255,255,255,0.78); }
        .finder-row { display: grid; grid-template-columns: minmax(0, 1fr) 132px; align-items: end; gap: 12px; margin-top: 20px; text-align: left; }
        .finder-row label { display: block; font-size: 15px; font-weight: 600; }
        .finder-row input { display: block; width: 100%; height: 56px; margin-top: 8px; padding: 0 18px; border-radius: 16px; border: 1px solid rgba(139,92,246,0.6); background: #140d20; color: #fff; font-size: 18px; font-weight: 500; outline: none; }
        .finder-row input:focus { border-color: #F4D03F; }
        .finder-pin input { color: #F4D03F; font-size: 24px; font-weight: 700; letter-spacing: 4px; text-align: center; padding: 0 0 0 4px; }
        .finder-pin input::placeholder { color: rgba(255,255,255,0.5); }
        .finder-card button { width: 100%; min-height: 56px; margin-top: 16px; border-radius: 16px; color: #fff; font-size: 18px; font-weight: 700; background: linear-gradient(90deg, #D4187E, #7C4DEB); box-shadow: 0 10px 34px -10px rgba(233,30,140,0.8); transition: transform 0.12s ease, filter 0.12s ease; }
        .finder-card button:hover { filter: brightness(1.1); }
        .finder-card button:active { transform: scale(0.98); }
        .finder button:focus-visible { outline: 3px solid #F4D03F; outline-offset: 3px; }
        .finder-error { font-size: 15px; font-weight: 600; line-height: 1.4; color: #FF8CCB; }
        .finder-error:not(:empty) { margin-top: 14px; }
        .finder-found { display: grid; gap: 16px; outline: none; }
        .finder-again { justify-self: center; min-height: 48px; padding: 0 20px; border-radius: 14px; font-size: 16px; font-weight: 600; color: rgba(255,255,255,0.88); }
        .finder-again:hover { background: rgba(255,255,255,0.1); }
        @media (max-width: 479px) {
          .finder-card { padding: 22px 18px; }
          .finder-row { grid-template-columns: minmax(0, 1fr) 108px; gap: 10px; }
          .finder-row input { padding: 0 14px; }
          .finder-pin input { padding: 0 0 0 4px; font-size: 22px; }
        }
      `}</style>
    </div>
  )
}
