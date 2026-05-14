export interface SessionMeta {
  webdriver: boolean;
  userAgent: string;
  userId?: string;
  hostname?: string;
  viewport: { width: number; height: number };
  startedAt: number;
}

function generateId(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  // Fallback for older environments
  return 'xxxx-xxxx-4xxx-yxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

export class SessionManager {
  private id: string;
  private startedAt: number;
  private userId?: string;
  private hostname?: string;

  constructor(userId?: string, hostname?: string, sessionId?: string) {
    this.id = sessionId ?? generateId();
    this.startedAt = Date.now();
    this.userId = userId;
    this.hostname = hostname;
  }

  getSessionId(): string {
    return this.id;
  }

  getMeta(): SessionMeta {
    return {
      webdriver: Boolean((navigator as unknown as Record<string, unknown>).webdriver),
      userAgent: navigator.userAgent,
      userId: this.userId,
      hostname: this.hostname ?? window.location.hostname,
      viewport: { width: window.innerWidth, height: window.innerHeight },
      startedAt: this.startedAt,
    };
  }
}
