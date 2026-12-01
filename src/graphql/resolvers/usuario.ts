import { Rol as RolGraphQL, type Resolvers } from '../generated';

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
