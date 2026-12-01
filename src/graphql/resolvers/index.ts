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
      productos: async (_parent, { filtro, limit }) => {
        const listado = await servicios.listar({
          tipo: filtro?.tipo ? tiposDominio[filtro.tipo] : undefined,
          variedad: filtro?.origen ?? undefined,
          q: filtro?.texto ?? undefined,
        });
        return listado
          .filter((producto) => filtro?.precioMax == null || producto.precio <= filtro.precioMax)
          .slice(0, Math.min(Math.max(limit, 1), 50))
          .map(convertirProducto);
      },
      producto: async (_parent, { id }) => {
        const producto = await servicios.obtener(id);
        if (!producto) return null;
        return convertirProducto(producto);
      },
    },
  };
}

export const resolvers: Resolvers = crearResolvers();

function convertirProducto(producto: Awaited<ReturnType<typeof catalogo.obtener>> & {}): {
  id: string;
  tipo: TipoProductoGraphQL;
  nombre: string;
  tamanio: string | null;
  gramosCafe: number | null;
  variedad: { nombre: string; descripcion: string } | null;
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
    variedad: producto.variedad ? {
      nombre: producto.variedad,
      descripcion: descripcionesOrigen[producto.variedad] ?? 'Café de origen seleccionado por la cafetería.',
    } : null,
    precio: producto.precio,
  };
}

const descripcionesOrigen: Record<string, string> = {
  Brasil: 'Perfil dulce y equilibrado, con notas de chocolate.',
  Colombia: 'Perfil balanceado y aromático, con acidez media.',
  Etiopía: 'Perfil floral y frutal, con acidez brillante.',
};
