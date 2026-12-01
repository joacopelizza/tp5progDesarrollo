import { readFileSync } from 'node:fs';
import path from 'node:path';
import { ApolloServer } from '@apollo/server';
import type { GraphQLFormattedError } from 'graphql';
import config from '../config';
import type { ContextoGraphQL } from './contexto';
import { resolvers } from './resolvers';

const typeDefs = readFileSync(path.join(__dirname, 'schema.graphql'), 'utf8');

export function formatearError(error: GraphQLFormattedError): GraphQLFormattedError {
  if (error.extensions?.code === 'GRAPHQL_PARSE_FAILED' || error.extensions?.code === 'GRAPHQL_VALIDATION_FAILED') {
    return error;
  }
  if (error.extensions?.code && error.extensions.code !== 'INTERNAL_SERVER_ERROR') return error;
  return {
    message: 'Ocurrió un error interno.',
    ...(error.locations ? { locations: error.locations } : {}),
    ...(error.path ? { path: error.path } : {}),
    extensions: { code: 'INTERNAL_SERVER_ERROR' },
  };
}

export const servidorGraphQL = new ApolloServer<ContextoGraphQL>({
  typeDefs,
  resolvers,
  csrfPrevention: true,
  introspection: config.nodeEnv !== 'production',
  formatError: formatearError,
  includeStacktraceInErrorResponses: false,
  validationRules: [],
});

export const servidorGraphQLListo = servidorGraphQL.start();
