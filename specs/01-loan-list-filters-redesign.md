# SPEC 01 — Rediseño de filtros y navegación del listado de préstamos

> **Estado:** Implementado
> **Depende de:** —
> **Fecha:** 2026-07-05
> **Objetivo:** Mostrar por defecto solo los préstamos activos, reemplazar el filtro de estado por píldoras de un clic y permitir abrir el detalle pulsando cualquier parte de la fila.

---

## Alcance

**Dentro:**

- Cambiar el filtro por defecto del listado para que muestre **solo préstamos con estado `ACTIVE`** al cargar la página.
- Reemplazar el `Select` de estado por **píldoras segmentadas** de un clic: `Activos`, `Todos`, `Cerrados`, `En mora`, `Cancelados`, `Refinanciados`.
- Hacer que el **clic en cualquier parte de la fila** navegue a `/loans/{id}`, con soporte de teclado (Enter/Space) y estilo de fila interactiva (cursor + hover).
- Excluir del clic de navegación el **switch de notificaciones** y el **botón de eliminar** (mantienen su acción propia).
- Mantener el **botón de ojo** en la columna de acciones.

**Fuera de alcance (para futuras specs):**

- Rediseño del filtro de plazo (Corto/Largo): se mantiene el `Select` actual sin cambios.
- Persistencia de filtros en URL o entre recargas: al recargar vuelve a "Activos" (solo estado local).
- Cambios en el buscador de texto, en las tarjetas de estadísticas (`StatCard`) o en el filtrado del lado del servidor.
- Paginación o carga incremental del listado.

---

## Modelo de datos

Esta feature **no introduce nuevas estructuras de datos**. Reutiliza el tipo `LoanRow` y `LoanStatus` existentes (`types/db.ts`). Los cambios son de UI y de estado local del componente `components/loans/loans-client.tsx`:

- El valor inicial de `statusFilter` pasa de `"ALL"` a `"ACTIVE"`.
- La constante de opciones de píldoras se deriva de `LOAN_STATUS_OPTIONS` (ya existente en `lib/format.ts`) más una opción sintética `"ALL"` → "Todos".

---

## Plan de implementación

1. **Filtro por defecto en Activos.** En `components/loans/loans-client.tsx`, cambiar el estado inicial `useState<string>("ALL")` de `statusFilter` a `"ACTIVE"`. Prueba manual: cargar `/loans` y ver que solo aparecen préstamos activos.

2. **Componente de píldoras de estado.** Reemplazar el `Select` de estado por un grupo de botones segmentados (`Activos · Todos · Cerrados · En mora · Cancelados · Refinanciados`), derivando las opciones de `LOAN_STATUS_OPTIONS` + la opción `"ALL"`. La píldora activa se resalta; al pulsar una, actualiza `statusFilter`. Prueba manual: pulsar cada píldora filtra la tabla al instante.

3. **Responsive de la barra de píldoras.** Asegurar que las 6 píldoras se ajusten en móvil (scroll horizontal o wrap) sin romper el layout junto al buscador y al `Select` de plazo. Prueba manual: en ancho móvil las píldoras siguen accesibles.

4. **Fila navegable.** Añadir a cada `TableRow` navegación a `/loans/{l.id}` mediante `onClick` (usando `router.push`), con `role="link"`, `tabIndex={0}`, manejo de `Enter`/`Space`, y clases de `cursor-pointer` + hover. Prueba manual: clic en una celda de datos abre el detalle.

5. **Excluir controles interactivos del clic.** En el switch de notificaciones y en el botón de eliminar (y su celda contenedora), detener la propagación del evento (`stopPropagation`) para que no disparen la navegación. Prueba manual: pulsar el switch alterna notificaciones sin navegar; pulsar eliminar abre el diálogo sin navegar; el botón de ojo sigue funcionando.

---

## Criterios de aceptación

- [ ] Al entrar a `/loans` sin tocar nada, la tabla muestra únicamente préstamos con estado `ACTIVE`.
- [ ] La barra de filtros muestra 6 píldoras: `Activos`, `Todos`, `Cerrados`, `En mora`, `Cancelados`, `Refinanciados`.
- [ ] La píldora activa se distingue visualmente de las demás.
- [ ] Al pulsar la píldora `Todos` se listan préstamos de todos los estados.
- [ ] Al pulsar una píldora de estado concreto, la tabla se filtra a ese estado sin recargar la página.
- [ ] En ancho de móvil las 6 píldoras siguen siendo accesibles (sin desbordar el layout).
- [ ] Hacer clic en una celda de datos de una fila navega a `/loans/{id}`.
- [ ] La fila muestra `cursor-pointer` y un estado hover que indica que es clicable.
- [ ] Con foco en la fila, pulsar Enter navega a `/loans/{id}`.
- [ ] Pulsar el switch de notificaciones alterna su valor y **no** navega al detalle.
- [ ] Pulsar el botón de eliminar abre el diálogo de confirmación y **no** navega al detalle.
- [ ] El botón de ojo sigue presente y navega al detalle.
- [ ] Al recargar la página, el filtro vuelve a `Activos`.

---

## Decisiones

- **Sí:** filtro por defecto en `ACTIVE`. Es el caso de uso más frecuente; evita ruido de préstamos cerrados/cancelados al abrir.
- **Sí:** píldoras segmentadas para el estado. Un clic en vez de abrir un dropdown; más rápido y visible.
- **No:** píldoras + dropdown híbrido. Se descartó porque con solo 5 estados caben las 6 píldoras sin saturar.
- **Sí:** mantener el `Select` de plazo tal cual. No estaba en el problema a resolver; evita ampliar el alcance.
- **No:** rediseñar el plazo con el mismo patrón de píldoras. Consistencia visual deseable, pero se difiere a otra spec.
- **Sí:** navegación por clic en toda la fila, excluyendo switch y botón eliminar con `stopPropagation`. Amplía el área de acción sin romper los controles.
- **Sí:** mantener el botón de ojo. Refuerzo visual de la acción y accesibilidad; su coste es mínimo.
- **No:** persistir filtros en URL o entre recargas. Simplicidad; al recargar vuelve a `Activos`. Se difiere a otra spec si hace falta compartir vistas.

---

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| Controles anidados (switch, eliminar, ojo) disparan la navegación de la fila por burbujeo del evento. | `stopPropagation` en el `onClick` de esos controles y de su celda contenedora; criterio de aceptación explícito para cada uno. |
| HTML inválido / warning de hidratación si se anida un `<a>` (botón de ojo con `Link`) dentro de una fila con `role="link"`. | La fila navega vía `router.push` con `role="link"`/`tabIndex`, no con un `<a>` que envuelva la fila; se evita anidar enlaces. |
| El clic en fila degrada la accesibilidad de teclado si solo se usa `onClick`. | Añadir `tabIndex={0}` y manejo de `Enter`/`Space` en la fila. |

---

## Lo que **no** está en esta spec

- Rediseño del filtro de plazo (Corto/Largo).
- Persistencia de filtros en URL o entre recargas.
- Cambios en el buscador de texto, las tarjetas de estadísticas o el filtrado en servidor.
- Paginación o carga incremental.

Cada uno de esos, si se aborda, va en su propia spec.
