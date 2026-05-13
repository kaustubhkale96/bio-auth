import { describe, it, expect } from 'vitest';
import { filterEvent } from '../src/privacy';
import type { BehaviorEvent } from '@behave-bio/shared-types';

describe('PrivacyFilter — filterEvent', () => {
  it('strips no fields from a valid mousemove event', () => {
    const event: BehaviorEvent = {
      sessionId: 's1',
      type: 'mousemove',
      ts: 100,
      x: 10,
      y: 20,
      dx: 1,
      dy: -1,
      velocity: 0.5,
    };
    const result = filterEvent(event);
    expect(result).toEqual(event);
  });

  it('strips injected fields from mousemove', () => {
    const event = {
      sessionId: 's1',
      type: 'mousemove',
      ts: 100,
      x: 10,
      y: 20,
      dx: 1,
      dy: -1,
      velocity: 0.5,
      value: 'SHOULD_BE_STRIPPED',
      key: 'a',
      password: 'secret',
    } as unknown as BehaviorEvent;

    const result = filterEvent(event) as Record<string, unknown>;
    expect(result['value']).toBeUndefined();
    expect(result['key']).toBeUndefined();
    expect(result['password']).toBeUndefined();
    expect(result['x']).toBe(10);
  });

  it('strips key field from keydown event', () => {
    const event = {
      sessionId: 's1',
      type: 'keydown',
      ts: 200,
      keyCategory: 'alpha',
      key: 'a',          // actual key char — must be stripped
      code: 'KeyA',      // must be stripped
      value: 'typed text', // must be stripped
    } as unknown as BehaviorEvent;

    const result = filterEvent(event) as Record<string, unknown>;
    expect(result['key']).toBeUndefined();
    expect(result['code']).toBeUndefined();
    expect(result['value']).toBeUndefined();
    expect(result['keyCategory']).toBe('alpha');
    expect(result['ts']).toBe(200);
  });

  it('keyup retains flightTime but strips key char', () => {
    const event = {
      sessionId: 's1',
      type: 'keyup',
      ts: 250,
      keyCategory: 'alpha',
      flightTime: 120,
      key: 'a',
    } as unknown as BehaviorEvent;

    const result = filterEvent(event) as Record<string, unknown>;
    expect(result['key']).toBeUndefined();
    expect(result['flightTime']).toBe(120);
  });

  it('strips value from click target for sensitive elements', () => {
    const event: BehaviorEvent = {
      sessionId: 's1',
      type: 'click',
      ts: 300,
      x: 100,
      y: 200,
      button: 0,
      target: 'input',
    };

    const result = filterEvent(event) as Record<string, unknown>;
    // target must not contain any injected values
    expect(result['target']).toBeDefined();
    expect(typeof result['target']).toBe('string');
    expect((result['target'] as string).length).toBeLessThanOrEqual(80);
  });

  it('strips clipboard and sensitive fields from scroll event', () => {
    const event = {
      sessionId: 's1',
      type: 'scroll',
      ts: 400,
      deltaY: 100,
      scrollY: 500,
      clipboardData: 'SENSITIVE',
      value: 'SENSITIVE',
    } as unknown as BehaviorEvent;

    const result = filterEvent(event) as Record<string, unknown>;
    expect(result['clipboardData']).toBeUndefined();
    expect(result['value']).toBeUndefined();
    expect(result['deltaY']).toBe(100);
  });

  it('strips PII from focus event', () => {
    const event = {
      sessionId: 's1',
      type: 'focus',
      ts: 500,
      targetTag: 'input',
      value: 'my-password',
      data: 'sensitive',
    } as unknown as BehaviorEvent;

    const result = filterEvent(event) as Record<string, unknown>;
    expect(result['value']).toBeUndefined();
    expect(result['data']).toBeUndefined();
    expect(result['targetTag']).toBe('input');
  });
});
