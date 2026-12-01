import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { GraphQLError } from 'graphql';
import { validarLimiteLista, validarPedido, validarResena } from '../src/graphql/validacion';

describe('Validaciones de entrada GraphQL', () => {
  it('CA-13: valida límites recibidos mediante variables GraphQL', () => {
    assert.equal(validarLimiteLista(50), 50);
    assert.throws(() => validarLimiteLista(51), (error: unknown) => {
      return error instanceof GraphQLError && error.extensions.code === 'BAD_USER_INPUT';
    });
  });

  it('CA-4: rechaza cantidades fuera del rango con BAD_USER_INPUT', () => {
    assert.throws(() => validarPedido({
      items: [{ productoId: '5', cantidad: 0 }],
    }), (error: unknown) => {
      return error instanceof Error && 'extensions' in error &&
        (error.extensions as { code?: string }).code === 'BAD_USER_INPUT';
    });
  });

  it('CA-4: rechaza una mesa fuera del rango permitido con BAD_USER_INPUT', () => {
    assert.throws(() => validarPedido({
      mesaId: 41,
      items: [{ productoId: '5', cantidad: 1 }],
    }), (error: unknown) => {
      return error instanceof Error && 'extensions' in error &&
        (error.extensions as { code?: string }).code === 'BAD_USER_INPUT';
    });
  });

  it('CA-7: acepta reseñas válidas y limita texto a 500 caracteres', () => {
    assert.deepEqual(validarResena({ texto: 'Muy rico', puntaje: 5 }), { texto: 'Muy rico', puntaje: 5 });
    assert.throws(() => validarResena({ texto: 'x'.repeat(501), puntaje: 5 }));
    assert.throws(() => validarResena({ texto: 'ok', puntaje: 6 }));
  });
});
