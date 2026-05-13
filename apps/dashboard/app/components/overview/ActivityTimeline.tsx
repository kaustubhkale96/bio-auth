'use client';

import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import type { SessionSummary } from '@behave-bio/shared-types';

interface Props {
  sessions: SessionSummary[];
}

function buildTimeline(sessions: SessionSummary[]) {
  const byHour: Record<string, number> = {};

  for (const s of sessions) {
    const d = new Date(s.startedAt);
    const key = `${d.getMonth() + 1}/${d.getDate()} ${d.getHours()}:00`;
    byHour[key] = (byHour[key] ?? 0) + 1;
  }

  return Object.entries(byHour)
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-24)
    .map(([hour, count]) => ({ hour, count }));
}

export default function ActivityTimeline({ sessions }: Props) {
  const data = buildTimeline(sessions);

  return (
    <div className="bg-surface-2 border border-border rounded-xl p-5 shadow-card">
      <h3 className="text-sm font-medium text-text-muted uppercase tracking-wider mb-4">
        Session Activity
      </h3>
      <ResponsiveContainer width="100%" height={180}>
        <AreaChart data={data} margin={{ top: 4, right: 0, left: -20, bottom: 0 }}>
          <defs>
            <linearGradient id="activityGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
              <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
            </linearGradient>
          </defs>
          <XAxis
            dataKey="hour"
            tick={{ fill: '#6b7280', fontSize: 9 }}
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
          />
          <Area
            type="monotone"
            dataKey="count"
            stroke="#6366f1"
            strokeWidth={2}
            fill="url(#activityGrad)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
