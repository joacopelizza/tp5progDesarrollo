import { connect } from 'node:net';
import { GraphQLError } from 'graphql';
import { Rol as RolGraphQL, type Resolvers } from '../generated';
import * as usuarios from '../../services/usuarios.service';
import * as reportes from '../../services/reportes.service';
import { exigirRol } from '../autorizacion';
import { validarCambioRol, validarHost, validarRangoReporte } from '../validacion';

const rolesDominio: Record<RolGraphQL, 'admin' | 'barista' | 'mozo' | 'cliente'> = {
  [RolGraphQL.Admin]: 'admin',
  [RolGraphQL.Barista]: 'barista',
  [RolGraphQL.Mozo]: 'mozo',
  [RolGraphQL.Cliente]: 'cliente',
};
const hostsPermitidos = new Set(['localhost', '127.0.0.1', 'proveedor.origen.com']);

export const queryAdmin: NonNullable<Resolvers['Query']> = {
  usuarios: (_parent, _args, contexto) => {
    exigirRol(contexto, ['admin']);
    return usuarios.listar();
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
};

function comprobarConexion(host: string): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = connect({ host, port: 443 });
    socket.setTimeout(1000);
    socket.once('connect', () => { socket.destroy(); resolve(true); });
    socket.once('error', () => { socket.destroy(); resolve(false); });
    socket.once('timeout', () => { socket.destroy(); resolve(false); });
  });
}
