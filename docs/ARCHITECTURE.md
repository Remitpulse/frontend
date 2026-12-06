# Architecture

This document is the map for new contributors: what lives where, how a
request travels from the browser to the Stellar Testnet, and where to start.
For setup and commands, see [CONTRIBUTING.md](../CONTRIBUTING.md).

> Everything here runs against **Stellar Testnet** only. There is no Mainnet
> code path, and demo credits have no cash value.

## The big picture

The frontend is a Stellar Testnet casino and sportsbook demo, built on a
reusable Freighter wallet, balance and transfer interface. It is a Next.js 16
App Router app with React 19 and TypeScript, and it holds **no balances and
no secrets**. The [RemitPulse backend](https://github.com/Remitpulse/backend)
owns the SQLite stroop ledger, settlement, passkey verification and every
Stellar Horizon call. The frontend renders state, collects user intent, and asks Freighter to
sign Testnet payments that the backend prepared.

```mermaid
sequenceDiagram
    participant UI as Browser UI (React)
    participant F as Freighter (Testnet)
    participant R as Next.js relay /api/casino
    participant B as Backend /game
    participant H as Horizon (Testnet)

    UI->>R: GET /api/casino (session cookie)
    R->>B: GET /game
    B-->>UI: { state: balances, ledger, transfers }

    Note over UI,F: Deposit
    UI->>F: getNetwork() + getAddress() (must be Testnet + same address)
    UI->>R: POST { action: "deposit-prepare", amount, wallet }
    R->>B: POST /game
    B-->>UI: { xdr, hash } unsigned payment to the treasury
    UI->>F: signTransaction(xdr, Testnet passphrase)
    F-->>UI: signed envelope (also kept in sessionStorage for resume)
    UI->>R: POST { action: "deposit-submit", xdr }
    R->>B: POST /game
    B->>H: submit + confirm
    B-->>UI: { state, hash, message } credited Testnet balance updated
```

Withdrawals follow the same relay path (`withdraw`, `withdraw-retry`), but
the backend's Testnet treasury signs them, so Freighter is not involved.

## Folder map

```text
app/                      Next.js App Router
├── layout.tsx            Root HTML shell and metadata
├── page.tsx              "/": renders <Arcade />, the main client app
├── operator/page.tsx     "/operator": token-gated treasury reconciliation
├── api/casino/route.ts   Server-side relay to the backend (the only backend hop)
├── error.tsx, not-found.tsx
└── globals.css           All styles (design tokens at the top)

components/casino/        Client components ('use client')
├── Arcade.tsx            App shell: nav, lobby, Activity view, dialogs, session state
├── Vault.tsx             Wallet dialog: Freighter connect, deposit, withdraw, history
├── Passkeys.tsx          WebAuthn enroll / sign-in via @simplewebauthn/browser
├── TestnetNotice.tsx     "Testnet only, no real money" banner
├── Play.tsx              Casino: one component that drives all nine games
├── GameStage.tsx         Casino: game animations (wheel, dice, coin, limbo)
├── Wager.tsx             Casino: stake input with ½ / 2× / presets
├── Sportsbook.tsx        Sportsbook: fixtures, bet slip, tickets (polls every 5 s)
└── DiceReceipt.tsx       Verify / download a Dice proof

lib/                      Framework-free logic. Unit tested, safe to import anywhere
├── csp.ts                Builds the per-request Content-Security-Policy
└── casino/
    ├── api.ts            relayRequest(): browser → /api/casino client
    ├── money.ts          parseXlm() / xlm(): exact bigint stroop maths
    ├── validation.ts     isTransactionHash(), transferAmountError()
    ├── dice-proof.ts     verifyDiceProof(): commitment + HMAC re-derivation
    └── catalog.ts        Game catalog and the shared CasinoState / Entry types

proxy.ts                  Next.js 16 "proxy" (formerly middleware): per-request
                          CSP nonce, plus a legacy-host redirect
e2e/                      Playwright specs (smoke.spec.ts runs without a backend)
docs/                     This file and the visual design notes (casino-design.md)
```

## Data flow in detail

### 1. Browser → relay

All UI code reaches the backend through one function,
`relayRequest()` in `lib/casino/api.ts`. `Arcade.tsx` wraps it as `casino()`,
and it reaches child components as the `act` prop:

- **GET** `/api/casino` returns the session's `CasinoState`: demo and
  credited Testnet balances, ledger `entries`, `transfers`, pending
  `deposit`/`withdrawal`, the `linkedWallet`, and flags such as `paused` and
  `walletEnabled`.
- **POST** `/api/casino` with `{ action, ...fields }` performs one operation.
  Every response carries the fresh `state`, which `act` stores, so the UI
  re-renders from the server's view of the ledger rather than guessing.

Actions currently used by the UI:

| Area | Actions |
| --- | --- |
| Wallet | `wallet-balance`, `deposit-prepare`, `deposit-submit`, `deposit-retry`, `withdraw`, `withdraw-retry` |
| Passkeys | `passkey-register-options` → `passkey-register-finish`, `passkey-login-options` → `passkey-login-finish` |
| Session | `pause` |
| Casino and sportsbook | `play`, `reveal`, `cashout` (with `game`, `amount`, `setting`), `dice-commit`, `sports-market`, `sports-schedule`, `sports-place` |

The operator screen calls the relay with `?admin` (report) and
`?admin&transfer=<hash>` (re-check one transfer), sending the operator token
as a `Bearer` header.

### 2. Relay → backend (`app/api/casino/route.ts`)

The relay is deliberately small and is covered by `route.test.ts`:

- It rejects a **POST** whose `Origin` differs from `CASINO_PUBLIC_ORIGIN`
  (or the request's own origin) with `403`, which is the CSRF guard.
- It maps `/api/casino` to backend `/game`, `?admin` to `/admin`, and
  `?admin&transfer=<hash>` to `/admin/transfer/<hash>`. A malformed hash gets
  `400` before any backend call.
- It forwards only the `cookie`, `content-type` and `authorization` headers,
  and passes `set-cookie` back.
- It sets `Cache-Control: no-store`, times out after 30 s, and returns `502`
  with a fixed message if the backend is unreachable.

The backend address comes from `CASINO_BACKEND_URL` (default
`http://127.0.0.1:4010`).

### 3. Wallet safety checks (`components/casino/Vault.tsx`)

- `requireTestnet()` checks Freighter's network passphrase equals
  `Test SDF Network ; September 2015` before connecting and before every
  transfer.
- Before signing, the active Freighter address is re-read and must equal the
  connected one. If the session is linked to a different wallet, transfers
  are disabled.
- Amounts are parsed into `bigint` stroops and validated by
  `transferAmountError()`: more than 0, at most 1,000 XLM, at most the credited
  balance for withdrawals, and less than the wallet balance for deposits so
  the account reserve survives.
- A signed deposit envelope is saved to `sessionStorage` so
  **Resume signed deposit** can resubmit the same transaction after a reload.

### 4. Security headers

`proxy.ts` generates a nonce per request and sets a strict CSP from
`lib/csp.ts` (`connect-src 'self'`, so the browser can only talk to the
relay). `next.config.ts` adds `Referrer-Policy`, `X-Content-Type-Options` and
a `Permissions-Policy` that allows WebAuthn on this origin only. If you add an
image host or any outbound connection, update `lib/csp.ts` and its test.

## Where to start

| You want to… | Start in |
| --- | --- |
| Fix XLM formatting or amount validation | `lib/casino/money.ts`, `lib/casino/validation.ts` and their `*.test.ts` |
| Change wallet behaviour | `components/casino/Vault.tsx` (keep the Testnet and address checks right before signing) |
| Change what the relay forwards | `app/api/casino/route.ts` and `route.test.ts` |
| Work on the operator screen | `app/operator/page.tsx` |
| Improve accessibility | Run `npm run test:e2e:smoke`, which includes axe checks, then extend `e2e/smoke.spec.ts` |
| Work on the casino games or sportsbook | `components/casino/Play.tsx` and `Sportsbook.tsx`. Stakes must stay on the demo balance. |
| Restyle | `app/globals.css` (tokens at the top) and `docs/casino-design.md` |

A good first contribution is a unit test or a small fix in `lib/`. It needs
no backend, no wallet and no browser: run `npm run test:watch` and go.

## Conventions

- **Money is `bigint` stroops** end to end (1 XLM = 10,000,000 stroops). Use
  `parseXlm()` for input and `xlm()` for display. The backend sends amounts as
  decimal strings of stroops.
- **Server is the source of truth.** The UI never computes a balance. It
  renders the `state` returned by the last request.
- **Keep the three balances separate and labelled**: wallet (on-chain),
  credited Testnet (ledger, withdrawable) and demo (ledger, never
  withdrawable).
- **Accessible by default**: native `<dialog>`, `<button>` and `<label>`,
  role-based e2e locators, and accessible names that include the visible
  text.
