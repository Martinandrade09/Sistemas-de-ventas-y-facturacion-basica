import React from 'react';
import { Loader2, Inbox, AlertCircle, RefreshCw } from 'lucide-react';
import { Button } from './Button';

interface LoadingStateProps {
  message?: string;
  fullScreen?: boolean;
}

export const LoadingState: React.FC<LoadingStateProps> = ({
  message = 'Cargando información...',
  fullScreen = false,
}) => (
  <div
    className={`flex flex-col items-center justify-center gap-3 text-[#64748B] ${
      fullScreen ? 'min-h-screen bg-[#F4F6F9]' : 'py-12 px-4'
    }`}
    role="status"
    aria-live="polite"
  >
    <Loader2 className="w-7 h-7 text-[#2563EB] animate-spin" aria-hidden="true" />
    <p className="text-sm font-medium text-[#17212F]">{message}</p>
  </div>
);

interface EmptyStateProps {
  title: string;
  description?: string;
  action?: React.ReactNode;
  icon?: React.ReactNode;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  description,
  action,
  icon,
}) => (
  <div className="flex flex-col items-center justify-center text-center py-12 px-6 bg-white border border-[#E2E8F0] rounded-lg">
    <div className="w-11 h-11 rounded-lg bg-[#F4F6F9] border border-[#E2E8F0] flex items-center justify-center text-[#64748B] mb-3">
      {icon ?? <Inbox className="w-5 h-5" aria-hidden="true" />}
    </div>
    <h3 className="text-base font-semibold text-[#17212F]">{title}</h3>
    {description && (
      <p className="text-sm text-[#64748B] mt-1 max-w-md">{description}</p>
    )}
    {action && <div className="mt-4">{action}</div>}
  </div>
);

interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
}

export const ErrorState: React.FC<ErrorStateProps> = ({
  title = 'No se pudo completar la operación',
  message,
  onRetry,
}) => (
  <div
    className="flex flex-col items-center justify-center text-center py-10 px-6 bg-white border border-red-200 rounded-lg"
    role="alert"
  >
    <div className="w-11 h-11 rounded-lg bg-red-50 border border-red-200 flex items-center justify-center text-red-600 mb-3">
      <AlertCircle className="w-5 h-5" aria-hidden="true" />
    </div>
    <h3 className="text-base font-semibold text-[#17212F]">{title}</h3>
    <p className="text-sm text-[#64748B] mt-1 max-w-md">{message}</p>
    {onRetry && (
      <div className="mt-4">
        <Button
          variant="secondary"
          size="sm"
          onClick={onRetry}
          leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
        >
          Reintentar
        </Button>
      </div>
    )}
  </div>
);
