import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { Request, Response } from 'express';
import type { ContextoGraphQL } from '../src/graphql/contexto';
import { crearLoaders } from '../src/graphql/loaders';
import { crearServidorGraphQL } from '../src/graphql/servidor';

let resets = 0;
let siembras = 0;
const servidores = [
  crearServidorGraphQL('test', undefined, {
    resetear: async () => { resets += 1; return true; },
    sembrar: async () => { siembras += 1; return true; },
  }),
  crearServidorGraphQL('production'),
];

before(async () => {
  await Promise.all(servidores.map((servidor) => servidor.start()));
});

after(async () => {
  await Promise.all(servidores.map((servidor) => servidor.stop()));
});

describe('Fixtures de base para pruebas', () => {
  it('CA-17: resetear y sembrar existen sólo en el esquema test', async () => {
    const contexto: ContextoGraphQL = {
      request: {} as Request,
      response: {} as Response,
      usuario: null,
      loaders: crearLoaders(),
    };
    const resultado = await servidores[0]!.executeOperation({
      query: 'mutation Fixtures { resetear sembrar }',
    }, { contextValue: contexto });

    assert.equal(resultado.body.kind, 'single');
    if (resultado.body.kind !== 'single') throw new Error('Se esperaba una respuesta individual.');
    assert.equal(resultado.body.singleResult.data?.resetear, true);
    assert.equal(resultado.body.singleResult.data?.sembrar, true);
    assert.equal(resets, 1);
    assert.equal(siembras, 1);

    const produccion = await servidores[1]!.executeOperation({
      query: 'mutation FixturesOcultas { resetear sembrar }',
    }, { contextValue: contexto });
    assert.equal(produccion.body.kind, 'single');
    if (produccion.body.kind !== 'single') throw new Error('Se esperaba una respuesta individual.');
    assert.equal(produccion.body.singleResult.errors?.[0]?.extensions?.code, 'GRAPHQL_VALIDATION_FAILED');
  });
});
