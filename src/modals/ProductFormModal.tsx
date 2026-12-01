import React, { useEffect, useState } from 'react';
import { CategoryRecord, Product } from '../types';
import {
  ProductCreatePayload,
  ProductUpdatePayload,
} from '../services/api/productService';
import { ApiError } from '../services/api/httpClient';
import { Alert, Button, Input, Modal } from '../components/ui';

interface ProductFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  categories: CategoryRecord[];
  editingProduct: Product | null;
  onCreateProduct: (payload: ProductCreatePayload) => Promise<void>;
  onUpdateProduct: (id: number, payload: ProductUpdatePayload) => Promise<void>;
}

export const ProductFormModal: React.FC<ProductFormModalProps> = ({
  isOpen,
  onClose,
  categories,
  editingProduct,
  onCreateProduct,
  onUpdateProduct,
}) => {
  const [codigo, setCodigo] = useState('');
  const [nombre, setNombre] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [idCategoria, setIdCategoria] = useState<number>(0);
  const [precioVenta, setPrecioVenta] = useState('');
  const [stockActual, setStockActual] = useState('0');
  const [stockMinimo, setStockMinimo] = useState('0');
  const [estado, setEstado] = useState<'ACTIVO' | 'INACTIVO'>('ACTIVO');
  const [errorMessage, setErrorMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setErrorMessage('');
    if (editingProduct) {
      setCodigo(editingProduct.code);
      setNombre(editingProduct.name);
      setDescripcion(editingProduct.description || '');
      setIdCategoria(editingProduct.categoryId || categories[0]?.id || 0);
      setPrecioVenta(String(editingProduct.salePrice));
      setStockActual(String(editingProduct.currentStock));
      setStockMinimo(String(editingProduct.minStock));
      setEstado(editingProduct.status === 'Inactivo' ? 'INACTIVO' : 'ACTIVO');
    } else {
      setCodigo('');
      setNombre('');
      setDescripcion('');
      setIdCategoria(categories[0]?.id || 0);
      setPrecioVenta('');
      setStockActual('0');
      setStockMinimo('2');
      setEstado('ACTIVO');
    }
  }, [isOpen, editingProduct, categories]);

  if (!isOpen) return null;

  const isEditMode = editingProduct !== null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    const cleanCode = codigo.trim();
    const cleanName = nombre.trim();
    const parsedPrice = Number(precioVenta);
    const parsedMinStock = Number(stockMinimo);
    const parsedInitialStock = Number(stockActual);

    if (!cleanCode || !cleanName || !idCategoria) {
      setErrorMessage('Código, nombre y categoría son obligatorios.');
      return;
    }

    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      setErrorMessage('El precio de venta debe ser un valor mayor a cero.');
      return;
    }

    if (!Number.isInteger(parsedMinStock) || parsedMinStock < 0) {
      setErrorMessage('El stock mínimo debe ser un entero mayor o igual a cero.');
      return;
    }

    if (!isEditMode && (!Number.isInteger(parsedInitialStock) || parsedInitialStock < 0)) {
      setErrorMessage('El stock inicial debe ser un entero mayor o igual a cero.');
      return;
    }

    setErrorMessage('');
    setIsSubmitting(true);
    try {
      const basePayload: ProductUpdatePayload = {
        codigo: cleanCode,
        nombre: cleanName,
        descripcion: descripcion.trim() || null,
        id_categoria: idCategoria,
        precio_venta: parsedPrice,
        stock_minimo: parsedMinStock,
        estado,
      };

      if (isEditMode && editingProduct) {
        await onUpdateProduct(editingProduct.id, basePayload);
      } else {
        await onCreateProduct({
          ...basePayload,
          stock_actual: parsedInitialStock,
        });
      }
      onClose();
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMessage(err.message);
      } else if (err instanceof Error) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('No fue posible guardar el producto.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditMode ? 'Editar Producto' : 'Registrar Nuevo Producto'}
      subtitle={
        isEditMode
          ? `Referencia ${editingProduct?.code} · Catálogo del servidor`
          : 'Creación de artículo en catálogo comercial'
      }
      maxWidthClass="max-w-xl"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
            Cancelar
          </Button>
          <Button
            type="submit"
            form="product-form"
            variant="primary"
            isLoading={isSubmitting}
          >
            {isEditMode ? 'Guardar cambios' : 'Registrar producto'}
          </Button>
        </>
      }
    >
      <form id="product-form" onSubmit={handleSubmit} className="space-y-4" noValidate>
        {errorMessage && <Alert variant="error">{errorMessage}</Alert>}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Código / SKU"
            value={codigo}
            onChange={(e) => setCodigo(e.target.value)}
            placeholder="Ej. PC-004"
            required
            disabled={isSubmitting}
          />

          <div className="space-y-1.5">
            <label htmlFor="product-category" className="block text-sm font-medium text-[#17212F]">
              Categoría <span className="text-red-600">*</span>
            </label>
            <select
              id="product-category"
              value={idCategoria}
              onChange={(e) => setIdCategoria(Number(e.target.value))}
              disabled={isSubmitting || categories.length === 0}
              className="w-full h-10 bg-white text-[#17212F] text-sm rounded-md border border-slate-300 px-3 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
            >
              {categories.length === 0 ? (
                <option value={0}>Sin categorías disponibles</option>
              ) : (
                categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))
              )}
            </select>
          </div>
        </div>

        <Input
          label="Nombre del producto"
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          placeholder="Ej. Monitor LED 24 pulgadas Full HD"
          required
          disabled={isSubmitting}
        />

        <div className="space-y-1.5">
          <label htmlFor="product-description" className="block text-sm font-medium text-[#17212F]">
            Descripción
          </label>
          <textarea
            id="product-description"
            rows={2}
            value={descripcion}
            onChange={(e) => setDescripcion(e.target.value)}
            disabled={isSubmitting}
            placeholder="Especificaciones técnicas o detalles comerciales (opcional)"
            className="w-full bg-white text-[#17212F] placeholder-[#94A3B8] text-sm rounded-md border border-slate-300 p-2.5 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Input
            label="Precio venta (COP)"
            type="number"
            min="1"
            step="any"
            value={precioVenta}
            onChange={(e) => setPrecioVenta(e.target.value)}
            placeholder="Ej. 450000"
            required
            disabled={isSubmitting}
          />

          <Input
            label="Stock mínimo"
            type="number"
            min="0"
            step="1"
            value={stockMinimo}
            onChange={(e) => setStockMinimo(e.target.value)}
            disabled={isSubmitting}
          />

          {isEditMode ? (
            <div className="space-y-1.5">
              <label htmlFor="product-status" className="block text-sm font-medium text-[#17212F]">
                Estado
              </label>
              <select
                id="product-status"
                value={estado}
                onChange={(e) => setEstado(e.target.value as 'ACTIVO' | 'INACTIVO')}
                disabled={isSubmitting}
                className="w-full h-10 bg-white text-[#17212F] text-sm rounded-md border border-slate-300 px-3 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
              >
                <option value="ACTIVO">ACTIVO</option>
                <option value="INACTIVO">INACTIVO</option>
              </select>
            </div>
          ) : (
            <Input
              label="Stock inicial"
              type="number"
              min="0"
              step="1"
              value={stockActual}
              onChange={(e) => setStockActual(e.target.value)}
              helperText="Genera entrada en Kardex"
              disabled={isSubmitting}
            />
          )}
        </div>
      </form>
    </Modal>
  );
};
