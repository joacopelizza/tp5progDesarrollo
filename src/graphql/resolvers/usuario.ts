import { Rol as RolGraphQL, type Resolvers } from '../generated';
import { GraphQLError } from 'graphql';
import * as usuarios from '../../services/usuarios.service';
import { crearSesion, destruirSesion } from '../../middleware/sesion';
import { limitadorLogin } from '../limitador-login';
import { validarLogin } from '../validacion';

const rolesGraphQL: Record<string, RolGraphQL> = {
  admin: RolGraphQL.Admin,
  barista: RolGraphQL.Barista,
  mozo: RolGraphQL.Mozo,
  cliente: RolGraphQL.Cliente,
};

export const queryUsuario: NonNullable<Resolvers['Query']> = {
  yo: (_parent, _args, contexto) => contexto.usuario,
};

export const usuarioFields: NonNullable<Resolvers['Usuario']> = {
  id: (usuario) => String(usuario.id),
  usuario: (usuario) => usuario.username,
  rol: (usuario) => rolesGraphQL[usuario.rol],
};

export function crearAuthMutations(
  servicio: Pick<typeof usuarios, 'autenticar'> = usuarios,
  limitador: Pick<typeof limitadorLogin, 'registrar'> = limitadorLogin
): NonNullable<Resolvers['Mutation']> {
  return {
  login: async (_parent, args, contexto) => {
    const entrada = validarLogin(args);
    const clave = contexto.request.ip ?? contexto.request.socket.remoteAddress ?? 'desconocido';
    if (!limitador.registrar(clave)) {
      throw new GraphQLError('Demasiados intentos. Esperá antes de volver a intentar.', {
        extensions: { code: 'TOO_MANY_REQUESTS' },
      });
    }
    const usuario = await servicio.autenticar(entrada.usuario, entrada.contrasena);
    if (!usuario) {
      throw new GraphQLError('Usuario o contraseña incorrectos.', {
        extensions: { code: 'UNAUTHENTICATED' },
      });
    }
    const sesion = {
      id: usuario.id,
      username: usuario.username,
      rol: usuario.rol,
      nombre: usuario.nombre,
    };
    crearSesion(contexto.request, contexto.response, sesion);
    return sesion;
  },
  logout: (_parent, _args, contexto) => {
    destruirSesion(contexto.request);
    contexto.response.clearCookie('sid', {
      path: '/', httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
    });
    return true;
  },
  };
}

export const authMutations = crearAuthMutations();
