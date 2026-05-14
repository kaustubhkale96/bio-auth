import { getSession, getReplay, formatDuration } from '../../../lib/api';
import RiskBadge from '../../components/sessions/RiskBadge';
import RiskFactorList from '../../components/sessions/RiskFactorList';
import ReplayCanvas from '../../components/replay/ReplayCanvas';
import Heatmap from '../../components/replay/Heatmap';
import Link from 'next/link';
import { notFound } from 'next/navigation';

export const revalidate = 0;

const FEATURE_HELP: Record<string, string> = {
  activityDensity: 'How busy the session was. Higher means many actions happened in a short time.',
  avgClickInterval: 'Average time between clicks. Very even or very fast clicking can look automated.',
  avgFlightTime: 'Average time between pressing and releasing a key.',
  avgMouseSpeed: 'Average cursor speed. Extremely fast or perfectly steady movement can be suspicious.',
  burstCount: 'Number of very rapid key presses close together.',
  clickLatency: 'Time between the last mouse movement and a click. Bots often click instantly.',
  focusLossRate: 'How often the browser tab lost focus during the session.',
  hoverBeforeClickRatio: 'How often the cursor moved near a target before clicking it.',
  idleFrequency: 'How often there were long pauses in mouse movement.',
  keyIntervalStdev: 'How much typing rhythm varies. Human typing usually has natural variation.',
  maxMouseSpeed: 'Fastest cursor speed seen in the session.',
  movementVariance: 'How much the cursor direction changed. Low values mean straighter movement.',
  sessionDurationMs: 'Total time covered by the captured events, in milliseconds.',
  speedStdev: 'How much cursor speed changed. Human movement usually speeds up and slows down.',
  totalEvents: 'Total number of captured actions in the session.',
  trajectoryLinearity: 'How straight the cursor path was. Values near 1 mean very straight movement.',
  typingVariance: 'How much time between key presses varied.',
};

function getFeatureHelp(featureName: string): string {
  return FEATURE_HELP[featureName] ?? 'A calculated behavior signal used by the scoring engine.';
}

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
              <div
                key={f.featureName}
                className="group relative rounded-lg border border-border bg-surface-2 px-3 py-2 transition-colors hover:border-accent/50 focus-within:border-accent/50"
                tabIndex={0}
                aria-label={`${f.featureName}: ${getFeatureHelp(f.featureName)}`}
              >
                <div className="flex items-center gap-1">
                  <p className="truncate font-mono text-xs text-text-muted">{f.featureName}</p>
                  <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-border text-[10px] font-semibold text-text-muted">
                    i
                  </span>
                </div>
                <p className="text-sm font-mono text-text tabular-nums">
                  {f.featureValue.toFixed(3)}
                </p>
                <div className="pointer-events-none absolute left-3 top-full z-20 mt-2 w-64 rounded-lg border border-border bg-surface px-3 py-2 text-xs leading-5 text-text-muted opacity-0 shadow-card transition-opacity group-hover:opacity-100 group-focus:opacity-100">
                  {getFeatureHelp(f.featureName)}
                </div>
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
