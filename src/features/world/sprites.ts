// Procedural paper-cutout art: every character is drawn once on a canvas, white "paper" outline included.
import { Texture } from 'pixi.js';

const SIZE = 256;

type Draw = (c: CanvasRenderingContext2D, outline: boolean) => void;

/** Runs `draw` twice: first a fat white silhouette (the paper edge), then the real colors on top. */
function paper(draw: Draw): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const c = canvas.getContext('2d')!;
  c.lineJoin = 'round';
  c.lineCap = 'round';
  draw(c, true);
  draw(c, false);
  return canvas;
}

/** fill with `color`, or — in the outline pass — as a thick off-white stroke + fill */
function shape(c: CanvasRenderingContext2D, outline: boolean, color: string, path: (c: CanvasRenderingContext2D) => void): void {
  c.beginPath();
  path(c);
  if (outline) {
    c.lineWidth = 18;
    c.strokeStyle = '#f4f1ff';
    c.fillStyle = '#f4f1ff';
    c.stroke();
    c.fill();
  } else {
    c.fillStyle = color;
    c.fill();
  }
}

const detail = (c: CanvasRenderingContext2D, outline: boolean, fn: () => void) => {
  if (!outline) fn();
};

function hero(c: CanvasRenderingContext2D, o: boolean): void {
  shape(c, o, '#2a2c78', (g) => (g.roundRect(88, 196, 34, 44, 12), g.roundRect(134, 196, 34, 44, 12)));
  shape(c, o, '#ff4fa3', (g) => g.roundRect(80, 126, 96, 86, 28));
  shape(c, o, '#19e3ff', (g) => g.roundRect(94, 116, 68, 22, 10));
  shape(c, o, '#ffe0bd', (g) => g.arc(128, 92, 50, 0, Math.PI * 2));
  shape(c, o, '#6a45ff', (g) => (g.moveTo(72, 78), g.lineTo(132, 18), g.lineTo(190, 78), g.closePath()));
  shape(c, o, '#6a45ff', (g) => g.ellipse(128, 80, 70, 14, 0, 0, Math.PI * 2));
  shape(c, o, '#19e3ff', (g) => (g.moveTo(132, 18), g.lineTo(168, 2), g.lineTo(150, 34), g.closePath()));
  detail(c, o, () => {
    c.fillStyle = '#1a1030';
    c.beginPath();
    c.ellipse(108, 100, 7, 11, 0, 0, Math.PI * 2);
    c.ellipse(148, 100, 7, 11, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#fff';
    c.beginPath();
    c.arc(110, 95, 3, 0, Math.PI * 2);
    c.arc(150, 95, 3, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = 'rgba(255,90,140,.55)';
    c.beginPath();
    c.ellipse(94, 116, 9, 6, 0, 0, Math.PI * 2);
    c.ellipse(162, 116, 9, 6, 0, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = '#1a1030';
    c.lineWidth = 4;
    c.beginPath();
    c.arc(128, 114, 9, 0.15 * Math.PI, 0.85 * Math.PI);
    c.stroke();
    c.fillStyle = '#ffd34d';
    c.beginPath();
    c.arc(128, 168, 9, 0, Math.PI * 2);
    c.fill();
  });
}

function slime(c: CanvasRenderingContext2D, o: boolean): void {
  shape(c, o, '#58f07a', (g) => {
    g.moveTo(30, 232);
    g.bezierCurveTo(24, 150, 70, 70, 128, 70);
    g.bezierCurveTo(186, 70, 232, 150, 226, 232);
    g.closePath();
  });
  detail(c, o, () => {
    c.fillStyle = 'rgba(255,255,255,.35)';
    c.beginPath();
    c.ellipse(92, 120, 20, 12, -0.6, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#fff';
    c.beginPath();
    c.ellipse(100, 168, 18, 22, 0, 0, Math.PI * 2);
    c.ellipse(156, 168, 18, 22, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#14301c';
    c.beginPath();
    c.arc(104, 172, 9, 0, Math.PI * 2);
    c.arc(152, 172, 9, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = '#14301c';
    c.lineWidth = 7;
    c.beginPath();
    c.moveTo(78, 138);
    c.lineTo(116, 150);
    c.moveTo(178, 138);
    c.lineTo(140, 150);
    c.stroke();
  });
}

function spikes(c: CanvasRenderingContext2D, o: boolean): void {
  for (let i = 0; i < 3; i++) {
    const x = 36 + i * 64;
    shape(c, o, i === 1 ? '#ff4fa3' : '#b66bff', (g) => (g.moveTo(x, 236), g.lineTo(x + 36, 70), g.lineTo(x + 72, 236), g.closePath()));
  }
  detail(c, o, () => {
    c.fillStyle = 'rgba(255,255,255,.4)';
    for (let i = 0; i < 3; i++) {
      const x = 36 + i * 64;
      c.beginPath();
      c.moveTo(x + 36, 80);
      c.lineTo(x + 24, 230);
      c.lineTo(x + 36, 230);
      c.closePath();
      c.fill();
    }
  });
}

function coin(c: CanvasRenderingContext2D, o: boolean): void {
  shape(c, o, '#ffcf3a', (g) => g.arc(128, 128, 86, 0, Math.PI * 2));
  detail(c, o, () => {
    c.strokeStyle = '#d68b00';
    c.lineWidth = 12;
    c.beginPath();
    c.arc(128, 128, 62, 0, Math.PI * 2);
    c.stroke();
    c.fillStyle = '#fff6b0';
    c.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const r = i % 2 ? 16 : 40;
      c.lineTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r);
    }
    c.closePath();
    c.fill();
  });
}

function crystal(c: CanvasRenderingContext2D, o: boolean): void {
  shape(c, o, '#20e6ff', (g) => (g.moveTo(128, 14), g.lineTo(206, 100), g.lineTo(128, 242), g.lineTo(50, 100), g.closePath()));
  detail(c, o, () => {
    const facet = (col: string, pts: number[][]) => {
      c.fillStyle = col;
      c.beginPath();
      pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
      c.closePath();
      c.fill();
    };
    facet('#b9fbff', [[128, 14], [50, 100], [128, 100]]);
    facet('#6c5cff', [[128, 100], [206, 100], [128, 242]]);
    facet('#14b8e8', [[50, 100], [128, 100], [128, 242]]);
  });
}

function tree(c: CanvasRenderingContext2D, o: boolean): void {
  shape(c, o, '#6b3f5a', (g) => g.roundRect(108, 150, 40, 100, 8));
  shape(c, o, '#ff5fc2', (g) => (g.moveTo(128, 6), g.lineTo(206, 120), g.lineTo(50, 120), g.closePath()));
  shape(c, o, '#a45bff', (g) => (g.moveTo(128, 60), g.lineTo(220, 190), g.lineTo(36, 190), g.closePath()));
  detail(c, o, () => {
    c.fillStyle = 'rgba(255,255,255,.25)';
    c.beginPath();
    c.moveTo(128, 20);
    c.lineTo(80, 112);
    c.lineTo(112, 112);
    c.closePath();
    c.fill();
  });
}

function flag(lit: boolean): Draw {
  return (c, o) => {
    shape(c, o, '#c9c3e8', (g) => g.roundRect(104, 20, 14, 224, 6));
    shape(c, o, lit ? '#ffe93a' : '#7a7699', (g) => (g.moveTo(118, 30), g.lineTo(220, 70), g.lineTo(118, 112), g.closePath()));
    detail(c, o, () => {
      c.fillStyle = lit ? '#ff4fa3' : '#5b5878';
      c.beginPath();
      c.arc(160, 70, 12, 0, Math.PI * 2);
      c.fill();
    });
  };
}

export interface Sprites {
  hero: Texture;
  slime: Texture;
  spikes: Texture;
  coin: Texture;
  crystal: Texture;
  tree: Texture;
  flagOff: Texture;
  flagOn: Texture;
  shadow: Texture;
  star: Texture;
}

export function makeSprites(): Sprites {
  const tex = (d: Draw) => Texture.from(paper(d));
  const shadow = document.createElement('canvas');
  shadow.width = shadow.height = 128;
  const sc = shadow.getContext('2d')!;
  const grad = sc.createRadialGradient(64, 64, 0, 64, 64, 62);
  grad.addColorStop(0, 'rgba(0,0,0,.75)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  sc.fillStyle = grad;
  sc.fillRect(0, 0, 128, 128);
  const star = document.createElement('canvas');
  star.width = star.height = 64;
  const st = star.getContext('2d')!;
  const sg = st.createRadialGradient(32, 32, 0, 32, 32, 30);
  sg.addColorStop(0, 'rgba(255,255,255,1)');
  sg.addColorStop(0.3, 'rgba(160,220,255,.8)');
  sg.addColorStop(1, 'rgba(160,220,255,0)');
  st.fillStyle = sg;
  st.fillRect(0, 0, 64, 64);
  return {
    hero: tex(hero),
    slime: tex(slime),
    spikes: tex(spikes),
    coin: tex(coin),
    crystal: tex(crystal),
    tree: tex(tree),
    flagOff: tex(flag(false)),
    flagOn: tex(flag(true)),
    shadow: Texture.from(shadow),
    star: Texture.from(star),
  };
}
