# ☕ Cafetería Origen — proyecto didáctico de Ciberseguridad

> Sitio web + API de una cafetería de especialidad para el práctico de
> **Redes y Seguridad (Programación IV)**. La versión inicial tenía fallas
> deliberadas; esta copia incorpora correcciones de seguridad.
>
> La historia es la de **Valentina**, que abrió una cafetería de especialidad y
> necesita ordenar los pedidos que hoy anota en un cuaderno.

El sitio web y la API permiten gestionar el catálogo, los pedidos y los
reportes. Las pruebas funcionales y de seguridad verifican esta versión.

---

## 1. Levantar el proyecto

Requisitos: **Docker Desktop** (o Docker Engine + Compose v2).

Antes del primer arranque, generá `.env` desde la plantilla. En PowerShell,
desde la carpeta del proyecto, ejecutá:

```powershell
.\scripts\generar-env.ps1
```

El script crea siete secretos aleatorios únicos: cinco para las cuentas
iniciales y dos para PostgreSQL. No sobrescribe un `.env` existente. En otros
entornos, copiá `.env.example` a `.env` y completá los siete valores con
secretos aleatorios de al menos 24 caracteres. La app se niega a iniciar si las
claves iniciales siguen vacías. `.env` está excluido de Git.

```bash
cd cafeteriaOrigenCiberseguridad
docker compose up -d --build
```

| Qué | Dónde |
|---|---|
| Sitio web | http://localhost:8080 |
| Panel de administración | http://localhost:8080/admin.html |
| API GraphQL | http://localhost:8080/graphql |
| Healthcheck | http://localhost:8080/api/salud |

> **Si el puerto 8080 está ocupado** (es muy común en máquinas con varios
> proyectos): `export APP_PORT=8090` (Linux/macOS) o `$env:APP_PORT=8090`
> (PowerShell) antes de `docker compose up -d`.

Otros comandos:

```bash
docker compose ps              # estado de los contenedores
docker compose logs -f app     # logs de la aplicación
docker compose restart app     # reiniciar tras editar código
docker compose down            # bajar los contenedores
docker compose down -v         # bajar TODO y borrar la base (volumen)
```

### Editar código

El código está **montado desde el host** (`./src`, `./tests`, `./scripts`), así que
se edita con el IDE y el contenedor toma los cambios al reiniciar:

```bash
docker compose restart app
```

### Correr los tests

Comandos vigentes para esta rama GraphQL:

| Comando | Qué mide |
|---|---|
| `npm test` | Unitarios, resolvers e integración GraphQL automatizados |
| `npm run test:seguridad` | Controles de seguridad GraphQL y TP4 |
| `npm run test:e2e` | Recorridos del sitio y la cola contra Docker |

```bash
npm test
npm run test:seguridad
npm run test:e2e
```

Las suites funcionales REST originales se conservan como referencia, pero aún
no están migradas: sus llamadas apuntan a rutas que esta rama retiró. No usar
`npm run test:todo` como evidencia de la migración hasta completar ese trabajo.
Las pruebas GraphQL ejecutables están en `tests/graphql.*.test.ts`.

### Correr la checklist de seguridad

```bash
docker compose exec app npm run check:security
```

Devuelve **1** mientras queden controles críticos sin cubrir. Es el **análisis
estático** que complementa a la batería: mira el código, no ejecuta ataques.
El objetivo es que termine en `✔` sin que se rompan los tests.

---

## 2. Usuarios de prueba

| Usuario | Rol | Qué sirve para |
|---|---|---|
| `admin` | admin | Administración |
| `valentina` | admin | Dueña del negocio |
| `barista` | barista | Personal de barra |
| `mozo` | mozo | Personal de sala |
| `cliente` | cliente | Comprobar restricciones de rol |

Las contraseñas iniciales se configuran mediante cinco variables `*_INITIAL_PASSWORD` en `.env`. La base almacena hashes bcrypt. Cambiar estas variables después de crear las cuentas no rota las contraseñas ya existentes.

---

## 3. Estructura

```
cafeteria-origen/
├── docker-compose.yml          # app + base de datos, red propia (10.89.0.0/24)
├── Dockerfile
├── tsconfig.json               # configuración de TypeScript
├── docker/initdb/              # esquema SQL + usuario de mínimos privilegios
├── src/
│   ├── server.ts               # arranque
│   ├── app.ts                  # Express, middlewares, rutas
│   ├── config.ts               # valida la configuración y carga secretos desde variables de entorno
│   ├── db.ts                   # pool de PostgreSQL
│   ├── catalogo.ts             # catálogo y cálculo de precios
│   ├── inicializar.ts          # carga inicial de datos
│   ├── tipos.ts                # tipos compartidos (filas de la base, sesión)
│   ├── middleware/             # sesión, auth, errores
│   ├── services/               # lógica de negocio  ← inyecciones SQL
│   ├── routes/                 # endpoints REST
│   └── public/                 # el sitio web (HTML + CSS + JS)
├── tests/                      # tests funcionales (npm test)
│   ├── productos.test.ts
│   ├── pedidos.test.ts
│   ├── auth.test.ts
│   ├── reportes.test.ts
│   ├── seguridad.test.ts            # batería de seguridad (npm run test:seguridad)
│   ├── seguridad-login.test.ts      # (aislada: usa el rate limiter)
│   └── seguridad-fuerza-bruta.test.ts
└── scripts/check-security.ts   # checklist de seguridad (npm run check:security)
```

---

## 4. API

El dominio se consume exclusivamente por `POST /graphql`. El SDL vigente está en
[`src/graphql/schema.graphql`](src/graphql/schema.graphql); los tipos TypeScript
se regeneran con `npm run codegen`. Se conservan `GET /api/salud` y
`POST /api/admin/imagenes` (la carga de archivos queda en REST).

Ejemplo de consulta nombrada:

```graphql
query MenuOrigen {
  productos(filtro: { tipo: EXPRESO, origen: "Colombia" }) {
    id nombre precio variedad { nombre }
  }
}
```

Ejemplo de pedido con variables:

```graphql
mutation CrearPedido($input: NuevoPedidoInput!) {
  crearPedido(input: $input) { id estado total mesa { numero } }
}
```

```json
{ "input": { "mesaId": 4, "items": [{ "productoId": "5", "cantidad": 2 }] } }
```

### Operaciones del contrato

Todas las operaciones llevan nombre y se envían como `POST /graphql` con
`Content-Type: application/json`. Los valores dinámicos viajan en `variables`;
no se concatenan al documento GraphQL. Los límites de listas son de 50 filas
como máximo.

Consultas disponibles:

```graphql
query Productos($filtro: FiltroProductos, $limit: Int) {
  productos(filtro: $filtro, limit: $limit) { id tipo nombre precio variedad { nombre descripcion } }
}

query Producto($id: ID!) { producto(id: $id) { id nombre precio } }
query Pedido($id: ID!) { pedido(id: $id) { id estado total creadoEn items { cantidad subtotal producto { id nombre precio } } mesa { numero } } }
query Pedidos($mesaId: Int, $estado: EstadoPedido, $limit: Int) { pedidos(mesaId: $mesaId, estado: $estado, limit: $limit) { id estado total creadoEn mesa { numero } } }
query Resenas($limit: Int) { resenas(limit: $limit) { id autor texto puntaje creadaEn } }
query ReportePorOrigen($desde: String, $hasta: String) { reportePorOrigen(desde: $desde, hasta: $hasta) { origen unidades facturado pedidos } }
query Usuarios($limit: Int) { usuarios(limit: $limit) { id usuario rol } }
query Yo { yo { id usuario rol } }
```

Mutaciones disponibles:

```graphql
mutation Login($usuario: String!, $contrasena: String!) { login(usuario: $usuario, contrasena: $contrasena) { id usuario rol } }
mutation Logout { logout }
mutation CrearPedido($input: NuevoPedidoInput!) { crearPedido(input: $input) { id estado total mesa { numero } } }
mutation CambiarEstadoPedido($id: ID!, $estado: EstadoPedido!) { cambiarEstadoPedido(id: $id, estado: $estado) { id estado } }
mutation CrearResena($texto: String!, $puntaje: Int!) { crearResena(texto: $texto, puntaje: $puntaje) { id autor texto puntaje creadaEn } }
mutation CambiarRol($usuarioId: ID!, $rol: Rol!) { cambiarRol(usuarioId: $usuarioId, rol: $rol) { id usuario rol } }
mutation ProbarConexion($host: String!) { probarConexion(host: $host) }
mutation CrearProducto($input: ProductoInput!) { crearProducto(input: $input) { id nombre precio } }
mutation ActualizarProducto($id: ID!, $input: ProductoInput!) { actualizarProducto(id: $id, input: $input) { id nombre precio } }
mutation EliminarProducto($id: ID!) { eliminarProducto(id: $id) { id nombre } }
mutation CambiarContrasena($nueva: String!) { cambiarContrasena(nueva: $nueva) { id usuario rol } }
```

Las entradas de cada operación se pasan como variables JSON. Por ejemplo,
`CrearPedido` usa `{"input":{"mesaId":4,"items":[{"productoId":"5","cantidad":2}]}}`.
Las operaciones de producto administrativo reciben `ProductoInput` con
`nombre`, `tipo`, `origen`, `tamanio`, `gramosCafe`, `precioBase`,
`precioPorGramo` y `descripcion`. `CambiarEstadoPedido` usa los estados
`PENDIENTE`, `EN_PREPARACION`, `LISTO`, `ENTREGADO` o `CANCELADO`.

Los errores de dominio esperados usan `BAD_USER_INPUT`, `NOT_FOUND`,
`UNAUTHENTICATED`, `FORBIDDEN` o `TOO_MANY_REQUESTS` en
`errors[].extensions.code`. `reportePorOrigen`, `usuarios`, `cambiarRol`,
`probarConexion` y las mutaciones de administración de productos requieren
rol `ADMIN`; las operaciones de pedidos de personal requieren sesión y rol
autorizado. `resetear` y `sembrar` sólo existen en el esquema `NODE_ENV=test`.

Los errores de negocio se leen en `errors[].extensions.code`. Las operaciones
administrativas controlan permisos en sus resolvers y los campos de relaciones
sensibles verifican el rol de manera independiente.

```bash
npm run codegen
npm run typecheck
npm test
npm run test:seguridad
npm run check:security
npm run test:e2e
```

`npm run test:e2e` usa `docker-compose.e2e.yml`, un volumen de base aislado,
`NODE_ENV=test` y las mutaciones de fixtures ausentes en producción. Lee la
contraseña de barista desde `.env`; nunca la imprime.

Las suites REST heredadas todavía requieren migración y base de pruebas; no son
parte de los comandos unitarios GraphQL anteriores.

### Reglas de negocio

`total de un pedido = Σ (calcularPrecio(producto) × cantidad)`
`calcularPrecio = gramos × precioPorGramo + precioBase`

Precio por gramo: Brasil 140 · Colombia 180 · Etiopía 240.
Precio base: espresso 2500 · filtrado 3200 · muffin 2500 · torta 4200.

El catálogo son **20 productos**: 9 espressos + 9 filtrados + 2 de pastelería.

---

## 5. Vulnerabilidades de la versión inicial

Están alineadas con las planillas de seguridad del apunte y con OWASP Top 10.
La tabla conserva el inventario de la consigna y describe el punto de partida,
no el estado corregido de esta copia. El **inventario detallado** está en
[`VULNERABILIDADES.md`](docs/VULNERABILIDADES.md).

| # | Falla | Dónde | Control del checklist |
|---|---|---|---|
| 1 | **Inyección SQL** en el login | `services/usuarios.service.ts` | SQLI-01/02 |
| 2 | **Inyección SQL** en los filtros del catálogo | `services/catalogo.service.ts` | SQLI-01/02 |
| 3 | **Inyección SQL** en el filtro por mesa | `services/pedidos.service.ts` | SQLI-01/02 |
| 4 | **Inyección SQL** en el reporte por origen | `services/reportes.service.ts` | SQLI-01/02 |
| 5 | **XSS reflejado** en el buscador y en los mensajes de error | `public/js/app.js`, `routes/` | XSS-01/02 |
| 6 | **XSS almacenado** en las reseñas | `public/js/app.js` | XSS-01/02 |
| 7 | **XSS de DOM** en el panel | `public/js/admin.js` | XSS-01 |
| 8 | **CSRF** en todos los formularios que cambian estado | `routes/` | CSRF-01/02 |
| 9 | **Validación débil**: cantidades negativas, sin límites | `services/pedidos.service.ts` | VAL-01/02/03 |
| 10 | **Subida de archivos sin restricciones** (ni extensión, ni MIME, ni tamaño) | `routes/admin.routes.ts` | VAL-04/05 |
| 11 | **Contraseñas en texto plano** | `services/usuarios.service.ts`, `inicializar.ts` | AUTH-01/02/03 |
| 12 | **Sin protección contra fuerza bruta** | `routes/auth.routes.ts` | AUTH-04 |
| 13 | **Cookie de sesión sin HttpOnly/Secure/SameSite** | `middleware/sesion.ts` | AUTH-05/06 |
| 14 | **ID de sesión predecible** (contador) | `middleware/sesion.ts` | AUTH-07/08 |
| 15 | **Sesiones que nunca expiran** | `middleware/sesion.ts` | AUTH-09/10 |
| 16 | **Logout que no invalida la sesión en el servidor** | `routes/auth.routes.ts` | AUTH-11 |
| 17 | **Enumeración de usuarios** en el login | `routes/auth.routes.ts` | AUTH-12 |
| 18 | **Autorización ausente**: cualquier usuario entra al panel | `routes/admin.routes.ts` | AUTH-14 |
| 19 | **Escalada de privilegios**: cualquiera se cambia el rol a admin | `routes/admin.routes.ts` | AUTH-15 |
| 20 | **Inyección de comandos** en "probar conexión" | `routes/admin.routes.ts` | CMD-01/02/03 |
| 21 | **Exposición de secretos** por `/api/_diagnostico` | `routes/debug.routes.ts` | CFG-03/04 |
| 22 | **Stack traces al cliente** | `middleware/errores.ts` | VAL-06 |
| 23 | **Sin cabeceras de seguridad** (helmet, CSP) | `app.ts` | XSS-03 / CFG-01 |
| 24 | **Base de datos sin contraseña y con el superusuario** | `docker-compose.yml` | SQLI-03/05 |

Los detalle de cada falla, cómo observarlas **sin automatizar** y cómo
corregirlas están en:

- **[`VULNERABILIDADES.md`](docs/VULNERABILIDADES.md)** — **catálogo completo** con la
  ubicación exacta (archivo y línea) de las 28 fallas, por qué ocurre cada una,
  cómo se observa a mano y qué control del checklist cubre.
- **[`GUIA-PRACTICA.md`](docs/GUIA-PRACTICA.md)** — para los alumnos.


Cada falla de la tabla tiene además **un test que la detecta** en
`npm run test:seguridad`. El mapeo falla → test está en
[`VULNERABILIDADES.md`](docs/VULNERABILIDADES.md) (columna *Test que la detecta*).

---

## 6. Reglas de la práctica

El apunte es explícito: **se observa y se defiende, no se automatiza**.

- Todo se hace **contra la instalación local** (`localhost`). Nunca contra sistemas ajenos.
- **No se escriben scripts que automatiquen ataques** (ni de fuerza bruta, ni de CSRF).
  La observación es manual, desde la interfaz.
- Cada práctica va acompañada de una **reflexión**: ¿qué habría que cambiar en un
  proyecto real para que esto no pasara?

---

## 7. Entregables del alumno

Copiar el link del repositorio en [`Documento de Google Sheet`](https://docs.google.com/spreadsheets/d/1pDqMmQXn5BgECrv8xF_jXD2uE_Iyz9xq38HmnOxnvBU/edit?gid=0#gid=0)
