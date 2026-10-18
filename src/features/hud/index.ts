import { Application, Container, Graphics, Text } from 'pixi.js';
import type { TextStyleOptions } from 'pixi.js';
import { MAX_HEARTS } from '../../core/game.ts';
import type { GameState } from '../../core/game.ts';

const FONT = 'Consolas, "Courier New", monospace';
const CYAN = 0x19e3ff;
const PINK = 0xff4fa3;

const style = (size: number, fill: number | string, extra: Partial<TextStyleOptions> = {}): TextStyleOptions => ({
  fontFamily: FONT,
  fontSize: size,
  fill,
  fontWeight: 'bold',
  ...extra,
});

function heartPath(g: Graphics, x: number, y: number, s: number): Graphics {
  return g
    .moveTo(x, y + s * 0.35)
    .bezierCurveTo(x - s * 0.9, y - s * 0.3, x - s * 0.5, y - s * 0.95, x, y - s * 0.4)
    .bezierCurveTo(x + s * 0.5, y - s * 0.95, x + s * 0.9, y - s * 0.3, x, y + s * 0.35)
    .closePath();
}

export class Hud {
  readonly root = new Container();
  overButton = false;
  onToggleSound: () => void = () => {};
  onToggleLights: () => void = () => {};

  private readonly title = new Text({
    text: 'PAPER DIMENSION 3D',
    style: style(30, CYAN, { letterSpacing: 4, stroke: { color: 0x7a1fff, width: 5 }, dropShadow: { color: CYAN, blur: 12, distance: 0, alpha: 0.9 } }),
  });
  private readonly sub = new Text({ text: 'PIXIJS 3D · WEBGPU · PAPER CUTOUT DIORAMA', style: style(11, 0xb9a8ff, { letterSpacing: 2 }) });
  private readonly score = new Text({ text: '', style: style(22, 0xffe45c) });
  private readonly counters = new Text({ text: '', style: style(16, 0xe8e4ff) });
  private readonly hearts = new Graphics();
  private readonly hint = new Text({
    text: 'A/D ←→ run   W/S ↑↓ depth   SPACE jump   Q/E or DRAG orbit camera   WHEEL zoom   M sound   L lights   R restart',
    style: style(12, 0xd9d2ff, { dropShadow: { color: 0x000000, blur: 3, distance: 1, alpha: 1 } }),
  });
  private readonly fps = new Text({ text: '', style: style(11, 0x8f86c9) });
  private readonly toastText = new Text({ text: '', style: style(26, 0xffffff, { stroke: { color: 0x2a1470, width: 6 }, align: 'center' }) });
  private readonly overlay = new Container();
  private readonly overlayBg = new Graphics();
  private readonly overlayTitle = new Text({ text: '', style: style(48, 0xffffff, { stroke: { color: 0x2a1470, width: 8 }, align: 'center', letterSpacing: 4 }) });
  private readonly overlayBody = new Text({ text: '', style: style(18, 0xd9d2ff, { align: 'center', lineHeight: 30 }) });
  private readonly buttons: Container[] = [];
  private toastTimer = 0;
  private lastHearts = -1;

  private readonly app: Application;

  constructor(app: Application) {
    this.app = app;
    this.title.position.set(24, 18);
    this.sub.position.set(26, 56);
    this.score.position.set(26, 80);
    this.counters.position.set(26, 112);
    this.hearts.position.set(26, 146);
    this.toastText.anchor.set(0.5);
    this.overlayTitle.anchor.set(0.5);
    this.overlayBody.anchor.set(0.5);
    this.overlay.addChild(this.overlayBg, this.overlayTitle, this.overlayBody);
    this.overlay.visible = false;
    this.root.addChild(this.title, this.sub, this.score, this.counters, this.hearts, this.hint, this.fps, this.toastText, this.overlay);
    this.addButton('SOUND', () => this.onToggleSound());
    this.addButton('LIGHTS', () => this.onToggleLights());
    this.layout();
    app.renderer.on('resize', () => this.layout());
  }

  private addButton(label: string, onTap: () => void): void {
    const c = new Container();
    const bg = new Graphics();
    const draw = (hover: boolean) =>
      bg
        .clear()
        .roundRect(0, 0, 96, 32, 6)
        .fill({ color: PINK, alpha: hover ? 0.4 : 0.14 })
        .stroke({ color: PINK, width: 1.5 });
    draw(false);
    const t = new Text({ text: label, style: style(13, 0xffd0e6) });
    t.anchor.set(0.5);
    t.position.set(48, 16);
    c.addChild(bg, t);
    c.eventMode = 'static';
    c.cursor = 'pointer';
    c.on('pointerover', () => ((this.overButton = true), draw(true)));
    c.on('pointerout', () => ((this.overButton = false), draw(false)));
    c.on('pointertap', onTap);
    this.buttons.push(c);
    this.root.addChild(c);
  }

  layout(): void {
    const { width: w, height: h } = this.app.screen;
    this.hint.position.set(24, h - 28);
    this.fps.position.set(w - 24 - this.fps.width, h - 26);
    this.buttons.forEach((b, i) => b.position.set(w - 24 - 96 * (this.buttons.length - i) - 8 * (this.buttons.length - 1 - i), 20));
    this.toastText.position.set(w / 2, h * 0.2);
    this.overlayBg.clear().rect(0, 0, w, h).fill({ color: 0x07041a, alpha: 0.62 });
    this.overlayTitle.position.set(w / 2, h / 2 - 50);
    this.overlayBody.position.set(w / 2, h / 2 + 30);
    this.hint.style.fontSize = w < 900 ? 10 : 12;
  }

  toast(text: string, color = 0xffffff, seconds = 2): void {
    this.toastText.text = text;
    this.toastText.style.fill = color;
    this.toastTimer = seconds;
  }

  update(state: GameState, fps: number, dt: number): void {
    const need = state.level.portal.crystalsNeeded;
    this.score.text = `SCORE ${String(state.score).padStart(6, '0')}`;
    this.counters.text = `◆ ${state.crystals}/${state.level.crystalTotal} crystals   ● ${state.coins} coins   ${state.crystals >= need ? 'PORTAL OPEN' : `portal needs ${need}`}`;
    this.counters.style.fill = state.crystals >= need ? 0x5cffb0 : 0xe8e4ff;
    this.fps.text = `${fps.toFixed(0)} FPS · ${this.app.renderer.name.toUpperCase()}`;
    if (this.lastHearts !== state.player.hearts) {
      this.lastHearts = state.player.hearts;
      this.hearts.clear();
      for (let i = 0; i < MAX_HEARTS; i++) {
        heartPath(this.hearts, 14 + i * 36, 12, 26).fill({ color: i < state.player.hearts ? PINK : 0x2a2350 }).stroke({ color: 0xffffff, width: 2, alpha: 0.85 });
      }
    }
    this.toastTimer = Math.max(0, this.toastTimer - dt);
    this.toastText.alpha = Math.min(1, this.toastTimer * 2);

    this.overlay.visible = state.status !== 'playing';
    if (state.status === 'won') {
      this.overlayTitle.text = 'DIMENSION CLEARED!';
      this.overlayTitle.style.fill = 0x5cffb0;
      this.overlayBody.text = `Score ${state.score}   ·   Crystals ${state.crystals}/${state.level.crystalTotal}   ·   Time ${state.winTime.toFixed(1)}s\n\nPress R or ENTER to play again`;
    } else if (state.status === 'dead') {
      this.overlayTitle.text = 'GAME OVER';
      this.overlayTitle.style.fill = PINK;
      this.overlayBody.text = 'Press R or ENTER to retry from your checkpoint';
    }
  }
}
