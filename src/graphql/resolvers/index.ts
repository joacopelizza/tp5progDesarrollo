import { TipoProducto as TipoProductoGraphQL, type Resolvers } from '../generated';
import * as catalogo from '../../services/catalogo.service';
import type { TipoProducto as TipoProductoDominio } from '../../tipos';

const tiposDominio: Record<string, TipoProductoDominio> = {
  EXPRESO: 'espresso',
  FILTRADO: 'filtrado',
  PASTELERIA: 'pasteleria',
};

export type ServiciosCatalogoGraphQL = Pick<typeof catalogo, 'listar' | 'obtener'>;

export function crearResolvers(servicios: ServiciosCatalogoGraphQL = catalogo): Resolvers {
  return {
    Query: {
      productos: async (_parent, { filtro }) => {
        const listado = await servicios.listar({
          tipo: filtro?.tipo ? tiposDominio[filtro.tipo] : undefined,
          variedad: filtro?.origen ?? undefined,
          q: filtro?.texto ?? undefined,
        });
        return listado
          .filter((producto) => filtro?.precioMax == null || producto.precio <= filtro.precioMax)
          .map(convertirProducto);
      },
      producto: async (_parent, { id }) => {
        const producto = await servicios.obtener(id);
        if (!producto) return null;
        return convertirProducto(producto);
      },
    },
    Mutation: { _placeholder: () => true },
  };
}

export const resolvers: Resolvers = crearResolvers();

function convertirProducto(producto: Awaited<ReturnType<typeof catalogo.obtener>> & {}): {
  id: string;
  tipo: TipoProductoGraphQL;
  nombre: string;
  tamanio: string | null;
  gramosCafe: number | null;
  variedad: string | null;
  precio: number;
} {
  return {
    id: String(producto.id),
    tipo: producto.tipo === 'espresso' ? TipoProductoGraphQL.Expreso
      : producto.tipo === 'filtrado' ? TipoProductoGraphQL.Filtrado
        : TipoProductoGraphQL.Pasteleria,
    nombre: producto.nombre,
    tamanio: producto.tamano,
    gramosCafe: producto.gramos,
    variedad: producto.variedad,
    precio: producto.precio,
  };
}
