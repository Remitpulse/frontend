# RemitPulse frontend: Stellar Testnet casino and sportsbook demo

[![CI](https://github.com/Remitpulse/frontend/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/Remitpulse/frontend/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

> [!WARNING]
> **Testnet only, no real money.** This app connects only to the Stellar
> **Testnet**. Testnet XLM and the demo credits have no cash value and cannot
> be exchanged for real money. Only use a test account created for Testnet.
> The project has no plans for real-money operation.

A Next.js casino and sportsbook demo that runs on Stellar Testnet. It is built
on a reusable [Freighter](https://www.freighter.app/) wallet, balance and
transfer interface backed by an exact-stroop ledger in the
[RemitPulse backend](https://github.com/Remitpulse/backend).

The demo offers nine casino games (Dice, Mines, Plinko, Limbo, Coin Flip,
European Roulette, Keno, Wheel, Baccarat) and a sportsbook. All stakes come
from a demo-credit balance that is separate from Testnet XLM and cannot be
withdrawn.

The wallet, balance and transfer interface underneath covers:

- **Freighter wallet connection.** Connects on Stellar Testnet only and checks
  the network passphrase and active address before every signature.
- **Three balances, kept apart.** The connected wallet's on-chain balance, the
  Testnet XLM credited to the session's ledger, and non-withdrawable demo
  credits are shown and handled separately.
- **Deposits, withdrawals and transfer history.** Deposits are signed in
  Freighter. Signed envelopes can be resumed after an interruption. Every
  transfer links to Stellar Expert.
- **Passkey recovery.** WebAuthn passkeys bound to the site origin restore the
  same ledger in a new browser or after cookies are cleared.
- **Operator reconciliation.** A token-protected screen compares the treasury
  with the ledger and lets an operator re-check pending transfers by hash.

## How the app fits together

```mermaid
flowchart LR
    Browser["Casino · Sportsbook · Wallet · Activity · Operator"] --> Relay["Next.js API relay<br/>/api/casino"]
    Relay --> Backend["RemitPulse backend · SQLite ledger"]
    Browser <--> Freighter["Freighter wallet<br/>(Testnet)"]
    Backend --> Horizon["Stellar Testnet Horizon"]
    Backend --> Provider["Optional football data feed"]
```

The browser never calls the backend directly. Every request goes through the
same-origin relay at `app/api/casino/route.ts`, which checks the `Origin`
header, forwards only the session cookie, content type and authorization
headers, and disables caching. See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
for the folder map and data flow.

| Screen | What it shows |
| --- | --- |
| **Lobby** | The nine casino games, search, categories and favorites. All stakes are simulated. |
| **Sportsbook** | Fixtures, simulated odds, a bet slip and downloadable settled tickets. All stakes are simulated. |
| **Wallet** | Freighter connection, on-chain wallet balance, credited Testnet XLM, demo credits, deposit/withdraw, and recent Testnet transfers |
| **Activity** | Both ledger balances, the full ledger history with Stellar Expert links, passkey enrollment and recovery, and Dice receipts |
| **Operator** (`/operator`) | Treasury reconciliation, pending inbound/outbound transfers, per-hash recovery checks, and observed football score revisions |

### Balances

| Balance | Where it lives | Can it leave the app? |
| --- | --- | --- |
| On-chain wallet balance | The connected Freighter account on Testnet | It is your Testnet account |
| Credited Testnet XLM | Backend ledger, credited after a confirmed deposit | Withdrawable to the session's linked wallet only |
| Demo credits | Backend ledger, issued per session | No. Used only for casino and sportsbook stakes. |

## Start locally

Use Node.js 24 (`nvm use` reads `.nvmrc`). Start the
[backend](https://github.com/Remitpulse/backend#start-locally) on port 4010,
then run:

```sh
npm ci
npm run dev
```

Open `http://localhost:3000`. Without a backend the UI loads and shows
"Service unavailable". [CONTRIBUTING.md](CONTRIBUTING.md) has the full setup,
including Freighter on Testnet.

| Frontend variable | Purpose |
| --- | --- |
| `CASINO_BACKEND_URL` | Backend relay target, defaults to `http://127.0.0.1:4010` |
| `CASINO_PUBLIC_ORIGIN` | Exact public HTTPS origin for relay origin checks and matching backend passkeys. Set the same value on both services when deploying behind a proxy. |
| `CASINO_STANDALONE` | Set to `1` for a Next.js standalone build |

## Use the wallet

1. Install Freighter in a desktop browser, unlock it and select **Testnet**.
   Fund the account with Friendbot (Freighter offers this on Testnet).
2. Open **Wallet** and choose **Connect Freighter**. Confirm that the address
   and network shown match the extension before signing anything.
3. To **deposit**, enter an amount (up to 1,000 XLM, leaving the account
   reserve), confirm eligibility and approve the payment in Freighter.
4. To **withdraw**, request up to your credited balance. The treasury pays out
   to the wallet linked to the session.

Testnet transfers need a funded Testnet treasury configured on the backend.
Without one, the wallet says so and keeps transfer actions disabled.

### Resume a Testnet transfer

When a deposit was signed before an interruption, **Resume signed deposit
from this browser** retries that exact envelope. Under **Recent Testnet
transfers**, **Check deposit** checks the selected transaction by its hash.
For a reserved withdrawal, **Check pending withdrawal** checks the hash shown
in the wallet. A withdrawal that definitively failed returns its reserve and
stays visible in history.

### Review an expired transfer

If Horizon has no receipt and the signed envelope has expired, the wallet
shows that the transaction needs operator review. Use the transaction hash
from the wallet or Activity when investigating. A reserved withdrawal stays in
the pending queue until an outcome is recorded.

### Recover an account with a passkey

Open **Activity → Add passkey** to bind a passkey to the current ledger. In a
new browser, or after clearing cookies, **Sign in with a passkey** restores
the same ledger. Enrollment and sign-in must use the same site origin.

### Reconcile as an operator

Open `/operator` and enter the operator token configured on the backend. The
report compares the treasury balance with reserved funds and credited
liabilities, runs a per-player balance audit, lists pending inbound and
outbound transfers, and can re-check each pending transfer by hash.

## Casino games and sportsbook (simulated funds)

The games and sportsbook consume the same ledger API as the wallet, using demo
credits only. Outcomes are drawn on the server and every stake and payout is
written to the ledger in exact stroops. Players can pause demo wagering from
**Play safely**.

| Game | How it plays |
| --- | --- |
| Mines | Set 1–24 mines, reveal gems and cash out. The table shows the current return and the next gem's potential return. |
| Dice | Set a threshold. Four tumbling dice show the exact server roll from 00.00 to 99.99. |
| Plinko | An eight-step drop lands in the server-selected multiplier slot. |
| Limbo | Set a target and compare it with the final multiplier. |
| Coin Flip | Choose heads or tails. |
| European Roulette | Choose red, black or zero. |
| Keno | Choose five numbers and watch ten drawn numbers. |
| Wheel | Spin a twelve-segment wheel with six blank segments. |
| Baccarat | Back Player, Banker or Tie. |

**Verifiable Dice rounds.** Before playing, expand **Pre-wager Dice proof** and
save the commitment for the next roll. Afterwards, **Activity → Dice proof**
compares the saved commitment with the receipt and downloads it for offline
verification. The check runs in `lib/casino/dice-proof.ts`.

**Sportsbook.** By default it offers simulated fixtures. With a football data
provider configured on the backend, it lists real football fixtures (shown in
your local timezone, rolling over daily in UTC) with simulated odds and
stakes. Tickets settle on the provider's regulation-time score. A changed
kickoff or price requires a new selection, and provider score corrections are
shown with the time they were observed. Settled tickets can be downloaded and
checked offline with the [contracts toolkit](https://github.com/Remitpulse/contracts).

## Verify

```sh
npm run lint            # ESLint (Next.js + jsx-a11y rules)
npm run typecheck       # tsc --noEmit
npm test                # Vitest unit tests for lib/ and the API relay
npm run build           # production build
npm run test:e2e:smoke  # Playwright smoke + axe checks, no backend needed
npm run test:e2e        # full Playwright suite, needs a running backend
```

Run `npx playwright install chromium` once before the e2e commands. CI runs
lint, typecheck, unit tests, build and the smoke suite on every pull request.
The [backend deployment instructions](https://github.com/Remitpulse/backend#deploy-both-services)
cover the two-service Compose stack.

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md), [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
and the [Code of Conduct](CODE_OF_CONDUCT.md). Report vulnerabilities as
described in [SECURITY.md](SECURITY.md).

## Related repositories

- [RemitPulse backend](https://github.com/Remitpulse/backend) owns account
  balances, the stroop ledger, settlement and Stellar Testnet transfers.
- [Stellar Testnet treasury toolkit](https://github.com/Remitpulse/contracts)
  verifies native XLM receipts and checks reconciliation records offline.

## License

[MIT](LICENSE)
