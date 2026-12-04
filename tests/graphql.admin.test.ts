import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { GraphQLError } from 'graphql';
import { validarHost, validarNoCambiarPropioRol } from '../src/graphql/validacion';

describe('Validaciones de administración GraphQL', () => {
  it('CA-9: impide cambiar el rol de la propia cuenta', () => {
    assert.throws(() => validarNoCambiarPropioRol(7, '7'), (error: unknown) => {
      return error instanceof GraphQLError && error.extensions.code === 'FORBIDDEN';
    });
    assert.doesNotThrow(() => validarNoCambiarPropioRol(7, '8'));
  });

  it('CA-9: permite sólo hosts exactos de la lista blanca', () => {
    assert.equal(validarHost({ host: 'localhost' }).host, 'localhost');
    assert.throws(() => validarHost({ host: 'localhost; whoami' }), (error: unknown) => {
      return error instanceof GraphQLError && error.extensions.code === 'BAD_USER_INPUT';
    });
  });
});
