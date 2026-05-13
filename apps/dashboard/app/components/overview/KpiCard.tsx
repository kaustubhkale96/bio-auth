interface KpiCardProps {
  label: string;
  value: string | number;
  sub?: string;
  accent?: boolean;
}

export default function KpiCard({ label, value, sub, accent }: KpiCardProps) {
  return (
    <div className="bg-surface-2 border border-border rounded-xl p-5 card-hover shadow-card">
      <p className="text-text-muted text-xs font-medium uppercase tracking-wider mb-2">{label}</p>
      <p className={`text-3xl font-semibold tabular-nums ${accent ? 'text-accent' : 'text-text'}`}>
        {value}
      </p>
      {sub && <p className="text-text-muted text-xs mt-1">{sub}</p>}
    </div>
  );
}
