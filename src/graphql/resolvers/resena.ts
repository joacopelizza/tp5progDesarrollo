import { GraphQLError } from 'graphql';
import type { Resolvers } from '../generated';
import * as comentarios from '../../services/comentarios.service';
import { exigirRol } from '../autorizacion';
import { validarLimiteLista, validarResena } from '../validacion';

export type ServiciosResenaGraphQL = Pick<typeof comentarios, 'listar' | 'crear'>;

const resenaFieldsDefault: NonNullable<Resolvers['Resena']> = {
  id: (resena) => String(resena.id),
  autor: (resena) => resena.autor ?? 'Cliente',
  texto: (resena) => resena.texto ?? '',
  puntaje: (resena) => resena.calificacion ?? 0,
  creadaEn: (resena) => resena.creado_en?.toISOString() ?? '',
};

export function crearResolversResena(servicios: ServiciosResenaGraphQL = comentarios): {
  Query: NonNullable<Resolvers['Query']>;
  Mutation: NonNullable<Resolvers['Mutation']>;
  Resena: NonNullable<Resolvers['Resena']>;
} {
  return {
    Query: {
      resenas: (_parent, { limit }) => servicios.listar(validarLimiteLista(limit)),
    },
    Mutation: {
      crearResena: async (_parent, args, contexto) => {
        const usuario = exigirRol(contexto, ['admin', 'barista', 'mozo', 'cliente']);
        const entrada = validarResena(args);
        try {
          return await servicios.crear({
            autor: usuario.username,
            texto: entrada.texto,
            calificacion: entrada.puntaje,
          });
        } catch (error) {
          if (error instanceof Error && 'status' in error && error.status === 400) {
            throw new GraphQLError(error.message, { extensions: { code: 'BAD_USER_INPUT' } });
          }
          throw error;
        }
      },
    },
    Resena: resenaFieldsDefault,
  };
}

const resolversResena = crearResolversResena();
export const queryResenas = resolversResena.Query;
export const resenaMutations = resolversResena.Mutation;
export const resenaFields = resolversResena.Resena;
