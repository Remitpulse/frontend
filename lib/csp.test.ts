import { describe, expect, it } from 'vitest'
import { buildCsp } from './csp'

const directives = (csp: string) =>
  Object.fromEntries(
    csp.split('; ').map((part) => {
      const [name, ...values] = part.split(' ')
      return [name, values.join(' ')]
    }),
  )

describe('buildCsp', () => {
  it('binds scripts to the request nonce in production', () => {
    const csp = directives(buildCsp({ nonce: 'abc123', dev: false }))
    expect(csp['script-src']).toBe("'self' 'nonce-abc123'")
  })

  it("allows 'unsafe-eval' only in development", () => {
    expect(directives(buildCsp({ nonce: 'n', dev: true }))['script-src']).toContain("'unsafe-eval'")
    expect(directives(buildCsp({ nonce: 'n', dev: false }))['script-src']).not.toContain(
      "'unsafe-eval'",
    )
  })

  it('keeps network access same-origin and blocks framing', () => {
    const csp = directives(buildCsp({ nonce: 'n', dev: false }))
    expect(csp['default-src']).toBe("'self'")
    expect(csp['connect-src']).toBe("'self'")
    expect(csp['frame-ancestors']).toBe("'none'")
    expect(csp['form-action']).toBe("'self'")
  })
})
