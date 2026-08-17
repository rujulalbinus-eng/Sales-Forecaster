# SalesPredict AI

SalesPredict AI is a professional sales forecasting and analytics workspace for exploring historical sales, comparing forecasting models, and generating explainable predictions.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `artifacts/salespredict-ai/src/App.tsx` — primary routed frontend experience, demo data, API hook wiring, exports, and page interactions
- `artifacts/salespredict-ai/src/index.css` — shared theme tokens, typography, responsive layout helpers, and motion
- `lib/api-spec/openapi.yaml` — source of truth for dataset upload, sales summary, forecasting, model performance, and forecast results contracts
- `artifacts/api-server/src/routes/sales.ts` — demo-ready REST responses and validation layer for the sales API
- `lib/api-client-react/src/generated/` and `lib/api-zod/src/generated/` — generated typed client and validation schemas

## Architecture decisions

- The frontend uses generated API hooks with graceful Demo Mode fallbacks so the product remains demonstrable before a Python ML service is connected.
- The API contract accepts CSV content as UTF-8 text in JSON to keep generated browser/server types portable; a future upload adapter can convert multipart files at the edge.
- Forecast responses use a model-agnostic point + confidence-bound shape so FastAPI/Flask models can replace the demo implementation without changing the UI contract.

## Product

- Overview dashboard with KPI cards, historical-vs-forecast trajectory, trend ranges, and generated business signals
- Analytics, forecasting controls, dataset upload/preview, model comparison, reports, settings, and mock auth routes
- CSV and forecast export actions plus light/dusk theme controls

## User preferences

No additional preferences recorded.

## Gotchas

- Run `pnpm --filter @workspace/api-spec run codegen` after changing `lib/api-spec/openapi.yaml`.
- The frontend and API are separate managed services; restart both workflows after changing their run commands or build setup.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
