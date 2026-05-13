'use client';

import { useRef, useEffect } from 'react';
import type { ReplayPoint } from '@behave-bio/shared-types';
import { renderHeatmap } from '../../../lib/heatmap';

interface Props {
  points: ReplayPoint[];
  viewport: { width: number; height: number };
}

const CANVAS_W = 800;
const CANVAS_H = 500;

export default function Heatmap({ points, viewport }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    renderHeatmap(canvas, points, viewport);
  }, [points, viewport]);

  return (
    <div className="bg-surface-2 border border-border rounded-xl overflow-hidden shadow-card">
      <canvas
        ref={canvasRef}
        width={CANVAS_W}
        height={CANVAS_H}
        className="w-full"
        style={{ aspectRatio: `${CANVAS_W}/${CANVAS_H}` }}
      />
      <div className="flex items-center justify-between px-4 py-2 border-t border-border">
        <span className="text-xs text-text-muted">{points.length.toLocaleString()} data points</span>
        <div className="flex items-center gap-1 text-xs text-text-muted">
          <span>Low</span>
          <div
            className="w-24 h-2 rounded"
            style={{
              background: 'linear-gradient(to right, #00008b44, #00c8ff88, #00dc0088, #ffdc0088, #ff1e00cc)',
            }}
          />
          <span>High</span>
        </div>
      </div>
    </div>
  );
}
