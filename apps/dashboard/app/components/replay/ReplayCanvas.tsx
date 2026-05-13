'use client';

import { useRef, useEffect, useState, useCallback } from 'react';
import type { ReplayData, ReplayPoint } from '@behave-bio/shared-types';
import { ReplayEngine } from '../../../lib/replayEngine';

interface Props {
  replay: ReplayData;
}

const CANVAS_W = 800;
const CANVAS_H = 500;
const TRAIL_LENGTH = 40;

export default function ReplayCanvas({ replay }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<ReplayEngine | null>(null);
  const trailRef = useRef<ReplayPoint[]>([]);
  const clickFlashRef = useRef<Array<{ x: number; y: number; born: number }>>([]);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [speed, setSpeed] = useState(1);
  const animRef = useRef<number | null>(null);

  const scaleX = useCallback(
    (x: number) => (x / (replay.viewport.width || CANVAS_W)) * CANVAS_W,
    [replay.viewport.width]
  );
  const scaleY = useCallback(
    (y: number) => (y / (replay.viewport.height || CANVAS_H)) * CANVAS_H,
    [replay.viewport.height]
  );

  // Render loop
  const renderLoop = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

    // Background
    ctx.fillStyle = '#111';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Draw trail
    const trail = trailRef.current;
    for (let i = 1; i < trail.length; i++) {
      const alpha = i / trail.length;
      ctx.beginPath();
      ctx.moveTo(scaleX(trail[i - 1].x), scaleY(trail[i - 1].y));
      ctx.lineTo(scaleX(trail[i].x), scaleY(trail[i].y));
      ctx.strokeStyle = `rgba(99,102,241,${alpha * 0.8})`;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    // Draw cursor at head
    if (trail.length > 0) {
      const head = trail[trail.length - 1];
      ctx.beginPath();
      ctx.arc(scaleX(head.x), scaleY(head.y), 5, 0, Math.PI * 2);
      ctx.fillStyle = '#818cf8';
      ctx.fill();
    }

    // Draw click flashes
    const now = Date.now();
    clickFlashRef.current = clickFlashRef.current.filter((c) => now - c.born < 600);
    for (const c of clickFlashRef.current) {
      const age = (now - c.born) / 600;
      const r = 10 + age * 20;
      ctx.beginPath();
      ctx.arc(scaleX(c.x), scaleY(c.y), r, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(251,191,36,${1 - age})`;
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Progress bar overlay
    const eng = engineRef.current;
    const prog = eng?.getProgress() ?? progress;
    ctx.fillStyle = 'rgba(99,102,241,0.6)';
    ctx.fillRect(0, CANVAS_H - 3, CANVAS_W * prog, 3);

    if (engineRef.current?.getState() === 'playing') {
      setProgress(prog);
      animRef.current = requestAnimationFrame(renderLoop);
    }
  }, [scaleX, scaleY, progress]);

  useEffect(() => {
    const engine = new ReplayEngine(replay, {
      onFrame: (pt) => {
        trailRef.current.push(pt);
        if (trailRef.current.length > TRAIL_LENGTH) {
          trailRef.current.shift();
        }
      },
      onClick: (c) => {
        clickFlashRef.current.push({ x: c.x, y: c.y, born: Date.now() });
      },
      onEnd: () => {
        setPlaying(false);
        setProgress(1);
        if (animRef.current) cancelAnimationFrame(animRef.current);
        renderLoop();
      },
    });
    engineRef.current = engine;
    return () => engine.stop();
  }, [replay, renderLoop]);

  const handlePlay = () => {
    const engine = engineRef.current;
    if (!engine) return;
    if (playing) {
      engine.pause();
      setPlaying(false);
      if (animRef.current) cancelAnimationFrame(animRef.current);
    } else {
      engine.play();
      setPlaying(true);
      animRef.current = requestAnimationFrame(renderLoop);
    }
  };

  const handleSpeedChange = (s: number) => {
    engineRef.current?.setSpeed(s);
    setSpeed(s);
  };

  return (
    <div className="bg-surface-2 border border-border rounded-xl overflow-hidden shadow-card">
      <canvas
        ref={canvasRef}
        width={CANVAS_W}
        height={CANVAS_H}
        className="w-full"
        style={{ aspectRatio: `${CANVAS_W}/${CANVAS_H}` }}
      />
      <div className="flex items-center gap-4 px-4 py-3 border-t border-border bg-surface">
        <button
          onClick={handlePlay}
          className="px-4 py-1.5 rounded bg-accent text-surface text-xs font-medium hover:bg-accent-dim transition-colors"
        >
          {playing ? 'Pause' : 'Play'}
        </button>
        <div className="flex gap-1">
          {[0.5, 1, 2, 4].map((s) => (
            <button
              key={s}
              onClick={() => handleSpeedChange(s)}
              className={`px-2 py-1 rounded text-xs font-mono border transition-colors ${
                speed === s
                  ? 'bg-accent text-surface border-accent'
                  : 'border-border text-text-muted hover:text-text'
              }`}
            >
              {s}×
            </button>
          ))}
        </div>
        <span className="text-text-muted text-xs font-mono ml-auto">
          {Math.round(progress * 100)}%
        </span>
      </div>
    </div>
  );
}
