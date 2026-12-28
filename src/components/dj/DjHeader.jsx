import { useEffect, useRef, useState } from 'react'

const PLAN = {
  PREMIUM: { label: 'Premium', color: '#F4D03F' },
  PRO: { label: 'Pro', color: '#8B5CF6' }
}

// Arriba queda solo lo que se usa durante la noche: el PIN, finalizar y el
// perfil de quien maneja el karaoke. Todo lo demas vive en "Más".
// actions: [{ label, onClick, danger }] para el menu.
export default function DjHeader({ logo, venueName, sessionName, plan, pin, avatar, onProfile, onFinish, finishing, actions, children }) {
  const [open, setOpen] = useState(false)
  const menuRef = useRef(null)
  const toggleRef = useRef(null)

  useEffect(() => {
    if (!open) return
    function onPointer(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) setOpen(false)
    }
    function onKey(e) {
      if (e.key !== 'Escape') return
      setOpen(false)
      toggleRef.current.focus()
    }
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const badge = PLAN[plan] || (plan ? { label: 'Gratis', color: 'var(--text-secondary)' } : null)

  return (
    <header className="djh">
      <div className="djh-id">
        <div className="djh-logo">{logo ? <img src={logo} alt="" /> : '🎧'}</div>
        <div className="djh-text">
          <h1>Karaoke DJ</h1>
          <p>
            <span>{venueName}</span>
            {badge && <strong style={{ color: badge.color, borderColor: badge.color }}>{badge.label}</strong>}
          </p>
          {sessionName && sessionName !== venueName && <p>{sessionName}</p>}
        </div>
      </div>

      <div className="djh-actions">
        {pin && (
          <p className="djh-pin" title="Tus invitados pueden entrar con este PIN">
            PIN <strong>{pin}</strong>
          </p>
        )}
        {children}
        <button type="button" className="djh-finish" onClick={onFinish} disabled={finishing}>
          {finishing ? 'Finalizando...' : 'Finalizar noche'}
        </button>
        <button type="button" className="djh-profile" onClick={onProfile}>
          <span>{avatar ? <img src={avatar} alt="" /> : (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="8" r="4.2" /><path d="M3.5 21a8.5 8.5 0 0 1 17 0z" /></svg>
          )}</span>
          Mi perfil
        </button>
        <div className="djh-menu" ref={menuRef}>
          <button type="button" ref={toggleRef} className="djh-toggle" aria-expanded={open} aria-controls="djh-list" onClick={() => setOpen(!open)}>
            Más
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d={open ? 'M6 15l6-6 6 6' : 'M6 9l6 6 6-6'} />
            </svg>
          </button>
          {open && (
            <div className="djh-list" id="djh-list">
              {actions.map((a) => (
                <button key={a.label} type="button" className={a.danger ? 'djh-danger' : ''} onClick={() => { setOpen(false); a.onClick() }}>
                  {a.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <style>{`
        .djh { position: relative; z-index: 30; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 14px 24px; margin-bottom: 20px; }
        .djh-id { display: flex; align-items: center; gap: 14px; min-width: 0; }
        .djh-logo { width: 52px; height: 52px; flex: none; border-radius: 50%; overflow: hidden; display: grid; place-items: center; font-size: 24px; background: linear-gradient(135deg, #8B5CF6, #E91E8C); box-shadow: 0 0 0 2px var(--bg-page), 0 0 0 4px #F4D03F, 0 0 18px 2px rgba(244,208,63,0.4); }
        .djh-logo img { width: 100%; height: 100%; object-fit: cover; }
        .djh-text { min-width: 0; }
        .djh-text h1 { margin: 0; color: var(--text-primary); font-size: 22px; font-weight: 700; line-height: 1.2; }
        .djh-text p { margin: 2px 0 0; display: flex; align-items: center; gap: 8px; color: var(--text-secondary); font-size: 14px; }
        .djh-text p span { overflow-wrap: anywhere; }
        .djh-text strong { flex: none; padding: 0 8px; border: 1px solid; border-radius: 8px; font-size: 12px; line-height: 20px; }
        .djh-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; }
        .djh-pin { margin: 0; min-height: 44px; display: flex; align-items: center; gap: 8px; padding: 0 14px; border-radius: 12px; border: 1px solid rgba(244,208,63,0.5); background: rgba(244,208,63,0.12); color: var(--text-secondary); font-size: 14px; }
        .djh-pin strong { color: var(--text-primary); font-size: 20px; letter-spacing: 3px; }
        .djh-actions button { min-height: 44px; font-size: 14px; font-weight: 600; }
        .djh-profile, .djh-finish, .djh-toggle { padding: 0 16px; border-radius: 12px; border: 1px solid transparent; }
        .djh-profile { display: flex; align-items: center; justify-content: center; gap: 8px; padding-left: 7px; background: #7C4DEB; color: #fff; }
        .djh-profile span { width: 30px; height: 30px; flex: none; border-radius: 50%; overflow: hidden; display: grid; place-items: center; background: rgba(0,0,0,0.25); }
        .djh-profile img { width: 100%; height: 100%; object-fit: cover; }
        .djh-finish { border-color: var(--accent-magenta); color: var(--text-primary); }
        .djh-finish:disabled { opacity: 0.5; }
        .djh-toggle { display: flex; align-items: center; gap: 8px; border-color: var(--border); color: var(--text-primary); }
        .djh-menu { position: relative; }
        .djh-list { position: absolute; right: 0; top: calc(100% + 8px); width: 250px; padding: 8px; border-radius: 16px; border: 1px solid var(--border); background: var(--bg-card); box-shadow: 0 18px 50px rgba(0,0,0,0.45); }
        .djh-list > button { width: 100%; padding: 0 12px; border-radius: 10px; color: var(--text-primary); text-align: left; font-weight: 500; }
        .djh-list > button:hover { background: var(--bg-card-alt); }
        .djh-list > .djh-danger { color: var(--accent-magenta); }
        .djh button:focus-visible { outline: 3px solid #F4D03F; outline-offset: 2px; }
        @media (max-width: 639px) {
          .djh-actions { width: 100%; display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }
          .djh-pin, .djh-toggle { justify-content: center; }
          .djh-toggle { width: 100%; }
        }
      `}</style>
    </header>
  )
}
