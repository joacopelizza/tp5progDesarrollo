import { after, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import type { Request, Response } from 'express';
import { ApolloServer } from '@apollo/server';
import { resolvers } from '../src/graphql/resolvers';
import { crearResolversPedido, type ServiciosPedidoGraphQL } from '../src/graphql/resolvers/pedido';
import type { ContextoGraphQL } from '../src/graphql/contexto';
import { crearLoaders } from '../src/graphql/loaders';
import type { PedidoConItems } from '../src/tipos';

const pedidoGuardado: PedidoConItems = {
  id: 42,
  mesa: '4',
  cliente: 'Cliente web',
  estado: 'abierto',
  total: '14720',
  creado_en: new Date('2026-11-25T12:00:00.000Z'),
  items: [{
    id: 1,
    pedido_id: 42,
    producto_id: 5,
    cantidad: 2,
    precio_unitario: '7360',
    producto_nombre: 'Expreso mediano Colombia',
  }],
};

const operaciones: ServiciosPedidoGraphQL = {
  crear: async () => pedidoGuardado,
  obtenerConItems: async (id) => String(id) === '42' ? pedidoGuardado : null,
  listar: async () => [pedidoGuardado],
  cambiarEstadoConTransicion: async () => pedidoGuardado,
};

const servidores: ApolloServer<ContextoGraphQL>[] = [];

after(async () => {
  await Promise.all(servidores.map((servidor) => servidor.stop()));
});

describe('Pedidos como operaciones GraphQL', () => {
  it('CA-4: crea el pedido, calcula sus datos en el servicio y devuelve PENDIENTE', async () => {
    let argumentosServicio: Parameters<ServiciosPedidoGraphQL['crear']>[0] | undefined;
    const servicio: ServiciosPedidoGraphQL = {
      ...operaciones,
      crear: async (entrada) => {
        argumentosServicio = entrada;
        return pedidoGuardado;
      },
    };
    const servidor = await iniciarServidor(servicio);
    const resultado = await servidor.executeOperation({
      query: `mutation CrearPedido($input: NuevoPedidoInput!) {
        crearPedido(input: $input) { id estado total mesa { numero } }
      }`,
      variables: { input: { mesaId: 4, items: [{ productoId: '5', cantidad: 2 }] } },
    }, { contextValue: contexto(null) });

    assert.equal(resultado.body.kind, 'single');
    if (resultado.body.kind !== 'single') throw new Error('Se esperaba una respuesta individual.');
    assert.deepEqual(JSON.parse(JSON.stringify(resultado.body.singleResult.data)), {
      crearPedido: { id: '42', estado: 'PENDIENTE', total: 14720, mesa: { numero: 4 } },
    });
    assert.deepEqual(argumentosServicio, {
      mesa: '4', cliente: 'Cliente web', items: [{ productoId: 5, cantidad: 2 }],
    });
  });

  it('CA-4: convierte producto inexistente a BAD_USER_INPUT', async () => {
    const error = Object.assign(new Error('Producto no encontrado.'), { status: 404 });
    const servidor = await iniciarServidor({
      ...operaciones,
      crear: async () => { throw error; },
    });
    const resultado = await servidor.executeOperation({
      query: 'mutation PedidoInvalido($input: NuevoPedidoInput!) { crearPedido(input: $input) { id } }',
      variables: { input: { items: [{ productoId: '999', cantidad: 1 }] } },
    }, { contextValue: contexto(null) });

    assert.equal(resultado.body.kind, 'single');
    if (resultado.body.kind !== 'single') throw new Error('Se esperaba una respuesta individual.');
    assert.equal(resultado.body.singleResult.errors?.[0]?.extensions?.code, 'BAD_USER_INPUT');
  });

  it('CA-5: permite seguir como anónimo un pedido con mesa, ítems, estado y total', async () => {
    let idConsultado: string | undefined;
    const servidor = await iniciarServidor({
      ...operaciones,
      obtenerConItems: async (id) => {
        idConsultado = String(id);
        return pedidoGuardado;
      },
    });
    const resultado = await servidor.executeOperation({
      query: 'query Seguimiento($id: ID!) { pedido(id: $id) { id estado total mesa { numero } items { cantidad subtotal } } }',
      variables: { id: '42' },
    }, { contextValue: contexto(null) });

    assert.equal(resultado.body.kind, 'single');
    if (resultado.body.kind !== 'single') throw new Error('Se esperaba una respuesta individual.');
    assert.deepEqual(JSON.parse(JSON.stringify(resultado.body.singleResult.data)), {
      pedido: {
        id: '42', estado: 'PENDIENTE', total: 14720,
        mesa: { numero: 4 }, items: [{ cantidad: 2, subtotal: 14720 }],
      },
    });
    assert.equal(idConsultado, '42');
  });

  it('CA-5: un id de pedido inexistente devuelve NOT_FOUND', async () => {
    const servidor = await iniciarServidor({ ...operaciones, obtenerConItems: async () => null });
    const resultado = await servidor.executeOperation({
      query: 'query SeguimientoInexistente { pedido(id: "404") { id } }',
    }, { contextValue: contexto(null) });

    assert.equal(resultado.body.kind, 'single');
    if (resultado.body.kind !== 'single') throw new Error('Se esperaba una respuesta individual.');
    assert.equal(resultado.body.singleResult.errors?.[0]?.extensions?.code, 'NOT_FOUND');
  });
});

async function iniciarServidor(servicios: ServiciosPedidoGraphQL): Promise<ApolloServer<ContextoGraphQL>> {
  const base = resolvers;
  const pedidos = crearResolversPedido(servicios);
  const servidor = new ApolloServer<ContextoGraphQL>({
    typeDefs: readFileSync(path.join(__dirname, '../src/graphql/schema.graphql'), 'utf8'),
    resolvers: {
      ...base,
      ...pedidos,
      Query: { ...base.Query, ...pedidos.Query },
      Mutation: { ...base.Mutation, ...pedidos.Mutation },
      Pedido: { ...base.Pedido, ...pedidos.Pedido },
      Mesa: { ...base.Mesa, ...pedidos.Mesa },
      ItemPedido: { ...base.ItemPedido, ...pedidos.ItemPedido },
    },
    formatError: (error) => error,
  });
  await servidor.start();
  servidores.push(servidor);
  return servidor;
}

function contexto(usuario: ContextoGraphQL['usuario']): ContextoGraphQL {
  return {
    request: {} as Request,
    response: {} as Response,
    usuario,
    loaders: crearLoaders(),
  };
}
