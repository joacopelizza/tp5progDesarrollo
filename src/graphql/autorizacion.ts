import { GraphQLError } from 'graphql';
import type { Rol } from '../tipos';
import type { UsuarioSesion } from '../tipos';
import type { ContextoGraphQL } from './contexto';

export function exigirRol(contexto: ContextoGraphQL, roles: readonly Rol[]): UsuarioSesion {
  const usuario = contexto.usuario;
  if (!usuario) {
    throw new GraphQLError('Necesitás iniciar sesión.', { extensions: { code: 'UNAUTHENTICATED' } });
  }
  if (!roles.includes(usuario.rol)) {
    throw new GraphQLError('No tenés permisos para esta operación.', { extensions: { code: 'FORBIDDEN' } });
  }
  return usuario;
}
