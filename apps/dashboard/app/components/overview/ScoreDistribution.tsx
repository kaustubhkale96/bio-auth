'use client';

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import type { SessionSummary } from '@behave-bio/shared-types';

interface Props {
  sessions: SessionSummary[];
}

function buildBuckets(sessions: SessionSummary[]) {
  const buckets = Array.from({ length: 10 }, (_, i) => ({
    range: `${i * 10}–${i * 10 + 10}`,
    count: 0,
    bucket: i,
  }));

  for (const s of sessions) {
    if (s.riskScore == null) continue;
    const idx = Math.min(9, Math.floor(s.riskScore / 10));
    buckets[idx].count++;
  }

  return buckets;
}

function bucketColor(bucket: number): string {
  if (bucket <= 2) return '#4ade80'; // green — human
  if (bucket <= 5) return '#facc15'; // yellow — suspicious
  return '#f87171'; // red — bot
}

export default function ScoreDistribution({ sessions }: Props) {
  const data = buildBuckets(sessions);

  return (
    <div className="bg-surface-2 border border-border rounded-xl p-5 shadow-card">
      <h3 className="text-sm font-medium text-text-muted uppercase tracking-wider mb-4">
        Risk Score Distribution
      </h3>
      <ResponsiveContainer width="100%" height={180}>
        <BarChart data={data} margin={{ top: 4, right: 0, left: -20, bottom: 0 }}>
          <XAxis
            dataKey="range"
            tick={{ fill: '#6b7280', fontSize: 10 }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis tick={{ fill: '#6b7280', fontSize: 10 }} axisLine={false} tickLine={false} />
          <Tooltip
            contentStyle={{
              background: '#1c1c1c',
              border: '1px solid #2a2a2a',
              borderRadius: 8,
              color: '#e5e5e5',
              fontSize: 12,
            }}
            cursor={{ fill: 'rgba(255,255,255,0.04)' }}
          />
          <Bar dataKey="count" radius={[3, 3, 0, 0]}>
            {data.map((entry) => (
              <Cell key={entry.range} fill={bucketColor(entry.bucket)} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
