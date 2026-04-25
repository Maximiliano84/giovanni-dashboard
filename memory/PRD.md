# Pizzería Manager - Product Requirements Document

## Original Problem Statement (es-AR)
"quiero una app para llevar el control de mi negocio de pizzas. Quiero que se pueda seleccionar las variedades, que automáticamente se elija el precio, que le pueda colocar la cantidad vendida y así poder hacer los cálculos para cada día, semana y mes. que muestre estadísticas, tendencias, resúmenes, etc. que se puedan cargar ventas y gastos"

## User Choices
- Variedades: empezar vacío, el usuario carga sus propias variedades.
- Precios: un solo precio por variedad (sin tamaños múltiples).
- Moneda: ARS (Pesos Argentinos).
- Autenticación: ninguna (acceso directo).
- Categorías de gasto: el usuario crea las suyas.

## Architecture
- **Backend**: FastAPI + Motor (MongoDB async). Todas las rutas bajo prefijo `/api`.
- **Frontend**: React 19 + React Router + Tailwind + Shadcn UI + Recharts + Sonner toasts.
- **DB Collections**: `varieties`, `expense_categories`, `sales`, `expenses` (UUIDs como id; `_id` excluido en respuestas).

## Implemented (2026-04-25)
- CRUD completo: variedades y categorías de gasto (con propagación de nombre a registros existentes).
- Registro/listado/eliminación de ventas (auto-cálculo de total = precio_unitario × cantidad).
- Registro/listado/eliminación de gastos (categoría + monto + descripción + fecha).
- Filtro por rango de fechas (`start`, `end`) en `/api/sales` y `/api/expenses`.
- Estadísticas: `/api/stats/summary` (hoy/semana/mes/año), `/api/stats/trends?days=N`, `/api/stats/top-varieties`, `/api/stats/expenses-breakdown`.
- Dashboard: tarjetas KPI (ventas/gastos/ganancia/pizzas hoy), resumen por periodo, gráfico de tendencia 30 días (área), top variedades (barras horizontales), gastos por categoría (pie), ventas recientes.
- Páginas Ventas/Gastos con formularios de carga rápida + historial.
- Navegación lateral (desktop) + drawer móvil.
- UI 100% en español (es-AR), formato ARS, tipografía Cabinet Grotesk + Manrope + IBM Plex Mono.
- `data-testid` en kebab-case español en todos los elementos clave.

## Test Status
- `/app/test_reports/iteration_1.json` → 11/11 backend pytest, frontend core flows OK.
- Solo issues menores cosméticos resueltos: typo "operaciónes", `DialogDescription` para a11y.

## Backlog (P1/P2)
- P1: Filtros de fecha visibles en UI de Ventas/Gastos (rango personalizado).
- P1: Exportar a CSV/Excel ventas y gastos del periodo.
- P2: Edición de ventas/gastos (actualmente solo crear/eliminar).
- P2: Modo "turno" (apertura/cierre de caja) y comparación día vs día anterior.
- P2: Comparativas mes vs mes anterior con porcentaje de variación.
- P2: Backups locales (export JSON), multi-sucursal, autenticación opcional.
