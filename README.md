# StrataIQ IFC Viewer

Open a single STEP-encoded IFC file locally. Drop it on the page or use **Browse files**. Left drag orbits, right drag pans, and the wheel zooms. Use the floating toolbar to zoom or select **Fit** to reset the camera. **Close** releases the model before opening another.

The interactive building on the dropzone is a procedural Three.js preview, separate from any IFC file. Drag to rotate and tilt, or click/tap to split and reassemble its floors. With keyboard focus, use the left/right arrows and Enter or Space. Dragging a file over the page temporarily separates the storeys. The preview stops on file open, pauses in hidden tabs and respects reduced motion.

## Model hierarchy

Use the panel button beside the filename to open or collapse the model tree. On wide screens the tree opens automatically. Expand storeys, rooms and assemblies, or search rendered elements by name, IFC class or Express ID. The tree uses the IFC containment, aggregation and nesting relationships. Building and storey counts include all rendered descendants. When some are hidden, the count shows visible elements over total elements. Other branch counts indicate direct children.

Select an element in the tree or on the model to highlight it in both views. The open tree expands and scrolls to the active element. On smaller screens it closes after selection to keep the model visible. Ctrl/⌘ selection works across both views. Hidden rows stay disabled until their geometry is visible again.

Click a building or storey name to select its visible elements, including those in rooms and assemblies. The arrow beside the name expands or collapses the branch. Search also supports building and storey names. Hide, Isolate and Zoom to then apply to the whole floor or building. Ctrl/⌘ adds or removes a floor. Only visible elements are selected. After isolating a floor, use **Restore all** before selecting another. Elements placed directly on the building or site belong to no floor.

## Inspecting elements

Click or tap a visible surface to highlight the whole IFC element. The properties panel opens on the right, or below the model on phones. Expand or collapse individual sections and filter by group, property name or value. **Type** marks inherited data. The inspector shows populated attributes, property sets, quantities, material layers, classifications and spatial context when present. References to placement and geometry are shown by IFC class and Express ID.

Collapse the panel to keep the highlight while viewing more of the model. Click another element to switch, or click empty space, press Escape or use **Clear selection** to deselect. Escape clears an active filter first. Orbit and pan gestures do not change selection. Reference lines are visual guides and do not intercept picks.

Hold **Ctrl** or **⌘** and click to add or remove elements. A plain click replaces the selection. The sidebar shows the selection count and lets you choose an Express ID to inspect its properties. Hide, Isolate and Zoom to apply to the entire group.

### Visibility and camera controls

- **Hide** removes the selected element and its reference lines from view. Click through to select the elements behind it. The last visible element stays available, except when hiding a whole floor or building.
- **Isolate** shows only the selection. Press it again to return to the previous visibility state, including earlier hides.
- **Zoom to** centers the orbit on the selected element and frames all its parts at the current angle. **Fit** resets the camera to show all currently visible elements.
- **Restore all** in the upper left clears hides and isolation, even after deselection. It preserves the current camera position. Use **Fit** afterward for an overview.

These actions affect the active view only. Closing the model clears all visibility changes.

## Build order

**Build order** plays a suggested sequence inferred from the model. Each step places its elements together in orange. Play, step or drag the slider. **Review supports** lists flagged elements and jumps to their stages. Missing links can go undetected, so check the entire sequence before using it for planning. Close the player to show the whole model again.

Each step shows its lowest element confidence. The scale runs from 0 (unsupported) through 1 (weak) and 2 (provisional) to 3 (consistent with available evidence). These are qualitative grades. Review inferred brackets, panel fixings and suspension before relying on the sequence.

The order comes from the Rust service in `../strataiq-backend`, so start it with `cargo run --release`. The viewer sends it each element's ID, class, storey, shape, position and load-bearing flag, and which wall each door or window sits in. The packet also includes relationship IDs, connection endpoints and material classifications when available. It never sends names or the file. Next forwards `/api` to `127.0.0.1:4000`.

## Time estimate

There is no screen for this yet. With the backend running and its labour file filled in, this writes a spreadsheet of activities, workers, waiting and days for each model:

```sh
WORKERS=10 npm run worksheet -- <output folder> <model.ifc>...
```

`npm run check:models -- <folder of models> <saved results.json>` estimates every model and reports anything that changed since the results were saved. Add `--update` to accept the changes. Set `BACKEND_URL` if the backend isn't at `http://127.0.0.1:4000`.

Quantities come from the shapes, because stored quantities can be wrong.

## Development

Use Node 22.18+ and npm. Run `npm ci` then `npm run dev`. Open http://localhost:3000. No environment variables, storage or API keys are required. Only **Build order** needs the Rust service.

The Next.js client loads Three.js on demand and sends the selected File to a dedicated Web-IFC worker. The worker sends transferable geometry batches back to the renderer. Files are never uploaded or persisted. The test fixture `public/sample-building.ifc` derives from the StrataIQ IFC4 fixture at backend revision 82fd6ad, with surface styles added.

After the geometry worker exits, the first selection starts a separate Web-IFC worker that reads the original local file and indexes relationships. Subsequent selections send just an Express ID. Closing the model releases both the scene resources and the inspector worker. A failed property read leaves the model usable.

The dev and build scripts bundle the worker with esbuild and copy the matching single-thread WASM binary to public/wasm under the pinned web-ifc version. After editing worker code, rerun `npm run prepare:viewer` and reopen the file. Deploy the generated public assets with the build. Serve the application at the site root.

## Verification

- `npm run typecheck` checks strict TypeScript.
- `npm run build` exports the site to `out/`. The backend serves it in the packaged app.
- `npm test` checks the measuring code and the shape packets, then the viewer. Browser tests need local Google Chrome and a running viewer with the Rust /api/plan endpoint. Set IFC_ARCHITECTURE and IFC_OFFICE to local IFC paths to exercise additional models in the playback test. Set VIEWER_URL if the origin differs from http://127.0.0.1:3000. The Playwright test uses a temporary browser profile. Set SCREEN_DIR to save screenshots.

## IFC geometry

Use the **Reference lines** toolbar button to inspect axes and footprints through the solid model. The worker triangulates bodies and reads curve representations in a second pass. The overlay is off initially and does not change the camera bounds or physical element count. Empty extrusions on multi-part hosts with opening cuts are reported separately. An empty result does not justify drawing an uncut solid.

For the two IFC2X3 regression files, set `IFC_ARCHITECTURE` and `IFC_OFFICE` to their local paths before running `npm test`. The optional checks exercise the solid view, curve overlay, picking, property values, hiding, isolation, camera framing and pixel comparisons after restoring visibility for both models. The standard tests always include a wall with separate axis and body representations.

## Limits

Requires WebGL 2. The provisional 50 MiB input, 256 MiB extracted-buffer and 100,000 placement limits are guardrails. Device memory or GPU resources may run out earlier. The preview omits space volumes and opening cutters. The reference layer supports Web-IFC line strips in Axis and FootPrint representations with supported SI length units. Arbitrary annotations and point clouds are outside its scope. It does not validate IFC conformance. Reloading clears the session.

## Interface conventions

Use lime for primary actions and model status, cyan for secondary controls and focus. Keep accents out of the IFC materials. The shared theme in `src/app/globals.css` defines neutral surfaces, text contrast, spacing, typography, motion and control states. Use `.btn` with `.primary`, `.secondary` or `.icon` for controls and `.panel` for floating surfaces. Geist is served locally. Honor reduced-motion preferences and keep UI animation outside the Three.js render loop.

On smaller screens actions stack. The camera toolbar moves to the side in short landscape views. The indeterminate loading bar accompanies real processing stages and throttled geometry counts because the total work is unknown.
