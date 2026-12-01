import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { Request, Response } from 'express';
import { crearServidorGraphQL } from '../src/graphql/servidor';
import { crearLoaders } from '../src/graphql/loaders';
import type { ContextoGraphQL } from '../src/graphql/contexto';

describe('Seguridad GraphQL en producción', () => {
  it('CA-11: no permite introspección ni sugiere nombres del esquema', async () => {
    const servidor = crearServidorGraphQL('production');
    await servidor.start();
    const contexto: ContextoGraphQL = {
      request: {} as Request,
      response: {} as Response,
      usuario: null,
      loaders: crearLoaders(),
    };
    try {
      const introspeccion = await servidor.executeOperation({
        query: 'query InspeccionProduccion { __schema { types { name } } }',
      }, { contextValue: contexto });
      assert.equal(introspeccion.body.kind, 'single');
      if (introspeccion.body.kind !== 'single') throw new Error('Se esperaba una respuesta individual.');
      assert.ok(introspeccion.body.singleResult.errors?.length);

      const sugerencia = await servidor.executeOperation({
        query: 'query NombreInventado { cambiarRool }',
      }, { contextValue: contexto });
      assert.equal(sugerencia.body.kind, 'single');
      if (sugerencia.body.kind !== 'single') throw new Error('Se esperaba una respuesta individual.');
      const mensaje = sugerencia.body.singleResult.errors?.[0]?.message ?? '';
      assert.equal(mensaje.includes('cambiarRol'), false);
      assert.equal(mensaje.includes('Quisiste decir'), false);
    } finally {
      await servidor.stop();
    }
  });
});
