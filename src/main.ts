import { Application } from 'pixi.js';
import '@pixi/3d/webgpu';
import { cameraRelativeMove } from './core/camera.ts';
import { continueFromCheckpoint, createGame, restartGame, stepGame } from './core/game.ts';
import type { GameEvent } from './core/game.ts';
import { Chiptune } from './features/audio/index.ts';
import { Hud } from './features/hud/index.ts';
import { World } from './features/world/index.ts';
import { Controls } from './pipelines/input.ts';

const STEP = 1 / 120;
const MAX_FRAME = 0.1;

const app = new Application();
await app.init({
  preference: new URLSearchParams(location.search).get('renderer') === 'webgl' ? 'webgl' : 'webgpu',
  resizeTo: window,
  backgroundColor: 0x070b19,
  antialias: true,
  resolution: Math.min(window.devicePixelRatio, 2),
  autoDensity: true,
});
document.body.appendChild(app.canvas);
document.getElementById('loading')?.remove();

const state = createGame();
const world = new World(state);
app.stage.addChild(world.view);
const hud = new Hud(app);
app.stage.addChild(hud.root);

const audio = new Chiptune();
const controls = new Controls(app.canvas);
controls.onGesture = () => audio.unlock();
controls.isUiHit = () => hud.overButton;
hud.onToggleSound = () => hud.toast(audio.toggleMute() ? 'SOUND OFF' : 'SOUND ON', 0xffd0e6, 1);
hud.onToggleLights = () => hud.toast(world.toggleLights() ? 'NEON LIGHTS ON' : 'NEON LIGHTS OFF', 0xffd0e6, 1);

function react(events: GameEvent[]): void {
  world.onEvents(events);
  for (const e of events) {
    audio.play(e);
    if (e === 'crystal') hud.toast(`CRYSTAL ${state.crystals}/${state.level.crystalTotal}`, 0x6ff3ff);
    else if (e === 'checkpoint') hud.toast('CHECKPOINT!', 0xffe93a);
    else if (e === 'portalLocked') hud.toast(`PORTAL SEALED — ${state.crystals}/${state.level.portal.crystalsNeeded} CRYSTALS`, 0xff7ab8, 2.5);
    else if (e === 'hurt') hud.toast('OUCH!', 0xff4fa3, 1);
    else if (e === 'fall') hud.toast('FELL OFF THE DIORAMA!', 0xff4fa3, 1.5);
    else if (e === 'win') hud.toast('PORTAL REACHED!', 0x5cffb0, 4);
  }
}

let acc = 0;
app.ticker.add((ticker) => {
  const frame = Math.min(ticker.deltaMS / 1000, MAX_FRAME);
  controls.update(frame);

  if (controls.take('restart')) {
    if (state.status === 'dead') continueFromCheckpoint(state);
    else {
      restartGame(state);
      world.reset(state);
    }
  }
  if (controls.take('mute')) hud.toast(audio.toggleMute() ? 'SOUND OFF' : 'SOUND ON', 0xffd0e6, 1);
  if (controls.take('lights')) hud.toast(world.toggleLights() ? 'NEON LIGHTS ON' : 'NEON LIGHTS OFF', 0xffd0e6, 1);

  acc += frame;
  while (acc >= STEP) {
    acc -= STEP;
    const m = cameraRelativeMove(controls.right, controls.forward, controls.rig.azimuth);
    react(stepGame(state, { moveX: m.x, moveZ: m.z, jump: controls.jump }, STEP));
  }

  world.update(state, controls.rig, frame);
  hud.update(state, app.ticker.FPS, frame);
});

// small debug handle for automated checks
(window as unknown as { __PAPER__: unknown }).__PAPER__ = { state, controls, world };
