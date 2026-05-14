import type { EventBatch, BehaviorEvent } from '@behave-bio/shared-types';
import { resolveConfig, type SDKConfig } from './config';
import { SessionManager } from './session';
import { EventCollector } from './collector';
import { QueueManager } from './queue';
import { Transport } from './transport';
import { detectClientHeuristics } from './heuristics';

let _collector: EventCollector | null = null;
let _queue: QueueManager | null = null;
let _session: SessionManager | null = null;
let _transport: Transport | null = null;
let _initialized = false;

function init(rawConfig: SDKConfig): void {
  if (_initialized) {
    console.warn('[BehaviorSDK] Already initialized — call stop() first to reinitialize');
    return;
  }

  const config = resolveConfig(rawConfig);
  _session = new SessionManager(config.userId, config.hostname, config.sessionId);
  _transport = new Transport(config.endpoint, config.debug);

  function sendBatch(events: BehaviorEvent[]): void {
    if (!_session || !_transport) return;
    const batch: EventBatch = {
      sessionId: _session.getSessionId(),
      apiKey: config.apiKey,
      events,
      sessionMeta: {
        ..._session.getMeta(),
        ...detectClientHeuristics(),
      },
    };
    _transport.send(batch);
  }

  _queue = new QueueManager(sendBatch, config.batchSize, config.flushInterval);
  _collector = new EventCollector(_session.getSessionId(), (e) => _queue!.enqueue(e));

  _collector.start();
  _queue.start();
  _initialized = true;

  // Flush on page unload
  window.addEventListener('pagehide', () => _queue?.flush(), { once: true });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) _queue?.flush();
  });

  if (config.debug) {
    console.warn(`[BehaviorSDK] Initialized — session: ${_session.getSessionId()}`);
  }
}

function stop(): void {
  _collector?.stop();
  _queue?.stop();
  _initialized = false;
  _collector = null;
  _queue = null;
  _session = null;
  _transport = null;
}

function flush(): void {
  _queue?.flush();
}

function getSessionId(): string | null {
  return _session?.getSessionId() ?? null;
}

export const BehaviorSDK = { init, stop, flush, getSessionId };
export default BehaviorSDK;
