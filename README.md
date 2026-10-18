# KATMAN — Perspective Atlas

A small playable perspective puzzle built from scratch with PixiJS v8 and the official `@pixi/3d` beta. Turkish player-facing text lives in `src/shared/i18n.ts`. All geometry and sound are generated locally; no model, image, font or audio downloads are required.

## Run

Use Node.js 24 or newer (the tests use native TypeScript stripping).

```sh
npm ci
npm run dev -- --host 127.0.0.1
npm run build
npm test
```

The beta dependency is installed from the existing local `pixi-3d-0.1.0-beta.2.tgz` archive. Keep the beta package and builds within the beta distribution terms.

## Play

- A/D or Left/Right: move along the islands.
- Space: jump. W/Up also jumps in flat mode.
- P, Tab or the dimension button: smoothly change between a front-facing orthographic view and a 45-degree isometric diorama.
- W/S or Up/Down in 3D: move in depth.
- Drag in 3D: adjust the viewing angle.
- R: restart. The sound button toggles synthesized audio.

Collect six crystals and enter the portal on the gold island. Flat mode merges depth layers for landing and ordinary crystal collection; landing transfers the player to that island's actual depth. The sixth crystal requires depth movement behind the portal. The fourth island is a checkpoint. Falls retain collected crystals. The timer stops at victory; replay resets the run.

## Architecture

- `src/main.ts`: application composition and fixed-step game loop.
- `src/core/game.ts`: dependency-free simulation, level data, collision and progression.
- `src/features/world/index.ts`: shared geometry, PBR materials, lights, shadows and camera transition.
- `src/features/hud/index.ts`: responsive PixiJS 2D HUD and buttons.
- `src/features/audio/index.ts`: gesture-activated Web Audio synthesizer.
- `src/pipelines/controls.ts`: keyboard and pointer input.
- `src/plugins/renderer.ts`: WebGPU preference, WebGL2 support and resolution cap.
- `src/shared/i18n.ts`: player-facing text catalog.

The camera stays orthographic: the flat view is exactly aligned to X/Y, while the angled view reveals real 3D geometry without a projection discontinuity. Simulation runs at 120 Hz with bounded catch-up; rendering follows the display. `?renderer=webgl` selects WebGL explicitly for compatibility checks.

## Verification

`npm run build` type-checks and bundles the application. `npm test` covers projected versus depth-aware landing, a complete playable route including the depth-only crystal, checkpoint recovery, unique collection and victory timer freeze. Visual rendering, audio playback and frame rate must additionally be checked in a GPU-capable browser; automated simulation tests do not prove those properties.

Thanks to Zyie and the PixiJS team for PixiJS and the official 3D beta.
