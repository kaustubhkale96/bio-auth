export interface SDKConfig {
  apiKey: string;
  endpoint: string;
  sessionId?: string;
  userId?: string;
  hostname?: string;
  batchSize?: number;
  flushInterval?: number;
  debug?: boolean;
}

export interface ResolvedConfig {
  apiKey: string;
  endpoint: string;
  sessionId?: string;
  userId?: string;
  hostname?: string;
  batchSize: number;
  flushInterval: number;
  debug: boolean;
}

export function resolveConfig(raw: SDKConfig): ResolvedConfig {
  if (!raw.apiKey) throw new Error('[BehaviorSDK] apiKey is required');
  if (!raw.endpoint) throw new Error('[BehaviorSDK] endpoint is required');

  return {
    apiKey: raw.apiKey,
    endpoint: raw.endpoint,
    sessionId: raw.sessionId?.trim() || undefined,
    userId: raw.userId?.trim() || undefined,
    hostname: raw.hostname?.trim() || undefined,
    batchSize: raw.batchSize ?? 50,
    flushInterval: raw.flushInterval ?? 5000,
    debug: raw.debug ?? false,
  };
}
