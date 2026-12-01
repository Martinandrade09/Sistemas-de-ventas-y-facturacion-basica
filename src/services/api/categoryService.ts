import { CategoryRecord } from '../../types';
import { httpClient } from './httpClient';

export interface BackendCategoryDTO {
  id_categoria: number | string;
  nombre: string;
  estado: 'ACTIVO' | 'INACTIVO';
}

export const mapBackendCategory = (dto: BackendCategoryDTO): CategoryRecord => ({
  id: Number(dto.id_categoria),
  name: String(dto.nombre),
  status: dto.estado === 'INACTIVO' ? 'INACTIVO' : 'ACTIVO',
});

export const categoryService = {
  async listar(): Promise<CategoryRecord[]> {
    const response = await httpClient.get<BackendCategoryDTO[]>('/categorias.php');
    return Array.isArray(response.data) ? response.data.map(mapBackendCategory) : [];
  },
};
