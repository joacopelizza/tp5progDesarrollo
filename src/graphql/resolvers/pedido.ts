import { GraphQLError } from 'graphql';
import type { Resolvers } from '../generated';
import * as pedidos from '../../services/pedidos.service';
import { idPositivo } from '../../validacion';
import { exigirRol } from '../autorizacion';
import { estadoAGraphQL, estadoDesdeGraphQL } from '../estados';
import { validarLimiteLista, validarPedido } from '../validacion';
import { crearMesaSource } from '../loaders';
import type { PedidoSource } from '../tipos';

const rolesPersonal = ['admin', 'barista', 'mozo'] as const;

export type ServiciosPedidoGraphQL = Pick<
  typeof pedidos,
  'crear' | 'obtenerConItems' | 'listar' | 'cambiarEstadoConTransicion'
>;

const pedidoFieldsDefault: NonNullable<Resolvers['Pedido']> = {
  id: (pedido) => String(pedido.id),
  mesa: (pedido) => pedido.mesa ? crearMesaSource(Number(pedido.mesa)) : null,
  cliente: (pedido) => pedido.cliente,
  estado: (pedido) => estadoAGraphQL(pedido.estado),
  items: (pedido, _args, contexto) => 'items' in pedido && pedido.items
    ? pedido.items
    : contexto.loaders.itemsPorPedido.load(pedido.id),
  total: (pedido) => Number(pedido.total),
  creadoEn: (pedido) => pedido.creado_en.toISOString(),
};

const mesaFieldsDefault: NonNullable<Resolvers['Mesa']> = {
  pedidos: (mesa, { estado, limit }, contexto) => {
    exigirRol(contexto, rolesPersonal);
    const limite = validarLimiteLista(limit);
    return contexto.loaders.pedidosPorMesa.load({ mesaId: mesa.numero, estado: estado ?? null, limit: limite });
  },
};

const itemPedidoFieldsDefault: NonNullable<Resolvers['ItemPedido']> = {
  producto: async (item, _args, contexto) => {
    const producto = await contexto.loaders.productoPorId.load(item.producto_id);
    if (!producto) throw new GraphQLError('Producto no encontrado.', { extensions: { code: 'NOT_FOUND' } });
    return producto;
  },
  cantidad: (item) => item.cantidad,
  subtotal: (item) => Number(item.precio_unitario) * item.cantidad,
};

export function crearResolversPedido(servicios: ServiciosPedidoGraphQL = pedidos): {
  Query: NonNullable<Resolvers['Query']>;
  Mutation: NonNullable<Resolvers['Mutation']>;
  Pedido: NonNullable<Resolvers['Pedido']>;
  Mesa: NonNullable<Resolvers['Mesa']>;
  ItemPedido: NonNullable<Resolvers['ItemPedido']>;
} {
  return {
    Query: {
      pedido: async (_parent, { id }) => {
        const pedido = await servicios.obtenerConItems(id);
        if (!pedido) throw new GraphQLError('Pedido no encontrado.', { extensions: { code: 'NOT_FOUND' } });
        return pedido;
      },
      pedidos: async (_parent, { mesaId, estado, limit }, contexto) => {
        exigirRol(contexto, rolesPersonal);
        const limite = validarLimiteLista(limit);
        if (mesaId !== null && mesaId !== undefined && !idPositivo(mesaId)) {
          throw new GraphQLError('La mesa no es válida.', { extensions: { code: 'BAD_USER_INPUT' } });
        }
        const estadoPersistido = estado ? estadoDesdeGraphQL(estado) : null;
        return servicios.listar(mesaId ? String(mesaId) : undefined, limite, estadoPersistido);
      },
    },
    Mutation: {
      crearPedido: async (_parent, { input }, contexto) => {
        const datos = validarPedido(input);
        try {
          const pedido = await servicios.crear({
            mesa: datos.mesaId ? String(datos.mesaId) : null,
            cliente: contexto.usuario?.username ?? 'Cliente web',
            items: datos.items,
          });
          if (!pedido) throw new Error('No se pudo crear el pedido.');
          return pedido;
        } catch (error) {
          if (error instanceof Error && 'status' in error && error.status === 404) {
            throw new GraphQLError('El producto indicado no existe.', { extensions: { code: 'BAD_USER_INPUT' } });
          }
          throw error;
        }
      },
      cambiarEstadoPedido: async (_parent, { id, estado }, contexto) => {
        exigirRol(contexto, ['admin', 'barista']);
        const idValidado = idPositivo(id);
        if (!idValidado) throw new GraphQLError('El pedido no es válido.', { extensions: { code: 'BAD_USER_INPUT' } });
        const actualizado = await servicios.cambiarEstadoConTransicion(idValidado, estadoDesdeGraphQL(estado));
        if (!actualizado) throw new GraphQLError('Pedido no encontrado.', { extensions: { code: 'NOT_FOUND' } });
        return actualizado;
      },
    },
    Pedido: pedidoFieldsDefault,
    Mesa: mesaFieldsDefault,
    ItemPedido: itemPedidoFieldsDefault,
  };
}

const resolversPedido = crearResolversPedido();
export const queryPedido = resolversPedido.Query;
export const pedidoMutations = resolversPedido.Mutation;
export const pedidoFields = resolversPedido.Pedido;
export const mesaFields = resolversPedido.Mesa;
export const itemPedidoFields = resolversPedido.ItemPedido;

export type PedidoResolverSource = PedidoSource;
