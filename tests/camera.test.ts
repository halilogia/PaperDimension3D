import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_RIG, cameraOffset, cameraRelativeMove, clampRig, damp } from '../src/core/camera.ts';

const near = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-9, `${a} !== ${b}`);

test('default rig looks from +Z, elevated, at the configured distance', () => {
  const o = cameraOffset(DEFAULT_RIG);
  near(o.x, 0);
  assert.ok(o.y > 0 && o.z > 0);
  near(Math.hypot(o.x, o.y, o.z), DEFAULT_RIG.distance);
});

test('controls are camera-relative: right/forward follow the azimuth', () => {
  let m = cameraRelativeMove(1, 0, 0);
  near(m.x, 1);
  near(m.z, 0);
  m = cameraRelativeMove(0, 1, 0); // W = away from the camera = -Z
  near(m.z, -1);
  m = cameraRelativeMove(1, 0, Math.PI / 2); // camera on the +X side: screen-right is -Z
  near(m.x, 0);
  near(m.z, -1);
});

test('rig is clamped and damping is frame-rate independent', () => {
  const r = clampRig({ azimuth: 9, polar: -3, distance: 999 });
  assert.ok(r.azimuth < 1.4 && r.polar > 0 && r.distance <= 26);
  const one = 1 - (1 - damp(5, 1 / 60)) ** 2; // two 60fps steps
  near(one, damp(5, 1 / 30));
});
