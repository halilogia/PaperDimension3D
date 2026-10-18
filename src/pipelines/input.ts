// Keyboard + pointer → game intent and camera rig. Camera-relative movement is resolved in main.
import { DEFAULT_RIG, clampRig } from '../core/camera.ts';
import type { CameraRig } from '../core/camera.ts';

const LEFT = ['KeyA', 'ArrowLeft'];
const RIGHT = ['KeyD', 'ArrowRight'];
const FWD = ['KeyW', 'ArrowUp'];
const BACK = ['KeyS', 'ArrowDown'];

export type Action = 'restart' | 'mute' | 'lights' | 'resetCamera';

export class Controls {
  readonly rig: CameraRig = { ...DEFAULT_RIG };
  private readonly down = new Set<string>();
  private readonly actions = new Set<Action>();
  private dragging = false;
  private lastX = 0;
  private lastY = 0;
  /** set by main to veto drags that start on HUD buttons */
  isUiHit: () => boolean = () => false;
  onGesture: () => void = () => {};

  constructor(canvas: HTMLCanvasElement) {
    window.addEventListener('keydown', (e) => {
      this.onGesture();
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code)) e.preventDefault();
      if (!e.repeat) {
        if (e.code === 'KeyR' || e.code === 'Enter') this.actions.add('restart');
        if (e.code === 'KeyM') this.actions.add('mute');
        if (e.code === 'KeyL') this.actions.add('lights');
        if (e.code === 'KeyC') this.actions.add('resetCamera');
      }
      this.down.add(e.code);
    });
    window.addEventListener('keyup', (e) => this.down.delete(e.code));
    window.addEventListener('blur', () => this.down.clear());
    canvas.addEventListener('pointerdown', (e) => {
      this.onGesture();
      if (this.isUiHit()) return;
      this.dragging = true;
      this.lastX = e.clientX;
      this.lastY = e.clientY;
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!this.dragging) return;
      this.rig.azimuth -= (e.clientX - this.lastX) * 0.006;
      this.rig.polar += (e.clientY - this.lastY) * 0.004;
      this.lastX = e.clientX;
      this.lastY = e.clientY;
      Object.assign(this.rig, clampRig(this.rig));
    });
    const stop = () => (this.dragging = false);
    canvas.addEventListener('pointerup', stop);
    canvas.addEventListener('pointercancel', stop);
    canvas.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        this.rig.distance *= 1 + Math.sign(e.deltaY) * 0.08;
        Object.assign(this.rig, clampRig(this.rig));
      },
      { passive: false },
    );
  }

  private axis(neg: string[], pos: string[]): number {
    return (pos.some((k) => this.down.has(k)) ? 1 : 0) - (neg.some((k) => this.down.has(k)) ? 1 : 0);
  }

  get right(): number {
    return this.axis(LEFT, RIGHT);
  }
  get forward(): number {
    return this.axis(BACK, FWD);
  }
  get jump(): boolean {
    return this.down.has('Space');
  }

  take(a: Action): boolean {
    return this.actions.delete(a);
  }

  /** Q/E keyboard camera orbit */
  update(dt: number): void {
    const spin = (this.down.has('KeyE') ? 1 : 0) - (this.down.has('KeyQ') ? 1 : 0);
    if (spin) {
      this.rig.azimuth += spin * 1.6 * dt;
      Object.assign(this.rig, clampRig(this.rig));
    }
    if (this.take('resetCamera')) Object.assign(this.rig, DEFAULT_RIG);
  }
}
