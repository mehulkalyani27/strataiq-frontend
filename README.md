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
- `src/hooks/` data hooks; `src/store/` zustand state; `src/engine/` Three.js code with no React (geometry caches and GPU resources are disposed explicitly)
- `src/components/ui/` reusable primitives; `src/config/env.ts` validates env at startup (the app throws if `.env` is missing)

The frontend consumes only the backend API, `manifest.json` and the `HitlOverridePatch` contract. It does not know or care whether a patch was authored by Claude CLI, a cloud API, a local model or a human operator; it only shows an "AI Design Draft" badge from `ai_design_audit` and blocks publishing until a human approves it.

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

The tower id comes from `localStorage["strataiq.towerId"]` or `VITE_TOWER_ID`. With neither, the portal shows "Create your first tower" and staging/showcase point back to the portal. The Plan (floorplate) view is an explicit camera mode rendered from the template manifest; it is never selected automatically after a failure. Viewing modes: orbit, walk (click the ground or WASD, drag to look; slides along wall colliders), guided tour (stops from the template manifest) and plan.

The staging inspector also shows the multi-persona design summary (per-persona score, guardrail self-corrections, critic score), a data-lineage SHA-256 badge and a link to the MLflow run (`VITE_MLFLOW_BASE_URL`, default `http://localhost:5000`). These come from `ai_design_audit` in the patch contract; the human approval gate still controls publishing.

Bundle and manifest URLs come from `VITE_CDN_BASE_URL`, which now points at the backend's local storage route (`http://localhost:8080/storage`); swap it for a CDN origin when a cloud storage provider exists.

## Towers in the UI

The tower store (`store/tower-store.ts`) loads `building_manifest.json`, every READY template manifest and the inventory units from the backend, and polls while floors are processing. Set `VITE_TENANT_ID` to a tenant that exists in the database. Status is one of `loading`, `no-tower`, `ready` or `error`, and `error` carries the original `ApiError`/contract error for display.

- **Portal**: the floor stack lists every floor with its derived elevation and unit codes; "+" adds a floor, the upload panel picks the scope (single floor, typical range, full 3D), floors, label, design vibe, and optionally the overall length for unitless drawings. Floors can be added in any order; the others do not move.
- **Showcase**: floors stack at their true elevations over a site grid; orbit, walk (wall-collider sliding, doorways walkable, spawn per floor), guided tour per floor, and an explicit 2D floorplate mode. Geometry is built once per template and shared by every floor that uses it. A single uploaded floor is immediately playable.
- **HITL staging**: the alignment adjuster overlays the reference floor as a ghost; drag, type or nudge the offset, or reset to auto. Nudging never re-runs the studio.

## Spec inspector and WebView preview

Ready floors show a document button that opens `drawing_spec.md` in a read-only inspector (collapsible sections, copy, download). The Showcase and HITL Staging pages get a Native/WebView toggle: Native loads the generated `scene.glb` into the tower scene; WebView embeds `walkable_showcase.html` in an `<iframe sandbox="allow-scripts">` and keeps its floor in step with the selector. Neither control appears for a template that has not produced those files.

## Portal design

The portal is pure white with animated type: each heading run keeps its own solid colour, and each area has its own hue (azure for the drawing, cyan for configuration, violet and amber for accents), with no gradients. Its hero is a live React Three Fiber scene (`components/portal/hero-render.tsx`: a parametric glass tower that builds, twists and is swept by an amber scan band); if WebGL is unavailable it shows an error panel instead. The first screen is only the hero and the drawing drop zone (`.dxf`/`.dwg`). The configuration panel (Tower, Building, Floor, style and scale) stays hidden until you press **Configure** or choose a file; one submit then creates the tower when needed and uploads. A chat panel for describing the showcase's purpose and styling is planned but not built.

## Navigation motion

`components/layout/nav-bar.tsx` is a white capsule with no dependency beyond React and CSS. The brand is an SVG isometric prism that draws itself as wireframe and fills in solid on hover (an SVG on purpose, so the page keeps a single WebGL context for the hero and the viewers). A rail on the bottom hairline springs to the active route and takes that route's colour (azure home, violet staging, amber showcase); a scan line sweeps the hairline on every route change; tabs show elevation tick markers and roll their letters on hover; tabs have a small magnetic pull. Everything animates `transform` and `opacity` only, pointer effects write CSS variables outside React, and `prefers-reduced-motion` turns the scan, rolls, springs and magnetism off.

