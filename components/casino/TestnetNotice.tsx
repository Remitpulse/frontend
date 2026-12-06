import { ShieldAlert } from 'lucide-react'

/** Shown wherever balances appear so nobody mistakes Testnet XLM for real money. */
export function TestnetNotice({ className = '' }: { className?: string }) {
  return (
    <p className={('testnet-only ' + className).trim()} role="note">
      <ShieldAlert size={16} />
      <span>
        <strong>Testnet only, no real money.</strong> Demo credits and Stellar Testnet XLM have no
        cash value.
      </span>
    </p>
  )
}
