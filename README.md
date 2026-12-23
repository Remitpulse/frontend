<div align="center">
  <h1>⬡ Remitpulse — Frontend</h1>
  <p><strong>Advanced Stellar-powered knowledge vault marketplace</strong></p>
  <p>
    <a href="https://github.com/Remitpulse/frontend/actions"><img src="https://github.com/Remitpulse/frontend/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
    <img src="https://img.shields.io/badge/React-18-61dafb" alt="React 18">
    <img src="https://img.shields.io/badge/TypeScript-5-blue" alt="TypeScript">
    <img src="https://img.shields.io/badge/Stellar-Soroban-7D00FF" alt="Stellar">
    <img src="https://img.shields.io/badge/network-Testnet-blue" alt="Testnet">
    <img src="https://img.shields.io/badge/license-MIT-green" alt="MIT">
  </p>
</div>

---

## Creators

Choose **Become a creator** in the app to register or to enter your API key. The key is kept for the current browser tab only.

## Verified Testnet flow

Open the [live Remitpulse Testnet app](https://remitpulse-testnet.vercel.app/) with Freighter set to **Test Net**. The test published `stellar-fee-reference.txt`, verified the listing, registered it on Soroban with the creator’s Freighter wallet, and bought it with a separate Freighter wallet for **0.05 Testnet USDC**.

| Step | Public evidence |
|---|---|
| Paid AI verification | [Stellar Testnet transaction](https://stellar.expert/explorer/testnet/tx/aa1b1a2e0f9b4f16397bb628b0a580742df62b0aacb4dac8a7b6b3105f043dc5) |
| Freighter-signed resource registration | [Stellar Testnet transaction](https://stellar.expert/explorer/testnet/tx/b976d0cadbaa135501ad23835be680d14622b06b84feea7f71861f22efd417ef) |
| Repeat Freighter purchase after the filename fix | [Payment receipt](https://remitpulse-testnet-api.onrender.com/payments/tolisqayg7utqjylkpviyh3g/receipt) · [Stellar Testnet transaction](https://stellar.expert/explorer/testnet/tx/b58ddd10729457ec80ec1571c77e01fa84a208392c9ae4ddedfabca57acbec4f) |

The purchase settled at Testnet ledger **6370501**. The receipt identifies the resource, buyer, publisher, and amount. The browser saved the file as `stellar-fee-reference.txt`, and its bytes matched the upload. [Backend PR #99](https://github.com/Remitpulse/backend/pull/99) exposes `Content-Disposition` to the allowed frontend origins so the web app can read the original filename.

## Add funds and cash out (Testnet only)

With a wallet connected, **Add funds** and **Cash out** move Testnet USDC through the Stellar Development Foundation's [test anchor](https://testanchor.stellar.org/) using SEP-10 and SEP-24. No real money moves. Remitpulse never holds the funds: the user signs each step in Freighter.

The feature is off unless `VITE_STELLAR_NETWORK` is unset or `testnet`. The code is in `src/lib/ramp.ts`.

## What is Remitpulse?

Remitpulse is a decentralised marketplace where creators publish **paywalled digital resources** — APIs, datasets, documents, and research — secured by **x402 Stellar micropayments** and **Soroban smart contracts**. Buyers pay once (or subscribe) and get on-chain proof of access.

This repo is the **React/Vite web UI**.

## Architecture

```
Browser (React/Vite)
    │  Freighter wallet (Stellar)
    │  x402/fetch — payment over HTTP
    ▼
Remitpulse-backend  (Express + Supabase)
    │  Stellar Horizon RPC
    ▼
Remitpulse-contracts  (Soroban — vault-registry, access-lease, subscription)
```

## Tech stack

| Layer | Choice |
|---|---|
| Framework | React 18 + TypeScript |
| Build | Vite |
| Styling | Tailwind CSS + custom design system (CSS vars) |
| Wallet | Stellar Freighter via `@stellar/freighter-api` |
| Payments | x402 protocol via `@x402/fetch` + `@x402/stellar` |
| i18n | i18next (English + Español included) |
| Testing | Vitest + React Testing Library |
| Error tracking | Sentry |
| Deployment | Vercel (Git integration) |

## Quick start

```bash
# Prerequisites: Node 20+
git clone https://github.com/Remitpulse/frontend
cd frontend
npm install --legacy-peer-deps

# Environment
cp .env.example .env
# Edit .env — set VITE_API_URL to your backend

npm run dev      # http://localhost:5173
npm test        # unit tests
npm run build    # production build → dist/
```

## Docker

```bash
docker build \
  --build-arg VITE_API_URL=https://api.yourdomain.com \
  --build-arg VITE_STELLAR_NETWORK=mainnet \
  -t remitpulse-frontend .

docker run -p 8080:80 remitpulse-frontend
```

## Environment variables

| Variable | Required | Description |
|---|---|---|
| `VITE_API_URL` | ✅ | Backend API base URL |
| `VITE_STELLAR_NETWORK` | ✅ | `testnet` or `mainnet` |
| `VITE_SOROBAN_RPC_URL` | Mainnet only | Stellar RPC provider used when paying. Visible to visitors, so restrict it to your domain |
| `VITE_SITE_URL` | ❌ | Public address of the site. Defaults to the testnet site |
| `VITE_SENTRY_DSN` | ❌ | Sentry DSN for error tracking |

## Workflow

See [CONTRIBUTING.md](./CONTRIBUTING.md). Pull requests to `main` run CI and a dependency scan. Vercel deploys `main`.

## Design system

All design tokens live as CSS custom properties in `src/index.css`.

| Token | Value | Use |
|---|---|---|
| `--rp-bg` | `#0a0d14` | Page background |
| `--rp-surface` | `#111622` | Cards, sidebar |
| `--rp-violet` | `#7c5cfc` | Primary accent |
| `--rp-cyan` | `#22d3ee` | Secondary accent |
| `--font-display` | Sora | Headings, brand |
| `--font-body` | Inter | Body copy |
| `--font-mono` | JetBrains Mono | Addresses, prices |

## Screens

| Tab | Description |
|---|---|
| Catalog | Browse + search + filter all listed resources |
| My Vault | Creator dashboard — manage, price, register your resources |
| Analytics | Revenue charts, access counts, payment history |
| Purchases | All resources you've bought |
| Leaderboard | Top publishers by revenue |
| Agent | AI agent status and live reasoning feed |

## Repo siblings

| Repo | Description |
|---|---|
| [Remitpulse-backend](https://github.com/Remitpulse/backend) | Express API + Supabase |
| [Remitpulse-contracts](https://github.com/Remitpulse/contracts) | Soroban smart contracts |
| [Remitpulse-deploy](https://github.com/Remitpulse/deploy) | Deployment runbook and scripts |

## Attribution and license

This repository builds on [AtriumMind’s frontend](https://github.com/AtriumMind/AtriumMind-frontend). The [Remitpulse import commit](https://github.com/Remitpulse/frontend/commit/8ed42054910cf95d57c1b9be15ae69e560017fef) records the source replacement and rename. Later Remitpulse work includes the hosted Testnet setup, current Freighter wallet connection, creator sign-in, and the browser purchase walkthrough.

This repository is distributed under the [MIT License](./LICENSE), which includes the AtriumMind and Remitpulse copyright notices.
