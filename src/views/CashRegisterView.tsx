import React, { useState, useEffect } from 'react';
import { Sale, CashSession, User, Product } from '../types';
import { saleService } from '../services/api/saleService';
import { ApiError } from '../services/api/httpClient';
import { Alert, LoadingState, ErrorState } from '../components/ui';

interface CashRegisterViewProps {
  sales: Sale[];
  products: Product[];
  cashSession: CashSession | null;
  currentUser: User;
  isLoading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  onOpenCashRegister: (saldoInicial: number) => Promise<void>;
  onConfirmPayment: (
    saleId: number,
    method: 'EFECTIVO' | 'TRANSFERENCIA',
    referencia?: string
  ) => Promise<Sale>;
  onOpenBlindCountModal: () => void;
  isClosing?: boolean;
  onOpenExpense: () => void;
  onViewVoucher: (sale: Sale) => void;
  onToast: (msg: string, isError?: boolean) => void;
}

export const CashRegisterView: React.FC<CashRegisterViewProps> = ({
  sales,
  products,
  cashSession,
  currentUser,
  isLoading = false,
  error = null,
  onRetry,
  onOpenCashRegister,
  onConfirmPayment,
  onOpenBlindCountModal,
  isClosing = false,
  onOpenExpense,
  onViewVoucher,
  onToast,
}) => {
  const pendingSales = sales.filter((s) => s.status === 'PENDIENTE');
  const paidSales = sales.filter((s) => s.status === 'PAGADA');

  const [openingAmountInput, setOpeningAmountInput] = useState<string>('0');
  const [openingError, setOpeningError] = useState<string>('');
  const [isOpeningCaja, setIsOpeningCaja] = useState(false);

  const [selectedSaleId, setSelectedSaleId] = useState<number | null>(null);
  const [selectedSaleDetail, setSelectedSaleDetail] = useState<Sale | null>(null);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<'EFECTIVO' | 'TRANSFERENCIA'>('EFECTIVO');
  const [receivedAmount, setReceivedAmount] = useState<number>(0);
  const [transferReference, setTransferReference] = useState<string>('');
  const [paymentError, setPaymentError] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [lastPaidSale, setLastPaidSale] = useState<Sale | null>(null);

  const selectedSummary =
    pendingSales.find((s) => s.id === selectedSaleId) || pendingSales[0] || null;

  useEffect(() => {
    if (!selectedSummary) {
      setSelectedSaleDetail(null);
      setReceivedAmount(0);
      return;
    }

    setPaymentError('');
    setReceivedAmount(selectedSummary.total);

    if (selectedSummary.items.length > 0) {
      setSelectedSaleDetail(selectedSummary);
      return;
    }

    let active = true;
    setIsLoadingDetail(true);
    saleService
      .obtenerPorId(selectedSummary.id)
      .then((detail) => {
        if (active) setSelectedSaleDetail(detail);
      })
      .catch(() => {
        if (active) setSelectedSaleDetail(selectedSummary);
      })
      .finally(() => {
        if (active) setIsLoadingDetail(false);
      });

    return () => {
      active = false;
    };
  }, [selectedSummary]);

  const activeSale = selectedSaleDetail ?? selectedSummary;

  const changeAmount =
    paymentMethod === 'EFECTIVO' && activeSale
      ? Math.max(0, receivedAmount - activeSale.total)
      : 0;

  const handlePay = async () => {
    if (isProcessing || !activeSale) return;

    setPaymentError('');

    if (paymentMethod === 'EFECTIVO' && receivedAmount < activeSale.total) {
      const msg = `El monto recibido ($${receivedAmount.toLocaleString('es-CO')}) es menor al total de la venta ($${activeSale.total.toLocaleString('es-CO')}).`;
      setPaymentError(msg);
      onToast(msg, true);
      return;
    }

    if (paymentMethod === 'TRANSFERENCIA' && !transferReference.trim()) {
      const msg = 'Para pagos por transferencia la referencia bancaria es obligatoria.';
      setPaymentError(msg);
      onToast(msg, true);
      return;
    }

    for (const item of activeSale.items) {
      const prod = products.find((p) => p.id === item.productId);
      if (prod && prod.currentStock < item.quantity) {
        const msg = `Stock insuficiente para ${prod.name} (Disponible: ${prod.currentStock}, Requerido: ${item.quantity}).`;
        setPaymentError(msg);
        onToast(msg, true);
        return;
      }
    }

    setIsProcessing(true);
    try {
      const paidSale = await onConfirmPayment(
        activeSale.id,
        paymentMethod,
        paymentMethod === 'TRANSFERENCIA' ? transferReference.trim() : undefined
      );
      setLastPaidSale(paidSale);
      setTransferReference('');
      setSelectedSaleId(null);
      onToast(
        `Venta ${paidSale.correlativeNumber} cobrada. Comprobante ${paidSale.voucherNumber} emitido.`,
        false
      );
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : err instanceof Error
          ? err.message
          : 'No fue posible confirmar el cobro.';
      setPaymentError(msg);
      onToast(msg, true);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleOpenCajaSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isOpeningCaja) return;

    const parsed = Number(openingAmountInput);
    if (!Number.isFinite(parsed) || parsed < 0) {
      setOpeningError('El saldo inicial debe ser un número mayor o igual a cero.');
      return;
    }

    setOpeningError('');
    setIsOpeningCaja(true);
    try {
      await onOpenCashRegister(parsed);
      setOpeningAmountInput('0');
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : err instanceof Error
          ? err.message
          : 'No fue posible abrir la caja.';
      setOpeningError(msg);
      onToast(msg, true);
    } finally {
      setIsOpeningCaja(false);
    }
  };

  if (isLoading && !cashSession && sales.length === 0) {
    return (
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <LoadingState message="Cargando estado de caja y ventas pendientes..." />
      </div>
    );
  }

  if (error && !cashSession && sales.length === 0) {
    return (
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <ErrorState title="No se pudo cargar el módulo de caja" message={error} onRetry={onRetry} />
      </div>
    );
  }

  const isCashOpen = Boolean(cashSession && cashSession.status === 'ABIERTA');
  const expectedPhysical = cashSession
    ? cashSession.openingBalance +
      cashSession.totalSalesCash -
      cashSession.totalOutflows -
      cashSession.totalRefunds
    : 0;
  const receiptSale = lastPaidSale || paidSales[0] || null;

  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-6 animate-in fade-in duration-150">
      {/* 1. Meta Header Strip / Apertura de Caja */}
      {!isCashOpen ? (
        <div className="bg-white rounded-2xl border border-amber-300 p-5 sm:p-6 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-amber-800 bg-amber-100 px-2.5 py-0.5 rounded mb-1">
                Caja Cerrada
              </span>
              <h2 className="text-base font-bold text-slate-900">
                Apertura de Caja Requerida
              </h2>
              <p className="text-xs text-slate-600">
                No tienes una caja abierta actualmente. Ingresa el saldo inicial para habilitar los cobros de ventas pendientes.
              </p>
            </div>
          </div>

          {openingError && <Alert variant="error">{openingError}</Alert>}

          <form
            onSubmit={handleOpenCajaSubmit}
            className="flex flex-col sm:flex-row items-stretch sm:items-end gap-3"
          >
            <div className="flex-1 max-w-xs space-y-1">
              <label htmlFor="opening-balance" className="block text-xs font-bold text-slate-700">
                Saldo Inicial en Efectivo (COP) *
              </label>
              <input
                id="opening-balance"
                type="number"
                min={0}
                step="any"
                value={openingAmountInput}
                onChange={(e) => setOpeningAmountInput(e.target.value)}
                disabled={isOpeningCaja}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg font-mono text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <button
              type="submit"
              disabled={isOpeningCaja}
              className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-xs font-bold rounded-lg transition-colors cursor-pointer"
            >
              {isOpeningCaja ? 'Abriendo caja...' : 'Abrir Caja'}
            </button>
          </form>
        </div>
      ) : (
        <>
          <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4 shadow-sm text-xs">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2 bg-emerald-50 text-emerald-800 font-bold px-3 py-1.5 rounded-xl border border-emerald-200/60">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                <span>{cashSession?.registerNumber}</span>
              </div>

              <span className="text-slate-600">
                ESTADO: <strong className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">{cashSession?.status}</strong>
              </span>

              <span className="text-slate-300">|</span>

              <span className="text-slate-600">
                CAJERO: <strong>{cashSession?.cashier} (ID: {cashSession?.cashierId})</strong>
              </span>

              <span className="text-slate-300">|</span>

              <span className="text-slate-600">
                APERTURA: <strong>{cashSession?.openingTime}</strong>
              </span>
            </div>

            <div className="flex items-center gap-1.5 text-blue-700 font-bold bg-blue-50 px-3 py-1.5 rounded-xl border border-blue-200/60">
              <span className="material-symbols-outlined text-[16px]">verified</span>
              <span>Caja Activa Conectada</span>
            </div>
          </div>

          {/* 2. Dynamic Cash Register Audit Strip (Arqueo Dinámico) */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-slate-900 font-bold text-sm">
                <span className="material-symbols-outlined text-blue-600 text-[20px]">account_balance_wallet</span>
                <h3>Resumen de Caja Activa</h3>
              </div>
              <span className="text-xs text-slate-400 font-medium">Totales calculados por servidor</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-col justify-between">
                <span className="text-[11px] text-slate-500 font-medium">Saldo Inicial Efectivo</span>
                <span className="text-lg font-bold text-slate-900 font-mono mt-1">
                  ${(cashSession?.openingBalance ?? 0).toLocaleString('es-CO')}
                </span>
                <span className="text-[10px] text-slate-400 mt-1">Base inicial de cajón</span>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-col justify-between">
                <span className="text-[11px] text-emerald-700 font-semibold">(+) Ingresos Ventas</span>
                <span className="text-lg font-bold text-emerald-600 font-mono mt-1">
                  +${(cashSession?.totalSalesCash ?? 0).toLocaleString('es-CO')}
                </span>
                <span className="text-[10px] text-slate-400 mt-1">Cobranzas en efectivo</span>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-col justify-between">
                <span className="text-[11px] text-rose-700 font-semibold">(-) Egresos Efectivo</span>
                <span className="text-lg font-bold text-rose-600 font-mono mt-1">
                  -${(cashSession?.totalOutflows ?? 0).toLocaleString('es-CO')}
                </span>
                <span className="text-[10px] text-slate-400 mt-1">Salidas registradas</span>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-col justify-between">
                <span className="text-[11px] text-slate-500 font-medium">(-) Devoluciones</span>
                <span className="text-lg font-bold text-slate-900 font-mono mt-1">
                  -${(cashSession?.totalRefunds ?? 0).toLocaleString('es-CO')}
                </span>
                <span className="text-[10px] text-slate-400 mt-1">Anulaciones en efectivo</span>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-900 text-white flex flex-col justify-between shadow-sm">
                <span className="text-[11px] text-emerald-400 font-bold uppercase tracking-wider">
                  (=) SALDO ESPERADO
                </span>
                <span className="text-xl font-extrabold text-emerald-400 font-mono mt-1">
                  ${expectedPhysical.toLocaleString('es-CO')}
                </span>
                <span className="text-[10px] text-slate-400 mt-1">Efectivo esperado en caja</span>
              </div>

              <div className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-200 flex flex-col justify-between">
                <span className="text-[11px] text-blue-800 font-semibold flex items-center justify-between">
                  <span>Transferencias Bancarias</span>
                  <span className="material-symbols-outlined text-[15px]">account_balance</span>
                </span>
                <span className="text-lg font-bold text-blue-700 font-mono mt-1">
                  ${(cashSession?.totalSalesBank ?? 0).toLocaleString('es-CO')}
                </span>
                <span className="text-[10px] text-slate-500 mt-1">No afecta el cajón físico</span>
              </div>
            </div>
          </div>
        </>
      )}

      {/* 3. Main Two Column Section: Pending Queue vs Checkout Gateway */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column (7 cols): Ventas Pendientes por Cobrar */}
        <div className="lg:col-span-7 flex flex-col gap-5">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold text-sm text-slate-900">Ventas Pendientes por Cobrar</h3>
                <p className="text-xs text-slate-500">Pedidos despachados desde mostrador en espera de validación de pago</p>
              </div>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800 font-mono">
                {pendingSales.length} órdenes en cola
              </span>
            </div>

            {pendingSales.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400 space-y-1">
                <span className="material-symbols-outlined text-[32px] text-slate-300">done_all</span>
                <p>No hay ventas pendientes por cobrar en este momento.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {pendingSales.map((sale) => {
                  const isSelected = sale.id === activeSale?.id;
                  return (
                    <div
                      key={sale.id}
                      onClick={() => setSelectedSaleId(sale.id)}
                      className={`p-4 rounded-xl border transition-all cursor-pointer ${
                        isSelected
                          ? 'border-blue-600 bg-blue-50/40 ring-2 ring-blue-500/20'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="w-7 h-7 rounded-lg bg-blue-600 text-white font-mono font-bold text-xs flex items-center justify-center">
                              #{sale.id.toString().slice(-2)}
                            </span>
                            <span className="font-bold text-slate-900 text-sm">
                              Venta #{sale.id}
                            </span>
                            <span className="px-2 py-0.2 rounded font-bold text-[10px] bg-blue-100 text-blue-800 uppercase">
                              EN CAJA
                            </span>
                          </div>
                          <p className="text-xs text-slate-600">
                            Cliente: <strong className="text-slate-800">{sale.customer.name}</strong> · CC: {sale.customer.documentNumber}
                          </p>
                        </div>

                        <div className="text-right">
                          <span className="font-mono font-extrabold text-base text-slate-900 block">
                            ${sale.total.toLocaleString('es-CO')} COP
                          </span>
                          <span className="text-[10px] text-slate-400">Total Facturado</span>
                        </div>
                      </div>

                      {/* Items Preview */}
                      <div className="mt-3 pt-2.5 border-t border-slate-100 space-y-1 text-xs">
                        <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
                          Detalle de la Orden:
                        </span>
                        {sale.items.length > 0 ? (
                          sale.items.map((it, idx) => (
                            <div key={idx} className="flex justify-between text-slate-600">
                              <span>{it.quantity}x {it.productName}</span>
                              <span className="font-mono">${it.subtotal.toLocaleString('es-CO')}</span>
                            </div>
                          ))
                        ) : (
                          <span className="text-[11px] text-slate-400">
                            Haz clic para consultar los artículos en el panel derecho
                          </span>
                        )}
                      </div>

                      <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
                        <span className="flex items-center gap-1">
                          <span className="material-symbols-outlined text-[14px]">badge</span>
                          Vendedor: {sale.vendorName}
                        </span>
                        <span className="flex items-center gap-1">
                          <span className="material-symbols-outlined text-[14px]">schedule</span>
                          {sale.date} · {sale.time}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

        </div>

        {/* Right Column (5 cols): Pasarela Transaccional de Cobro */}
        <div className="lg:col-span-5 space-y-5">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <span className="text-[10px] font-bold uppercase text-slate-400 block tracking-wider">
                  MÓDULO DE COBRANZA
                </span>
                <h3 className="font-bold text-sm text-slate-900">
                  Pasarela Transaccional {activeSale ? `(Venta #${activeSale.id})` : ''}
                </h3>
              </div>
              <span className="material-symbols-outlined text-blue-600 text-[24px]">point_of_sale</span>
            </div>

            {activeSale ? (
              <div className="space-y-4 text-xs">
                {paymentError && <Alert variant="error">{paymentError}</Alert>}

                {/* Breakdown */}
                <div className="space-y-1.5 p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="flex justify-between text-slate-600">
                    <span>Cliente:</span>
                    <span className="font-medium text-slate-900">{activeSale.customer.name}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Artículos:</span>
                    <span className="font-mono font-medium">
                      {isLoadingDetail ? 'Cargando detalle...' : `${activeSale.items.length} línea(s)`}
                    </span>
                  </div>
                  <div className="flex justify-between items-baseline pt-2 border-t border-slate-200">
                    <span className="font-bold text-slate-900">Total a Cobrar:</span>
                    <span className="font-mono font-extrabold text-2xl text-blue-600">
                      ${activeSale.total.toLocaleString('es-CO')}
                    </span>
                  </div>
                </div>

                {/* Método de Liquidación Tabs */}
                <div>
                  <label className="block font-bold text-slate-700 mb-1.5">Método de Liquidación:</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('EFECTIVO')}
                      className={`p-2.5 rounded-xl border flex items-center justify-center gap-1.5 font-bold transition-all cursor-pointer ${
                        paymentMethod === 'EFECTIVO'
                          ? 'border-blue-600 bg-blue-50 text-blue-700 shadow-xs'
                          : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[18px]">payments</span>
                      <span>Efectivo (Cajón)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('TRANSFERENCIA')}
                      className={`p-2.5 rounded-xl border flex items-center justify-center gap-1.5 font-bold transition-all cursor-pointer ${
                        paymentMethod === 'TRANSFERENCIA'
                          ? 'border-blue-600 bg-blue-50 text-blue-700 shadow-xs'
                          : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[18px]">account_balance</span>
                      <span>Transferencia Bancaria</span>
                    </button>
                  </div>
                </div>

                {/* Cash Payment Details */}
                {paymentMethod === 'EFECTIVO' ? (
                  <div className="space-y-3">
                    <div>
                      <div className="flex justify-between items-center mb-1">
                        <label className="font-bold text-slate-700">Monto Recibido en Efectivo:</label>
                        <span className="text-[10px] text-slate-400 font-mono">Moneda: COP</span>
                      </div>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 font-bold text-slate-400 text-sm">
                          $
                        </span>
                        <input
                          type="number"
                          step={1000}
                          value={receivedAmount}
                          onChange={(e) => setReceivedAmount(Math.max(0, parseInt(e.target.value) || 0))}
                          className="w-full pl-8 pr-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl font-mono font-bold text-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white text-right"
                        />
                      </div>
                    </div>

                    {/* Change / Vuelto */}
                    <div className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-200/80 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-700">Cambio / Devuelto al Cliente:</span>
                        <span className="font-mono font-extrabold text-xl text-blue-700">
                          ${changeAmount.toLocaleString('es-CO')} COP
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500">
                        Asistencia Operativa: El valor de cambio es un cálculo de ayuda al cajero. El comprobante registra estrictamente el importe exacto de la venta (${activeSale.total.toLocaleString('es-CO')}).
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                    <label htmlFor="transfer-reference" className="font-bold text-slate-800 block">
                      Referencia de Transferencia *
                    </label>
                    <input
                      id="transfer-reference"
                      type="text"
                      value={transferReference}
                      onChange={(e) => {
                        setTransferReference(e.target.value);
                        if (paymentError) setPaymentError('');
                      }}
                      placeholder="Ej. TRANSF-NEQUI-9821"
                      disabled={isProcessing}
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md font-mono text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                    />
                    <p className="text-[11px] text-slate-500">
                      Obligatoria para validar la transferencia en el servidor. No incrementa el efectivo físico en gaveta.
                    </p>
                  </div>
                )}

                {/* Confirm Button */}
                <button
                  type="button"
                  onClick={handlePay}
                  disabled={isProcessing || !isCashOpen}
                  className="w-full py-3 bg-slate-900 hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold text-xs rounded-xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-98"
                >
                  {isProcessing ? (
                    <>
                      <span className="material-symbols-outlined animate-spin text-[18px]">autorenew</span>
                      <span>Procesando cobro...</span>
                    </>
                  ) : (
                    <>
                      <span className="material-symbols-outlined text-[18px]">verified</span>
                      <span>
                        {isCashOpen
                          ? 'Confirmar Cobro y Emitir Comprobante'
                          : 'Abre la caja para procesar cobros'}
                      </span>
                    </>
                  )}
                </button>
              </div>
            ) : (
              <div className="p-8 text-center text-xs text-slate-400">
                Seleccione una orden pendiente en el panel izquierdo para cobrar.
              </div>
            )}
          </div>

          {/* Correlative Receipt Box (Generated or Last Paid) */}
          {receiptSale && (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-3 text-xs">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-blue-600 text-[18px]">receipt</span>
                  <span className="font-bold text-slate-900">Comprobante Emitido</span>
                </div>
                <span className="font-mono font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded text-[11px]">
                  {receiptSale.voucherNumber}
                </span>
              </div>

              <div className="space-y-1 text-slate-600 text-[11px]">
                <div className="flex justify-between">
                  <span>Emisión:</span>
                  <span className="font-medium">{receiptSale.voucherDate || `${receiptSale.date} ${receiptSale.time}`}</span>
                </div>
                <div className="flex justify-between">
                  <span>Cajero:</span>
                  <span className="font-medium">{receiptSale.cashierName || currentUser.name}</span>
                </div>
                <div className="flex justify-between">
                  <span>Método de Pago:</span>
                  <span className="font-medium">{receiptSale.paymentMethod || 'PAGADA'}</span>
                </div>
                {receiptSale.referenceNumber && (
                  <div className="flex justify-between items-center pt-1 border-t border-slate-100">
                    <span>Referencia:</span>
                    <span className="font-mono text-[10px] text-slate-600">{receiptSale.referenceNumber}</span>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => onViewVoucher(receiptSale)}
                  className="py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-lg flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[16px]">print</span>
                  <span>Ver Comprobante</span>
                </button>
                <a
                  href="#cash-close-actions"
                  className="py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold rounded-lg flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[16px]">point_of_sale</span>
                  <span>Ir a control de caja</span>
                </a>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 5. Bottom Action Bar */}
      {isCashOpen && (
        <div id="cash-close-actions" className="scroll-mt-20 p-4 bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[18px]">point_of_sale</span>
            </div>
            <div>
              <h4 className="font-bold text-slate-900">Control de Cierre y Arqueo de Caja</h4>
              <span className="text-slate-500 text-[11px]">
                {currentUser.role === 'cajero'
                  ? 'Genera el informe de efectivo esperado, transferencias y egresos del turno.'
                  : 'Registra el efectivo contado y consulta el informe del turno.'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {currentUser.role === 'cajero' && (
              <button type="button" onClick={onOpenExpense} disabled={isClosing}
                className="rounded-xl border border-orange-200 bg-orange-50 px-4 py-2 font-bold text-orange-800 disabled:opacity-50">
                Registrar egreso
              </button>
            )}
            <button
              type="button"
              onClick={onOpenBlindCountModal}
              disabled={isClosing || isProcessing}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-sm transition-colors cursor-pointer disabled:opacity-50"
            >
              {isClosing ? 'Cerrando turno…' : 'Cerrar turno y generar informe'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
