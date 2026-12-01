import { after, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { Request, Response } from 'express';
import { servidorGraphQL } from '../src/graphql/servidor';
import { crearLoaders } from '../src/graphql/loaders';
import type { ContextoGraphQL } from '../src/graphql/contexto';

after(async () => {
  await servidorGraphQL.stop();
});

describe('Autorización GraphQL', () => {
  it('CA-6: pedidos requiere sesión y responde UNAUTHENTICATED a visitantes', async () => {
    const resultado = await servidorGraphQL.executeOperation({
      query: 'query Cola { pedidos { id } }',
    }, { contextValue: contexto(null) });

    assert.equal(resultado.body.kind, 'single');
    if (resultado.body.kind !== 'single') throw new Error('Se esperaba una respuesta individual.');
    assert.equal(resultado.body.singleResult.errors?.[0]?.extensions?.code, 'UNAUTHENTICATED');
  });

  it('CA-6: pedidos responde FORBIDDEN a clientes autenticados', async () => {
    const resultado = await servidorGraphQL.executeOperation({
      query: 'query Cola { pedidos { id } }',
    }, { contextValue: contexto({ id: 8, username: 'cliente_demo', rol: 'cliente', nombre: 'Cliente' }) });

    assert.equal(resultado.body.kind, 'single');
    if (resultado.body.kind !== 'single') throw new Error('Se esperaba una respuesta individual.');
    assert.equal(resultado.body.singleResult.errors?.[0]?.extensions?.code, 'FORBIDDEN');
  });

  it('CA-7: crearResena exige sesión antes de acceder al servicio', async () => {
    const resultado = await servidorGraphQL.executeOperation({
      query: 'mutation ResenaAnonima { crearResena(texto: "Rico", puntaje: 5) { id } }',
    }, { contextValue: contexto(null) });

    assert.equal(resultado.body.kind, 'single');
    if (resultado.body.kind !== 'single') throw new Error('Se esperaba una respuesta individual.');
    assert.equal(resultado.body.singleResult.errors?.[0]?.extensions?.code, 'UNAUTHENTICATED');
  });

  it('CA-9: queries de administración requieren rol admin', async () => {
    for (const query of [
      'query UsuariosNoAdmin { usuarios { id } }',
      'query ReporteNoAdmin { reportePorOrigen { origen } }',
    ]) {
      const resultado = await servidorGraphQL.executeOperation({ query }, {
        contextValue: contexto({ id: 8, username: 'cliente_demo', rol: 'cliente', nombre: 'Cliente' }),
      });
      assert.equal(resultado.body.kind, 'single');
      if (resultado.body.kind !== 'single') throw new Error('Se esperaba una respuesta individual.');
      assert.equal(resultado.body.singleResult.errors?.[0]?.extensions?.code, 'FORBIDDEN');
    }
  });

  it('CA-4: pedido sin ítems se rechaza antes de llamar al servicio', async () => {
    const resultado = await servidorGraphQL.executeOperation({
      query: 'mutation PedidoVacio { crearPedido(input: { items: [] }) { id } }',
    }, { contextValue: contexto(null) });

    assert.equal(resultado.body.kind, 'single');
    if (resultado.body.kind !== 'single') throw new Error('Se esperaba una respuesta individual.');
    assert.equal(resultado.body.singleResult.errors?.[0]?.extensions?.code, 'BAD_USER_INPUT');
  });
});

function contexto(usuario: ContextoGraphQL['usuario']): ContextoGraphQL {
  return {
    request: {} as Request,
    response: {} as Response,
    usuario,
    loaders: crearLoaders(),
  };
}
