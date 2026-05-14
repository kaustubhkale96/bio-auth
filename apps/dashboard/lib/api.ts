import type {
  SessionSummary,
  SessionDetail,
  ReplayData,
  SessionsListResponse,
} from '@behave-bio/shared-types';

export const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, { cache: 'no-store' });
  if (!res.ok) throw new Error(`API ${path} → ${res.status}`);
  return res.json() as Promise<T>;
}

export async function getSessions(params?: {
  classification?: string;
  page?: number;
  limit?: number;
}): Promise<SessionsListResponse> {
  const qs = new URLSearchParams();
  if (params?.classification) qs.set('classification', params.classification);
  if (params?.page) qs.set('page', String(params.page));
  if (params?.limit) qs.set('limit', String(params.limit));
  const query = qs.toString() ? `?${qs}` : '';
  return get<SessionsListResponse>(`/sessions${query}`);
}

export async function getSession(id: string): Promise<SessionDetail> {
  return get<SessionDetail>(`/sessions/${id}`);
}

export async function getReplay(id: string): Promise<ReplayData> {
  return get<ReplayData>(`/sessions/${id}/replay`);
}

export function formatDuration(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  if (ms < 60_000) return `${(ms / 1000).toFixed(1)}s`;
  const m = Math.floor(ms / 60_000);
  const s = Math.floor((ms % 60_000) / 1000);
  return `${m}m ${s}s`;
}

export function classificationColor(c: SessionSummary['classification']): string {
  switch (c) {
    case 'Human': return 'text-success';
    case 'Suspicious': return 'text-warning';
    case 'Bot': return 'text-danger';
    default: return 'text-text-muted';
  }
}

export function classificationBg(c: SessionSummary['classification']): string {
  switch (c) {
    case 'Human': return 'bg-success/10 text-success border-success/30';
    case 'Suspicious': return 'bg-warning/10 text-warning border-warning/30';
    case 'Bot': return 'bg-danger/10 text-danger border-danger/30';
    default: return 'bg-surface-3 text-text-muted border-border';
  }
}
