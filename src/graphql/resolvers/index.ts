import { TipoProducto as TipoProductoGraphQL, type Resolvers } from '../generated';
import * as catalogo from '../../services/catalogo.service';
import type { TipoProducto as TipoProductoDominio } from '../../tipos';
import { authMutations, queryUsuario, usuarioFields } from './usuario';
import { itemPedidoFields, mesaFields, pedidoFields, pedidoMutations, queryPedido } from './pedido';
import { adminMutations, queryAdmin } from './admin';
import { queryResenas, resenaFields, resenaMutations } from './resena';
import { validarLimiteLista } from '../validacion';

const tiposDominio: Record<string, TipoProductoDominio> = {
  EXPRESO: 'espresso',
  FILTRADO: 'filtrado',
  PASTELERIA: 'pasteleria',
};

export type ServiciosCatalogoGraphQL = Pick<typeof catalogo, 'listar' | 'obtener'>;

export function crearResolvers(servicios: ServiciosCatalogoGraphQL = catalogo): Resolvers {
  return {
    Query: {
      ...queryUsuario,
      productos: async (_parent, { filtro, limit }) => {
        const limite = validarLimiteLista(limit);
        const listado = await servicios.listar({
          tipo: filtro?.tipo ? tiposDominio[filtro.tipo] : undefined,
          variedad: filtro?.origen ?? undefined,
          q: filtro?.texto ?? undefined,
          limit: limite,
        });
        return listado
          .filter((producto) => filtro?.precioMax == null || producto.precio <= filtro.precioMax);
      },
      producto: async (_parent, { id }) => {
        return servicios.obtener(id);
      },
    },
    Producto: {
      id: (producto) => String(producto.id),
      tipo: (producto) => producto.tipo === 'espresso' ? TipoProductoGraphQL.Expreso
        : producto.tipo === 'filtrado' ? TipoProductoGraphQL.Filtrado
          : TipoProductoGraphQL.Pasteleria,
      tamanio: (producto) => producto.tamano,
      gramosCafe: (producto) => producto.gramos,
      variedad: (producto) => producto.variedad ? {
        nombre: producto.variedad,
        descripcion: descripcionesOrigen[producto.variedad] ?? 'Café de origen seleccionado por la cafetería.',
      } : null,
      precio: (producto) => producto.precio,
    },
    Usuario: usuarioFields,
  };
}

const resolversCatalogo = crearResolvers();

export const resolvers: Resolvers = {
  ...resolversCatalogo,
  Query: {
    ...resolversCatalogo.Query,
    ...queryUsuario,
    ...queryPedido,
    ...queryAdmin,
    ...queryResenas,
  },
  Mutation: { ...authMutations, ...pedidoMutations, ...resenaMutations, ...adminMutations },
  ItemPedido: itemPedidoFields,
  Mesa: mesaFields,
  Pedido: pedidoFields,
  Resena: resenaFields,
  Usuario: usuarioFields,
};

const descripcionesOrigen: Record<string, string> = {
  Brasil: 'Perfil dulce y equilibrado, con notas de chocolate.',
  Colombia: 'Perfil balanceado y aromático, con acidez media.',
  Etiopía: 'Perfil floral y frutal, con acidez brillante.',
};
