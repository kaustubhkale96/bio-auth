import type { ReplayPoint } from '@behave-bio/shared-types';

const COLS = 48;
const ROWS = 30;
const SIGMA = 1.5;

export function buildHeatmapGrid(
  points: ReplayPoint[],
  viewport: { width: number; height: number }
): number[][] {
  const grid: number[][] = Array.from({ length: ROWS }, () => Array(COLS).fill(0));

  for (const pt of points) {
    const col = Math.floor((pt.x / viewport.width) * COLS);
    const row = Math.floor((pt.y / viewport.height) * ROWS);
    if (col >= 0 && col < COLS && row >= 0 && row < ROWS) {
      grid[row][col]++;
    }
  }

  // Gaussian blur for smoothing
  return gaussianBlur(grid, SIGMA);
}

function gaussianBlur(grid: number[][], sigma: number): number[][] {
  const result: number[][] = Array.from({ length: grid.length }, () =>
    Array(grid[0].length).fill(0)
  );
  const kernel = makeGaussianKernel(sigma);
  const half = Math.floor(kernel.length / 2);

  for (let r = 0; r < grid.length; r++) {
    for (let c = 0; c < grid[0].length; c++) {
      let sum = 0;
      let weight = 0;
      for (let kr = -half; kr <= half; kr++) {
        for (let kc = -half; kc <= half; kc++) {
          const nr = r + kr;
          const nc = c + kc;
          if (nr >= 0 && nr < grid.length && nc >= 0 && nc < grid[0].length) {
            const w = kernel[kr + half][kc + half];
            sum += grid[nr][nc] * w;
            weight += w;
          }
        }
      }
      result[r][c] = weight > 0 ? sum / weight : 0;
    }
  }
  return result;
}

function makeGaussianKernel(sigma: number): number[][] {
  const size = Math.ceil(sigma * 3) * 2 + 1;
  const kernel: number[][] = [];
  const s2 = sigma * sigma;
  for (let r = 0; r < size; r++) {
    kernel[r] = [];
    for (let c = 0; c < size; c++) {
      const dr = r - (size - 1) / 2;
      const dc = c - (size - 1) / 2;
      kernel[r][c] = Math.exp(-(dr * dr + dc * dc) / (2 * s2));
    }
  }
  return kernel;
}

export function renderHeatmap(
  canvas: HTMLCanvasElement,
  points: ReplayPoint[],
  viewport: { width: number; height: number }
): void {
  const grid = buildHeatmapGrid(points, viewport);
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const W = canvas.width;
  const H = canvas.height;
  const cellW = W / COLS;
  const cellH = H / ROWS;

  const max = Math.max(...grid.flat(), 1);

  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#111';
  ctx.fillRect(0, 0, W, H);

  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const intensity = grid[r][c] / max;
      if (intensity < 0.01) continue;

      ctx.fillStyle = heatColor(intensity);
      ctx.fillRect(c * cellW, r * cellH, cellW, cellH);
    }
  }
}

function heatColor(t: number): string {
  // Blue → Cyan → Green → Yellow → Red
  const stops: [number, [number, number, number]][] = [
    [0.0, [0, 0, 139]],
    [0.25, [0, 200, 255]],
    [0.5, [0, 220, 0]],
    [0.75, [255, 220, 0]],
    [1.0, [255, 30, 0]],
  ];

  for (let i = 0; i < stops.length - 1; i++) {
    const [t0, c0] = stops[i];
    const [t1, c1] = stops[i + 1];
    if (t >= t0 && t <= t1) {
      const f = (t - t0) / (t1 - t0);
      const r = Math.round(c0[0] + f * (c1[0] - c0[0]));
      const g = Math.round(c0[1] + f * (c1[1] - c0[1]));
      const b = Math.round(c0[2] + f * (c1[2] - c0[2]));
      const a = 0.3 + t * 0.65;
      return `rgba(${r},${g},${b},${a})`;
    }
  }
  return 'rgba(255,30,0,0.9)';
}
