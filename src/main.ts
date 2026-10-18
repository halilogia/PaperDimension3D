import { Application, Container, Graphics, Rectangle, Text, TextStyle } from 'pixi.js';
import {
  AmbientLight,
  ConeGeometry,
  Container3D,
  CubeGeometry,
  CylinderGeometry,
  DirectionalLight,
  IcosahedronGeometry,
  Material3D,
  Mesh3D,
  PointLight,
  SphereGeometry,
  TorusGeometry,
  TorusKnotGeometry,
  View3D,
} from '@pixi/3d';
import '@pixi/3d/webgpu';

// ============================================================================
// 1. WEBGPU APPLICATION & CANVAS INITIALIZATION
// ============================================================================
const app = new Application();
await app.init({
  preference: 'webgpu',
  resizeTo: window,
  backgroundColor: 0x050711,
  antialias: true,
  resolution: Math.min(window.devicePixelRatio || 1, 2),
  autoDensity: true,
});
document.body.appendChild(app.canvas);

// ============================================================================
// 2. 3D VIEW & DYNAMIC PBR LIGHTING PIPELINE
// ============================================================================
const view3d = new View3D({
  autoResize: true,
  environment: { skyColor: 0x0e142e, groundColor: 0x050711, intensity: 0.7 },
});
app.stage.addChild(view3d);

const dirLight = new DirectionalLight({ color: 0xffffff, intensity: 3.0 });
dirLight.rotation.set(-0.5, 0.6, 0);

const ambLight = new AmbientLight({ color: 0x3d4b7a, intensity: 0.6 });

const cyanLight = new PointLight({ color: 0x00f0ff, intensity: 60, range: 18 });
cyanLight.position.set(-3, 2, 4);

const magentaLight = new PointLight({ color: 0xff007f, intensity: 60, range: 18 });
magentaLight.position.set(3, 2, 4);

view3d.root.addChild(dirLight, ambLight, cyanLight, magentaLight);

// ============================================================================
// 3. PROCEDURAL MATERIALS (PBR SHADERS)
// ============================================================================
const matHull = new Material3D({
  baseColor: 0x141a29,
  metallic: 0.95,
  roughness: 0.15,
});

const matCockpit = new Material3D({
  baseColor: 0x00f0ff,
  emissive: { color: 0x00f0ff },
  metallic: 0.3,
  roughness: 0.1,
});

const matThruster = new Material3D({
  baseColor: 0xff007f,
  emissive: { color: 0xff007f },
});

const matTunnelCyan = new Material3D({
  baseColor: 0x00e5ff,
  emissive: { color: 0x00e5ff },
  metallic: 0.8,
  roughness: 0.2,
});

const matTunnelMagenta = new Material3D({
  baseColor: 0xff0080,
  emissive: { color: 0xff0080 },
  metallic: 0.8,
  roughness: 0.2,
});

const matHazard = new Material3D({
  baseColor: 0xff2200,
  emissive: { color: 0xff3300 },
  metallic: 0.7,
  roughness: 0.3,
});

const matCore = new Material3D({
  baseColor: 0xffd700,
  emissive: { color: 0xffaa00 },
  metallic: 0.9,
  roughness: 0.1,
});

const matStar = new Material3D({
  baseColor: 0xffffff,
  emissive: { color: 0x88ccff },
});

// ============================================================================
// 4. PROCEDURAL 3D INTERCEPTOR CRAFT
// ============================================================================
const playerCraft = new Container3D();

// Fuselage (Sharp stealth nose pointed forward)
const noseGeom = new ConeGeometry({ radius: 0.45, height: 2.2, radialSegments: 6 });
const noseMesh = new Mesh3D({ geometry: noseGeom, material: matHull });
noseMesh.rotation.x = -Math.PI / 2;
playerCraft.addChild(noseMesh);

// Canopy Cockpit
const cockpitGeom = new SphereGeometry({ radius: 0.28, widthSegments: 12, heightSegments: 12 });
const cockpitMesh = new Mesh3D({ geometry: cockpitGeom, material: matCockpit });
cockpitMesh.position.set(0, 0.2, -0.2);
cockpitMesh.scale.set(0.8, 0.7, 1.8);
playerCraft.addChild(cockpitMesh);

// Delta Wings
const wingGeom = new CubeGeometry({ width: 2.8, height: 0.06, depth: 1.1 });
const wingMesh = new Mesh3D({ geometry: wingGeom, material: matHull });
wingMesh.position.set(0, 0, 0.4);
playerCraft.addChild(wingMesh);

// Dual Thrusters
const thrusterGeom = new CylinderGeometry({
  radiusTop: 0.16,
  radiusBottom: 0.22,
  height: 0.6,
  radialSegments: 10,
});
const leftThruster = new Mesh3D({ geometry: thrusterGeom, material: matThruster });
leftThruster.rotation.x = Math.PI / 2;
leftThruster.position.set(-0.6, 0.05, 0.9);

const rightThruster = new Mesh3D({ geometry: thrusterGeom, material: matThruster });
rightThruster.rotation.x = Math.PI / 2;
rightThruster.position.set(0.6, 0.05, 0.9);

playerCraft.addChild(leftThruster, rightThruster);
view3d.root.addChild(playerCraft);

// ============================================================================
// 5. PROCEDURAL 3D TUNNEL RINGS
// ============================================================================
const TUNNEL_RINGS = 22;
const RING_SPACING = 8;
const tunnelRings: Mesh3D[] = [];
const ringGeom = new TorusGeometry({ radius: 4.2, tube: 0.12, radialSegments: 12, tubularSegments: 24 });

for (let i = 0; i < TUNNEL_RINGS; i++) {
  const isCyan = i % 2 === 0;
  const ring = new Mesh3D({
    geometry: ringGeom,
    material: isCyan ? matTunnelCyan : matTunnelMagenta,
  });
  ring.position.set(0, 0, -i * RING_SPACING);
  view3d.root.addChild(ring);
  tunnelRings.push(ring);
}

// ============================================================================
// 6. PROCEDURAL 3D HAZARDS & ENERGY CORES
// ============================================================================
interface HazardObject {
  mesh: Mesh3D;
  rotSpeed: { x: number; y: number; z: number };
  active: boolean;
}

interface CoreObject {
  mesh: Mesh3D;
  active: boolean;
}

const hazardPool: HazardObject[] = [];
const corePool: CoreObject[] = [];

const hazardGeomA = new IcosahedronGeometry({ radius: 0.8, detail: 0 });
const hazardGeomB = new TorusKnotGeometry({ radius: 0.6, tube: 0.16, tubularSegments: 32, p: 2, q: 3 });
const coreGeom = new SphereGeometry({ radius: 0.4, widthSegments: 12, heightSegments: 12 });

for (let i = 0; i < 8; i++) {
  const mesh = new Mesh3D({
    geometry: i % 2 === 0 ? hazardGeomA : hazardGeomB,
    material: matHazard,
  });
  mesh.visible = false;
  view3d.root.addChild(mesh);
  hazardPool.push({
    mesh,
    rotSpeed: { x: (Math.random() - 0.5) * 3, y: (Math.random() - 0.5) * 4, z: (Math.random() - 0.5) * 2 },
    active: false,
  });
}

for (let i = 0; i < 10; i++) {
  const mesh = new Mesh3D({ geometry: coreGeom, material: matCore });
  mesh.visible = false;
  view3d.root.addChild(mesh);
  corePool.push({ mesh, active: false });
}

// ============================================================================
// 7. HIGH-SPEED STARFIELD PARTICLES
// ============================================================================
const STAR_COUNT = 60;
const stars: Mesh3D[] = [];
const starGeom = new CubeGeometry({ width: 0.08, height: 0.08, depth: 1.2 });

for (let i = 0; i < STAR_COUNT; i++) {
  const star = new Mesh3D({ geometry: starGeom, material: matStar });
  star.position.set(
    (Math.random() - 0.5) * 24,
    (Math.random() - 0.5) * 20,
    -Math.random() * (TUNNEL_RINGS * RING_SPACING)
  );
  view3d.root.addChild(star);
  stars.push(star);
}

// ============================================================================
// 8. PROCEDURAL SYNTH AUDIO (WEB AUDIO API - ZERO EXTERNAL ASSETS)
// ============================================================================
let audioCtx: AudioContext | null = null;

function ensureAudio(): void {
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
}

function playCollectSound(): void {
  if (!audioCtx) return;
  const now = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(587.33, now); // D5
  osc.frequency.exponentialRampToValueAtTime(1174.66, now + 0.15); // D6
  gain.gain.setValueAtTime(0.18, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start(now);
  osc.stop(now + 0.25);
}

function playCrashSound(): void {
  if (!audioCtx) return;
  const now = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(160, now);
  osc.frequency.exponentialRampToValueAtTime(35, now + 0.4);
  gain.gain.setValueAtTime(0.3, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start(now);
  osc.stop(now + 0.45);
}

function playBoostSound(): void {
  if (!audioCtx) return;
  const now = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(220, now);
  osc.frequency.exponentialRampToValueAtTime(880, now + 0.5);
  gain.gain.setValueAtTime(0.25, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start(now);
  osc.stop(now + 0.6);
}

// ============================================================================
// 9. PIXIJS HYBRID 2D SCI-FI HUD & TELEMETRY
// ============================================================================
const hud = new Container();
app.stage.addChild(hud);

// Header Panel Background
const headerBg = new Graphics();
hud.addChild(headerBg);

const titleText = new Text({
  text: '⚡ QUANTUM SURGE 3D | WebGPU Engine Tech Demo',
  style: new TextStyle({
    fontFamily: 'Segoe UI, sans-serif',
    fontSize: 14,
    fontWeight: 'bold',
    fill: '#00f0ff',
    letterSpacing: 1.5,
  }),
});
titleText.position.set(20, 16);
hud.addChild(titleText);

const badgeText = new Text({
  text: 'WEBGPU v8 CORE',
  style: new TextStyle({
    fontFamily: 'monospace',
    fontSize: 11,
    fontWeight: 'bold',
    fill: '#050711',
  }),
});
const badgeBg = new Graphics();
hud.addChild(badgeBg, badgeText);

// Telemetry Stats
const telemetryText = new Text({
  text: 'FPS: 60 | DRAW CALLS: BATCHED | LIGHTS: 4 PBR | OBJECTS: 82',
  style: new TextStyle({
    fontFamily: 'monospace',
    fontSize: 11,
    fill: '#94a3b8',
  }),
});
telemetryText.position.set(20, 42);
hud.addChild(telemetryText);

// In-Game Stats (Score, Multiplier, Distance)
const scoreText = new Text({
  text: 'SCORE: 0000',
  style: new TextStyle({
    fontFamily: 'Segoe UI, sans-serif',
    fontSize: 28,
    fontWeight: '900',
    fill: '#ffffff',
  }),
});
hud.addChild(scoreText);

const multiplierText = new Text({
  text: 'COMBO x1',
  style: new TextStyle({
    fontFamily: 'Segoe UI, sans-serif',
    fontSize: 14,
    fontWeight: 'bold',
    fill: '#ffaa00',
  }),
});
hud.addChild(multiplierText);

// Shield & Boost Gauges
const gaugeContainer = new Container();
hud.addChild(gaugeContainer);
const gaugeGfx = new Graphics();
gaugeContainer.addChild(gaugeGfx);

// Controls / Tips Banner at Bottom
const controlsText = new Text({
  text: 'STEER: [A/D] / [←/→] / MOUSE | BOOST: [SPACEBAR] | FOCUSED ON 100% PURE PIXIJS 3D ENGINE',
  style: new TextStyle({
    fontFamily: 'monospace',
    fontSize: 11,
    fill: '#38bdf8',
  }),
});
hud.addChild(controlsText);

// Camera Mode Button
let cameraMode = 0; // 0 = Third Person, 1 = Cockpit, 2 = Dynamic Follow
const camBtn = new Container();
camBtn.eventMode = 'static';
camBtn.cursor = 'pointer';
const camBtnBg = new Graphics();
const camBtnText = new Text({
  text: '📷 CAMERA: CHASE',
  style: new TextStyle({ fontFamily: 'monospace', fontSize: 11, fontWeight: 'bold', fill: '#00f0ff' }),
});
camBtnText.position.set(12, 6);
camBtn.addChild(camBtnBg, camBtnText);
hud.addChild(camBtn);

camBtn.on('pointerdown', () => {
  ensureAudio();
  cameraMode = (cameraMode + 1) % 3;
  const names = ['📷 CAMERA: CHASE', '📷 CAMERA: COCKPIT', '📷 CAMERA: DYNAMIC'];
  camBtnText.text = names[cameraMode];
});

function resizeHUD(): void {
  const w = window.innerWidth;
  const h = window.innerHeight;

  headerBg.clear();
  headerBg.rect(0, 0, w, 70);
  headerBg.fill({ color: 0x070c1e, alpha: 0.85 });
  headerBg.stroke({ color: 0x1e293b, width: 1 });

  badgeBg.clear();
  badgeBg.roundRect(w - 145, 14, 125, 22, 4);
  badgeBg.fill(0x00f0ff);
  badgeText.position.set(w - 135, 18);

  scoreText.position.set(w - 220, 85);
  multiplierText.position.set(w - 220, 120);

  gaugeContainer.position.set(20, 85);

  controlsText.position.set((w - controlsText.width) / 2, h - 30);
  camBtn.position.set(w - 190, h - 45);
  camBtnBg.clear();
  camBtnBg.roundRect(0, 0, 175, 28, 6);
  camBtnBg.fill({ color: 0x0f172a, alpha: 0.9 });
  camBtnBg.stroke({ color: 0x00f0ff, width: 1 });
}

window.addEventListener('resize', resizeHUD);
resizeHUD();

// ============================================================================
// 10. GAME STATE & INPUT CONTROLS
// ============================================================================
const state = {
  score: 0,
  multiplier: 1,
  comboCount: 0,
  distance: 0,
  speed: 48,
  boostActive: false,
  boostTimer: 0,
  boostGauge: 100,
  shield: 3,
  invulnerableTimer: 0,
  gameOver: false,
};

const keys: Record<string, boolean> = {};
window.addEventListener('keydown', (e) => {
  ensureAudio();
  keys[e.key.toLowerCase()] = true;
  if (e.code === 'Space') {
    e.preventDefault();
    triggerBoost();
  }
});
window.addEventListener('keyup', (e) => {
  keys[e.key.toLowerCase()] = false;
});

const mouse = { x: 0, y: 0 };
window.addEventListener('pointermove', (e) => {
  ensureAudio();
  mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
  mouse.y = (e.clientY / window.innerHeight) * 2 - 1;
});

function triggerBoost(): void {
  if (state.boostGauge >= 30 && !state.boostActive) {
    state.boostActive = true;
    state.boostTimer = 4.0;
    state.boostGauge -= 30;
    playBoostSound();
  }
}

// Craft movement physics
const craftPos = { x: 0, y: 0 };
const craftVel = { x: 0, y: 0 };
const craftRot = { pitch: 0, yaw: 0, roll: 0 };

// ============================================================================
// 11. 60 FPS MAIN LOOP & HYBRID TICKER
// ============================================================================
let spawnTimer = 0;
let fpsTimer = 0;
let frames = 0;
let currentFPS = 60;

app.ticker.add((ticker) => {
  const dt = Math.min(ticker.deltaMS / 1000, 0.05);

  // FPS Calculation
  frames++;
  fpsTimer += dt;
  if (fpsTimer >= 0.5) {
    currentFPS = Math.round(frames / fpsTimer);
    frames = 0;
    fpsTimer = 0;
  }

  // Speed & Boost Handling
  const targetSpeed = state.boostActive ? 95 : 48;
  state.speed += (targetSpeed - state.speed) * dt * 4;
  if (state.boostActive) {
    state.boostTimer -= dt;
    if (state.boostTimer <= 0) state.boostActive = false;
  } else {
    state.boostGauge = Math.min(100, state.boostGauge + dt * 6);
  }

  if (state.invulnerableTimer > 0) {
    state.invulnerableTimer -= dt;
    playerCraft.visible = Math.floor(state.invulnerableTimer * 14) % 2 === 0;
  } else {
    playerCraft.visible = true;
  }

  const travelStep = state.speed * dt;
  state.distance += travelStep;
  state.score += Math.round(travelStep * state.multiplier);

  // Input Handling: Keyboard + Mouse blending
  let moveX = 0;
  let moveY = 0;
  if (keys['a'] || keys['arrowleft']) moveX -= 1;
  if (keys['d'] || keys['arrowright']) moveX += 1;
  if (keys['w'] || keys['arrowup']) moveY += 1;
  if (keys['s'] || keys['arrowdown']) moveY -= 1;

  if (moveX === 0 && moveY === 0) {
    moveX = mouse.x * 1.5;
    moveY = -mouse.y * 1.2;
  }

  const ACCEL = 35;
  const FRICTION = 0.88;
  craftVel.x += moveX * ACCEL * dt;
  craftVel.y += moveY * ACCEL * dt;
  craftVel.x *= Math.pow(FRICTION, dt * 60);
  craftVel.y *= Math.pow(FRICTION, dt * 60);

  craftPos.x += craftVel.x * dt;
  craftPos.y += craftVel.y * dt;

  // Tunnel boundary clamp
  const LIMIT_X = 2.8;
  const LIMIT_Y = 2.2;
  craftPos.x = Math.max(-LIMIT_X, Math.min(LIMIT_X, craftPos.x));
  craftPos.y = Math.max(-LIMIT_Y, Math.min(LIMIT_Y, craftPos.y));

  // Banking rotation
  craftRot.roll = -craftVel.x * 0.18;
  craftRot.pitch = craftVel.y * 0.15;
  craftRot.yaw = -craftVel.x * 0.08;

  playerCraft.position.set(craftPos.x, craftPos.y, 0);
  playerCraft.rotation.set(craftRot.pitch, craftRot.yaw, craftRot.roll);

  // Pulsing Lights following craft
  cyanLight.position.set(craftPos.x - 2.5, craftPos.y + 1.2, 3);
  magentaLight.position.set(craftPos.x + 2.5, craftPos.y + 1.2, 3);

  // Animate Tunnel Rings (Moving toward camera)
  for (let i = 0; i < TUNNEL_RINGS; i++) {
    const ring = tunnelRings[i];
    ring.position.z += travelStep;
    if (ring.position.z > 6) {
      ring.position.z -= TUNNEL_RINGS * RING_SPACING;
    }
    // Subtle undulation
    const wave = Math.sin((ring.position.z + state.distance) * 0.05);
    ring.rotation.z = wave * 0.4;
  }

  // Animate Stars
  for (let i = 0; i < STAR_COUNT; i++) {
    const star = stars[i];
    star.position.z += travelStep * 1.4;
    if (star.position.z > 8) {
      star.position.z = -TUNNEL_RINGS * RING_SPACING;
      star.position.x = (Math.random() - 0.5) * 22;
      star.position.y = (Math.random() - 0.5) * 18;
    }
  }

  // Spawning Hazards & Cores
  spawnTimer += dt;
  if (spawnTimer > 0.8) {
    spawnTimer = 0;
    const spawnZ = -TUNNEL_RINGS * RING_SPACING + 20;

    // Spawn Hazard
    if (Math.random() > 0.3) {
      const freeH = hazardPool.find((h) => !h.active);
      if (freeH) {
        freeH.active = true;
        freeH.mesh.visible = true;
        freeH.mesh.position.set(
          (Math.random() - 0.5) * LIMIT_X * 1.8,
          (Math.random() - 0.5) * LIMIT_Y * 1.8,
          spawnZ
        );
      }
    }

    // Spawn Energy Core
    const freeC = corePool.find((c) => !c.active);
    if (freeC) {
      freeC.active = true;
      freeC.mesh.visible = true;
      freeC.mesh.position.set(
        (Math.random() - 0.5) * LIMIT_X * 1.6,
        (Math.random() - 0.5) * LIMIT_Y * 1.6,
        spawnZ
      );
    }
  }

  // Update Hazards
  for (const h of hazardPool) {
    if (!h.active) continue;
    h.mesh.position.z += travelStep;
    h.mesh.rotation.x += h.rotSpeed.x * dt;
    h.mesh.rotation.y += h.rotSpeed.y * dt;

    // Collision Check with Craft
    const dx = h.mesh.position.x - craftPos.x;
    const dy = h.mesh.position.y - craftPos.y;
    const dz = h.mesh.position.z - 0;
    const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);

    if (dist < 1.1) {
      if (state.boostActive) {
        // Destroy hazard during boost!
        h.active = false;
        h.mesh.visible = false;
        state.score += 500;
        playCrashSound();
      } else if (state.invulnerableTimer <= 0) {
        state.shield--;
        state.invulnerableTimer = 1.6;
        state.multiplier = 1;
        state.comboCount = 0;
        playCrashSound();
        if (state.shield <= 0) {
          state.shield = 3; // soft respawn
        }
      }
    }

    if (h.mesh.position.z > 8) {
      h.active = false;
      h.mesh.visible = false;
    }
  }

  // Update Energy Cores
  for (const c of corePool) {
    if (!c.active) continue;
    c.mesh.position.z += travelStep;
    c.mesh.rotation.y += 3.0 * dt;

    // Pickup Check
    const dx = c.mesh.position.x - craftPos.x;
    const dy = c.mesh.position.y - craftPos.y;
    const dz = c.mesh.position.z - 0;
    const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);

    if (dist < 1.2) {
      c.active = false;
      c.mesh.visible = false;
      state.score += 250 * state.multiplier;
      state.comboCount++;
      state.boostGauge = Math.min(100, state.boostGauge + 12);
      if (state.comboCount % 4 === 0) {
        state.multiplier = Math.min(8, state.multiplier + 1);
      }
      playCollectSound();
    }

    if (c.mesh.position.z > 8) {
      c.active = false;
      c.mesh.visible = false;
    }
  }

  // Camera Management
  if (cameraMode === 0) {
    // Third Person Chase
    view3d.camera.position.set(craftPos.x * 0.4, craftPos.y * 0.4 + 1.4, 5.2);
    view3d.camera.rotation.set(-0.15, 0, 0);
  } else if (cameraMode === 1) {
    // Cockpit First-Person
    view3d.camera.position.set(craftPos.x, craftPos.y + 0.35, -0.2);
    view3d.camera.rotation.set(craftRot.pitch * 0.8, craftRot.yaw * 0.8, craftRot.roll * 0.5);
  } else {
    // Dynamic Cinematic Orbit
    const t = state.distance * 0.02;
    view3d.camera.position.set(Math.sin(t) * 4.5, Math.cos(t * 0.7) * 2.5 + 1.2, 5.5);
    view3d.camera.rotation.set(-0.2, -Math.sin(t) * 0.3, 0);
  }

  // Update HUD Display
  telemetryText.text = `FPS: ${currentFPS} | SPEED: ${Math.round(state.speed * 20)} KM/H | DISTANCE: ${Math.round(state.distance)}M | DRAW CALLS: BATCHED`;
  scoreText.text = `SCORE: ${state.score.toLocaleString()}`;
  multiplierText.text = `COMBO x${state.multiplier} (${state.comboCount} ORBS)`;

  // Draw Shield and Boost Gauges
  gaugeGfx.clear();

  // Shield Icons (3 Neon cyan bars)
  for (let i = 0; i < 3; i++) {
    const active = i < state.shield;
    gaugeGfx.roundRect(i * 32, 0, 26, 8, 2);
    gaugeGfx.fill(active ? 0x00f0ff : 0x1e293b);
  }

  // Boost Bar
  gaugeGfx.roundRect(0, 16, 120, 8, 3);
  gaugeGfx.fill(0x0f172a);
  gaugeGfx.stroke({ color: 0x334155, width: 1 });
  if (state.boostGauge > 0) {
    gaugeGfx.roundRect(1, 17, (state.boostGauge / 100) * 118, 6, 2);
    gaugeGfx.fill(state.boostActive ? 0xff007f : 0xffaa00);
  }
});
