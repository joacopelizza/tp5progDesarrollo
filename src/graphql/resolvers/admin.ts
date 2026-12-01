import { connect } from 'node:net';
import { GraphQLError } from 'graphql';
import { Rol as RolGraphQL, type Resolvers } from '../generated';
import * as usuarios from '../../services/usuarios.service';
import * as reportes from '../../services/reportes.service';
import * as catalogo from '../../services/catalogo.service';
import { exigirRol } from '../autorizacion';
import { validarCambioRol, validarContrasena, validarHost, validarLimiteLista, validarProducto, validarRangoReporte } from '../validacion';

const rolesDominio: Record<RolGraphQL, 'admin' | 'barista' | 'mozo' | 'cliente'> = {
  [RolGraphQL.Admin]: 'admin',
  [RolGraphQL.Barista]: 'barista',
  [RolGraphQL.Mozo]: 'mozo',
  [RolGraphQL.Cliente]: 'cliente',
};
const hostsPermitidos = new Set(['localhost', '127.0.0.1', 'proveedor.origen.com']);

export const queryAdmin: NonNullable<Resolvers['Query']> = {
  usuarios: (_parent, { limit }, contexto) => {
    exigirRol(contexto, ['admin']);
    return usuarios.listar(validarLimiteLista(limit));
  },
  reportePorOrigen: (_parent, args, contexto) => {
    exigirRol(contexto, ['admin']);
    const rango = validarRangoReporte(args);
    return reportes.reportePorOrigen(rango.desde ?? null, rango.hasta ?? null);
  },
};

export const adminMutations: NonNullable<Resolvers['Mutation']> = {
  cambiarRol: async (_parent, args, contexto) => {
    exigirRol(contexto, ['admin']);
    const entrada = validarCambioRol(args);
    if (Number(entrada.usuarioId) === contexto.usuario?.id) {
      throw new GraphQLError('No podés cambiar tu propio rol.', { extensions: { code: 'FORBIDDEN' } });
    }
    const usuario = await usuarios.actualizar(entrada.usuarioId, { rol: rolesDominio[entrada.rol] });
    if (!usuario) throw new GraphQLError('Usuario no encontrado.', { extensions: { code: 'NOT_FOUND' } });
    return usuario;
  },
  probarConexion: async (_parent, args, contexto) => {
    exigirRol(contexto, ['admin']);
    const { host } = validarHost(args);
    if (!hostsPermitidos.has(host)) throw new GraphQLError('Host no permitido.', { extensions: { code: 'BAD_USER_INPUT' } });
    return comprobarConexion(host);
  },
  crearProducto: async (_parent, { input }, contexto) => {
    exigirRol(contexto, ['admin']);
    const datos = convertirEntradaProducto(input);
    const creado = await catalogo.crear(datos);
    const producto = await catalogo.obtener(creado.id);
    if (!producto) throw new Error('No se pudo recuperar el producto creado.');
    return producto;
  },
  actualizarProducto: async (_parent, { id, input }, contexto) => {
    exigirRol(contexto, ['admin']);
    const idValido = Number(id);
    if (!Number.isSafeInteger(idValido) || idValido < 1) {
      throw new GraphQLError('El producto no es válido.', { extensions: { code: 'BAD_USER_INPUT' } });
    }
    const actualizado = await catalogo.actualizar(idValido, convertirEntradaProducto(input));
    if (!actualizado) throw new GraphQLError('Producto no encontrado.', { extensions: { code: 'NOT_FOUND' } });
    const producto = await catalogo.obtener(idValido);
    if (!producto) throw new GraphQLError('Producto no encontrado.', { extensions: { code: 'NOT_FOUND' } });
    return producto;
  },
  eliminarProducto: async (_parent, { id }, contexto) => {
    exigirRol(contexto, ['admin']);
    const idValido = Number(id);
    if (!Number.isSafeInteger(idValido) || idValido < 1) {
      throw new GraphQLError('El producto no es válido.', { extensions: { code: 'BAD_USER_INPUT' } });
    }
    const eliminado = await catalogo.eliminar(idValido);
    if (!eliminado) throw new GraphQLError('Producto no encontrado.', { extensions: { code: 'NOT_FOUND' } });
    const producto = await catalogo.obtener(idValido);
    if (!producto) throw new GraphQLError('Producto no encontrado.', { extensions: { code: 'NOT_FOUND' } });
    return producto;
  },
  cambiarContrasena: async (_parent, args, contexto) => {
    const usuarioActual = exigirRol(contexto, ['admin', 'barista', 'mozo', 'cliente']);
    const { nueva } = validarContrasena(args);
    const usuario = await usuarios.cambiarPassword(usuarioActual.id, nueva);
    if (!usuario) throw new GraphQLError('Usuario no encontrado.', { extensions: { code: 'NOT_FOUND' } });
    return usuario;
  },
};

function convertirEntradaProducto(entrada: unknown): Parameters<typeof catalogo.crear>[0] {
  const producto = validarProducto(entrada);
  return {
    nombre: producto.nombre,
    tipo: producto.tipo === 'EXPRESO' ? 'espresso' : producto.tipo === 'FILTRADO' ? 'filtrado' : 'pasteleria',
    variedad: producto.origen,
    tamano: producto.tamanio,
    gramos: producto.gramosCafe,
    precio_base: producto.precioBase,
    precio_por_gramo: producto.precioPorGramo,
    descripcion: producto.descripcion,
  };
}

function comprobarConexion(host: string): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = connect({ host, port: 443 });
    socket.setTimeout(1000);
    socket.once('connect', () => { socket.destroy(); resolve(true); });
    socket.once('error', () => { socket.destroy(); resolve(false); });
    socket.once('timeout', () => { socket.destroy(); resolve(false); });
  });
}
