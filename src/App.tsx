import React, { lazy, Suspense, useState, useRef, useCallback, useEffect } from 'react';
import { CheckCircle2, AlertTriangle, X } from 'lucide-react';
import {
  INITIAL_CASH_MOVEMENTS,
  INITIAL_KARDEX_MOVEMENTS,
} from './data/mockData';
import {
  Product,
  Customer,
  Sale,
  User,
  CategoryRecord,
  CashSession,
  CashMovement,
  KardexMovement,
  AdminNotification,
} from './types';
import {
  buildInitialNotifications,
  createSaleCreatedNotification,
  createSalePaidNotification,
  createSaleVoidedNotification,
  createCashClosingNotification,
} from './services/notificationService';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { DashboardView } from './views/DashboardView';
import { PosView } from './views/PosView';
import { CashRegisterView } from './views/CashRegisterView';
import { InventoryView } from './views/InventoryView';
import { ReportsView } from './views/ReportsView';
import { VoidSaleModal } from './modals/VoidSaleModal';
import { VoucherModal } from './modals/VoucherModal';
import { StockAdjustmentModal } from './modals/StockAdjustmentModal';
import { BlindCashCountModal, CashCloseReport } from './modals/BlindCashCountModal';
import { NewCustomerModal } from './modals/NewCustomerModal';
import { ProductFormModal } from './modals/ProductFormModal';
import { LoginView } from './views/LoginView';
import { getDefaultTab, canAccessTab, can } from './auth/permissions';
import { authService } from './services/api/authService';
import { setUnauthorizedHandler, ApiError } from './services/api/httpClient';
import {
  productService,
  ProductCreatePayload,
  ProductUpdatePayload,
} from './services/api/productService';
import { categoryService } from './services/api/categoryService';
import { customerService, CustomerCreatePayload } from './services/api/customerService';
import { saleService, SaleCreatePayload } from './services/api/saleService';
import { cajaService, CloseCashResult } from './services/api/cajaService';
import { Button, LoadingState, Modal } from './components/ui';

const SalesChartsView = lazy(() => import('./views/SalesChartsView'));

const EMPTY_CLOSED_CASH_SESSION: CashSession = {
  id: 0,
  registerNumber: 'Sin caja abierta',
  status: 'CERRADA',
  turnName: 'Sin turno activo',
  cashier: '—',
  cashierId: '0',
  openingTime: '—',
  openingBalance: 0,
  totalSalesCash: 0,
  totalSalesBank: 0,
  totalOutflows: 0,
  totalRefunds: 0,
};

export default function App() {
  // Autenticación real verificada con sesión PHP en el servidor
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isCheckingSession, setIsCheckingSession] = useState(true);
  const [sessionExpiredMessage, setSessionExpiredMessage] = useState<string | null>(null);

  // Navigation State
  const [activeTab, setActiveTab] = useState<string>('panel-general');
  const [openSalesHistory, setOpenSalesHistory] = useState(false);
  const navigateToModule = (tab: string) => {
    setOpenSalesHistory(false);
    setActiveTab(tab);
  };

  // Recuperar sesión activa al cargar la aplicación y manejar expiración 401
  useEffect(() => {
    let isMounted = true;

    setUnauthorizedHandler(() => {
      if (!isMounted) return;
      setCurrentUser(null);
      setSessionExpiredMessage('Tu sesión ha expirado. Inicia sesión nuevamente.');
    });

    authService
      .me()
      .then((user) => {
        if (!isMounted) return;
        if (user) {
          setCurrentUser(user);
          setActiveTab(getDefaultTab(user.role));
        }
      })
      .catch(() => {
        if (!isMounted) return;
        setCurrentUser(null);
      })
      .finally(() => {
        if (isMounted) setIsCheckingSession(false);
      });

    return () => {
      isMounted = false;
      setUnauthorizedHandler(null);
    };
  }, []);

  // Guard: redirigir a tab permitido si el rol activo no tiene acceso
  useEffect(() => {
    if (!currentUser) return;
    if (!canAccessTab(currentUser.role, activeTab)) {
      setActiveTab(getDefaultTab(currentUser.role));
    }
  }, [currentUser, activeTab]);

  // Core Data State (productos, categorías y clientes reales desde API PHP)
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<CategoryRecord[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [isLoadingMasterData, setIsLoadingMasterData] = useState(false);
  const [masterDataError, setMasterDataError] = useState<string | null>(null);
  const [lastCreatedCustomer, setLastCreatedCustomer] = useState<Customer | null>(null);

  const [sales, setSales] = useState<Sale[]>([]);
  const [cashSession, setCashSession] = useState<CashSession | null>(null);
  const [cashMovements, setCashMovements] = useState<CashMovement[]>(INITIAL_CASH_MOVEMENTS);
  const [kardexMovements, setKardexMovements] = useState<KardexMovement[]>(INITIAL_KARDEX_MOVEMENTS);
  const [notifications, setNotifications] = useState<AdminNotification[]>([]);

  // Modal Visibility States
  const [isVoidModalOpen, setIsVoidModalOpen] = useState(false);
  const [activeVoidSale, setActiveVoidSale] = useState<Sale | null>(null);

  const [isVoucherModalOpen, setIsVoucherModalOpen] = useState(false);
  const [activeVoucherSale, setActiveVoucherSale] = useState<Sale | null>(null);

  const [isStockModalOpen, setIsStockModalOpen] = useState(false);
  const [stockModalProductId, setStockModalProductId] = useState<number | null>(null);

  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  const [isBlindCountModalOpen, setIsBlindCountModalOpen] = useState(false);
  const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);
  const [automaticCloseReport, setAutomaticCloseReport] = useState<CloseCashResult | null>(null);
  const [isClosingCash, setIsClosingCash] = useState(false);
  const closeInProgress = useRef(false);
  const [isNewCustomerModalOpen, setIsNewCustomerModalOpen] = useState(false);

  // Toast Notification State
  const [toast, setToast] = useState<{ message: string; isError: boolean; visible: boolean }>({
    message: '',
    isError: false,
    visible: false,
  });
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((message: string, isError: boolean = false) => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    setToast({ message, isError, visible: true });
    toastTimerRef.current = setTimeout(() => {
      setToast((prev) => ({ ...prev, visible: false }));
    }, 5000);
  }, []);

  // --- Handlers & Business Logic ---

  // 0. Autenticación real (sesión PHP en servidor)
  const handleLogin = useCallback((user: User) => {
    setSessionExpiredMessage(null);
    setCurrentUser(user);
    setActiveTab(getDefaultTab(user.role));
  }, []);

  const handleLogout = useCallback(async () => {
    await authService.logout();
    setCurrentUser(null);
    setSessionExpiredMessage(null);
    setActiveTab('panel-general');
    setProducts([]);
    setCategories([]);
    setCustomers([]);
    setSales([]);
    setCashSession(null);
    setLastCreatedCustomer(null);
    setMasterDataError(null);
    // Resetear modales abiertos
    setIsVoidModalOpen(false);
    setIsVoucherModalOpen(false);
    setIsStockModalOpen(false);
    setIsProductModalOpen(false);
    setEditingProduct(null);
    setIsBlindCountModalOpen(false);
    setIsExpenseModalOpen(false);
    setAutomaticCloseReport(null);
    setIsNewCustomerModalOpen(false);
  }, []);

  const loadMasterData = useCallback(async () => {
    setIsLoadingMasterData(true);
    setMasterDataError(null);
    try {
      const canUseCaja = currentUser ? canAccessTab(currentUser.role, 'control-de-caja') : false;
      const [fetchedProducts, fetchedCategories, fetchedCustomers, fetchedSales, fetchedCaja] =
        await Promise.all([
          productService.listar(),
          categoryService.listar(),
          customerService.listar(),
          saleService.listar(),
          canUseCaja ? cajaService.getActiva() : Promise.resolve(null),
        ]);
      setProducts(fetchedProducts);
      setCategories(fetchedCategories);
      setCustomers(fetchedCustomers);
      setSales(fetchedSales);
      setCashSession(fetchedCaja);
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : 'No se pudieron cargar los datos comerciales desde el servidor.';
      setMasterDataError(msg);
      showToast(msg, true);
    } finally {
      setIsLoadingMasterData(false);
    }
  }, [currentUser, showToast]);

  useEffect(() => {
    if (!currentUser) return;
    loadMasterData();
  }, [currentUser, loadMasterData]);

  // 1. Create Pending Sale from POS (API real)
  const handleCreateSale = async (payload: SaleCreatePayload): Promise<Sale> => {
    const createdSale = await saleService.crear(payload);
    setSales((prev) => [createdSale, ...prev]);
    setNotifications((prev) => [createSaleCreatedNotification(createdSale), ...prev]);
    return createdSale;
  };

  // 2. Confirm Payment in Cash Register (API real ACID: pago, comprobante, descuento de stock)
  const handleConfirmPayment = async (
    saleId: number,
    method: 'EFECTIVO' | 'TRANSFERENCIA',
    referencia?: string
  ): Promise<Sale> => {
    const paidSale = await saleService.pagar(saleId, {
      metodo: method,
      referencia,
    });

    setSales((prev) => prev.map((s) => (s.id === saleId ? paidSale : s)));

    // Refrescar catálogo y caja activa para reflejar descuento de stock y recaudo real en MySQL
    try {
      const [refreshedProducts, refreshedCaja] = await Promise.all([
        productService.listar(),
        cajaService.getActiva(),
      ]);
      setProducts(refreshedProducts);
      setCashSession(refreshedCaja);
    } catch {
      // Si falla el refresco secundario, el cobro ya fue confirmado en BD
    }

    if (currentUser) {
      setNotifications((prev) => [
        createSalePaidNotification(paidSale, method, currentUser.name),
        ...prev,
      ]);
    }
    return paidSale;
  };

  // 3. Atomic Void Protocol (RF-13: Rollback stock & cash)
  const handleConfirmVoid = (
    saleId: number,
    reason: string,
    refundMethod: 'EFECTIVO' | 'TRANSFERENCIA'
  ) => {
    if (!currentUser) {
      showToast('Debes iniciar sesión para realizar esta operación.', true);
      return;
    }

    const saleToVoid = sales.find((s) => s.id === saleId);
    if (!saleToVoid) return;

    const wasPaid = saleToVoid.status === 'PAGADA';

    if (wasPaid) {
      // 1. Restock products
      setProducts((prev) =>
        prev.map((prod) => {
          const item = saleToVoid.items.find((it) => it.productId === prod.id);
          if (item) {
            return {
              ...prod,
              currentStock: prod.currentStock + item.quantity,
            };
          }
          return prod;
        })
      );

      // 2. Add Kardex return movements
      const returnKardex: KardexMovement[] = saleToVoid.items.map((it, idx) => ({
        id: 9900 + idx + Math.floor(Math.random() * 20),
        productId: it.productId,
        productCode: it.productCode,
        productName: it.productName,
        type: 'REPOSICION_ANULACION',
        quantity: it.quantity,
        documentRef: saleToVoid.correlativeNumber,
        reason: `Anulación ${saleToVoid.correlativeNumber} / Reingreso`,
        user: currentUser.name,
        date: '14/11/2024',
        time: '12:00 PM',
        txHash: `REV-${saleToVoid.id}`,
      }));
      setKardexMovements((prev) => [...returnKardex, ...prev]);

      // 3. Add cash refund outflow movement
      const refundMov: CashMovement = {
        id: cashMovements.length + 1,
        cashRegisterId: cashSession?.id ?? 0,
        type: 'DEVOLUCION_ANULACION',
        method: refundMethod,
        amount: -saleToVoid.total,
        concept: `Reembolso por anulación ${saleToVoid.correlativeNumber}`,
        date: '14/11/2024',
        time: '12:00 PM',
        saleId: saleToVoid.id,
        receiptNumber: `DEV-${saleToVoid.voucherNumber}`,
      };
      setCashMovements((prev) => [refundMov, ...prev]);

      // 4. Update session refunds
      setCashSession((prev) =>
        prev
          ? {
              ...prev,
              totalRefunds: prev.totalRefunds + saleToVoid.total,
            }
          : null
      );
    }

    const voidedSale: Sale = {
      ...saleToVoid,
      status: 'ANULADA',
      cancellationReason: reason,
      cancellationDate: '14/11/2024 12:00 PM',
      cancellationUser: currentUser.name,
      verificationHash: 'a4c8f932e67df14800b189e904b78912efc4019a',
    };

    // Update Sale to ANULADA
    setSales((prev) => prev.map((s) => (s.id === saleId ? voidedSale : s)));
    setNotifications((prev) => [
      createSaleVoidedNotification(voidedSale, reason, currentUser.name, wasPaid),
      ...prev,
    ]);

    showToast(
      `Venta #${saleToVoid.correlativeNumber} anulada con éxito. Inventario y caja actualizados.`,
      false
    );
  };

  // 4. Stock Entry / Adjustment (RF-06)
  const handleAddStock = (
    productId: number,
    quantity: number,
    docRef: string,
    reason: string,
    type: 'ENTRADA_AJUSTE' | 'STOCK_INICIAL' = 'ENTRADA_AJUSTE'
  ) => {
    if (!currentUser) {
      showToast('Debes iniciar sesión para realizar esta operación.', true);
      return;
    }

    const prod = products.find((p) => p.id === productId);
    if (!prod) return;

    setProducts((prev) =>
      prev.map((p) => (p.id === productId ? { ...p, currentStock: p.currentStock + quantity } : p))
    );

    const newKardex: KardexMovement = {
      id: 9950 + Math.floor(Math.random() * 40),
      productId: prod.id,
      productCode: prod.code,
      productName: prod.name,
      type,
      quantity,
      documentRef: docRef,
      reason,
      user: currentUser.name,
      date: '14/11/2024',
      time: '12:05 PM',
      txHash: `ENT-${Date.now().toString().slice(-4)}`,
    };

    setKardexMovements((prev) => [newKardex, ...prev]);
  };

  // 5. Customer Registration (API real)
  const handleSaveCustomer = async (payload: CustomerCreatePayload): Promise<Customer> => {
    const created = await customerService.crear(payload);
    setCustomers((prev) => [created, ...prev]);
    setLastCreatedCustomer(created);
    return created;
  };

  // 5b. Product CRUD (API real, restringido a ADMINISTRADOR)
  const handleOpenProductModal = (product?: Product) => {
    if (!currentUser || !can(currentUser.role, 'adjust_stock')) {
      showToast('Acción no autorizada: solo el Administrador puede gestionar productos.', true);
      return;
    }
    setEditingProduct(product ?? null);
    setIsProductModalOpen(true);
  };

  const handleCreateProduct = async (payload: ProductCreatePayload): Promise<void> => {
    const created = await productService.crear(payload);
    setProducts((prev) => [created, ...prev]);
    showToast(`Producto "${created.name}" (${created.code}) registrado exitosamente.`, false);
  };

  const handleUpdateProduct = async (
    id: number,
    payload: ProductUpdatePayload
  ): Promise<void> => {
    const updated = await productService.actualizar(id, payload);
    setProducts((prev) => prev.map((p) => (p.id === id ? updated : p)));
    showToast(`Producto "${updated.name}" actualizado exitosamente.`, false);
  };

  const handleDeactivateProduct = async (product: Product): Promise<void> => {
    if (!currentUser || !can(currentUser.role, 'adjust_stock')) {
      showToast('Acción no autorizada: solo el Administrador puede desactivar productos.', true);
      return;
    }
    try {
      await productService.desactivar(product.id);
      setProducts((prev) =>
        prev.map((p) => (p.id === product.id ? { ...p, status: 'Inactivo' } : p))
      );
      showToast(`Producto "${product.name}" desactivado.`, false);
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : 'No fue posible desactivar el producto.';
      showToast(msg, true);
    }
  };

  // --- Modal Openers ---
  const handleOpenVoidModal = (sale: Sale) => {
    if (!currentUser) {
      showToast('Debes iniciar sesión para realizar esta operación.', true);
      return;
    }

    if (!can(currentUser.role, 'void_sale')) {
      showToast('Acción no autorizada: solo el Administrador puede anular ventas.', true);
      return;
    }
    setActiveVoidSale(sale);
    setIsVoidModalOpen(true);
  };

  const handleViewVoucher = async (sale: Sale) => {
    try {
      const detail = await saleService.obtenerPorId(sale.id);
      setActiveVoucherSale(detail);
      setIsVoucherModalOpen(true);
    } catch (err) {
      if (sale.items.length > 0) {
        setActiveVoucherSale(sale);
        setIsVoucherModalOpen(true);
      } else {
        const msg =
          err instanceof ApiError
            ? err.message
            : 'No se pudo cargar el detalle del comprobante.';
        showToast(msg, true);
      }
    }
  };

  const handleOpenStockModal = (productId?: number) => {
    if (!currentUser) {
      showToast('Debes iniciar sesión para realizar esta operación.', true);
      return;
    }

    if (!can(currentUser.role, 'adjust_stock')) {
      showToast('Acción no autorizada: solo el Administrador puede gestionar inventario.', true);
      return;
    }
    setStockModalProductId(productId || null);
    setIsStockModalOpen(true);
  };

  // 6. Cash Opening & Closing Handlers (API real)
  const handleOpenCashRegister = async (saldoInicial: number): Promise<void> => {
    const opened = await cajaService.abrir(saldoInicial);
    try {
      const activeWithArqueo = await cajaService.getActiva();
      setCashSession(activeWithArqueo ?? opened);
    } catch {
      setCashSession(opened);
    }
    showToast(`Caja #${opened.id} abierta exitosamente.`, false);
  };

  const handleCompleteArqueo = async (countedTotal?: number): Promise<CloseCashResult> => {
    if (!currentUser || !cashSession) {
      throw new ApiError('No hay una caja activa para cerrar.', 400);
    }

    const result = await cajaService.cerrar(cashSession.id, countedTotal);
    const closingNotif = createCashClosingNotification(
      cashSession,
      result.diferencia,
      result.montoContado,
      currentUser.name
    );
    setCashSession(null);
    setNotifications((prev) => [
      closingNotif,
      ...prev.map((n) =>
        n.category === 'CAJA_CIERRE' && n.id.startsWith('notif-caja-pendiente')
          ? { ...n, read: true }
          : n
      ),
    ]);
    return result;
  };

  const handleCloseCashClick = async () => {
    if (currentUser?.role !== 'cajero') {
      setIsBlindCountModalOpen(true);
      return;
    }
    if (closeInProgress.current) return;
    closeInProgress.current = true;
    setIsClosingCash(true);
    try {
      setAutomaticCloseReport(await handleCompleteArqueo());
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'No fue posible cerrar la caja.', true);
    } finally {
      closeInProgress.current = false;
      setIsClosingCash(false);
    }
  };

  const handleMarkNotificationRead = useCallback((id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  }, []);

  const handleMarkAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const handleDismissNotification = useCallback((id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  }, []);

  // Mientras verifica sesión activa con el backend
  if (isCheckingSession) {
    return <LoadingState fullScreen message="Verificando sesión activa..." />;
  }

  // Si no está autenticado, renderizar la pantalla de login real
  if (!currentUser) {
    return (
      <LoginView
        onLogin={handleLogin}
        sessionExpiredMessage={sessionExpiredMessage}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#F4F6F9] flex flex-col font-sans text-[#17212F] antialiased selection:bg-[#2563EB] selection:text-white">
      {/* 1. Sidebar & Top Application Header */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={navigateToModule}
        currentUser={currentUser}
        onLogout={handleLogout}
      />

      {/* 2. Main Workspace Content & Footer aligned to Sidebar */}
      <div className="lg:pl-64 flex-1 flex flex-col min-w-0">
        <main className="flex-1">
        {activeTab === 'panel-general' && canAccessTab(currentUser.role, 'panel-general') && (
          <DashboardView
            sales={sales}
            products={products}
            cashSession={cashSession}
            currentUser={currentUser}
            notifications={notifications}
            isLoading={isLoadingMasterData}
            error={masterDataError}
            onRetry={loadMasterData}
            onNavigate={navigateToModule}
            onOpenSalesHistory={() => {
              setOpenSalesHistory(true);
              setActiveTab('reportes-gestion');
            }}
            onViewVoucher={handleViewVoucher}
            onOpenCashClosingModal={() => setIsBlindCountModalOpen(true)}
            onMarkNotificationRead={handleMarkNotificationRead}
            onMarkAllNotificationsRead={handleMarkAllNotificationsRead}
            onDismissNotification={handleDismissNotification}
            onToast={showToast}
          />
        )}

        {activeTab === 'punto-de-venta' && canAccessTab(currentUser.role, 'punto-de-venta') && (
          <PosView
            products={products}
            categories={categories}
            customers={customers}
            currentUser={currentUser}
            isLoading={isLoadingMasterData}
            error={masterDataError}
            onRetry={loadMasterData}
            lastCreatedCustomer={lastCreatedCustomer}
            onOpenNewCustomerModal={() => setIsNewCustomerModalOpen(true)}
            onCreateSale={handleCreateSale}
            onToast={showToast}
          />
        )}

        {activeTab === 'control-de-caja' && canAccessTab(currentUser.role, 'control-de-caja') && (
          <CashRegisterView
            sales={sales}
            products={products}
            cashSession={cashSession}
            currentUser={currentUser}
            isLoading={isLoadingMasterData}
            error={masterDataError}
            onRetry={loadMasterData}
            onOpenCashRegister={handleOpenCashRegister}
            onConfirmPayment={handleConfirmPayment}
            onOpenBlindCountModal={handleCloseCashClick}
            isClosing={isClosingCash}
            onOpenExpense={() => setIsExpenseModalOpen(true)}
            onViewVoucher={handleViewVoucher}
            onToast={showToast}
          />
        )}

        {activeTab === 'catalogo-inventario' && canAccessTab(currentUser.role, 'catalogo-inventario') && (
          <InventoryView
            products={products}
            categories={categories}
            kardexMovements={kardexMovements}
            currentUser={currentUser}
            isLoading={isLoadingMasterData}
            error={masterDataError}
            onRetry={loadMasterData}
            onOpenStockModal={handleOpenStockModal}
            onOpenProductModal={handleOpenProductModal}
            onDeactivateProduct={handleDeactivateProduct}
            onAddStockQuick={(pId, qty, doc, rsn) => handleAddStock(pId, qty, doc, rsn)}
            onToast={showToast}
          />
        )}

        {activeTab === 'graficas-ventas' && canAccessTab(currentUser.role, 'graficas-ventas') && (
          <Suspense fallback={<LoadingState message="Cargando gráficas de ventas…" />}>
            <SalesChartsView sales={sales} isLoading={isLoadingMasterData} error={masterDataError} onRetry={loadMasterData} />
          </Suspense>
        )}

        {activeTab === 'reportes-gestion' && canAccessTab(currentUser.role, 'reportes-gestion') && (
          <ReportsView
            sales={sales}
            startInSalesHistory={openSalesHistory}
            products={products}
            kardexMovements={kardexMovements}
            cashSession={cashSession ?? EMPTY_CLOSED_CASH_SESSION}
            cashMovements={cashMovements}
            currentUser={currentUser}
            onOpenVoidModal={handleOpenVoidModal}
            onViewVoucher={handleViewVoucher}
            onOpenStockModal={handleOpenStockModal}
            onToast={showToast}
          />
        )}
        </main>

        {/* 3. Global Footer */}
        <Footer />
      </div>

      {/* 4. Modals and Drawers */}
      {can(currentUser.role, 'void_sale') && (
        <VoidSaleModal
          sale={activeVoidSale}
          isOpen={isVoidModalOpen}
          onClose={() => setIsVoidModalOpen(false)}
          onConfirmVoid={handleConfirmVoid}
          currentUser={currentUser}
          onToast={showToast}
        />
      )}

      <VoucherModal
        sale={activeVoucherSale}
        isOpen={isVoucherModalOpen}
        onClose={() => setIsVoucherModalOpen(false)}
      />

      {can(currentUser.role, 'adjust_stock') && (
        <StockAdjustmentModal
          products={products}
          selectedProductId={stockModalProductId}
          isOpen={isStockModalOpen}
          onClose={() => setIsStockModalOpen(false)}
          onAddStock={handleAddStock}
          currentUser={currentUser}
          onToast={showToast}
        />
      )}

      {(isBlindCountModalOpen || isExpenseModalOpen) && can(currentUser.role, 'cash_closing') && (
        <BlindCashCountModal
          session={cashSession}
          expenseOnly={isExpenseModalOpen}
          onClose={() => {
            setIsBlindCountModalOpen(false);
            setIsExpenseModalOpen(false);
          }}
          onCompleteArqueo={handleCompleteArqueo}
          onRegisterExpense={async (monto, metodo, motivo) => {
            if (!cashSession) throw new ApiError('No hay una caja activa para registrar la salida.', 400);
            await cajaService.registrarEgreso(cashSession.id, monto, metodo, motivo);
            setCashSession((prev) => {
              if (!prev || prev.id !== cashSession.id) return prev;
              return metodo === 'EFECTIVO'
                ? { ...prev, totalOutflows: prev.totalOutflows + monto }
                : { ...prev, totalSalesBank: prev.totalSalesBank - monto };
            });
          }}
        />
      )}

      {automaticCloseReport && (
        <Modal isOpen title="Informe de cierre de caja" maxWidthClass="max-w-3xl"
          onClose={() => setAutomaticCloseReport(null)}
          footer={<Button onClick={() => setAutomaticCloseReport(null)}>Listo</Button>}>
          <CashCloseReport report={automaticCloseReport} />
        </Modal>
      )}

      {can(currentUser.role, 'adjust_stock') && (
        <ProductFormModal
          isOpen={isProductModalOpen}
          onClose={() => {
            setIsProductModalOpen(false);
            setEditingProduct(null);
          }}
          categories={categories}
          editingProduct={editingProduct}
          onCreateProduct={handleCreateProduct}
          onUpdateProduct={handleUpdateProduct}
        />
      )}

      <NewCustomerModal
        isOpen={isNewCustomerModalOpen}
        onClose={() => setIsNewCustomerModalOpen(false)}
        onSaveCustomer={handleSaveCustomer}
        onToast={showToast}
      />

      {/* 5. Dynamic Toast Notification */}
      {toast.visible && (
        <div
          role={toast.isError ? 'alert' : 'status'}
          className={`fixed bottom-5 right-5 z-50 flex items-center gap-3 px-4 py-3 rounded-lg shadow-lg text-sm font-medium border ${
            toast.isError
              ? 'bg-red-700 text-white border-red-800'
              : 'bg-[#172B4D] text-white border-[#1E3A63]'
          }`}
        >
          {toast.isError ? (
            <AlertTriangle className="w-4 h-4 text-red-200 shrink-0" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
          )}
          <span>{toast.message}</span>
          <button
            type="button"
            onClick={() => setToast((prev) => ({ ...prev, visible: false }))}
            aria-label="Cerrar notificación"
            className="text-slate-300 hover:text-white ml-2 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
