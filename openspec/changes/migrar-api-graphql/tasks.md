# Tareas y estado comprobable

Este es un change OpenSpec único que agrupa los criterios CA-1 a CA-16. La
consigna pide una especificación por funcionalidad; dividirlo después de haber
implementado el cambio no demostraría que cada spec fue aprobada antes del
código. Esa trazabilidad fina queda pendiente y se informa sin reconstruirla
como si hubiera ocurrido.

- [ ] **T1 — Contrato y catálogo (CA-1, CA-2, CA-3):** Apollo/SDL, endpoint
  único, filtros parametrizados y producto ausente están cubiertos. Falta una
  prueba GraphQL que conecte el precio consultado con `calcularPrecio()` del
  servicio, sin mockear el precio. Evidencia parcial:
  `tests/graphql.catalogo.test.ts`, `tests/graphql.http.test.ts`,
  `tests/graphql.seguridad-http.test.ts`.
- [ ] **T2 — Pedidos (CA-4, CA-5, CA-6):** resolver-level cubre crear,
  producto inexistente, seguimiento anónimo, pedido inexistente y transición
  inválida; Playwright recorre el flujo hasta `LISTO`. Falta probar la
  persistencia contra una base de integración dentro de `npm test`.
- [ ] **T3 — Reseñas y sesión (CA-7, CA-8):** resolver-level cubre crear,
  lectura, texto literal, autor de sesión y rechazo de texto vacío; login,
  cookie y error genérico también están probados. Falta persistencia de reseña
  contra una base de integración dentro de `npm test`.
- [ ] **T4 — Administración (CA-9):** autorización y validaciones de rol/host
  probadas. Falta completar casos felices y errores de cada operación admin.
- [x] **T5 — Relaciones (CA-10, CA-14):** DataLoader medido para 20 pedidos y
  autorización de `Mesa.pedidos` por campo; ver
  `tests/graphql.n-plus-1.test.ts` y `tests/graphql.campo-sensible.test.ts`.
- [x] **T6 — Protecciones GraphQL (CA-11, CA-12, CA-13):** introspección,
  sugerencias, alias, profundidad, costo, batching, tamaño y paginación tienen
  cobertura en `npm run test:seguridad`.
- [x] **T7 — Frontend (CA-15, CA-16):** cliente GraphQL compartido, sitio, panel
  y barra; ambos recorridos de Playwright pasaron con Docker.
- [ ] **T8 — Entrega:** README, seguridad y comparación están redactados. Faltan
  migrar las suites funcionales REST heredadas, completar la especificación
  separada por funcionalidad, observaciones manuales 25–32, medición DevTools,
  exportar sesiones reales y grabar el video requerido.

## Evidencia E2E

`npm run test:e2e`: 2 recorridos aprobados (cliente crea un pedido; barista lo
avanza hasta `LISTO`). El Compose E2E usa `10.90.0.0/24` y `APP_PORT=8081` para
no colisionar con la red y el puerto del entorno normal.

## TDD

La rama conserva commits `spec` → `test (rojo)` → `feat (verde)` para varias
funcionalidades y límites de seguridad. No se cambia un test funcional para
ocultar un defecto; si se corrige una expectativa o sincronización de test, se
explicita primero en la especificación y se registra en un commit separado.
