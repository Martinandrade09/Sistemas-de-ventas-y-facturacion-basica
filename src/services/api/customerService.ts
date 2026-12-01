import { Customer } from '../../types';
import { httpClient, ApiError } from './httpClient';

export interface BackendCustomerDTO {
  id_cliente: number | string;
  identificacion: string;
  nombres: string;
  apellidos: string;
  telefono: string;
  correo: string | null;
  direccion: string | null;
  estado: 'ACTIVO' | 'INACTIVO';
}

export interface CustomerCreatePayload {
  identificacion: string;
  nombres: string;
  apellidos: string;
  telefono: string;
  correo?: string | null;
  direccion?: string | null;
}

export interface CustomerListFilters {
  buscar?: string;
  estado?: 'ACTIVO' | 'INACTIVO';
}

export const mapBackendCustomer = (dto: BackendCustomerDTO): Customer => ({
  id: String(dto.id_cliente),
  documentType: 'ID',
  documentNumber: String(dto.identificacion),
  firstName: String(dto.nombres),
  lastName: String(dto.apellidos),
  name: `${dto.nombres} ${dto.apellidos}`.trim(),
  phone: String(dto.telefono),
  email: dto.correo ? String(dto.correo) : '',
  address: dto.direccion ? String(dto.direccion) : '',
  status: dto.estado === 'INACTIVO' ? 'INACTIVO' : 'ACTIVO',
});

export const customerService = {
  async listar(filters?: CustomerListFilters): Promise<Customer[]> {
    const query = new URLSearchParams();
    if (filters?.buscar?.trim()) query.set('buscar', filters.buscar.trim());
    if (filters?.estado) query.set('estado', filters.estado);

    const qs = query.toString();
    const endpoint = qs ? `/clientes.php?${qs}` : '/clientes.php';
    const response = await httpClient.get<BackendCustomerDTO[]>(endpoint);

    return Array.isArray(response.data) ? response.data.map(mapBackendCustomer) : [];
  },

  async crear(payload: CustomerCreatePayload): Promise<Customer> {
    const response = await httpClient.post<BackendCustomerDTO>('/clientes.php', payload);
    if (!response.data) {
      throw new ApiError('Respuesta incompleta al registrar el cliente.', 500);
    }
    return mapBackendCustomer(response.data);
  },
};
