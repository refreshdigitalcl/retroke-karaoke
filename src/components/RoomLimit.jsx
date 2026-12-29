import { useEffect, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'

const DRAFT_KEY = 'retroke_registro_pendiente'

// Lo que la persona ya habia escrito, para no pedirselo de nuevo al volver de
// Mercado Pago. Solo se usa si la pagina viene de vuelta de un pago.
export function readDraft() {
  if (!paymentReturn()) return {}
  try {
    return JSON.parse(sessionStorage.getItem(DRAFT_KEY)) || {}
  } catch (e) {
    return {}
  }
}

export function paymentReturn() {
  return new URLSearchParams(window.location.search).get('pago')
}

export function isRoomPro(workspaceId) {
  return supabase
    .from('workspaces')
    .select('plan')
    .eq('id', workspaceId)
    .maybeSingle()
    .then((r) => !!r.data && String(r.data.plan).toUpperCase() === 'PRO')
}

// La sala gratis ya no admite mas canciones. Cualquiera puede pagar Pro desde
// su celular; apenas se activa, la pantalla se abre sola en todos los demas.
export default function RoomLimit({ workspaceId, roomName, draft, onUnlocked, onBack }) {
  const [price, setPrice] = useState(null)
  const [paying, setPaying] = useState(false)
  const [error, setError] = useState('')
  const [returned, setReturned] = useState(paymentReturn)
  const unlocked = useRef(onUnlocked)
  unlocked.current = onUnlocked

  useEffect(() => {
    let cancelled = false
    supabase
      .from('plans')
      .select('price_monthly')
      .eq('workspace_type', 'HOME')
      .eq('code', 'PRO')
      .maybeSingle()
      .then((r) => { if (!cancelled && r.data) setPrice(Number(r.data.price_monthly)) })
    return () => { cancelled = true }
  }, [])

  useEffect(() => {
    if (!workspaceId) return
    let cancelled = false
    function check() {
      isRoomPro(workspaceId).then((pro) => { if (pro && !cancelled) unlocked.current() }).catch(() => {})
    }
    check()
    const timer = setInterval(check, 5000)
    return () => {
      cancelled = true
      clearInterval(timer)
    }
  }, [workspaceId])

  async function pay() {
    setPaying(true)
    setError('')
    try {
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft))
    } catch (e) {}
    try {
      const res = await fetch('/api/create-preference', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ workspace_id: workspaceId })
      })
      const data = await res.json()
      if (data.init_point) {
        window.location.href = data.init_point
        return
      }
      setError(data.error || 'No se pudo iniciar el pago. Intenta de nuevo en unos minutos.')
    } catch (e) {
      setError('No se pudo conectar con el pago. Revisa tu conexión e intenta de nuevo.')
    }
    setPaying(false)
  }

  return (
    <main className="limit">
      <section className="limit-card" aria-live="polite">
        {returned ? (
          <>
            <h1>{returned === 'ok' ? 'Estamos confirmando tu pago' : 'Tu pago está pendiente'}</h1>
            <p>
              {returned === 'ok'
                ? 'Toma unos segundos. No cierres esta pantalla: se abre sola para que te anotes.'
                : 'Cuando Mercado Pago lo apruebe, la sala pasa a Pro y esta pantalla se abre sola.'}
            </p>
            <div className="limit-wait" aria-hidden="true"><span /><span /><span /><span /><span /></div>
            <button type="button" className="limit-back" onClick={() => setReturned(null)}>No alcancé a pagar</button>
          </>
        ) : (
          <>
            <h1>Esta sala llegó a su límite gratis</h1>
            <p>Cámbiate a Pro para aumentar el número y que sigan cantando todos, sin límite.</p>
            {price > 0 && <p className="limit-price">${price.toLocaleString('es-CL')}</p>}
            <p className="limit-soft">{roomName ? `Pro para ${roomName} por 30 días.` : 'Pro por 30 días.'} No se renueva solo.</p>
            <button type="button" className="limit-pay" onClick={pay} disabled={paying || !workspaceId}>
              {paying ? 'Abriendo el pago…' : 'Cambiar a Pro'}
            </button>
            {error && <p className="limit-error" role="alert">{error}</p>}
            <p className="limit-soft">Pagas con Mercado Pago</p>
            <button type="button" className="limit-back" onClick={onBack}>Volver</button>
          </>
        )}
      </section>
      <style>{`
        .limit { min-height: 100dvh; display: grid; place-items: center; padding: 24px 20px; background: #05030a; color: #fff; font-family: 'Poppins', system-ui, sans-serif; }
        .limit-card { width: 100%; max-width: 400px; padding: 32px 24px 16px; border-radius: 24px; text-align: center; background: radial-gradient(circle at 0 0, rgba(233,30,140,0.34), transparent 55%), radial-gradient(circle at 100% 100%, rgba(139,92,246,0.4), transparent 55%), #0b0714; border: 1px solid rgba(139,92,246,0.45); }
        .limit h1, .limit p { margin: 0; text-wrap: balance; }
        .limit h1 { font-size: 26px; font-weight: 700; line-height: 1.2; }
        .limit p { margin-top: 10px; font-size: 17px; line-height: 1.5; color: rgba(255,255,255,0.88); }
        .limit .limit-price { margin-top: 18px; font-size: 56px; font-weight: 700; line-height: 1.15; letter-spacing: -0.02em; color: #F4D03F; text-shadow: 0 0 30px rgba(244,208,63,0.35); }
        .limit .limit-soft { margin-top: 6px; font-size: 15px; color: rgba(255,255,255,0.75); }
        .limit-pay { width: 100%; min-height: 60px; margin: 20px 0 6px; border-radius: 16px; color: #fff; font-size: 18px; font-weight: 700; background: linear-gradient(90deg, #D4187E, #7C4DEB); box-shadow: 0 10px 34px -10px rgba(233,30,140,0.8); }
        .limit-pay:active { transform: scale(0.98); }
        .limit-back { min-height: 48px; margin-top: 8px; padding: 0 20px; font-size: 16px; font-weight: 600; color: rgba(255,255,255,0.88); }
        .limit button:focus-visible { outline: 3px solid #F4D03F; outline-offset: 3px; border-radius: 14px; }
        .limit .limit-error { font-size: 15px; font-weight: 600; color: #FF8CCB; }
        .limit-wait { height: 44px; margin: 24px 0 8px; display: flex; justify-content: center; align-items: flex-end; gap: 6px; }
        .limit-wait span { width: 8px; height: 100%; border-radius: 4px; background: linear-gradient(#F4D03F, #E91E8C); transform-origin: bottom; animation: limitWait 0.9s ease-in-out infinite alternate; }
        .limit-wait span:nth-child(even) { animation-delay: -0.45s; }
        .limit-wait span:nth-child(3) { animation-delay: -0.7s; }
        @keyframes limitWait { from { transform: scaleY(0.25); } }
        @media (prefers-reduced-motion: reduce) { .limit-wait span { animation: none; } }
      `}</style>
    </main>
  )
}
