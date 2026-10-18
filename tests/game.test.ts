import test from 'node:test';
import assert from 'node:assert/strict';
import { PLAYER_HEIGHT, createGame, continueFromCheckpoint, groundHeightBelow, rampHeight, stepGame } from '../src/core/game.ts';
import type { GameState, Input } from '../src/core/game.ts';
import type { LevelDef } from '../src/core/level.ts';

const DT = 1 / 120;
const idle: Input = { moveX: 0, moveZ: 0, jump: false };

const emptyLevel = (over: Partial<LevelDef> = {}): LevelDef => ({
  spawn: { x: 0, y: 0.01, z: 0 },
  platforms: [{ id: 'g', kind: 'block', box: { x0: -10, x1: 10, y0: -2, y1: 0, z0: -5, z1: 5 }, theme: 'grass' }],
  pickups: [],
  enemies: [],
  checkpoints: [],
  decor: [],
  portal: { x: 8, y: 0, z: 0, crystalsNeeded: 1 },
  crystalTotal: 1,
  killY: -10,
  ...over,
});

const run = (s: GameState, input: Input, seconds: number) => {
  const events: string[] = [];
  for (let i = 0; i < seconds / DT; i++) events.push(...stepGame(s, input, DT));
  return events;
};

test('gravity lands the player on the ground block and stays there', () => {
  const s = createGame(emptyLevel({ spawn: { x: 0, y: 3, z: 0 } }));
  run(s, idle, 2);
  assert.equal(s.player.grounded, true);
  assert.ok(Math.abs(s.player.pos.y) < 1e-6);
});

test('jump rises ~2 units and lands on a raised block; a tall wall blocks walking', () => {
  const level = emptyLevel({
    platforms: [
      { id: 'g', kind: 'block', box: { x0: -10, x1: 10, y0: -2, y1: 0, z0: -5, z1: 5 }, theme: 'grass' },
      { id: 'b', kind: 'block', box: { x0: 2, x1: 4, y0: 0, y1: 1.2, z0: -5, z1: 5 }, theme: 'stone' },
    ],
  });
  const s = createGame(level);
  run(s, idle, 0.5);
  // walking into a 1.2 high wall must stop at its face
  run(s, { moveX: 1, moveZ: 0, jump: false }, 1.5);
  assert.ok(s.player.pos.x <= 2 - 0.32 + 1e-3, `x=${s.player.pos.x}`);
  // jump while holding forward climbs it
  const ev = run(s, { moveX: 0.5, moveZ: 0, jump: true }, 0.3);
  assert.ok(ev.includes('jump'));
  run(s, idle, 0.8);
  assert.ok(Math.abs(s.player.pos.y - 1.2) < 1e-6, `y=${s.player.pos.y}`);
  assert.equal(s.player.grounded, true);
});

test('ramp surface height is linear and the player walks up it', () => {
  const level = emptyLevel({
    platforms: [
      { id: 'g', kind: 'block', box: { x0: -10, x1: 0, y0: -2, y1: 0, z0: -5, z1: 5 }, theme: 'grass' },
      { id: 'r', kind: 'ramp', box: { x0: 0, x1: 6, y0: -0.6, y1: 3, z0: -2, z1: 2 }, ramp: { yStart: 0, yEnd: 3 }, theme: 'stone' },
    ],
  });
  const s = createGame(level);
  assert.equal(rampHeight(level.platforms[1], 3), 1.5);
  run(s, idle, 0.3);
  run(s, { moveX: 1, moveZ: 0, jump: false }, 0.8);
  const x = s.player.pos.x;
  assert.ok(x > 3, `x=${x}`);
  assert.ok(Math.abs(s.player.pos.y - rampHeight(level.platforms[1], x)) < 1e-3);
  assert.equal(s.player.grounded, true);
});

test('pickups are collected once; crystals and coins score differently', () => {
  const s = createGame(
    emptyLevel({
      pickups: [
        { id: 'c', kind: 'coin', x: 0, y: 0.5, z: 0 },
        { id: 'k', kind: 'crystal', x: 0, y: 0.5, z: 0.2 },
      ],
    }),
  );
  const ev = run(s, idle, 1);
  assert.equal(ev.filter((e) => e === 'coin').length, 1);
  assert.equal(ev.filter((e) => e === 'crystal').length, 1);
  assert.equal(s.score, 110);
  assert.equal(s.coins, 1);
  assert.equal(s.crystals, 1);
  assert.equal(run(s, idle, 1).filter((e) => e === 'coin' || e === 'crystal').length, 0);
});

test('stomping a slime kills it and bounces; touching it from the side costs a heart', () => {
  const level = emptyLevel({
    enemies: [
      { id: 'a', kind: 'slime', x0: 0, x1: 0, y: 0, z: 0, speed: 0 },
    ],
    spawn: { x: 0, y: 2.5, z: 0 },
  });
  const s = createGame(level);
  const ev = run(s, idle, 1);
  assert.ok(ev.includes('stomp'));
  assert.equal(s.enemies[0].alive, false);
  assert.equal(s.score, 50);
  assert.equal(s.player.hearts, 3);

  const t = createGame({ ...level, spawn: { x: -2, y: 0.01, z: 0 } });
  run(t, idle, 0.3);
  const hit = run(t, { moveX: 1, moveZ: 0, jump: false }, 1);
  assert.ok(hit.includes('hurt'));
  assert.equal(t.player.hearts, 2);
  assert.ok(t.player.invuln > 0 || hit.length > 0);
});

test('falling costs a heart and respawns at the last checkpoint; 0 hearts = dead, continue restores', () => {
  const level = emptyLevel({
    platforms: [{ id: 'g', kind: 'block', box: { x0: -2, x1: 2, y0: -2, y1: 0, z0: -2, z1: 2 }, theme: 'grass' }],
    checkpoints: [{ id: 'f', x: 1, y: 0, z: 0 }],
  });
  const s = createGame(level);
  run(s, { moveX: 1, moveZ: 0, jump: false }, 0.5);
  assert.deepEqual(s.reached, [true]);
  s.player.pos.x = 30; // walk-off equivalent
  let ev = run(s, idle, 3);
  assert.ok(ev.includes('fall'));
  assert.equal(s.player.hearts, 2);
  assert.ok(Math.abs(s.player.pos.x - 1) < 0.5);
  s.player.hearts = 1;
  s.player.pos.x = 30;
  ev = run(s, idle, 3);
  assert.ok(ev.includes('gameover'));
  assert.equal(s.status, 'dead');
  continueFromCheckpoint(s);
  assert.equal(s.status, 'playing');
  assert.equal(s.player.hearts, 3);
});

test('portal stays sealed without enough crystals, then wins and scores a bonus', () => {
  const level = emptyLevel({
    portal: { x: 0, y: 0, z: 0, crystalsNeeded: 1 },
    pickups: [{ id: 'k', kind: 'crystal', x: 5, y: 0.5, z: 0 }],
  });
  const s = createGame(level);
  const ev = run(s, idle, 0.5);
  assert.ok(ev.includes('portalLocked'));
  assert.equal(s.status, 'playing');
  s.crystals = 1;
  const win = run(s, idle, 3);
  assert.ok(win.includes('win'));
  assert.equal(s.status, 'won');
  assert.equal(s.score, 500 + 300);
});

test('groundHeightBelow ignores surfaces above the query point', () => {
  const s = createGame(emptyLevel());
  assert.equal(groundHeightBelow(s, 0, 0, 5), 0);
  assert.equal(groundHeightBelow(s, 50, 0, 5), null);
  assert.ok(PLAYER_HEIGHT > 0);
});
