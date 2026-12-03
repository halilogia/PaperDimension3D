# Tasks — PAPER DIMENSION 3D

Single task ledger. Statuses: `[x]` done, `[ ]` open, `[/]` in progress.
Every completed item is verifiable in `src/`, `tests/` or the repo history.

## Definition of Done (applies to every task)

- [ ] `npm test` passes (13 cases, including the bot playthrough).
- [ ] `npm run build` passes (`tsc --noEmit && vite build`).
- [ ] `src/core/` still imports nothing from `pixi.js`, `@pixi/3d` or the DOM.
- [ ] Docs updated if architecture, tokens or commands changed.

## ✅ Completed — v1.0 MVP & Tech Showcase

### Foundation
- [x] Vite + TypeScript project (`type: module`, TS 5.9, Vite latest).
- [x] PixiJS v8 `Application` bootstrap with `resizeTo: window`, resolution capped at
      `min(devicePixelRatio, 2)`.
- [x] WebGPU preference with `?renderer=webgl` fallback.
- [x] `@pixi/3d` `0.1.0-beta.2` wired through the local tarball dependency.
- [x] Fixed-step loop: `STEP = 1/120`, accumulator, `MAX_FRAME = 0.1`.

### Simulation (pure core)
- [x] `level.ts`: 15 platforms (blocks, ramps, moving lift), 33 coins, 5 crystals,
      6 enemies, 3 checkpoints, decor, portal, kill plane.
- [x] `game.ts`: gravity, acceleration, per-axis AABB collision, step-up, ramp surfaces.
- [x] Jump feel: coyote time, jump buffer, variable height, land event threshold.
- [x] Health, invulnerability window, fall respawn, game over, continue, restart.
- [x] Pickups (coin `+10`, crystal `+100`), stomp (`+50`), portal bonus
      (`500 + hearts * 100`).
- [x] Moving platform carries its rider via `platformOffset`.
- [x] `camera.ts`: orbit rig, clamping, offset math, camera-relative movement, damped step.

### Presentation
- [x] `World`: `View3D` + `Mesh3D` blocks, ramps, pillars, mountains, portal torus, stars.
- [x] Lighting: directional key light with shadows, ambient, cyan/pink neon point lights,
      per-crystal lights, linear fog, gradient sky.
- [x] Procedural paper-cutout textures with white edges on upright plane cards.
- [x] Card animation: camera yaw, run wobble, jump stretch, land squash, turn flip.
- [x] Blob shadows following `groundHeightBelow`.
- [x] HUD: hearts, score, coins, crystals, FPS, active renderer, toasts, sound/lights chips.
- [x] Procedural Web Audio chiptune SFX and looping arpeggio; unlock on first gesture.
- [x] Neon light toggle (`L`) preserving readability.

### Quality & Delivery
- [x] 13 headless tests: 8 gameplay, 3 camera, 2 level.
- [x] Greedy bot collects all 5 crystals and reaches the portal.
- [x] Level consistency test: unique ids, every entity above a supporting surface.
- [x] GitHub Actions Pages deploy: `npm ci` → `npm test` → `npm run build` → `dist`.
- [x] Core docs scaffold: README, ARCHITECTURE, ROADMAP, CHANGELOG, SKILLS, DESIGN, LICENSE.
- [x] Root `KNOWLEDGE.md`, `TASKS.md`, `AGENTS.md` added for Core Docs compliance.

## 🚧 Current Sprint — v1.1 Gameplay Polish & Asset Variety

- [/] Additional level layouts and vertical climbing mechanics.
  - [ ] Second level module with cloud islands and rotating hazards.
  - [ ] Data-driven level selection instead of the single `LEVEL` export.
- [ ] Mobile touch controls and on-screen virtual joypad.
  - [ ] Touch axis input feeding the existing `Input` contract.
  - [ ] HUD chips sized for touch targets; pointer drag still orbits.
- [ ] Sound settings persistence via LocalStorage.
  - [ ] Store mute flag; restore before the first `Chiptune.play`.
- [ ] Shadow map quality selector (Low / High / Off) for low-end hardware.
  - [ ] Expose quality in the HUD; keep 60 fps on integrated GPUs.

## ⏳ Backlog — v2.0 Expanded Universe

- [ ] GLTF / GLB loader for hybrid paper + full-3D meshes.
- [ ] Particle systems: jump dust, crystal sparkle, portal vortex.
- [ ] JSON-driven stage editor for community levels.
- [ ] Additional enemy archetypes beyond slime and spike.
- [ ] Camera collision so terrain never occludes the player.
- [ ] Run timer and per-level score summary on the win overlay.
- [ ] Accessibility pass: remappable keys, reduced motion, colorblind-safe state cues.

## 🔬 Engineering Backlog (not player-facing)

- [ ] Split `src/features/world/index.ts` (scene graph + animation + lighting) into
      focused modules; keep each file under the anti-bloat limit.
- [ ] Add a test asserting `src/core/` has zero renderer/DOM imports.
- [ ] Snapshot test for `LEVEL` bounds so a bad edit cannot strand the bot.
- [ ] Measure and document the first-load bundle size after each release.
- [ ] Add `npm run test:coverage` using Node's built-in coverage flags.

## 📌 Release Gate Checklist

- [ ] `npm ci` on a clean Node 24 environment.
- [ ] `npm test` green, bot wins without a stuck timeout.
- [ ] `npm run build` green; `dist/` loads over HTTP.
- [ ] Manual smoke: WebGPU default, `?renderer=webgl`, `L` lights off, `M` mute, `R` restart.
- [ ] `CHANGELOG.md` Unreleased section moved to the new version.
- [ ] `README.md`, `ARCHITECTURE.md`, `KNOWLEDGE.md` consistent with the code.
