# Architecture — PAPER DIMENSION 3D

Paper Dimension 3D is a 2.5D diorama platformer built with PixiJS v8 and the `@pixi/3d` closed beta, utilizing WebGPU-first rendering with automatic fallback to WebGL.

```mermaid
flowchart TD
    subgraph Core ["src/core/ (Pure Simulation — Zero DOM/Render)"]
        Level["level.ts<br/>Static World & Collision Map"]
        Sim["game.ts<br/>Fixed 120Hz Physics & Game State"]
        Cam["camera.ts<br/>Math & Orbit Rig Vector Math"]
    end

    subgraph Pipeline ["src/pipelines/"]
        Input["input.ts<br/>Pointer & Keyboard Vector Normalization"]
    end

    subgraph Presentation ["src/features/ (Rendering & FX)"]
        World["world/index.ts<br/>View3D, Mesh3D & Billboards"]
        Sprites["world/sprites.ts<br/>Paper Cutout Canvas Textures"]
        HUD["hud/index.ts<br/>Pixi 2D Overlay & Telemetry"]
        Audio["audio/index.ts<br/>Procedural Web Audio Chiptunes"]
    end

    Input --> Sim
    Sim --> World
    Sim --> HUD
    Sim --> Audio
    Cam --> World
```

## Layers & Structure

1. **`src/core/` (Pure Simulation)**
   - `level.ts`: Immutable geometric platform layout, checkpoints, collectible positions, and enemy patrol anchors.
   - `game.ts`: Deterministic 120 Hz game loop logic, jumping physics, health management, and entity interaction.
   - `camera.ts`: Coordinate projections, camera-relative directional vectors, damping, and azimuth/elevation bounds.
   - *Zero external dependencies on DOM, Canvas, or WebGPU/WebGL — enabling 100% headless node testing.*

2. **`src/pipelines/` (Input & Coordination)**
   - `input.ts`: Converts keyboard inputs (`WASD`, arrows, space, modifier keys) and pointer drags into smoothed camera and movement intents.

3. **`src/features/` (Audio & Visual Representation)**
   - `world/`: Binds core simulation state to `@pixi/3d` primitives (`View3D`, `Mesh3D`, `CubeGeometry`, `PlaneGeometry`).
   - `world/sprites.ts`: Procedural generation of white-bordered paper-cutout textures.
   - `hud/`: Single-canvas PixiJS 2D overlay (`Text`, `Graphics`) displaying score, hearts, crystal count, and renderer telemetry.
   - `audio/`: Zero-asset procedural Web Audio oscillator synthesis for jumps, stomps, coin pick-ups, and ambient background music.

## Architectural Invariants

- **Single Responsibility (SRP):** Simulation runs completely isolated from rendering.
- **Fail-Fast Typing:** Strict TypeScript with explicit interface boundaries across systems.
- **100% Bot-Driven Testability:** Game logic and level completability are validated headlessly via native Node.js test runner (`npm test`).
