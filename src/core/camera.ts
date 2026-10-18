// Pure orbit-camera math. azimuth 0 = camera on the +Z side looking toward -Z, screen-right = +X.
import type { Vec3 } from './game.ts';

export interface CameraRig {
  azimuth: number;
  polar: number; // elevation above the horizon, radians
  distance: number;
}

export const POLAR_MIN = 0.25;
export const POLAR_MAX = 1.2;
export const DISTANCE_MIN = 7;
export const DISTANCE_MAX = 26;

export const DEFAULT_RIG: CameraRig = { azimuth: 0, polar: 0.62, distance: 10 };

export function clampRig(r: CameraRig): CameraRig {
  return {
    azimuth: Math.max(-1.35, Math.min(1.35, r.azimuth)),
    polar: Math.max(POLAR_MIN, Math.min(POLAR_MAX, r.polar)),
    distance: Math.max(DISTANCE_MIN, Math.min(DISTANCE_MAX, r.distance)),
  };
}

/** Camera position relative to its look-at target */
export function cameraOffset(r: CameraRig): Vec3 {
  const h = Math.cos(r.polar) * r.distance;
  return { x: Math.sin(r.azimuth) * h, y: Math.sin(r.polar) * r.distance, z: Math.cos(r.azimuth) * h };
}

/** Screen-space stick (right, forward) → world X/Z movement for the current azimuth */
export function cameraRelativeMove(right: number, forward: number, azimuth: number): { x: number; z: number } {
  const s = Math.sin(azimuth);
  const c = Math.cos(azimuth);
  return { x: right * c - forward * s, z: -right * s - forward * c };
}

/** Exponential smoothing factor that stays frame-rate independent */
export const damp = (rate: number, dt: number): number => 1 - Math.exp(-rate * dt);
