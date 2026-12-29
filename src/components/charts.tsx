'use client';
import { useEffect, useState } from 'react';
import { Chart as ChartJS, ArcElement, BarElement, CategoryScale, LinearScale, Tooltip, Legend, type Scale } from 'chart.js';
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
  useEffect(() => {
    // paper is always white, so a chart drawn for the dark theme gets the light label and line colours while printing
    const paint = (text: string, line: string) => { for (const c of Object.values(ChartJS.instances)) {
      for (const s of Object.values(c.options.scales ?? {})) { if (s?.ticks) s.ticks.color = text; if (s?.grid?.display !== false && s?.grid) s.grid.color = line; }
      if (c.options.plugins?.legend?.labels) c.options.plugins.legend.labels.color = text;
      c.update('none');
    } };
    const dark = () => document.documentElement.getAttribute('data-bs-theme') === 'dark';
    const before = () => { if (dark()) paint('#5d596c', '#eceaef'); };
    const after = () => { if (dark()) paint(resolve('var(--d-text)'), resolve('var(--d-line)')); };
    window.addEventListener('beforeprint', before); window.addEventListener('afterprint', after);
    return () => { window.removeEventListener('beforeprint', before); window.removeEventListener('afterprint', after); };
  }, []);
  return { theme, text: theme === 'dark' ? resolve('var(--d-text)') : resolve('var(--vx-muted)'), line: theme === 'dark' ? resolve('var(--d-line)') : '#eceaef' };
}

/** Long names beside a bar are shortened to fit; the full one shows when the bar is touched. */
function shortName(this: Scale, v: string | number) {
  const name = this.getLabelForValue(Number(v)), max = this.chart.width < 420 ? 16 : 40;
  return name.length > max ? `${name.slice(0, max - 1).trimEnd()}…` : name;
}

/** What a chart shows, in words, for screen readers. */
const inWords = (name: string, labels: string[], data: number[]) => `${name}: ${labels.map((l, i) => `${l} ${data[i]}`).join(', ')}`;

export function BarChart({ labels, data, colors, horizontal = false, label = 'Requests', height = 260 }: { labels: string[]; data: number[]; colors: string | string[]; horizontal?: boolean; label?: string; height?: number }) {
  const t = useChartTheme();
  return <div style={{ height }}><Bar key={t.theme} aria-label={inWords(label, labels, data)} data={{ labels, datasets: [{ label, data, backgroundColor: res(colors), borderRadius: 6, maxBarThickness: 28 }] }}
    options={{ maintainAspectRatio: false, indexAxis: horizontal ? 'y' : 'x', plugins: { legend: { display: false } }, scales: { [horizontal ? 'x' : 'y']: { beginAtZero: true, ticks: { precision: 0, color: t.text }, grid: { color: t.line }, border: { display: false } }, [horizontal ? 'y' : 'x']: { ticks: { color: t.text, ...(horizontal && { callback: shortName }) }, grid: { display: false }, border: { display: false } } } }} /></div>;
}

export function DoughnutChart({ labels, data, colors, legend = 'bottom', height = 240 }: { labels: string[]; data: number[]; colors: string[]; legend?: 'bottom' | 'right' | 'none'; height?: number }) {
  const t = useChartTheme();
  return <div style={{ height }}><Doughnut key={t.theme} aria-label={inWords('Chart', labels, data)} data={{ labels, datasets: [{ data, backgroundColor: res(colors), borderWidth: 0 }] }}
    options={{ maintainAspectRatio: false, cutout: '74%', plugins: { legend: { display: legend !== 'none', position: legend === 'none' ? 'bottom' : legend, labels: { color: t.text, usePointStyle: true, pointStyle: 'circle', boxWidth: 8 } } } }} /></div>;
}
