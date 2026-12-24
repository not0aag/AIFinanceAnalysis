# Finance AI

Personal finance and analytics dashboard with a zero-config demo, local financial intelligence, and an optional authenticated Postgres backend.

[![CI](https://github.com/not0aag/AIFinanceAnalysis/actions/workflows/ci.yml/badge.svg)](https://github.com/not0aag/AIFinanceAnalysis/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Next.js](https://img.shields.io/badge/Next.js-15-black)](https://nextjs.org)

![Finance AI overview](docs/screenshots/overview.png)

![Finance AI insights](docs/screenshots/insights.png)

## Why it exists

Finance AI turns a ledger into decisions: cash flow, budgets, goals, forecasts, recurring charges, and a health score you can explain. Demo mode works with **no API keys, no database, and no Supabase project**. Authenticated mode adds real sign-in and per-user storage.

## Features

- Seeded 9-month demo with income, rent, groceries, subscriptions, and travel
- IndexedDB demo store with migration from legacy `finance-ai-*` localStorage keys
- Prisma/Postgres storage using integer cents
- Supabase Auth when configured; dashboard and APIs scoped to the signed-in user
- Local analytics fallback: health score, forecasts, anomaly detection, recurring charges
- Optional OpenAI provider with structured parsing and automatic local fallback
- CSV import with column mapping, preview, and duplicate detection
- CSV export and printable PDF report
- Responsive dashboard, command palette, dark/light/system theme

## Architecture

```text
UI (Next.js App Router)
  ├─ Demo adapter → IndexedDB + seeded snapshot
  └─ Server adapter → Prisma / Postgres (per user)
Analytics
  ├─ LocalRulesProvider (always available)
  └─ OpenAIProvider (only when OPENAI_API_KEY is real)
```

## Quick start

```bash
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and choose **Try the demo**. No `.env` file is required.

## Environment

| Variable                        | Required for demo | Purpose                                    |
| ------------------------------- | ----------------- | ------------------------------------------ |
| `DATABASE_URL`                  | No                | Postgres connection for authenticated mode |
| `NEXT_PUBLIC_SUPABASE_URL`      | No                | Supabase project URL                       |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | No                | Supabase anon key                          |
| `OPENAI_API_KEY`                | No                | Enables model-backed chat and insights     |
| `OPENAI_MODEL`                  | No                | Defaults to `gpt-4o-mini`                  |

Copy `.env.example` to `.env.local` only when you want authenticated storage. Placeholder values are treated as unset. Dummy keys are never sent to providers.

## Scripts

| Script                  | Description                      |
| ----------------------- | -------------------------------- |
| `npm run dev`           | Start the development server     |
| `npm run build`         | Generate Prisma client and build |
| `npm run lint`          | ESLint                           |
| `npm run type-check`    | `tsc --noEmit`                   |
| `npm test`              | Unit and API tests               |
| `npm run test:coverage` | Coverage for `src/lib`           |
| `npm run test:e2e`      | Playwright demo flows            |
| `npm run format`        | Prettier                         |

## Testing

```bash
npm test
npm run test:e2e
```

CI runs on `master` and pull requests with lint, type-check, unit tests, a production build with no secrets, and Playwright.

## Project structure

```text
src/app            Pages and API routes
src/components     Dashboard UI
src/lib            Money, analytics, data adapters, AI providers
prisma/schema.prisma
e2e                Playwright specs
```

## Deployment

Deploy to Vercel with the environment variables above. Demo mode is the default until both `DATABASE_URL` and Supabase keys are present. Run `npx prisma migrate deploy` against your database before serving authenticated traffic.

## Roadmap

- Bank-sync connectors
- Shared household ledgers
- Native mobile shell

## Attribution

Originally created by Alen. This showcase rebuild keeps that product direction while replacing fake auth, unscoped APIs, and placeholder credentials.

## License

MIT
