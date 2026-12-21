# Contributing to Remitpulse Frontend

## Setup

```bash
npm install --legacy-peer-deps
cp .env.example .env   # fill in values
npm run dev
```

## Branch strategy

| Branch | Purpose |
|--------|---------|
| `main` | Production — auto-deploys to Vercel |
| `feat/*` | Feature branches |
| `fix/*`  | Bug fix branches |

## Workflow

1. Branch from `main`: `git checkout -b feat/your-feature main`
2. Write code + tests
3. `npm test` must pass
4. `npx tsc --noEmit` must pass
5. Open PR → `main`

## Commit format (Conventional Commits)

```
feat: add subscription plan UI
fix: wallet disconnect race condition
docs: update README setup steps
refactor: extract ResourceCard component
chore: bump soroban-sdk to 21.1
```

## Design tokens

All colours and spacing live in `src/index.css` as CSS custom properties.
Never hardcode hex values in components — use `var(--rp-*)`.
