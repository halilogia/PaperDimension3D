# Skills & Development Protocols — PAPER DIMENSION 3D

This document specifies the engineering workflow, operational rules, and Definition of Done (DoD) for contributing to Paper Dimension 3D.

## Definition of Done (DoD)

Before any feature, bug fix, or level adjustment is considered complete:
1. **Core Independence:** `src/core/` must never import from `@pixi/3d`, `pixi.js`, or any browser DOM API.
2. **Test Gate:** All tests must pass cleanly (`npm test`). The automated level completion bot must successfully finish the stage without failure.
3. **Build Gate:** `npm run build` (`tsc --noEmit && vite build`) must compile with 0 TypeScript or bundler errors.
4. **Docs Updated:** Any architectural shift must be logged in `ARCHITECTURE.md` and `KNOWLEDGE.md`.

## Workflow Guidelines

- **Additive Changes:** Follow non-destructive development patterns.
- **Pure Game State:** All game logic mutations must occur during the fixed simulation tick, never in rendering requestAnimationFrame loops.
- **Asset Minimalism:** Prioritize procedural synthesis and lightweight canvas textures to maintain fast load times and zero-CDN reliance.
