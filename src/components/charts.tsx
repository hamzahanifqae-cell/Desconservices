'use client';
import { useEffect, useState } from 'react';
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

/** Re-renders a chart when the light/dark switch is used, and gives it that theme's label and line colours. */
function useChartTheme() {
  const [theme, setTheme] = useState('light');
  useEffect(() => {
    const read = () => setTheme(document.documentElement.getAttribute('data-bs-theme') ?? 'light');
    read();
    const watch = new MutationObserver(read);
    watch.observe(document.documentElement, { attributes: true, attributeFilter: ['data-bs-theme'] });
    return () => watch.disconnect();
  }, []);
  return { theme, text: theme === 'dark' ? resolve('var(--d-text)') : resolve('var(--vx-muted)'), line: theme === 'dark' ? resolve('var(--d-line)') : '#eceaef' };
}

export function BarChart({ labels, data, colors, horizontal = false, label = 'Requests', height = 260 }: { labels: string[]; data: number[]; colors: string | string[]; horizontal?: boolean; label?: string; height?: number }) {
  const t = useChartTheme();
  return <div style={{ height }}><Bar key={t.theme} data={{ labels, datasets: [{ label, data, backgroundColor: res(colors), borderRadius: 6, maxBarThickness: 28 }] }}
    options={{ maintainAspectRatio: false, indexAxis: horizontal ? 'y' : 'x', plugins: { legend: { display: false } }, scales: { [horizontal ? 'x' : 'y']: { beginAtZero: true, ticks: { precision: 0, color: t.text }, grid: { color: t.line }, border: { display: false } }, [horizontal ? 'y' : 'x']: { ticks: { color: t.text }, grid: { display: false }, border: { display: false } } } }} /></div>;
}

export function DoughnutChart({ labels, data, colors, legend = 'bottom', height = 240 }: { labels: string[]; data: number[]; colors: string[]; legend?: 'bottom' | 'right' | 'none'; height?: number }) {
  const t = useChartTheme();
  return <div style={{ height }}><Doughnut key={t.theme} data={{ labels, datasets: [{ data, backgroundColor: res(colors), borderWidth: 0 }] }}
    options={{ maintainAspectRatio: false, cutout: '74%', plugins: { legend: { display: legend !== 'none', position: legend === 'none' ? 'bottom' : legend, labels: { color: t.text, usePointStyle: true, pointStyle: 'circle', boxWidth: 8 } } } }} /></div>;
}
