import { GraphQLError } from 'graphql';
import type { Resolvers } from '../generated';
import * as pedidos from '../../services/pedidos.service';
import { idPositivo } from '../../validacion';
import { exigirRol } from '../autorizacion';
import { estadoAGraphQL, estadoDesdeGraphQL } from '../estados';
import { validarPedido } from '../validacion';
import { crearMesaSource } from '../loaders';
import type { PedidoSource } from '../tipos';

const rolesPersonal = ['admin', 'barista', 'mozo'] as const;

export const queryPedido: NonNullable<Resolvers['Query']> = {
  pedido: async (_parent, { id }) => {
    const pedido = await pedidos.obtenerConItems(id);
    if (!pedido) throw new GraphQLError('Pedido no encontrado.', { extensions: { code: 'NOT_FOUND' } });
    return pedido;
  },
  pedidos: async (_parent, { mesaId, estado, limit }, contexto) => {
    exigirRol(contexto, rolesPersonal);
    if (mesaId !== null && mesaId !== undefined && !idPositivo(mesaId)) {
      throw new GraphQLError('La mesa no es válida.', { extensions: { code: 'BAD_USER_INPUT' } });
    }
    const lista = await pedidos.listar(mesaId ? String(mesaId) : undefined);
    const estadoPersistido = estado ? estadoDesdeGraphQL(estado) : null;
    return lista
      .filter((pedido) => estadoPersistido === null || pedido.estado === estadoPersistido)
      .slice(0, Math.min(Math.max(limit, 1), 50));
  },
};

export const pedidoFields: NonNullable<Resolvers['Pedido']> = {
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

export const mesaFields: NonNullable<Resolvers['Mesa']> = {
  pedidos: (mesa, { estado, limit }, contexto) => {
    exigirRol(contexto, rolesPersonal);
    return contexto.loaders.pedidosPorMesa.load({ mesaId: mesa.numero, estado: estado ?? null, limit });
  },
};

export const itemPedidoFields: NonNullable<Resolvers['ItemPedido']> = {
  producto: async (item, _args, contexto) => {
    const producto = await contexto.loaders.productoPorId.load(item.producto_id);
    if (!producto) throw new GraphQLError('Producto no encontrado.', { extensions: { code: 'NOT_FOUND' } });
    return producto;
  },
  cantidad: (item) => item.cantidad,
  subtotal: (item) => Number(item.precio_unitario) * item.cantidad,
};

export const pedidoMutations: NonNullable<Resolvers['Mutation']> = {
  crearPedido: async (_parent, { input }, contexto) => {
    const datos = validarPedido(input);
    try {
      const pedido = await pedidos.crear({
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
    const actualizado = await pedidos.cambiarEstadoConTransicion(idValidado, estadoDesdeGraphQL(estado));
    if (!actualizado) throw new GraphQLError('Pedido no encontrado.', { extensions: { code: 'NOT_FOUND' } });
    return actualizado;
  },
};

export type PedidoResolverSource = PedidoSource;
