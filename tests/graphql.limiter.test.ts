import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { LimitadorLogin } from '../src/graphql/limitador-login';

describe('Límite por intento de login', () => {
  it('CA-12: cuenta cada intento y reinicia la ventana vencida', () => {
    const limitador = new LimitadorLogin(5, 15_000);
    for (let intento = 0; intento < 5; intento += 1) {
      assert.equal(limitador.registrar('127.0.0.1', 1000), true);
    }
    assert.equal(limitador.registrar('127.0.0.1', 1001), false);
    assert.equal(limitador.registrar('127.0.0.1', 16_001), true);
  });
});
