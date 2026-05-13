import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { QueueManager } from '../src/queue';
import type { BehaviorEvent } from '@behave-bio/shared-types';

function makeEvent(i: number): BehaviorEvent {
  return {
    sessionId: 's1',
    type: 'scroll',
    ts: i * 100,
    deltaY: 10,
    scrollY: i * 10,
  };
}

describe('QueueManager', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('flushes when batchSize is reached', () => {
    const flush = vi.fn();
    const q = new QueueManager(flush, 3, 60000);
    q.start();

    q.enqueue(makeEvent(1));
    q.enqueue(makeEvent(2));
    expect(flush).not.toHaveBeenCalled();

    q.enqueue(makeEvent(3)); // triggers flush at batchSize=3
    expect(flush).toHaveBeenCalledOnce();
    expect(flush.mock.calls[0][0]).toHaveLength(3);
    q.stop();
  });

  it('flushes on interval', () => {
    const flush = vi.fn();
    const q = new QueueManager(flush, 100, 1000);
    q.start();
    q.enqueue(makeEvent(1));

    vi.advanceTimersByTime(1000);
    expect(flush).toHaveBeenCalledOnce();
    q.stop();
  });

  it('flushes remaining events on stop()', () => {
    const flush = vi.fn();
    const q = new QueueManager(flush, 100, 60000);
    q.start();
    q.enqueue(makeEvent(1));
    q.enqueue(makeEvent(2));
    q.stop();

    expect(flush).toHaveBeenCalledOnce();
    expect(flush.mock.calls[0][0]).toHaveLength(2);
  });

  it('does not flush when queue is empty', () => {
    const flush = vi.fn();
    const q = new QueueManager(flush, 10, 1000);
    q.start();
    vi.advanceTimersByTime(1000);
    expect(flush).not.toHaveBeenCalled();
    q.stop();
  });
});
