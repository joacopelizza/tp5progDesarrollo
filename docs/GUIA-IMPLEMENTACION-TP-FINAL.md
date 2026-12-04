# Guía de implementación del TP Final: Cafetería Origen de REST a GraphQL

## 1. Propósito y estado comprobado

Esta guía ordena el trabajo pendiente del repositorio actual y contrasta la entrega con la consigna del TP Final. No afirma que el TP esté completo ni reconstruye evidencia que no existe. El estado del árbol y los documentos se revisó el 3 de diciembre de 2026, en la rama `tp-final/graphql-migracion`, dentro de `cafeteriaOrigenCiberseguridad/`.

El repositorio ya contiene Apollo Server 4 sobre Express, SDL y Codegen, resolvers tipados, servicios de dominio, cliente GraphQL compartido, DataLoaders, controles de profundidad/costo/alias/tamaño/batching, y una pantalla de barra. `openspec/changes/migrar-api-graphql/tasks.md` registra resultados aprobados para `npm test`, `npm run test:seguridad`, `npm run check:security`, `npm run typecheck`, `npm run codegen` y dos recorridos E2E. Son resultados registrados, no una ejecución realizada durante esta revisión documental; repetirlos antes de declarar la entrega verde.

La auditoría y el change OpenSpec registran trabajo pendiente: migrar las suites funcionales REST heredadas que sigan aplicando; completar casos admin; probar que el precio GraphQL proviene de `calcularPrecio()`; hacer que `npm test` incluya integración/persistencia sin Docker; revisar la exposición del campo adicional `Pedido.cliente`; completar observaciones manuales locales de las fallas 25–32; medir peticiones con DevTools; exportar sesiones reales; y grabar el video. El árbol de trabajo también tiene modificaciones previas en `README.md`, `docker-compose.e2e.yml`, `playwright.config.ts` y `openspec/changes/migrar-api-graphql/tasks.md`, además del traslado de documentos a `docs/`. Preservar y revisar esos cambios; no descartarlos al crear ramas.

La especificación actual es un change OpenSpec paraguas con CA-1 a CA-16. La consigna pide especificar cada funcionalidad y cada falla nueva antes de pedir implementación. Como parte de la API y de los controles 25–32 ya está escrita, no se puede reconstruir retroactivamente una aprobación anterior al código. Para cada cambio pendiente, preparar y revisar primero la spec OpenSpec, luego su test y recién después la implementación. Registrar con honestidad qué trazabilidad es histórica y cuál se produjo con este proceso; no presentar trabajo futuro como evidencia ya realizada.

## 2. Resumen técnico de lo encontrado

| Área | Estado observado | Trabajo pendiente relevante |
|---|---|---|
| API y contrato | `src/graphql/schema.graphql`, Apollo, Codegen, endpoint GraphQL | Verificar el contrato final y agregar cobertura de precio ligada a `calcularPrecio()` |
| Dominio | Se conservan `src/services/` y `src/db.ts`; resolvers llaman servicios | Agregar una estrategia de persistencia de prueba sin Docker; `src/db.ts` instancia un `pg.Pool` global y `query<T>` tiene un `any` por defecto, punto a revisar respecto del requisito estricto «sin any» |
| Pedidos | Crear/seguir/cambiar estado y DataLoader existen | `Pedido.cliente` es nullable en SDL pero su resolver actual lo expone sin autorización; decidir y probar privacidad por campo |
| Reportes | `reportePorOrigen` está expuesto; `reportes.service.ts` conserva facturación, cantidades por tipo, más vendido, ventas por variedad y ticket promedio | Comparar con `tests/reportes.test.ts` y exponer por GraphQL los reportes que todavía sean parte del contrato funcional requerido |
| Admin | Hay operaciones admin y pruebas de autorización/validación | Falta cubrir éxito y errores de cada operación, incluyendo productos y cambio de contraseña |
| Suites heredadas | `tests/productos.test.ts`, `pedidos.test.ts`, `auth.test.ts`, `reportes.test.ts` y suites `seguridad*.test.ts` son REST | Migrar cada comportamiento aplicable a `/graphql`; no borrarlo ni excluirlo para obtener verde |
| Frontend | `src/public/js/graphql.js` centraliza llamadas GraphQL y el front usa operaciones nombradas | Probar el contrato de errores HTTP 200 con `errors`; considerar preservar explícitamente `data: null` en vez de normalizarlo con `|| {}` |
| Seguridad nueva | Hay cobertura automatizada para límites y autorización por campo de `Mesa.pedidos` | Registrar observaciones manuales locales reales para cada falla 25–32; no inventarlas |
| Evidencias | Hay README, bitácora, reflexión de seguridad y comparación REST/GraphQL | Corregir estados desactualizados, adjuntar exportaciones auténticas, medición DevTools y video |

El esquema real añade campos de administración y límites que no aparecían en el SDL de referencia. No reemplazarlo a ciegas: la guía propone cambios aditivos sólo donde hacen falta y pide regenerar tipos con `npm run codegen`.

## 3. Ramas, responsables y flujo de integración

### 3.1 Reglas que fija la consigna

- Cada funcionalidad se trabaja en su propia rama y se integra a `main` mediante un Pull Request revisado por otro integrante. Una integración local o una aprobación informal no reemplaza el PR revisado.
- La tabla de esta guía ordena las ramas pendientes para que cada persona complete su tanda antes de que comience la siguiente. Dentro de una tanda, la misma persona puede abrir y cerrar varias ramas, una por funcionalidad.
- Después de que un PR se integra a `main`, la rama de la siguiente funcionalidad se crea desde el `main` actualizado. No basar una rama nueva en una versión vieja ni integrar ramas posteriores en lote al final.
- La rama actual `tp-final/graphql-migracion` ya contiene gran parte de la migración. Su historial no puede convertirse retroactivamente en diez ramas funcionales ni en una secuencia TDD que no ocurrió. El equipo debe revisar esa rama y preparar su PR a `main` según el flujo de la materia. Las ramas de trabajo pendientes comienzan sobre la base académica actualizada que el grupo acuerde tras esa integración.
- Esta guía no ejecuta ni presume `push`, PR o merge remoto. Cuando el grupo publique el trabajo, debe seguir el flujo de revisión anterior y conservar evidencia real de cada PR.

### 3.2 Orden, rama y responsable

| Orden | Rama de la funcionalidad | Responsabilidad | Responsable | Integración requerida |
|---:|---|---|---|---|
| 0 | `tp-final/graphql-migracion` | Revisar el estado de la migración existente y los cambios locales enumerados en esta guía | `iniakiur` (ítems 1–3) | PR revisado a `main` |
| 1 | `feature/graphql-privacidad-pedido` | Especificar y probar el acceso al campo adicional `Pedido.cliente`; conservar nullable en SDL si la política aprobada lo permite | `iniakiur` (4–6) | PR revisado a `main` |
| 2 | `feature/graphql-reportes-compatibilidad` | Migrar sólo los reportes REST aún requeridos por las pruebas funcionales | `iniakiur` (7–10) | PR revisado a `main` |
| 3 | `feature/graphql-admin-cobertura` | Completar pruebas de las operaciones administrativas que realmente existan en el contrato | `andymoore01` (11–13) | PR revisado a `main` |
| 4 | `feature/graphql-catalogo-regresion` | Migrar regresiones de productos y comprobar que el precio viene del dominio | `andymoore01` (14–17) | PR revisado a `main` |
| 5 | `feature/graphql-pedidos-regresion` | Migrar casos aplicables de pedidos y transiciones | `Agusfedredhunter` (18–22) | PR revisado a `main` |
| 6 | `feature/graphql-sesion-regresion` | Migrar login, cookie, `yo`, logout y mensaje genérico | `Agusfedredhunter` (23–25) | PR revisado a `main` |
| 7 | `feature/graphql-seguridad-regresion` | Migrar las pruebas TP4 aplicables; mantener HTTP para salud y subida de imágenes | `joacopelizza` (26–28) | PR revisado a `main` |
| 8 | `feature/graphql-integracion-sin-docker` | Completar integración/persistencia de prueba dentro de `npm test`, sin Docker | `joacopelizza` (29–32) | PR revisado a `main` |
| 9 | `feature/graphql-frontend-contrato` | Probar errores GraphQL y preservar correctamente el estado del cliente | `IgnisNux` (33–35) | PR revisado a `main` |
| 10 | `feature/graphql-evidencias-entrega` | Completar medición, observaciones, exportaciones y enlaces de evidencia reales | `IgnisNux` (36–40) | PR revisado a `main` |

La asignación de autor no sustituye la revisión: cada PR debe tener otro integrante como revisor. Para cada rama, repetir el orden `spec` aprobada → test del criterio → observar el resultado → implementación mínima → refactor opcional. Un bloque con varios criterios requiere pruebas con nombres que identifiquen cada CA; no agrupar todo en una prueba opaca.

### 3.3 Preparación local y PR

Antes de cambiar de rama, inspeccionar el árbol y conservar los cambios existentes. No usar `reset`, `checkout -f`, `clean` ni `stash pop` a ciegas.

```powershell
git status --short
git diff -- README.md docker-compose.e2e.yml playwright.config.ts openspec/changes/migrar-api-graphql/tasks.md
```

Después de cerrar el PR base acordado, el ciclo para cada funcionalidad pendiente es: crear su rama desde el `main` actualizado; completar sólo los commits asignados a esa funcionalidad; ejecutar las verificaciones pertinentes; abrir PR a `main`; obtener revisión de otro integrante; atender comentarios y esperar la integración antes de empezar la rama siguiente. No usar `git merge` local como sustituto de ese PR. Si la herramienta o permisos del grupo no permiten todavía publicar, dejar la rama local y registrar el PR como pendiente, sin afirmar que se integró.

## 4. Reglas para todos los commits

1. Un commit `spec:` añade/actualiza la especificación OpenSpec de esa funcionalidad. Debe contener CA numerados Dado/Cuando/Entonces, SDL afectado, códigos de error, diseño de servicio/resolver/loader/Zod, seguridad y tareas pequeñas con pruebas.
2. Obtener revisión/aprobación de la spec antes del test y del código. El documento o PR debe dejar evidencia verificable.
3. Un commit `test: ... (rojo)` implementa sólo pruebas nuevas. Ejecutarlas y guardar la salida donde se vea que fallan por la conducta aún no implementada. Si pasan, no etiquetarlas como rojo: revisar si ya era una prueba de caracterización.
4. Un commit `feat: ... (verde)` agrega el cambio mínimo para satisfacer esas pruebas. No cambiar o borrar las expectativas para “hacer pasar” el código.
5. Un commit `refactor:` sólo después de verde, sin cambio observable; ejecutar de nuevo las mismas pruebas.
6. Si la especificación o una prueba es incorrecta, corregir primero la spec en un commit propio y luego actualizar la prueba con justificación. Nunca alterar un test para ocultar un defecto.
7. Los tests deben nombrar el criterio, por ejemplo `CA-18: oculta el cliente a un visitante anónimo`.
8. No usar `any`, SQL concatenado, autenticación sólo en el front, nombres de operaciones interpolados ni mensajes internos/stack en errores.
9. Mensajes de commit exactos propuestos en este documento. Para commits generados con agente, añadir un trailer `Co-Authored-By` sólo con la identidad real proporcionada por el agente/herramienta. No inventar trailers ni reescribir el historial anterior para aparentar autoría.
10. El frontend valida el contrato de las operaciones con Zod y centraliza `fetch` en `public/js/graphql.js`. Los resolvers de mutación también validan entradas con Zod, como exige la consigna.
11. Cada criterio de aceptación debe tener al menos un test asociado. Si el test no falla porque la funcionalidad ya existe, registrarlo honestamente como caracterización; el historial TDD futuro sólo puede demostrar rojo cuando el fallo ocurrió realmente.

## 5. Plan cronológico de commits

Los bloques 1–3 registran y corrigen inconsistencias detectadas antes de seguir implementando. Los demás son ramas feature. Los fragmentos son cambios concretos guiados por el código actual; donde el comportamiento del servicio o la prueba no se haya confirmado, el commit incluye una inspección obligatoria y no presupone una API inexistente.

Los números 1–40 son identificadores de este plan, no referencias a commits que ya existan en Git. La línea `**Commit:**` de cada apartado propone el mensaje. Crear un commit sólo cuando exista un cambio real y revisable; no crear commits vacíos, no falsear un test rojo y no alterar el historial anterior para aparentar el proceso TDD. Si una revisión demuestra que una tarea ya está cubierta, registrar la evidencia y marcarla como no necesaria en OpenSpec en vez de repetirla.

### 5.1 Reparto de commits y dependencias cronológicas

Cada persona completa su tanda de commits antes de que empiece la siguiente. Los rangos son consecutivos y respetan los bloques funcionales tanto como permite repartir el trabajo; el orden de la sección 5 sigue siendo el orden de ejecución. Los commits 36–40 incluyen tareas de evidencia que el grupo debe realizar de verdad; asignar el commit no reemplaza la observación, exportación o grabación indicada en su descripción.

| Turno | Persona | Commits asignados | Bloques principales |
|---:|---|---:|---|
| 1 | `iniakiur` | 1–10 | Estado inicial, privacidad del pedido y reportes |
| 2 | `andymoore01` | 11–17 | Operaciones administrativas y catálogo |
| 3 | `Agusfedredhunter` | 18–25 | Pedidos, reseñas y sesión |
| 4 | `joacopelizza` | 26–32 | Seguridad TP4 e integración sin Docker |
| 5 | `IgnisNux` | 33–40 | Contrato del frontend y evidencias de entrega |

#### Dependencias

El orden previsto es secuencial: cada rama feature parte de la base que ya integró la rama anterior, como indica la tabla de ramas. La persona del turno siguiente empieza después de que la anterior completó e integró su tanda. Por eso, el primer commit de cada bloque depende de que el bloque previo haya quedado revisado e integrado; dentro de cada bloque, los commits siguen el orden de la lista. En concreto:

- Bloque A: 1 → 2 → 3; el commit 1 parte de la rama base.
- Bloques B–K: 4 → 5 → 6 → 7 → 8 → 9 → 10 → 11 → 12 → 13 → 14 → 15 → 16 → 17 → 18 → 19 → 20 → 21 → 22 → 23 → 24 → 25 → 26 → 27 → 28 → 29 → 30 → 31 → 32 → 33 → 34 → 35 → 36 → 37 → 38 → 39 → 40. Cada flecha indica que el commit de la derecha se realiza después de integrar el de la izquierda en la rama base.
- Las tandas se ejecutan completas en este orden: `iniakiur` (1–10) → `andymoore01` (11–17) → `Agusfedredhunter` (18–25) → `joacopelizza` (26–32) → `IgnisNux` (33–40). La siguiente persona no empieza hasta que la tanda anterior esté integrada.
- Dentro de cada funcionalidad se mantiene además el ciclo TDD: `spec` → prueba que demuestra el rojo → implementación verde → refactor opcional. Así, por ejemplo, el commit 5 depende de la especificación del commit 4, y el commit 6 depende del test rojo del commit 5.
- No se debe iniciar una rama posterior desde una base antigua para adelantar trabajo. Si el equipo decide paralelizar, primero debe reordenar y revisar las dependencias afectadas; esta guía asume integración secuencial.

### Bloque A — registrar honestamente el estado local

#### Commit 1 — `fix: aísla la red y el puerto del entorno E2E`

- **Rama:** `tp-final/graphql-migracion`.
- **Objetivo:** conservar y separar el trabajo local ya realizado; corregir el estado de evidencia para que no diga simultáneamente que E2E está pendiente y aprobado.
- **Archivos:** `docker-compose.e2e.yml`, `playwright.config.ts`.
- **Código:** revisar el diff actual. Confirmar que la red E2E utiliza `10.90.0.0/24`, que el puerto de aplicación admite `APP_PORT=8081`, y que el config de Playwright no sobrescribe ese puerto. No copiar un fragmento ciego ni revertir ajustes locales.
- **Explicación:** estos cambios aíslan el entorno E2E y corresponden a configuración, sin mezclarlos con documentación ni funcionalidades.
- **Pruebas:** `docker compose -f docker-compose.e2e.yml config`; después `npm run test:e2e` usando el procedimiento documentado en README. La prueba E2E debe iniciar y terminar sin dejar contenedores activos.
- **Commit:** `fix: aísla la red y el puerto del entorno E2E`.

#### Commit 2 — `docs: alinea el README con el contrato vigente`

- **Rama:** `tp-final/graphql-migracion`.
- **Objetivo:** dejar instrucciones de instalación/arranque/tests/esquema/opciones consistentes con el repositorio real.
- **Archivos:** `README.md`.
- **Código:** revisar los ejemplos de consultas y mutaciones contra `src/graphql/schema.graphql`; corregir nombres o variables que no coincidan. Mantener explícita la lista de funcionalidades/tests todavía pendientes. No declarar una suite REST “migrada” hasta tener su reemplazo GraphQL ejecutado.
- **Pruebas:** verificar manualmente cada operación documentada con el SDL; `npm run typecheck`; `npm run codegen` y `git diff --check`.
- **Commit:** `docs: alinea el README con el contrato GraphQL`.

#### Commit 3 — `docs: corrige el estado de las evidencias y tareas`

- **Rama:** `tp-final/graphql-migracion`.
- **Objetivo:** mantener una bitácora honesta y un backlog accionable.
- **Archivos:** `docs/USO-DE-IA.md`, `openspec/changes/migrar-api-graphql/tasks.md`.
- **Código:** en `tasks.md`, marcar sólo lo cubierto por artefactos verificables. En `docs/USO-DE-IA.md`, actualizar la nota final sobre E2E para coincidir con las filas/ejecución (2 recorridos aprobados según el registro actual); no añadir sesiones ni interacciones ficticias. Mantener pendientes las exportaciones, observaciones manuales y grabación que aún no existan.
- **Pruebas:** cotejar cada afirmación con archivo/commit/comando. Ejecutar `git diff --check`.
- **Commit:** `docs: sincroniza tareas y bitácora con evidencia real`.

### Bloque B — privacidad de datos de pedido

#### Commit 4 — `spec: define acceso al campo cliente del pedido`

- **Rama:** `feature/graphql-privacidad-pedido`.
- **Objetivo:** definir si el nombre/usuario asociado a un pedido es información privada; el resolver actual lo devuelve a cualquiera que consulte un ID público.
- **Archivos:** crear `openspec/changes/privacidad-campo-cliente/proposal.md`, `design.md`, `tasks.md`; agregar/actualizar spec del recurso `openspec/specs/` al archivar.
- **Código de especificación:** incluir `CA-18` en formato Dado/Cuando/Entonces: anónimo y otro cliente reciben `cliente: null`; dueño y personal autorizado ven el dato. SDL actual conserva `cliente: String` nullable. Definir códigos para errores de operación, pero la lectura no autorizada del campo entrega `null` para no revelar el dato ni romper la consulta. Especificar rol permitido exacto según modelo de negocio y documentar decisión con el grupo antes de aprobar.
- **Explicación:** autorización por campo protege también cuando el campo aparece como relación dentro de otra query.
- **Pruebas:** revisión de spec por otro integrante; aún no escribir implementación.
- **Commit:** `spec: define privacidad del cliente en pedidos`.

#### Commit 5 — `test: privacidad del cliente en pedidos (rojo)`

- **Rama:** `feature/graphql-privacidad-pedido`.
- **Archivos:** modificar `tests/graphql.pedidos-api.test.ts` (o el test de pedido existente tras confirmar su nombre con `rg --files tests`).
- **Código:** añadir consultas nombradas que seleccionen `pedido { cliente }`, ejecutadas con los contextos existentes. Casos CA-18: anónimo→null; cliente distinto→null; dueño→valor; barista/admin/mozo→valor sólo si así se aprobó en la spec. No crear un mock de autorización distinto del contexto real.
- **Explicación:** prueba el campo sensible desde GraphQL y no únicamente la query raíz.
- **Pruebas:** ejecutar el test específico con el comando compatible con su archivo (`node --import tsx --test --test-concurrency=1 tests/graphql.pedidos-api.test.ts`). Confirmar fallo actual del anónimo/cliente ajeno y guardar salida en la sesión real.
- **Commit:** `test: privacidad del cliente en pedidos (rojo)`.

#### Commit 6 — `feat: autoriza lectura del cliente del pedido (verde)`

- **Rama:** `feature/graphql-privacidad-pedido`.
- **Archivos:** `src/graphql/resolvers/pedido.ts`.
- **Código:** sustituir el resolver actual `cliente: (pedido) => pedido.cliente` por una función que aplique la regla aprobada. Forma orientativa compatible con el tipo generado:

```ts
cliente: (pedido, _args, contexto) => {
  if (pedido.cliente === null) return null;
  const usuario = contexto.usuario;
  const puedeVer = usuario?.username === pedido.cliente
    || (usuario !== null && rolesPersonal.includes(usuario.rol));
  return puedeVer ? pedido.cliente : null;
},
```

- **Explicación:** la regla vive en el resolver del campo, que protege todas las rutas de acceso. Si `contexto.usuario` o el tipo de rol difiere, ajustar a los tipos reales; no usar `any` ni duplicar la política en el front.
- **Pruebas:** CA-18 pasa; ejecutar `npm test`, `npm run test:seguridad`, `npm run typecheck`.
- **Commit:** `feat: protege el campo cliente del pedido (verde)`.

### Bloque C — cobertura de reportes de dominio

#### Commit 7 — `spec: define reportes GraphQL de compatibilidad`

- **Rama:** `feature/graphql-reportes-compatibilidad`.
- **Archivos:** crear `openspec/changes/reportes-graphql/proposal.md`, `design.md`, `tasks.md`.
- **Código de especificación:** CA-19 para cada reporte REST todavía requerido. Inspeccionar primero `tests/reportes.test.ts` y `src/services/reportes.service.ts`; cubrir autorización ADMIN, rangos/entradas inválidas y tipo de retorno. El servicio actual ofrece `facturacion`, `cantidadVendidaPorTipo`, `masVendido`, `ventasPorVariedad`, `ticketPromedio`, además de `reportePorOrigen` ya publicado. Preferir SDL tipado; no agregar scalar JSON.
- **Explicación:** se conserva el dominio existente y se amplía la puerta GraphQL sólo donde la suite/requisito lo demuestra necesario.
- **Pruebas:** aprobación del diseño, sin código en este commit.
- **Commit:** `spec: define compatibilidad GraphQL de reportes`.

#### Commit 8 — `test: reportes administrativos GraphQL (rojo)`

- **Rama:** `feature/graphql-reportes-compatibilidad`.
- **Archivos:** crear o modificar `tests/graphql.reportes.test.ts`.
- **Código:** operaciones nombradas con sus selecciones exactas y contextos anónimo/cliente/admin. Probar facturación, unidades por tipo, más vendido, ticket promedio, ventas por variedad, y `reportePorOrigen` con fechas cuando correspondan a los tests antiguos. Probar códigos `UNAUTHENTICATED`/`FORBIDDEN` y `BAD_USER_INPUT` para entradas rechazadas. Para datos deterministas, usar los fixtures de test existentes; no hardcodear un resultado que no se deriva del seed.
- **Explicación:** se traduce el contrato REST funcional a GraphQL sin perder cobertura.
- **Pruebas:** `node --import tsx --test --test-concurrency=1 tests/graphql.reportes.test.ts`; confirmar fallos por query/cobertura faltante antes de implementación.
- **Commit:** `test: reportes administrativos GraphQL (rojo)`.

#### Commit 9 — `feat: expone reportes del dominio en GraphQL (verde)`

- **Rama:** `feature/graphql-reportes-compatibilidad`.
- **Archivos:** `src/graphql/schema.graphql`, `src/graphql/resolvers/admin.ts` (o el resolver de tipo ya existente confirmado con `rg --files src/graphql/resolvers`), `src/graphql/generated.ts` generado; posiblemente `tests/graphql.fixtures.test.ts` sólo si la spec requiere seed adicional.
- **Código:** añadir tipos SDL específicos para las formas de `Facturacion`, agrupación por tipo, producto más vendido, venta por variedad y ticket promedio. Añadir campos a `Query` protegidos por ADMIN y resolvers delgados que llamen funciones ya existentes en `src/services/reportes.service.ts`. Para `Record<string, number>`, mapear a lista de `{ tipo, unidades }` con enum validado; no exponer JSON dinámico. Si la firma del contexto/resolver ya tiene autorización central, reutilizarla.
- **Explicación:** SDL es contrato tipado; lógica SQL y agregaciones permanecen en services.
- **Pruebas:** CA-19 verde; `npm run codegen`, `npm run typecheck`, `npm test`, `npm run test:seguridad`.
- **Commit:** `feat: expone reportes administrativos GraphQL (verde)`.

#### Commit 10 — `refactor: simplifica resolvers de reportes`

- **Rama:** `feature/graphql-reportes-compatibilidad`.
- **Archivos:** sólo los tocados por el commit 9, si existe duplicación real.
- **Código:** extraer un helper de autorización o adaptación de resultado únicamente si reduce duplicación observada; no crear abstracción especulativa.
- **Explicación:** refactor posterior al verde, sin cambio de SDL ni de resultado.
- **Pruebas:** repetir todas las pruebas de CA-19 y comprobar `git diff` del SDL.
- **Commit:** `refactor: reduce duplicación en resolvers de reportes`.

### Bloque D — operaciones administrativas restantes

#### Commit 11 — `spec: define cobertura de operaciones administrativas`

- **Rama:** `feature/graphql-admin-cobertura`.
- **Archivos:** `openspec/changes/cobertura-admin-graphql/proposal.md`, `design.md`, `tasks.md`.
- **Código de especificación:** inventariar `usuarios`, `cambiarRol`, `reportePorOrigen`, `probarConexion`, `crearProducto`, `actualizarProducto`, `eliminarProducto`, `cambiarContrasena`; CA-20 por operación/caso. Especificar admin, no admin, auto-cambio de rol, ids inexistentes, validación Zod, host allowlist y errores esperados.
- **Explicación:** no basta testear el helper de rol; se verifica cada operación pública.
- **Pruebas:** revisión de la spec antes de cualquier prueba/código.
- **Commit:** `spec: define pruebas de operaciones admin GraphQL`.

#### Commit 12 — `test: casos felices y errores admin (rojo)`

- **Rama:** `feature/graphql-admin-cobertura`.
- **Archivos:** `tests/graphql.admin.test.ts`, `tests/graphql.autorizacion.test.ts` y/o un nuevo `tests/graphql.admin-api.test.ts`, según la organización real tras inspeccionarla.
- **Código:** para cada operación, caso autorizado exitoso y al menos caso de rol insuficiente; cubrir self-role, entidad inexistente, Zod/inputs, y allowlist de host. Probar que `probarConexion` no ejecuta shell si existe un seam observable; no simular explotación real.
- **Explicación:** la prueba debe invocar operaciones GraphQL reales con `server.executeOperation` y contexto; separar helpers unitarios existentes.
- **Pruebas:** correr archivo específico y confirmar rojo por comportamiento/caso faltante. Si algún test de caracterización ya pasa, registrarlo como tal; no forzar una falla artificial.
- **Commit:** `test: completa casos de operaciones admin (rojo)`.

#### Commit 13 — `feat: completa el contrato de operaciones admin (verde)`

- **Rama:** `feature/graphql-admin-cobertura`.
- **Archivos:** sólo si las pruebas encuentran defectos, modificar `src/graphql/resolvers/admin.ts`, `src/graphql/validacion.ts`, `src/graphql/schema.graphql` y servicios involucrados. Si todo está implementado, no agregar código: cerrar con evidencia y mantener el commit de tests.
- **Código:** corregir resolvers delgados, auth de resolver, validaciones Zod y conversión consistente a errores GraphQL. Mantener SQL en servicios parametrizados y host en allowlist sin shell.
- **Explicación:** este commit depende del rojo real; una suite verde de caracterización no justifica código innecesario.
- **Pruebas:** `npm test`, `npm run test:seguridad`, `npm run typecheck`, `npm run codegen` si SDL cambia.
- **Commit:** `feat: completa operaciones admin GraphQL (verde)`.

### Bloque E — catálogo y cobertura funcional heredada

#### Commit 14 — `spec: define regresión funcional del catálogo`

- **Rama:** `feature/graphql-catalogo-regresion`.
- **Archivos:** `openspec/changes/catalogo-regresion-graphql/proposal.md`, `design.md`, `tasks.md`.
- **Código de especificación:** CA-21 mapea los casos aún válidos de `tests/productos.test.ts`: lista, filtros tipo/origen/texto/precio, producto encontrado/no encontrado y precio de dominio. Confirmar nombres de filtros contra SDL actual. Especificar que `precio` proviene de `calcularPrecio()` sin duplicar fórmula en resolver/front.
- **Pruebas:** aprobación previa.
- **Commit:** `spec: define regresión funcional del catálogo GraphQL`.

#### Commit 15 — `test: catálogo y precio de dominio GraphQL (rojo)`

- **Rama:** `feature/graphql-catalogo-regresion`.
- **Archivos:** `tests/graphql.catalogo.test.ts` y helpers GraphQL existentes.
- **Código:** traducir cada caso REST aplicable a queries nombradas y variables. Añadir prueba que recorra el servicio real/falso de DB controlado y compruebe que el resolver usa el valor derivado por `calcularPrecio()`; no mockear `precio: 7360` como resultado final. Caso ejemplo: expreso mediano Colombia según fixtures y cálculo oficial.
- **Explicación:** valida contrato y procedencia del precio, no sólo una constante duplicada.
- **Pruebas:** ejecutar test específico, confirmar un fallo inicial verificable y conservarlo en historial.
- **Commit:** `test: catálogo y precio del dominio GraphQL (rojo)`.

#### Commit 16 — `feat: conecta catálogo GraphQL al precio del dominio (verde)`

- **Rama:** `feature/graphql-catalogo-regresion`.
- **Archivos:** sólo el resolver/servicio que la prueba demuestre necesario; referencia primaria `src/graphql/resolvers/producto.ts` y `src/services/productos.service.ts` (confirmar nombres existentes antes de editar).
- **Código:** el resolver `Producto.precio` llama al servicio/cálculo existente y no contiene una fórmula nueva. Los filtros siguen llegando como parámetros a los servicios SQL.
- **Pruebas:** CA-21 verde; `npm test`, `npm run typecheck`, `npm run check:security`.
- **Commit:** `feat: calcula precio GraphQL desde el dominio (verde)`.

#### Commit 17 — `test: migra consultas funcionales REST de productos`

- **Rama:** `feature/graphql-catalogo-regresion`.
- **Archivos:** `tests/productos.test.ts`, `tests/graphql.catalogo.test.ts`, `tests/helpers.ts` sólo tras revisar referencias.
- **Código:** mover cada expectativa funcional aplicable a la suite GraphQL con variables. No eliminar primero los tests REST. Si finalmente se retiran porque prueban rutas que ya no existen, dejar en el PR una tabla caso REST→caso GraphQL y conservar los tests de `/api/salud`, CSRF o imagen donde correspondan.
- **Pruebas:** ejecutar ambas suites; demostrar paridad de resultados con fixtures equivalentes.
- **Commit:** `test: migra regresiones funcionales del catálogo a GraphQL`.

### Bloque F — pedidos y reseñas

#### Commit 18 — `spec: define regresión funcional de pedidos y reseñas`

- **Rama:** `feature/graphql-pedidos-regresion`.
- **Archivos:** `openspec/changes/pedidos-resenas-regresion/proposal.md`, `design.md`, `tasks.md`.
- **Código de especificación:** CA-22 por reglas de creación, límites, mesa/producto inexistente, seguimiento anónimo, filtros/listas personal, transiciones, reseña autenticada y límites de texto/puntaje. Referenciar `tests/pedidos.test.ts` y tests de reseñas existentes. Especificar errores GraphQL.
- **Pruebas:** revisión antes de cambios.
- **Commit:** `spec: define regresiones GraphQL de pedidos y reseñas`.

#### Commit 19 — `test: completa regresiones funcionales de pedidos (rojo)`

- **Rama:** `feature/graphql-pedidos-regresion`.
- **Archivos:** `tests/graphql.pedidos-api.test.ts`, `tests/graphql.pedidos.test.ts` (si existe), `tests/pedidos.test.ts`.
- **Código:** asegurar todos los casos REST que siguen siendo parte del contrato estén representados en GraphQL: crear total/ítems, mesa opcional/inexistente, productos, consulta anónima por ID, pedido inexistente, listados con rol, transiciones válidas e inválidas. Añadir transiciones válidas que falten. No duplicar las pruebas ya presentes.
- **Pruebas:** ejecutar test específico y dejar evidencia de fallos nuevos reales.
- **Commit:** `test: completa regresiones de pedidos GraphQL (rojo)`.

#### Commit 20 — `feat: completa los casos de pedido faltantes (verde)`

- **Rama:** `feature/graphql-pedidos-regresion`.
- **Archivos:** resolver/servicio sólo si un caso revela comportamiento incorrecto; posiblemente `src/graphql/resolvers/pedido.ts`, `src/services/pedidos.service.ts`, validaciones y schema.
- **Código:** preservar reglas de negocio en servicios, validar límites con Zod/resolver según patrón actual y mapear error esperado al `extensions.code` indicado.
- **Pruebas:** CA-22 verde, `npm test`, `npm run test:seguridad`, `npm run typecheck`.
- **Commit:** `feat: completa funcionalidad GraphQL de pedidos (verde)`.

#### Commit 21 — `test: migra reseñas funcionales a GraphQL`

- **Rama:** `feature/graphql-pedidos-regresion`.
- **Archivos:** `tests/graphql.resenas-api.test.ts`, tests REST correspondientes (localizar con `rg -n "resena|reseña" tests`).
- **Código:** completar lectura, creación autenticada, texto literal conservado, longitud 1–500, puntaje 1–5 y autor derivado de sesión. Conservar prueba frontend/XSS con texto mostrado usando `textContent`.
- **Pruebas:** cada caso nuevo debe seguir rojo→verde en commits separados. No agrupar las pruebas de reseña con una implementación que ya estaba en la rama.
- **Commit:** `test: migra regresiones de reseñas a GraphQL (rojo)`.

#### Commit 22 — `feat: corrige casos pendientes de reseñas GraphQL`

- **Rama:** `feature/graphql-pedidos-regresion`.
- **Archivos:** `src/graphql/resolvers/resena.ts`, validación, frontend sólo si hace falta; confirmar rutas reales.
- **Código:** cambio mínimo demostrado por CA-22; mantener el escape en el punto de salida y el texto almacenado tal cual.
- **Pruebas:** test de reseñas, `npm test`, `npm run test:seguridad`, typecheck.
- **Commit:** `feat: completa casos de reseñas GraphQL (verde)`.

### Bloque G — sesión y autenticación

#### Commit 23 — `spec: define regresiones de sesión GraphQL`

- **Rama:** `feature/graphql-sesion-regresion`.
- **Archivos:** `openspec/changes/sesion-regresion-graphql/proposal.md`, `design.md`, `tasks.md`.
- **Código de especificación:** CA-23 para login correcto, error indistinguible usuario/contraseña, cookie, `yo` anónimo/autenticado, logout e invalidación. Reutilizar `middleware/sesion.ts`; documentar `UNAUTHENTICATED`/`BAD_USER_INPUT` según operación.
- **Pruebas:** revisión previa.
- **Commit:** `spec: define regresión de sesión GraphQL`.

#### Commit 24 — `test: migra casos REST de sesión a GraphQL (rojo)`

- **Rama:** `feature/graphql-sesion-regresion`.
- **Archivos:** `tests/auth.test.ts`, `tests/graphql.login.test.ts`, `tests/graphql.http.test.ts` u otros existentes.
- **Código:** mapear las siete expectativas observadas en auth REST más cookie de sesión, login genérico y logout. Las pruebas HTTP usan `POST /graphql` con cookie real de Supertest; no mockear la cookie.
- **Pruebas:** ejecutar tests específicos; identificar cuáles son rojos por ausencia y cuáles ya son caracterización verde.
- **Commit:** `test: migra regresiones de sesión a GraphQL (rojo)`.

#### Commit 25 — `feat: corrige regresiones de sesión GraphQL (verde)`

- **Rama:** `feature/graphql-sesion-regresion`.
- **Archivos:** sólo los revelados por pruebas, incluidos `src/graphql/resolvers/auth.ts`, contexto o middleware.
- **Código:** usar la sesión TP4 existente; no añadir otra cookie ni guardar credenciales en el front. Mensaje de fallo de login uniforme.
- **Pruebas:** login/cookie/yo/logout, `npm test`, `npm run test:seguridad`, typecheck.
- **Commit:** `feat: completa contrato de sesión GraphQL (verde)`.

### Bloque H — migrar batería de seguridad TP4

#### Commit 26 — `spec: mapea controles TP4 a GraphQL`

- **Rama:** `feature/graphql-seguridad-regresion`.
- **Archivos:** `openspec/changes/regresion-seguridad-tp4-graphql/proposal.md`, `design.md`, `tasks.md`.
- **Código de especificación:** matriz de cada test aún válido en `tests/seguridad*.test.ts` con equivalente GraphQL y código esperado. Relacionar también las fallas 25–32 con los CA de seguridad existentes (CA-11 a CA-14 en el change actual), los tests y el estado de sus observaciones manuales. Mantener casos que siguen siendo REST para `/api/salud` y `/api/admin/imagenes`; comprobar CSRF en el límite HTTP de Apollo. Registrar qué pruebas se reemplazan y por cuáles; no silenciar archivos en `package.json` para forzar verde. La implementación de las fallas 25–32 ya existe en parte: no afirmar que una spec actual fue aprobada antes de ese código. Para cualquier corrección nueva, redactar y revisar una spec antes de escribir el test o el código.
- **Pruebas:** aprobación de matriz por integrante.
- **Commit:** `spec: define migración de regresiones de seguridad TP4`.

#### Commit 27 — `test: agrega regresiones de seguridad TP4 GraphQL (rojo)`

- **Rama:** `feature/graphql-seguridad-regresion`.
- **Archivos:** suites `tests/graphql.seguridad*.test.ts`, `tests/graphql.autorizacion.test.ts`, `tests/graphql.produccion.test.ts` y los tests legacy de seguridad relevantes.
- **Código:** por cada regla aplicable, usar GraphQL variables, sesión real cuando corresponda, revisar `errors[].extensions.code`, `message` genérico y ausencia de stack/SQL. Para XSS, comprobar render con `textContent`; para SQL, comprobar parámetros de servicio. Rutas de upload y health siguen verificándose por HTTP REST.
- **Pruebas:** ejecutar pruebas antes del fix y registrar rojo auténtico; si el control ya existe, clasificar el test como caracterización y no falsificar historial.
- **Commit:** `test: completa regresión de seguridad TP4 en GraphQL (rojo)`.

#### Commit 28 — `feat: corrige regresiones de seguridad encontradas`

- **Rama:** `feature/graphql-seguridad-regresion`.
- **Archivos:** resolvers, servicios, middleware, cliente o pruebas HTTP estrictamente demostrados por los fallos.
- **Código:** correcciones mínimas manteniendo las 24 protecciones. Las operaciones sensibles autorizan en resolver/campo; `probarConexion` usa allowlist y no shell; errores internos no filtran detalles.
- **Pruebas:** `npm run test:seguridad`, `npm run check:security`, suite funcional y `git diff --check`.
- **Commit:** `fix: preserva controles TP4 en la API GraphQL (verde)`.

### Bloque I — integración y persistencia sin Docker

#### Commit 29 — `spec: define base de integración de pruebas sin Docker`

- **Rama:** `feature/graphql-integracion-sin-docker`.
- **Archivos:** `openspec/changes/integracion-sin-docker/proposal.md`, `design.md`, `tasks.md`.
- **Código de especificación:** CA-24 define `npm test` usando app real, resolvers/servicios y una DB aislada en memoria o de test sin Docker; incluye cookie, CSRF, body limit, batching y conteo SQL N+1. Documentar esquema/migraciones que requiere el servicio.
- **Explicación:** `src/db.ts` actualmente construye un pool `pg` global. Antes de escoger `pg-mem`, demostrar que soporta el SQL real de los servicios y esquema; no se verificó compatibilidad. Alternativas aprobables: inyección de un adapter de consultas o PostgreSQL de test local ya provisto, pero el criterio oficial exige que `npm test` no requiera Docker.
- **Pruebas:** aprobar diseño técnico antes de tocar `src/db.ts`.
- **Commit:** `spec: define integración persistente sin Docker`.

#### Commit 30 — `test: integración GraphQL con base aislada (rojo)`

- **Rama:** `feature/graphql-integracion-sin-docker`.
- **Archivos:** crear `tests/graphql.integracion.test.ts` y fixture/schema de test bajo la ruta confirmada por OpenSpec; modificar configuración sólo si es imprescindible.
- **Código:** probar `POST /graphql` real con Supertest, sesión/cookie, CSRF, límite de body, batching, crear y leer pedido persistido, reseña y conteo SQL en consulta de 20 pedidos con productos/mesas. Cada prueba resetea su almacenamiento de test.
- **Pruebas:** primero ejecutar y registrar fallos por ausencia del harness. `npm test` debe poder correr fuera de Docker.
- **Commit:** `test: agrega integración GraphQL con almacenamiento de prueba (rojo)`.

#### Commit 31 — `feat: inyecta almacenamiento aislado para integración`

- **Rama:** `feature/graphql-integracion-sin-docker`.
- **Archivos:** sólo según diseño y prueba; candidato `src/db.ts`, inicialización de app, `tests/helpers.ts`, configuración de Vitest/Node si se mantiene el runner actual. `package.json`/lock sólo si dependencia elegida y validada.
- **Código:** introduce interfaz/adaptador mínimo para que services usen query aislable; no reescribir reglas del dominio. Si `pg-mem` no soporta una consulta PostgreSQL usada por el servicio, abandonar esa opción antes de ampliar el cambio y actualizar spec con alternativa.
- **Explicación:** inyección de dependencia es apropiada para aislar DB; no añadir un repositorio paralelo por cada servicio si no aporta una frontera útil.
- **Pruebas:** integración completa, `npm test` sin Docker, E2E separado con Docker, typecheck, seguridad y N+1.
- **Commit:** `feat: ejecuta integración GraphQL sin Docker (verde)`.

#### Commit 32 — `refactor: elimina any del acceso tipado a base`

- **Rama:** `feature/graphql-integracion-sin-docker`.
- **Archivos:** `src/db.ts` y callsites que dependan del tipo genérico.
- **Código:** sustituir `QueryResultRow = any` por un tipo seguro compatible con `pg`, por ejemplo `QueryResultRow` como parámetro genérico predeterminado, tras comprobar tipos instalados; no usar `unknown` sin adaptar las filas. Eliminar el `eslint-disable` sólo al desaparecer la causa.
- **Explicación:** el proyecto exige TypeScript estricto y sin `any`; hoy `query<T extends QueryResultRow = any>` contradice literalmente el requisito.
- **Pruebas:** `npm run typecheck`, `npm test`, `npm run check:security`; buscar `any` en el código nuevo y resolver excepciones existentes justificadamente.
- **Commit:** `refactor: tipa el adaptador SQL sin any`.

### Bloque J — contrato del cliente web

#### Commit 33 — `spec: define manejo de errores en cliente GraphQL`

- **Rama:** `feature/graphql-frontend-contrato`.
- **Archivos:** `openspec/changes/cliente-graphql-errores/proposal.md`, `design.md`, `tasks.md`.
- **Código de especificación:** CA-25 define respuesta HTTP 200 con `errors`, visualización segura con `textContent`, preservación del carrito/estado ante mutación rechazada y el contrato cuando `data` es `null`.
- **Pruebas:** revisión previa.
- **Commit:** `spec: define contrato de errores del cliente GraphQL`.

#### Commit 34 — `test: errores GraphQL conservan estado del front (rojo)`

- **Rama:** `feature/graphql-frontend-contrato`.
- **Archivos:** tests frontend existentes o crear test enfocado siguiendo las herramientas instaladas (inspeccionar `package.json`, `playwright.config.ts` y tests antes de elegir ubicación).
- **Código:** simular respuesta real del cliente GraphQL con status 200 y `errors`; verificar validación Zod del contrato de respuesta, mensaje textual seguro y que el carrito permanezca. Verificar respuesta `data:null` de acuerdo con contrato.
- **Pruebas:** prueba automatizada focalizada roja. No añadir herramienta nueva si las herramientas actuales alcanzan.
- **Commit:** `test: preserva estado ante errores GraphQL (rojo)`.

#### Commit 35 — `feat: conserva errores y datos GraphQL nulos`

- **Rama:** `feature/graphql-frontend-contrato`.
- **Archivos:** `src/public/js/graphql.js` y consumidores sólo si la prueba requiere cambios.
- **Código:** si se confirma el bug observado (`data: cuerpo.data || {}`), cambiar a preservación explícita de null, manteniendo el manejo de `errors` y sin poner `fetch` fuera del módulo cliente. Adaptar tipos/contrato sin `any`.
- **Explicación:** `null` tiene significado en GraphQL, especialmente cuando falló la resolución de un campo.
- **Pruebas:** cliente, componentes, `npm run test:e2e`, `npm run typecheck` si cubre TS.
- **Commit:** `fix: preserva data nula en respuestas GraphQL`.

### Bloque K — documentación y evidencia que requieren observación humana

#### Commit 36 — `docs: registra comparación medida entre REST y GraphQL`

- **Rama:** `feature/graphql-evidencias-entrega`.
- **Archivos:** `docs/REST-VS-GRAPHQL.md`, `README.md`.
- **Código:** registrar con DevTools la misma pantalla/escenario en la versión REST y GraphQL, número de peticiones, bytes/tiempo si se miden, fecha, navegador y metodología. Incluir caché HTTP, semántica de códigos HTTP, subida de archivos (única ruta REST), y tradeoffs. Completar valores sólo después de observar; no inventar números ni screenshots.
- **Pruebas:** repetir ambos escenarios con cache configurada de forma comparable; guardar captura/nota bajo docs si el grupo tiene permiso y no contiene secretos.
- **Commit:** `docs: mide el cambio de peticiones REST a GraphQL`.

#### Commit 37 — `docs: completa reflexiones de seguridad GraphQL`

- **Rama:** `feature/graphql-evidencias-entrega`.
- **Archivos:** `docs/SEGURIDAD-GRAPHQL.md`.
- **Código:** para fallas 25–32, completar cuatro apartados por falla: qué es, cómo se observó en localhost, cómo se corrigió, qué test lo cubre. La base actual puede servir de reflexión técnica, pero “observación” debe describir una acción realmente realizada. Para producción usar `NODE_ENV=production`; comprobar introspección y sugerencias desactivadas sin publicar el servidor. Hacer cada comprobación manualmente, de a una; no escribir scripts de ataque ni apuntar fuera de localhost.
- **Pruebas:** enlazar nombre/archivo de test existente y comprobarlo con `npm run test:seguridad`; revisión de todas las ocho filas.
- **Commit:** `docs: completa observaciones de seguridad GraphQL`.

#### Commit 38 — `docs: agrega exportaciones auténticas de sesiones`

- **Rama:** `feature/graphql-evidencias-entrega`.
- **Archivos:** `docs/sesiones/` con al menos tres exportaciones reales; actualizar README si hace falta.
- **Código:** exportar de la herramienta realmente usada una sesión de especificación, una de implementación/TDD y una de seguridad. Revisar y quitar secretos/tokens antes de incluirlas. No redactar conversaciones retrospectivas como si fueran exportaciones.
- **Pruebas:** verificar que existan tres archivos y que cada uno corresponda a su sesión indicada.
- **Commit:** `docs: agrega sesiones reales de trabajo con IA`.

#### Commit 39 — `docs: enlaza video de recorrido TDD`

- **Rama:** `feature/graphql-evidencias-entrega`.
- **Archivos:** `README.md`.
- **Código:** después de que el grupo grabe el video de 3–5 minutos, añadir el link. Guion mínimo: spec/CA, commit del test rojo y su salida, implementación verde, error del agente detectado y corrección comprobable. No inventar link ni declarar un video que no se grabó.
- **Pruebas:** reproducir el enlace y comprobar acceso para correctores.
- **Commit:** `docs: enlaza video de evidencia TDD`.

#### Commit 40 — `docs: completa checklist de entrega y matriz de pruebas`

- **Rama:** `feature/graphql-evidencias-entrega`.
- **Archivos:** `README.md`, `openspec/changes/migrar-api-graphql/tasks.md`, `docs/USO-DE-IA.md`, `AGENTS.md` sólo si falta una regla exigida.
- **Código:** reflejar tareas completadas con enlaces a tests/commits reales; listar operaciones y ejemplos del SDL final; elegir y nombrar una sola herramienta SDD (OpenSpec en el repo actual); explicar cómo levantar y testear. Asegurar `AGENTS.md` prohíba editar tests para hacerlos pasar y ordene spec → test rojo → código verde.
- **Pruebas:** auditoría cruzada de cada checkbox; todo estado “done” enlaza evidencia.
- **Commit:** `docs: cierra checklist académico del TP final`.

## 6. Comandos de verificación

Desde `cafeteriaOrigenCiberseguridad/`:

```powershell
npm test
npm run test:seguridad
npm run check:security
npm run typecheck
npm run codegen
npm run test:e2e
git diff --check
```

`npm run test:todo` incluye tests heredados REST. No se debe declarar verde ni deshabilitarlo hasta migrar/reclasificar cada test. Para inspección puntual:

```powershell
rg --files src tests openspec docs
rg -n "fetch\(|fetch\s*=|calcularPrecio|reportePorOrigen|cliente:" src tests
git log --oneline --decorate -30
git status --short
```

`npm run codegen` se ejecuta después de cambios SDL; revisar `src/graphql/generated.ts` como archivo generado, no editarlo a mano. El `npm test` oficial debe acabar ejecutando suites unitarias, resolver e integración sin Docker; la arquitectura actual usa un pool PostgreSQL global, por lo que esa propiedad sólo se afirma después de implementar y probar el harness aislado.

## 7. Teoría aplicada y decisiones de diseño

- **Contrato GraphQL:** el SDL es la descripción tipada consultable de la API; Codegen deriva tipos de resolvers desde ese contrato. No se necesita OpenAPI para sustituir el endpoint GraphQL. OpenAPI puede documentar las rutas REST que permanecen (salud, CSRF si aplica, imágenes), si el equipo decide añadir ese artefacto.
- **Selección de campos:** las operaciones del front deben pedir únicamente campos de pantalla; valores de usuario viajan en variables. No interpolar valores dentro del documento.
- **Resolver y dominio:** resolvers coordinan validación, autorización, loaders y servicios. Las reglas de precio/total/estados permanecen en `services/`.
- **DataLoader:** patrón apropiado para agrupar cargas por request y evitar N+1; instancia por contexto, con test de conteo SQL. No compartir cache de loader entre usuarios o solicitudes.
- **Autorización:** verificar rol también en campos sensibles alcanzables por relaciones; ocultar un campo sensible con `null` cuando la política lo permite, o error `FORBIDDEN` si la operación debe rechazarse.
- **Límites de recursos:** profundidad, complejidad/listas, máximo `limit`, alias, batching y tamaño de body restringen vectores distintos. La API ya tiene límite de `limit` (máximo 50); si la rúbrica exige paginación navegable y no sólo limitar resultados, especificar por separado cursor/offset y continuar/hasNext. No ampliarlo sin CA y test.
- **Errores:** clasificar entradas, ausencia, autenticación, autorización y rate-limit con `extensions.code`; `formatError` no revela SQL, stack ni detalles internos.
- **Refactor:** sólo extraer abstracciones ante duplicación real. La inyección de dependencias en DB es útil para aislar pruebas; no introducir capas de repositorio redundantes donde `services/` ya es el límite de dominio.
- **REST residual:** upload multipart se mantiene en ruta dedicada; no se mueve a GraphQL. Salud y middleware de sesión/CSRF conservan sus responsabilidades.

## 8. Evidencia SDD/TDD y uso de IA

La rama contiene commits `spec` → `test (rojo)` → `feat (verde)` para parte del trabajo, pero no se puede fabricar retrospectivamente la aprobación previa de cada funcionalidad ya implementada. Ser transparente en la entrega y usar el proceso estricto para cada cambio restante.

`docs/USO-DE-IA.md` debe tener al menos cinco entradas verdaderas, cada una con solicitud, respuesta del agente, riesgo/error detectado, cómo se detectó y corrección. Al menos dos entradas cubren fallas 25–32. `docs/sesiones/` debe contener tres exportaciones genuinas. Los trailers de coautoría sólo se agregan a commits donde la herramienta realmente participó y su identidad está disponible. El video requiere participación del grupo; la guía no reemplaza esa evidencia.

## 9. Checklist final de aceptación

- [ ] Cada funcionalidad pendiente tiene OpenSpec previo con CA numerados, SDL, errores, diseño de seguridad y tareas comprobables.
- [ ] Cada CA nuevo tiene test nombrado; el commit rojo precede a su implementación verde y la salida está disponible.
- [ ] Apollo Server 4, `graphql` 16, TypeScript strict, Codegen desde SDL, sin `any` en código de aplicación/resolvers.
- [ ] Toda funcionalidad de dominio requerida está disponible por `POST /graphql`; mutaciones no funcionan por GET.
- [ ] Catálogo usa filtros parametrizados y `precio` del servicio `calcularPrecio()`.
- [ ] Crear pedido valida límites, total y errores; consulta por ID es pública; transiciones respetan la máquina de estados.
- [ ] Campos sensibles, listas y operaciones admin autorizan en servidor; no hay auto-cambio de rol.
- [ ] Sesión/cookie, CSRF, upload de imagen, reseñas seguras y errores genéricos conservan las garantías del TP4.
- [ ] DataLoader reduce el N+1 y un test cuenta consultas SQL.
- [ ] Fallas 25–32 tienen corrección automatizada y observación manual documentada con veracidad.
- [ ] Frontend usa un solo cliente, operaciones nombradas, variables, campos mínimos y muestra errores con `textContent` conservando estado.
- [ ] Los contratos de operaciones del frontend se validan con Zod; las mutaciones validan sus entradas con Zod en los resolvers.
- [ ] Barra muestra cola, permite avanzar estados y actualiza según la especificación temporal.
- [ ] Todos los tests REST funcionales que siguen teniendo sentido tienen reemplazo GraphQL; excepciones justificadas en PR.
- [ ] `npm test` funciona sin Docker; `npm run test:seguridad`, `npm run check:security` y `npm run test:e2e` pasan.
- [ ] README contiene arranque, comandos, esquema final y ejemplos; `docs/SEGURIDAD-GRAPHQL.md` tiene 8 reflexiones; `docs/REST-VS-GRAPHQL.md` contiene mediciones reales.
- [ ] Hay al menos tres exportaciones reales, cinco entradas honestas en `docs/USO-DE-IA.md`, video enlazado de 3–5 minutos y revisión por integrante en cada PR.
- [ ] No se publicó nada al remoto sin autorización expresa.
