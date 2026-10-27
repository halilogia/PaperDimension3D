# Changelog — PAPER DIMENSION 3D

All notable changes to this project will be documented in this file.
The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.0] - 2026-10-18

### Added
- **Paper Dimension 3D Game:** Complete 2.5D diorama platformer featuring a true 3D perspective world and 2D billboard paper-cutout entities.
- **Pure Core Simulation:** Zero-dependency simulation layer (`src/core/`) enabling 100% headless testing with native Node.js test runner.
- **Bot Playthrough:** Automated test bot verifying level completion and reachability.
- **Lighting & Ambiance:** Dynamic directional key light with shadows, neon point lights, ambient illumination, and linear fog.
- **Audio Synthesis:** In-engine procedural Web Audio chiptune generator for jumps, pickups, and looping music.
- **HUD Telemetry:** 2D canvas overlay tracking player hearts, crystals, coins, score, and active graphics renderer (WebGPU vs WebGL).

### Initial Milestones
- **Gravi WebGPU Showcase:** Initial prototype with `gravi.glb` and bone animations in `@pixi/3d`.
- **Katman - Perspektif Atlası:** Experimental dimension shift mechanics.
- **Quantum Surge 3D:** High-speed tech demo concept testing early geometry rendering.
