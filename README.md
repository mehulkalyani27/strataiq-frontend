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

## Towers in the UI

The tower store (`store/tower-store.ts`) has two interchangeable backends. **Demo mode** (no backend, or no `VITE_TOWER_ID`) builds a 12-floor tower in the browser with the same manifest builder as the Rust backend (`engine/tower-layout.ts`, checked byte-for-byte against the backend's fixture). **Live mode** (backend healthy and `VITE_TOWER_ID` set, or a tower created in the portal while live) loads `building_manifest.json` and each template manifest, and polls while floors are processing. Set `VITE_TENANT_ID` to a tenant that exists in the database.

- **Portal**: the floor stack lists every floor with its derived elevation and unit codes; "+" adds a floor, the upload panel picks the scope (single floor, typical range, full 3D), floors, label, design vibe, and optionally the overall length for unitless drawings. Floors can be added in any order; the others do not move.
- **Showcase**: floors stack at their true elevations over a site grid; orbit, walk (wall-collider sliding, doorways walkable, spawn per floor), guided tour per floor, and a 2D floorplate fallback. Geometry is built once per template and shared by every floor that uses it. A single uploaded floor is immediately playable.
- **HITL staging**: the alignment adjuster overlays the reference floor as a ghost; drag, type or nudge the offset, or reset to auto. Nudging never re-bakes.

## Spec inspector and WebView preview

In live mode, ready floors show a document button that opens `drawing_spec.md` in a read-only inspector (collapsible sections, copy, download). The Showcase and HITL Staging pages get a Native/WebView toggle: Native loads the generated `scene.glb` (unlit, baked vertex colours) into the tower scene; WebView embeds `walkable_showcase.html` in an `<iframe sandbox="allow-scripts">` and keeps its floor in step with the selector. Demo mode has no generated files, so neither control appears.
