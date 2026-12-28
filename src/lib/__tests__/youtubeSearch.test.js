import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import handler from '../../../api/youtube.js'

function call(query) {
  const res = { headers: {}, setHeader(k, v) { this.headers[k] = v }, status(c) { this.code = c; return this }, json(b) { this.body = b } }
  return handler({ query }, res).then(() => res)
}

describe('api/youtube busqueda', () => {
  beforeEach(() => { process.env.YOUTUBE_API_KEY = 'test' })
  afterEach(() => { delete process.env.YOUTUBE_API_KEY; vi.unstubAllGlobals() })

  it('pide 20 videos reproducibles y guarda la respuesta en cache', async () => {
    const items = Array.from({ length: 20 }, (_, i) => ({ id: { videoId: 'v' + i }, snippet: { title: 't', channelTitle: 'c' } }))
    const fetchMock = vi.fn(async () => ({ ok: true, json: async () => ({ items }) }))
    vi.stubGlobal('fetch', fetchMock)
    const res = await call({ type: 'search', q: 'bohemian karaoke' })
    const url = new URL(fetchMock.mock.calls[0][0])
    expect(url.searchParams.get('maxResults')).toBe('20')
    expect(url.searchParams.get('videoEmbeddable')).toBe('true')
    expect(res.body.items).toHaveLength(20)
    expect(res.headers['Cache-Control']).toContain('s-maxage')
  })

  it('no guarda en cache el error de cuota agotada', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false, status: 403, json: async () => ({ error: { errors: [{ reason: 'quotaExceeded' }] } }) })))
    const res = await call({ type: 'search', q: 'x' })
    expect(res.body.error).toBe('quota')
    expect(res.headers['Cache-Control']).toBeUndefined()
  })
})
