import { describe, expect, it } from 'vitest'
import { verifyDiceProof, type DiceProof } from './dice-proof'

// Fixed vector: SHA-256(serverSeed) = commitment, and the first HMAC draw for
// this client seed is 2528, i.e. a roll of 25.28.
const winning: DiceProof = {
  version: 1,
  commitment: '02d449a31fbb267c8f352e9968a79e3e5fc95c1bbeaa502fd6454ebde5a4bedc',
  serverSeed: '11'.repeat(32),
  clientSeed: '22'.repeat(32),
  roll: 2528,
  target: 50,
  stake: '10000000',
  payout: '19800000', // 1 XLM × 99 / 50
}

describe('verifyDiceProof', () => {
  it('accepts a winning receipt', async () => {
    await expect(verifyDiceProof(winning)).resolves.toBe(true)
  })

  it('accepts a losing receipt with zero payout', async () => {
    await expect(verifyDiceProof({ ...winning, target: 20, payout: '0' })).resolves.toBe(true)
  })

  it.each<[string, Partial<DiceProof>]>([
    ['a different roll', { roll: 2529 }],
    ['an inflated payout', { payout: '19800001' }],
    ['a payout on a losing roll', { target: 20 }],
    ['a commitment that does not match the seed', { commitment: '0'.repeat(64) }],
    ['a different client seed', { clientSeed: '33'.repeat(32) }],
  ])('rejects %s', async (_label, change) => {
    await expect(verifyDiceProof({ ...winning, ...change })).resolves.toBe(false)
  })

  it.each<[string, Partial<DiceProof>]>([
    ['an unknown version', { version: 2 as 1 }],
    ['an uppercase seed', { serverSeed: 'AA'.repeat(32) }],
    ['a short client seed', { clientSeed: 'ab' }],
    ['a target below 2', { target: 1 }],
    ['a target above 98', { target: 99 }],
    ['a fractional target', { target: 50.5 }],
    ['a zero stake', { stake: '0' }],
    ['a stake with a leading zero', { stake: '010' }],
    ['a stake above 100 XLM', { stake: '1000000001' }],
  ])('rejects %s before hashing', async (_label, change) => {
    await expect(verifyDiceProof({ ...winning, ...change })).resolves.toBe(false)
  })
})
