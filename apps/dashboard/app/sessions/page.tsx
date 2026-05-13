import { getSessions, classificationBg, formatDuration } from '../../lib/api';
import RefreshControls from '../components/RefreshControls';
import Link from 'next/link';
import type { SessionSummary } from '@behave-bio/shared-types';

export const revalidate = 0;

const FILTERS = ['All', 'Human', 'Suspicious', 'Bot'] as const;

interface Props {
  searchParams: { classification?: string; page?: string };
}

export default async function SessionsPage({ searchParams }: Props) {
  const classification =
    searchParams.classification && searchParams.classification !== 'All'
      ? searchParams.classification
      : undefined;
  const page = Number(searchParams.page ?? 1);

  let data;
  try {
    data = await getSessions({ classification, page, limit: 25 });
  } catch {
    return <div className="p-8 text-sm text-text-muted">API unavailable. Start the API server.</div>;
  }

  const { sessions, total } = data;
  const totalPages = Math.ceil(total / 25);

  return (
    <div className="mx-auto max-w-6xl p-8">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="mb-1 text-2xl font-semibold text-text">Sessions</h1>
          <p className="text-sm text-text-muted">{total} sessions captured</p>
        </div>
        <RefreshControls />
      </div>

      <div className="mb-6 flex gap-2">
        {FILTERS.map((f) => {
          const active = (classification ?? 'All') === f;
          const href = f === 'All' ? '/sessions' : `/sessions?classification=${f}`;
          return (
            <Link
              key={f}
              href={href}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors duration-100 ${
                active
                  ? 'border-accent bg-accent text-surface'
                  : 'border-border bg-surface-2 text-text-muted hover:text-text'
              }`}
            >
              {f}
            </Link>
          );
        })}
      </div>

      <div className="overflow-x-auto rounded-xl border border-border bg-surface-2 shadow-card">
        <table className="w-full min-w-[980px] text-sm">
          <thead>
            <tr className="border-b border-border text-xs text-text-muted">
              <th className="px-5 py-3 text-left font-medium">Session</th>
              <th className="px-5 py-3 text-left font-medium">User</th>
              <th className="px-5 py-3 text-left font-medium">Host</th>
              <th className="px-5 py-3 text-left font-medium">Started</th>
              <th className="px-5 py-3 text-left font-medium">Duration</th>
              <th className="px-5 py-3 text-left font-medium">Events</th>
              <th className="px-5 py-3 text-right font-medium">Score</th>
              <th className="px-5 py-3 text-left font-medium">Classification</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {sessions.map((s: SessionSummary) => (
              <tr key={s.id} className="transition-colors duration-75 hover:bg-surface-3">
                <td className="px-5 py-3">
                  <Link href={`/sessions/${s.id}`} className="font-mono text-xs text-accent hover:underline">
                    {s.id.slice(0, 14)}...
                  </Link>
                </td>
                <td className="px-5 py-3 font-mono text-xs text-text-muted">
                  {s.userId ?? 'anonymous'}
                </td>
                <td className="px-5 py-3 font-mono text-xs text-text-muted">
                  {s.hostname ?? 'unknown'}
                </td>
                <td className="px-5 py-3 font-mono text-xs text-text-muted">
                  {new Date(s.startedAt).toLocaleString()}
                </td>
                <td className="px-5 py-3 font-mono text-xs text-text-muted">
                  {formatDuration(s.durationMs ?? 0)}
                </td>
                <td className="px-5 py-3 font-mono text-xs text-text-muted">
                  {s.eventCount ?? '-'}
                </td>
                <td className="px-5 py-3 text-right">
                  <span className="font-mono text-xs tabular-nums">
                    {s.riskScore != null ? Math.round(s.riskScore) : '-'}
                  </span>
                </td>
                <td className="px-5 py-3">
                  {s.classification ? (
                    <span className={`rounded-full border px-2 py-0.5 text-xs ${classificationBg(s.classification)}`}>
                      {s.classification}
                    </span>
                  ) : (
                    <span className="text-xs text-text-muted">Pending...</span>
                  )}
                </td>
              </tr>
            ))}
            {sessions.length === 0 && (
              <tr>
                <td colSpan={8} className="px-5 py-10 text-center text-xs text-text-muted">
                  No sessions match this filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="mt-4 flex justify-end gap-2 text-xs">
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
            <Link
              key={p}
              href={`/sessions?${classification ? `classification=${classification}&` : ''}page=${p}`}
              className={`rounded border px-3 py-1 ${
                p === page
                  ? 'border-accent bg-accent text-surface'
                  : 'border-border bg-surface-2 text-text-muted hover:text-text'
              }`}
            >
              {p}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
