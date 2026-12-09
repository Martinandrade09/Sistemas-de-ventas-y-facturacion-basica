import { Role, User } from '../../types';
import { ROLE_LABELS } from '../../auth/permissions';
import {
  httpClient,
  setCsrfToken,
  clearCsrfToken,
  ApiError,
} from './httpClient';

interface BackendUserDTO {
  id_usuario: number;
  usuario: string;
  id_rol: number;
  rol_nombre: string;
  estado: string;
}

interface AuthSessionPayload {
  usuario: BackendUserDTO;
  csrf_token: string;
}

const mapBackendRole = (rolNombre: string): Role => {
  const normalized = rolNombre.trim().toUpperCase();
  if (normalized === 'ADMINISTRADOR') return 'admin';
  if (normalized === 'CAJERO') return 'cajero';
  throw new ApiError(`Rol de servidor no reconocido: ${rolNombre}`, 403);
};

const mapBackendUser = (dto: BackendUserDTO): User => {
  const role = mapBackendRole(dto.rol_nombre);
  return {
    id: String(dto.id_usuario),
    username: dto.usuario,
    name: dto.usuario,
    role,
    roleLabel: ROLE_LABELS[role],
    code: `USR-${String(dto.id_usuario).padStart(3, '0')}`,
  };
};

export const authService = {
  async login(usuario: string, password: string): Promise<User> {
    const response = await httpClient.post<AuthSessionPayload>(
      '/auth.php?action=login',
      { usuario: usuario.trim(), password },
      { skipUnauthorizedHandler: true }
    );

    if (!response.data?.usuario) {
      throw new ApiError('Respuesta de autenticación incompleta del servidor.', 500);
    }

    setCsrfToken(response.data.csrf_token ?? null);
    return mapBackendUser(response.data.usuario);
  },

  async me(): Promise<User | null> {
    try {
      const response = await httpClient.get<AuthSessionPayload>(
        '/auth.php?action=me',
        { skipUnauthorizedHandler: true }
      );

      if (!response.data?.usuario) {
        clearCsrfToken();
        return null;
      }

      setCsrfToken(response.data.csrf_token ?? null);
      return mapBackendUser(response.data.usuario);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        clearCsrfToken();
        return null;
      }
      throw err;
    }
  },

  async logout(): Promise<void> {
    try {
      await httpClient.post('/auth.php?action=logout', undefined, {
        skipUnauthorizedHandler: true,
      });
    } finally {
      clearCsrfToken();
    }
  },
};
