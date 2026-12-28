import { useState } from 'react'
import { supabase } from '../../lib/supabase'
import { savePrice } from '../../lib/adminAccounts.js'
import { errorText, Loading, money } from './adminShared.jsx'

export default function AdminPrice({ data, reload }) {
  const plan = data && data.plans.find((p) => p.workspace_type === 'HOME' && p.code === 'PRO')
  if (!data) return <Loading />
  if (!plan) return <p className="rkp-notice" role="alert">No se encontró el plan Retroke Pro.</p>
  return <PriceForm key={plan.price_monthly} plan={plan} reload={reload} />
}

function PriceForm({ plan, reload }) {
  const current = Number(plan.price_monthly)
  const [value, setValue] = useState(String(current))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const next = Number(value)
  const valid = Number.isInteger(next) && next > 0

  function submit(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    savePrice(supabase, plan, next).then(reload).catch((err) => { setError(errorText(err)); setBusy(false) })
  }

  return (
    <form className="rkp-price" onSubmit={submit}>
      <p className="rkp-label">Retroke Pro, 30 días</p>
      <p className="rkp-income-value">{money(current)}</p>
      <div className="rkp-form rkp-block">
        <label>Nuevo precio en pesos
          <input className="rkp-input" type="number" inputMode="numeric" min="1" step="1" value={value} onChange={(e) => setValue(e.target.value)} required />
        </label>
        <button className="rkp-btn main" disabled={busy || !valid || next === current}>
          {busy ? 'Guardando...' : valid && next !== current ? 'Cambiar a ' + money(next) : 'Cambiar precio'}
        </button>
        <p className="rkp-soft rkp-hint">Cambia al instante en la página de precios y en los próximos pagos. Quienes ya pagaron conservan sus días.</p>
      </div>
      {error && <p className="rkp-notice" role="alert">{error}</p>}
    </form>
  )
}
