import { describe, it, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../src/app';
import * as db from '../src/db';

after(async () => {
  await db.pool.end();
});

describe('GraphQL HTTP', () => {
  it('CA-1: POST /graphql interpreta y rechaza un documento mal formado con errors', async () => {
    const respuesta = await request(app)
      .post('/graphql')
      .set('Content-Type', 'application/json')
      .send({ query: 'query DocumentoRoto {' });

    assert.equal(respuesta.status, 400);
    assert.ok(Array.isArray(respuesta.body.errors));
    assert.ok(respuesta.body.errors.length > 0);
  });
});
