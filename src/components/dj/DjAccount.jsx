// Tarjeta unica de cuenta: plan, vencimiento y lo que se puede hacer (probar,
// comprar o renovar). Antes eran tres bloques repartidos por el panel.
export default function DjAccount({ plan, subscription, trialAvailable, loading, error, onTrial, onBuy }) {
  const { status, expires_at: expiresAt } = subscription
  // La fecha solo cuenta mientras la suscripcion este vigente (prueba, compra de
  // 30 dias o plazo puesto por el administrador): son las unicas que corta
  // check-expirations.js. Una fila antigua ya 'expired' no quita Pro.
  const hasExpiry = expiresAt && (status === 'trial' || status === 'active')
  const msLeft = hasExpiry ? new Date(expiresAt).getTime() - Date.now() : null
  const days = hasExpiry ? Math.ceil(msLeft / 86400000) : null
  const hours = hasExpiry ? Math.max(0, Math.ceil(msLeft / 3600000)) : null

  const isFree = plan === 'FREE'
  const isTrial = !isFree && status === 'trial'
  const canRenew = !isFree && hasExpiry && status === 'active' && days <= 7

  let left = 'Sin vencimiento'
  if (isTrial && hasExpiry) left = `Quedan ${hours} ${hours === 1 ? 'hora' : 'horas'}`
  else if (hasExpiry) left = days < 0 ? 'Vencido' : days === 0 ? 'Vence hoy' : `Quedan ${days} ${days === 1 ? 'día' : 'días'}`
  const color = !hasExpiry ? '#7ED957' : days < 0 ? '#FF5DB4' : days <= 5 ? '#F4D03F' : '#7ED957'

  let detail = null
  if (trialAvailable) detail = 'Prueba todas las funciones Pro por 24 horas, sin costo y una sola vez. O actívalo por 30 días con invitados ilimitados.'
  else if (isFree) detail = '30 días con invitados ilimitados y todas las funciones.'
  else if (isTrial) detail = 'Cuando termine la prueba, vuelves al plan gratis automáticamente.'
  else if (canRenew) detail = days < 0 ? 'Renueva para seguir con Pro.' : 'Si renuevas ahora, los 30 días se suman a los que te quedan.'
  else if (hasExpiry) detail = 'Vence el ' + new Date(expiresAt).toLocaleDateString('es-CL', { day: 'numeric', month: 'long', year: 'numeric' }) + '.'

  const buyLabel = canRenew ? 'Renovar 30 días' : isTrial ? 'Comprar 30 días' : 'Activar Pro'
  const showBuy = isFree || isTrial || canRenew

  return (
    <section className="dja" aria-label="Tu plan">
      <div className="dja-head">
        <h2>{isFree ? 'Plan gratis' : isTrial ? 'Probando Pro' : plan === 'PREMIUM' ? 'Plan Premium' : 'Plan Pro'}</h2>
        {!isFree && <p style={{ color }}>{left}</p>}
      </div>
      {detail && <p className="dja-detail">{detail}</p>}
      {error && <p className="dja-detail" role="alert" style={{ color: '#FF5DB4' }}>{error}</p>}
      {showBuy && (
        <div className="dja-actions">
          {trialAvailable && <button type="button" className="dja-main" onClick={onTrial} disabled={loading}>Probar Pro gratis</button>}
          <button type="button" className={trialAvailable ? '' : 'dja-main'} onClick={onBuy} disabled={loading}>{buyLabel}</button>
        </div>
      )}

      <style>{`
        .dja { padding: 20px; border-radius: 24px; border: 1px solid var(--border); background: var(--bg-card); color: #fff; }
        .dja-head { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 4px 16px; }
        .dja h2 { margin: 0; font-size: 20px; font-weight: 700; }
        .dja-head p { margin: 0; font-size: 17px; font-weight: 700; }
        .dja-detail { margin: 6px 0 0; color: var(--text-secondary); font-size: 14px; line-height: 1.5; }
        .dja-actions { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 14px; }
        .dja-actions button { flex: 1 1 140px; min-height: 46px; padding: 0 16px; border-radius: 14px; border: 1px solid rgba(255,255,255,0.25); font-size: 15px; font-weight: 600; }
        .dja-actions .dja-main { border-color: transparent; background: linear-gradient(90deg, #D4187E, #7C4DEB); }
        .dja-actions button:disabled { opacity: 0.6; }
        .dja-actions button:focus-visible { outline: 3px solid #F4D03F; outline-offset: 2px; }
      `}</style>
    </section>
  )
}
