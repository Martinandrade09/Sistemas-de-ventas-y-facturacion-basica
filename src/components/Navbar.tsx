import React, { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  ShoppingCart,
  Wallet,
  Package,
  BarChart3,
  ChartLine,
  Store,
  LogOut,
  Menu,
  X,
  ShieldCheck,
} from 'lucide-react';
import { User } from '../types';
import { canAccessTab, ROLE_LABELS } from '../auth/permissions';
import { Badge, Button } from './ui';

interface NavbarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  currentUser: User;
  onLogout: () => void;
}

interface NavItemConfig {
  id: string;
  label: string;
  description: string;
  Icon: React.FC<{ className?: string }>;
}

const NAV_ITEMS: NavItemConfig[] = [
  {
    id: 'panel-general',
    label: 'Panel General',
    description: 'Resumen operativo y estado de caja',
    Icon: LayoutDashboard,
  },
  {
    id: 'punto-de-venta',
    label: 'Punto de Venta',
    description: 'Registro rápido de ventas y clientes',
    Icon: ShoppingCart,
  },
  {
    id: 'control-de-caja',
    label: 'Control de Caja',
    description: 'Cobros, movimientos y arqueo de turno',
    Icon: Wallet,
  },
  {
    id: 'catalogo-inventario',
    label: 'Catálogo e Inventario',
    description: 'Productos, existencias y kardex',
    Icon: Package,
  },
  {
    id: 'reportes-gestion',
    label: 'Reportes de Gestión',
    description: 'Historial de ventas, auditoría y anulaciones',
    Icon: BarChart3,
  },
  {
    id: 'graficas-ventas',
    label: 'Gráficas de Ventas',
    description: 'Ventas pagadas por hora y por día',
    Icon: ChartLine,
  },
];

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  currentUser,
  onLogout,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const visibleNavItems = NAV_ITEMS.filter((item) =>
    canAccessTab(currentUser.role, item.id)
  );

  const currentModule =
    visibleNavItems.find((item) => item.id === activeTab) ?? visibleNavItems[0];

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [mobileMenuOpen]);

  const handleSelectTab = (tabId: string) => {
    setActiveTab(tabId);
    setMobileMenuOpen(false);
  };

  const handleLogoutClick = () => {
    onLogout();
  };

  const roleBadgeVariant =
    currentUser.role === 'admin'
      ? 'info'
      : currentUser.role === 'cajero'
      ? 'success'
      : 'neutral';

  const SidebarContent = (
    <div className="flex flex-col h-full bg-[#172B4D] text-white select-none">
      {/* Brand Header */}
      <div className="h-16 px-5 flex items-center justify-between border-b border-white/10 shrink-0">
        <button
          type="button"
          onClick={() => handleSelectTab(visibleNavItems[0]?.id ?? 'punto-de-venta')}
          className="flex items-center gap-3 text-left cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 rounded-md"
        >
          <div className="w-9 h-9 rounded-md bg-[#2563EB] flex items-center justify-center shrink-0">
            <Store className="w-5 h-5 text-white" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <span className="block text-sm font-semibold text-white leading-tight truncate">
              TechPOS Comercial
            </span>
            <span className="block text-xs text-slate-300 leading-tight mt-0.5 truncate">
              Ventas y Facturación
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Cerrar menú de navegación"
          className="lg:hidden p-1.5 rounded-md text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Navigation Links */}
      <nav
        aria-label="Navegación principal"
        className="flex-1 px-3 py-4 space-y-1 overflow-y-auto"
      >
        <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Módulos autorizados
        </p>

        {visibleNavItems.map((item) => {
          const isActive = activeTab === item.id;
          const Icon = item.Icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelectTab(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors cursor-pointer text-left ${
                isActive
                  ? 'bg-[#2563EB] text-white'
                  : 'text-slate-200 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Authenticated User Footer in Sidebar */}
      <div className="p-3 border-t border-white/10 space-y-2.5 shrink-0">
        <div className="px-2.5 py-2 rounded-md bg-white/[0.06] border border-white/10">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
            <span className="text-sm font-medium text-white truncate">
              {currentUser.username}
            </span>
          </div>
          <div className="mt-1 flex items-center justify-between gap-2">
            <span className="text-xs text-slate-300 truncate">
              {ROLE_LABELS[currentUser.role] || currentUser.roleLabel}
            </span>
            <span className="text-[11px] text-slate-400 font-mono">
              {currentUser.code}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={handleLogoutClick}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-md text-sm font-medium text-slate-200 hover:text-white hover:bg-red-600/80 border border-white/10 transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4" aria-hidden="true" />
          <span>Cerrar sesión</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-40 lg:w-64 lg:block no-print">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden no-print" role="dialog" aria-modal="true" aria-label="Menú principal">
          <div
            className="fixed inset-0 bg-[#17212F]/50"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-64 max-w-[80vw] h-full z-10 shadow-xl">
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Top Application Header */}
      <header className="sticky top-0 z-30 lg:pl-64 bg-white border-b border-[#E2E8F0] no-print">
        <div className="h-16 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Abrir menú de navegación"
              className="lg:hidden p-2 rounded-md text-[#17212F] hover:bg-slate-100 border border-[#E2E8F0] cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="min-w-0">
              <div className="flex items-center gap-2.5">
                <h1 className="text-lg sm:text-xl font-semibold text-[#17212F] truncate">
                  {currentModule?.label ?? 'Sistema Comercial'}
                </h1>
              </div>
              {currentModule?.description && (
                <p className="text-xs text-[#64748B] truncate hidden sm:block">
                  {currentModule.description}
                </p>
              )}
            </div>
          </div>

          {/* Right side: User Session Info & Quick Logout */}
          <div className="flex items-center gap-3 shrink-0">
            <div className="hidden sm:flex items-center gap-2.5 px-3 py-1.5 rounded-md bg-[#F4F6F9] border border-[#E2E8F0]">
              <span
                className="w-2 h-2 rounded-full bg-emerald-600"
                title="Sesión activa verificada"
              />
              <span className="text-sm font-medium text-[#17212F]">
                {currentUser.username}
              </span>
              <Badge variant={roleBadgeVariant}>
                {ROLE_LABELS[currentUser.role] || currentUser.roleLabel}
              </Badge>
            </div>

            <Button
              variant="secondary"
              size="sm"
              onClick={handleLogoutClick}
              leftIcon={<LogOut className="w-3.5 h-3.5" />}
              aria-label="Cerrar sesión"
            >
              <span className="hidden md:inline">Cerrar sesión</span>
            </Button>
          </div>
        </div>
      </header>
    </>
  );
};
