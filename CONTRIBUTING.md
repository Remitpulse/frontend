# Contributing to the RemitPulse frontend

Thanks for helping. This is the Next.js interface for the RemitPulse Stellar
**Testnet** wallet and ledger. Nothing here touches Mainnet or real money, and
contributions must keep it that way.

By taking part you agree to follow the [Code of Conduct](CODE_OF_CONDUCT.md).
Report security problems privately as described in [SECURITY.md](SECURITY.md),
not in a public issue.

New to the codebase? Start with [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## 1. Set up Node 24

The project requires **Node.js 24** (pinned in `.nvmrc`, enforced by
`engines` in `package.json`).

```sh
nvm install   # reads .nvmrc
nvm use
node -v       # v24.x
```

Then install dependencies from the lockfile:

```sh
npm ci
```

Use `npm ci` rather than `npm install` unless you are deliberately changing
dependencies. If you do add or upgrade a package, commit the updated
`package-lock.json` in the same PR and explain why.

## 2. Run against a local backend

The UI talks to the [RemitPulse backend](https://github.com/Remitpulse/backend)
through the same-origin relay at `/api/casino`. Run both side by side:

```sh
# terminal 1: backend on 127.0.0.1:4010
git clone https://github.com/Remitpulse/backend.git
cd backend
nvm use
npm ci
npm start

# terminal 2: this repo on http://localhost:3000
npm run dev
```

The relay targets `http://127.0.0.1:4010` by default. To point it elsewhere,
create `.env.local` (git-ignored) from `.env.example`:

```sh
cp .env.example .env.local
# CASINO_BACKEND_URL=http://127.0.0.1:4010
```

Useful backend settings (set them in the **backend's** `.env`):

| Backend variable | Why you might set it |
| --- | --- |
| `CASINO_TESTNET_TREASURY_SECRET` | Enables real Testnet deposits and withdrawals. Use a throwaway, Friendbot-funded **Testnet** key only. |
| `CASINO_ADMIN_TOKEN` | Lets you sign in to `/operator` locally. |
| `CASINO_PUBLIC_ORIGIN` | Must match the frontend origin exactly for passkeys (for example `http://localhost:3000`). |

Without a backend the app still loads and shows "Service unavailable", which
is enough for most styling work and for the smoke tests.

## 3. Set up Freighter on Testnet

Wallet flows need the Freighter browser extension in a desktop browser.

1. Install Freighter from <https://www.freighter.app/> and create or import a
   **test-only** account. Never use an account that holds Mainnet funds.
2. In Freighter, switch the network selector to **Testnet**.
3. Fund the account with Friendbot (Freighter offers a "Fund with Friendbot"
   button on Testnet).
4. Open `http://localhost:3000`, choose **Wallet → Connect Freighter** and
   approve the connection. The app refuses to sign if Freighter is on any
   network other than Testnet (`Test SDF Network ; September 2015`).
5. Deposits and withdrawals also need a funded treasury on the backend (see
   above). Without one, the wallet shows that transfers need a configured
   treasury.

Passkeys need a secure context: `localhost` qualifies, but a LAN IP does not.

## 4. Check your work

Run the same checks as CI before opening a PR:

| Command | What it does |
| --- | --- |
| `npm run lint` | ESLint with the Next.js, TypeScript and jsx-a11y rules |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Vitest unit tests (`lib/**/*.test.ts`, `app/**/*.test.ts`) |
| `npm run test:watch` | Vitest in watch mode while you work |
| `npm run build` | Production build |
| `npm run test:e2e:smoke` | Playwright smoke and axe accessibility tests. Stubs the backend, so none is needed. |
| `npm run test:e2e` | Full Playwright suite. Needs the backend running. |
| `npm run format` | Prettier (CI does not enforce it yet, but please run it on files you touch) |

Before the first e2e run, install the browser once:

```sh
npx playwright install chromium
```

The e2e commands run against a production build (`npm run start`), so run
`npm run build` first. CI runs lint, typecheck, unit tests, build and the smoke
suite on every pull request.

### Writing tests

- Put pure logic in `lib/` and cover it with a colocated `*.test.ts`.
  Balances are `bigint` stroops (1 XLM = 10,000,000 stroops). Test edge cases
  around seven decimal places.
- For UI flows, add a Playwright spec in `e2e/`. Tag it `@smoke` only if it
  stubs `/api/casino` and needs no backend.
- Prefer role- and label-based locators (`getByRole`, `getByLabel`). If a
  locator is hard to write, the control probably needs a better accessible
  name.

## 5. Open a pull request

1. Branch from `main` (`feat/…`, `fix/…`, `docs/…`, `test/…`, `chore/…`).
2. Keep each PR focused on one change. Write commits in the imperative mood,
   for example `fix(wallet): reject amounts above the credited balance`.
3. Link the issue in the PR description with a closing keyword so it closes
   when the PR merges:

   ```text
   Closes #42
   ```

   Use one `Closes #N` line per issue. If the PR only partly addresses an
   issue, write `Refs #N` instead so the issue stays open.
4. Fill in the [pull request template](.github/PULL_REQUEST_TEMPLATE.md).

### PR checklist

- [ ] `npm run lint`, `npm run typecheck`, `npm test` and `npm run build` pass.
- [ ] New logic in `lib/` has unit tests. UI changes have, or keep passing, e2e coverage.
- [ ] UI changes include before/after screenshots and work with keyboard only.
- [ ] Every new control has a visible label or an accessible name that includes its visible text.
- [ ] Balances stay labelled as **demo**, **credited Testnet** or **wallet**, and are never mixed.
- [ ] Nothing connects to Stellar Mainnet or implies real-money value.
- [ ] No secrets, `.env*` files, Testnet secret keys or `.casino-data/` databases are committed.
- [ ] No leftover `console.log`, commented-out code or `test.only`.
- [ ] Docs (README, ARCHITECTURE) are updated if behaviour or setup changed.
- [ ] The PR description links its issue with `Closes #N`.

## Ground rules for wallet code

- Check the network passphrase and the active address **immediately before**
  every `signTransaction` call. Never trust a value cached in state.
- Do arithmetic on stroops as `bigint` using `lib/casino/money.ts`. Never use
  floating point for XLM amounts.
- Validate transaction hashes with `isTransactionHash` before putting them in
  URLs or backend paths.
- Treat `/api/casino` as the only way to reach the backend. Do not add other
  outbound hosts without also updating the CSP in `lib/csp.ts`.
