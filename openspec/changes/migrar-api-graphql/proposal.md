# Migrar Cafetería Origen a GraphQL

## Motivo

Las pantallas requieren datos distintos y la API REST obliga a sumar llamadas y
rutas específicas. La migración debe conservar la seguridad y las reglas de
negocio del TP4.

## Alcance

Reemplazar las rutas REST funcionales por Apollo Server 4 en `POST /graphql`,
migrar sitio y panel, sumar la cola de barra, mantener sesión, servicios,
healthcheck y subida de imágenes, y cubrir el contrato con pruebas y límites de
seguridad.

## Fuera de alcance

La carga de archivos se mantiene REST. La migración opcional del menú React del
TP3 no bloquea la entrega base.

