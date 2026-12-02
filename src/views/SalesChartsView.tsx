import { useRef, useState } from 'react';
import { CalendarDays, ChartColumn, ChartLine, ReceiptText, TrendingUp } from 'lucide-react';
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import { EmptyState, ErrorState, LoadingState } from '../components/ui';
import type { Sale } from '../types';

interface SalesChartsViewProps {
  sales: Sale[];
  isLoading: boolean;
  error: string | null;
  onRetry: () => void;
}

const currency = new Intl.NumberFormat('es-CO', {
  style: 'currency', currency: 'COP', minimumFractionDigits: 0, maximumFractionDigits: 2,
});
const compactNumber = new Intl.NumberFormat('es-CO', { notation: 'compact', maximumFractionDigits: 1 });
const dayLabel = new Intl.DateTimeFormat('es-CO', { weekday: 'short', day: 'numeric' });
const displayDate = new Intl.DateTimeFormat('es-CO', { dateStyle: 'medium' });
const axisTick = { fill: '#64748B', fontSize: 12 };
const gridColor = '#E2E8F0';

function dateInputValue(date: Date) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((part) => String(part).padStart(2, '0')).join('-');
}

function getRegistrationHour(time: string) {
  const match = /^(\d{1,2}):\d{2}\s*([ap])?/i.exec(time);
  if (!match) return null;
  const hour = Number(match[1]);
  const period = match[2]?.toLowerCase();
  if (period) {
    if (hour < 1 || hour > 12) return null;
    return hour % 12 + (period === 'p' ? 12 : 0);
  }
  return hour < 24 ? hour : null;
}

export function getSalesChartData(sales: Sale[], selectedDay: Date, now = new Date()) {
  const selectedKey = selectedDay.toLocaleDateString('es-CO');
  const daily = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(selectedDay);
    date.setDate(selectedDay.getDate() - 6 + index);
    return {
      key: date.toLocaleDateString('es-CO'), dateValue: dateInputValue(date),
      dateLabel: displayDate.format(date), label: dayLabel.format(date),
      total: 0, paid: 0, pending: 0, cancelled: 0,
    };
  });
  const hourly = Array.from({ length: 24 }, (_, hour) => ({
    label: String(hour).padStart(2, '0') + ':00', total: 0, count: 0,
  }));
  let lastHour = selectedKey === now.toLocaleDateString('es-CO') ? now.getHours() : 23;
  for (const sale of sales) {
    const day = daily.find(({ key }) => key === sale.date);
    if (!day) continue;
    if (sale.status === 'PAGADA') {
      day.total += sale.total;
      day.paid += 1;
    } else if (sale.status === 'PENDIENTE') {
      day.pending += 1;
    } else if (sale.status === 'ANULADA') {
      day.cancelled += 1;
    }
    if (sale.status !== 'PAGADA' || sale.date !== selectedKey) continue;

    const hour = getRegistrationHour(sale.time);
    if (hour !== null) {
      hourly[hour].total += sale.total;
      hourly[hour].count += 1;
      lastHour = Math.max(lastHour, hour);
    }
  }
  return { daily, hourly: hourly.slice(0, lastHour + 1) };
}

export default function SalesChartsView({ sales, isLoading, error, onRetry }: SalesChartsViewProps) {
  const [selectedDate, setSelectedDate] = useState('');
  const hourlyTitle = useRef<HTMLHeadingElement>(null);
  const now = new Date();
  const today = dateInputValue(now);
  const filterDate = selectedDate || today;
  const selectedDay = new Date(filterDate + 'T12:00:00');
  const { daily, hourly } = getSalesChartData(sales, selectedDay, now);
  const dailyTotal = daily.reduce((total, day) => total + day.total, 0);
  const hourlyTotal = hourly.reduce((total, hour) => total + hour.total, 0);
  const selectedSummary = daily[daily.length - 1];
  const bestDay = daily.reduce(
    (best, day) => day.paid > 0 && (best.paid === 0 || day.total >= best.total) ? day : best,
    daily[0],
  );

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-4 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-linear-to-r from-navy to-brand-hover px-4 py-4 text-white shadow-sm sm:px-6">
        <div className="flex max-w-lg items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/15">
            <CalendarDays size={20} aria-hidden="true" />
          </span>
          <p className="text-sm leading-relaxed">
            Las gráficas suman las ventas pagadas por fecha y hora de registro. El historial muestra el estado actual de cada venta.
          </p>
        </div>
        <div className="flex flex-wrap items-end gap-2">
          <label className="grid gap-1 text-xs font-semibold text-white">
            Fecha de consulta
            <input type="date" value={filterDate} max={today}
              onChange={(event) => {
                if (event.target.validity.valid) setSelectedDate(event.target.value);
              }}
              className="min-h-10 rounded-lg border border-white bg-card-bg px-3 text-sm text-navy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white" />
          </label>
          <button type="button" onClick={() => setSelectedDate('')}
            className="min-h-10 rounded-lg border border-white/60 bg-white/10 px-3 text-sm font-semibold text-white hover:bg-white/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
            Hoy
          </button>
        </div>
      </div>
      {isLoading ? (
        <LoadingState message="Cargando datos de ventas…" />
      ) : error ? (
        <ErrorState title="No se pudieron cargar las gráficas" message={error} onRetry={onRetry} />
      ) : (
        <>
          <dl className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-3">
              <dt className="flex items-center gap-2 text-xs font-semibold text-brand-hover">
                <ReceiptText size={15} aria-hidden="true" /> Total del día seleccionado
              </dt>
              <dd className="mt-1 text-lg font-bold text-navy tabular-nums">{currency.format(selectedSummary.total)} COP</dd>
            </div>
            <div className="rounded-xl border border-green-200 bg-status-success-bg px-4 py-3">
              <dt className="flex items-center gap-2 text-xs font-semibold text-status-success">
                <ChartLine size={15} aria-hidden="true" /> Promedio por venta pagada
              </dt>
              <dd className="mt-1 text-lg font-bold text-navy tabular-nums">
                {selectedSummary.paid ? currency.format(selectedSummary.total / selectedSummary.paid) + ' COP' : '—'}
              </dd>
            </div>
            <div className="rounded-xl border border-border-subtle bg-slate-100 px-4 py-3">
              <dt className="flex items-center gap-2 text-xs font-semibold text-navy">
                <TrendingUp size={15} aria-hidden="true" /> Día con mayor total del periodo
              </dt>
              <dd className="mt-1 text-lg font-bold text-navy tabular-nums">
                {bestDay.paid > 0 ? currency.format(bestDay.total) + ' COP' : '—'}
              </dd>
              {bestDay.paid > 0 && <dd className="text-xs text-text-muted">{bestDay.dateLabel}</dd>}
            </div>
          </dl>
          <div className="grid gap-4 2xl:grid-cols-2">
            <section aria-labelledby="sales-hourly-title" className="min-w-0 rounded-2xl border border-t-4 border-border-subtle border-t-brand bg-card-bg p-4 shadow-sm sm:p-6">
              <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <h2 id="sales-hourly-title" tabIndex={-1} ref={hourlyTitle}
                    className="flex scroll-mt-24 items-center gap-2 text-base font-bold text-text-main">
                    <ChartLine size={18} className="text-brand" aria-hidden="true" /> Ventas por hora
                  </h2>
                  <p className="text-xs text-text-muted">{displayDate.format(selectedDay)}</p>
                </div>
                {hourlyTotal !== selectedSummary.total && (
                  <span className="text-xs font-semibold text-text-muted">Con hora de registro {currency.format(hourlyTotal)} COP</span>
                )}
              </div>
              {hourly.some(({ count }) => count > 0) ? (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                    <AreaChart data={hourly} accessibilityLayer>
                      <defs>
                        <linearGradient id="sales-hourly-fill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="var(--color-brand)" stopOpacity={0.32} />
                          <stop offset="100%" stopColor="var(--color-brand)" stopOpacity={0.03} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid vertical={false} stroke={gridColor} strokeDasharray="4 4" />
                      <XAxis dataKey="label" tick={axisTick} tickLine={false} minTickGap={18} />
                      <YAxis width={54} tick={axisTick} tickLine={false} tickFormatter={(value: number) => compactNumber.format(value)} />
                      <Tooltip formatter={(value) => currency.format(Number(value))} />
                      <Area dataKey="total" name="Total pagado" fill="url(#sales-hourly-fill)" fillOpacity={1}
                        stroke="var(--color-brand)" strokeWidth={2.5}
                        dot={{ r: 2.5, fill: '#2563EB' }} isAnimationActive={false} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              ) : <EmptyState title="No hay ventas pagadas con hora de registro para esta fecha." />}
            </section>

            <section aria-labelledby="sales-week-title" className="min-w-0 rounded-2xl border border-t-4 border-border-subtle border-t-navy bg-card-bg p-4 shadow-sm sm:p-6">
              <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
                <h2 id="sales-week-title" className="flex items-center gap-2 text-base font-bold text-text-main">
                  <ChartColumn size={18} className="text-brand" aria-hidden="true" /> Ventas por día · 7 días
                </h2>
                <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-bold text-brand-hover tabular-nums">{currency.format(dailyTotal)} COP</span>
              </div>
              {daily.some(({ paid }) => paid > 0) ? (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                    <BarChart data={daily} accessibilityLayer>
                      <CartesianGrid vertical={false} stroke={gridColor} strokeDasharray="4 4" />
                      <XAxis dataKey="label" tick={axisTick} tickLine={false} minTickGap={14} />
                      <YAxis width={54} tick={axisTick} tickLine={false} tickFormatter={(value: number) => compactNumber.format(value)} />
                      <Tooltip formatter={(value) => currency.format(Number(value))} />
                      <Bar dataKey="total" name="Total pagado" radius={[5, 5, 0, 0]} maxBarSize={56} isAnimationActive={false}>
                        {daily.map((day) => (
                          <Cell key={day.key} fill={day.dateValue === filterDate ? 'var(--color-navy)' : 'var(--color-brand)'} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : <EmptyState title="No hay ventas pagadas en este periodo." />}
            </section>
          </div>
          <section aria-labelledby="sales-history-title" className="overflow-hidden rounded-2xl border border-border-subtle bg-card-bg shadow-sm">
            <div className="border-b border-blue-200 bg-blue-50 px-4 py-3 sm:px-6">
              <h2 id="sales-history-title" className="text-base font-bold text-text-main">Historial diario</h2>
              <p className="text-xs text-text-muted">Selecciona un día para ver su gráfica por hora.</p>
            </div>
            <div className="overflow-x-auto">
              <table aria-labelledby="sales-history-title" className="w-full whitespace-nowrap text-sm tabular-nums">
                <thead className="bg-app-bg text-xs text-text-muted">
                  <tr>
                    <th scope="col" className="px-4 py-2.5 text-left sm:px-6">Fecha</th>
                    <th scope="col" className="px-3 py-2.5 text-right">Pagadas</th>
                    <th scope="col" className="px-3 py-2.5 text-right">Pendientes</th>
                    <th scope="col" className="px-3 py-2.5 text-right">Anuladas</th>
                    <th scope="col" className="px-4 py-2.5 text-right sm:px-6">Total pagado (COP)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle">
                  {[...daily].reverse().map((day) => (
                    <tr key={day.key} className={day.dateValue === filterDate ? 'bg-blue-50/80' : 'hover:bg-app-bg'}>
                      <th scope="row" className="px-4 text-left font-normal sm:px-6">
                        <button type="button" onClick={() => {
                          setSelectedDate(day.dateValue);
                          hourlyTitle.current?.focus();
                        }}
                          aria-current={day.dateValue === filterDate ? 'date' : undefined}
                          className="min-h-10 rounded font-semibold text-brand-hover hover:underline focus-visible:outline-2 focus-visible:outline-brand">
                          {day.dateLabel}
                        </button>
                      </th>
                      <td className="px-3 text-right">
                        <span className={day.paid ? 'rounded-full bg-status-success-bg px-2 py-0.5 font-semibold text-status-success' : 'text-text-muted'}>{day.paid}</span>
                      </td>
                      <td className="px-3 text-right">
                        <span className={day.pending ? 'rounded-full bg-status-warning-bg px-2 py-0.5 font-semibold text-status-warning' : 'text-text-muted'}>{day.pending}</span>
                      </td>
                      <td className="px-3 text-right">
                        <span className={day.cancelled ? 'rounded-full bg-status-danger-bg px-2 py-0.5 font-semibold text-status-danger' : 'text-text-muted'}>{day.cancelled}</span>
                      </td>
                      <td className="px-4 text-right font-semibold text-navy sm:px-6">{currency.format(day.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
