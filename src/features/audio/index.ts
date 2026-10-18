// Web Audio chiptune: square/triangle voices with tiny envelopes. No audio files.
import type { GameEvent } from '../../core/game.ts';

type Wave = OscillatorType;

const NOTE = (n: number) => 440 * Math.pow(2, (n - 69) / 12);

// A-minor-ish arpeggio loop (MIDI notes), one entry per 8th note
const ARP = [57, 64, 69, 64, 60, 67, 72, 67, 55, 62, 67, 62, 59, 66, 71, 66];
const BASS = [45, 45, 48, 48, 43, 43, 47, 47];

export class Chiptune {
  private ctx?: AudioContext;
  private master?: GainNode;
  private musicTimer?: number;
  private step = 0;
  private nextTime = 0;
  muted = false;

  /** must be called from a user gesture */
  unlock(): void {
    if (!this.ctx) {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.35;
      this.master.connect(this.ctx.destination);
      this.startMusic();
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.35;
    return this.muted;
  }

  private tone(freq: number, start: number, dur: number, wave: Wave, vol: number, slideTo?: number): void {
    if (!this.ctx || !this.master) return;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = wave;
    o.frequency.setValueAtTime(freq, start);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, start + dur);
    g.gain.setValueAtTime(0.0001, start);
    g.gain.exponentialRampToValueAtTime(vol, start + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    o.connect(g).connect(this.master);
    o.start(start);
    o.stop(start + dur + 0.02);
  }

  private noise(start: number, dur: number, vol: number): void {
    if (!this.ctx || !this.master) return;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    const g = this.ctx.createGain();
    g.gain.value = vol;
    src.buffer = buf;
    src.connect(g).connect(this.master);
    src.start(start);
  }

  play(e: GameEvent): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    switch (e) {
      case 'jump':
        this.tone(300, t, 0.16, 'square', 0.25, 720);
        break;
      case 'land':
        this.noise(t, 0.06, 0.12);
        break;
      case 'coin':
        this.tone(NOTE(83), t, 0.07, 'square', 0.22);
        this.tone(NOTE(88), t + 0.07, 0.18, 'square', 0.22);
        break;
      case 'crystal':
        [76, 80, 83, 88, 92].forEach((n, i) => this.tone(NOTE(n), t + i * 0.07, 0.2, 'triangle', 0.35));
        break;
      case 'stomp':
        this.tone(200, t, 0.12, 'square', 0.3, 80);
        this.noise(t, 0.08, 0.2);
        break;
      case 'hurt':
        this.tone(260, t, 0.3, 'sawtooth', 0.3, 60);
        break;
      case 'fall':
        this.tone(500, t, 0.5, 'triangle', 0.3, 50);
        break;
      case 'checkpoint':
        [72, 76, 79].forEach((n, i) => this.tone(NOTE(n), t + i * 0.09, 0.15, 'square', 0.22));
        break;
      case 'portalLocked':
        this.tone(150, t, 0.15, 'square', 0.25);
        this.tone(130, t + 0.16, 0.2, 'square', 0.25);
        break;
      case 'win':
        [72, 76, 79, 84, 79, 84, 88, 91].forEach((n, i) => this.tone(NOTE(n), t + i * 0.12, 0.25, 'square', 0.25));
        break;
      case 'gameover':
        [67, 64, 60, 55].forEach((n, i) => this.tone(NOTE(n), t + i * 0.18, 0.3, 'triangle', 0.35));
        break;
    }
  }

  private startMusic(): void {
    if (!this.ctx) return;
    this.nextTime = this.ctx.currentTime + 0.1;
    const spb = 0.19; // seconds per 8th note
    this.musicTimer = window.setInterval(() => {
      if (!this.ctx) return;
      while (this.nextTime < this.ctx.currentTime + 0.3) {
        const i = this.step % ARP.length;
        this.tone(NOTE(ARP[i]), this.nextTime, spb * 0.8, 'square', 0.05);
        if (i % 2 === 0) this.tone(NOTE(BASS[(i / 2) % BASS.length] - 12), this.nextTime, spb * 1.8, 'triangle', 0.16);
        this.nextTime += spb;
        this.step++;
      }
    }, 80);
  }

  dispose(): void {
    if (this.musicTimer) clearInterval(this.musicTimer);
    void this.ctx?.close();
  }
}
