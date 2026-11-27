# Frontend (`src/`) — Reglas Contextuales

## Stack y Arquitectura
- React 19, TypeScript, Vite y Tailwind CSS 4 sobre `src/`.
- Separar presentación (`views/`, `components/`, `modals/`) de lógica HTTP/adaptadores (`services/`) y tipado estricto (evitar `any` injustificado).
- No incorporar librerías externas sin autorización.

## Integración API y Seguridad Cliente
- Centralizar peticiones HTTP usando `VITE_API_BASE_URL` cuando corresponda.
- Enviar siempre `credentials: 'include'` para cookies de sesión PHP y adjuntar `X-CSRF-Token` en peticiones mutativas (`POST`, `PUT`, `DELETE`).
- Aplicar adaptadores `snake_case` ↔ `camelCase` según contratos reales del backend sin inventar endpoints ni campos.
- No almacenar credenciales ni tokens de sesión en `localStorage`.
- Gestionar estados de carga, errores HTTP, prevención de doble envío y expiración de sesión (`401` → volver a login).
- **Prohibido presentar datos simulados como reales** en flujos ya integrados con la API.

## Validaciones y Pruebas
- Validar campos obligatorios, formatos, cantidades, precios, stock y permisos en UI (recordando que la validación definitiva reside en el backend).
- Verificar compilación (`npm run build`), TypeScript y flujos de usuario; apoyarse en `react-patterns`, `react-performance`, `react-testing` y `vite-patterns`.

## Diseño UI/UX y Accesibilidad
- Conservar coherencia visual; no eliminar funcionalidades ni rediseñar módulos completos sin autorización.
- Apuntar a WCAG 2.2 AA (etiquetas, contraste, navegación por teclado, foco en modales) usando `frontend-a11y`, `frontend-design-direction` y `design-system`.
