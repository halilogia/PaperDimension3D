# Knowledge & Architectural Decisions — PAPER DIMENSION 3D

Engineering memory, architectural decisions (ADR), and technical gotchas discovered during the PixiJS 3D implementation.

## Architectural Decision Records (ADR)

### [ADR-01] Pure Core Architecture (PMA)
- **Context:** Game logic tightly bound to 3D rendering engines makes automated regression testing slow, flaky, and browser-dependent.
- **Decision:** Split simulation completely into `src/core/` (`game.ts`, `level.ts`, `camera.ts`) with zero DOM or WebGL/WebGPU references.
- **Result:** Native Node.js tests run in under 250ms and a headless bot can complete the entire level on every build.

### [ADR-02] Billboard Cutout Rendering
- **Context:** Complex rigged 3D models require heavy asset pipelines and high poly counts.
- **Decision:** Use 2D procedural canvas textures applied to upright 3D `PlaneGeometry` cards that continuously yaw to face the camera.
- **Result:** Unique Paper Mario / Don't Starve aesthetic with zero external texture file downloads.

### [ADR-03] Beta Tarball Handling
- **Context:** `@pixi/3d` is currently in private closed beta (`0.1.0-beta.2.tgz`).
- **Decision:** Kept as a local tarball dependency. Remote deployment and repository visibility must respect closed beta usage constraints.

## Technical Gotchas (Learned Traps)

### [GOTCHA-01] Chrome WebGPU Headless Emulation
- When running headless automated visual tests on Windows without an active display session, Chrome requires `--use-angle=d3d11` to bind the physical GPU adapter properly.

### [GOTCHA-02] Bone Animation Hierarchy Overrides
- In rigged GLTF/GLB models, active skeletal animations override procedural joint/pivot rotations each frame unless applied after the animation clip updates.
