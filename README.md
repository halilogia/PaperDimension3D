# PAPER DIMENSION 3D

[![Live Demo](https://img.shields.io/badge/Live%20Demo-GitHub%20Pages-success.svg?logo=github)](https://halilogia.github.io/PaperDimension3D/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-blue.svg)](https://www.typescriptlang.org/)
[![PixiJS](https://img.shields.io/badge/PixiJS-v8-ff69b4.svg)](https://pixijs.com/)
[![WebGPU](https://img.shields.io/badge/Graphics-WebGPU%20%7C%20WebGL-green.svg)](https://www.w3.org/TR/webgpu/)
[![License: GPL v3](https://img.shields.io/badge/License-GPLv3-blue.svg)](https://www.gnu.org/licenses/gpl-3.0)

A 2.5D diorama platformer: a **real 3D perspective world** (blocks, ramps, floating islands, dynamic lights, shadows, fog) populated by **2D paper-cutout characters** that stand upright in 3D space — Paper Mario / Don't Starve style. Built with PixiJS v8 and the closed-beta `@pixi/3d` (`0.1.0-beta.2`), WebGPU first (WebGL fallback: `?renderer=webgl`).

![Paper Dimension 3D Preview](screenshots/preview.png)

```mermaid
flowchart LR
    A["Pure Core Simulation<br/>(120 Hz Fixed Tick)"] --> B["Camera Rig<br/>(Damped Orbit)"]
    A --> C["PixiJS 3D Scene<br/>(View3D + Mesh3D)"]
    A --> D["2D Paper Billboards<br/>(PlaneGeometry Cards)"]
    A --> E["Pixi 2D HUD<br/>(Single Canvas Overlay)"]
    A --> F["Procedural Chiptunes<br/>(Web Audio)"]
```

## Run

Node.js 24+ (tests use native TypeScript stripping).

```sh
npm install
npm run dev        # http://localhost:5173
npm run build      # tsc --noEmit && vite build
npm test           # unit tests + a bot that completes the level
```

## Play

| Input | Action |
| --- | --- |
| A / D, ← / → | run along the path (camera-relative) |
| W / S, ↑ / ↓ | move in depth |
| Space | jump (hold for higher) |
| Mouse drag, Q / E | orbit the diorama camera · wheel zooms · C resets |
| M / L / R | sound / neon lights / restart |

Collect coins and the 5 crystals, stomp slimes, avoid spikes, hit the flags (checkpoints) and reach the 3D portal at the summit — it opens with 3 crystals. 3 hearts; falling costs a heart.

## How it works

- **3D world** — `View3D` + `Mesh3D` with `CubeGeometry` (blocks, grass caps, neon rims), tilted slabs (ramps), `CylinderGeometry` pillars, `ConeGeometry` mountains, `TorusGeometry` portal, `SphereGeometry` stars. `DirectionalLight` (cascaded shadows), `AmbientLight`, moving cyan/pink neon `PointLight`s, per-crystal lights, linear fog and a gradient sky.
- **Paper cutouts** — hero, slimes, spikes, coins, crystals, trees and flags are canvas-drawn textures (white paper edge) on upright `PlaneGeometry` cards. Cards yaw toward the camera, wobble while running, squash & stretch on jump/land and flip like paper when turning. Blob shadows follow ground height; the real lights shade the cards.
- **Camera** — smoothed perspective follow with look-ahead; orbiting reveals the true depth of the world.
- **Audio** — Web Audio chiptune SFX and a looping arpeggio, no audio files.
- **HUD** — PixiJS `Text`/`Graphics` on the same canvas.

## Architecture (PMA)

```
src/core/        level.ts (data), game.ts (pure simulation, 120 Hz), camera.ts (pure math)
src/features/    world/ (3D scene + sprites), hud/, audio/
src/pipelines/   input.ts (keyboard/pointer → intent + camera rig)
src/main.ts      composition and fixed-step loop
tests/           game, camera, level (bot playthrough)
archives/        previous attempts
```

`core/` has zero rendering/DOM dependencies, which is why the whole game — including a full playthrough — is unit-testable.

## 📚 Core Documentation

| Document | Description |
| :--- | :--- |
| [ARCHITECTURE.md](ARCHITECTURE.md) | Layer structure, Pure Core pattern, and data flow |
| [ROADMAP.md](ROADMAP.md) | Release milestones, current sprint, and future vision |
| [CHANGELOG.md](CHANGELOG.md) | Version history following Keep a Changelog standard |
| [KNOWLEDGE.md](KNOWLEDGE.md) | Architectural decisions (ADR), invariants, and technical gotchas |
| [TASKS.md](TASKS.md) | Active sprint backlog, release gate, and completed tasks |
| [AGENTS.md](AGENTS.md) | Agent governance, coding rules, and verification commands |
| [SKILLS.md](SKILLS.md) | Definition of Done (DoD) and engineering guidelines |
| [DESIGN.md](DESIGN.md) | Design tokens, visual atmosphere, and component rules |
| [LICENSE](LICENSE) | GNU General Public License v3.0 (GPL-3.0) |

---

Thanks to Zyie and the PixiJS team for PixiJS and the 3D closed beta. Keep the beta tarball and builds within the beta terms.

- [DESIGN.md](DESIGN.md) — Görsel tasarım sistemi ve bileşen spesifikasyonu
