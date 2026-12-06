import { parseXlm, STROOPS } from './money'

/** Largest single Testnet deposit or withdrawal the wallet screen accepts. */
export const MAX_TRANSFER_STROOPS = 1000n * STROOPS

/** A Stellar transaction hash: 64 lowercase hex characters. */
export function isTransactionHash(value: unknown): value is string {
  return typeof value === 'string' && /^[a-f0-9]{64}$/.test(value)
}

/**
 * Returns a user-facing error for a wallet transfer amount, or an empty string
 * when the amount is acceptable.
 *
 * - `credited` is the credited Testnet balance in stroops (limits withdrawals).
 * - `walletStroops` is the connected wallet's on-chain balance in stroops, when
 *   known. Deposits must leave something behind for the account reserve and fee.
 */
export function transferAmountError(
  amount: string,
  {
    direction,
    credited,
    walletStroops,
  }: {
    direction: 'deposit' | 'withdraw'
    credited?: string
    walletStroops?: string
  },
): string {
  let stroops: bigint
  try {
    stroops = parseXlm(amount)
  } catch (error) {
    return (error as Error).message
  }
  if (stroops <= 0n || stroops > MAX_TRANSFER_STROOPS) {
    return 'Enter an amount greater than zero and up to 1,000 XLM.'
  }
  if (direction === 'withdraw' && credited !== undefined && credited !== '0') {
    if (stroops > BigInt(credited)) return 'The amount exceeds your credited Testnet balance.'
  }
  if (direction === 'deposit' && walletStroops !== undefined && stroops >= BigInt(walletStroops)) {
    return 'Leave enough XLM in your wallet for the Stellar account reserve and transaction fee.'
  }
  return ''
}
