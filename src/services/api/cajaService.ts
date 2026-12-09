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
  egresos_transferencia: number | string;
  devoluciones_transferencia: number | string;
  total_transferencias: number | string;
  total_general_en_caja: number | string;
  ventas_cobradas: number | string;
  total_ventas_cobradas: number | string;
}

interface CajaActivaPayload {
  caja: BackendCajaDTO;
  arqueo: BackendArqueoDTO;
}

interface CerrarCajaPayload {
  caja: BackendCajaDTO;
  arqueo: BackendArqueoDTO;
  salidas: {
    id_movimiento_caja: number | string;
    tipo: 'EGRESO' | 'DEVOLUCION';
    metodo: 'EFECTIVO' | 'TRANSFERENCIA';
    monto: number | string;
    concepto: string;
    fecha: string;
    registrado_por: string;
  }[];
  saldo_esperado: number;
  monto_fisico_contado: number | null;
  diferencia: number | null;
  estado_arqueo: 'CUADRADO' | 'SOBRANTE' | 'FALTANTE' | 'SIN_CONTEO';
}

export interface CloseCashResult {
  numeroCaja: string;
  cajero: string;
  apertura: string;
  cierre: string;
  saldoInicial: number;
  efectivo: { ingresos: number; egresos: number; devoluciones: number };
  transferencias: { ingresos: number; egresos: number; devoluciones: number; neto: number };
  ventasCobradas: number;
  totalVentas: number;
  salidas: {
    id: number;
    tipo: 'EGRESO' | 'DEVOLUCION';
    metodo: 'EFECTIVO' | 'TRANSFERENCIA';
    monto: number;
    motivo: string;
    fecha: string;
    responsable: string;
  }[];
  saldoEsperado: number;
  montoContado: number | null;
  diferencia: number | null;
  estadoArqueo: 'CUADRADO' | 'SOBRANTE' | 'FALTANTE' | 'SIN_CONTEO';
}

const formatDateTime = (raw?: string | null): string => {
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
  openingTime: formatDateTime(caja.fecha_apertura),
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

  async registrarEgreso(idCaja: number, monto: number, metodo: 'EFECTIVO' | 'TRANSFERENCIA', motivo: string): Promise<void> {
    await httpClient.post(`/caja.php?action=movimiento&id=${idCaja}`, {
      tipo: 'EGRESO', metodo, monto, concepto: motivo,
    });
  },

  async cerrar(idCaja: number, montoFisicoContado?: number): Promise<CloseCashResult> {
    const response = await httpClient.post<CerrarCajaPayload>(
      `/caja.php?action=cerrar&id=${idCaja}`,
      montoFisicoContado === undefined ? { modo: 'SISTEMA' } : { monto_fisico_contado: montoFisicoContado }
    );
    if (!response.data?.arqueo || !Array.isArray(response.data.salidas)) {
      throw new ApiError('Respuesta incompleta al cerrar la caja.', 500);
    }
    const { caja, arqueo, salidas } = response.data;
    return {
      numeroCaja: `Caja #${String(caja.id_caja).padStart(3, '0')}`,
      cajero: arqueo.cajero,
      apertura: formatDateTime(arqueo.fecha_apertura),
      cierre: formatDateTime(arqueo.fecha_cierre),
      saldoInicial: Number(arqueo.saldo_inicial),
      efectivo: {
        ingresos: Number(arqueo.ingresos_efectivo),
        egresos: Number(arqueo.egresos_efectivo),
        devoluciones: Number(arqueo.devoluciones_efectivo),
      },
      transferencias: {
        ingresos: Number(arqueo.ingresos_transferencia),
        egresos: Number(arqueo.egresos_transferencia),
        devoluciones: Number(arqueo.devoluciones_transferencia),
        neto: Number(arqueo.total_transferencias),
      },
      ventasCobradas: Number(arqueo.ventas_cobradas),
      totalVentas: Number(arqueo.total_ventas_cobradas),
      salidas: salidas.map((salida) => ({
        id: Number(salida.id_movimiento_caja),
        tipo: salida.tipo,
        metodo: salida.metodo,
        monto: Number(salida.monto),
        motivo: salida.concepto,
        fecha: formatDateTime(salida.fecha),
        responsable: salida.registrado_por,
      })),
      saldoEsperado: Number(response.data.saldo_esperado),
      montoContado: response.data.monto_fisico_contado === null ? null : Number(response.data.monto_fisico_contado),
      diferencia: response.data.diferencia === null ? null : Number(response.data.diferencia),
      estadoArqueo: response.data.estado_arqueo,
    };
  },
};
