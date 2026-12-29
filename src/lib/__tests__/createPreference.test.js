import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const state = vi.hoisted(() => ({ plan: 'FREE', filters: [], body: null }))

vi.mock('mercadopago', () => ({
  MercadoPagoConfig: class {},
  Preference: class {
    async create({ body }) {
      state.body = body
      return { init_point: 'https://mp.test/pagar' }
    }
  }
}))

vi.mock('@supabase/supabase-js', () => ({
  createClient: () => ({
    from(table) {
      const data = table === 'plans'
        ? { id: 'p', price_monthly: 8990 }
        : { id: 'sub1', external_reference: 'ref1', workspace_id: 'ws1', workspaces: { type: 'HOME', plan: state.plan } }
      const q = { select: () => q, eq: (k, v) => (state.filters.push([table, k, v]), q), single: async () => ({ data }), maybeSingle: async () => ({ data }) }
      return q
    }
  })
}))

import handler from '../../../api/create-preference.js'

async function call(body) {
  const res = { status(c) { this.code = c; return this }, json(b) { this.body = b } }
  await handler({ method: 'POST', body }, res)
  return res
}

beforeEach(() => {
  Object.assign(state, { plan: 'FREE', filters: [], body: null })
  vi.stubEnv('MERCADOPAGO_ACCESS_TOKEN', 't')
  vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', 'k')
  vi.stubEnv('SITE_URL', 'https://sitio.test')
})
afterEach(() => vi.unstubAllEnvs())

describe('api/create-preference', () => {
  it('un invitado paga con la sala y vuelve a anotarse', async () => {
    const res = await call({ workspace_id: 'ws1' })
    expect(res.body.init_point).toBe('https://mp.test/pagar')
    expect(state.filters).toContainEqual(['subscriptions', 'workspace_id', 'ws1'])
    expect(state.body.external_reference).toBe('ref1')
    expect(state.body.items[0].unit_price).toBe(8990)
    expect(state.body.back_urls.success).toBe('https://sitio.test/registro?ws=ws1&pago=ok')
  })

  it('el dueño sigue volviendo a su panel', async () => {
    await call({ subscription_id: 'sub1' })
    expect(state.filters).toContainEqual(['subscriptions', 'id', 'sub1'])
    expect(state.body.back_urls.success).toBe('https://sitio.test/bienvenido?sub=sub1')
  })

  it('no cobra de nuevo una sala que ya es Pro, pero el dueño puede renovar', async () => {
    state.plan = 'PRO'
    expect((await call({ workspace_id: 'ws1' })).code).toBe(409)
    expect(state.body).toBe(null)
    expect((await call({ subscription_id: 'sub1' })).code).toBe(200)
  })

  it('rechaza un pago sin sala ni suscripción', async () => {
    expect((await call({})).code).toBe(400)
  })
})
