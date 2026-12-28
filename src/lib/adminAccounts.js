// Reglas del panel de administrador: en que estado esta cada cuenta y como se
// le da o quita Pro. Sin React, para poder probarlas.
import { nextProExpiry } from './proPeriod.js'

const DAY = 24 * 60 * 60 * 1000

export function latestSubscription(ws) {
  const subs = ws.subscriptions || []
  return subs.slice().sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)))[0] || null
}

export function daysLeft(expiresAt, now = new Date()) {
  return Math.ceil((new Date(expiresAt) - now) / DAY)
}

// kind: suspendida | gratis | prueba | pro | vencida
export function accountState(ws, now = new Date()) {
  const sub = latestSubscription(ws)
  const isPro = String(ws.plan).toUpperCase() === 'PRO'
  // Solo una suscripcion vigente tiene fecha que corte Pro (check-expirations.js).
  const live = sub && (sub.status === 'active' || sub.status === 'trial')
  const expiresAt = isPro && live && sub.expires_at ? sub.expires_at : null
  const base = { isPro, expiresAt, days: expiresAt ? daysLeft(expiresAt, now) : null }

  if (ws.status !== 'ACTIVE') return { ...base, kind: 'suspendida', label: 'Suspendida' }
  if (!isPro) return { ...base, kind: 'gratis', label: sub && sub.status === 'pending' ? 'Gratis, no terminó de pagar' : 'Gratis' }
  if (expiresAt && new Date(expiresAt) <= now) return { ...base, kind: 'vencida', label: 'Vencida, pasa a gratis hoy' }
  if (sub && sub.status === 'trial') return { ...base, kind: 'prueba', label: 'Prueba de 24 horas' }
  return { ...base, kind: 'pro', label: 'Pro' }
}

export function summarize(workspaces, monthPayments, now = new Date()) {
  const states = workspaces.map((ws) => ({ ws, state: accountState(ws, now) }))
  const approved = monthPayments.filter((p) => p.status === 'approved')
  return {
    income: approved.reduce((sum, p) => sum + Number(p.amount || 0), 0),
    sales: approved.length,
    pro: states.filter((s) => s.state.kind === 'pro').length,
    trials: states.filter((s) => s.state.kind === 'prueba').length,
    expiring: states
      .filter((s) => s.state.kind === 'pro' && s.state.days !== null && s.state.days <= 7)
      .sort((a, b) => a.state.days - b.state.days)
  }
}

// Un <input type="date"> vale hasta el final de ese dia en la hora local. Con
// "2026-09-30" a secas la base guarda medianoche UTC, que en Chile es el 29.
export function endOfLocalDay(value) {
  const [y, m, d] = value.split('-').map(Number)
  return new Date(y, m - 1, d, 23, 59, 59).toISOString()
}

export function toDateInput(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-')
}

// Supabase no lanza errores, y un permiso denegado llega como "0 filas". Aqui
// ambos casos fallan de verdad, para que el panel nunca diga "listo" en falso.
async function must(query) {
  const { data, error } = await query.select('id')
  if (error) throw error
  if (!data || data.length === 0) throw new Error('No se guardó ningún cambio. Revisa que sigas con tu cuenta de administrador.')
  return data
}

function planId(plans, ws, code) {
  const plan = plans.find((p) => p.workspace_type === ws.type && p.code === code)
  return plan ? plan.id : null
}

// expiresAt null = Pro sin vencimiento.
export async function setPro(db, plans, ws, expiresAt) {
  const sub = latestSubscription(ws)
  const patch = {
    status: 'active',
    plan_id: planId(plans, ws, 'PRO'),
    expires_at: expiresAt,
    renews_at: null,
    updated_at: new Date().toISOString()
  }
  if (sub) await must(db.from('subscriptions').update(patch).eq('id', sub.id))
  else await must(db.from('subscriptions').insert({ ...patch, workspace_id: ws.id }))
  await must(db.from('workspaces').update({ plan: 'PRO' }).eq('id', ws.id))
}

export function addDays(db, plans, ws, now = new Date()) {
  const { isPro } = accountState(ws, now)
  const expiresAt = nextProExpiry(isPro ? latestSubscription(ws) : null, now).toISOString()
  return setPro(db, plans, ws, expiresAt)
}

export async function setFree(db, plans, ws) {
  await must(db.from('workspaces').update({ plan: 'FREE' }).eq('id', ws.id))
  const sub = latestSubscription(ws)
  if (!sub) return
  await must(db.from('subscriptions').update({
    status: sub.status === 'trial' ? 'trial_expired' : 'expired',
    plan_id: planId(plans, ws, 'FREE'),
    expires_at: null,
    updated_at: new Date().toISOString()
  }).eq('id', sub.id))
}

export function updateWorkspace(db, ws, patch) {
  return must(db.from('workspaces').update(patch).eq('id', ws.id))
}

// Queda a nombre de quien entre con ese correo (AuthContext la vincula). Sin
// suscripcion no podria comprar Pro despues, por eso se crea siempre.
export async function createAccount(db, plans, { name, email, pro }) {
  const { data: ws, error } = await db
    .from('workspaces')
    .insert({ type: 'HOME', name, plan: 'FREE', status: 'ACTIVE', settings: { pending_owner_email: email } })
    .select()
    .single()
  if (error) throw error
  await must(db.from('subscriptions').insert({ workspace_id: ws.id, plan_id: planId(plans, ws, 'FREE'), status: 'active' }))
  if (pro) {
    const subs = await db.from('subscriptions').select('id, status, expires_at, created_at').eq('workspace_id', ws.id)
    if (subs.error) throw subs.error
    await addDays(db, plans, { ...ws, subscriptions: subs.data })
  }
}

export function savePrice(db, plan, price) {
  return must(db.from('plans').update({ price_monthly: price }).eq('id', plan.id))
}
