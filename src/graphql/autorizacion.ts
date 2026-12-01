import { GraphQLError } from 'graphql';
import type { Rol } from '../tipos';
import type { ContextoGraphQL } from './contexto';

export function exigirRol(contexto: ContextoGraphQL, roles: readonly Rol[]): void {
  if (!contexto.usuario) {
    throw new GraphQLError('Necesitás iniciar sesión.', { extensions: { code: 'UNAUTHENTICATED' } });
  }
  if (!roles.includes(contexto.usuario.rol)) {
    throw new GraphQLError('No tenés permisos para esta operación.', { extensions: { code: 'FORBIDDEN' } });
  }
}
