import { beforeEach, describe, expect, it, vi } from 'vitest'
import { classifyMailServers } from '../mailServers.js'

const state = {}
vi.mock('../supabase', () => ({ supabase: { rpc: () => state.rpc() } }))
import { EMAIL_PROBLEMS, signupEmailProblem } from '../signupEmail.js'

describe('servidores de correo', () => {
  it('reconoce un servicio temporal aunque el dominio sea nuevo', () => {
    expect(classifyMailServers(['mail.wabblywabble.com.', 'mail.wallywatts.com'])).toBe('temporal')
  })
  it('deja pasar correos normales y parecidos', () => {
    expect(classifyMailServers(['gmail-smtp-in.l.google.com'])).toBe(null)
    expect(classifyMailServers(['mx.notyopmail.com'])).toBe(null)
  })
  it('detecta dominios que no reciben correo', () => {
    expect(classifyMailServers([])).toBe('inexistente')
    expect(classifyMailServers(['.'])).toBe('inexistente')
  })
})

describe('correo de registro', () => {
  beforeEach(() => {
    state.rpc = () => Promise.resolve({ data: null })
    global.fetch = vi.fn(() => Promise.resolve({ json: () => Promise.resolve({ problem: null }) }))
  })
  it('acepta un correo normal y solo envia el dominio', async () => {
    expect(await signupEmailProblem(' Ana@Gmail.com ')).toBe('')
    expect(fetch.mock.calls[0][1].body).toBe('{"domain":"gmail.com"}')
  })
  it('avisa si es temporal o repetido', async () => {
    state.rpc = () => Promise.resolve({ data: 'repetido' })
    expect(await signupEmailProblem('a.na@gmail.com')).toBe(EMAIL_PROBLEMS.repetido)
    state.rpc = () => Promise.resolve({ data: null })
    global.fetch = () => Promise.resolve({ json: () => Promise.resolve({ problem: 'temporal' }) })
    expect(await signupEmailProblem('x@nuevo.com')).toBe(EMAIL_PROBLEMS.temporal)
  })
  it('deja pasar si las revisiones fallan', async () => {
    state.rpc = () => Promise.reject(new Error('sin red'))
    global.fetch = () => Promise.reject(new Error('sin red'))
    expect(await signupEmailProblem('ana@gmail.com')).toBe('')
  })
})
