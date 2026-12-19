// Grafik Chart.js untuk running time dan jumlah perbandingan (dipakai aplikasi dan poster).
import { Chart, LineController, LineElement, PointElement, LinearScale, LogarithmicScale, Tooltip, Legend } from 'chart.js';
import { fitLogCurve } from '../bench/stats.js';
import { cssVar } from './theme.js';
import { fmtDec, fmtInt } from './dom.js';

Chart.register(LineController, LineElement, PointElement, LinearScale, LogarithmicScale, Tooltip, Legend);

const LABEL = { iterative: 'Iteratif', recursive: 'Rekursif' };
const COLOR_VAR = { iterative: '--iter', recursive: '--rec' };

function baseOptions({ logX, yTitle, fontSize, animate }) {
  const text = cssVar('--text-muted');
  const grid = cssVar('--border');
  Chart.defaults.font.family = cssVar('--font-sans');
  Chart.defaults.font.size = fontSize;
  Chart.defaults.color = text;
  return {
    responsive: true,
    maintainAspectRatio: false,
    animation: animate ? { duration: 400 } : false,
    interaction: { mode: 'nearest', axis: 'x', intersect: false },
    plugins: {
      legend: { position: 'top', align: 'end', labels: { usePointStyle: true, boxWidth: 8, boxHeight: 8, padding: 16 } },
      tooltip: {
        backgroundColor: cssVar('--text'),
        titleColor: cssVar('--bg'),
        bodyColor: cssVar('--bg'),
        padding: 10,
        cornerRadius: 8,
        callbacks: { title: (items) => `n = ${fmtInt(items[0].parsed.x)}` },
      },
    },
    scales: {
      x: {
        type: logX ? 'logarithmic' : 'linear',
        title: { display: true, text: `Ukuran input n${logX ? ' (skala log)' : ''}` },
        grid: { color: grid },
        border: { color: grid },
        ticks: { callback: (v) => (logX && !Number.isInteger(Math.log10(v)) ? '' : fmtInt(v)), maxRotation: 0, autoSkip: true },
      },
      y: {
        beginAtZero: true,
        title: { display: true, text: yTitle },
        grid: { color: grid },
        border: { color: grid },
      },
    },
  };
}

const sortedPoints = (rows, scenario, algorithm, key) =>
  rows
    .filter((r) => r.scenario === scenario && r.algorithm === algorithm)
    .sort((a, b) => a.n - b.n)
    .map((r) => ({ x: r.n, y: r[key] }));

function lineDataset(label, color, data, extra = {}) {
  return { label, data, borderColor: color, backgroundColor: color, borderWidth: 2.5, pointRadius: 3, pointHoverRadius: 6, tension: 0.25, ...extra };
}

/**
 * Grafik waktu per pencarian vs n.
 * @param {HTMLCanvasElement} canvas
 * @param {Array} rows hasil runBenchmark
 * @param {{scenario:string, algorithms?:string[], logX?:boolean, showReference?:boolean, fontSize?:number, animate?:boolean}} options
 */
export function renderTimeChart(canvas, rows, { scenario, algorithms = ['iterative', 'recursive'], logX = true, showReference = true, fontSize = 12, animate = true }) {
  const datasets = [];
  for (const algorithm of algorithms) {
    const color = cssVar(COLOR_VAR[algorithm]);
    const points = sortedPoints(rows, scenario, algorithm, 'nsPerSearch');
    datasets.push(lineDataset(LABEL[algorithm], color, points));
    if (showReference && points.length > 2) {
      const c = fitLogCurve(points.map((p) => ({ n: p.x, y: p.y })));
      datasets.push(
        lineDataset(`${LABEL[algorithm]} ≈ ${fmtDec(c)}·log₂n`, color, points.map((p) => ({ x: p.x, y: c * Math.log2(p.x) })), {
          borderDash: [5, 5],
          borderWidth: 1.5,
          pointRadius: 0,
          pointHoverRadius: 0,
        }),
      );
    }
  }
  const options = baseOptions({ logX, yTitle: 'Waktu per pencarian (ns)', fontSize, animate });
  options.plugins.tooltip.callbacks.label = (item) => `${item.dataset.label}: ${fmtDec(item.parsed.y)} ns`;
  return new Chart(canvas, { type: 'line', data: { datasets }, options });
}

/** Grafik jumlah perbandingan vs n, dengan acuan ⌊log₂ n⌋ + 1. */
export function renderComparisonChart(canvas, rows, { scenario, algorithms = ['iterative', 'recursive'], logX = true, fontSize = 12, animate = true }) {
  const datasets = algorithms.map((algorithm, i) =>
    lineDataset(LABEL[algorithm], cssVar(COLOR_VAR[algorithm]), sortedPoints(rows, scenario, algorithm, 'comparisons'), {
      borderDash: i === 1 ? [6, 4] : [],
      tension: 0,
    }),
  );
  const ns = [...new Set(rows.map((r) => r.n))].sort((a, b) => a - b);
  datasets.push(
    lineDataset('⌊log₂ n⌋ + 1', cssVar('--text-subtle'), ns.map((n) => ({ x: n, y: Math.floor(Math.log2(n)) + 1 })), {
      borderDash: [2, 4],
      borderWidth: 1.5,
      pointRadius: 0,
      stepped: false,
      tension: 0,
    }),
  );
  const options = baseOptions({ logX, yTitle: 'Jumlah perbandingan', fontSize, animate });
  options.plugins.tooltip.callbacks.label = (item) => `${item.dataset.label}: ${fmtDec(item.parsed.y)}`;
  return new Chart(canvas, { type: 'line', data: { datasets }, options });
}
