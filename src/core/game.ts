// Dependency-free simulation: no rendering, DOM or audio imports. Driven by stepGame(dt).
import { LEVEL } from './level.ts';
import type { Box, EnemyDef, LevelDef, PlatformDef } from './level.ts';

export const PLAYER_RADIUS = 0.32;
export const PLAYER_HEIGHT = 1.1;
export const MAX_HEARTS = 3;
export const GRAVITY = 34;
export const JUMP_SPEED = 12;
export const RUN_SPEED = 6.5;
const STEP_UP = 0.3;
const COYOTE = 0.1;
const JUMP_BUFFER = 0.12;
const SKIN = 1e-3;

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface Input {
  /** world-space intent (already camera-relative), each in [-1, 1]; +z points toward the default camera */
  moveX: number;
  moveZ: number;
  jump: boolean;
}

export type GameEvent =
  | 'jump'
  | 'land'
  | 'coin'
  | 'crystal'
  | 'stomp'
  | 'hurt'
  | 'fall'
  | 'checkpoint'
  | 'portalLocked'
  | 'win'
  | 'gameover';

export type GameStatus = 'playing' | 'dead' | 'won';

export interface PlayerState {
  pos: Vec3; // pos.y = feet
  vel: Vec3;
  grounded: boolean;
  support: number; // platform index the player stands on, -1 otherwise
  facing: 1 | -1;
  hearts: number;
  invuln: number;
  coyote: number;
  jumpBuffer: number;
  jumpPrev: boolean;
  jumping: boolean;
}

export interface EnemyState {
  def: EnemyDef;
  x: number;
  dir: 1 | -1;
  alive: boolean;
}

export interface GameState {
  level: LevelDef;
  time: number;
  status: GameStatus;
  player: PlayerState;
  platformOffset: Vec3[];
  enemies: EnemyState[];
  taken: boolean[];
  reached: boolean[];
  respawn: Vec3;
  score: number;
  coins: number;
  crystals: number;
  portalCooldown: number;
  winTime: number;
}

const v3 = (x = 0, y = 0, z = 0): Vec3 => ({ x, y, z });

export function createGame(level: LevelDef = LEVEL): GameState {
  const s: GameState = {
    level,
    time: 0,
    status: 'playing',
    player: {
      pos: v3(level.spawn.x, level.spawn.y, level.spawn.z),
      vel: v3(),
      grounded: false,
      support: -1,
      facing: 1,
      hearts: MAX_HEARTS,
      invuln: 0,
      coyote: 0,
      jumpBuffer: 0,
      jumpPrev: false,
      jumping: false,
    },
    platformOffset: level.platforms.map(() => v3()),
    enemies: level.enemies.map((def) => ({ def, x: (def.x0 + def.x1) / 2, dir: 1, alive: true })),
    taken: level.pickups.map(() => false),
    reached: level.checkpoints.map(() => false),
    respawn: v3(level.spawn.x, level.spawn.y, level.spawn.z),
    score: 0,
    coins: 0,
    crystals: 0,
    portalCooldown: 0,
    winTime: 0,
  };
  return s;
}

/** Walkable top surface of a ramp at world x */
export function rampHeight(p: PlatformDef, x: number): number {
  const r = p.ramp!;
  const t = (x - p.box.x0) / (p.box.x1 - p.box.x0);
  return r.yStart + (r.yEnd - r.yStart) * Math.min(1, Math.max(0, t));
}

export function platformBox(s: GameState, i: number): Box {
  const b = s.level.platforms[i].box;
  const o = s.platformOffset[i];
  return { x0: b.x0 + o.x, x1: b.x1 + o.x, y0: b.y0 + o.y, y1: b.y1 + o.y, z0: b.z0 + o.z, z1: b.z1 + o.z };
}

/** Highest walkable surface below `fromY` at (x, z); null when there is none (used for blob shadows) */
export function groundHeightBelow(s: GameState, x: number, z: number, fromY: number): number | null {
  let best: number | null = null;
  s.level.platforms.forEach((p, i) => {
    const b = platformBox(s, i);
    if (x < b.x0 || x > b.x1 || z < b.z0 || z > b.z1) return;
    const top = p.kind === 'ramp' ? rampHeight(p, x - s.platformOffset[i].x) : b.y1;
    if (top <= fromY + 0.35 && (best === null || top > best)) best = top;
  });
  return best;
}

function overlapsXZ(p: Vec3, b: Box): boolean {
  return p.x + PLAYER_RADIUS > b.x0 && p.x - PLAYER_RADIUS < b.x1 && p.z + PLAYER_RADIUS > b.z0 && p.z - PLAYER_RADIUS < b.z1;
}

function overlapsY(p: Vec3, b: Box): boolean {
  return p.y < b.y1 - SKIN && p.y + PLAYER_HEIGHT > b.y0 + SKIN;
}

function moveHorizontal(s: GameState, axis: 'x' | 'z', amount: number): void {
  const pl = s.player;
  const p = pl.pos;
  p[axis] += amount;
  s.level.platforms.forEach((plat, i) => {
    if (plat.kind !== 'block') return;
    const b = platformBox(s, i);
    if (!overlapsXZ(p, b) || !overlapsY(p, b)) return;
    if (b.y1 - p.y <= STEP_UP) {
      p.y = b.y1; // tiny ledge: walk up
      return;
    }
    const lo = axis === 'x' ? b.x0 : b.z0;
    const hi = axis === 'x' ? b.x1 : b.z1;
    if (amount > 0) p[axis] = lo - PLAYER_RADIUS;
    else if (amount < 0) p[axis] = hi + PLAYER_RADIUS;
    else p[axis] = p[axis] - lo < hi - p[axis] ? lo - PLAYER_RADIUS : hi + PLAYER_RADIUS;
    pl.vel[axis] = 0;
  });
}

function moveVertical(s: GameState, dt: number): void {
  const pl = s.player;
  const p = pl.pos;
  const prevFeet = p.y;
  pl.grounded = false;
  pl.support = -1;
  p.y += pl.vel.y * dt;

  s.level.platforms.forEach((plat, i) => {
    const b = platformBox(s, i);
    if (plat.kind === 'block') {
      if (!overlapsXZ(p, b)) return;
      if (pl.vel.y <= 0 && prevFeet >= b.y1 - 0.01 && p.y < b.y1 + SKIN) {
        p.y = b.y1;
        pl.vel.y = 0;
        pl.grounded = true;
        pl.support = i;
      } else if (pl.vel.y > 0 && prevFeet + PLAYER_HEIGHT <= b.y0 + 0.01 && p.y + PLAYER_HEIGHT > b.y0) {
        p.y = b.y0 - PLAYER_HEIGHT;
        pl.vel.y = 0;
      }
    } else {
      if (p.x < b.x0 || p.x > b.x1 || p.z < b.z0 - PLAYER_RADIUS || p.z > b.z1 + PLAYER_RADIUS) return;
      const h = rampHeight(plat, p.x - s.platformOffset[i].x) + s.platformOffset[i].y;
      if (pl.vel.y <= 0 && p.y <= h + 0.02 && p.y >= h - 0.7) {
        p.y = h;
        pl.vel.y = 0;
        pl.grounded = true;
        pl.support = i;
      }
    }
  });
}

function respawnPlayer(s: GameState): void {
  const pl = s.player;
  pl.pos = v3(s.respawn.x, s.respawn.y + 0.05, s.respawn.z);
  pl.vel = v3();
  pl.grounded = false;
  pl.support = -1;
  pl.invuln = 1.5;
}

function hurt(s: GameState, fromX: number, ev: GameEvent[]): void {
  const pl = s.player;
  pl.hearts -= 1;
  pl.invuln = 1.5;
  pl.vel.y = 8;
  pl.vel.x = (pl.pos.x >= fromX ? 1 : -1) * 6;
  ev.push('hurt');
  if (pl.hearts <= 0) {
    s.status = 'dead';
    ev.push('gameover');
  }
}

export function stepGame(s: GameState, input: Input, dt: number): GameEvent[] {
  const ev: GameEvent[] = [];
  if (s.status !== 'playing') {
    s.time += dt;
    return ev;
  }
  const pl = s.player;
  const p = pl.pos;
  s.time += dt;

  // moving platforms carry their rider
  s.level.platforms.forEach((plat, i) => {
    if (!plat.move) return;
    const m = plat.move;
    const o = s.platformOffset[i];
    const next = m.amp * Math.sin((s.time / m.period) * Math.PI * 2 + (m.phase ?? 0));
    const d = next - o[m.axis];
    o[m.axis] = next;
    if (pl.support === i) p[m.axis] += d;
  });

  // patrols
  for (const e of s.enemies) {
    if (!e.alive || e.def.kind !== 'slime') continue;
    e.x += e.dir * e.def.speed * dt;
    if (e.x > e.def.x1) (e.x = e.def.x1), (e.dir = -1);
    else if (e.x < e.def.x0) (e.x = e.def.x0), (e.dir = 1);
  }

  // horizontal control
  pl.invuln = Math.max(0, pl.invuln - dt);
  const len = Math.hypot(input.moveX, input.moveZ);
  const nx = len > 1 ? input.moveX / len : input.moveX;
  const nz = len > 1 ? input.moveZ / len : input.moveZ;
  const accel = (pl.grounded ? 70 : 40) * dt;
  const approach = (v: number, target: number) => (v < target ? Math.min(v + accel, target) : Math.max(v - accel, target));
  pl.vel.x = approach(pl.vel.x, nx * RUN_SPEED);
  pl.vel.z = approach(pl.vel.z, nz * RUN_SPEED);
  if (Math.abs(nx) > 0.1) pl.facing = nx > 0 ? 1 : -1;

  // jump (buffer + coyote + variable height)
  if (input.jump && !pl.jumpPrev) pl.jumpBuffer = JUMP_BUFFER;
  pl.jumpPrev = input.jump;
  pl.jumpBuffer = Math.max(0, pl.jumpBuffer - dt);
  pl.coyote = pl.grounded ? COYOTE : Math.max(0, pl.coyote - dt);
  if (pl.jumpBuffer > 0 && pl.coyote > 0) {
    pl.vel.y = JUMP_SPEED;
    pl.jumpBuffer = 0;
    pl.coyote = 0;
    pl.grounded = false;
    pl.support = -1;
    pl.jumping = true;
    ev.push('jump');
  }
  pl.vel.y -= GRAVITY * dt;
  if (!input.jump && pl.vel.y > 0 && pl.jumping) pl.vel.y -= GRAVITY * 1.5 * dt;
  pl.vel.y = Math.max(pl.vel.y, -32);

  // integrate
  const wasGrounded = pl.grounded;
  const fall = pl.vel.y;
  moveHorizontal(s, 'x', pl.vel.x * dt);
  moveHorizontal(s, 'z', pl.vel.z * dt);
  moveVertical(s, dt);
  if (pl.grounded) {
    pl.jumping = false;
    if (!wasGrounded && fall < -8) ev.push('land');
  }

  // fall → lose a heart, back to checkpoint
  if (p.y < s.level.killY) {
    pl.hearts -= 1;
    ev.push('fall');
    if (pl.hearts <= 0) {
      s.status = 'dead';
      ev.push('gameover');
    } else respawnPlayer(s);
    return ev;
  }

  // pickups
  s.level.pickups.forEach((pk, i) => {
    if (s.taken[i]) return;
    const dx = p.x - pk.x;
    const dz = p.z - pk.z;
    const dy = p.y + PLAYER_HEIGHT * 0.5 - pk.y;
    if (dx * dx + dz * dz + dy * dy > 0.9 * 0.9) return;
    s.taken[i] = true;
    if (pk.kind === 'coin') {
      s.coins += 1;
      s.score += 10;
      ev.push('coin');
    } else {
      s.crystals += 1;
      s.score += 100;
      ev.push('crystal');
    }
  });

  // enemies
  for (const e of s.enemies) {
    if (!e.alive) continue;
    const slime = e.def.kind === 'slime';
    const er = slime ? 0.5 : 0.42;
    const eh = slime ? 0.8 : 0.6;
    const dx = p.x - e.x;
    const dz = p.z - e.def.z;
    if (dx * dx + dz * dz > (PLAYER_RADIUS + er) ** 2) continue;
    if (!(p.y < e.def.y + eh && p.y + PLAYER_HEIGHT > e.def.y)) continue;
    if (slime && pl.vel.y < 0 && p.y > e.def.y + eh * 0.4) {
      e.alive = false;
      pl.vel.y = 10;
      pl.jumping = true;
      s.score += 50;
      ev.push('stomp');
    } else if (pl.invuln <= 0) {
      hurt(s, e.x, ev);
      if ((s.status as GameStatus) === 'dead') return ev;
    }
  }

  // checkpoints
  s.level.checkpoints.forEach((c, i) => {
    if (s.reached[i]) return;
    if (Math.hypot(p.x - c.x, p.z - c.z) < 1.2 && Math.abs(p.y - c.y) < 1.5) {
      s.reached[i] = true;
      s.respawn = v3(c.x, c.y, c.z);
      ev.push('checkpoint');
    }
  });

  // portal
  s.portalCooldown = Math.max(0, s.portalCooldown - dt);
  const po = s.level.portal;
  if (Math.hypot(p.x - po.x, p.z - po.z) < 1.3 && Math.abs(p.y - po.y) < 2) {
    if (s.crystals >= po.crystalsNeeded) {
      s.status = 'won';
      s.winTime = s.time;
      s.score += 500 + pl.hearts * 100;
      ev.push('win');
    } else if (s.portalCooldown <= 0) {
      s.portalCooldown = 2.5;
      ev.push('portalLocked');
    }
  }
  return ev;
}

/** After game over: back to the last checkpoint with full hearts; collected items stay collected */
export function continueFromCheckpoint(s: GameState): void {
  s.status = 'playing';
  s.player.hearts = MAX_HEARTS;
  respawnPlayer(s);
}

export function restartGame(s: GameState): void {
  Object.assign(s, createGame(s.level));
}
