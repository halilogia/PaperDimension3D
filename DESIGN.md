---
name: GraviPixi3D (Paper Dimension 3D)
version: 1.0.0
status: locked
theme:
  mode: dark
  palette:
    canvas: "#070B19"
    surface: "#120A2E"
    surfaceRaised: "#1B1040"
    borderSubtle: "#2A2350"
    primaryAccent: "#19E3FF"
    secondaryAccent: "#FF4FA3"
    tertiaryAccent: "#8B5CFF"
    textMain: "#E8E4FF"
    textMuted: "#8F86C9"
    highlight: "#FFE45C"
    success: "#5CFFB0"
    danger: "#FF4FA3"
  glow:
    cyan: "0 0 12px rgba(25, 227, 255, 0.90)"
    pink: "0 0 16px rgba(255, 79, 163, 0.55)"
typography:
  family: 'Consolas, "Courier New", monospace'
  fallback: monospace
  weight: 700
  letterSpacing: "2px–4px on titles, 0 on body"
  sizes:
    xs: 10px
    sm: 12px
    md: 16px
    lg: 22px
    xl: 30px
    hero: 48px
  numbers: tabular-nums
  lineHeight:
    body: 1.5
    overlay: 30px
spacing:
  unit: 4px
  scale: [4, 8, 12, 16, 24, 32, 48, 64]
radii:
  sm: 4px
  md: 8px
  lg: 12px
  pill: 999px
elevation:
  flat: none
  glowSoft: "0 0 12px accent @ 40%"
  glowStrong: "0 0 24px accent @ 70%"
motion:
  fast: 120ms
  base: 200ms
  slow: 320ms
  easing: "cubic-bezier(0.22, 1, 0.36, 1)"
---

# Design Specification — GraviPixi3D

Single source of truth for the visual language. If a colour, size or radius is not in the
frontmatter above, it does not exist. HUD code (`src/features/hud/index.ts`) and world
materials (`src/features/world/index.ts`) must read from these values.

## 1. Visual Atmosphere & Philosophy

**The premise:** paper cutouts staged inside a real 3D diorama, floating in a neon void.
Flat white-edged characters stand upright in a world with real lights, shadows and fog.
The tension between 2D paper and 3D depth *is* the brand — never resolve it.

**Four rules that keep it coherent:**

1. **Void first, light second.** The canvas is near-black navy (`#070B19`). Colour arrives
   only as emissive neon, never as flat decoration. If a surface is bright for no reason,
   it is wrong.
2. **Paper is matte, tech is glowing.** Characters, coins, trees and flags are matte paper
   with a crisp white edge and no glow. Cyan/pink/violet are reserved for interactive or
   magical things: neon rims, crystals, the portal, HUD accents. Do not glow a paper prop.
3. **One canvas, one HUD.** The Pixi 2D HUD is composited over the 3D view. No DOM
   overlays, no HTML modals, no CSS-second-design. Everything the player reads is drawn
   by the same renderer at the same resolution.
4. **Readable at a glance, at speed.** This is a platformer read while jumping. State is
   encoded by colour *and* shape *and* text — never colour alone.

**Atmosphere targets:** night-time fairground, ultraviolet fog, hand-cut paper craft,
arcade cabinet typography. Reference mood: Paper Mario dioramas crossed with a synthwave
arcade floor.

**Depth cues, in priority order:** camera perspective → directional shadow → linear fog
(`#120A2E`, near 25, far 110) → emissive point lights → paper white edges. Never fake
depth with blur alone.

## 2. Component Guidelines

### 2.1 HUD chrome

| Element | Spec |
| :--- | :--- |
| Title | `xl` (30px), `primaryAccent`, letterSpacing 4, stroke `#7A1FFF` 5px, cyan glow |
| Subtitle | `xs`, `#B9A8FF`, letterSpacing 2, uppercase |
| Score | `lg` (22px), `highlight`, zero-padded 6 digits, tabular-nums |
| Counters | `md`, `textMain`; turns `success` when the portal requirement is met |
| FPS / renderer | `xs`, `textMuted`, always visible — telemetry is part of the aesthetic |
| Hint row | `sm` on ≥900px wide, `xs` below; `#D9D2FF`, 1px black drop shadow |
| Safe margin | 16px from edges (`spacing.16`); never let text touch the frame |

### 2.2 Hearts (health)

- Filled heart: `secondaryAccent` fill, 2px white stroke at 85% alpha.
- Empty heart: `borderSubtle` fill, same stroke. Shape carries the meaning; colour is a bonus.
- Size 26px, stride 36px, top-left at (14, 12). Never animate the row width — only fills.

### 2.3 Button chips (sound / lights)

- Size 96×32, `radii.md`, `surfaceRaised` fill, 1px `borderSubtle` stroke.
- Hover: stroke becomes `primaryAccent`, label brightens to `textMain`, 120ms transition.
- Label: `sm`, `#FFD0E6`, uppercase. Max two chips; more belongs in the pause overlay.

### 2.4 Toasts

- `lg` (26px), white, 6px `#2A1470` stroke, centred, 2s default (1s min, 4s on win).
- Colour is the event channel: `success` win/ready, `danger` hurt/fall, `highlight`
  checkpoint, `primaryAccent` crystal, `danger` portal-sealed.
- Only one toast on screen. New message replaces the old; never stack.

### 2.5 Overlays (win / game over / pause)

- Full-canvas scrim `#07041A` at 62% alpha — the diorama stays faintly visible behind it.
- Hero title `48px` with 8px `#2A1470` stroke: `success` on win, `danger` on death.
- Body `md`, `#D9D2FF`, 30px line-height, max two lines plus one action line.
- One primary action only: `R / ENTER`. Never offer a menu tree here.

### 2.6 3D world materials

| Use | Base colour | Notes |
| :--- | :--- | :--- |
| Dirt / block body | `#5B3A78` | roughness 0.85, no metal |
| Grass cap | `#3BE08A` | emissive `#0B6B3A` @ 0.25 |
| Stone | `#8A84C9` | roughness 0.75 |
| Neon rim | `#2DE2FF` | emissive `#0A7A99` @ 1.2 |
| Pillar / mountain | `#241A5A` / `#1D1650` | matte, low specular |
| Portal disc | `#B06BFF` @ 50% alpha | emissive `#8A3DFF`, double-sided, blend |

### 2.7 Paper cutouts

White edge ≥2px, matte fill, no specular. Cards yaw toward the camera and wobble while
running; squash on land, stretch on jump, flip on turn. Blob shadow must follow ground
height, never sit at a fixed Y.

## 3. Do's & Don'ts

**Do**

- Define every colour once, at module top (`CYAN`, `PINK`, `NEON_*`). Import, never inline.
- Encode state with shape + text + colour, so it survives colour-blindness and glow-off mode.
- Keep the HUD monospace, uppercase for labels, tabular for every number.
- Let the diorama breathe: 16px padding minimum, one focal element per screen quadrant.
- Test the glow-off path (`L` key) — the game must remain fully readable with neon disabled.

**Don't**

- Don't add a second design system (no DOM UI, no CSS theme, no Tailwind in the canvas).
- Don't use pure black `#000`, pure white backgrounds, or more than three accent hues at once.
- Don't apply glow to paper props, terrain, or body text — glow means "interactive or magic".
- Don't introduce new font families; the monospace stack is the identity.
- Don't animate layout (width, position of HUD blocks) for feedback — animate fill, alpha, scale.
- Don't ship a new colour, radius or spacing value without adding it to the frontmatter first.
