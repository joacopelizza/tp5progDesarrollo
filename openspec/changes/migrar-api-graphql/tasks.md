# Tareas

- [ ] **T1 — Contrato y catálogo (CA-1, CA-2, CA-3):** test de esquema y filtros,
  integración con `catalogo.service.ts`, consulta de precio calculado.
- [ ] **T2 — Pedidos (CA-4, CA-5, CA-6):** tests de validación, seguimiento,
  permisos y máquina de estados; adaptar o extender servicios.
- [ ] **T3 — Reseñas y sesión (CA-7, CA-8):** pruebas de sesión, login genérico,
  validación y persistencia.
  - [x] Login exitoso establece cookie y dos fallos distintos muestran el mismo error.
- [ ] **T4 — Administración (CA-9):** tests de rol, cambio propio de rol y lista
  blanca de conexión.
- [ ] **T5 — Cargas de relaciones (CA-10, CA-14):** tests DataLoader y autorización
  por campo.
- [ ] **T6 — Protecciones GraphQL (CA-11, CA-12, CA-13):** integración HTTP para
  producción, alias, profundidad, costo, batching y tamaño.
  - [x] Cada lista limita filas en SQL y valida límites recibidos por variables.
  - [x] Ponderar el costo por cardinalidad de listas y selecciones anidadas.
- [ ] **T7 — Frontend (CA-15, CA-16):** migrar consumidores al cliente único y
  probar la cola de barra.
- [ ] **T8 — Entrega:** migrar funcionales y seguridad, E2E, codegen, Docker,
  documentación de seguridad y comparación REST/GraphQL, bitácora honesta y
  README.
  - [x] Añadir mutaciones de reset/seed sólo al esquema de prueba.

