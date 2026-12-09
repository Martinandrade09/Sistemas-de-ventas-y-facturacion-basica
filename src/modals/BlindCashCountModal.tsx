import { useRef, useState } from 'react';
import { ArrowDownCircle, Banknote, Building2, CircleCheck, ClipboardList } from 'lucide-react';
import { Modal } from '../components/ui';
import type { CloseCashResult } from '../services/api/cajaService';
import type { CashSession } from '../types';

type PaymentMethod = 'EFECTIVO' | 'TRANSFERENCIA';

interface BlindCashCountModalProps {
  session: CashSession | null;
  onClose: () => void;
  onCompleteArqueo: (countedTotal: number) => Promise<CloseCashResult>;
  onRegisterExpense: (monto: number, metodo: PaymentMethod, motivo: string) => Promise<void>;
  expenseOnly?: boolean;
}

const denominations = [100000, 50000, 20000, 10000, 5000, 2000, 1000, 500, 200, 100, 50];
const cop = new Intl.NumberFormat('es-CO', {
  style: 'currency', currency: 'COP', minimumFractionDigits: 0, maximumFractionDigits: 2,
});
const amountLimit = 9999999999.99;
const field = 'w-full min-h-10 rounded-lg border border-border-subtle bg-white px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-brand disabled:opacity-60';
const primaryButton = 'inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-50';
const secondaryButton = 'inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-border-subtle bg-white px-4 text-sm font-semibold text-navy hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-50';

export function CashCloseReport({ report }: { report: CloseCashResult }) {
  const statusText = {
    CUADRADO: { label: 'Caja cuadrada', color: 'bg-status-success-bg text-status-success' },
    SOBRANTE: { label: 'Sobrante', color: 'bg-status-warning-bg text-status-warning' },
    FALTANTE: { label: 'Faltante', color: 'bg-status-danger-bg text-status-danger' },
    SIN_CONTEO: { label: 'Cierre automático', color: 'bg-blue-50 text-navy' },
  }[report.estadoArqueo];
  const breakdown = [
    ['Saldo de apertura', report.saldoInicial, null],
    ['Ingresos', report.efectivo.ingresos, report.transferencias.ingresos],
    ['Egresos', -report.efectivo.egresos, -report.transferencias.egresos],
    ['Devoluciones', -report.efectivo.devoluciones, -report.transferencias.devoluciones],
    ['Total esperado', report.saldoEsperado, report.transferencias.neto],
  ] as const;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-blue-50 px-4 py-3">
        <div>
          <p className="text-sm font-semibold text-navy">{report.numeroCaja} · {report.cajero}</p>
          <p className="mt-0.5 text-xs text-text-muted">Apertura {report.apertura} · Cierre {report.cierre}</p>
        </div>
        <p className="text-sm font-semibold text-navy">
          {report.ventasCobradas} {report.ventasCobradas === 1 ? 'venta cobrada' : 'ventas cobradas'} · {cop.format(report.totalVentas)} COP
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-blue-200 p-3">
          <p className="flex items-center gap-2 text-xs font-semibold text-brand-hover"><Banknote size={16} aria-hidden="true" /> Efectivo esperado</p>
          <p className="mt-1 break-words text-lg font-bold text-navy tabular-nums">{cop.format(report.saldoEsperado)}</p>
          {report.montoContado !== null && (
            <p className="text-xs text-text-muted">Efectivo contado {cop.format(report.montoContado)}</p>
          )}
        </div>
        <div className="rounded-xl border border-blue-200 p-3">
          <p className="flex items-center gap-2 text-xs font-semibold text-brand-hover"><Building2 size={16} aria-hidden="true" /> Transferencias netas</p>
          <p className="mt-1 break-words text-lg font-bold text-navy tabular-nums">{cop.format(report.transferencias.neto)}</p>
        </div>
        <div className={'rounded-xl p-3 ' + statusText.color}>
          <p className="text-xs font-semibold">{statusText.label}</p>
          {report.diferencia === null ? (
            <p className="mt-1 text-sm font-medium">Conteo físico sin registrar</p>
          ) : (
            <>
              <p className="mt-1 break-words text-lg font-bold tabular-nums">{cop.format(report.diferencia)}</p>
              <p className="text-xs">Diferencia de efectivo</p>
            </>
          )}
        </div>
      </div>

      <section aria-labelledby="cash-close-breakdown">
        <h3 id="cash-close-breakdown" className="mb-2 text-sm font-bold text-navy">Movimientos del turno</h3>
        <div className="overflow-x-auto rounded-xl border border-border-subtle">
          <table aria-labelledby="cash-close-breakdown" className="w-full whitespace-nowrap text-sm tabular-nums">
            <thead className="bg-app-bg text-xs text-text-muted">
              <tr>
                <th scope="col" className="px-3 py-2.5 text-left">Concepto</th>
                <th scope="col" className="px-3 py-2.5 text-right">Efectivo</th>
                <th scope="col" className="px-3 py-2.5 text-right">Transferencias</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              {breakdown.map(([label, cash, bank]) => (
                <tr key={label} className={label === 'Total esperado' ? 'bg-blue-50 font-semibold text-navy' : ''}>
                  <th scope="row" className="px-3 py-2 text-left font-medium">{label}</th>
                  <td className="px-3 py-2 text-right">{cop.format(cash === 0 ? 0 : cash)}</td>
                  <td className="px-3 py-2 text-right">{bank === null ? '—' : cop.format(bank === 0 ? 0 : bank)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="cash-close-expenses">
        <h3 id="cash-close-expenses" className="mb-2 text-sm font-bold text-navy">Salidas de dinero y sus motivos</h3>
        {report.salidas.length > 0 ? (
          <ul className="divide-y divide-border-subtle rounded-xl border border-border-subtle">
            {report.salidas.map((salida) => (
              <li key={salida.id} className="flex flex-wrap justify-between gap-x-3 gap-y-1 px-3 py-2.5">
                <div className="min-w-0 flex-1 break-words">
                  <p className="text-sm font-semibold text-text-main">{salida.motivo}</p>
                  <p className="text-xs text-text-muted">
                    {salida.tipo === 'EGRESO' ? 'Egreso' : 'Devolución'} · {salida.metodo === 'EFECTIVO' ? 'Efectivo' : 'Transferencia'} · {salida.fecha} · {salida.responsable}
                  </p>
                </div>
                <span className="text-sm font-semibold text-status-danger tabular-nums">{cop.format(-salida.monto)}</span>
              </li>
            ))}
          </ul>
        ) : <p className="text-sm text-text-muted">El turno terminó sin egresos ni devoluciones.</p>}
      </section>
    </div>
  );
}

export function BlindCashCountModal({ session, onClose, onCompleteArqueo, onRegisterExpense, expenseOnly = false }: BlindCashCountModalProps) {
  const [initialSession] = useState(session);
  const [report, setReport] = useState<CloseCashResult | null>(null);
  const [counted, setCounted] = useState('');
  const [counts, setCounts] = useState<Record<number, number>>({});
  const [showExpense, setShowExpense] = useState(expenseOnly);
  const [expense, setExpense] = useState({ monto: '', metodo: 'EFECTIVO' as PaymentMethod, motivo: '' });
  const [expenseSaved, setExpenseSaved] = useState(false);
  const [busy, setBusy] = useState<'closing' | 'expense' | null>(null);
  const [error, setError] = useState('');
  const submitting = useRef(false);

  if (!initialSession) return null;

  const handleClose = () => {
    if (!submitting.current) onClose();
  };

  const setDenominationCount = (denomination: number, value: string) => {
    const count = Number(value);
    if (!Number.isSafeInteger(count) || count < 0 || count > Math.floor(amountLimit / denomination)) return;
    const next = { ...counts, [denomination]: count };
    const total = denominations.reduce((sum, item) => sum + item * (next[item] ?? 0), 0);
    setCounts(next);
    setCounted(String(total));
  };

  const saveExpense = async () => {
    const motivo = expense.motivo.trim();
    if (submitting.current) return;
    if (!motivo) {
      setError('Escribe el motivo de la salida de dinero.');
      return;
    }
    submitting.current = true;
    setBusy('expense');
    setError('');
    try {
      await onRegisterExpense(Number(expense.monto), expense.metodo, motivo);
      setExpenseSaved(true);
      setExpense({ monto: '', metodo: 'EFECTIVO', motivo: '' });
      setShowExpense(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No fue posible registrar el egreso.');
    } finally {
      submitting.current = false;
      setBusy(null);
    }
  };

  const closeCash = async () => {
    if (submitting.current || showExpense || counted.trim() === '') return;
    submitting.current = true;
    setBusy('closing');
    setError('');
    try {
      setReport(await onCompleteArqueo(Number(counted)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No fue posible cerrar la caja.');
    } finally {
      submitting.current = false;
      setBusy(null);
    }
  };

  return (
    <Modal isOpen onClose={handleClose} maxWidthClass="max-w-3xl"
      title={report ? 'Informe de cierre de caja' : expenseOnly ? 'Registrar egreso de caja' : 'Cierre de caja'}
      subtitle={report ? undefined : initialSession.registerNumber + ' · ' + initialSession.cashier}
      footer={report || expenseOnly ? (
        <button type="button" onClick={handleClose} disabled={busy !== null} className={primaryButton}>Listo</button>
      ) : (
        <>
          <button type="button" onClick={handleClose} disabled={busy !== null} className={secondaryButton}>Cancelar</button>
          <button form="cash-close-form" type="submit" disabled={busy !== null || showExpense || counted === ''} className={primaryButton}>
            {busy === 'closing' ? 'Cerrando caja…' : 'Confirmar y ver informe'}
          </button>
        </>
      )}>
      {report ? <CashCloseReport report={report} /> : (
        <div className="space-y-4">
          {!expenseOnly && <p className="rounded-xl bg-blue-50 px-4 py-3 text-sm text-navy">
            Registra el efectivo que contaste en la gaveta. Al confirmar, TechPOS calculará los saldos del turno y mostrará si hubo faltante o sobrante.
          </p>}
          {error && <p role="alert" className="rounded-lg bg-status-danger-bg px-3 py-2 text-sm text-status-danger">{error}</p>}

          {!expenseOnly && <form id="cash-close-form" onSubmit={(event) => { event.preventDefault(); void closeCash(); }} className="space-y-3">
            <label className="grid gap-1 text-sm font-semibold text-navy">
              Efectivo contado en COP
              <input type="number" inputMode="decimal" min="0" max={amountLimit} step="0.01" required autoFocus
                value={counted} onChange={(event) => setCounted(event.target.value)} disabled={busy !== null}
                placeholder="0" className={field} />
            </label>
            <details className="rounded-xl border border-border-subtle p-3">
              <summary className="cursor-pointer text-sm font-semibold text-brand-hover">Calcular por billetes y monedas</summary>
              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {denominations.map((value) => (
                  <label key={value} className="grid gap-1 text-xs font-semibold text-navy">
                    {cop.format(value)}
                    <input type="number" inputMode="numeric" min="0" step="1" value={counts[value] ?? ''}
                      placeholder="0" disabled={busy !== null} className={field}
                      onChange={(event) => setDenominationCount(value, event.target.value)} />
                  </label>
                ))}
              </div>
            </details>
          </form>}

          <section aria-labelledby="cash-expense-title" className="rounded-xl border border-orange-200 bg-orange-50 p-3 sm:p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 id="cash-expense-title" className="flex items-center gap-2 text-sm font-bold text-navy">
                <ArrowDownCircle size={18} className="text-status-warning" aria-hidden="true" /> Salidas de dinero
              </h3>
              {!showExpense && (
                <button type="button" disabled={busy !== null} onClick={() => {
                  setShowExpense(true); setExpenseSaved(false); setError('');
                }} className={secondaryButton}>Registrar egreso</button>
              )}
            </div>
            {expenseSaved && <p role="status" className="mt-2 flex items-center gap-2 text-sm text-status-success">
              <CircleCheck size={16} aria-hidden="true" /> Egreso guardado. Se incluirá en el informe del turno.
            </p>}
            {showExpense && (
              <form onSubmit={(event) => { event.preventDefault(); void saveExpense(); }} className="mt-3 space-y-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="grid gap-1 text-xs font-semibold text-navy">
                    Monto en COP
                    <input type="number" inputMode="decimal" min="0.01" max={amountLimit} step="0.01" required
                      disabled={busy !== null} value={expense.monto} className={field}
                      onChange={(event) => setExpense({ ...expense, monto: event.target.value })} />
                  </label>
                  <label className="grid gap-1 text-xs font-semibold text-navy">
                    Medio de salida
                    <select value={expense.metodo} disabled={busy !== null} className={field}
                      onChange={(event) => setExpense({ ...expense, metodo: event.target.value as PaymentMethod })}>
                      <option value="EFECTIVO">Efectivo</option>
                      <option value="TRANSFERENCIA">Transferencia</option>
                    </select>
                  </label>
                </div>
                <label className="grid gap-1 text-xs font-semibold text-navy">
                  Motivo del egreso
                  <textarea rows={2} required maxLength={255} disabled={busy !== null} value={expense.motivo}
                    placeholder="Ej. Pago del domicilio de la orden 018"
                    onChange={(event) => setExpense({ ...expense, motivo: event.target.value })} className={field} />
                </label>
                <div className="flex flex-wrap gap-2">
                  {!expenseOnly && <button type="button" disabled={busy !== null} onClick={() => { setShowExpense(false); setError(''); }} className={secondaryButton}>
                    Volver al cierre
                  </button>}
                  <button type="submit" disabled={busy !== null} className={primaryButton}>
                    {busy === 'expense' ? 'Guardando…' : 'Guardar egreso'}
                  </button>
                </div>
              </form>
            )}
          </section>
          <p className="flex items-center gap-2 text-xs text-text-muted">
            <ClipboardList size={15} aria-hidden="true" /> El informe incluye los movimientos registrados desde la apertura de este turno.
          </p>
        </div>
      )}
    </Modal>
  );
}
