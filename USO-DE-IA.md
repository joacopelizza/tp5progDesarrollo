# Uso de IA

Esta bitácora registra trabajo real realizado en esta rama. No se completaron sesiones ni revisiones que no hayan ocurrido; las exportaciones de conversaciones exigidas por la cátedra siguen pendientes.

| Pedido al agente | Resultado | Problema detectado y cómo se corrigió |
|---|---|---|
| Definir el SDL GraphQL y montar Apollo sobre Express | SDL, resolvers tipados y generación de tipos | Codegen y `typecheck` verificaron el contrato; los errores se corrigieron antes de seguir. |
| Escribir pruebas para catálogo y filtros antes de implementarlos | Test `CA-2` y resolver contra `catalogo.service` | Las comparaciones directas fallaban por objetos GraphQL con prototipo distinto. Se normalizó la aserción en un commit de corrección de test, separado de la implementación. |
| Proteger los errores GraphQL | `formatError` y pruebas de códigos esperados y errores internos | Se agregó cobertura para asegurar que errores internos no filtren stack ni SQL. |
| Reducir consultas repetidas al resolver pedidos | Test `CA-10` que cuenta SQL para 20 pedidos y DataLoaders | El test se registró primero en rojo; después se inyectó la consulta en los loaders para medir dos consultas por lote y quedó verde. |
| Retirar los endpoints REST del dominio | Test que exige 404 en las rutas REST y deja `/graphql` como API | El primer test encontró que `/api/productos` seguía activo. Se desmontaron las rutas y se aisló la carga de imágenes. |
| Revisar los límites de ataques GraphQL | Pruebas de alias, profundidad, costo, batching, tamaño, introspección y autorización por campo | El verificador estático seguía buscando las rutas del TP4. Se actualizó para revisar resolvers y ruta de imágenes, y `check:security` volvió a 37/37. |

## TDD registrado

Los commits locales guardan pares de prueba roja e implementación verde para endpoint, catálogo, errores, transiciones, sesión `yo`, validaciones, límite de login, límites HTTP y DataLoader. Las pruebas GraphQL actuales pasan. Las pruebas funcionales antiguas todavía no están migradas y no deben considerarse evidencia de cobertura GraphQL.

## Pendiente de evidencia

- Exportar tres sesiones reales de trabajo según la herramienta de IA elegida por el grupo.
- Revisar y aprobar las especificaciones antes de implementar cada funcionalidad.
- Completar pruebas E2E y una observación manual de cada falla 25–32.
