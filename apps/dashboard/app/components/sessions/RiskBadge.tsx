import type { Classification } from '@behave-bio/shared-types';

interface Props {
  score: number | null;
  classification: Classification | null;
}

function scoreColor(score: number): string {
  if (score <= 30) return 'text-success';
  if (score <= 60) return 'text-warning';
  return 'text-danger';
}

function badgeStyle(c: Classification | null): string {
  switch (c) {
    case 'Human': return 'bg-success/10 text-success border-success/30';
    case 'Suspicious': return 'bg-warning/10 text-warning border-warning/30';
    case 'Bot': return 'bg-danger/10 text-danger border-danger/30';
    default: return 'bg-surface-3 text-text-muted border-border';
  }
}

export default function RiskBadge({ score, classification }: Props) {
  return (
    <div className="flex items-center gap-4">
      <div className="text-center">
        <div
          className={`text-5xl font-bold tabular-nums ${score != null ? scoreColor(score) : 'text-text-muted'}`}
        >
          {score != null ? Math.round(score) : '—'}
        </div>
        <div className="text-text-muted text-xs mt-1">Risk Score</div>
      </div>
      <div
        className={`px-4 py-1.5 rounded-full border text-sm font-medium ${badgeStyle(classification)}`}
      >
        {classification ?? 'Unscored'}
      </div>
    </div>
  );
}
