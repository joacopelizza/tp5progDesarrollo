# REST vs. GraphQL

La API del dominio se concentra en `POST /graphql`; se conservan `GET /api/salud` y `POST /api/admin/imagenes`.

| Tema | REST (TP4) | GraphQL (TP final) |
|---|---|---|
| Caché HTTP | GET podía usar caché HTTP por URL; mutaciones tenían sus verbos y respuestas propios. | Las consultas también viajan por POST y no aprovechan automáticamente la caché HTTP por URL. |
| Códigos de estado | 200, 400, 401, 403, 404 y otros describían el resultado. | Los errores de negocio se comunican en `errors[].extensions.code`; el HTTP puede ser 200. Los errores de parseo/tamaño pueden usar HTTP no exitoso. |
| Subida de archivos | Ruta REST multipart/base64 con límites y validaciones TP4. | Se conserva REST en `/api/admin/imagenes`; el archivo no se envía por GraphQL. |
| Pedidos con productos y mesa | La pantalla necesitaba la llamada de pedido y llamadas adicionales para relaciones. | La consulta selecciona pedido, ítems, productos y mesa en una operación; DataLoader agrupa SQL repetido. |

## Medición de peticiones con DevTools

No hay medición DevTools registrada en este entorno, así que no se inventa una cantidad. Para completar la comparación, abrir Network, vaciar el registro y cargar la misma pantalla de pedidos en TP4 y en esta rama; anotar requests, incluyendo solicitudes auxiliares, y guardar captura o valores aquí.

| Versión | Requests de red observados | Contexto/captura |
|---|---:|---|
| TP4 REST | Pendiente | Pendiente |
| GraphQL | Pendiente | Pendiente |
