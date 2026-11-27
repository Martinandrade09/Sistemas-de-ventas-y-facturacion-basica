# Sistema de Gestión de Ventas y Facturación Básica — Reglas del Proyecto

## Contexto y Workspace
- Sistema comercial de ventas y facturación (React 19 + TypeScript + Vite + Tailwind CSS 4 | PHP 8.2 + PDO + MySQL/MariaDB).
- Directorio único autorizado: la raíz del repositorio identificada con `git rev-parse --show-toplevel`. No operar en directorios superiores ni repositorios externos.

## Estrategia Git y Ramas
- Rama activa de desarrollo (Sprint 3): `feature/sprint3-integracion-fullstack`.
- Ramas protegidas: `main`, `Dev`, `Qa` y ramas de sprints anteriores. No modificar directamente.
- Prohibido ejecutar `git add .`, `git commit`, `git push`, `git merge`, `git rebase`, `git reset --hard`, `git clean -fd` o crear PRs sin autorización explícita.
- Operaciones de lectura (`status`, `diff`, `log`, `branch`) permitidas libremente.

## Protección de Respaldos y ECC
- `frontend-aistudio/` y `src-backup-original/` son respaldos históricos excluidos localmente: no modificar, eliminar ni versionar.
- `.agents/` contiene ECC 2.2.3 local (hooks desactivados): conservar disponibles todos los agentes y skills instalados; no desactivarlos, no modificar archivos administrados por ECC ni activar hooks o servidores MCP sin autorización.
- No instalar dependencias ni herramientas globales sin autorización previa.

## Base de Datos Protegida (12 Tablas)
- Esquema aprobado: `roles`, `usuarios`, `clientes`, `categorias`, `productos`, `movimientos_inventario`, `ventas`, `detalle_venta`, `pagos`, `comprobantes`, `cajas`, `movimientos_caja`.
- Prohibido modificar `database/schema.sql`, alterar estructura o ejecutar operaciones destructivas sin autorización.

## Seguridad
- Preservar sesiones PHP con cookies `HttpOnly`, verificación Bcrypt, RBAC en servidor (`ADMINISTRADOR`, `CAJERO`, `VENDEDOR`) y protección CSRF (`X-CSRF-Token`).
- Nunca exponer contraseñas, tokens o archivos `.env` / `.local` en código, respuestas o informes.

## Coordinación Multiagente y Optimización de Cuotas
- Gemini es el modelo principal de desarrollo; Claude y GPT son recursos estratégicos sujetos a disponibilidad.
- No invocar subagentes para lecturas o ediciones simples que pueda resolver el coordinador.
- Usar `flash` o `flash_lite` en `invoke_subagent` para exploración, documentación y revisiones acotadas; reservar modelos avanzados para seguridad, arquitectura y transacciones críticas.
- Limitar a 1–2 especialistas focalizados por bloque con rutas y alcances concretos; reutilizar evidencias previas y no activar `council-multi-model` sin autorización.

## Metodología por Bloques y Criterios de Cierre
- Ejecutar bloques siguiendo las fases: verificación, análisis, planificación, implementación, revisión especializada, pruebas reales, control de calidad e informe consolidado.
- Un bloque solo cierra si compila, pasa pruebas proporcionales al riesgo, mantiene seguridad/BD intactas y presenta informe consolidado para aprobación humana antes de publicar cambios.
