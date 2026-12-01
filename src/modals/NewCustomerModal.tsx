import React, { useEffect, useState } from 'react';
import { Customer } from '../types';
import { CustomerCreatePayload } from '../services/api/customerService';
import { ApiError } from '../services/api/httpClient';
import { Alert, Button, Input, Modal } from '../components/ui';

interface NewCustomerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaveCustomer: (payload: CustomerCreatePayload) => Promise<Customer>;
  onCustomerCreated?: (customer: Customer) => void;
  onToast: (msg: string, isError?: boolean) => void;
}

export const NewCustomerModal: React.FC<NewCustomerModalProps> = ({
  isOpen,
  onClose,
  onSaveCustomer,
  onCustomerCreated,
  onToast,
}) => {
  const [identificacion, setIdentificacion] = useState('');
  const [nombres, setNombres] = useState('');
  const [apellidos, setApellidos] = useState('');
  const [telefono, setTelefono] = useState('');
  const [correo, setCorreo] = useState('');
  const [direccion, setDireccion] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setIdentificacion('');
    setNombres('');
    setApellidos('');
    setTelefono('');
    setCorreo('');
    setDireccion('');
    setErrorMessage('');
    setIsSubmitting(false);
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    const cleanId = identificacion.trim();
    const cleanFirst = nombres.trim();
    const cleanLast = apellidos.trim();
    const cleanPhone = telefono.trim();
    const cleanEmail = correo.trim();
    const cleanAddress = direccion.trim();

    if (!cleanId || !cleanFirst || !cleanLast || !cleanPhone) {
      setErrorMessage(
        'Identificación, nombres, apellidos y teléfono son campos obligatorios.'
      );
      return;
    }

    if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrorMessage('Ingresa un correo electrónico válido.');
      return;
    }

    setErrorMessage('');
    setIsSubmitting(true);

    try {
      const created = await onSaveCustomer({
        identificacion: cleanId,
        nombres: cleanFirst,
        apellidos: cleanLast,
        telefono: cleanPhone,
        correo: cleanEmail || null,
        direccion: cleanAddress || null,
      });

      onCustomerCreated?.(created);
      onToast(`Cliente "${created.name}" registrado con éxito.`, false);
      onClose();
    } catch (err) {
      const message =
        err instanceof ApiError
          ? err.message
          : err instanceof Error
          ? err.message
          : 'No fue posible registrar el cliente.';
      setErrorMessage(message);
      onToast(message, true);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Registrar Nuevo Cliente"
      subtitle="Registro real en directorio de clientes del sistema"
      maxWidthClass="max-w-lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
            Cancelar
          </Button>
          <Button
            type="submit"
            form="new-customer-form"
            variant="primary"
            isLoading={isSubmitting}
          >
            Guardar y seleccionar cliente
          </Button>
        </>
      }
    >
      <form id="new-customer-form" onSubmit={handleSubmit} className="space-y-4" noValidate>
        {errorMessage && <Alert variant="error">{errorMessage}</Alert>}

        <Input
          label="Número de identificación"
          value={identificacion}
          onChange={(e) => setIdentificacion(e.target.value)}
          placeholder="Ej. 1098234567 o NIT"
          required
          disabled={isSubmitting}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Nombres"
            value={nombres}
            onChange={(e) => setNombres(e.target.value)}
            placeholder="Ej. Mariana"
            required
            disabled={isSubmitting}
          />

          <Input
            label="Apellidos"
            value={apellidos}
            onChange={(e) => setApellidos(e.target.value)}
            placeholder="Ej. López Restrepo"
            required
            disabled={isSubmitting}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Teléfono"
            value={telefono}
            onChange={(e) => setTelefono(e.target.value)}
            placeholder="Ej. 3124890211"
            required
            disabled={isSubmitting}
          />

          <Input
            label="Correo electrónico"
            type="email"
            value={correo}
            onChange={(e) => setCorreo(e.target.value)}
            placeholder="Opcional"
            disabled={isSubmitting}
          />
        </div>

        <Input
          label="Dirección"
          value={direccion}
          onChange={(e) => setDireccion(e.target.value)}
          placeholder="Opcional"
          disabled={isSubmitting}
        />
      </form>
    </Modal>
  );
};
