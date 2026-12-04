import DataLoader from 'dataloader';
import * as db from '../db';
import { calcularPrecio } from '../catalogo';
import type { Pedido, PedidoItem, Producto, ProductoConPrecio } from '../tipos';
import type { EstadoPedido } from './generated';
import type { MesaSource } from './tipos';
import type { QueryResult, QueryResultRow } from 'pg';

export interface ConsultaGraphQL {
  <T extends QueryResultRow = QueryResultRow>(text: string, params?: unknown[]): Promise<QueryResult<T>>;
}

export interface ClavePedidosMesa {
  mesaId: number;
  estado: EstadoPedido | null;
  limit: number;
}

export interface LoadersGraphQL {
  productoPorId: DataLoader<number, ProductoConPrecio | null>;
  itemsPorPedido: DataLoader<number, PedidoItem[]>;
  pedidosPorMesa: DataLoader<ClavePedidosMesa, Pedido[], string>;
}

const estadoDominio: Record<EstadoPedido, string> = {
  PENDIENTE: 'abierto',
  EN_PREPARACION: 'preparando',
  LISTO: 'listo',
  ENTREGADO: 'entregado',
  CANCELADO: 'cancelado',
};

export function crearLoaders(): LoadersGraphQL {
  return crearLoadersConConsulta(db.query);
}

export function crearLoadersConConsulta(consulta: ConsultaGraphQL): LoadersGraphQL {
  return {
    productoPorId: new DataLoader(async (ids) => {
      const { rows } = await consulta<Producto>('SELECT * FROM productos WHERE id = ANY($1::int[])', [Array.from(ids)]);
      const porId = new Map(rows.map((producto) => [producto.id, { ...producto, precio: calcularPrecio(producto) }]));
      return ids.map((id) => porId.get(id) ?? null);
    }),
    itemsPorPedido: new DataLoader(async (ids) => {
      const { rows } = await consulta<PedidoItem>(
        `SELECT * FROM (
           SELECT pedido_items.*, ROW_NUMBER() OVER (PARTITION BY pedido_id ORDER BY id) AS fila
             FROM pedido_items WHERE pedido_id = ANY($1::int[])
         ) AS items_lote
         WHERE fila <= 20
         ORDER BY id`,
        [Array.from(ids)]
      );
      const porPedido = new Map<number, PedidoItem[]>();
      for (const id of ids) porPedido.set(id, []);
      for (const item of rows) porPedido.get(item.pedido_id)?.push(item);
      return ids.map((id) => porPedido.get(id) ?? []);
    }),
    pedidosPorMesa: new DataLoader(async (claves) => {
      const mesas = [...new Set(claves.map(({ mesaId }) => String(mesaId)))];
      const limiteMaximo = Math.max(...claves.map(({ limit }) => Math.min(Math.max(limit, 1), 50)));
      const { rows } = await consulta<Pedido>(
        `SELECT * FROM (
           SELECT pedidos.*, ROW_NUMBER() OVER (PARTITION BY mesa, estado ORDER BY id DESC) AS fila
             FROM pedidos WHERE mesa = ANY($1::text[])
         ) AS pedidos_lote
         WHERE fila <= $2
         ORDER BY id DESC`,
        [mesas, limiteMaximo]
      );
      return claves.map(({ mesaId, estado, limit }) => {
        const estadoBuscado = estado ? estadoDominio[estado] : null;
        return rows
          .filter((pedido) => pedido.mesa === String(mesaId))
          .filter((pedido) => estadoBuscado === null || pedido.estado === estadoBuscado)
          .slice(0, Math.min(Math.max(limit, 1), 50));
      });
    }, { cacheKeyFn: (clave) => `${clave.mesaId}:${clave.estado ?? '*'}:${clave.limit}` }),
  };
}

export function crearMesaSource(numero: number): MesaSource {
  return { id: String(numero), numero };
}
