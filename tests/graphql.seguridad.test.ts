import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { GraphQLError } from 'graphql';
import { formatearError } from '../src/graphql/servidor';

describe('Errores GraphQL', () => {
  it('CA-4: convierte errores esperados del dominio a BAD_USER_INPUT', () => {
    const original = Object.assign(new Error('La cantidad debe estar entre 1 y 20.'), { status: 400 });
    const graphqlError = new GraphQLError(original.message, { originalError: original });
    const respuesta = formatearError(graphqlError.toJSON(), graphqlError);

    assert.equal(respuesta.extensions?.code, 'BAD_USER_INPUT');
    assert.equal(respuesta.message, 'La cantidad debe estar entre 1 y 20.');
  });

  it('CA-12: oculta el mensaje y la traza de errores internos', () => {
    const original = new Error('SELECT password FROM usuarios at C:\\secreto\\db.ts:4');
    const graphqlError = new GraphQLError(original.message, { originalError: original });
    const respuesta = formatearError(graphqlError.toJSON(), graphqlError);

    assert.equal(respuesta.message, 'Ocurrió un error interno.');
    assert.equal(respuesta.extensions?.code, 'INTERNAL_SERVER_ERROR');
    assert.equal(JSON.stringify(respuesta).includes('password'), false);
    assert.equal(JSON.stringify(respuesta).includes('stack'), false);
  });
});
