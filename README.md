# TechPOS Comercial

Sistema de ventas y facturación para gestionar el punto de venta, la caja y el inventario. Usa React y TypeScript en la interfaz, una API PHP y una base de datos MySQL.

[Abrir TechPOS](https://techpos-production.up.railway.app)

## Funciones y roles

| Rol | Acceso |
| --- | --- |
| Administrador | Panel general, punto de venta, control de caja, inventario, reportes y gráficas de ventas. |
| Cajero | Panel general, punto de venta y control de caja. Puede cerrar su turno y generar el informe de cierre. |

El informe de cierre resume las ventas del turno por medio de pago, el efectivo esperado y los egresos registrados con su motivo.

## Código y documentación

`main` contiene la versión consolidada del proyecto. `Dev` y `Qa` conservan el historial de desarrollo y pruebas.

- [`src/`](src/) contiene la interfaz web.
- [`backend/`](backend/) contiene la API PHP y la [guía para el entorno local](backend/README.md).
- [`database/schema.sql`](database/schema.sql) define el esquema MySQL.
- [Guía de despliegue en Railway](docs/DESPLIEGUE.md).

Para verificar la interfaz sin conectarse a la base de datos, ejecuta `npm ci`, `npm run lint` y `npm run build` desde la raíz del repositorio.
