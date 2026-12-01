# Seguridad GraphQL: fallas 25–32

Los controles automatizados listados abajo se ejecutan contra localhost en la suite GraphQL. La observación manual desde la interfaz aún está pendiente; no se presenta como realizada. Los límites se aplican en `src/graphql/seguridad.ts`, el montaje HTTP en `src/app.ts` y la configuración Apollo en `src/graphql/servidor.ts`.

## 25. Introspección abierta en producción

- **Qué es:** permitir descargar el esquema interno desde un servidor productivo.
- **Observación:** pendiente de ejecutar manualmente contra una instancia con `NODE_ENV=production`.
- **Corrección:** Apollo desactiva introspección en producción y no instala Sandbox/Playground.
- **Test:** `CA-11` en `tests/graphql.produccion.test.ts`.

## 26. Abuso de alias

- **Qué es:** repetir campos de login con alias para multiplicar intentos dentro de un POST.
- **Observación:** el validador HTTP rechaza más de diez alias; el limitador unitario cuenta cada intento de login.
- **Corrección:** máximo diez alias y rate limit dentro del resolver por intento.
- **Test:** `tests/graphql.seguridad-http.test.ts` y `tests/graphql.limiter.test.ts`.

## 27. Consultas profundas

- **Qué es:** anidar relaciones hasta disparar trabajo recursivo y consultas al servidor.
- **Observación:** el test envía una relación anidada que supera seis niveles y recibe `TOO_MANY_REQUESTS`.
- **Corrección:** límite máximo de profundidad seis.
- **Test:** `CA-12` en `tests/graphql.seguridad-http.test.ts`.

## 28. Consultas costosas

- **Qué es:** pedir muchos campos o listas para concentrar trabajo en una sola operación.
- **Observación:** el test supera el presupuesto de campos configurado y recibe `TOO_MANY_REQUESTS`.
- **Corrección:** límite de costo de 200 campos y límite de 50 en argumentos `limit`.
- **Test:** `CA-12` y `CA-13` en `tests/graphql.seguridad-http.test.ts`.
- **Pendiente:** medir costo ponderado por cardinalidad de listas; el contador actual suma campos, no multiplica por el tamaño solicitado.

## 29. Batching sin límite

- **Qué es:** enviar múltiples operaciones en un arreglo para evadir límites por petición.
- **Observación:** el test envía un arreglo de operaciones y verifica rechazo.
- **Corrección:** batching HTTP queda deshabilitado.
- **Test:** `CA-13` en `tests/graphql.seguridad-http.test.ts`.

## 30. Autorización por campo ausente

- **Qué es:** llegar a datos privados a través de una relación cuyo campo no controla permisos.
- **Observación:** se consulta `pedido { mesa { pedidos { id } } }` como anónimo y no se entregan los pedidos.
- **Corrección:** `Mesa.pedidos` ejecuta su propio control de rol además de `Query.pedidos`.
- **Test:** `CA-14` en `tests/graphql.campo-sensible.test.ts`.

## 31. Sugerencias que filtran el esquema

- **Qué es:** revelar nombres de operaciones privadas en errores de validación.
- **Observación:** test de producción consulta un campo inexistente y comprueba que el nombre real no aparezca en la sugerencia.
- **Corrección:** `hideSchemaDetailsFromClientErrors` en producción.
- **Test:** `CA-11` en `tests/graphql.produccion.test.ts`.

## 32. Tamaño de petición sin límite

- **Qué es:** forzar al parser a procesar documentos de gran tamaño.
- **Observación:** el test envía un documento mayor a 100 KB y recibe HTTP 413.
- **Corrección:** body parser de GraphQL limitado a 100 KB antes del middleware Apollo.
- **Test:** `CA-13` en `tests/graphql.seguridad-http.test.ts`.
