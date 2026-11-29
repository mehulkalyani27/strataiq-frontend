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

## Design system

A light, architectural "atelier" look rather than dark-mode SaaS: warm limestone and travertine neutrals, ink text, a single brass accent, patina green for availability. Newsreader (display serif) is paired with Hanken Grotesk (UI) and IBM Plex Mono (numerals, eyebrows); IBM Plex Sans Arabic takes over when the language is `AR` and the layout flips to RTL through logical `start`/`end` utilities. Tokens live in `src/index.css` (`@theme`).

The 3D viewport is the hero on staging and showcase: floating frosted-glass HUD panels, a bottom navigation dock, staggered rise-in motion (disabled under `prefers-reduced-motion`). The default scene is a procedural modernist pavilion (`components/viewer/pavilion-scene.tsx`) driven by the same `HitlOverridePatch` state as the inspector: finishes, sun elevation, colour temperature and exposure update live. `shadows` stays off (lighting is meant to be baked), with a single contact-shadow pass.

Demo mode: when the backend `/health` check fails, the nav shows "Demo mode" and the portal, staging and showcase run on `src/data/demo-residence.ts`. "Load Demo Residence" simulates the 5-stage pipeline. Viewing modes: orbit, walk (click the ground or WASD, drag to look; slides out of the building footprint), guided tour (waypoints from the patch) and a 2D floorplate fallback that is also used if the WebGL context is lost.

The staging inspector also shows the multi-persona design summary (per-persona score, guardrail self-corrections, critic score), a data-lineage SHA-256 badge and a link to the MLflow run (`VITE_MLFLOW_BASE_URL`, default `http://localhost:5000`). These come from `ai_design_audit` in the patch contract; the human approval gate still controls publishing.

Bundle and manifest URLs come from `VITE_CDN_BASE_URL`, which now points at the backend's local storage route (`http://localhost:8080/storage`); swap it for a CDN origin when a cloud storage provider exists.
