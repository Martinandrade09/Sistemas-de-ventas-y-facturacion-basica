import { Product } from '../../types';
import { httpClient, ApiError } from './httpClient';

export interface BackendProductDTO {
  id_producto: number | string;
  codigo: string;
  nombre: string;
  descripcion: string | null;
  id_categoria: number | string;
  categoria: string;
  precio_venta: number | string;
  stock_actual: number | string;
  stock_minimo: number | string;
  estado: 'ACTIVO' | 'INACTIVO';
  es_critico?: number | string;
}

export interface ProductCreatePayload {
  codigo: string;
  nombre: string;
  descripcion?: string | null;
  id_categoria: number;
  precio_venta: number;
  stock_actual?: number;
  stock_minimo?: number;
  estado?: 'ACTIVO' | 'INACTIVO';
}

export type ProductUpdatePayload = Omit<ProductCreatePayload, 'stock_actual'>;

export interface ProductListFilters {
  buscar?: string;
  categoria?: number;
  estado?: 'ACTIVO' | 'INACTIVO';
  critico?: boolean;
}

export const mapBackendProduct = (dto: BackendProductDTO): Product => ({
  id: Number(dto.id_producto),
  code: String(dto.codigo),
  name: String(dto.nombre),
  description: dto.descripcion ? String(dto.descripcion) : '',
  categoryId: Number(dto.id_categoria),
  category: String(dto.categoria),
  salePrice: Number(dto.precio_venta),
  currentStock: Number(dto.stock_actual),
  minStock: Number(dto.stock_minimo),
  isCritical:
    dto.es_critico !== undefined
      ? Number(dto.es_critico) === 1
      : Number(dto.stock_actual) <= Number(dto.stock_minimo),
  status: dto.estado === 'INACTIVO' ? 'Inactivo' : 'Activo',
});

export const productService = {
  async listar(filters?: ProductListFilters): Promise<Product[]> {
    const query = new URLSearchParams();
    if (filters?.buscar?.trim()) query.set('buscar', filters.buscar.trim());
    if (filters?.categoria) query.set('categoria', String(filters.categoria));
    if (filters?.estado) query.set('estado', filters.estado);
    if (filters?.critico) query.set('critico', 'true');

    const qs = query.toString();
    const endpoint = qs ? `/productos.php?${qs}` : '/productos.php';
    const response = await httpClient.get<BackendProductDTO[]>(endpoint);

    return Array.isArray(response.data) ? response.data.map(mapBackendProduct) : [];
  },

  async obtenerPorId(id: number): Promise<Product> {
    const response = await httpClient.get<BackendProductDTO>(`/productos.php?id=${id}`);
    if (!response.data) {
      throw new ApiError('Producto no encontrado en la respuesta del servidor.', 404);
    }
    return mapBackendProduct(response.data);
  },

  async crear(payload: ProductCreatePayload): Promise<Product> {
    const response = await httpClient.post<BackendProductDTO>('/productos.php', payload);
    if (!response.data) {
      throw new ApiError('Respuesta incompleta al registrar el producto.', 500);
    }
    return mapBackendProduct(response.data);
  },

  async actualizar(id: number, payload: ProductUpdatePayload): Promise<Product> {
    const response = await httpClient.put<BackendProductDTO>(
      `/productos.php?id=${id}`,
      payload
    );
    if (!response.data) {
      throw new ApiError('Respuesta incompleta al actualizar el producto.', 500);
    }
    return mapBackendProduct(response.data);
  },

  async desactivar(id: number): Promise<void> {
    await httpClient.delete(`/productos.php?id=${id}`);
  },
};
