import test from 'node:test';
import assert from 'node:assert/strict';
import { continueFromCheckpoint, createGame, groundHeightBelow, stepGame } from '../src/core/game.ts';
import type { GameState, Input } from '../src/core/game.ts';
import { LEVEL } from '../src/core/level.ts';

const DT = 1 / 120;

test('level data is consistent: unique ids, every pickup/enemy/checkpoint/portal stands above a platform', () => {
  const ids = [...LEVEL.platforms, ...LEVEL.pickups, ...LEVEL.enemies, ...LEVEL.checkpoints].map((o) => o.id);
  assert.equal(new Set(ids).size, ids.length);
  const s = createGame();
  const supported = (x: number, y: number, z: number) => groundHeightBelow(s, x, z, y) !== null;
  for (const p of LEVEL.pickups) assert.ok(supported(p.x, p.y, p.z) && p.y - groundHeightBelow(s, p.x, p.z, p.y)! < 3.5, `pickup ${p.id}`);
  for (const e of LEVEL.enemies) assert.ok(supported(e.x0, e.y + 0.1, e.z) && supported(e.x1, e.y + 0.1, e.z), `enemy ${e.id}`);
  for (const c of LEVEL.checkpoints) assert.ok(supported(c.x, c.y + 0.1, c.z), `checkpoint ${c.id}`);
  assert.ok(supported(LEVEL.portal.x, LEVEL.portal.y + 0.1, LEVEL.portal.z), 'portal');
  assert.equal(LEVEL.pickups.filter((p) => p.kind === 'crystal').length, LEVEL.crystalTotal);
});

/** Greedy bot: chases crystals in order, then the portal; jumps over gaps, steps, enemies. */
function botInput(s: GameState, hold: { t: number }): Input {
  const p = s.player.pos;
  const crystals = LEVEL.pickups.map((k, i) => ({ k, i })).filter(({ k, i }) => k.kind === 'crystal' && !s.taken[i]);
  const target = crystals.length ? crystals[0].k : LEVEL.portal;
  const dx = target.x - p.x;
  const dz = (Math.abs(dx) < 4 ? target.z : 0) - p.z;
  const moveX = Math.max(-1, Math.min(1, dx / 0.4));
  const moveZ = Math.max(-1, Math.min(1, dz / 0.4));
  const dir = Math.sign(dx) || 1;
  let jump = hold.t > 0;
  if (s.player.grounded) {
    const ahead = groundHeightBelow(s, p.x + dir * 0.55, p.z, p.y + 1.6);
    const wall = ahead !== null && ahead > p.y + 0.25;
    const gap = ahead === null;
    const danger = s.enemies.some((e) => e.alive && Math.abs(e.x - p.x) < (e.def.kind === 'spike' ? 1.7 : 2.4) && Math.abs(e.def.z - p.z) < 1 && Math.abs(e.def.y - p.y) < 1);
    if (wall || gap || danger) {
      hold.t = 0.45;
      jump = true;
    }
  }
  hold.t = Math.max(0, hold.t - DT);
  return { moveX, moveZ, jump };
}

test('the level is completable: a bot collects all crystals and reaches the portal', () => {
  const s = createGame();
  const hold = { t: 0 };
  const events = new Set<string>();
  let deaths = 0;
  for (let i = 0; i < 400 / DT && s.status !== 'won'; i++) {
    if (s.status === 'dead') {
      deaths++;
      continueFromCheckpoint(s);
    }
    for (const e of stepGame(s, botInput(s, hold), DT)) events.add(e);
  }
  assert.equal(s.status, 'won', `stuck at x=${s.player.pos.x.toFixed(1)} y=${s.player.pos.y.toFixed(1)} z=${s.player.pos.z.toFixed(1)} t=${s.time.toFixed(0)}s crystals=${s.crystals} deaths=${deaths}`);
  assert.equal(s.crystals, LEVEL.crystalTotal);
  assert.ok(events.has('checkpoint') && events.has('win'));
});
