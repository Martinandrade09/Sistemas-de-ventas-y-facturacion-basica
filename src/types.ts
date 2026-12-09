export type Role = 'admin' | 'cajero';

export interface User {
  id: string;
  name: string;
  role: Role;
  roleLabel: string;
  avatarUrl?: string;
  code: string;
  /** Nombre de usuario autenticado en el backend */
  username: string;
}

export type Category = string;

export interface CategoryRecord {
  id: number;
  name: string;
  status: 'ACTIVO' | 'INACTIVO';
}

export interface Product {
  id: number;
  code: string;
  name: string;
  description: string;
  categoryId?: number;
  category: Category;
  salePrice: number;
  costPrice?: number;
  currentStock: number;
  minStock: number;
  optimalStock?: number;
  isCritical?: boolean;
  image?: string;
  icon?: string;
  status: 'Activo' | 'Inactivo';
}

export interface Customer {
  id: string;
  documentType?: 'CC' | 'NIT' | 'CE' | 'Pasaporte' | 'ID';
  documentNumber: string;
  firstName?: string;
  lastName?: string;
  name: string;
  phone: string;
  email: string;
  address?: string;
  status: 'ACTIVO' | 'INACTIVO';
}

export type SaleStatus = 'PAGADA' | 'PENDIENTE' | 'ANULADA';

export interface SaleItem {
  productId: number;
  productCode: string;
  productName: string;
  unitPrice: number;
  quantity: number;
  subtotal: number;
}

export interface Sale {
  id: number;
  correlativeNumber: string;
  voucherNumber: string;
  voucherStatus?: 'VIGENTE' | 'ANULADO';
  voucherDate?: string;
  date: string;
  time: string;
  customer: Customer;
  vendorName: string;
  items: SaleItem[];
  subtotalNeto: number;
  iva: number;
  total: number;
  status: SaleStatus;
  paymentMethod?: 'EFECTIVO' | 'TRANSFERENCIA' | 'TARJETA';
  referenceNumber?: string;
  amountReceived?: number;
  changeGiven?: number;
  cashierName?: string;
  cashRegisterId?: number;
  cancellationReason?: string;
  cancellationDate?: string;
  cancellationUser?: string;
  verificationHash?: string;
}

export interface CashMovement {
  id: number;
  cashRegisterId: number;
  type: 'INGRESO_VENTA' | 'EGRESO' | 'DEVOLUCION_ANULACION' | 'APERTURA';
  method: 'EFECTIVO' | 'TRANSFERENCIA';
  amount: number;
  concept: string;
  date: string;
  time: string;
  saleId?: number;
  receiptNumber?: string;
}

export interface KardexMovement {
  id: number;
  productId: number;
  productCode: string;
  productName: string;
  type: 'ENTRADA_AJUSTE' | 'STOCK_INICIAL' | 'SALIDA_VENTA' | 'REPOSICION_ANULACION';
  quantity: number;
  documentRef: string;
  reason: string;
  user: string;
  date: string;
  time: string;
  txHash?: string;
}

export interface CashSession {
  id: number;
  registerNumber: string; // "Caja #004"
  status: 'ABIERTA' | 'CERRADA';
  turnName: string; // "Turno Mañana" or "Turno #089"
  cashier: string;
  cashierId: string;
  openingTime: string;
  openingBalance: number; // $200,000
  totalSalesCash: number; // +$740,000
  totalSalesBank: number; // $480,000
  totalOutflows: number; // -$50,000
  totalRefunds: number; // $0
}

export type AdminNotificationCategory =
  | 'CAJA_CIERRE'
  | 'VENTA_ESTADO'
  | 'VENTA_ANULADA'
  | 'COBRO_PENDIENTE';

export type AdminNotificationSeverity = 'info' | 'warning' | 'critical' | 'success';

export interface AdminNotification {
  id: string;
  category: AdminNotificationCategory;
  severity: AdminNotificationSeverity;
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  actionTab?: string;
  actionType?: 'OPEN_ARQUEO' | 'NAVIGATE' | 'VIEW_VOUCHER';
  actionLabel?: string;
  saleId?: number;
  meta?: string;
}
