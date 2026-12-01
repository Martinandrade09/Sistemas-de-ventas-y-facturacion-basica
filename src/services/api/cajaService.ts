import { CashSession } from '../../types';
import { httpClient, ApiError } from './httpClient';

export interface BackendCajaDTO {
  id_caja: number | string;
  id_usuario: number | string;
  cajero_nombre: string;
  saldo_inicial: number | string;
  saldo_final?: number | string | null;
  estado: 'ABIERTA' | 'CERRADA';
  fecha_apertura: string;
  fecha_cierre?: string | null;
}

export interface BackendArqueoDTO {
  id_caja: number | string;
  cajero: string;
  estado: 'ABIERTA' | 'CERRADA';
  fecha_apertura: string;
  fecha_cierre?: string | null;
  saldo_inicial: number | string;
  ingresos_efectivo: number | string;
  egresos_efectivo: number | string;
  devoluciones_efectivo: number | string;
  saldo_esperado_efectivo: number | string;
  ingresos_transferencia: number | string;
  devoluciones_transferencia: number | string;
  total_transferencias: number | string;
  total_general_en_caja: number | string;
}

interface CajaActivaPayload {
  caja: BackendCajaDTO;
  arqueo: BackendArqueoDTO;
}

interface CerrarCajaPayload {
  caja: BackendCajaDTO;
  saldo_esperado: number;
  monto_fisico_contado: number;
  diferencia: number;
  estado_arqueo: 'CUADRADO' | 'SOBRANTE' | 'FALTANTE';
}

export interface CloseCashResult {
  saldoEsperado: number;
  montoContado: number;
  diferencia: number;
  estadoArqueo: 'CUADRADO' | 'SOBRANTE' | 'FALTANTE';
}

const formatOpeningTime = (raw: string): string => {
  if (!raw) return '—';
  const normalized = raw.includes('T') ? raw : raw.replace(' ', 'T');
  const parsed = new Date(normalized);
  if (Number.isNaN(parsed.getTime())) return raw;
  return parsed.toLocaleString('es-CO', {
    dateStyle: 'short',
    timeStyle: 'short',
  });
};

export const mapBackendCashSession = (
  caja: BackendCajaDTO,
  arqueo?: BackendArqueoDTO
): CashSession => ({
  id: Number(caja.id_caja),
  registerNumber: `Caja #${String(caja.id_caja).padStart(3, '0')}`,
  status: caja.estado,
  turnName: `Caja #${caja.id_caja}`,
  cashier: String(caja.cajero_nombre),
  cashierId: String(caja.id_usuario),
  openingTime: formatOpeningTime(caja.fecha_apertura),
  openingBalance: Number(arqueo?.saldo_inicial ?? caja.saldo_inicial ?? 0),
  totalSalesCash: Number(arqueo?.ingresos_efectivo ?? 0),
  totalSalesBank: Number(arqueo?.total_transferencias ?? 0),
  totalOutflows: Number(arqueo?.egresos_efectivo ?? 0),
  totalRefunds: Number(arqueo?.devoluciones_efectivo ?? 0),
});

export const cajaService = {
  async getActiva(): Promise<CashSession | null> {
    try {
      const response = await httpClient.get<CajaActivaPayload>('/caja.php?action=activa');
      if (!response.data?.caja) return null;
      return mapBackendCashSession(response.data.caja, response.data.arqueo);
    } catch (err) {
      // Backend retorna HTTP 200 con success: false cuando el usuario no tiene caja abierta
      if (err instanceof ApiError && err.status === 200) {
        return null;
      }
      throw err;
    }
  },

  async abrir(saldoInicial: number): Promise<CashSession> {
    const response = await httpClient.post<BackendCajaDTO>('/caja.php?action=abrir', {
      saldo_inicial: saldoInicial,
    });
    if (!response.data) {
      throw new ApiError('Respuesta incompleta al abrir la caja.', 500);
    }
    return mapBackendCashSession(response.data);
  },

  async cerrar(idCaja: number, montoFisicoContado: number): Promise<CloseCashResult> {
    const response = await httpClient.post<CerrarCajaPayload>(
      `/caja.php?action=cerrar&id=${idCaja}`,
      { monto_fisico_contado: montoFisicoContado }
    );
    if (!response.data) {
      throw new ApiError('Respuesta incompleta al cerrar la caja.', 500);
    }
    return {
      saldoEsperado: Number(response.data.saldo_esperado),
      montoContado: Number(response.data.monto_fisico_contado),
      diferencia: Number(response.data.diferencia),
      estadoArqueo: response.data.estado_arqueo,
    };
  },
};
