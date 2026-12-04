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
| Limitar filas para evitar consultas con respuestas grandes | Casos CA-13 para pedidos, catálogo, relaciones, reseñas y usuarios | Las pruebas detectaron que algunos resolvers recortaban listas después de leer todas las filas. Se pasaron topes como parámetros SQL y se probó también el límite recibido por variables. |
| Preparar datos repetibles para E2E | SDL `schema.test.graphql`, operaciones `resetear`/`sembrar` y configuración Playwright con base separada | Las mutaciones se exponen sólo con `NODE_ENV=test`; un test verifica que producción las rechaza. Luego se ejecutaron ambos E2E con Docker y quedaron verdes. |
| Reforzar el límite de costo | Prueba con dos listas anidadas que excedían 12.000 unidades y consulta real de barra como caso permitido | El primer presupuesto bloqueaba también la cola de barra. La prueba reveló el falso positivo; ajusté el presupuesto documentado y mantuve el tope de campos sintácticos por separado. |
| Revisar el formulario de pedido y reseña | Comparé los campos HTML con las operaciones GraphQL y el contrato de sesión | El formulario pedía una mesa aunque `mesaId` es opcional y permitía escribir un autor que el servidor ignora porque usa la sesión. Quité la obligatoriedad y el campo de autor.
| Verificar las fallas GraphQL 25 y 31 | Revisé la configuración de producción y agregué una prueba de introspección y sugerencias de esquema | El primer control se enfocaba sólo en el schema SDL; la prueba también verificó que el error de campo desconocido no revele `cambiarRol`.
| Probar las fallas GraphQL 26, 27, 28, 29 y 32 | Agregué pruebas HTTP para alias, profundidad, costo, batching y tamaño del body | Las listas anidadas podían exceder el costo aunque el documento tuviera pocos campos. El test detectó el caso y se agregó ponderación por cardinalidad y tope SQL.
| Corregir y repetir los recorridos Playwright | Corrí el entorno E2E aislado y revisé el fallo del recorrido de barra | Docker rechazó primero la subred duplicada y luego el puerto heredado. Tras aislar red y puerto, el segundo E2E detectó una carrera de espera del test; se precisó CA-16 y se esperó que la cola se actualice antes de consultar el estado. Los dos recorridos terminaron pasando.
| Completar casos GraphQL de pedidos y reseñas con TDD | Agregué tests nombrados CA-4, CA-5, CA-6 y CA-7, los corrí en rojo y separé su commit del cambio de resolvers | Los resolvers estaban acoplados a servicios globales, lo que impedía probarlos sin PostgreSQL. Los hice inyectables; los casos de creación, lectura anónima, errores y texto literal quedaron verdes con servicios de prueba.

## TDD registrado

Los commits locales guardan pares de prueba roja e implementación verde para endpoint, catálogo, errores, transiciones, sesión y login, validaciones, paginación SQL, límite de login, límites HTTP y DataLoader. Las pruebas GraphQL actuales pasan. Las pruebas funcionales antiguas todavía no están migradas y no deben considerarse evidencia de cobertura GraphQL.

## Pendiente de evidencia

- Exportar tres sesiones reales de trabajo según la herramienta de IA elegida por el grupo.
- Revisar y aprobar las especificaciones antes de implementar cada funcionalidad.
- Ejecutar los E2E en una máquina con Docker y Chromium disponibles.
- Completar una observación manual de cada falla 25–32.
