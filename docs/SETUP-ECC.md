# Configuración del Entorno Multiagente (ECC 2.2.3 + Antigravity)

Guía para configurar e incorporar nuevos integrantes al entorno de ingeniería asistida por agentes del **Sistema de Gestión de Ventas y Facturación Básica**.

---

## 1. Requisitos Previos

- **Node.js** >= 20 (probado con v22.19.0) y **npm** >= 10
- **XAMPP** (Apache en puerto `3008`, MySQL/MariaDB en puerto `3308`, PHP `8.2+`)
- **Git**
- **Google Antigravity**

---

## 2. Instalación Inicial de ECC 2.2.3 (Sin Hooks)

Verificar primero que la ubicación actual corresponde a la raíz del repositorio clonado:

```powershell
git rev-parse --show-toplevel
git branch --show-current
```

Desde esa raíz, ejecutar:

```powershell
npx ecc-universal@2.2.3 install --profile minimal --target antigravity --no-hooks
```

Esto genera la carpeta local `.agents/` con los 6 módulos base (68 agentes, 48 skills iniciales, reglas por lenguaje y workflows), manteniendo **desactivados los hooks automáticos**.

---

## 3. Instalación Selectiva de las 10 Habilidades Adicionales

Para incorporar las 10 habilidades específicas del stack (React 19, Vite, UI/UX, accesibilidad, REST, MySQL y auditoría de configuración) sin instalar módulos masivos de tecnologías ajenas:

```powershell
# 1. Vista previa (sin modificar archivos)
npx ecc-universal@2.2.3 install --profile minimal --skills frontend-design-direction,design-system,frontend-a11y,react-patterns,react-performance,react-testing,vite-patterns,api-design,mysql-patterns,security-scan --target antigravity --no-hooks --dry-run

# 2. Instalación efectiva
npx ecc-universal@2.2.3 install --profile minimal --skills frontend-design-direction,design-system,frontend-a11y,react-patterns,react-performance,react-testing,vite-patterns,api-design,mysql-patterns,security-scan --target antigravity --no-hooks
```

---

## 4. Exclusiones Locales de Git

Para mantener `.agents/` y los respaldos locales fuera del repositorio compartido sin alterar `.gitignore`, verificar o agregar en `.git/info/exclude`:

```text
/frontend-aistudio/
/src-backup-original/
/.agents/
```

Comprobar con:

```powershell
git check-ignore -v .agents/
git status --short
```

---

## 5. Verificación de Agentes, Skills y Hooks

Confirmar que:
- `.agents/agents/` contiene los 68 especialistas.
- `.agents/skills/` contiene las 48 habilidades base, las 10 adicionales y las 2 guías propias del proyecto (`sprint3-block-workflow`, `ui-ux-module-audit`) — total: 60 skills.
- En `.agents/ecc-install-state.json`, `"hookConsent": "declined"` y no existe `hooks.json`.

### 5.1 Reproducción de las Skills Propias del Proyecto

Como `.agents/` está excluida localmente en `.git/info/exclude`, el instalador de ECC no crea las 2 skills propias del proyecto. Para reproducirlas tras clonar e instalar ECC, crear ambos archivos manualmente desde la raíz del repositorio:

1. **`.agents/skills/sprint3-block-workflow/SKILL.md`**:

```markdown
---
name: sprint3-block-workflow
description: >-
  Guía operativa del proyecto para ejecutar bloques del Sprint 3 (planificación,
  integración frontend-backend, pruebas de integración y preparación de entrega),
  reutilizando skills de ECC sin duplicar reglas.
---

# Flujo Operativo por Bloques — Sprint 3

## Cuándo usar
Activar al iniciar o cerrar cualquiera de los bloques del Sprint 3 (`B01` a `B07`) sobre `feature/sprint3-integracion-fullstack`.

## Procedimiento
1. **Verificación inicial (solo lectura):** ejecutar `git status --short`, `git branch --show-current` y `git log -1 --oneline`.
2. **Análisis y Planificación:** leer contratos reales (`backend/api/`, `backend/controllers/`) y componentes en `src/`. Delegar acotadamente a `planner` o `code-explorer` (usando `flash` para exploración) si se requiere.
3. **Integración Frontend ↔ Backend:** asegurar `credentials: 'include'`, `X-CSRF-Token` en mutaciones, manejo de `401`/`403` y adaptadores `snake_case` ↔ `camelCase`. Consultar `api-design`, `react-patterns` y `mysql-patterns`.
4. **Revisión y Pruebas:** invocar 1–2 revisores ECC focalizados indicando archivos exactos; ejecutar `npm run build`, `php -l` y `backend/tests/`; reutilizar `verification-loop`.
5. **Entrega y Preparación Git:** seguir `git-workflow` para proponer Conventional Commits y archivos candidatos sin ejecutar `git add`, `commit`, `push` ni `merge` sin autorización.
```

2. **`.agents/skills/ui-ux-module-audit/SKILL.md`**:

```markdown
---
name: ui-ux-module-audit
description: >-
  Auditoría UI/UX focalizada por módulo del Sistema de Ventas y Facturación
  (Login, Dashboard, POS, Inventario, Caja, Reportes) reutilizando las skills
  frontend-design-direction, design-system, frontend-a11y y browser-qa.
---

# Auditoría UI/UX por Módulo

## Cuándo usar
Activar en el Bloque 05 o al revisar mejoras visuales y de accesibilidad en `src/views/`, `src/components/` y `src/modals/`.

## Criterios por Módulo
- **Login:** claridad de errores HTTP, estado de carga, accesibilidad de formulario (`label`, `aria-*`).
- **Dashboard:** jerarquía visual, KPIs respaldados por datos reales, gráficos legibles.
- **Punto de Venta (POS):** búsqueda rápida, carrito claro, prevención de doble envío, totales y flujo de pago/comprobante sin fricción.
- **Inventario:** tablas legibles, filtros, alertas de stock mínimo y trazabilidad sin mutar reglas de negocio.
- **Caja:** apertura, cierre/arqueo ciego y movimientos con confirmaciones claras.
- **Reportes:** filtros reales y exportaciones compatibles con datos del backend.

## Ejecución
1. Aplicar `frontend-design-direction`, `design-system` y `frontend-a11y`.
2. Verificar responsive, estados vacíos/error y contraste WCAG 2.2 AA con `a11y-architect` o `react-reviewer`.
3. Usar `browser-qa` para validación visual en navegador vivo cuando aplique.
4. No eliminar funcionalidades ni usar datos simulados como resultados reales.
```

---

## 6. Reglas Persistentes (`GEMINI.md`)

El repositorio versiona 4 archivos jerárquicos reconocidos nativamente por Antigravity:
- `GEMINI.md`: reglas generales del proyecto, Git, seguridad, BD de 12 tablas y coordinación.
- `src/GEMINI.md`: estándares de React, TypeScript, Vite, Tailwind, UI/UX y consumo seguro de API.
- `backend/GEMINI.md`: estándares PHP, PDO, sesiones, RBAC, CSRF y transacciones ACID.
- `database/GEMINI.md`: protección estricta del esquema MySQL aprobado.

---

## 7. Metodología Multiagente y Optimización de Cuotas

- **Modelo principal:** Gemini para desarrollo cotidiano.
- **Recursos estratégicos:** Claude y GPT (sujetos a disponibilidad) para decisiones críticas de arquitectura o seguridad.
- **Uso eficiente:**
  - Resolver lecturas o ediciones simples directamente en el coordinador sin lanzar subagentes.
  - Usar `flash` / `flash_lite` en `invoke_subagent` para exploración, documentación y revisiones acotadas.
  - Invocar 1–2 revisores focalizados por bloque con rutas y rangos de líneas específicos.
  - No desactivar agentes ni modificar sus archivos administrados por ECC; optimizar su invocación.
  - No activar `council-multi-model` ni adaptadores externos sin autorización.

---

## 8. Protección de Credenciales y Entorno

- Copiar `.env.example` a `.env` (y `backend/.env.example` a `backend/.env`) localmente con las credenciales de desarrollo.
- **Nunca** versionar `.env`, `.test_credentials.local`, archivos `*.local*` ni incluir contraseñas en código o informes.
- Mantener la base de datos `sistema_ventas` intacta; usar `sistema_ventas_test` o datos controlados para pruebas de escritura.

---

## 9. Limitaciones Conocidas

- **Workflows `.md` de ECC:** Antigravity no los ejecuta como comandos slash nativos; se utilizan como guías de procedimiento o mediante skills (`SKILL.md`).
- **Compatibilidad entre herramientas:** `GEMINI.md` es nativo de Antigravity; si un integrante utiliza otro agente compatible con `AGENTS.md`, deberá considerar su equivalencia.
- **Hooks:** Permanecen desactivados intencionalmente; las validaciones de calidad se ejecutan bajo demanda mediante `npm run build`, `php -l` y la suite en `backend/tests/`.
