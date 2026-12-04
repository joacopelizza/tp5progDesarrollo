import { after, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import type { Request, Response } from 'express';
import app from '../src/app';
import * as db from '../src/db';
import { crearServidorGraphQL } from '../src/graphql/servidor';
import { crearLoaders } from '../src/graphql/loaders';
import { resolvers } from '../src/graphql/resolvers';
import type { Resolvers } from '../src/graphql/generated';
import type { ContextoGraphQL } from '../src/graphql/contexto';

after(async () => {
  await db.pool.end();
});

describe('Protecciones HTTP GraphQL', () => {
  it('CA-12: rechaza una operación con más de diez alias', async () => {
    const campos = Array.from({ length: 11 }, (_valor, indice) => `alias${indice}: __typename`).join('\n');
    const respuesta = await request(app).post('/graphql').send({ query: `query MuchosAlias { ${campos} }` });

    assert.ok(respuesta.status >= 400);
    assert.equal(respuesta.body.errors?.[0]?.extensions?.code, 'TOO_MANY_REQUESTS');
  });

  it('CA-12: rechaza consultas más profundas que seis niveles', async () => {
    const query = `query ConsultaProfunda {
      pedido(id: "1") { mesa { pedidos { mesa { pedidos { mesa { pedidos { id } } } } } } }
    }`;
    const respuesta = await request(app).post('/graphql').send({ query });

    assert.ok(respuesta.status >= 400);
    assert.equal(respuesta.body.errors?.[0]?.extensions?.code, 'TOO_MANY_REQUESTS');
  });

  it('CA-12: rechaza operaciones cuyo costo supera el máximo', async () => {
    const campos = Array.from({ length: 201 }, () => '__typename').join('\n');
    const respuesta = await request(app).post('/graphql').send({ query: `query CostoAlto { ${campos} }` });

    assert.ok(respuesta.status >= 400);
    assert.equal(respuesta.body.errors?.[0]?.extensions?.code, 'TOO_MANY_REQUESTS');
  });

  it('CA-12: pondera el costo por listas anidadas aunque el documento tenga pocos campos', async () => {
    const lista = `pedidos(limit: 50) {
      items { cantidad subtotal producto { id nombre precio descripcion tamanio variedad { nombre descripcion } } }
    }`;
    const respuesta = await request(app).post('/graphql').send({
      query: `query ListasCostosas { primera: ${lista} segunda: ${lista} }`,
    });

    assert.ok(respuesta.status >= 400);
    assert.equal(respuesta.body.errors?.[0]?.extensions?.code, 'TOO_MANY_REQUESTS');
  });

  it('CA-12: permite la consulta de cola usada por la pantalla de barra', async () => {
    const mapa: Resolvers = {
      ...resolvers,
      Query: { ...resolvers.Query, pedidos: () => [] },
    };
    const servidor = crearServidorGraphQL('development', mapa);
    await servidor.start();
    try {
      const resultado = await servidor.executeOperation({
        query: `query ColaBarra {
          pendientes: pedidos(estado: PENDIENTE, limit: 50) {
            id estado creadoEn mesa { numero } items { cantidad subtotal producto { nombre } }
          }
          enPreparacion: pedidos(estado: EN_PREPARACION, limit: 50) {
            id estado creadoEn mesa { numero } items { cantidad subtotal producto { nombre } }
          }
        }`,
      }, {
        contextValue: {
          request: {} as Request,
          response: {} as Response,
          usuario: { id: 1, username: 'barista', rol: 'barista', nombre: 'Barista' },
          loaders: crearLoaders(),
        } satisfies ContextoGraphQL,
      });
      assert.equal(resultado.body.kind, 'single');
      if (resultado.body.kind !== 'single') throw new Error('Se esperaba una respuesta individual.');
      assert.equal(resultado.body.singleResult.errors, undefined);
    } finally {
      await servidor.stop();
    }
  });

  it('CA-13: no permite pedir más de 50 elementos en una lista paginada', async () => {
    const respuesta = await request(app).post('/graphql').send({
      query: 'query LimiteExcesivo { pedidos(limit: 51) { id } }',
    });

    assert.ok(respuesta.status >= 400);
    assert.equal(respuesta.body.errors?.[0]?.extensions?.code, 'BAD_USER_INPUT');
  });

  it('CA-8: exige JSON o un header especial para prevenir CSRF', async () => {
    const respuesta = await request(app).post('/graphql')
      .type('form')
      .send({ query: 'query Origen { __typename }' });

    assert.ok(respuesta.status >= 400);
  });

  it('CA-13: rechaza batching HTTP y mutaciones enviadas por GET', async () => {
    const batch = await request(app).post('/graphql').send([{ query: 'query Uno { __typename }' }]);
    assert.ok(batch.status >= 400);

    const getMutation = await request(app).get('/graphql')
      .query({ query: 'mutation LogoutPorGet { logout }' });
    assert.ok(getMutation.status >= 400);
  });

  it('CA-13: limita el cuerpo HTTP a 100 KB', async () => {
    const query = `query DocumentoGrande { __typename } ${' '.repeat(101 * 1024)}`;
    const respuesta = await request(app).post('/graphql').send({ query });

    assert.equal(respuesta.status, 413);
  });
});
