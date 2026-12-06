import type { NextRequest } from 'next/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { GET, POST } from './route'

function request(
  url: string,
  {
    method = 'GET',
    headers = {},
    body,
  }: { method?: string; headers?: Record<string, string>; body?: string } = {},
) {
  return {
    method,
    headers: new Headers(headers),
    nextUrl: new URL(url),
    text: async () => body ?? '',
  } as unknown as NextRequest
}

let fetch: ReturnType<typeof vi.fn>

beforeEach(() => {
  fetch = vi.fn(
    async () =>
      new Response('{"state":{}}', {
        status: 200,
        headers: { 'set-cookie': 'sid=1; HttpOnly' },
      }),
  )
  vi.stubGlobal('fetch', fetch)
  vi.stubEnv('CASINO_BACKEND_URL', 'http://backend.test')
  vi.stubEnv('CASINO_PUBLIC_ORIGIN', '')
})

const target = () => String(fetch.mock.calls[0][0])
const init = () => fetch.mock.calls[0][1] as RequestInit

describe('casino relay route', () => {
  it('forwards GET to the backend /game endpoint without caching', async () => {
    const response = await GET(request('http://localhost:3000/api/casino'))
    expect(target()).toBe('http://backend.test/game')
    expect(init().method).toBe('GET')
    expect(init().body).toBeUndefined()
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('no-store')
    expect(response.headers.get('set-cookie')).toBe('sid=1; HttpOnly')
  })

  it('forwards only the session, content-type and authorization headers', async () => {
    await GET(
      request('http://localhost:3000/api/casino', {
        headers: {
          cookie: 'sid=1',
          'content-type': 'application/json',
          authorization: 'Bearer t',
          'x-forwarded-for': '1.2.3.4',
        },
      }),
    )
    const headers = init().headers as Headers
    expect(headers.get('cookie')).toBe('sid=1')
    expect(headers.get('authorization')).toBe('Bearer t')
    expect(headers.get('x-forwarded-for')).toBeNull()
  })

  it('relays a same-origin POST body', async () => {
    const body = JSON.stringify({ action: 'pause' })
    await POST(
      request('http://localhost:3000/api/casino', {
        method: 'POST',
        headers: { origin: 'http://localhost:3000' },
        body,
      }),
    )
    expect(init().method).toBe('POST')
    expect(init().body).toBe(body)
  })

  it('rejects a cross-origin POST without contacting the backend', async () => {
    const response = await POST(
      request('http://localhost:3000/api/casino', {
        method: 'POST',
        headers: { origin: 'https://evil.example' },
      }),
    )
    expect(response.status).toBe(403)
    expect(fetch).not.toHaveBeenCalled()
  })

  it('checks POST origin against CASINO_PUBLIC_ORIGIN when set', async () => {
    vi.stubEnv('CASINO_PUBLIC_ORIGIN', 'https://app.example')
    const rejected = await POST(
      request('http://internal:3000/api/casino', {
        method: 'POST',
        headers: { origin: 'http://internal:3000' },
      }),
    )
    expect(rejected.status).toBe(403)
    await POST(
      request('http://internal:3000/api/casino', {
        method: 'POST',
        headers: { origin: 'https://app.example' },
      }),
    )
    expect(fetch).toHaveBeenCalledOnce()
  })

  it('routes operator requests to /admin and /admin/transfer/:hash', async () => {
    await GET(request('http://localhost:3000/api/casino?admin'))
    expect(target()).toBe('http://backend.test/admin')
    fetch.mockClear()
    const hash = 'ab'.repeat(32)
    await GET(request('http://localhost:3000/api/casino?admin&transfer=' + hash))
    expect(target()).toBe('http://backend.test/admin/transfer/' + hash)
  })

  it('rejects a malformed transfer hash', async () => {
    const response = await GET(request('http://localhost:3000/api/casino?admin&transfer=../game'))
    expect(response.status).toBe(400)
    expect(fetch).not.toHaveBeenCalled()
  })

  it('returns 502 when the backend is unreachable', async () => {
    fetch.mockRejectedValueOnce(new TypeError('fetch failed'))
    const response = await GET(request('http://localhost:3000/api/casino'))
    expect(response.status).toBe(502)
    await expect(response.json()).resolves.toEqual({ error: 'Casino backend is unavailable.' })
  })

  it('defaults to the local backend on port 4010', async () => {
    vi.stubEnv('CASINO_BACKEND_URL', '')
    await GET(request('http://localhost:3000/api/casino'))
    expect(target()).toBe('http://127.0.0.1:4010/game')
  })
})
