import { getSession, getReplay, formatDuration } from '../../../lib/api';
import RiskBadge from '../../components/sessions/RiskBadge';
import RiskFactorList from '../../components/sessions/RiskFactorList';
import ReplayCanvas from '../../components/replay/ReplayCanvas';
import Heatmap from '../../components/replay/Heatmap';
import Link from 'next/link';
import { notFound } from 'next/navigation';

export const revalidate = 0;

interface Props {
  params: { id: string };
}

export default async function SessionDetailPage({ params }: Props) {
  let session;
  try {
    session = await getSession(params.id);
  } catch {
    notFound();
  }

  let replay = null;
  try {
    replay = await getReplay(params.id);
  } catch {
    // replay data may not be available yet
  }

  return (
    <div className="p-8 max-w-5xl mx-auto">
      {/* Breadcrumb */}
      <nav className="text-xs text-text-muted mb-6 flex items-center gap-2">
        <Link href="/sessions" className="hover:text-text">Sessions</Link>
        <span>›</span>
        <span className="font-mono text-text">{params.id.slice(0, 16)}…</span>
      </nav>

      {/* Header */}
      <div className="bg-surface-2 border border-border rounded-xl p-6 shadow-card mb-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <RiskBadge score={session.riskScore} classification={session.classification} />
          <div className="text-xs text-text-muted space-y-1 font-mono text-right">
            <div>User: {session.userId ?? 'anonymous'}</div>
            <div>Host: {session.hostname ?? 'unknown'}</div>
            <div>Duration: {formatDuration(session.durationMs ?? 0)}</div>
            <div>Events: {session.eventCount ?? '—'}</div>
            <div>Started: {new Date(session.startedAt).toLocaleString()}</div>
          </div>
        </div>
      </div>

      {/* Risk Factors */}
      <section className="mb-6">
        <h2 className="text-sm font-medium text-text-muted uppercase tracking-wider mb-3">
          Risk Breakdown
        </h2>
        <RiskFactorList factors={session.riskFactors} />
      </section>

      {/* Features grid */}
      {session.features.length > 0 && (
        <section className="mb-6">
          <h2 className="text-sm font-medium text-text-muted uppercase tracking-wider mb-3">
            Computed Features
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
            {session.features.map((f) => (
              <div key={f.featureName} className="bg-surface-2 border border-border rounded-lg px-3 py-2">
                <p className="text-xs text-text-muted font-mono truncate">{f.featureName}</p>
                <p className="text-sm font-mono text-text tabular-nums">
                  {f.featureValue.toFixed(3)}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Replay */}
      {replay && replay.points.length > 0 && (
        <section className="mb-6">
          <h2 className="text-sm font-medium text-text-muted uppercase tracking-wider mb-3">
            Mouse Replay
          </h2>
          <ReplayCanvas replay={replay} />
        </section>
      )}

      {/* Heatmap */}
      {replay && replay.points.length > 0 && (
        <section className="mb-6">
          <h2 className="text-sm font-medium text-text-muted uppercase tracking-wider mb-3">
            Cursor Heatmap
          </h2>
          <Heatmap points={replay.points} viewport={replay.viewport} />
        </section>
      )}

      {replay && replay.points.length === 0 && (
        <div className="bg-surface-2 border border-border rounded-xl p-6 text-center text-text-muted text-sm">
          No mouse movement data captured for this session.
        </div>
      )}
    </div>
  );
}
