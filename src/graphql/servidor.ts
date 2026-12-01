import { readFileSync } from 'node:fs';
import path from 'node:path';
import { ApolloServer } from '@apollo/server';
import { ApolloServerPluginLandingPageDisabled } from '@apollo/server/plugin/disabled';
import { GraphQLError, type GraphQLFormattedError } from 'graphql';
import config from '../config';
import type { ContextoGraphQL } from './contexto';
import { resolvers } from './resolvers';
import type { Resolvers } from './generated';
import { reglaLimitesGraphQL } from './seguridad';
import { operacionesFixtures as operacionesFixturesPorDefecto, type OperacionesFixtures } from './fixtures';

const typeDefs = readFileSync(path.join(__dirname, 'schema.graphql'), 'utf8');
const typeDefsFixtures = readFileSync(path.join(__dirname, 'schema.test.graphql'), 'utf8');

export function formatearError(error: GraphQLFormattedError, errorOriginal?: unknown): GraphQLFormattedError {
  const mensajeLimite = new Map<string, string>([
    ['La operación supera el límite de alias permitido.', 'TOO_MANY_REQUESTS'],
    ['La consulta supera la profundidad máxima permitida.', 'TOO_MANY_REQUESTS'],
    ['La operación supera el costo máximo permitido.', 'TOO_MANY_REQUESTS'],
  ]).get(error.message);
  if (mensajeLimite) {
    return { ...error, extensions: { ...error.extensions, code: mensajeLimite } };
  }
  if (error.message.startsWith('El límite máximo por lista es ')) {
    return { ...error, extensions: { ...error.extensions, code: 'BAD_USER_INPUT' } };
  }
  const original = errorOriginal instanceof GraphQLError ? errorOriginal.originalError : undefined;
  const status = original && 'status' in original && typeof original.status === 'number'
    ? original.status
    : undefined;
  const codigoPorEstado: Record<number, string> = {
    400: 'BAD_USER_INPUT',
    401: 'UNAUTHENTICATED',
    403: 'FORBIDDEN',
    404: 'NOT_FOUND',
    429: 'TOO_MANY_REQUESTS',
  };
  const codigoEsperado = status ? codigoPorEstado[status] : undefined;
  if (codigoEsperado) {
    return {
      message: error.message,
      ...(error.locations ? { locations: error.locations } : {}),
      ...(error.path ? { path: error.path } : {}),
      extensions: { code: codigoEsperado },
    };
  }
  const codigo = error.extensions?.code;
  if (typeof codigo === 'string' && [
    'BAD_USER_INPUT', 'NOT_FOUND', 'UNAUTHENTICATED', 'FORBIDDEN', 'TOO_MANY_REQUESTS',
    'GRAPHQL_PARSE_FAILED', 'GRAPHQL_VALIDATION_FAILED',
  ].includes(codigo)) return error;
  return {
    message: 'Ocurrió un error interno.',
    ...(error.locations ? { locations: error.locations } : {}),
    ...(error.path ? { path: error.path } : {}),
    extensions: { code: 'INTERNAL_SERVER_ERROR' },
  };
}

export function crearServidorGraphQL(
  entorno: string = config.nodeEnv,
  mapaResolvers: Resolvers = resolvers,
  operacionesFixtures: OperacionesFixtures = operacionesFixturesPorDefecto
): ApolloServer<ContextoGraphQL> {
  const sdl = entorno === 'test' ? `${typeDefs}\n${typeDefsFixtures}` : typeDefs;
  const mapaPorEntorno: Resolvers = entorno === 'test'
    ? {
      ...mapaResolvers,
      Mutation: {
        ...mapaResolvers.Mutation,
        resetear: () => operacionesFixtures.resetear(),
        sembrar: () => operacionesFixtures.sembrar(),
      },
    }
    : mapaResolvers;
  return new ApolloServer<ContextoGraphQL>({
    typeDefs: sdl,
    resolvers: mapaPorEntorno,
    csrfPrevention: true,
    introspection: entorno !== 'production',
    hideSchemaDetailsFromClientErrors: entorno === 'production',
    plugins: [ApolloServerPluginLandingPageDisabled()],
    formatError: formatearError,
    includeStacktraceInErrorResponses: false,
    validationRules: [reglaLimitesGraphQL],
  });
}

export const servidorGraphQL = crearServidorGraphQL();

export const servidorGraphQLListo = servidorGraphQL.start();
