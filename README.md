# Gravi WebGPU Showcase

Interactive PixiJS v8 + `@pixi/3d` (closed beta `0.1.0-beta.2`) demo: WebGPU-first, a 3D mascot ("Gravi") and a neon 2D HUD rendered in a **single canvas**.

## Setup

```sh
npm install        # installs pixi.js and the local ./pixi-3d-0.1.0-beta.2.tgz
npm run dev        # http://localhost:5173
npm run build      # tsc type-check + vite build -> dist/
npm run preview
```

Requires a WebGPU-capable browser (Chrome/Edge 113+, Safari 26+). Pixi falls back to WebGL automatically; the HUD badge shows the active backend.

> The beta tarball must stay in the repo root (`npm ci` in CI needs it). Keep the beta code and builds private, as requested by the PixiJS team.

## WebGPU features

- `Application.init({ preference: 'webgpu' })` with a `View3D` (`autoResize`) layered under the 2D stage.
- Three-point lighting: warm `DirectionalLight` key, `AmbientLight` + hemisphere fill, cyan and purple `PointLight` rim lights behind the model.
- `Model3D` loading of `public/models/gravi.glb` via `Assets.load`; the embedded skeletal `Idle` animation loops.
- `OrbitCamera` with damping; **Reset Camera** restores the saved view.
- Cursor tracking with frame-rate-independent lerp damping (yaw / pitch / lean); click or **Jump** triggers a physics bounce with squash & stretch.
- HUD built with Pixi `Text` + `Graphics`: title, status badge, live FPS/renderer counter, buttons (Reset Camera, Jump, Toggle Lighting).

## Architecture

```
src/main.ts                    app init, 3D scene, lights, model, input/physics loop, HUD
public/models/gravi.glb        model
vite.config.ts                 base './' for GitHub Pages
.github/workflows/deploy.yml   build + deploy to Pages on push to main
```

Stage order: `View3D` (3D) → `hud` Container (2D). HUD buttons stop event propagation so they don't trigger a bounce.

## Deployment

Enable **Settings → Pages → Source: GitHub Actions**, then push to `main`.

## Thanks

Huge thanks to **Zyie** and the **PixiJS team** for the `@pixi/3d` closed beta and for PixiJS v8.
