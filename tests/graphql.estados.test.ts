import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { transicionPedidoValida } from '../src/graphql/estados';

describe('Transiciones GraphQL de pedidos', () => {
  it('CA-6: permite sólo el avance establecido y cancelar desde pendiente', () => {
    assert.equal(transicionPedidoValida('abierto', 'preparando'), true);
    assert.equal(transicionPedidoValida('preparando', 'listo'), true);
    assert.equal(transicionPedidoValida('listo', 'entregado'), true);
    assert.equal(transicionPedidoValida('abierto', 'cancelado'), true);
    assert.equal(transicionPedidoValida('preparando', 'cancelado'), false);
    assert.equal(transicionPedidoValida('listo', 'preparando'), false);
    assert.equal(transicionPedidoValida('entregado', 'cancelado'), false);
  });
});
