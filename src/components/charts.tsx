'use client';
import { Chart as ChartJS, ArcElement, BarElement, CategoryScale, LinearScale, Tooltip, Legend } from 'chart.js';
import { Bar, Doughnut } from 'react-chartjs-2';

ChartJS.register(ArcElement, BarElement, CategoryScale, LinearScale, Tooltip, Legend);

/** Lets charts use theme colours, e.g. "var(--brand-500)", from globals.css. */
function resolve(c: string) {
  if (typeof window === 'undefined' || !c.startsWith('var(')) return c;
  return getComputedStyle(document.documentElement).getPropertyValue(c.slice(4, -1).trim()).trim() || c;
}
const res = (c: string | string[]) => (Array.isArray(c) ? c.map(resolve) : resolve(c));
ChartJS.defaults.font.family = '"Public Sans", system-ui, sans-serif';
ChartJS.defaults.color = '#acaab1';
ChartJS.defaults.borderColor = '#eceaef';

export function BarChart({ labels, data, colors, horizontal = false, label = 'Requests', height = 260 }: { labels: string[]; data: number[]; colors: string | string[]; horizontal?: boolean; label?: string; height?: number }) {
  return <div style={{ height }}><Bar data={{ labels, datasets: [{ label, data, backgroundColor: res(colors), borderRadius: 6, maxBarThickness: 28 }] }}
    options={{ maintainAspectRatio: false, indexAxis: horizontal ? 'y' : 'x', plugins: { legend: { display: false } }, scales: { [horizontal ? 'x' : 'y']: { beginAtZero: true, ticks: { precision: 0 }, border: { display: false } }, [horizontal ? 'y' : 'x']: { grid: { display: false }, border: { display: false } } } }} /></div>;
}

export function DoughnutChart({ labels, data, colors, legend = 'bottom', height = 240 }: { labels: string[]; data: number[]; colors: string[]; legend?: 'bottom' | 'right' | 'none'; height?: number }) {
  return <div style={{ height }}><Doughnut data={{ labels, datasets: [{ data, backgroundColor: res(colors), borderWidth: 0 }] }}
    options={{ maintainAspectRatio: false, cutout: '74%', plugins: { legend: { display: legend !== 'none', position: legend === 'none' ? 'bottom' : legend, labels: { usePointStyle: true, pointStyle: 'circle', boxWidth: 8 } } } }} /></div>;
}
