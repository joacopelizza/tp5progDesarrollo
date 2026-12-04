# Reglas para asistentes de IA

## Contexto

Este repositorio migra Cafetería Origen del TP4 (Express, TypeScript estricto,
PostgreSQL y servicios de dominio) a Apollo Server 4 y GraphQL 16. Los servicios
existentes conservan la lógica de negocio. La API pública usa `POST /graphql`;
se mantienen `GET /api/salud` y `POST /api/admin/imagenes`.

## Forma de trabajo

- Elegir OpenSpec como herramienta SDD para todo el TP. Antes de implementar
  una funcionalidad, completar y revisar su propuesta, diseño y tareas.
- Aplicar TDD por criterio de aceptación: escribir el test nombrado `CA-N`,
  ejecutarlo y registrar el rojo antes de implementar; implementar para dejarlo
  verde y refactorizar después si hace falta.
- No modificar ni borrar tests para hacer pasar la implementación. Si un test
  contradice el contrato, corregir primero la especificación en un cambio propio.
- Mantener TypeScript con `strict: true`; no usar `any` ni aserciones que oculten
  tipos de entrada no confiables.
- Validar argumentos de mutaciones con Zod, parametrizar SQL y conservar los
  servicios del TP4.
- Revisar permisos en cada resolver de campo sensible y limitar profundidad,
  costo, alias, batching y tamaño del documento GraphQL.
- No inventar sesiones, revisiones, pruebas, resultados ni actividad de IA. La
  bitácora debe describir el trabajo que realmente ocurrió y las decisiones que
  el grupo verificó.

