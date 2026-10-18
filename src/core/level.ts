// Pure level data. World axes: +X = along the path, +Y = up, +Z = toward the default camera (depth).

export interface Box {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  z0: number;
  z1: number;
}

export type PlatformTheme = 'grass' | 'stone' | 'neon';

export interface MoveDef {
  axis: 'x' | 'y' | 'z';
  amp: number;
  period: number;
  phase?: number;
}

export interface PlatformDef {
  id: string;
  kind: 'block' | 'ramp';
  box: Box;
  /** ramp only: walkable surface height at x0 and at x1 */
  ramp?: { yStart: number; yEnd: number };
  move?: MoveDef;
  theme: PlatformTheme;
}

export interface PickupDef {
  id: string;
  kind: 'coin' | 'crystal';
  x: number;
  y: number;
  z: number;
}

export interface EnemyDef {
  id: string;
  kind: 'slime' | 'spike';
  /** patrol range along X (spikes ignore it) */
  x0: number;
  x1: number;
  y: number;
  z: number;
  speed: number;
}

export interface CheckpointDef {
  id: string;
  x: number;
  y: number;
  z: number;
}

export interface DecorDef {
  kind: 'tree' | 'pillar' | 'star';
  x: number;
  y: number;
  z: number;
  scale: number;
}

export interface LevelDef {
  spawn: { x: number; y: number; z: number };
  platforms: PlatformDef[];
  pickups: PickupDef[];
  enemies: EnemyDef[];
  checkpoints: CheckpointDef[];
  decor: DecorDef[];
  portal: { x: number; y: number; z: number; crystalsNeeded: number };
  crystalTotal: number;
  killY: number;
}

const block = (id: string, x0: number, x1: number, top: number, z0: number, z1: number, theme: PlatformTheme = 'grass', thick = 1.2): PlatformDef => ({
  id,
  kind: 'block',
  box: { x0, x1, y0: top - thick, y1: top, z0, z1 },
  theme,
});

const ramp = (id: string, x0: number, x1: number, yStart: number, yEnd: number, z0: number, z1: number): PlatformDef => ({
  id,
  kind: 'ramp',
  box: { x0, x1, y0: Math.min(yStart, yEnd) - 0.6, y1: Math.max(yStart, yEnd), z0, z1 },
  ramp: { yStart, yEnd },
  theme: 'stone',
});

const platforms: PlatformDef[] = [
  block('ground', -4, 16, 0, -4.5, 4.5, 'grass', 1.6),
  block('stair1', 16, 18, 0.6, -4.5, 4.5, 'stone'),
  block('stair2', 18, 20, 1.2, -4.5, 4.5, 'stone'),
  block('islandB', 20, 28, 1.2, -3.2, 3.2, 'grass', 1.6),
  ramp('rampC', 31, 37, 1.2, 3, -1.6, 1.6),
  block('plateauD', 37, 44, 3, -3.2, 3.2, 'grass', 1.6),
  { ...block('lift', 46.5, 49.5, 3, -1.8, 1.8, 'neon', 0.6), move: { axis: 'x', amp: 2.2, period: 6 } },
  block('plateauF', 53, 62, 3, -3.5, 3.5, 'grass', 1.6),
  block('stair3', 62, 64, 3.8, -4, 4, 'stone'),
  block('stair4', 64, 66, 4.6, -4, 4, 'stone'),
  block('float1', 69, 73, 5.2, -2.2, 2.2, 'neon', 1),
  block('float2', 76, 80, 6, -2.2, 2.2, 'neon', 1),
  block('float3', 83, 87, 6.8, -2.2, 2.2, 'neon', 1),
  ramp('rampI', 89.5, 95.5, 6.8, 8.6, -1.6, 1.6),
  block('summit', 95.5, 108, 8.6, -4.5, 4.5, 'grass', 2),
];

const pickups: PickupDef[] = [];
const addCoins = (prefix: string, x0: number, x1: number, y: number, z: number, n: number) => {
  for (let i = 0; i < n; i++) {
    const t = n === 1 ? 0 : i / (n - 1);
    pickups.push({ id: `${prefix}${i}`, kind: 'coin', x: x0 + (x1 - x0) * t, y, z });
  }
};
addCoins('c1_', 4, 12, 0.9, 0, 5);
addCoins('c2_', 21.5, 26.5, 2.1, 0.5, 4);
addCoins('c3_', 32, 36, 2.6, 0, 3);
addCoins('c4_', 38.5, 42.5, 3.9, 1, 4);
addCoins('c5_', 54.5, 60.5, 3.9, -1, 5);
addCoins('c6_', 69.5, 72.5, 6.1, 0, 3);
addCoins('c7_', 84, 86, 7.7, 0, 3);
addCoins('c8_', 97, 104, 9.5, 2, 6);
pickups.push(
  { id: 'k1', kind: 'crystal', x: 25.5, y: 2.2, z: -2.6 },
  { id: 'k2', kind: 'crystal', x: 57.5, y: 4.2, z: 3 },
  { id: 'k3', kind: 'crystal', x: 78, y: 7.3, z: 0 },
  { id: 'k4', kind: 'crystal', x: 86, y: 8.2, z: 1.2 },
  { id: 'k5', kind: 'crystal', x: 101, y: 9.7, z: -3.6 },
);

export const LEVEL: LevelDef = {
  spawn: { x: 0, y: 0.01, z: 0 },
  platforms,
  pickups,
  enemies: [
    { id: 'e1', kind: 'slime', x0: 6, x1: 12, y: 0, z: 1, speed: 1.6 },
    { id: 'e2', kind: 'slime', x0: 38, x1: 43, y: 3, z: -1, speed: 2 },
    { id: 'e3', kind: 'spike', x0: 57, x1: 57, y: 3, z: 0, speed: 0 },
    { id: 'e4', kind: 'slime', x0: 83.8, x1: 86.2, y: 6.8, z: -1, speed: 1.4 },
    { id: 'e5', kind: 'slime', x0: 98, x1: 104, y: 8.6, z: 0, speed: 2.2 },
    { id: 'e6', kind: 'spike', x0: 23, x1: 23, y: 1.2, z: 0, speed: 0 },
  ],
  checkpoints: [
    { id: 'f1', x: 38.5, y: 3, z: -2.2 },
    { id: 'f2', x: 65, y: 4.6, z: 0 },
    { id: 'f3', x: 96.5, y: 8.6, z: 3 },
  ],
  decor: [
    ...(
      [
        [2, 0],
        [9, 0],
        [14, 0],
        [24, 1.2],
        [40, 3],
        [56, 3],
        [60, 3],
        [98, 8.6],
        [106, 8.6],
      ] as const
    ).map(([x, y], i) => ({ kind: 'tree' as const, x, y, z: -3.4 + (i % 2) * 0.4, scale: 1 + (i % 3) * 0.2 })),
    ...[-6, 30, 50, 70, 90, 110].map((x, i) => ({ kind: 'pillar' as const, x, y: -4, z: -14 - (i % 3) * 5, scale: 1 + (i % 2) })),
  ],
  portal: { x: 106, y: 8.6, z: 0, crystalsNeeded: 3 },
  crystalTotal: 5,
  killY: -12,
};
