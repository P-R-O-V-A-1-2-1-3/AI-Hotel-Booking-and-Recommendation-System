// Lightweight single-series charts for the dashboards (no chart library).
// One hue per chart: brand green in light mode, amber in dark mode. Every bar has a
// hover/focus tooltip, and a visually-hidden table gives screen readers the data.

import type { ReactNode } from 'react';

const BAR = 'bg-[#1F5C50] dark:bg-amber-400';

export function StatTile({ label, value, hint, icon }: { label: string; value: ReactNode; hint?: string; icon?: ReactNode }) {
  return (
    <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col gap-3">
      {icon && (
        <div className="w-10 h-10 rounded-xl bg-[#112A26]/10 dark:bg-amber-400/10 text-[#112A26] dark:text-amber-400 flex items-center justify-center">
          {icon}
        </div>
      )}
      <div>
        <div className="text-2xl font-bold text-gray-900 dark:text-white tabular-nums">{value}</div>
        <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{label}</div>
        {hint && <div className="text-[11px] text-gray-400 mt-1">{hint}</div>}
      </div>
    </div>
  );
}

export function ChartCard({ title, subtitle, children, className = '' }: { title: string; subtitle?: string; children: ReactNode; className?: string }) {
  return (
    <section className={`bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-5 ${className}`}>
      <div className="mb-4">
        <h2 className="text-sm font-bold text-gray-900 dark:text-white">{title}</h2>
        {subtitle && <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">{subtitle}</p>}
      </div>
      {children}
    </section>
  );
}

interface Point {
  label: string;
  value: number;
}

/** Vertical bars over a shared baseline. Sparse x labels (first, middle, last) keep it readable. */
export function BarChart({ data, format, height = 180, caption }: {
  data: Point[];
  format: (v: number) => string;
  height?: number;
  caption: string;
}) {
  const max = Math.max(...data.map((d) => d.value), 0);
  const labelAt = new Set([0, Math.floor((data.length - 1) / 2), data.length - 1]);

  if (max === 0) {
    return <div className="h-32 flex items-center justify-center text-xs text-gray-400">No data in this period yet.</div>;
  }

  return (
    <figure>
      <div className="relative" style={{ height }}>
        {/* Recessive gridlines at half and full scale */}
        {[0.5, 1].map((f) => (
          <div key={f} className="absolute inset-x-0 border-t border-dashed border-gray-200 dark:border-slate-800" style={{ bottom: `${f * 100}%` }}>
            <span className="absolute -top-2.5 right-0 text-[10px] text-gray-400 bg-white dark:bg-slate-900 pl-1">{format(max * f)}</span>
          </div>
        ))}
        {/* Bars stop short of the right edge so the gridline value labels never sit on a bar */}
        <div className="absolute inset-y-0 left-0 right-14 flex items-end gap-[2px] border-b border-gray-300 dark:border-slate-700">
          {data.map((d, i) => (
            <div key={d.label + i} className="group relative flex-1 h-full flex items-end justify-center" tabIndex={0} aria-label={`${d.label}: ${format(d.value)}`}>
              <div
                className={`w-full max-w-10 rounded-t-[4px] ${BAR} opacity-90 group-hover:opacity-100 group-focus:opacity-100 transition-opacity`}
                style={{ height: d.value > 0 ? `max(${(d.value / max) * 100}%, 3px)` : 0 }}
              />
              <div className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-1 hidden group-hover:block group-focus:block z-10 whitespace-nowrap rounded-lg bg-gray-900 dark:bg-white text-white dark:text-gray-900 text-[11px] px-2 py-1 shadow-lg">
                <span className="font-semibold">{format(d.value)}</span> · {d.label}
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="flex mt-1.5 mr-14 text-[10px] text-gray-400">
        {data.map((d, i) => (
          <div key={d.label + i} className="flex-1 min-w-0 flex justify-center overflow-visible whitespace-nowrap">{labelAt.has(i) ? d.label : ''}</div>
        ))}
      </div>
      <DataTable caption={caption} rows={data.map((d) => [d.label, format(d.value)])} />
    </figure>
  );
}

/** Ranked horizontal bars with the category name and value as text. */
export function HBarList({ data, format, caption, max: fixedMax }: {
  data: Point[];
  format: (v: number) => string;
  caption: string;
  max?: number;
}) {
  const max = fixedMax ?? Math.max(...data.map((d) => d.value), 0);
  if (data.length === 0) {
    return <div className="h-24 flex items-center justify-center text-xs text-gray-400">No data yet.</div>;
  }
  return (
    <figure className="space-y-3">
      {data.map((d) => (
        <div key={d.label}>
          <div className="flex justify-between text-xs mb-1">
            <span className="font-medium text-gray-700 dark:text-gray-200 truncate pr-2">{d.label}</span>
            <span className="font-semibold text-gray-900 dark:text-white tabular-nums shrink-0">{format(d.value)}</span>
          </div>
          <div className="h-2 rounded-full bg-gray-100 dark:bg-slate-800 overflow-hidden">
            <div className={`h-full rounded-full ${BAR}`} style={{ width: max ? `${(d.value / max) * 100}%` : 0 }} />
          </div>
        </div>
      ))}
      <DataTable caption={caption} rows={data.map((d) => [d.label, format(d.value)])} />
    </figure>
  );
}

function DataTable({ caption, rows }: { caption: string; rows: string[][] }) {
  return (
    <table className="sr-only">
      <caption>{caption}</caption>
      <tbody>
        {rows.map(([k, v], i) => (
          <tr key={k + i}><th scope="row">{k}</th><td>{v}</td></tr>
        ))}
      </tbody>
    </table>
  );
}
