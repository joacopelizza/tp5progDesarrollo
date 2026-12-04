# Diseño

## Arquitectura

- SDL en `src/graphql/schema.graphql`; tipos TypeScript generados con GraphQL
  Code Generator.
- Apollo Server 4 montado sobre Express 4 con `expressMiddleware`.
- `contexto.ts` adapta la sesión existente y crea DataLoaders por petición.
- Resolvers organizados por tipo. Cada resolver sensible autoriza su campo y
  delega la lógica de negocio a `services/`.
- `seguridad.ts` limita alias, profundidad y costo; oculta errores internos.
- El costo combina un tope sintáctico de 200 campos y 12.000 unidades ponderadas:
  listas multiplican sus campos anidados por `limit` (50 si es variable) y
  `Pedido.items` usa un máximo de 20.
- Las listas GraphQL acotan su cantidad máxima tanto en el resolver como en la
  consulta SQL parametrizada. No basta con cortar filas después de leerlas.
- El resolver de catálogo pasa el límite de GraphQL a `catalogo.listar`; el
  límite por defecto es 50 y queda parametrizado junto con los filtros.
- El SDL de pruebas extiende `Mutation` con `resetear` y `sembrar` sólo bajo
  `NODE_ENV=test`; las operaciones limpian y cargan la base de pruebas.
- El límite del cuerpo HTTP es 100 KB; batching se desactiva o se limita a cinco
  operaciones. Producción desactiva introspección, Sandbox y sugerencias.
- Frontend: todas las llamadas GraphQL pasan por `public/js/graphql.js`, con
  documentos nombrados, variables, errores seguros y `textContent`.

## Criterios de aceptación

- **CA-1:** Dado el servidor iniciado, cuando se consulta `POST /graphql`,
  entonces se ejecuta el esquema GraphQL; las mutaciones por GET se rechazan.
- **CA-2:** Dado un filtro válido, cuando se consulta `productos`, entonces se
  aplican tipo, origen, texto y precio máximo con SQL parametrizado; `producto`
  desconocido devuelve `null`.
- **CA-3:** Dado un producto, cuando se pide `precio`, entonces el valor proviene
  de `calcularPrecio()`.
- **CA-4:** Dado un pedido válido de 1 a 20 ítems y cantidades de 1 a 20,
  cuando se ejecuta `crearPedido`, entonces el total se calcula en servicios y
  el estado inicial es `PENDIENTE`; referencias inexistentes son
  `BAD_USER_INPUT`.
- **CA-5:** Dado un id, cuando un visitante consulta `pedido`, entonces obtiene
  estado, ítems y total; un id inexistente produce `NOT_FOUND`.
- **CA-6:** Dado personal autenticado, cuando consulta o cambia pedidos,
  entonces sólo accede a roles permitidos y transiciones válidas; otros roles
  reciben `UNAUTHENTICATED`/`FORBIDDEN` y estados inválidos
  `BAD_USER_INPUT`.
- **CA-7:** Dado un usuario autenticado, cuando crea reseña, entonces texto de
  1–500 caracteres y puntaje entero 1–5 se validan y se almacenan tal cual;
  datos inválidos reciben `BAD_USER_INPUT`.
- **CA-8:** Dado login/logout, cuando se ejecutan, entonces usan la cookie de
  sesión existente; `yo` devuelve usuario o null y los errores de login son
  indistinguibles.
- **CA-9:** Dado un usuario no admin, cuando accede a administración, entonces
  recibe `FORBIDDEN`; admin no puede cambiar su propio rol. `probarConexion`
  acepta sólo hosts permitidos sin shell.
- **CA-10:** Dada una consulta de 20 pedidos con relaciones, cuando se resuelve,
  entonces DataLoader evita consultas SQL por ítem.
- **CA-11:** Dado `NODE_ENV=production`, cuando se pide introspección o campos
  desconocidos, entonces no se expone el esquema ni sugerencias.
- **CA-12:** Dada una operación con exceso de alias, profundidad o costo, cuando
  se envía, entonces se rechaza con código seguro; cada campo de login que se
  ejecuta consume un intento individual, aunque esté aliased en la operación.
- **CA-13:** Dado un POST con batching por encima del máximo o cuerpo mayor a
  100 KB, cuando se procesa, entonces se rechaza antes de ejecutar resolvers.
- **CA-14:** Dada una query pública que navega a `Mesa.pedidos`, cuando el rol no
  está autorizado, entonces el resolver del campo rechaza el acceso.
- **CA-15:** Dado el sitio y panel migrados, cuando usan la API, entonces sólo el
  módulo cliente hace `fetch`, usa variables, revisa `errors` y conserva estado.
- **CA-16:** Dado personal de barra, cuando abre `barra.html`, entonces ve
  pendientes/en preparación en una consulta y puede avanzar estados; refresca
  cada 10 segundos. Tras una mutación exitosa, espera su respuesta, vuelve a
  consultar la cola y retira de ella los pedidos que pasaron a `LISTO`.

## Errores

Usar `BAD_USER_INPUT`, `NOT_FOUND`, `UNAUTHENTICATED`, `FORBIDDEN`,
`TOO_MANY_REQUESTS` e `INTERNAL_SERVER_ERROR` según corresponda. Los errores
esperados no se convierten en errores internos. `formatError` no devuelve SQL,
stack ni detalles internos.

## Riesgos de seguridad

Conservar las 24 correcciones del TP4. Prevenir abuso de alias, profundidad,
costo, batching, relaciones sin autorización, sugerencias de esquema,
introspección en producción y cuerpos excesivos. No reflejar datos del usuario
en errores; mostrar texto usando `textContent`.

