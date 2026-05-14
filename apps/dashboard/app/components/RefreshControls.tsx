'use client';

import { useCallback, useEffect, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';

interface Props {
  intervalMs?: number;
}

export default function RefreshControls({ intervalMs = 5000 }: Props) {
  const router = useRouter();
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [isPending, startTransition] = useTransition();
  const [lastRefreshLabel, setLastRefreshLabel] = useState('Not refreshed yet');

  const updateLastRefreshLabel = useCallback(() => {
    setLastRefreshLabel(new Date().toLocaleTimeString());
  }, []);

  const refreshNow = useCallback(() => {
    startTransition(() => {
      router.refresh();
      updateLastRefreshLabel();
    });
  }, [router, updateLastRefreshLabel]);

  useEffect(() => {
    updateLastRefreshLabel();
  }, [updateLastRefreshLabel]);

  useEffect(() => {
    if (!autoRefresh) return undefined;

    const timer = window.setInterval(refreshNow, intervalMs);
    return () => window.clearInterval(timer);
  }, [autoRefresh, intervalMs, refreshNow]);

  return (
    <div className="flex flex-wrap items-center gap-2 text-xs">
      <button
        type="button"
        onClick={() => setAutoRefresh((value) => !value)}
        className={`h-8 rounded-md border px-3 font-medium transition-colors ${
          autoRefresh
            ? 'border-success/40 bg-success/10 text-success'
            : 'border-border bg-surface-2 text-text-muted hover:text-text'
        }`}
      >
        Auto {autoRefresh ? 'on' : 'off'}
      </button>
      <button
        type="button"
        onClick={refreshNow}
        disabled={isPending}
        className="h-8 rounded-md border border-border bg-surface-2 px-3 font-medium text-text-muted transition-colors hover:text-text disabled:cursor-wait disabled:opacity-60"
      >
        {isPending ? 'Refreshing' : 'Refresh'}
      </button>
      <span className="font-mono text-text-muted">
        {lastRefreshLabel}
      </span>
    </div>
  );
}
