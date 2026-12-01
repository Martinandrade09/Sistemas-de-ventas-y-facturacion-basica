import React from 'react';
import { AlertCircle, CheckCircle2, AlertTriangle, Info } from 'lucide-react';

export type AlertVariant = 'error' | 'warning' | 'success' | 'info';

interface AlertProps {
  variant?: AlertVariant;
  title?: string;
  children: React.ReactNode;
  className?: string;
}

const ALERT_CONFIG: Record<
  AlertVariant,
  { container: string; iconColor: string; Icon: React.FC<{ className?: string }> }
> = {
  error: {
    container: 'bg-red-50 border-red-200 text-red-900',
    iconColor: 'text-red-600',
    Icon: AlertCircle,
  },
  warning: {
    container: 'bg-amber-50 border-amber-200 text-amber-900',
    iconColor: 'text-amber-600',
    Icon: AlertTriangle,
  },
  success: {
    container: 'bg-emerald-50 border-emerald-200 text-emerald-900',
    iconColor: 'text-emerald-600',
    Icon: CheckCircle2,
  },
  info: {
    container: 'bg-blue-50 border-blue-200 text-[#172B4D]',
    iconColor: 'text-[#2563EB]',
    Icon: Info,
  },
};

export const Alert: React.FC<AlertProps> = ({
  variant = 'info',
  title,
  children,
  className = '',
}) => {
  const { container, iconColor, Icon } = ALERT_CONFIG[variant];

  return (
    <div
      role={variant === 'error' || variant === 'warning' ? 'alert' : 'status'}
      aria-live={variant === 'error' ? 'assertive' : 'polite'}
      className={`flex items-start gap-2.5 px-3.5 py-3 rounded-md border text-sm ${container} ${className}`}
    >
      <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${iconColor}`} aria-hidden="true" />
      <div className="flex-1 min-w-0">
        {title && <p className="font-semibold text-sm mb-0.5">{title}</p>}
        <div className="text-sm leading-snug">{children}</div>
      </div>
    </div>
  );
};
