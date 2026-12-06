import { describe, expect, it, vi } from 'vitest'
import { relayRequest, RELAY_PATH } from './api'

function mockFetch(body: unknown, status = 200) {
  const fetch = vi.fn(async () => new Response(JSON.stringify(body), { status }))
  vi.stubGlobal('fetch', fetch)
  return fetch
}

describe('relayRequest', () => {
  it('GETs the session state when called without input', async () => {
    const fetch = mockFetch({ state: { demo: '0' } })
    await expect(relayRequest()).resolves.toEqual({ state: { demo: '0' } })
    expect(fetch).toHaveBeenCalledWith(RELAY_PATH, {})
  })

  it('POSTs actions as JSON', async () => {
    const fetch = mockFetch({ ok: true })
    await relayRequest({ action: 'wallet-balance', wallet: 'GABC' })
    expect(fetch).toHaveBeenCalledWith(RELAY_PATH, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'wallet-balance', wallet: 'GABC' }),
    })
  })

  it('throws the backend error message on failure', async () => {
    mockFetch({ error: 'Switch to Testnet.' }, 400)
    await expect(relayRequest({ action: 'withdraw' })).rejects.toThrow('Switch to Testnet.')
  })

  it('falls back to a generic message when the backend gives none', async () => {
    mockFetch({}, 502)
    await expect(relayRequest()).rejects.toThrow('Casino request failed.')
  })
})
