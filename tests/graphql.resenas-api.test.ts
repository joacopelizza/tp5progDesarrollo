import { after, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import type { Request, Response } from 'express';
import { ApolloServer } from '@apollo/server';
import { resolvers } from '../src/graphql/resolvers';
import { crearResolversResena, type ServiciosResenaGraphQL } from '../src/graphql/resolvers/resena';
import type { ContextoGraphQL } from '../src/graphql/contexto';
import { crearLoaders } from '../src/graphql/loaders';
import { formatearError, servidorGraphQL } from '../src/graphql/servidor';
import type { Comentario } from '../src/tipos';

const resenaGuardada: Comentario = {
  id: 12,
  autor: 'cliente_demo',
  texto: '<script>alert(1)</script>Muy rico',
  calificacion: 5,
  creado_en: new Date('2026-11-25T12:00:00.000Z'),
};

const servicios: ServiciosResenaGraphQL = {
  listar: async () => [resenaGuardada],
  crear: async () => resenaGuardada,
};

const servidores: ApolloServer<ContextoGraphQL>[] = [];

after(async () => {
  await Promise.all(servidores.map((servidor) => servidor.stop()));
  await servidorGraphQL.stop();
});

describe('Reseñas como operaciones GraphQL', () => {
  it('CA-7: guarda el texto tal cual y usa el autor de la sesión', async () => {
    let entradaServicio: Parameters<ServiciosResenaGraphQL['crear']>[0] | undefined;
    const servidor = await iniciarServidor({
      ...servicios,
      crear: async (entrada) => {
        entradaServicio = entrada;
        return { ...resenaGuardada, autor: entrada.autor, texto: entrada.texto };
      },
    });
    const resultado = await servidor.executeOperation({
      query: 'mutation CrearResena($texto: String!, $puntaje: Int!) { crearResena(texto: $texto, puntaje: $puntaje) { id autor texto puntaje } }',
      variables: { texto: '<script>alert(1)</script>Muy rico', puntaje: 5 },
    }, { contextValue: contexto({ id: 8, username: 'cliente_demo', rol: 'cliente', nombre: 'Cliente' }) });

    assert.equal(resultado.body.kind, 'single');
    if (resultado.body.kind !== 'single') throw new Error('Se esperaba una respuesta individual.');
    assert.deepEqual(JSON.parse(JSON.stringify(resultado.body.singleResult.data)), {
      crearResena: { id: '12', autor: 'cliente_demo', texto: '<script>alert(1)</script>Muy rico', puntaje: 5 },
    });
    assert.deepEqual(entradaServicio, {
      autor: 'cliente_demo', texto: '<script>alert(1)</script>Muy rico', calificacion: 5,
    });
  });

  it('CA-7: las reseñas públicas devuelven el texto original y su fecha ISO', async () => {
    const servidor = await iniciarServidor(servicios);
    const resultado = await servidor.executeOperation({
      query: 'query Resenas { resenas { id autor texto puntaje creadaEn } }',
    }, { contextValue: contexto(null) });

    assert.equal(resultado.body.kind, 'single');
    if (resultado.body.kind !== 'single') throw new Error('Se esperaba una respuesta individual.');
    assert.deepEqual(JSON.parse(JSON.stringify(resultado.body.singleResult.data)), {
      resenas: [{
        id: '12', autor: 'cliente_demo', texto: '<script>alert(1)</script>Muy rico', puntaje: 5,
        creadaEn: '2026-11-25T12:00:00.000Z',
      }],
    });
  });

  it('CA-7: texto vacío se rechaza con BAD_USER_INPUT antes del servicio', async () => {
    let llamadas = 0;
    const servidor = await iniciarServidor({
      ...servicios,
      crear: async () => { llamadas += 1; return resenaGuardada; },
    });
    const resultado = await servidor.executeOperation({
      query: 'mutation ResenaVacia { crearResena(texto: "", puntaje: 5) { id } }',
    }, { contextValue: contexto({ id: 8, username: 'cliente_demo', rol: 'cliente', nombre: 'Cliente' }) });

    assert.equal(resultado.body.kind, 'single');
    if (resultado.body.kind !== 'single') throw new Error('Se esperaba una respuesta individual.');
    assert.equal(resultado.body.singleResult.errors?.[0]?.extensions?.code, 'BAD_USER_INPUT');
    assert.equal(llamadas, 0);
  });
});

async function iniciarServidor(servicio: ServiciosResenaGraphQL): Promise<ApolloServer<ContextoGraphQL>> {
  const base = resolvers;
  const resenas = crearResolversResena(servicio);
  const servidor = new ApolloServer<ContextoGraphQL>({
    typeDefs: readFileSync(path.join(__dirname, '../src/graphql/schema.graphql'), 'utf8'),
    resolvers: {
      ...base,
      Query: { ...base.Query, ...resenas.Query },
      Mutation: { ...base.Mutation, ...resenas.Mutation },
      Resena: { ...base.Resena, ...resenas.Resena },
    },
    formatError: formatearError,
  });
  await servidor.start();
  servidores.push(servidor);
  return servidor;
}

function contexto(usuario: ContextoGraphQL['usuario']): ContextoGraphQL {
  return {
    request: {} as Request,
    response: {} as Response,
    usuario,
    loaders: crearLoaders(),
  };
}
