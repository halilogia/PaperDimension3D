# Knowledge Base — PAPER DIMENSION 3D

Durable engineering memory for the paper-cutout diorama platformer. Session-level notes live in
`brain/knowledge.md`; this file holds the decisions that must survive every sprint.

## Architectural decisions

### ADR-01 · Pure core simulation
**Context:** Rendering-bound game logic cannot be regression-tested cheaply.
**Decision:** `src/core/` (`game.ts`, `level.ts`, `camera.ts`) has zero DOM, canvas or GPU imports.
**Consequence:** The whole game, including a full bot playthrough, runs headless in `npm test` in ~250ms.

### ADR-02 · Billboarded paper cutouts
**Context:** Rigged 3D characters demand an asset pipeline the project does not have.
**Decision:** Draw characters on a 256px canvas once (fat white rim pass, then color pass) and map the
texture onto an upright `PlaneGeometry` card that yaws toward the camera.
**Consequence:** Paper Mario silhouette language with zero binary art assets; every sprite is code.

### ADR-03 · Fixed 120 Hz step, interpolated presentation
**Context:** Variable `requestAnimationFrame` deltas made jumps frame-rate dependent.
**Decision:** Accumulate time in `main.ts`, step the pure simulation at a fixed 1/120s, render once per frame.
**Consequence:** Deterministic tests, identical physics on 60/120/144 Hz displays.

### ADR-04 · Closed-beta tarball
`@pixi/3d` ships as `file:./pixi-3d-0.1.0-beta.2.tgz`. Never publish or redistribute it outside the
beta terms; remote deployments must keep the artefact private.

### ADR-05 · Zero-asset audio
Chiptune SFX and the arpeggio loop are synthesized with Web Audio oscillators — no `.mp3`/`.ogg`
files, no loading state, mute is a single gain node.

## Traps we already hit

- **WebGPU first, WebGL fallback.** Initialize `Application` with `preference: 'webgpu'`; `?renderer=webgl`
  must stay a working escape hatch. Never assume the adapter exists.
- **Canvas textures and colour space.** Sprite canvases are drawn in sRGB; feeding them through a
  linear pipeline washes the paper rim to grey. Keep rim `#F4F1FF` literal.
- **Billboard yaw vs. camera orbit.** Yaw cards from the camera azimuth, not from player facing, or
  characters disappear edge-on while orbiting.
- **Shadow cascades are expensive.** Three cascades at `maxDistance: 45` is the shipping budget;
  raising it halves frame rate on integrated GPUs.
- **Fog hides the diorama edge.** Falling off is a mechanic; do not push `far` past 110 or the
  intended fall reads as a rendering bug.
- **Headless Chrome on Windows** needs `--use-angle=d3d11` to bind a real GPU adapter for visual runs.

## Invariants

1. `core/` stays pure — no imports from `features/` or `pipelines/`.
2. One canvas, one `Application`; HUD is a Pixi container, not DOM.
3. Every new gameplay rule gets a headless test before it gets a sprite.
4. Determinism: same input sequence ⇒ same state hash, always.

---

## 🧠 Ek Teknik Notlar ve Bilgi Tabanı

Engineering memory: invariants, decisions, gotchas and conventions proven by the code in
`src/`. Every fact below is traceable to a file; nothing here is aspirational.

## 1. System Snapshot

| Fact | Value | Source |
| :--- | :--- | :--- |
| Simulation tick | `1 / 120` s, accumulator clamped to `0.1` s per frame | `src/main.ts` |
| Renderer | WebGPU preferred, WebGL via `?renderer=webgl` | `src/main.ts` |
| Player capsule | radius `0.32`, height `1.1` | `src/core/game.ts` |
| Gravity / jump / run | `34`, `12`, `6.5` units per second | `src/core/game.ts` |
| Hearts / portal cost | `3` hearts, portal opens at `3` of `5` crystals | `game.ts`, `level.ts` |
| Coyote / jump buffer | `0.1` s / `0.12` s | `src/core/game.ts` |
| Step-up tolerance | `0.3` units (ledges below this are walked up) | `src/core/game.ts` |
| Kill plane | `y < -12` costs a heart | `src/core/level.ts` |
| Camera limits | azimuth ±`1.35` rad, polar `0.25…1.2`, distance `7…26` | `src/core/camera.ts` |
| Tests | 13 native `node:test` cases | `tests/*.test.ts` |

**World axes:** `+X` runs along the level path, `+Y` is up, `+Z` points toward the default
camera. `pos.y` is the player's **feet**, never the center. This single convention explains
most collision and shadow code.

## 2. Architecture Invariants

- **INV-01 — Core purity.** `src/core/` imports only from `src/core/`. No `pixi.js`,
  no `@pixi/3d`, no DOM, no `window`, no timers. If core needs a value, it arrives as an
  argument (`stepGame(state, input, dt)`).
- **INV-02 — State mutates only in the fixed tick.** Rendering (`world.update`, `hud.update`)
  reads `GameState` and never writes gameplay fields. Input is sampled once per frame; the
  simulation may consume it zero, one or many times.
- **INV-03 — Events are the only bridge to presentation.** `stepGame` returns
  `GameEvent[]`; `main.ts` forwards them to `world.onEvents`, `audio.play` and HUD toasts.
  Worlds and HUDs never inspect "what changed" by diffing state.
- **INV-04 — Collision is AABB-per-block plus analytic ramps.** Blocks resolve per axis;
  ramps use `rampHeight()` linear interpolation and bypass box side collision.
  `support` holds the platform index the player stands on, or `-1`.
- **INV-05 — Moving platforms move the world, not the player.** `platformOffset[i]` shifts
  the collider each tick; a rider is translated by the same delta while `support === i`.
- **INV-06 — One canvas, one HUD.** The Pixi 2D HUD is a child of the same `Application`
  stage as the 3D view. No DOM overlays, no CSS theme.
- **INV-07 — Zero binary assets.** Characters, props and audio are generated at runtime
  (canvas textures + Web Audio oscillators). The only non-code artifact is the
  `@pixi/3d` beta tarball.
- **INV-08 — Determinism is testable.** Same level + same input sequence + `DT = 1/120`
  must reproduce the same run; the bot playthrough relies on this.

## 3. Architectural Decision Records

### ADR-01 — Pure core (PMA layout)
**Context:** simulation coupled to the renderer makes regression tests browser-bound.
**Decision:** `src/core/` (`level.ts`, `game.ts`, `camera.ts`) is dependency-free;
`src/features/` and `src/pipelines/` adapt it.
**Consequence:** full playthrough runs headlessly in Node, no GPU required.

### ADR-02 — Paper billboards instead of rigged models
**Context:** rigged GLTF pipelines are heavy for a diorama aesthetic.
**Decision:** canvas-drawn cutouts on upright `PlaneGeometry` cards that yaw to the camera.
**Consequence:** paper edge, squash/stretch and flip are cheap; no skeleton to retarget.

### ADR-03 — Fixed 120 Hz step with an accumulator
**Context:** variable frame delta makes jump height and patrol timing frame-dependent.
**Decision:** accumulate real frame time, run integer `STEP` iterations, clamp frame to `0.1`.
**Consequence:** identical physics at 30, 60 or 144 fps; tab-back stalls cannot teleport.

### ADR-04 — Local beta tarball for `@pixi/3d`
**Context:** `0.1.0-beta.2` is closed beta, not on the public registry.
**Decision:** `file:./pixi-3d-0.1.0-beta.2.tgz` dependency, committed to the repo.
**Consequence:** installs are offline-safe, but redistribution must respect beta terms.

### ADR-05 — Level as data, not code
**Context:** hard-coded geometry makes reachability bugs invisible.
**Decision:** `LEVEL: LevelDef` describes blocks, ramps, pickups, enemies, checkpoints,
decor and the portal; helpers `block()` / `ramp()` / `addCoins()` build it.
**Consequence:** `tests/level.test.ts` validates support surfaces and completability.

## 4. Gotchas (Learned Traps)

1. **Ramp collision is not a box.** `platformBox()` reports the ramp's bounding box, but
   walkable height comes from `rampHeight(p, x - offset.x)`. Using `box.y1` on a ramp
   creates an invisible step at the low end.
2. **Ramp queries need the un-offset X.** Moving ramps would otherwise evaluate their
   surface at the wrong local coordinate. Always subtract `platformOffset[i].x`.
3. **`groundHeightBelow` has a tolerance.** It only accepts surfaces at most `0.35` above
   the query Y. A blob shadow queried from too low will find nothing.
4. **Normalize the input vector once.** `len > 1` divides both axes, so diagonal movement is
   not faster. Do not re-normalize later; acceleration is applied per axis.
5. **`jumpBuffer` and `coyote` are timers, not booleans.** Both decay with `dt`; resetting
   only one produces either dropped inputs or double jumps.
6. **Variable jump height is a second gravity pass.** Releasing jump while rising applies
   `GRAVITY * 1.5 * dt` extra. Removing it makes every jump max-height.
7. **Pickup test is a sphere against the player's mid-body** (`pos.y + height * 0.5`), radius
   `0.9`. Testing against feet misses elevated coins.
8. **Stomp requires downward velocity and height.** A side touch at the same Y hurts the
   player even while falling slowly; the `p.y > enemyY + eh * 0.4` guard is load-bearing.
9. **Invulnerability gates damage, not collision.** `invuln` is decremented in the tick and
   set to `1.5` on hurt and respawn; without it a single slime drains all hearts.
10. **Restart vs continue are different.** `restartGame()` rebuilds state (pickups return);
    `continueFromCheckpoint()` keeps collected items and refills hearts.
11. **HUD drags must be vetoed.** `Controls.isUiHit` is wired to `hud.overButton`, otherwise
    clicking a chip also starts a camera orbit.
12. **Audio needs a user gesture.** `controls.onGesture` calls `audio.unlock()`; browsers
    keep the AudioContext suspended until then.
13. **Node 24 is mandatory for tests.** `npm test` relies on native TypeScript stripping;
    older runtimes fail on `.ts` imports.
14. **`@pixi/3d/webgpu` must be imported for its side effect** before `Application.init`,
    otherwise the WebGPU preference has no renderer to select.
15. **Headless WebGPU on Windows needs `--use-angle=d3d11`** to bind a physical adapter in
    automated visual checks.
16. **Skeletal animation overrides procedural joints.** If GLTF bones are reintroduced,
    apply procedural rotations after the clip update, not before.

## 5. Conventions

- Named exports, `const` arrow helpers for small math, classes only for stateful systems
  (`World`, `Hud`, `Chiptune`, `Controls`).
- Types describe data (`LevelDef`, `GameState`); behavior lives in free functions.
- Colors are defined once per module (`CYAN`, `PINK`, `NEON_*`) and imported, never inlined.
- Tuning constants are exported (`GRAVITY`, `JUMP_SPEED`, `RUN_SPEED`) so tests and tools
  share one source of truth.
- Comments explain *why* (e.g. "tiny ledge: walk up"), not *what* the next line does.
- `DESIGN.md` frontmatter is the only legal source of visual tokens.

## 6. Verification Recipes

```sh
npm test        # 13 cases incl. bot completing the level
npm run build   # tsc --noEmit && vite build
npm run dev     # manual: ?renderer=webgl fallback, L glow-off readability
```

Debug handle in the browser console: `__PAPER__ = { state, controls, world }` — inspect
`state.player.pos`, `state.crystals`, `state.status` without adding logging code.

## 7. Known Limitations

- One hand-authored level; no level loader or editor (see `ROADMAP.md` v2.0).
- No input persistence: mute state resets on reload.
- No touch controls; keyboard and pointer only.
- Shadow quality is fixed; no low-end preset yet.
