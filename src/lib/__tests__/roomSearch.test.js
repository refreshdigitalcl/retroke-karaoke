import { beforeEach, describe, expect, it, vi } from 'vitest'

const calls = []
let answer = { data: [], error: null }
vi.mock('../supabase', () => ({
  supabase: {
    from() {
      const q = {
        select: (c) => (calls.push(['select', c]), q),
        eq: (k, v) => (calls.push([k, v]), q),
        order: () => Promise.resolve(answer)
      }
      return q
    }
  }
}))

import { findRooms } from '../roomSearch'

const row = { id: 1, name: 'Noche de amigas', screen_mode: 'queue', current_singer: null, workspace_id: 'w1', bars: null, workspaces: { name: 'Karaoke de la Cámi', type: 'HOME' } }

beforeEach(() => {
  calls.length = 0
  answer = { data: [row], error: null }
})

describe('findRooms', () => {
  it('no consulta nada si falta el nombre o el PIN no tiene 4 números', async () => {
    expect(await findRooms('  ', '1234')).toEqual([])
    expect(await findRooms('Cami', '123')).toEqual([])
    expect(await findRooms('Cami', '12a4')).toEqual([])
    expect(calls).toEqual([])
  })

  it('pide solo salas activas con ese PIN y nunca trae el PIN', async () => {
    await findRooms('Cami', '1234')
    expect(calls).toContainEqual(['status', 'active'])
    expect(calls).toContainEqual(['pin', '1234'])
    expect(calls.find((c) => c[0] === 'select')[1]).not.toMatch(/pin|\*/)
  })

  it('encuentra por sala o por sesión, sin importar tildes ni mayúsculas', async () => {
    expect((await findRooms('CAMI', '1234'))[0].href).toBe('/?ws=w1')
    expect(await findRooms('noche de  Amigas', '1234')).toHaveLength(1)
  })

  it('no muestra una sala con el PIN correcto pero otro nombre', async () => {
    expect(await findRooms('Los Compadres', '1234')).toEqual([])
  })

  it('avisa si falla la conexión', async () => {
    answer = { data: null, error: new Error('x') }
    await expect(findRooms('Cami', '1234')).rejects.toThrow()
  })
})
