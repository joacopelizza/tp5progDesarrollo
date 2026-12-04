import { after, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../src/app';
import * as db from '../src/db';

after(async () => {
  await db.pool.end();
});

describe('API REST retirada', () => {
  it('CA-1: expone las funciones del dominio sólo por /graphql', async () => {
    const rutas = ['/api/auth', '/api/productos', '/api/pedidos', '/api/reportes', '/api/comentarios', '/api/admin/usuarios'];
    for (const ruta of rutas) {
      const respuesta = await request(app).get(ruta);
      assert.equal(respuesta.status, 404, `${ruta} ya no debe exponer API REST`);
    }
  });
});
