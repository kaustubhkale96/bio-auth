export type Classification = 'Human' | 'Suspicious' | 'Bot' | 'Unknown';

export interface SessionSummary {
  id: string;
  userId: string | null;
  hostname: string | null;
  startedAt: string;
  endedAt: string | null;
  riskScore: number | null;
  classification: Classification | null;
  createdAt: string;
  eventCount?: number;
  durationMs?: number;
}

export interface SessionDetail extends SessionSummary {
  features: FeatureRecord[];
  riskFactors: RiskFactorRecord[];
}

export interface FeatureRecord {
  featureName: string;
  featureValue: number;
}

export interface RiskFactorRecord {
  name: string;
  weight: number;
  reason: string;
  evidence: Record<string, unknown>;
}

export interface ReplayData {
  sessionId: string;
  durationMs: number;
  viewport: { width: number; height: number };
  points: ReplayPoint[];
  clicks: ReplayClick[];
  scrolls: ReplayScroll[];
}

export interface ReplayPoint {
  t: number; // ms from session start
  x: number;
  y: number;
}

export interface ReplayClick {
  t: number;
  x: number;
  y: number;
  button: number;
}

export interface ReplayScroll {
  t: number;
  deltaY: number;
  scrollY: number;
}

export interface SessionsListResponse {
  sessions: SessionSummary[];
  total: number;
}
