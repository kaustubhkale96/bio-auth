import { getSessions } from '../lib/api';
import KpiCard from './components/overview/KpiCard';
import ScoreDistribution from './components/overview/ScoreDistribution';
import ActivityTimeline from './components/overview/ActivityTimeline';
import RefreshControls from './components/RefreshControls';
import Link from 'next/link';
import { API_BASE, classificationBg, formatDuration } from '../lib/api';
import type { SessionSummary } from '@behave-bio/shared-types';

export const revalidate = 0;

export default async function OverviewPage() {
  let data;
  try {
    data = await getSessions({ limit: 100 });
  } catch {
    return (
      <div className="p-8 text-sm text-text-muted">
        Could not reach API at <code className="font-mono text-accent">{API_BASE}</code>.
        Start the API first.
      </div>
    );
  }

  const sessions = data.sessions;
  const total = data.total;

  const scored = sessions.filter((s) => s.riskScore != null);
  const avgScore =
    scored.length > 0
      ? Math.round(scored.reduce((sum, s) => sum + (s.riskScore ?? 0), 0) / scored.length)
      : 0;

  const bots = sessions.filter((s) => s.classification === 'Bot').length;
  const botPct = total > 0 ? Math.round((bots / total) * 100) : 0;
  const suspicious = sessions.filter((s) => s.classification === 'Suspicious').length;
  const recent = sessions.slice(0, 5);

  return (
    <div className="mx-auto max-w-6xl p-8">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="mb-1 text-2xl font-semibold text-text">Overview</h1>
          <p className="text-sm text-text-muted">Behavioral risk across all captured sessions</p>
        </div>
        <RefreshControls />
      </div>

      <div className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <KpiCard label="Total Sessions" value={total} />
        <KpiCard label="Avg Risk Score" value={avgScore} accent />
        <KpiCard label="Bot Sessions" value={`${botPct}%`} sub={`${bots} sessions`} />
        <KpiCard label="Suspicious" value={suspicious} sub="31-60 score range" />
      </div>

      <div className="mb-8 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <ScoreDistribution sessions={sessions} />
        <ActivityTimeline sessions={sessions} />
      </div>

      <div className="rounded-xl border border-border bg-surface-2 shadow-card">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <h3 className="text-sm font-medium text-text">Recent Sessions</h3>
          <Link href="/sessions" className="text-xs text-accent hover:underline">
            View all
          </Link>
        </div>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-xs text-text-muted">
              <th className="px-5 py-3 text-left font-medium">Session ID</th>
              <th className="px-5 py-3 text-left font-medium">User</th>
              <th className="px-5 py-3 text-left font-medium">Host</th>
              <th className="px-5 py-3 text-left font-medium">Duration</th>
              <th className="px-5 py-3 text-left font-medium">Events</th>
              <th className="px-5 py-3 text-left font-medium">Score</th>
              <th className="px-5 py-3 text-left font-medium">Classification</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {recent.map((s: SessionSummary) => (
              <tr key={s.id} className="transition-colors duration-75 hover:bg-surface-3">
                <td className="px-5 py-3">
                  <Link href={`/sessions/${s.id}`} className="font-mono text-xs text-accent hover:underline">
                    {s.id.slice(0, 12)}...
                  </Link>
                </td>
                <td className="px-5 py-3 font-mono text-xs text-text-muted">
                  {s.userId ?? 'anonymous'}
                </td>
                <td className="px-5 py-3 font-mono text-xs text-text-muted">
                  {s.hostname ?? 'unknown'}
                </td>
                <td className="px-5 py-3 font-mono text-xs text-text-muted">
                  {formatDuration(s.durationMs ?? 0)}
                </td>
                <td className="px-5 py-3 font-mono text-xs text-text-muted">
                  {s.eventCount ?? '-'}
                </td>
                <td className="px-5 py-3 font-mono text-xs">
                  {s.riskScore != null ? Math.round(s.riskScore) : '-'}
                </td>
                <td className="px-5 py-3">
                  {s.classification ? (
                    <span className={`rounded-full border px-2 py-0.5 text-xs ${classificationBg(s.classification)}`}>
                      {s.classification}
                    </span>
                  ) : (
                    <span className="text-xs text-text-muted">Scoring...</span>
                  )}
                </td>
              </tr>
            ))}
            {recent.length === 0 && (
              <tr>
                <td colSpan={7} className="px-5 py-8 text-center text-xs text-text-muted">
                  No sessions yet. Browse the demo site or run a simulation.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
