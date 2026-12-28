import { beforeEach, describe, expect, it, vi } from 'vitest'
import { accountState, addDays, endOfLocalDay, setFree, summarize, toDateInput } from '../adminAccounts.js'

const now = new Date('2026-12-28T15:00:00Z')
const plans = [{ id: 'free', workspace_type: 'HOME', code: 'FREE' }, { id: 'pro', workspace_type: 'HOME', code: 'PRO' }]
const ws = (plan, sub, extra) => ({ id: 'w', name: 'Casa', type: 'HOME', status: 'ACTIVE', plan, subscriptions: sub ? [{ id: 's', created_at: '1', ...sub }] : [], ...extra })

// Anota cada escritura; con denied responde "0 filas", como hace RLS.
function fakeDb(denied) {
  const writes = []
  const query = (table) => {
    const q = {
      update: (p) => { writes.push([table, p]); return q },
      insert: (p) => { writes.push([table, p]); return q },
      eq: () => q,
      select: () => Promise.resolve({ data: denied ? [] : [{ id: 'x' }], error: null })
    }
    return q
  }
  return { writes, from: query }
}

describe('estado de una cuenta', () => {
  it('distingue pro, prueba, gratis, vencida y suspendida', () => {
    const kind = (w) => accountState(w, now).kind
    expect(kind(ws('PRO', { status: 'active', expires_at: '2027-01-10T00:00:00Z' }))).toBe('pro')
    expect(kind(ws('PRO', { status: 'trial', expires_at: '2026-12-29T00:00:00Z' }))).toBe('prueba')
    expect(kind(ws('PRO', { status: 'active', expires_at: '2026-12-28T10:00:00Z' }))).toBe('vencida')
    expect(kind(ws('FREE', { status: 'active', expires_at: null }))).toBe('gratis')
    expect(kind(ws('PRO', null, { status: 'SUSPENDED' }))).toBe('suspendida')
  })

  it('una fecha antigua ya vencida no cuenta como vencimiento de una cuenta Pro', () => {
    const s = accountState(ws('PRO', { status: 'expired', expires_at: '2026-09-30T00:00:00Z' }), now)
    expect([s.kind, s.expiresAt]).toEqual(['pro', null])
  })

  it('resume ingresos y vencimientos', () => {
    const r = summarize([
      ws('PRO', { status: 'active', expires_at: '2026-12-31T15:00:00Z' }),
      ws('PRO', { status: 'active', expires_at: '2027-01-27T15:00:00Z' }),
      ws('PRO', { status: 'trial', expires_at: '2026-12-29T00:00:00Z' })
    ], [{ status: 'approved', amount: '8990' }, { status: 'refunded', amount: 8990 }], now)
    expect([r.income, r.sales, r.pro, r.trials, r.expiring.length]).toEqual([8990, 1, 2, 1, 1])
  })

  it('la fecha elegida se mantiene al volver a leerla', () => {
    expect(toDateInput(endOfLocalDay('2026-09-30'))).toBe('2026-09-30')
  })
})

describe('dar y quitar Pro', () => {
  const expires = (db) => db.writes.find((w) => w[0] === 'subscriptions')[1].expires_at.slice(0, 10)

  it('suma a los dias vigentes, pero parte de hoy en prueba o gratis', async () => {
    let db = fakeDb()
    await addDays(db, plans, ws('PRO', { status: 'active', expires_at: '2027-01-10T15:00:00Z' }), now)
    expect(expires(db)).toBe('2027-02-09')
    db = fakeDb()
    await addDays(db, plans, ws('PRO', { status: 'trial', expires_at: '2026-12-29T15:00:00Z' }), now)
    expect(expires(db)).toBe('2027-01-27')
    expect(db.writes[0][1]).toMatchObject({ status: 'active', plan_id: 'pro' })
    expect(db.writes[1]).toEqual(['workspaces', { plan: 'PRO' }])
  })

  it('crea la suscripcion si la cuenta no tenia', async () => {
    const db = fakeDb()
    await addDays(db, plans, ws('FREE', null), now)
    expect(db.writes[0][1].workspace_id).toBe('w')
  })

  it('pasar a gratis corta la fecha', async () => {
    const db = fakeDb()
    await setFree(db, plans, ws('PRO', { status: 'active', expires_at: '2027-01-10T15:00:00Z' }))
    expect(db.writes[1][1]).toMatchObject({ status: 'expired', expires_at: null, plan_id: 'free' })
  })

  it('avisa si la base no guardo nada', async () => {
    await expect(setFree(fakeDb(true), plans, ws('PRO', null))).rejects.toThrow('No se guardó')
  })
})

const db = {}
vi.mock('@supabase/supabase-js', () => ({
  createClient: (url, key) => key === 'service' ? {
    auth: { admin: { deleteUser: (id) => { db.deletedUsers.push(id); return Promise.resolve({}) } } },
    from(table) {
      let del = false
      const filters = []
      const q = {
        select: () => q,
        limit: () => q,
        delete: () => { del = true; return q },
        eq: (c, v) => { filters.push((r) => r[c] === v); return q },
        in: (c, v) => { filters.push((r) => v.includes(r[c])); return q },
        then(ok) {
          const match = (r) => filters.every((f) => f(r))
          const data = (db.t[table] || []).filter(match)
          if (del) {
            db.t[table] = (db.t[table] || []).filter((r) => !match(r))
            if (table === 'workspaces') db.t.workspace_members = db.t.workspace_members.filter((m) => !data.some((w) => w.id === m.workspace_id))
          }
          return ok({ data, error: null })
        }
      }
      return q
    }
  } : {
    rpc: () => Promise.resolve({ data: db.admin }),
    auth: { getUser: () => Promise.resolve({ data: { user: { id: 'admin' } } }) }
  }
}))

async function remove(workspace_id, confirm_name) {
  const { default: handler } = await import('../../../api/admin-users.js')
  const res = { status(c) { this.code = c; return this }, json(b) { this.body = b } }
  await handler({ method: 'POST', headers: { authorization: 'Bearer t' }, body: { action: 'delete_workspace', workspace_id, confirm_name } }, res)
  return res
}

describe('eliminar una cuenta', () => {
  beforeEach(() => {
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'service'
    db.admin = true
    db.deletedUsers = []
    db.t = {
      workspaces: [{ id: 'mia', name: 'Mia', owner_id: 'admin' }, { id: 'c1', name: 'Cliente', owner_id: 'u1' }, { id: 'd1', name: 'Uno', owner_id: 'u2' }, { id: 'd2', name: 'Dos', owner_id: 'u2' }],
      subscriptions: [{ id: 's1', workspace_id: 'c1' }],
      payment_transactions: [],
      workspace_members: [{ id: 'm1', workspace_id: 'c1', user_id: 'u1' }],
      profiles: [{ id: 'admin', is_global_admin: true }, { id: 'u1', is_global_admin: false }]
    }
  })

  it('nunca borra el usuario administrador ni a quien tiene otra cuenta', async () => {
    expect((await remove('mia', 'Mia')).code).toBe(200)
    expect((await remove('d1', 'Uno')).code).toBe(200)
    expect(db.deletedUsers).toEqual([])
  })

  it('borra al cliente que no tiene nada mas', async () => {
    await remove('c1', 'Cliente')
    expect(db.deletedUsers).toEqual(['u1'])
  })

  it('exige el nombre exacto, ser administrador y no tener pagos', async () => {
    expect((await remove('c1', 'cliente x')).code).toBe(400)
    db.t.payment_transactions = [{ id: 'p', subscription_id: 's1', status: 'approved' }]
    expect((await remove('c1', 'Cliente')).code).toBe(409)
    db.admin = false
    expect((await remove('c1', 'Cliente')).code).toBe(403)
    expect(db.t.workspaces).toHaveLength(4)
  })
})
