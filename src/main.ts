import { Application, Assets, Container, FederatedPointerEvent, Graphics, Rectangle, Text } from 'pixi.js';
import { AmbientLight, Container3D, DirectionalLight, Model3D, PointLight, View3D } from '@pixi/3d';
import type { Scene3DSource } from '@pixi/3d';
import '@pixi/3d/webgpu';
import { OrbitCamera } from '@pixi/3d/extras';

const CYAN = 0x00f0ff;
const PURPLE = 0xb44cff;
const CAM_POS = { x: 0, y: 0.95, z: 2.9 };
const CAM_TARGET = { x: 0, y: 0.7, z: 0 };

const app = new Application();
await app.init({
  preference: 'webgpu',
  resizeTo: window,
  backgroundColor: 0x070b19,
  antialias: true,
  resolution: Math.min(window.devicePixelRatio, 2),
  autoDensity: true,
});
document.body.appendChild(app.canvas);

// ---------------------------------------------------------------- 3D scene
const view3d = new View3D({
  autoResize: true,
  environment: { skyColor: 0x1a2250, groundColor: 0x070b19, intensity: 0.6 },
});
app.stage.addChild(view3d);

const key = new DirectionalLight({ color: 0xfff1e0, intensity: 3.2 });
key.rotation.set(-0.6, 0.7, 0);
const fill = new AmbientLight({ color: 0x6f7dff, intensity: 0.5 });
const rimCyan = new PointLight({ color: CYAN, intensity: 40, range: 8 });
rimCyan.position.set(-1.6, 1.4, -1.8);
const rimPurple = new PointLight({ color: PURPLE, intensity: 40, range: 8 });
rimPurple.position.set(1.7, 0.8, -1.8);
const lights = [key, fill, rimCyan, rimPurple];
view3d.root.addChild(...lights);

// ---------------------------------------------------------------- Gravi
const source = await Assets.load<Scene3DSource>('models/gravi.glb');
const pivot = new Container3D(); // spring/jump target; the model sits inside
const gravi = new Model3D({ source, autoPlay: true });
pivot.addChild(gravi);
view3d.root.addChild(pivot);
if (gravi.player?.animationLabels.includes('Idle')) gravi.player.getState('Idle').loop = true;

view3d.camera.position.set(CAM_POS.x, CAM_POS.y, CAM_POS.z);
const orbit = new OrbitCamera({
  view: view3d,
  target: CAM_TARGET,
  enableDamping: true,
  dampingFactor: 0.08,
  minDistance: 1.8,
  maxDistance: 8,
  enablePan: false,
});
orbit.saveState();

// ---------------------------------------------------------------- spring tracking + jump
const mouse = { x: 0, y: 0 }; // normalized -1..1
window.addEventListener('pointermove', (e) => {
  mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
  mouse.y = (e.clientY / window.innerHeight) * 2 - 1;
});

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const spring = { yaw: 0, pitch: 0, lean: 0 };
let jumpY = 0;
let jumpV = 0;
let squash = 0;
let time = 0;

function jump(power = 3.2): void {
  if (jumpY > 0.02) return;
  jumpV = power;
}

app.ticker.add((ticker) => {
  const dt = Math.min(ticker.deltaMS / 1000, 0.05);
  time += dt;
  const k = 1 - Math.exp(-dt * 6); // frame-rate independent lerp damping

  // body yaw leads, pitch follows the cursor, lean gives the head/body lag
  spring.yaw = lerp(spring.yaw, mouse.x * 0.7, k);
  spring.pitch = lerp(spring.pitch, mouse.y * 0.3, k);
  spring.lean = lerp(spring.lean, mouse.x * 0.18, k * 0.6);
  pivot.rotation.set(spring.pitch, spring.yaw, -spring.lean);

  // jump physics + squash & stretch
  jumpV -= 9.8 * 1.4 * dt;
  jumpY += jumpV * dt;
  if (jumpY <= 0) {
    if (jumpV < -1) squash = Math.min(-jumpV * 0.05, 0.25);
    jumpY = 0;
    jumpV = 0;
  }
  squash = lerp(squash, 0, 1 - Math.exp(-dt * 10));
  const stretch = jumpY > 0 ? Math.min(jumpV * 0.03, 0.12) : 0;
  pivot.position.y = jumpY;
  pivot.scale.set(1 + squash - stretch * 0.5, 1 - squash + stretch, 1 + squash - stretch * 0.5);

  // procedural breathing when no embedded animation is available
  if (!gravi.player) gravi.position.y = Math.sin(time * 2) * 0.02;

  hudUpdate();
});

// ---------------------------------------------------------------- HUD (2D on same canvas)
const hud = new Container();
app.stage.addChild(hud);

const panel = new Graphics();
const title = new Text({
  text: 'Gravi WebGPU Showcase | Powered by PixiJS 3D Beta',
  style: { fill: CYAN, fontFamily: 'Consolas, monospace', fontSize: 18, fontWeight: 'bold', letterSpacing: 1 },
});
const badge = new Text({
  text: `Status: Online | ${app.renderer.name === 'webgpu' ? 'WebGPU Active' : 'WebGL Fallback'}`,
  style: { fill: app.renderer.name === 'webgpu' ? 0x39ff88 : 0xffb347, fontFamily: 'Consolas, monospace', fontSize: 14 },
});
const stats = new Text({ text: '', style: { fill: 0xc7d2ff, fontFamily: 'Consolas, monospace', fontSize: 13 } });
hud.addChild(panel, title, badge, stats);

function makeButton(label: string, color: number, onTap: () => void): Container {
  const c = new Container();
  const w = 130;
  const h = 34;
  const bg = new Graphics();
  const draw = (hover: boolean) =>
    bg
      .clear()
      .roundRect(0, 0, w, h, 8)
      .fill({ color, alpha: hover ? 0.35 : 0.12 })
      .stroke({ color, width: 1.5, alpha: 0.9 });
  draw(false);
  const t = new Text({ text: label, style: { fill: color, fontFamily: 'Consolas, monospace', fontSize: 13, fontWeight: 'bold' } });
  t.anchor.set(0.5);
  t.position.set(w / 2, h / 2);
  c.addChild(bg, t);
  c.eventMode = 'static';
  c.cursor = 'pointer';
  c.on('pointerover', () => draw(true));
  c.on('pointerout', () => draw(false));
  c.on('pointerdown', (e: FederatedPointerEvent) => e.stopPropagation());
  c.on('pointertap', (e: FederatedPointerEvent) => {
    e.stopPropagation();
    onTap();
  });
  return c;
}

let lightingOn = true;
const buttons = [
  makeButton('Reset Camera', CYAN, () => orbit.reset()),
  makeButton('Jump', PURPLE, () => jump()),
  makeButton('Toggle Lighting', 0xffd24a, () => {
    lightingOn = !lightingOn;
    rimCyan.visible = rimPurple.visible = lightingOn;
    key.visible = lightingOn;
  }),
];
buttons.forEach((b, i) => {
  b.position.set(20 + i * 142, 128);
  hud.addChild(b);
});

title.position.set(20, 16);
badge.position.set(20, 48);
stats.position.set(20, 78);
panel
  .roundRect(8, 8, 560, 164, 12)
  .fill({ color: 0x0b1230, alpha: 0.72 })
  .stroke({ color: CYAN, width: 1.5, alpha: 0.8 });

let statTimer = 0;
function hudUpdate(): void {
  statTimer += app.ticker.deltaMS;
  if (statTimer < 250) return;
  statTimer = 0;
  stats.text =
    `FPS: ${app.ticker.FPS.toFixed(0)}  |  Renderer: ${app.renderer.name.toUpperCase()}\n` +
    `Lighting: ${lightingOn ? 'ON' : 'OFF'}  |  Anim: ${gravi.player?.playing ? 'Idle (embedded)' : 'procedural'}`;
}

// click anywhere on the 3D scene (without dragging) → bounce
app.stage.eventMode = 'static';
const syncHit = () => (app.stage.hitArea = new Rectangle(0, 0, app.screen.width, app.screen.height));
syncHit();
app.renderer.on('resize', syncHit);
let down = { x: 0, y: 0 };
app.stage.on('pointerdown', (e) => (down = { x: e.global.x, y: e.global.y }));
app.stage.on('pointertap', (e) => {
  if (Math.hypot(e.global.x - down.x, e.global.y - down.y) < 6) jump();
});
