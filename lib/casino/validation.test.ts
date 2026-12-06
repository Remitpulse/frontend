import { describe, expect, it } from 'vitest'
import { isTransactionHash, MAX_TRANSFER_STROOPS, transferAmountError } from './validation'

const HASH = 'a'.repeat(64)

describe('isTransactionHash', () => {
  it('accepts 64 lowercase hex characters', () => {
    expect(isTransactionHash(HASH)).toBe(true)
    expect(isTransactionHash('0123456789abcdef'.repeat(4))).toBe(true)
  })

  it.each([
    ['A'.repeat(64), 'uppercase'],
    ['a'.repeat(63), 'too short'],
    ['a'.repeat(65), 'too long'],
    ['g'.repeat(64), 'non-hex'],
    [' ' + 'a'.repeat(63), 'whitespace'],
    ['', 'empty'],
  ])('rejects %j (%s)', (value) => {
    expect(isTransactionHash(value)).toBe(false)
  })

  it.each([[null], [undefined], [42], [{}]])('rejects non-string %s', (value) => {
    expect(isTransactionHash(value)).toBe(false)
  })
})

describe('transferAmountError', () => {
  it('accepts a normal deposit and withdrawal', () => {
    expect(transferAmountError('1', { direction: 'deposit' })).toBe('')
    expect(transferAmountError('1', { direction: 'withdraw', credited: '20000000' })).toBe('')
  })

  it('reports malformed amounts with the parser message', () => {
    expect(transferAmountError('abc', { direction: 'deposit' })).toBe(
      'Enter an XLM amount with up to seven decimal places.',
    )
  })

  it('enforces the zero and 1,000 XLM bounds', () => {
    const bounds = 'Enter an amount greater than zero and up to 1,000 XLM.'
    expect(transferAmountError('0', { direction: 'deposit' })).toBe(bounds)
    expect(transferAmountError('1000.0000001', { direction: 'deposit' })).toBe(bounds)
    expect(transferAmountError('1000', { direction: 'deposit' })).toBe('')
    expect(MAX_TRANSFER_STROOPS).toBe(10_000_000_000n)
  })

  it('limits withdrawals to the credited Testnet balance', () => {
    expect(transferAmountError('2.0000001', { direction: 'withdraw', credited: '20000000' })).toBe(
      'The amount exceeds your credited Testnet balance.',
    )
    expect(transferAmountError('2', { direction: 'withdraw', credited: '20000000' })).toBe('')
  })

  it('leaves the empty-balance case to the dedicated notice', () => {
    // With nothing credited the wallet shows "A confirmed Testnet deposit is
    // required" instead of an amount error.
    expect(transferAmountError('5', { direction: 'withdraw', credited: '0' })).toBe('')
  })

  it('keeps a reserve in the wallet when depositing', () => {
    const reserve =
      'Leave enough XLM in your wallet for the Stellar account reserve and transaction fee.'
    expect(transferAmountError('10', { direction: 'deposit', walletStroops: '100000000' })).toBe(
      reserve,
    )
    expect(
      transferAmountError('9.9999999', { direction: 'deposit', walletStroops: '100000000' }),
    ).toBe('')
  })

  it('ignores the wallet balance for withdrawals and the credit for deposits', () => {
    expect(transferAmountError('10', { direction: 'withdraw', walletStroops: '1' })).toBe('')
    expect(transferAmountError('10', { direction: 'deposit', credited: '1' })).toBe('')
  })
})
