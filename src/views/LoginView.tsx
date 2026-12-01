import React, { useState } from 'react';
import { Store, User as UserIcon, Lock, Eye, EyeOff, LogIn } from 'lucide-react';
import { User } from '../types';
import { authService } from '../services/api/authService';
import { ApiError } from '../services/api/httpClient';
import { Alert, Button, Input } from '../components/ui';

interface LoginViewProps {
  onLogin: (user: User) => void;
  sessionExpiredMessage?: string | null;
}

export const LoginView: React.FC<LoginViewProps> = ({
  onLogin,
  sessionExpiredMessage,
}) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{
    username?: string;
    password?: string;
  }>({});
  const [serverError, setServerError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const validate = (): boolean => {
    const errors: { username?: string; password?: string } = {};
    if (!username.trim()) {
      errors.username = 'Ingresa tu nombre de usuario.';
    }
    if (!password) {
      errors.password = 'Ingresa tu contraseña.';
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;

    setServerError('');
    if (!validate()) return;

    setIsLoading(true);
    try {
      const authenticatedUser = await authService.login(username.trim(), password);
      onLogin(authenticatedUser);
    } catch (err) {
      if (err instanceof ApiError) {
        setServerError(err.message);
      } else {
        setServerError('Ocurrió un error inesperado al iniciar sesión.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F6F9] flex flex-col justify-center py-10 px-4 sm:px-6">
      <div className="w-full max-w-md mx-auto space-y-6">
        {/* Brand Header */}
        <div className="flex flex-col items-center text-center">
          <div className="w-12 h-12 rounded-lg bg-[#172B4D] flex items-center justify-center text-white mb-3">
            <Store className="w-6 h-6" aria-hidden="true" />
          </div>
          <h1 className="text-2xl font-bold text-[#17212F] tracking-tight">
            Sistema de Ventas &amp; Facturación
          </h1>
          <p className="text-sm text-[#64748B] mt-1">
            Plataforma Comercial, Punto de Venta e Inventario
          </p>
        </div>

        {/* Login Card */}
        <div className="bg-white border border-[#E2E8F0] rounded-lg shadow-xs p-6 sm:p-8 space-y-5">
          <div>
            <h2 className="text-lg font-semibold text-[#17212F]">
              Iniciar sesión
            </h2>
            <p className="text-sm text-[#64748B] mt-0.5">
              Ingresa tus credenciales asignadas para acceder a tu módulo.
            </p>
          </div>

          {sessionExpiredMessage && !serverError && (
            <Alert variant="warning">{sessionExpiredMessage}</Alert>
          )}

          {serverError && <Alert variant="error">{serverError}</Alert>}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <Input
              label="Usuario"
              type="text"
              name="usuario"
              value={username}
              onChange={(e) => {
                setUsername(e.target.value);
                if (fieldErrors.username) {
                  setFieldErrors((prev) => ({ ...prev, username: undefined }));
                }
                if (serverError) setServerError('');
              }}
              placeholder="Ej. admin_test"
              autoComplete="username"
              required
              disabled={isLoading}
              error={fieldErrors.username}
              leftIcon={<UserIcon className="w-4 h-4" />}
            />

            <Input
              label="Contraseña"
              type={showPassword ? 'text' : 'password'}
              name="password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (fieldErrors.password) {
                  setFieldErrors((prev) => ({ ...prev, password: undefined }));
                }
                if (serverError) setServerError('');
              }}
              placeholder="Ingresa tu contraseña"
              autoComplete="current-password"
              required
              disabled={isLoading}
              error={fieldErrors.password}
              leftIcon={<Lock className="w-4 h-4" />}
              rightElement={
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={
                    showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'
                  }
                  className="p-1 rounded text-[#64748B] hover:text-[#17212F] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              }
            />

            <div className="pt-1">
              <Button
                type="submit"
                variant="primary"
                size="lg"
                isLoading={isLoading}
                leftIcon={<LogIn className="w-4 h-4" />}
                className="w-full"
              >
                {isLoading ? 'Verificando credenciales...' : 'Ingresar al sistema'}
              </Button>
            </div>
          </form>
        </div>

        {/* Footer Info */}
        <p className="text-center text-xs text-[#64748B]">
          Acceso restringido a personal autorizado · Sesión protegida en servidor
        </p>
      </div>
    </div>
  );
};
