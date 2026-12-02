import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  CheckCircle2,
  ChevronDown,
  CircleDollarSign,
  ClipboardList,
  Package,
  ShoppingCart,
  Wallet,
} from 'lucide-react';
import type { AdminNotification, CashSession, Product, Sale, User } from '../types';
import { can, canAccessTab } from '../auth/permissions';

interface DashboardViewProps {
  sales: Sale[];
  products: Product[];
  cashSession: CashSession | null;
  currentUser: User;
  notifications: AdminNotification[];
  isLoading: boolean;
  error: string | null;
  onRetry: () => void;
  onNavigate: (tab: string) => void;
  onOpenSalesHistory: () => void;
  onViewVoucher: (sale: Sale) => void;
  onOpenCashClosingModal: () => void;
  onMarkNotificationRead: (id: string) => void;
  onMarkAllNotificationsRead: () => void;
  onDismissNotification: (id: string) => void;
  onToast: (msg: string, isError?: boolean) => void;
}

const currency = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  maximumFractionDigits: 2,
  minimumFractionDigits: 0,
});

const statusStyle: Record<Sale['status'], string> = {
  PAGADA: 'bg-emerald-50 text-emerald-800',
  PENDIENTE: 'bg-amber-50 text-amber-900',
  ANULADA: 'bg-rose-50 text-rose-800',
};

const panelClass = 'rounded-2xl border border-border-subtle bg-card-bg shadow-sm';
const linkClass = 'inline-flex min-h-9 items-center gap-1.5 rounded text-xs font-semibold text-brand-hover hover:text-navy hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand';

const metricTones = {
  brand: 'border-t-brand bg-blue-50 text-brand-hover',
  warning: 'border-t-status-warning bg-status-warning-bg text-status-warning',
  success: 'border-t-status-success bg-status-success-bg text-status-success',
  navy: 'border-t-navy bg-slate-100 text-navy',
};

function MetricCard({ label, value, detail, icon, action, tone = 'brand' }: {
  label: string;
  value: string | number;
  detail: string;
  icon: ReactNode;
  action?: ReactNode;
  tone?: keyof typeof metricTones;
}) {
  return (
    <article className={'flex min-w-0 flex-col rounded-2xl border border-t-4 border-border-subtle p-4 shadow-sm sm:p-5 ' + metricTones[tone]}>
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-medium text-slate-600">{label}</h3>
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-white shadow-sm">
          {icon}
        </span>
      </div>
      <p className="mt-2 break-words text-xl font-bold tracking-tight text-text-main tabular-nums">{value}</p>
      <p className="mt-0.5 text-xs text-slate-600">{detail}</p>
      {action && <div className="mt-auto pt-1">{action}</div>}
    </article>
  );
}

export function DashboardView({
  sales, products, cashSession, currentUser, notifications, isLoading, error, onRetry,
  onNavigate, onOpenSalesHistory, onViewVoucher, onOpenCashClosingModal, onMarkNotificationRead,
  onMarkAllNotificationsRead, onDismissNotification, onToast,
}: DashboardViewProps) {
  const [showNotifications, setShowNotifications] = useState(false);
  const [notificationFilter, setNotificationFilter] = useState('all');
  const canSeeNotifications = can(currentUser.role, 'view_admin_notifs');
  const canSeeInventory = canAccessTab(currentUser.role, 'catalogo-inventario');
  const canSeeReports = canAccessTab(currentUser.role, 'reportes-gestion');
  const previousNotificationIds = useRef(new Set(notifications.map(({ id }) => id)));

  useEffect(() => {
    const latest = notifications.find(({ id }) => !previousNotificationIds.current.has(id));
    previousNotificationIds.current = new Set(notifications.map(({ id }) => id));
    if (canSeeNotifications && latest) {
      onToast(latest.title + ': ' + latest.message, ['critical', 'warning'].includes(latest.severity));
    }
  }, [notifications, canSeeNotifications, onToast]);

  const today = new Date().toLocaleDateString('es-CO');
  const paidSalesFromToday = sales.filter((sale) => sale.date === today && sale.status === 'PAGADA');
  const paidTotal = paidSalesFromToday.reduce((total, sale) => total + sale.total, 0);
  const pendingCount = sales.filter((sale) => sale.status === 'PENDIENTE').length;
  const lowStockCount = products.filter((product) => product.currentStock < 5).length;
  const recentSales = sales.slice(0, 5);
  const unreadCount = notifications.filter(({ read }) => !read).length;
  const visibleNotifications = notifications.filter(({ category }) =>
    notificationFilter === 'all' || (category === 'CAJA_CIERRE') === (notificationFilter === 'cash')
  );
  const available = !isLoading && !error;
  const cashOpen = cashSession?.status === 'ABIERTA';
  const stockAlert = canSeeInventory && lowStockCount > 0;

  const openNotification = (notification: AdminNotification) => {
    onMarkNotificationRead(notification.id);
    if (notification.actionType === 'OPEN_ARQUEO' && cashOpen && can(currentUser.role, 'cash_closing')) {
      onOpenCashClosingModal();
      return;
    }
    if (notification.actionType === 'VIEW_VOUCHER') {
      const sale = sales.find(({ id }) => id === notification.saleId);
      if (sale) {
        onViewVoucher(sale);
        return;
      }
    }
    if (notification.actionTab && canAccessTab(currentUser.role, notification.actionTab)) {
      onNavigate(notification.actionTab);
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-5 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <section aria-labelledby="dashboard-welcome" className={panelClass + ' flex flex-wrap items-center justify-between gap-4 bg-linear-to-r from-white via-white to-blue-100/85 p-5 sm:px-8 sm:py-6'}>
        <div className="space-y-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-bold text-brand-hover">
            <span className="size-2 rounded-full bg-brand" aria-hidden="true" />
            Operación Comercial Activa
          </span>
          <h2 id="dashboard-welcome" className="text-2xl font-extrabold tracking-tight text-text-main sm:text-3xl">
            Bienvenido al Sistema de Gestión Comercial
          </h2>
          <p className="text-sm text-text-muted">
            Control integral de facturación, flujo de caja, existencias en inventario y reportes de gestión comercial.
          </p>
        </div>
        {canAccessTab(currentUser.role, 'punto-de-venta') && (
          <button type="button" onClick={() => onNavigate('punto-de-venta')}
            className="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-xl bg-navy px-4 text-sm font-bold text-white hover:bg-navy-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">
            <ShoppingCart size={17} aria-hidden="true" /> Terminal POS
          </button>
        )}
      </section>

      <section aria-labelledby="dashboard-summary" className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
          <h2 id="dashboard-summary" className="text-base font-bold text-text-main">Resumen operativo</h2>
          <p className="text-xs text-text-muted first-letter:uppercase">
            {new Date().toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long' })}
          </p>
        </div>

        {isLoading && <p role="status" className="text-sm text-slate-600">Cargando datos del panel…</p>}
        {error && !isLoading && (
          <div role="alert" className="flex flex-wrap items-center justify-between gap-x-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-1 text-sm text-rose-900">
            <p>{error}</p>
            <button type="button" onClick={onRetry} className={linkClass}>Reintentar</button>
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <MetricCard label="Ventas de hoy" value={available ? currency.format(paidTotal) : '—'}
            detail={available
              ? paidSalesFromToday.length + (paidSalesFromToday.length === 1 ? ' venta pagada' : ' ventas pagadas')
              : 'Total de ventas pagadas en COP'}
            icon={<CircleDollarSign size={18} aria-hidden="true" />} />
          <MetricCard label="Por cobrar" value={available ? pendingCount : '—'}
            tone={available && pendingCount > 0 ? 'warning' : 'navy'}
            detail="Ventas pendientes de pago" icon={<ClipboardList size={18} aria-hidden="true" />}
            action={
              <button type="button" onClick={() => onNavigate('control-de-caja')} className={linkClass}>
                Ir a cobros <ArrowRight size={14} aria-hidden="true" />
              </button>
            } />
          <MetricCard label="Estado de caja" value={available ? (cashOpen ? 'Abierta' : 'Cerrada') : '—'}
            tone={available && cashOpen ? 'success' : 'navy'}
            detail={available ? (cashOpen ? cashSession.registerNumber : 'Sin turno activo') : 'Estado del turno'}
            icon={<Wallet size={18} aria-hidden="true" />}
            action={
              <button type="button" onClick={() => onNavigate('control-de-caja')} className={linkClass}>
                Ver caja <ArrowRight size={14} aria-hidden="true" />
              </button>
            } />
        </div>
      </section>

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <section aria-labelledby="recent-sales-title" className={panelClass + ' min-w-0 overflow-hidden'}>
          <div className="flex flex-wrap items-center justify-between gap-x-4 border-b border-slate-200 px-4 py-2 sm:px-5">
            <h2 id="recent-sales-title" className="text-sm font-semibold text-slate-950">Ventas recientes</h2>
            {canSeeReports && (
              <button type="button" onClick={onOpenSalesHistory} className={linkClass}>
                Ver todas <ArrowRight size={14} aria-hidden="true" />
              </button>
            )}
          </div>
          {available && recentSales.length > 0 ? (
            <ul className="divide-y divide-slate-100">
              {recentSales.map((sale) => (
                <li key={sale.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 px-4 py-2 text-sm sm:grid-cols-[minmax(0,1fr)_8rem_7rem_7rem] sm:px-5">
                  <div className="min-w-0">
                    <p className="break-words font-medium text-slate-900">{sale.customer.name}</p>
                    <p className="break-words text-xs text-slate-600">{sale.correlativeNumber} · {sale.date}</p>
                  </div>
                  <p className="text-right font-semibold text-slate-950 tabular-nums">{currency.format(sale.total)}</p>
                  <span className={'w-fit rounded-md px-2 py-0.5 text-xs font-medium sm:justify-self-end ' + statusStyle[sale.status]}>
                    {sale.status}
                  </span>
                  <div className="text-right">
                    {sale.status === 'PAGADA' && (
                      <button type="button" onClick={() => onViewVoucher(sale)} className={linkClass}
                        aria-label={'Ver comprobante ' + sale.correlativeNumber}>Comprobante</button>
                    )}
                    {sale.status === 'PENDIENTE' && (
                      <button type="button" onClick={() => onNavigate('control-de-caja')} className={linkClass}
                        aria-label={'Ir a caja para cobrar ' + sale.correlativeNumber}>Cobrar</button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-4 py-5 text-sm text-slate-600 sm:px-5">
              {available ? 'Aún no hay ventas registradas.' : 'Las ventas se mostrarán cuando estén disponibles.'}
            </p>
          )}
        </section>

        <section aria-labelledby="dashboard-alerts" className={panelClass + ' overflow-hidden'}>
          <div className="flex flex-wrap items-center justify-between gap-2 bg-linear-to-r from-navy to-brand-hover px-4 py-3 text-white sm:px-5">
            <div className="flex items-center gap-2">
              <span className="grid size-8 place-items-center rounded-lg bg-white/15">
                <AlertTriangle size={17} aria-hidden="true" />
              </span>
              <h2 id="dashboard-alerts" className="text-sm font-bold text-white!">Reporte de alertas</h2>
            </div>
            {available && (pendingCount > 0 || stockAlert) && (
              <span className="rounded-full bg-white px-2.5 py-1 text-xs font-bold text-navy">
                Requiere atención
              </span>
            )}
          </div>
          {!available ? (
            <p className="px-4 py-4 text-sm text-text-muted sm:px-5">
              {isLoading ? 'Consultando alertas…' : 'No se pudieron consultar las alertas.'}
            </p>
          ) : pendingCount > 0 || stockAlert ? (
            <ul className="space-y-2.5 p-3 sm:p-4">
              {pendingCount > 0 && (
                <li className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-x-3 rounded-xl border border-orange-200 border-l-4 border-l-status-warning bg-orange-50 p-3">
                  <span className="grid size-9 place-items-center rounded-lg bg-status-warning-bg text-status-warning">
                    <Wallet size={19} aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-status-warning">
                      {pendingCount} {pendingCount === 1 ? 'venta por cobrar' : 'ventas por cobrar'}
                    </p>
                    {!cashOpen && <p className="mt-1 text-xs text-text-main">Caja cerrada. Abre un turno para cobrar.</p>}
                    <button type="button" onClick={() => onNavigate('control-de-caja')}
                      className="mt-2 inline-flex min-h-9 max-w-full items-center gap-1.5 rounded-lg bg-status-warning px-2.5 text-left text-xs font-semibold text-white hover:bg-orange-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-status-warning">
                      Ir a Caja <ArrowRight size={14} className="shrink-0" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              )}
              {stockAlert && (
                <li className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-x-3 rounded-xl border border-red-200 border-l-4 border-l-status-danger bg-red-50 p-3">
                  <span className="grid size-9 place-items-center rounded-lg bg-status-danger-bg text-status-danger">
                    <Package size={19} aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-status-danger">
                      {lowStockCount} {lowStockCount === 1 ? 'producto en stock crítico' : 'productos en stock crítico'}
                    </p>
                    <p className="mt-1 text-xs text-text-main">Menos de 5 unidades</p>
                    <button type="button" onClick={() => onNavigate('catalogo-inventario')}
                      className="mt-2 inline-flex min-h-9 max-w-full items-center gap-1.5 rounded-lg bg-status-danger px-2.5 text-left text-xs font-semibold text-white hover:bg-red-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-status-danger">
                      Ver inventario <ArrowRight size={14} className="shrink-0" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              )}
            </ul>
          ) : (
            <div className="m-3 flex items-center gap-2 rounded-xl bg-status-success-bg p-3 text-sm font-medium text-status-success sm:m-4">
              <CheckCircle2 size={19} className="shrink-0" aria-hidden="true" />
              No hay alertas operativas pendientes.
            </div>
          )}
        </section>
      </div>

      {canSeeNotifications && (
        <section aria-label="Notificaciones administrativas" className={panelClass}>
          <button type="button" aria-expanded={showNotifications} aria-controls="dashboard-notifications"
            onClick={() => setShowNotifications((open) => !open)}
            className="flex min-h-11 w-full items-center justify-between gap-3 rounded-xl px-4 py-2.5 text-left hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 sm:px-5">
            <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-semibold text-slate-950">
              <Bell size={16} className="text-slate-600" aria-hidden="true" /> Notificaciones
              <span className={'text-xs font-medium ' + (unreadCount > 0 ? 'text-amber-800' : 'text-slate-600')}>
                {unreadCount > 0 ? unreadCount + ' sin leer' : 'Al día'}
              </span>
            </span>
            <ChevronDown size={16} className={showNotifications ? 'rotate-180 text-slate-500' : 'text-slate-500'} aria-hidden="true" />
          </button>
          <div id="dashboard-notifications" hidden={!showNotifications} className="border-t border-slate-200 px-4 py-3 sm:px-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
                Mostrar
                <select value={notificationFilter} onChange={(event) => setNotificationFilter(event.target.value)}
                  className="min-h-9 rounded-md border border-slate-300 bg-white px-2 focus-visible:outline-2 focus-visible:outline-blue-600">
                  <option value="all">Todas</option>
                  <option value="cash">Cierres de caja</option>
                  <option value="sales">Ventas</option>
                </select>
              </label>
              {unreadCount > 0 && (
                <button type="button" onClick={onMarkAllNotificationsRead} className={linkClass}>Marcar todas como leídas</button>
              )}
            </div>
            {visibleNotifications.length === 0 && <p className="py-3 text-sm text-slate-600">No hay notificaciones en esta categoría.</p>}
            <ul className="max-h-64 divide-y divide-slate-100 overflow-y-auto">
              {visibleNotifications.map((notification) => (
                <li key={notification.id} className="flex flex-wrap items-center justify-between gap-x-4 py-2.5">
                  <div className="min-w-0">
                    <p className="break-words text-sm font-medium text-slate-900">
                      {notification.title}
                      {!notification.read && <span className="ml-2 text-xs text-blue-700">Sin leer</span>}
                    </p>
                    <p className="break-words text-xs text-slate-600">{notification.message}</p>
                    <p className="text-xs text-slate-500">{notification.timestamp}</p>
                  </div>
                  <div className="flex flex-wrap gap-x-3">
                    {(notification.actionType || !notification.read) && (
                      <button type="button" onClick={() => openNotification(notification)} className={linkClass}>
                        {notification.actionLabel ?? 'Marcar como leída'}
                      </button>
                    )}
                    <button type="button" onClick={() => onDismissNotification(notification.id)} className={linkClass}
                      aria-label={'Descartar notificación: ' + notification.title}>Descartar</button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </div>
  );
}
