# strataiq-frontend

Vite + React 19 + TypeScript (strict) + Three.js.

## Run

```sh
cp .env.example .env
npm install
npm run dev        # http://localhost:5173
npm run typecheck
```

Routes: `/` builder portal, `/staging/:slug` HITL workbench, `/showcase/:slug` walkable showcase.

## Structure

- `src/types/contracts.ts` zod schemas and inferred types (single source for API contracts)
- `src/api/` typed HTTP client, `ApiError`, one module per resource
- `src/hooks/` data hooks; `src/store/` zustand state; `src/engine/` Three.js code with no React
- `src/components/ui/` reusable primitives; `src/config/env.ts` validates env at startup (the app throws if `.env` is missing)

The frontend consumes only the backend API, `manifest.json` and the `HitlOverridePatch` contract. It does not know or care whether a patch was authored by Gemini CLI, a cloud API, a local model or a human operator; it only shows an "AI Design Draft" badge from `ai_design_audit` and blocks publishing until a human approves it.
