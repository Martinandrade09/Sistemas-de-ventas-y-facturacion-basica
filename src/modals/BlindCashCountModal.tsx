import React, { useState, useEffect } from 'react';
import { CashSession, User } from '../types';
import { CloseCashResult } from '../services/api/cajaService';
import { ApiError } from '../services/api/httpClient';

interface BlindCashCountModalProps {
  session: CashSession | null;
  isOpen: boolean;
  onClose: () => void;
  currentUser: User;
  onToast: (msg: string, isError?: boolean) => void;
  onCompleteArqueo?: (countedTotal: number) => Promise<CloseCashResult>;
}

const ZERO_COUNTS: { [key: string]: number } = {
  b100k: 0,
  b50k: 0,
  b20k: 0,
  b10k: 0,
  b5k: 0,
  b2k: 0,
  m1000: 0,
  m500: 0,
  m200: 0,
  m100: 0,
  m50: 0,
};

export const BlindCashCountModal: React.FC<BlindCashCountModalProps> = ({
  session,
  isOpen,
  onClose,
  currentUser,
  onToast,
  onCompleteArqueo,
}) => {
  const [counts, setCounts] = useState<{ [key: string]: number }>(ZERO_COUNTS);
  const [revealExpected, setRevealExpected] = useState(false);
  const [isClosing, setIsClosing] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setCounts(ZERO_COUNTS);
    setRevealExpected(false);
    setIsClosing(false);
  }, [isOpen]);

  if (!isOpen || !session) return null;

  const expectedCash = session.openingBalance + session.totalSalesCash - session.totalOutflows - session.totalRefunds;

  const denominationValues: { key: string; label: string; value: number; type: 'billete' | 'moneda' }[] = [
    { key: 'b100k', label: '$100,000', value: 100000, type: 'billete' },
    { key: 'b50k', label: '$50,000', value: 50000, type: 'billete' },
    { key: 'b20k', label: '$20,000', value: 20000, type: 'billete' },
    { key: 'b10k', label: '$10,000', value: 10000, type: 'billete' },
    { key: 'b5k', label: '$5,000', value: 5000, type: 'billete' },
    { key: 'b2k', label: '$2,000', value: 2000, type: 'billete' },
    { key: 'm1000', label: '$1,000', value: 1000, type: 'moneda' },
    { key: 'm500', label: '$500', value: 500, type: 'moneda' },
    { key: 'm200', label: '$200', value: 200, type: 'moneda' },
    { key: 'm100', label: '$100', value: 100, type: 'moneda' },
    { key: 'm50', label: '$50', value: 50, type: 'moneda' },
  ];

  const totalCalculated = denominationValues.reduce((sum, item) => {
    return sum + (counts[item.key] || 0) * item.value;
  }, 0);

  const difference = totalCalculated - expectedCash;

  const handleCountChange = (key: string, val: number) => {
    setCounts((prev) => ({
      ...prev,
      [key]: Math.max(0, val),
    }));
  };

  const handleFinishArqueo = async () => {
    if (isClosing || !onCompleteArqueo) return;
    setIsClosing(true);
    try {
      const result = await onCompleteArqueo(totalCalculated);
      if (result.estadoArqueo === 'CUADRADO') {
        onToast('Caja cerrada y arqueo cuadrado sin diferencias ($0 COP).', false);
      } else if (result.estadoArqueo === 'SOBRANTE') {
        onToast(`Caja cerrada con SOBRANTE de +$${result.diferencia.toLocaleString('es-CO')} COP.`, false);
      } else {
        onToast(`Caja cerrada con FALTANTE de -$${Math.abs(result.diferencia).toLocaleString('es-CO')} COP.`, true);
      }
      onClose();
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : err instanceof Error
          ? err.message
          : 'No fue posible cerrar la caja.';
      onToast(msg, true);
    } finally {
      setIsClosing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto">
      <div className="relative w-full max-w-3xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col my-6 animate-in fade-in zoom-in-95 duration-150">
        {/* Header Strip */}
        <div className="p-5 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center">
              <span className="material-symbols-outlined text-[24px]">point_of_sale</span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-base text-white">
                  Arqueo Físico de Gaveta (Control de Cuadre Ciego)
                </h3>
              </div>
              <p className="text-xs text-slate-400">
                {session.registerNumber} · {session.turnName} · Cajero: {session.cashier}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto text-slate-800">
          {/* Principle explanation */}
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 flex items-start gap-2.5">
            <span className="material-symbols-outlined text-blue-600 text-[20px] shrink-0 mt-0.5">
              visibility_off
            </span>
            <div>
              <strong className="text-slate-900">Principio de Arqueo Ciego:</strong> Para prevenir sesgos en el conteo de efectivo, el cajero declara físicamente cada denominación de billetes y monedas antes de compararlo con el saldo esperado del turno.
            </div>
          </div>

          {/* Denominations Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Billetes */}
            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2.5">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[16px] text-emerald-600">payments</span>
                Billetes en Gaveta
              </span>
              <div className="space-y-2">
                {denominationValues
                  .filter((d) => d.type === 'billete')
                  .map((d) => (
                    <div key={d.key} className="flex items-center justify-between text-xs bg-white p-2 rounded-lg border border-slate-200">
                      <span className="font-bold text-slate-800 w-20">{d.label}</span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleCountChange(d.key, (counts[d.key] || 0) - 1)}
                          className="w-6 h-6 rounded bg-slate-100 hover:bg-slate-200 font-bold flex items-center justify-center text-slate-700 cursor-pointer"
                        >
                          -
                        </button>
                        <input
                          type="number"
                          min={0}
                          value={counts[d.key] || 0}
                          onChange={(e) => handleCountChange(d.key, parseInt(e.target.value) || 0)}
                          className="w-12 text-center font-mono font-bold border border-slate-300 rounded px-1 py-0.5 text-slate-900"
                        />
                        <button
                          type="button"
                          onClick={() => handleCountChange(d.key, (counts[d.key] || 0) + 1)}
                          className="w-6 h-6 rounded bg-slate-100 hover:bg-slate-200 font-bold flex items-center justify-center text-slate-700 cursor-pointer"
                        >
                          +
                        </button>
                      </div>
                      <span className="font-mono text-slate-600 w-28 text-right font-medium">
                        ${((counts[d.key] || 0) * d.value).toLocaleString('es-CO')}
                      </span>
                    </div>
                  ))}
              </div>
            </div>

            {/* Monedas */}
            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2.5">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[16px] text-amber-600">monetization_on</span>
                Monedas en Gaveta
              </span>
              <div className="space-y-2">
                {denominationValues
                  .filter((d) => d.type === 'moneda')
                  .map((d) => (
                    <div key={d.key} className="flex items-center justify-between text-xs bg-white p-2 rounded-lg border border-slate-200">
                      <span className="font-bold text-slate-800 w-20">{d.label}</span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleCountChange(d.key, (counts[d.key] || 0) - 1)}
                          className="w-6 h-6 rounded bg-slate-100 hover:bg-slate-200 font-bold flex items-center justify-center text-slate-700 cursor-pointer"
                        >
                          -
                        </button>
                        <input
                          type="number"
                          min={0}
                          value={counts[d.key] || 0}
                          onChange={(e) => handleCountChange(d.key, parseInt(e.target.value) || 0)}
                          className="w-12 text-center font-mono font-bold border border-slate-300 rounded px-1 py-0.5 text-slate-900"
                        />
                        <button
                          type="button"
                          onClick={() => handleCountChange(d.key, (counts[d.key] || 0) + 1)}
                          className="w-6 h-6 rounded bg-slate-100 hover:bg-slate-200 font-bold flex items-center justify-center text-slate-700 cursor-pointer"
                        >
                          +
                        </button>
                      </div>
                      <span className="font-mono text-slate-600 w-28 text-right font-medium">
                        ${((counts[d.key] || 0) * d.value).toLocaleString('es-CO')}
                      </span>
                    </div>
                  ))}
              </div>
            </div>
          </div>

          {/* Arqueo Comparison Section */}
          <div className="p-5 rounded-xl bg-slate-900 text-white flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="space-y-1 text-center sm:text-left">
              <span className="text-xs text-slate-400 uppercase tracking-wider block">
                Total Físico Conteo Gaveta
              </span>
              <span className="text-3xl font-extrabold font-mono text-emerald-400">
                ${totalCalculated.toLocaleString('es-CO')}{' '}
                <span className="text-xs text-slate-400 font-normal">COP</span>
              </span>
            </div>

            <div className="flex flex-col items-center sm:items-end gap-1.5">
              {!revealExpected ? (
                <button
                  type="button"
                  onClick={() => setRevealExpected(true)}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer shadow-sm"
                >
                  <span className="material-symbols-outlined text-[16px]">verified</span>
                  <span>Verificar contra Saldo Teórico del Sistema</span>
                </button>
              ) : (
                <div className="text-right space-y-1">
                  <span className="text-xs text-slate-400 block">
                    Saldo Teórico Sistema: <strong>${expectedCash.toLocaleString('es-CO')} COP</strong>
                  </span>
                  <div
                    className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold ${
                      difference === 0
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                        : difference > 0
                        ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                        : 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[16px]">
                      {difference === 0 ? 'check_circle' : difference > 0 ? 'trending_up' : 'warning'}
                    </span>
                    <span>
                      {difference === 0
                        ? 'CUADRE PERFECTO: $0 COP'
                        : difference > 0
                        ? `SOBRANTE: +$${difference.toLocaleString('es-CO')} COP`
                        : `FALTANTE: -$${Math.abs(difference).toLocaleString('es-CO')} COP`}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="bg-slate-50 border-t border-slate-200 px-6 py-4 flex items-center justify-between text-xs">
          <span className="text-slate-500">
            Responsable: <strong>{currentUser.name}</strong> ({currentUser.roleLabel})
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isClosing}
              className="px-4 py-2 bg-white text-slate-700 font-semibold rounded-lg border border-slate-200 hover:bg-slate-100 transition-colors cursor-pointer disabled:opacity-50"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleFinishArqueo}
              disabled={isClosing}
              className="px-5 py-2 bg-slate-900 hover:bg-blue-600 disabled:opacity-50 text-white font-bold rounded-lg transition-colors shadow-sm cursor-pointer"
            >
              {isClosing ? 'Cerrando caja...' : 'Confirmar Cierre de Caja'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
