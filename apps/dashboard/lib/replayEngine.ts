import type { ReplayData, ReplayPoint, ReplayClick } from '@behave-bio/shared-types';

export type PlaybackState = 'stopped' | 'playing' | 'paused';

export interface ReplayEngineOptions {
  onFrame: (point: ReplayPoint, progress: number) => void;
  onClick: (click: ReplayClick) => void;
  onEnd: () => void;
}

export class ReplayEngine {
  private data: ReplayData;
  private opts: ReplayEngineOptions;
  private state: PlaybackState = 'stopped';
  private speed = 1;
  private elapsed = 0;          // virtual ms of replay time consumed
  private wallStart = 0;        // Date.now() when last play() was called
  private rafId: number | null = null;
  private pointIdx = 0;
  private clickIdx = 0;

  constructor(data: ReplayData, opts: ReplayEngineOptions) {
    this.data = data;
    this.opts = opts;
  }

  getState(): PlaybackState { return this.state; }
  getProgress(): number {
    return this.data.durationMs > 0 ? this.elapsed / this.data.durationMs : 0;
  }

  setSpeed(s: number): void { this.speed = s; }

  play(): void {
    if (this.state === 'playing') return;
    this.state = 'playing';
    this.wallStart = Date.now() - this.elapsed / this.speed;
    this.tick();
  }

  pause(): void {
    if (this.state !== 'playing') return;
    this.elapsed = (Date.now() - this.wallStart) * this.speed;
    this.state = 'paused';
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  seek(progressFraction: number): void {
    const wasPaused = this.state === 'paused' || this.state === 'stopped';
    this.elapsed = progressFraction * this.data.durationMs;
    this.pointIdx = this.data.points.findIndex((p) => p.t >= this.elapsed);
    if (this.pointIdx < 0) this.pointIdx = this.data.points.length;
    this.clickIdx = this.data.clicks.findIndex((c) => c.t >= this.elapsed);
    if (this.clickIdx < 0) this.clickIdx = this.data.clicks.length;

    if (!wasPaused) {
      this.wallStart = Date.now() - this.elapsed / this.speed;
    }
  }

  stop(): void {
    this.pause();
    this.state = 'stopped';
    this.elapsed = 0;
    this.pointIdx = 0;
    this.clickIdx = 0;
  }

  private tick = (): void => {
    if (this.state !== 'playing') return;

    this.elapsed = (Date.now() - this.wallStart) * this.speed;

    if (this.elapsed >= this.data.durationMs) {
      this.elapsed = this.data.durationMs;
      this.state = 'stopped';
      this.opts.onEnd();
      return;
    }

    // Emit all points up to current elapsed time
    while (
      this.pointIdx < this.data.points.length &&
      this.data.points[this.pointIdx].t <= this.elapsed
    ) {
      const pt = this.data.points[this.pointIdx];
      this.opts.onFrame(pt, this.elapsed / this.data.durationMs);
      this.pointIdx++;
    }

    // Emit clicks
    while (
      this.clickIdx < this.data.clicks.length &&
      this.data.clicks[this.clickIdx].t <= this.elapsed
    ) {
      this.opts.onClick(this.data.clicks[this.clickIdx]);
      this.clickIdx++;
    }

    this.rafId = requestAnimationFrame(this.tick);
  };
}
