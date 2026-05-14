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

    fetch(this.endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
      keepalive: true,
    }).catch((err) => {
      if (this.debug) {
        // eslint-disable-next-line no-console
        console.warn('[BehaviorSDK] Failed to send event batch', err);
      }
    });
  }
}
