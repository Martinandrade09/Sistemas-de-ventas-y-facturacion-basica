import { Sale, SaleItem, SaleStatus } from '../../types';
import { httpClient, ApiError } from './httpClient';

export interface BackendSaleItemDTO {
  id_detalle?: number | string;
  id_venta?: number | string;
  id_producto: number | string;
  producto_codigo?: string;
  producto_nombre?: string;
  cantidad: number | string;
  precio_unitario: number | string;
  subtotal: number | string;
}

export interface BackendSaleDTO {
  id_venta: number | string;
  id_cliente: number | string;
  id_vendedor: number | string;
  total: number | string;
  estado: SaleStatus;
  created_at: string;
  motivo_anulacion?: string | null;
  fecha_anulacion?: string | null;
  id_usuario_anulacion?: number | string | null;
  usuario_anulacion_nombre?: string | null;
  cliente_nombre: string;
  cliente_identificacion: string;
  cliente_telefono?: string | null;
  cliente_correo?: string | null;
  cliente_direccion?: string | null;
  vendedor_nombre: string;
  metodo_pago?: 'EFECTIVO' | 'TRANSFERENCIA' | null;
  referencia_pago?: string | null;
  monto_pagado?: number | string | null;
  monto_pago?: number | string | null;
  fecha_pago?: string | null;
  cajero_nombre?: string | null;
  numero_comprobante?: string | null;
  fecha_comprobante?: string | null;
  estado_comprobante?: 'VIGENTE' | 'ANULADO' | null;
  items?: BackendSaleItemDTO[];
}

export interface SaleCreateItemPayload {
  id_producto: number;
  cantidad: number;
}

export interface SaleCreatePayload {
  id_cliente: number;
  items: SaleCreateItemPayload[];
}

export interface SalePayPayload {
  metodo: 'EFECTIVO' | 'TRANSFERENCIA';
  referencia?: string;
}

export interface SaleListFilters {
  estado?: SaleStatus;
  fecha?: string;
  vendedor?: number;
}

const formatDateParts = (rawDate?: string | null): { date: string; time: string } => {
  if (!rawDate) return { date: '—', time: '—' };
  const normalized = rawDate.includes('T') ? rawDate : rawDate.replace(' ', 'T');
  const parsed = new Date(normalized);
  if (Number.isNaN(parsed.getTime())) {
    const [d, t] = rawDate.split(' ');
    return { date: d || rawDate, time: t || '' };
  }
  return {
    date: parsed.toLocaleDateString('es-CO'),
    time: parsed.toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' }),
  };
};

const mapBackendSaleItem = (dto: BackendSaleItemDTO): SaleItem => ({
  productId: Number(dto.id_producto),
  productCode: String(dto.producto_codigo ?? `PRD-${dto.id_producto}`),
  productName: String(dto.producto_nombre ?? `Producto #${dto.id_producto}`),
  unitPrice: Number(dto.precio_unitario),
  quantity: Number(dto.cantidad),
  subtotal: Number(dto.subtotal),
});

export const mapBackendSale = (dto: BackendSaleDTO): Sale => {
  const { date, time } = formatDateParts(dto.created_at);
  const voucherDateParts = dto.fecha_comprobante
    ? formatDateParts(dto.fecha_comprobante)
    : null;
  const cancelDateParts = dto.fecha_anulacion
    ? formatDateParts(dto.fecha_anulacion)
    : null;

  const total = Number(dto.total);
  const paidAmount =
    dto.monto_pago !== undefined && dto.monto_pago !== null
      ? Number(dto.monto_pago)
      : dto.monto_pagado !== undefined && dto.monto_pagado !== null
      ? Number(dto.monto_pagado)
      : undefined;

  return {
    id: Number(dto.id_venta),
    correlativeNumber: `VTA-${String(dto.id_venta).padStart(6, '0')}`,
    voucherNumber: dto.numero_comprobante ? String(dto.numero_comprobante) : 'PENDIENTE',
    voucherStatus: dto.estado_comprobante ?? undefined,
    voucherDate: voucherDateParts
      ? `${voucherDateParts.date} ${voucherDateParts.time}`.trim()
      : undefined,
    date,
    time,
    customer: {
      id: String(dto.id_cliente),
      documentType: 'ID',
      documentNumber: String(dto.cliente_identificacion),
      name: String(dto.cliente_nombre),
      phone: dto.cliente_telefono ? String(dto.cliente_telefono) : '',
      email: dto.cliente_correo ? String(dto.cliente_correo) : '',
      address: dto.cliente_direccion ? String(dto.cliente_direccion) : '',
      status: 'ACTIVO',
    },
    vendorName: String(dto.vendedor_nombre),
    items: Array.isArray(dto.items) ? dto.items.map(mapBackendSaleItem) : [],
    subtotalNeto: total,
    iva: 0,
    total,
    status: dto.estado,
    paymentMethod: dto.metodo_pago ?? undefined,
    referenceNumber: dto.referencia_pago ? String(dto.referencia_pago) : undefined,
    amountReceived: paidAmount,
    cashierName: dto.cajero_nombre ? String(dto.cajero_nombre) : undefined,
    cancellationReason: dto.motivo_anulacion ? String(dto.motivo_anulacion) : undefined,
    cancellationDate: cancelDateParts
      ? `${cancelDateParts.date} ${cancelDateParts.time}`.trim()
      : undefined,
    cancellationUser: dto.usuario_anulacion_nombre
      ? String(dto.usuario_anulacion_nombre)
      : undefined,
  };
};

export const saleService = {
  async listar(filters?: SaleListFilters): Promise<Sale[]> {
    const query = new URLSearchParams();
    if (filters?.estado) query.set('estado', filters.estado);
    if (filters?.fecha) query.set('fecha', filters.fecha);
    if (filters?.vendedor) query.set('vendedor', String(filters.vendedor));

    const qs = query.toString();
    const endpoint = qs ? `/ventas.php?${qs}` : '/ventas.php';
    const response = await httpClient.get<BackendSaleDTO[]>(endpoint);

    return Array.isArray(response.data) ? response.data.map(mapBackendSale) : [];
  },

  async obtenerPorId(id: number): Promise<Sale> {
    const response = await httpClient.get<BackendSaleDTO>(`/ventas.php?id=${id}`);
    if (!response.data) {
      throw new ApiError('Venta no encontrada en la respuesta del servidor.', 404);
    }
    return mapBackendSale(response.data);
  },

  async crear(payload: SaleCreatePayload): Promise<Sale> {
    const response = await httpClient.post<BackendSaleDTO>(
      '/ventas.php?action=crear',
      payload
    );
    if (!response.data) {
      throw new ApiError('Respuesta incompleta al registrar la venta.', 500);
    }
    return mapBackendSale(response.data);
  },

  async pagar(idVenta: number, payload: SalePayPayload): Promise<Sale> {
    const response = await httpClient.post<BackendSaleDTO>(
      `/ventas.php?action=pagar&id=${idVenta}`,
      payload
    );
    if (!response.data) {
      throw new ApiError('Respuesta incompleta al confirmar el pago.', 500);
    }
    return mapBackendSale(response.data);
  },
};
