# AGENTS.md — Agent Governance for PAPER DIMENSION 3D

Rules for any AI agent or human contributor editing this repository. Optimize for a green
test suite, a clean build, and an unchanged core purity guarantee.

## 1. Project Contract

| Item | Value |
| :--- | :--- |
| Package | `paper-dimension-3d` v`0.1.0`, ESM (`"type": "module"`) |
| Runtime | Node.js **24+** (tests use native TypeScript stripping) |
| Renderer | PixiJS v8 + `@pixi/3d` `0.1.0-beta.2` (local tarball), WebGPU first |
| Build | Vite + `tsc --noEmit` |
| Tests | `node --test "tests/**/*.test.ts"` (13 cases) |
| License | GPL-3.0 |

## 2. Roles

| Role | Owns | Must not |
| :--- | :--- | :--- |
| **Implementer** | `src/core/`, `src/pipelines/`, `src/features/` changes | Touch generated `dist/` or the beta tarball |
| **Reviewer** | Diffs against `ARCHITECTURE.md`, `KNOWLEDGE.md`, `DESIGN.md` | Rewrite working code without a stated defect |
| **Verifier** | Running tests/build, manual renderer smoke checks | Claim success without command output |
| **Release steward** | `CHANGELOG.md`, version bump, Pages workflow | Force-push or rewrite history |

One task, one primary implementer. Parallel agents are allowed only on disjoint files;
never let two agents edit the same module in the same pass.

## 3. Layering Rules (hard)

1. `src/core/` may import only from `src/core/`. No `pixi.js`, no `@pixi/3d`, no DOM,
   no `window`, no `performance`, no timers.
2. `src/pipelines/` may read the DOM and core, never `src/features/`.
3. `src/features/` may read core state and render it, never mutate gameplay fields.
4. `src/main.ts` is the only composition root: create state, world, HUD, audio, controls.
5. Gameplay state mutates only inside `stepGame(state, input, dt)`.
6. Presentation reacts to `GameEvent[]`, not to state diffs.
7. New visual constants go into `DESIGN.md` frontmatter first, then code.

Violating 1, 5 or 6 invalidates the change even if the game looks correct.

## 4. Coding Guidelines

- **Language:** TypeScript strict, named exports, explicit types on public boundaries.
  Relative imports include the `.ts` extension (required by Node's stripper).
- **Simulation:** keep `stepGame` pure with respect to everything except its `GameState`
  argument. No `Math.random()` in the tick; determinism is a tested property.
- **Units:** seconds and world units. `pos.y` is the player's feet. `+Z` faces the default
  camera. Forgetting either causes collision and shadow bugs.
- **Collision:** blocks resolve per axis; ramps use `rampHeight()` with un-offset `x`.
  Never move a rider directly when a platform moves — use `platformOffset`.
- **Numbers:** reuse exported constants (`GRAVITY`, `JUMP_SPEED`, `RUN_SPEED`,
  `PLAYER_RADIUS`, `PLAYER_HEIGHT`, `MAX_HEARTS`). No duplicated magic values.
- **Rendering:** procedural textures and Web Audio only. No new binary assets, no CDN,
  no font downloads beyond the declared monospace identity.
- **HUD:** monospace, uppercase labels, tabular numbers, 16px safe margin, colours from
  `DESIGN.md`. One toast at a time. No DOM or CSS UI.
- **File size:** keep modules focused and under the 200-line anti-bloat ceiling where
  practical; split by responsibility, not by line count alone.
- **Errors:** no empty `catch`. Log or rethrow with context. Fail loudly in dev.
- **Comments:** explain intent and traps, not syntax.

## 5. Verification Commands

Run from the repository root, in this order:

```sh
npm ci                 # clean, lockfile-exact install (CI parity)
npm test               # 13 node:test cases incl. bot playthrough
npm run build          # tsc --noEmit && vite build
npm run dev            # http://localhost:5173
```

Manual smoke before declaring a feature done:

| Check | Expected |
| :--- | :--- |
| Default load | WebGPU renderer shown in HUD telemetry |
| `?renderer=webgl` | Game runs, HUD reports WebGL |
| `L` | Neon off, HUD and hazards still readable |
| `M` | Sound toggles, toast confirms |
| `R` | Restart from checkpoint when dead, full restart otherwise |
| Drag / wheel / `Q` `E` / `C` | Orbit, zoom, reset within clamp limits |

Report exact command output for failures, including the first stack frame and
`Caused by:` chain. "Should work" is not verification.

## 6. Change Protocol

1. Read the target file and its neighbours before editing; prefer targeted edits.
2. State the invariant affected (INV-01…INV-08 in `KNOWLEDGE.md`).
3. Implement the smallest working diff; no speculative abstraction.
4. Add or adjust a test when behavior changes. The bot playthrough must stay green.
5. Update `CHANGELOG.md` under `## [Unreleased]`.
6. Update `ARCHITECTURE.md` for layer changes, `KNOWLEDGE.md` for new traps or decisions,
   `TASKS.md` for status, `DESIGN.md` for visual tokens.
7. Run the verification commands once; do not re-run unchanged checks repeatedly.

## 7. Forbidden Actions

- Editing `dist/` by hand, or committing build output as source.
- Removing or republishing the `@pixi/3d` beta tarball outside beta terms.
- Introducing a second design system (DOM UI, CSS theme, Tailwind in the canvas).
- `git reset --hard`, `git push --force`, `git clean -fd`, `git checkout .`.
- Adding mock telemetry, fabricated benchmark numbers, or placeholder gameplay data.
- Suppressing type errors with `any`, `@ts-ignore`, or empty catch blocks.
- Committing secrets, tokens, or machine-specific absolute paths.

## 8. Documentation Set

| File | Purpose |
| :--- | :--- |
| `README.md` | Entry point, run/play guide, architecture summary |
| `ARCHITECTURE.md` | Layers, components, data flow |
| `ROADMAP.md` | Milestones and current sprint |
| `CHANGELOG.md` | Keep a Changelog history |
| `KNOWLEDGE.md` | Invariants, ADRs, gotchas, conventions |
| `TASKS.md` | Task ledger and release gate |
| `SKILLS.md` | Definition of Done and workflow |
| `DESIGN.md` | Design tokens and visual rules |
| `AGENTS.md` | This governance contract |

If a change makes any statement here false, fix the document in the same commit.

## Hafıza
- Oturum başında .agents/memory/MEMORY.md indeksini oku.
