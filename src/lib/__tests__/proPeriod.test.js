import { beforeEach, describe, expect, it, vi } from 'vitest'
import { nextProExpiry } from '../proPeriod.js'

const DAY = 24 * 60 * 60 * 1000
const state = {}

vi.mock('mercadopago', () => ({
  MercadoPagoConfig: class {},
  Payment: class { get() { return Promise.resolve(state.payment) } }
}))

// Base minima en memoria: lo justo para las consultas del webhook.
vi.mock('@supabase/supabase-js', () => ({
  createClient: () => ({
    from(table) {
      let patch = null
      const q = {
        select: () => q,
        eq: () => q,
        neq: () => q,
        single: () => Promise.resolve({ data: { ...state.sub, workspaces: { type: 'HOME' } } }),
        maybeSingle: () => Promise.resolve({ data: { id: 'plan-pro' } }),
        insert(row) {
          if (table !== 'payment_transactions') return Promise.resolve({})
          if (state.tx) return Promise.resolve({ error: { code: '23505' } })
          state.tx = row
          return Promise.resolve({ error: null })
        },
        update(p) { patch = p; return q },
        then(ok) {
          if (table === 'payment_transactions') {
            if (state.tx.status === 'approved') return ok({ data: [], error: null })
            state.tx = patch
            return ok({ data: [{ id: 't' }], error: null })
          }
          Object.assign(table === 'subscriptions' ? state.sub : state.workspace, patch)
          return ok({ error: null })
        }
      }
      return q
    }
  })
}))

async function notify(status) {
  const { default: handler } = await import('../../../api/webhook-mercadopago.js')
  state.payment = { id: 1, status, external_reference: 'ref', transaction_amount: 8990, currency_id: 'CLP' }
  const res = { status() { return this }, send(b) { this.body = b } }
  await handler({ method: 'POST', body: { type: 'payment', data: { id: 1 } }, query: {} }, res)
  return res.body
}

const daysLeft = () => Math.round((new Date(state.sub.expires_at) - Date.now()) / DAY)

describe('duracion de Pro', () => {
  const now = new Date('2026-12-28T12:00:00Z')
  const iso = (d) => nextProExpiry(d, now).toISOString()

  it('da 30 dias desde hoy, y suma si quedan dias pagados', () => {
    expect(iso({ status: 'active', expires_at: null })).toBe('2027-01-27T12:00:00.000Z')
    expect(iso({ status: 'active', expires_at: '2027-01-02T12:00:00Z' })).toBe('2027-02-01T12:00:00.000Z')
  })

  it('no suma tiempo vencido ni de prueba', () => {
    expect(iso({ status: 'expired', expires_at: '2026-09-30T00:00:00Z' })).toBe('2027-01-27T12:00:00.000Z')
    expect(iso({ status: 'trial', expires_at: '2026-12-29T10:00:00Z' })).toBe('2027-01-27T12:00:00.000Z')
  })
})

describe('webhook de Mercado Pago', () => {
  beforeEach(() => {
    process.env.MERCADOPAGO_ACCESS_TOKEN = 'test'
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'test'
    state.sub = { id: 's', workspace_id: 'w', status: 'active', expires_at: null }
    state.workspace = { plan: 'FREE' }
    state.tx = null
  })

  it('un pago aprobado activa Pro 30 dias, y el aviso repetido no suma mas', async () => {
    expect(await notify('approved')).toBe('ok')
    expect(state.workspace.plan).toBe('PRO')
    expect(daysLeft()).toBe(30)
    expect(await notify('approved')).toBe('already_processed')
    expect(daysLeft()).toBe(30)
  })

  it('un pago pendiente no activa Pro hasta que se aprueba', async () => {
    await notify('pending')
    expect(state.workspace.plan).toBe('FREE')
    await notify('approved')
    expect(state.workspace.plan).toBe('PRO')
    expect(daysLeft()).toBe(30)
  })
})
