import type { EventBatch } from '@behave-bio/shared-types';

export class Transport {
  private endpoint: string;
  private debug: boolean;

  constructor(endpoint: string, debug: boolean) {
    this.endpoint = endpoint;
    this.debug = debug;
  }

  send(batch: EventBatch): void {
    const body = JSON.stringify(batch);

    if (this.debug) {
      // eslint-disable-next-line no-console
      console.warn(`[BehaviorSDK] Sending ${batch.events.length} events`);
    }

    // sendBeacon: fire-and-forget, works on page unload
    if (navigator.sendBeacon && body.length < 60_000) {
      const blob = new Blob([body], { type: 'application/json' });
      const sent = navigator.sendBeacon(this.endpoint, blob);
      if (sent) return;
    }

    // fetch fallback with keepalive so it survives page unload
    fetch(this.endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
      keepalive: true,
    }).catch(() => {
      // silently drop — transport errors must not surface to user
    });
  }
}
