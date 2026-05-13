import type { RiskFactorRecord } from '@behave-bio/shared-types';

interface Props {
  factors: RiskFactorRecord[];
}

function weightColor(w: number): string {
  if (w >= 30) return 'text-danger';
  if (w >= 15) return 'text-warning';
  return 'text-text-muted';
}

function weightBar(w: number): string {
  const pct = Math.min(100, (w / 40) * 100);
  if (w >= 30) return `bg-danger`;
  if (w >= 15) return `bg-warning`;
  return `bg-text-muted`;
  void pct;
}

export default function RiskFactorList({ factors }: Props) {
  if (factors.length === 0) {
    return (
      <p className="text-text-muted text-sm py-4">No risk factors detected — session appears human.</p>
    );
  }

  return (
    <ul className="space-y-3">
      {factors.map((f) => (
        <li key={f.name} className="bg-surface-3 rounded-lg px-4 py-3 border border-border">
          <div className="flex items-start justify-between gap-4 mb-1">
            <div>
              <span className="text-sm font-medium text-text font-mono">{f.name}</span>
              <p className="text-xs text-text-muted mt-0.5">{f.reason}</p>
            </div>
            <span className={`text-sm font-semibold tabular-nums shrink-0 ${weightColor(f.weight)}`}>
              +{f.weight}
            </span>
          </div>
          {/* Weight bar */}
          <div className="mt-2 h-1 bg-surface rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full ${weightBar(f.weight)}`}
              style={{ width: `${Math.min(100, (f.weight / 40) * 100)}%` }}
            />
          </div>
          {/* Evidence */}
          {Object.keys(f.evidence).length > 0 && (
            <details className="mt-2">
              <summary className="text-xs text-text-muted cursor-pointer hover:text-text">
                Evidence
              </summary>
              <pre className="mt-1 text-xs font-mono text-text-muted bg-surface rounded p-2 overflow-x-auto">
                {JSON.stringify(f.evidence, null, 2)}
              </pre>
            </details>
          )}
        </li>
      ))}
    </ul>
  );
}
