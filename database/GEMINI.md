# Base de Datos (`database/`) — Protección Estricta

## Esquema Aprobado (12 Tablas)
- Tablas únicas aprobadas: `roles`, `usuarios`, `clientes`, `categorias`, `productos`, `movimientos_inventario`, `ventas`, `detalle_venta`, `pagos`, `comprobantes`, `cajas`, `movimientos_caja`.
- Prohibido modificar `database/schema.sql`, crear/eliminar tablas, alterar columnas, claves, restricciones `CHECK`/`UNIQUE`, índices o triggers sin autorización explícita.

## Integridad, Transacciones y Concurrencia
- Respetar llaves foráneas, restricciones `UNSIGNED`/`CHECK` y consistencia transaccional InnoDB.
- Garantizar consistencia entre `productos.stock_actual` y `movimientos_inventario` (Kardex), así como entre `ventas`, `pagos`, `comprobantes` y `movimientos_caja`.
- Prevenir condiciones de carrera, doble descuento de inventario o pagos duplicados mediante transacciones y bloqueos adecuados en backend.

## Datos y Pruebas
- Prohibido ejecutar operaciones destructivas (`DROP`, `TRUNCATE`, `DELETE` masivo) sobre `sistema_ventas`.
- Las pruebas de escritura deben ejecutarse únicamente sobre `sistema_ventas_test` o datos controlados autorizados.
- Consultar `mysql-patterns` para optimización de consultas sin alterar el esquema.
