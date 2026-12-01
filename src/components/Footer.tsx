import React from 'react';
import { ShieldCheck } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="mt-auto border-t border-[#E2E8F0] bg-white py-3 px-4 sm:px-6 text-xs text-[#64748B] flex flex-col sm:flex-row items-center justify-between gap-2 no-print">
      <div className="flex items-center gap-2 flex-wrap text-center sm:text-left">
        <span className="font-semibold text-[#17212F]">
          Sistema de Ventas &amp; Facturación
        </span>
        <span className="hidden sm:inline">·</span>
        <span>Gestión Comercial POS, Caja e Inventario</span>
      </div>

      <div className="flex items-center gap-3">
        <span className="inline-flex items-center gap-1.5 text-emerald-700 font-medium">
          <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Sesión verificada por servidor</span>
        </span>
      </div>
    </footer>
  );
};
