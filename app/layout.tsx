import type { Metadata, Viewport } from 'next'
import { connection } from 'next/server'
import './globals.css'

export const metadata: Metadata = {
  title: 'RemitPulse · Stellar Testnet casino & sportsbook demo',
  description:
    'A Stellar Testnet casino and sportsbook demo built on a reusable Freighter wallet, balance and transfer interface. Simulated XLM only, no real money.',
}
export const viewport: Viewport = { themeColor: '#0b0a13', viewportFit: 'cover' }

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  await connection()
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
