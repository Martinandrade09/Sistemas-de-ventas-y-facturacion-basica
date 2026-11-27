# Backend (`backend/`) — Reglas Contextuales

## Stack y Contratos HTTP
- PHP 8.2+ nativo con PDO (consultas parametrizadas, `ERRMODE_EXCEPTION`, `EMULATE_PREPARES = false`).
- API REST con respuestas JSON uniformes (`success`, `message`, `data` / `error`) y códigos HTTP coherentes (`200`, `201`, `400`, `401`, `403`, `404`, `422`, `500`).
- Verificar endpoints existentes antes de crear o modificar contratos.

## Autenticación, RBAC y Seguridad
- Exigir `Auth::requireAuth()` y `Auth::requireRole([...])` en todo controlador protegido.
- Nunca confiar en `id_usuario`, `id_vendedor`, `id_cajero` ni roles enviados desde el cliente; inyectar identidad desde `Auth::id()` y `Auth::role()`.
- Mantener cookies de sesión `HttpOnly`, `SameSite=Lax`, validación CSRF y CORS compatible con `credentials: 'include'` (sin origen `*`).
- No exponer trazas técnicas, rutas internas ni credenciales en respuestas JSON.

## Reglas de Negocio, Transacciones y Pruebas
- Toda operación compuesta (crear/pagar/anular venta, ajuste de inventario/Kardex, apertura/cierre de caja) debe ejecutarse en transacciones ACID con `rollback` ante fallos.
- Validar entradas, stock disponible, montos y estados en el servidor.
- Verificar cambios con sintaxis PHP (`php -l`) y pruebas de integración reales (`backend/tests/`), apoyándose en `api-design` y `php-security`.
