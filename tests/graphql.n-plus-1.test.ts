import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { ApolloServer } from '@apollo/server';
import type { Request, Response } from 'express';
import type { QueryResult, QueryResultRow } from 'pg';
import { crearLoadersConConsulta, type ConsultaGraphQL } from '../src/graphql/loaders';
import type { ContextoGraphQL } from '../src/graphql/contexto';
import type { Resolvers } from '../src/graphql/generated';
import { resolvers } from '../src/graphql/resolvers';
import type { PedidoSource } from '../src/graphql/tipos';
import type { Producto } from '../src/tipos';

describe('DataLoader GraphQL', () => {
  it('CA-10: resuelve veinte pedidos con sus productos usando dos consultas por lote', async () => {
    const pedidos: PedidoSource[] = Array.from({ length: 20 }, (_unused, indice) => ({
      id: indice + 1,
      mesa: '4',
      cliente: 'cliente',
      estado: 'abierto',
      total: 7360,
      creado_en: new Date('2026-01-01T12:00:00.000Z'),
    }));
    const productos: Producto[] = pedidos.map((pedido) => ({
      id: pedido.id,
      activo: true,
      nombre: `Expreso ${pedido.id}`,
      tipo: 'espresso',
      variedad: 'Colombia',
      tamano: 'mediano',
      gramos: 18,
      precio_base: 2500,
      precio_por_gramo: 180,
      descripcion: 'Café',
    }));
    const items = pedidos.map((pedido) => ({
      id: pedido.id,
      pedido_id: pedido.id,
      producto_id: pedido.id,
      cantidad: 1,
      precio_unitario: 7360,
      producto_nombre: '',
    }));
    const consultas: string[] = [];
    const consulta: ConsultaGraphQL = async <T extends QueryResultRow>(sql: string): Promise<QueryResult<T>> => {
      consultas.push(sql);
      const filas: unknown[] = sql.includes('FROM pedido_items') ? items
        : sql.includes('FROM productos') ? productos
          : [];
      return {
        command: 'SELECT', rowCount: filas.length, oid: 0, fields: [], rows: filas as T[],
      };
    };
    const mapa: Resolvers = {
      ...resolvers,
      Query: { ...resolvers.Query, pedidos: () => pedidos },
    };
    const servidor = new ApolloServer({
      typeDefs: readFileSync(path.join(__dirname, '../src/graphql/schema.graphql'), 'utf8'),
      resolvers: mapa,
    });
    await servidor.start();
    const contexto: ContextoGraphQL = {
      request: {} as Request,
      response: {} as Response,
      usuario: { id: 9, username: 'barista', rol: 'barista', nombre: 'Barista' },
      loaders: crearLoadersConConsulta(consulta),
    };
    try {
      const resultado = await servidor.executeOperation({
        query: 'query PedidosConRelaciones { pedidos { id mesa { numero } items { cantidad subtotal producto { id nombre } } } }',
      }, { contextValue: contexto });
      assert.equal(resultado.body.kind, 'single');
      if (resultado.body.kind !== 'single') throw new Error('Se esperaba una respuesta individual.');
      assert.equal(resultado.body.singleResult.errors, undefined);
      assert.equal(consultas.length, 2);
      assert.ok(consultas[0]?.includes('pedido_items'));
      assert.match(consultas[0] ?? '', /fila <= 20/);
      assert.ok(consultas[1]?.includes('productos'));
    } finally {
      await servidor.stop();
    }
  });
});
