import type { BehaviorEvent } from '@behave-bio/shared-types';

const MAX_BATCH_BYTES = 60_000; // stay under sendBeacon 64KB limit

export class QueueManager {
  private queue: BehaviorEvent[] = [];
  private onFlush: (events: BehaviorEvent[]) => void;
  private batchSize: number;
  private flushInterval: number;
  private timerId: ReturnType<typeof setInterval> | null = null;

  constructor(
    onFlush: (events: BehaviorEvent[]) => void,
    batchSize: number,
    flushInterval: number
  ) {
    this.onFlush = onFlush;
    this.batchSize = batchSize;
    this.flushInterval = flushInterval;
  }

  start(): void {
    this.timerId = setInterval(() => this.flush(), this.flushInterval);
  }

  stop(): void {
    if (this.timerId !== null) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
    this.flush();
  }

  enqueue(event: BehaviorEvent): void {
    this.queue.push(event);

    const sizeOk = this.estimateBytes() < MAX_BATCH_BYTES;
    if (!sizeOk || this.queue.length >= this.batchSize) {
      this.flush();
    }
  }

  flush(): void {
    if (this.queue.length === 0) return;
    const batch = this.queue.splice(0);
    this.onFlush(batch);
  }

  private estimateBytes(): number {
    return JSON.stringify(this.queue).length;
  }
}
