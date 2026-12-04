import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { Request, Response } from 'express';
import { crearServidorGraphQL } from '../src/graphql/servidor';
import { crearLoaders } from '../src/graphql/loaders';
import type { ContextoGraphQL } from '../src/graphql/contexto';
import type { Resolvers } from '../src/graphql/generated';
import { resolvers } from '../src/graphql/resolvers';
import type { PedidoSource } from '../src/graphql/tipos';

describe('Autorización por campo', () => {
  it('CA-14: una relación pública no permite alcanzar Mesa.pedidos sin rol', async () => {
    const pedido: PedidoSource = {
      id: 3,
      mesa: '4',
      cliente: 'cliente',
      estado: 'abierto',
      total: 100,
      creado_en: new Date('2026-01-01T12:00:00.000Z'),
    };
    const mapa: Resolvers = {
      ...resolvers,
      Query: { ...resolvers.Query, pedido: () => pedido },
    };
    const servidor = crearServidorGraphQL('development', mapa);
    await servidor.start();
    const contexto: ContextoGraphQL = {
      request: {} as Request,
      response: {} as Response,
      usuario: { id: 11, username: 'cliente_demo', rol: 'cliente', nombre: 'Cliente' },
      loaders: crearLoaders(),
    };
    try {
      const resultado = await servidor.executeOperation({
        query: 'query PedidoConRelacion { pedido(id: "3") { mesa { pedidos { id } } } }',
      }, { contextValue: contexto });
      assert.equal(resultado.body.kind, 'single');
      if (resultado.body.kind !== 'single') throw new Error('Se esperaba una respuesta individual.');
      assert.equal(resultado.body.singleResult.errors?.[0]?.extensions?.code, 'FORBIDDEN');
    } finally {
      await servidor.stop();
    }
  });
});
