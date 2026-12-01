import { after, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import type { Request, Response } from 'express';
import { ApolloServer } from '@apollo/server';
import type { Resolvers } from '../src/graphql/generated';
import { crearAuthMutations } from '../src/graphql/resolvers/usuario';
import { resolvers } from '../src/graphql/resolvers';
import { crearContexto, type ContextoGraphQL } from '../src/graphql/contexto';
import { crearLoaders } from '../src/graphql/loaders';
import { sesiones } from '../src/middleware/sesion';
import { crearServidorGraphQL } from '../src/graphql/servidor';

const servidores: ApolloServer<ContextoGraphQL>[] = [];

after(async () => {
  await Promise.all(servidores.map((servidor) => servidor.stop()));
});

describe('Mutaciones de sesión GraphQL', () => {
  it('CA-8: login establece cookie HttpOnly y esa cookie permite consultar yo', async () => {
    const usuario = {
      id: 42,
      username: 'barista_demo',
      password: 'hash-de-prueba',
      rol: 'barista' as const,
      nombre: 'Barista',
      creado_en: new Date('2026-01-01T12:00:00.000Z'),
    };
    let cookie: string | undefined;
    let opcionesCookie: Record<string, unknown> | undefined;
    const respuestaHttp = {
      cookie: (_nombre: string, valor: string, opciones: Record<string, unknown>) => {
        cookie = valor;
        opcionesCookie = opciones;
      },
      clearCookie: () => undefined,
    } as unknown as Response;
    const requestHttp = {
      headers: {}, ip: '127.0.0.1', socket: { remoteAddress: '127.0.0.1' },
    } as Request;
    const auth = crearAuthMutations({ autenticar: async () => usuario }, { registrar: () => true });
    const mapa: Resolvers = {
      ...resolvers,
      Mutation: { ...resolvers.Mutation, ...auth },
    };
    const servidor = new ApolloServer<ContextoGraphQL>({
      typeDefs: readFileSync(path.join(__dirname, '../src/graphql/schema.graphql'), 'utf8'),
      resolvers: mapa,
    });
    servidores.push(servidor);
    await servidor.start();

    const contexto = {
      request: requestHttp,
      response: respuestaHttp,
      usuario: null,
      loaders: crearLoaders(),
    } satisfies ContextoGraphQL;
    const login = await servidor.executeOperation({
      query: 'mutation Login($usuario:String!, $contrasena:String!) { login(usuario:$usuario, contrasena:$contrasena) { id rol } }',
      variables: { usuario: 'barista_demo', contrasena: 'secreto' },
    }, { contextValue: contexto });

    assert.equal(login.body.kind, 'single');
    if (login.body.kind !== 'single') throw new Error('Se esperaba respuesta individual.');
    assert.equal(login.body.singleResult.errors, undefined);
    assert.ok(cookie);
    assert.equal(opcionesCookie?.httpOnly, true);

    const requestConCookie = { headers: { cookie: `sid=${cookie}` } } as Request;
    const contextoConCookie = crearContexto(requestConCookie, respuestaHttp);
    const yo = await servidor.executeOperation({ query: 'query YoDespuesDeLogin { yo { usuario rol } }' }, {
      contextValue: contextoConCookie,
    });
    assert.equal(yo.body.kind, 'single');
    if (yo.body.kind !== 'single') throw new Error('Se esperaba respuesta individual.');
    assert.deepEqual(JSON.parse(JSON.stringify(yo.body.singleResult.data)), {
      yo: { usuario: 'barista_demo', rol: 'BARISTA' },
    });
    for (const id of sesiones.keys()) sesiones.delete(id);
  });

  it('CA-8: usuario inexistente y contraseña incorrecta muestran el mismo error', async () => {
    const errores: string[] = [];
    const auth = crearAuthMutations({ autenticar: async () => null }, { registrar: () => true });
    const mapa: Resolvers = { ...resolvers, Mutation: { ...resolvers.Mutation, ...auth } };
    const servidor = new ApolloServer<ContextoGraphQL>({
      typeDefs: readFileSync(path.join(__dirname, '../src/graphql/schema.graphql'), 'utf8'),
      resolvers: mapa,
    });
    servidores.push(servidor);
    await servidor.start();
    const contexto = {
      request: { headers: {}, ip: '127.0.0.1', socket: { remoteAddress: '127.0.0.1' } } as Request,
      response: { cookie: () => undefined, clearCookie: () => undefined } as unknown as Response,
      usuario: null,
      loaders: crearLoaders(),
    } satisfies ContextoGraphQL;

    for (const [usuario, contrasena] of [['inexistente', 'secreto'], ['barista_demo', 'incorrecta']]) {
      const resultado = await servidor.executeOperation({
        query: 'mutation LoginFallido($usuario:String!, $contrasena:String!) { login(usuario:$usuario, contrasena:$contrasena) { id } }',
        variables: { usuario, contrasena },
      }, { contextValue: contexto });
      assert.equal(resultado.body.kind, 'single');
      if (resultado.body.kind !== 'single') throw new Error('Se esperaba respuesta individual.');
      errores.push(resultado.body.singleResult.errors?.[0]?.message ?? '');
      assert.equal(resultado.body.singleResult.errors?.[0]?.extensions?.code, 'UNAUTHENTICATED');
    }

    assert.equal(errores[0], errores[1]);
    assert.equal(errores[0], 'Usuario o contraseña incorrectos.');
  });

  it('CA-12: cada login con alias consume un intento del límite', async () => {
    let intentos = 0;
    let autenticaciones = 0;
    const usuario = {
      id: 43,
      username: 'cliente_demo',
      password: 'hash-de-prueba',
      rol: 'cliente' as const,
      nombre: 'Cliente',
      creado_en: new Date('2026-01-01T12:00:00.000Z'),
    };
    const auth = crearAuthMutations(
      { autenticar: async () => { autenticaciones += 1; return usuario; } },
      { registrar: () => { intentos += 1; return intentos <= 5; } }
    );
    const mapa: Resolvers = { ...resolvers, Mutation: { ...resolvers.Mutation, ...auth } };
    const servidor = crearServidorGraphQL('test', mapa);
    servidores.push(servidor);
    await servidor.start();
    const aliases = Array.from({ length: 6 }, (_valor, indice) =>
      `login${indice}: login(usuario: "cliente", contrasena: "incorrecta") { id }`
    ).join('\n');
    const resultado = await servidor.executeOperation({
      query: `mutation IntentosConAlias { ${aliases} }`,
    }, {
      contextValue: {
        request: { headers: {}, ip: '127.0.0.1', socket: { remoteAddress: '127.0.0.1' } } as Request,
        response: { cookie: () => undefined, clearCookie: () => undefined } as unknown as Response,
        usuario: null,
        loaders: crearLoaders(),
      } satisfies ContextoGraphQL,
    });

    assert.equal(resultado.body.kind, 'single');
    if (resultado.body.kind !== 'single') throw new Error('Se esperaba respuesta individual.');
    assert.equal(intentos, 6);
    assert.equal(autenticaciones, 5);
    assert.equal(resultado.body.singleResult.errors?.[0]?.extensions?.code, 'TOO_MANY_REQUESTS');
    for (const id of sesiones.keys()) sesiones.delete(id);
  });
});
