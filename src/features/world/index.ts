import { Texture } from 'pixi.js';
import {
  AmbientLight,
  Container3D,
  CubeGeometry,
  CylinderGeometry,
  DirectionalLight,
  ConeGeometry,
  Material3D,
  Mesh3D,
  PlaneGeometry,
  PointLight,
  SphereGeometry,
  TorusGeometry,
  View3D,
} from '@pixi/3d';
import { cameraOffset, clampRig, damp } from '../../core/camera.ts';
import type { CameraRig } from '../../core/camera.ts';
import { groundHeightBelow } from '../../core/game.ts';
import type { GameEvent, GameState } from '../../core/game.ts';
import type { PlatformTheme } from '../../core/level.ts';
import { makeSprites } from './sprites.ts';
import type { Sprites } from './sprites.ts';

const NEON_CYAN = 0x19e3ff;
const NEON_PINK = 0xff4fa3;
const NEON_VIOLET = 0x8b5cff;

interface Card {
  root: Container3D; // origin at the feet, yawed toward the camera
  mesh: Mesh3D;
  h: number;
  shadow: Mesh3D;
}

export class World {
  readonly view: View3D;
  private readonly sprites: Sprites;
  private readonly cardGeo = new PlaneGeometry({ width: 1, height: 1, flipV: true });
  private readonly cardMats = new Map<Texture, Material3D>();
  private readonly platformHolders: Container3D[] = [];
  private readonly hero: Card;
  private readonly enemyCards: Card[];
  private readonly pickupCards: Card[];
  private readonly flagCards: { card: Card; lit: boolean }[];
  private readonly deadTimers: number[];
  private readonly crystalLights = new Map<number, PointLight>();
  private readonly portalGroup = new Container3D();
  private readonly portalRing: Mesh3D;
  private readonly portalDisc: Mesh3D;
  private readonly orbiters: Mesh3D[] = [];
  private readonly moon: DirectionalLight;
  private readonly playerLight: PointLight;
  private readonly neonA: PointLight;
  private readonly neonB: PointLight;
  private readonly floaters: { mesh: Mesh3D; base: number; speed: number }[] = [];
  private readonly camTarget = { x: 0, y: 1.5, z: 0 };
  private squash = 0;
  private turn = 0; // paper-flip angle: 0 = facing screen-right, PI = facing screen-left
  private lastHeading = 1;
  private t = 0;
  lightsOn = true;

  constructor(state: GameState) {
    this.sprites = makeSprites();
    const view = (this.view = new View3D({
      autoResize: true,
      background: { skyColor: 0x1b1040, groundColor: 0x070b19 },
      environment: { skyColor: 0x5a4cc8, groundColor: 0x1a1240, intensity: 0.55 },
      toneMapping: 'aces',
      exposure: 0.95,
      fog: { type: 'linear', color: 0x120a2e, near: 25, far: 110 },
    }));
    view.camera.usePerspective(52, 0.1, 400);
    const root = view.root;

    // ---- lights
    root.addChild(new AmbientLight({ color: 0x7a6cff, intensity: 0.55 }));
    this.moon = new DirectionalLight({ color: 0xcfd8ff, intensity: 2.6, castShadow: true, shadow: { cascades: 3, maxDistance: 45 } });
    this.moon.rotation.set(-0.95, 0.55, 0);
    root.addChild(this.moon);
    this.playerLight = new PointLight({ color: 0xffffff, intensity: 11, range: 8 });
    this.neonA = new PointLight({ color: NEON_CYAN, intensity: 55, range: 14 });
    this.neonB = new PointLight({ color: NEON_PINK, intensity: 55, range: 14 });
    root.addChild(this.playerLight, this.neonA, this.neonB);

    // ---- platforms
    state.level.platforms.forEach((p, i) => {
      const holder = new Container3D();
      this.platformHolders.push(holder);
      const b = p.box;
      const w = b.x1 - b.x0;
      const h = b.y1 - b.y0;
      const d = b.z1 - b.z0;
      const cx = (b.x0 + b.x1) / 2;
      const cz = (b.z0 + b.z1) / 2;
      if (p.kind === 'ramp') {
        const r = p.ramp!;
        const dy = r.yEnd - r.yStart;
        const len = Math.hypot(w, dy);
        const ang = Math.atan2(dy, w);
        const thick = 0.7;
        const slab = this.cube(len, thick, d, this.mat('stone'), true);
        slab.position.set(cx + Math.sin(ang) * (thick / 2), (r.yStart + r.yEnd) / 2 - Math.cos(ang) * (thick / 2), cz);
        slab.rotation.set(0, 0, ang);
        const top = this.cube(len, 0.14, d + 0.1, this.mat('neon'), false);
        top.position.set(cx - Math.sin(ang) * 0.07, (r.yStart + r.yEnd) / 2 + Math.cos(ang) * 0.07, cz);
        top.rotation.set(0, 0, ang);
        holder.addChild(slab, top);
      } else {
        const capped = p.theme !== 'stone';
        const bh = capped ? h - 0.2 : h;
        const body = this.cube(w, bh, d, this.mat(p.theme === 'grass' ? 'dirt' : p.theme === 'neon' ? 'neonBody' : 'stone'), true);
        body.position.set(cx, b.y0 + bh / 2, cz);
        holder.addChild(body);
        if (p.theme !== 'stone') {
          const cap = this.cube(w + 0.12, 0.22, d + 0.12, this.mat(p.theme === 'grass' ? 'grass' : 'neon'), true);
          cap.position.set(cx, b.y1 - 0.11, cz);
          holder.addChild(cap);
        }
        // glowing front rim
        const rim = this.cube(w + 0.14, 0.07, 0.07, this.mat(i % 2 ? 'glowPink' : 'glowCyan'), false);
        rim.position.set(cx, b.y1 - 0.34, b.z1 + 0.04);
        holder.addChild(rim);
      }
      root.addChild(holder);
    });

    // ---- background dioramas: pillars, mountains, stars, floaters
    for (const dc of state.level.decor) {
      if (dc.kind !== 'pillar') continue;
      const col = new Mesh3D({ geometry: new CylinderGeometry({ radiusTop: 0.9 * dc.scale, radiusBottom: 1.1 * dc.scale, height: 26 * dc.scale, radialSegments: 14 }), material: this.mat('pillar') });
      col.position.set(dc.x, dc.y + 13 * dc.scale, dc.z);
      const ring = new Mesh3D({ geometry: new TorusGeometry({ radius: 1.1 * dc.scale, tube: 0.12 }), material: this.mat('glowViolet') });
      ring.rotation.set(Math.PI / 2, 0, 0);
      ring.position.set(dc.x, dc.y + 8 * dc.scale, dc.z);
      root.addChild(col, ring);
    }
    for (let i = 0; i < 14; i++) {
      const m = new Mesh3D({ geometry: new ConeGeometry({ radius: 5 + (i % 4) * 2, height: 8 + (i % 5) * 3, radialSegments: 5 }), material: this.mat('mountain') });
      m.position.set(-20 + i * 10.5, -2, -55 - (i % 3) * 10);
      root.addChild(m);
    }
    const starGeo = new SphereGeometry({ radius: 0.12, widthSegments: 6, heightSegments: 4 });
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 150; i++) {
      const s = new Mesh3D({ geometry: starGeo, material: this.mat(i % 3 ? 'star' : 'glowPink') });
      s.position.set(-30 + rnd() * 160, 6 + rnd() * 34, -30 - rnd() * 50);
      s.scale.set(0.5 + rnd() * 1.5);
      root.addChild(s);
    }
    const cubeGeo = new CubeGeometry({ width: 0.7, height: 0.7, depth: 0.7 });
    for (let i = 0; i < 40; i++) {
      const m = new Mesh3D({ geometry: cubeGeo, material: this.mat(i % 2 ? 'glowCyan' : 'glowViolet') });
      m.position.set(-5 + rnd() * 120, -2 + rnd() * 14, -9 - rnd() * 14);
      m.scale.set(0.4 + rnd() * 1.2);
      root.addChild(m);
      this.floaters.push({ mesh: m, base: m.position.y, speed: 0.3 + rnd() });
    }

    // ---- cards (paper cutouts)
    const S = this.sprites;
    for (const dc of state.level.decor) {
      if (dc.kind !== 'tree') continue;
      const c = this.card(S.tree, 2.6 * dc.scale, 3.6 * dc.scale, 0.02);
      c.root.position.set(dc.x, dc.y, dc.z);
      root.addChild(c.root);
      this.cards.push(c);
    }
    this.hero = this.card(S.hero, 2.1, 2.1, 0.06);
    root.addChild(this.hero.root);
    this.enemyCards = state.level.enemies.map((e) => {
      const c = e.kind === 'slime' ? this.card(S.slime, 1.2, 1.2, 0.08) : this.card(S.spikes, 1.1, 1.1, 0.07);
      root.addChild(c.root);
      return c;
    });
    this.deadTimers = state.level.enemies.map(() => 0);
    this.pickupCards = state.level.pickups.map((p, i) => {
      const c = p.kind === 'coin' ? this.card(S.coin, 0.75, 0.75, 0.5) : this.card(S.crystal, 1.15, 1.15, 0.5);
      c.root.position.set(p.x, p.y, p.z);
      root.addChild(c.root);
      if (p.kind === 'crystal') {
        const l = new PointLight({ color: i % 2 ? NEON_CYAN : NEON_PINK, intensity: 14, range: 6 });
        l.position.set(p.x, p.y + 0.3, p.z + 0.8);
        root.addChild(l);
        this.crystalLights.set(i, l);
      }
      return c;
    });
    this.flagCards = state.level.checkpoints.map((c) => {
      const card = this.card(S.flagOff, 1.8, 2.8, 0.0);
      card.root.position.set(c.x, c.y, c.z);
      root.addChild(card.root);
      return { card, lit: false };
    });

    // ---- portal (true 3D object)
    const po = state.level.portal;
    this.portalGroup.position.set(po.x, po.y + 1.9, po.z);
    this.portalRing = new Mesh3D({ geometry: new TorusGeometry({ radius: 1.7, tube: 0.22, radialSegments: 16, tubularSegments: 48 }), material: this.mat('glowViolet') });
    this.portalDisc = new Mesh3D({ geometry: new CylinderGeometry({ radiusTop: 1.55, radiusBottom: 1.55, height: 0.08, radialSegments: 40 }), material: this.mat('portalDisc') });
    this.portalDisc.rotation.set(Math.PI / 2, 0, 0);
    this.portalGroup.addChild(this.portalRing, this.portalDisc);
    const orbGeo = new SphereGeometry({ radius: 0.16, widthSegments: 8, heightSegments: 6 });
    for (let i = 0; i < 8; i++) {
      const o = new Mesh3D({ geometry: orbGeo, material: this.mat(i % 2 ? 'glowCyan' : 'glowPink') });
      this.portalGroup.addChild(o);
      this.orbiters.push(o);
    }
    const portalLight = new PointLight({ color: NEON_VIOLET, intensity: 60, range: 14 });
    portalLight.position.set(0, 0, 1.5);
    this.portalGroup.addChild(portalLight);
    root.addChild(this.portalGroup);
    // base for the portal
    const pedestal = this.cube(4, 0.3, 3, this.mat('neonBody'), true);
    pedestal.position.set(po.x, po.y + 0.15, po.z);
    root.addChild(pedestal);

    // camera starts on the player
    this.camTarget.x = state.player.pos.x;
    this.camTarget.y = state.player.pos.y + 1.5;
    this.camTarget.z = state.player.pos.z;
  }

  private readonly cards: Card[] = [];
  private readonly mats = new Map<string, Material3D>();

  private mat(name: string): Material3D {
    let m = this.mats.get(name);
    if (m) return m;
    const glow = (color: number, strength = 3) => new Material3D({ baseColor: color, roughness: 0.4, emissive: { color, strength } });
    switch (name) {
      case 'dirt': m = new Material3D({ baseColor: 0x5b3a78, roughness: 0.85, metallic: 0 }); break;
      case 'grass': m = new Material3D({ baseColor: 0x3be08a, roughness: 0.7, emissive: { color: 0x0b6b3a, strength: 0.25 } }); break;
      case 'stone': m = new Material3D({ baseColor: 0x8a84c9, roughness: 0.75 }); break;
      case 'neon': m = new Material3D({ baseColor: 0x2de2ff, roughness: 0.35, emissive: { color: 0x0a7a99, strength: 1.2 } }); break;
      case 'neonBody': m = new Material3D({ baseColor: 0x2a2468, roughness: 0.5, metallic: 0.4 }); break;
      case 'pillar': m = new Material3D({ baseColor: 0x241a5a, roughness: 0.6, metallic: 0.3 }); break;
      case 'mountain': m = new Material3D({ baseColor: 0x1d1650, roughness: 0.9, emissive: { color: 0x150e3a, strength: 0.5 } }); break;
      case 'star': m = glow(0xcfe6ff, 4); break;
      case 'glowCyan': m = glow(NEON_CYAN, 4); break;
      case 'glowPink': m = glow(NEON_PINK, 4); break;
      case 'glowViolet': m = glow(NEON_VIOLET, 4); break;
      case 'portalDisc': m = new Material3D({ baseColor: 0xb06bff, alpha: 0.5, alphaMode: 'blend', roughness: 0.2, emissive: { color: 0x8a3dff, strength: 1.1 }, doubleSided: true }); break;
      default: m = new Material3D({ baseColor: 0xffffff });
    }
    this.mats.set(name, m);
    return m;
  }

  private cube(w: number, h: number, d: number, material: Material3D, shadows: boolean): Mesh3D {
    return new Mesh3D({ geometry: new CubeGeometry({ width: w, height: h, depth: d }), material, castShadow: shadows, receiveShadow: true });
  }

  private cardMaterial(tex: Texture): Material3D {
    let m = this.cardMats.get(tex);
    if (!m) {
      m = new Material3D({ baseColorTexture: tex, alphaMode: 'mask', alphaCutoff: 0.5, doubleSided: true, roughness: 0.9, metallic: 0 });
      this.cardMats.set(tex, m);
    }
    return m;
  }

  /** A vertical paper card standing in 3D space; `feet` = fraction of the card below the "ground" line */
  private card(tex: Texture, w: number, h: number, feet: number): Card {
    const root = new Container3D();
    const mesh = new Mesh3D({ geometry: this.cardGeo, material: this.cardMaterial(tex), castShadow: false, receiveShadow: false });
    mesh.scale.set(w, h, 1);
    mesh.position.set(0, h / 2 - feet * h, 0);
    root.addChild(mesh);
    const shadow = new Mesh3D({ geometry: this.cardGeo, material: this.shadowMat() });
    shadow.rotation.set(-Math.PI / 2, 0, 0);
    shadow.scale.set(w * 0.8, w * 0.8, 1);
    shadow.visible = false;
    this.view.root.addChild(shadow);
    return { root, mesh, h, shadow };
  }

  private shadowMaterial?: Material3D;
  private shadowMat(): Material3D {
    if (!this.shadowMaterial) {
      this.shadowMaterial = new Material3D({ baseColorTexture: this.sprites.shadow, alphaMode: 'blend', doubleSided: true, roughness: 1, metallic: 0 });
      this.shadowMaterial.toneMapped = false;
    }
    return this.shadowMaterial;
  }

  /** Maps game events to visual reactions */
  onEvents(events: GameEvent[]): void {
    for (const e of events) if (e === 'land') this.squash = 0.28;
    else if (e === 'jump') this.squash = -0.2;
    else if (e === 'stomp') this.squash = -0.25;
  }

  /** After restartGame(): bring dead enemies, pickups and camera back */
  reset(state: GameState): void {
    this.deadTimers.fill(0);
    for (const c of this.enemyCards) c.root.visible = true;
    for (const l of this.crystalLights.values()) l.visible = true;
    this.camTarget.x = state.player.pos.x;
    this.camTarget.y = state.player.pos.y + 1.8;
    this.camTarget.z = state.player.pos.z;
  }

  toggleLights(): boolean {
    this.lightsOn = !this.lightsOn;
    this.moon.visible = this.lightsOn;
    this.neonA.visible = this.neonB.visible = this.lightsOn;
    return this.lightsOn;
  }

  private placeShadow(c: Card, state: GameState, x: number, y: number, z: number, size: number): void {
    const g = groundHeightBelow(state, x, z, y);
    c.shadow.visible = g !== null && c.root.visible;
    if (g === null) return;
    const lift = Math.max(0, y - g);
    const s = size * Math.max(0.4, 1 - lift * 0.12);
    c.shadow.position.set(x, g + 0.03, z);
    c.shadow.scale.set(s, s, 1);
  }

  update(state: GameState, rig: CameraRig, dt: number): void {
    this.t += dt;
    const t = this.t;
    const r = clampRig(rig);
    const p = state.player;

    state.level.platforms.forEach((_, i) => {
      const o = state.platformOffset[i];
      this.platformHolders[i].position.set(o.x, o.y, o.z);
    });

    // camera: smooth follow with a little look-ahead (real 3D parallax as everything moves in depth)
    const k = damp(5, dt);
    const lead = Math.max(-1, Math.min(1, p.vel.x / 6.5)) * 1.5;
    this.camTarget.x += (p.pos.x + lead - this.camTarget.x) * k;
    this.camTarget.y += (p.pos.y + 1.8 - this.camTarget.y) * damp(3, dt);
    this.camTarget.z += (p.pos.z * 0.6 - this.camTarget.z) * k;
    const off = cameraOffset(r);
    const cam = this.view.camera;
    cam.position.set(this.camTarget.x + off.x, this.camTarget.y + off.y, this.camTarget.z + off.z);
    cam.lookAt(this.camTarget);
    const yaw = r.azimuth;

    // lights follow the hero
    this.playerLight.position.set(p.pos.x, p.pos.y + 2.4, p.pos.z + 1.6);
    this.neonA.position.set(p.pos.x - 5 + Math.sin(t * 0.9) * 2, p.pos.y + 3.5 + Math.sin(t * 1.3), p.pos.z - 2.5);
    this.neonB.position.set(p.pos.x + 5 + Math.cos(t * 0.7) * 2, p.pos.y + 3 + Math.cos(t * 1.1), p.pos.z + 3);
    this.moon.position.set(p.pos.x, p.pos.y + 10, p.pos.z);

    // hero paper-doll: face camera, flip by heading, wobble & squash/stretch
    const right = { x: Math.cos(yaw), z: -Math.sin(yaw) };
    const along = p.vel.x * right.x + p.vel.z * right.z;
    if (Math.abs(along) > 0.4) this.lastHeading = along > 0 ? 1 : -1;
    this.turn += ((this.lastHeading > 0 ? 0 : Math.PI) - this.turn) * damp(14, dt);
    const speed = Math.min(1, Math.hypot(p.vel.x, p.vel.z) / 6.5);
    this.squash += (0 - this.squash) * damp(10, dt);
    const wobble = p.grounded ? Math.sin(t * 15) * 0.16 * speed : -p.vel.y * 0.006;
    const bounce = p.grounded ? Math.abs(Math.sin(t * 15)) * 0.08 * speed : 0;
    const stretch = Math.max(-0.2, Math.min(0.2, p.vel.y * 0.012));
    const sy = 1 + this.squash + stretch + bounce;
    this.hero.root.position.set(p.pos.x, p.pos.y, p.pos.z);
    this.hero.root.rotation.set(0, yaw + this.turn, wobble);
    this.hero.root.scale.set(1 - this.squash * 0.6 - stretch * 0.5, sy, 1);
    this.hero.root.visible = p.invuln <= 0 || Math.floor(t * 14) % 2 === 0;
    this.hero.shadow.rotation.set(-Math.PI / 2, 0, 0);
    this.placeShadow(this.hero, state, p.pos.x, p.pos.y, p.pos.z, 1.1);

    // enemies
    state.enemies.forEach((e, i) => {
      const c = this.enemyCards[i];
      if (!e.alive) {
        this.deadTimers[i] += dt;
        const f = Math.max(0, 1 - this.deadTimers[i] * 4);
        c.root.scale.set(1 + (1 - f) * 0.6, Math.max(0.02, f * 0.4), 1);
        if (f <= 0) (c.root.visible = false), (c.shadow.visible = false);
        return;
      }
      const slime = e.def.kind === 'slime';
      const hop = slime ? Math.abs(Math.sin(t * 5 + i)) * 0.25 : 0;
      c.root.position.set(e.x, e.def.y + hop, e.def.z);
      c.root.rotation.set(0, yaw, slime ? Math.sin(t * 6 + i) * 0.08 : 0);
      const sq = slime ? 1 + Math.sin(t * 10 + i) * 0.07 : 1;
      c.root.scale.set(1 / sq, sq, 1);
      this.placeShadow(c, state, e.x, e.def.y + hop, e.def.z, 0.9);
    });

    // pickups spin as paper discs and bob
    state.level.pickups.forEach((pk, i) => {
      const c = this.pickupCards[i];
      const taken = state.taken[i];
      c.root.visible = !taken;
      this.crystalLights.get(i)?.visible && taken && (this.crystalLights.get(i)!.visible = false);
      if (taken) return;
      const spin = Math.cos(t * (pk.kind === 'coin' ? 3.2 : 1.8) + i);
      c.root.position.set(pk.x, pk.y + Math.sin(t * 2 + i) * 0.12, pk.z);
      c.root.rotation.set(0, yaw, 0);
      c.root.scale.set(Math.max(0.12, Math.abs(spin)), 1, 1);
    });

    // checkpoint flags
    this.flagCards.forEach((f, i) => {
      const reached = state.reached[i];
      if (reached !== f.lit) {
        f.lit = reached;
        f.card.mesh.material = this.cardMaterial(reached ? this.sprites.flagOn : this.sprites.flagOff);
      }
      f.card.root.rotation.set(0, yaw, Math.sin(t * 2 + i) * 0.03);
    });

    // trees stay planted but turn to the camera (cylindrical billboard)
    for (const c of this.cards) c.root.rotation.set(0, yaw, 0);

    // portal
    const open = state.crystals >= state.level.portal.crystalsNeeded;
    this.portalRing.rotation.set(0, t * 0.8, t * 0.3);
    this.portalDisc.rotation.set(Math.PI / 2, 0, -t * 1.5);
    this.portalDisc.scale.set(open ? 1 + Math.sin(t * 4) * 0.04 : 0.55, 1, open ? 1 + Math.sin(t * 4) * 0.04 : 0.55);
    this.portalGroup.position.y = state.level.portal.y + 1.9 + Math.sin(t * 1.5) * 0.15;
    this.orbiters.forEach((o, i) => {
      const a = t * (open ? 2.2 : 0.8) + (i / this.orbiters.length) * Math.PI * 2;
      o.position.set(Math.cos(a) * 2.2, Math.sin(a) * 2.2, Math.sin(a * 2) * 0.5);
    });

    for (const f of this.floaters) f.mesh.position.y = f.base + Math.sin(t * f.speed) * 0.6;
  }
}
