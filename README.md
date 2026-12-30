# strataiq-frontend

Vite + React 19 + TypeScript (strict) + Three.js.

## Run

```sh
cp .env.example .env
npm install
npm run dev        # http://localhost:5173
npm run typecheck
npm test           # node:test + esbuild, no extra dependencies
npm run build
```

Routes: `/` one-step portal, `/staging/:slug` HITL workbench, `/showcase/:slug` walkable showcase.

## Structure

- `src/types/contracts.ts` zod schemas and inferred types (single source for API contracts)
- `src/api/` typed HTTP client, `ApiError`, one module per resource
- `src/hooks/` data hooks; `src/store/` zustand state; `src/engine/` Three.js code with no React (geometry caches and GPU resources are disposed explicitly)
- `src/components/ui/` reusable primitives; `src/config/env.ts` validates env at startup (the app throws if `.env` is missing)

The frontend consumes only the backend API, the building and template manifests and the `HitlOverridePatch` contract. It does not know or care whether a patch was authored by Claude CLI, a cloud API, a local model or a human operator; it only shows an "AI Design Draft" badge from `ai_design_audit` and blocks publishing until a human approves it.

## Design system

A light, architectural "atelier" look rather than dark-mode SaaS: warm limestone and travertine neutrals, ink text, a single brass accent, patina green for availability. Newsreader (display serif) is paired with Hanken Grotesk (UI) and IBM Plex Mono (numerals, eyebrows); IBM Plex Sans Arabic takes over when the language is `AR` and the layout flips to RTL through logical `start`/`end` utilities. Tokens live in `src/index.css` (`@theme`).

The 3D viewport is the hero on staging and showcase: floating frosted-glass HUD panels, a bottom navigation dock, staggered rise-in motion (disabled under `prefers-reduced-motion`). The scene renders the generated `scene.glb` with its own PBR materials, lit in real time from the studio's resolved `lighting` block in the template manifest (`SceneLighting`: ACES tone mapping, environment, hemisphere fill, one shadow-casting sun, room lights while walking) and responds to the `HitlOverridePatch` state of the inspector: sun elevation, colour temperature, exposure and the lighting moods re-derive the lighting live (`engine/lighting.ts` mirrors the studio's formula; `npm run check:lighting` verifies the match against shared vectors). Walk mode adds a GTAO ambient-occlusion pass that turns itself off, with a visible note, on software rendering, touch devices or a low frame rate.

## Live-only operation and explicit errors

The app only talks to the backend; there is no demo mode, no seeded data and no automatic fallback view. Anything that cannot be loaded is shown as an error panel (`components/ui/error-panel.tsx`) with the exact reason:

- Backend unreachable: a banner under the nav names the `/health` URL and the network or HTTP error (polled every 8 s).
- API failure: request URL, HTTP status (or "no response"), and the server `code`/`message` from the error envelope (`ApiError`).
- Template manifest fetch failure: manifest URL plus the underlying HTTP or contract error.
- Contract validation failure: URL and every zod issue (`path: message`).
- `scene.glb` load failure: model URL and loader error. A READY floor whose template has no `scene_glb` asset shows "Model not generated" naming the missing asset, templates and floors; nothing is drawn in its place.
- WebGL: context creation failure (probe result) or `webglcontextlost` (event status message), with a Retry that remounts the canvas.
- Inventory failure: shown inside the residences drawer; units without an inventory record say so instead of inventing a status.

The building id comes from `localStorage["strataiq.towerId"]` (the last file built in the portal) or `VITE_TOWER_ID`. With neither, staging and showcase point back to the portal. The Plan (floorplate) view is an explicit camera mode rendered from the template manifest; it is never selected automatically after a failure. Viewing modes: orbit, walk (click the ground or WASD, drag to look; slides along wall colliders), guided tour (stops from the template manifest) and plan.

The staging inspector also shows the multi-persona design summary (per-persona score, guardrail self-corrections, critic score), a data-lineage SHA-256 badge and a link to the MLflow run (`VITE_MLFLOW_BASE_URL`, default `http://localhost:5000`). These come from `ai_design_audit` in the patch contract; the human approval gate still controls publishing.

Bundle and manifest URLs come from `VITE_CDN_BASE_URL`, which now points at the backend's local storage route (`http://localhost:8080/storage`); swap it for a CDN origin when a cloud storage provider exists.

## One-step flow

`components/portal/showcase-launcher.tsx` is the whole portal: drop or pick one `.ifc`, `.dwg` or `.dxf` and it builds; there is no tower, floor, scope, style or scale input anywhere.

1. `lib/source-format.ts` checks the file in the browser (magic bytes and header/trailer, the same rules as the backend and studio): `.obj`/`.fbx`/`.stl`/`.blend`, spoofed extensions, truncated STEP files, unsupported `FILE_SCHEMA`s and pre-2000 DWG fail immediately with `SOURCE_VALIDATION_FAILED` and nothing is uploaded.
2. `towersApi.createShowcase(file)` posts the file alone to `POST /api/v1/showcases`; a backend `422` keeps its code and message.
3. The store (`store/tower-store.ts`, action `buildShowcase`) remembers the building id and polls the building manifest while the pipeline runs; a FAILED template shows the studio's exact reason.
4. When READY, **Walk the building** opens `walkable_showcase.html` in a new tab with one tap (served with `Content-Security-Policy: sandbox allow-scripts`); the native viewer and `drawing_spec.md` are secondary links.

The native showcase renders one slot per floor at its derived elevation; each slot shows its own storey of the template (`template.levels[]`, GLB node `level.glb_node`), so multi-storey IFC buildings stack correctly. Tests: `scripts/source-format.test.mjs` (accept, reject and spoof cases) and `scripts/one-tap-flow.test.mjs` (upload carries only the file, polling to READY, walkable URL, 422 and FAILED propagation).

## Engineering & Material Schedule

The showcase has an **Engineering & Material Schedule** button (bottom-left) that opens a drawer (`components/showcase/qto-drawer.tsx`) with the deterministic quantity take-off from `GET /api/v1/projects/{id}/qto` (`api/qto-api.ts`, `store/qto-store.ts`, contract `qtoScheduleSchema`): classified element counts, totals, an element table with expandable layers and material items, the aggregated bill of quantities, assumptions, warnings and failed checks, and the rule table id, version and sha256. A 404 shows "No quantity schedule for this build — rebuild the project"; any other failure or a payload that breaks the contract shows the error panel. Test: `scripts/qto-contract.test.mjs`.

## Spec inspector and WebView preview

A ready building shows a link that opens `drawing_spec.md` in a read-only inspector (collapsible sections, copy, download). The Showcase and HITL Staging pages get a Native/WebView toggle: Native loads the generated `scene.glb` into the tower scene; WebView embeds `walkable_showcase.html` in an `<iframe sandbox="allow-scripts">` and keeps its floor in step with the selector. Neither control appears for a template that has not produced those files.

## Portal design

The portal is pure white with animated type: each heading run keeps its own solid colour, and each area has its own hue (azure for the drop zone, violet and amber for accents), with no gradients. Its hero is a live React Three Fiber scene (`components/portal/hero-render.tsx`: a parametric glass tower that builds, twists and is swept by an amber scan band); if WebGL is unavailable it shows an error panel instead. The first screen is only the hero and the drop zone (`.ifc`/`.dwg`/`.dxf`); there is no configuration panel.

## Navigation motion

`components/layout/nav-bar.tsx` is a white capsule with no dependency beyond React and CSS. The brand is an SVG isometric prism that draws itself as wireframe and fills in solid on hover (an SVG on purpose, so the page keeps a single WebGL context for the hero and the viewers). A rail on the bottom hairline springs to the active route and takes that route's colour (azure home, violet staging, amber showcase); a scan line sweeps the hairline on every route change; tabs show elevation tick markers and roll their letters on hover; tabs have a small magnetic pull. Everything animates `transform` and `opacity` only, pointer effects write CSS variables outside React, and `prefers-reduced-motion` turns the scan, rolls, springs and magnetism off.

