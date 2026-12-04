import { after, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { Request, Response } from 'express';
import { servidorGraphQL } from '../src/graphql/servidor';
import { crearLoaders } from '../src/graphql/loaders';
import type { ContextoGraphQL } from '../src/graphql/contexto';

after(async () => {
  await servidorGraphQL.stop();
});

describe('Sesión GraphQL', () => {
  it('CA-8: yo devuelve al usuario de la sesión actual con el rol del esquema', async () => {
    const resultado = await servidorGraphQL.executeOperation({
      query: 'query UsuarioActual { yo { id usuario rol } }',
    }, {
      contextValue: {
        request: {} as Request,
        response: {} as Response,
        usuario: { id: 17, username: 'barista_demo', rol: 'barista', nombre: 'Barista' },
        loaders: crearLoaders(),
      } satisfies ContextoGraphQL,
    });

    assert.equal(resultado.body.kind, 'single');
    if (resultado.body.kind !== 'single') throw new Error('Se esperaba una respuesta individual.');
    assert.deepEqual(JSON.parse(JSON.stringify(resultado.body.singleResult.data)), {
      yo: { id: '17', usuario: 'barista_demo', rol: 'BARISTA' },
    });
  });
});
