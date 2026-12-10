# Sign World

Sign World is a child-friendly A–Z learning app that introduces English alphabet letters alongside placeholder Indian Sign Language media.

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

- `artifacts/sign-world/src/App.tsx` — lesson routing and shared app composition
- `artifacts/sign-world/src/pages/home.tsx` — home screen and Learn A–Z entry point
- `artifacts/sign-world/src/pages/learn.tsx` — 26-letter lesson state, progress, and navigation
- `artifacts/sign-world/src/components/` — shared shell and placeholder sign illustration
- `artifacts/sign-world/src/index.css` — visual theme and responsive styling

## Architecture decisions

- The first version is frontend-only because lesson content is static and media will be replaced later.
- Placeholder letter artwork and sign media are intentionally kept local and visibly labeled for easy replacement.
- Wouter handles the two screens: `/` and `/learn`.

## Product

Children can start an A–Z lesson from the home screen, browse all 26 letters, view the current letter and sign placeholder side by side, and move with Previous/Next controls.

## User preferences

- Keep the scope limited to the A–Z learning flow; do not add authentication, databases, teacher features, AI, camera, recognition, or offline functionality unless explicitly requested.

## Gotchas

- The artifact workflow supplies `PORT` and `BASE_PATH`; use the managed `artifacts/sign-world: web` workflow for the preview.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
