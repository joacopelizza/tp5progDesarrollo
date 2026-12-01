import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { QueryResult, QueryResultRow } from 'pg';
import { listarConConsulta, type ConsultaListaPedidos } from '../src/services/pedidos.service';

describe('Listas GraphQL acotadas en SQL', () => {
  it('CA-13: aplica el máximo de 50 en SQL con parámetros', async () => {
    let consultaRealizada: { sql: string; parametros: unknown[] } | undefined;
    const consulta: ConsultaListaPedidos = async <T extends QueryResultRow>(sql: string, parametros: unknown[] = []): Promise<QueryResult<T>> => {
      consultaRealizada = { sql, parametros };
      return { command: 'SELECT', rowCount: 0, oid: 0, fields: [], rows: [] };
    };

    await listarConConsulta(consulta, undefined, 500);

    assert.ok(consultaRealizada?.sql.endsWith('LIMIT $1'));
    assert.deepEqual(consultaRealizada?.parametros, [50]);
  });

  it('CA-13: parametriza el filtro de mesa y el límite sin concatenarlos al SQL', async () => {
    let consultaRealizada: { sql: string; parametros: unknown[] } | undefined;
    const consulta: ConsultaListaPedidos = async <T extends QueryResultRow>(sql: string, parametros: unknown[] = []): Promise<QueryResult<T>> => {
      consultaRealizada = { sql, parametros };
      return { command: 'SELECT', rowCount: 0, oid: 0, fields: [], rows: [] };
    };

    await listarConConsulta(consulta, '4', 20);

    assert.ok(consultaRealizada?.sql.includes('mesa = $1'));
    assert.ok(consultaRealizada?.sql.endsWith('LIMIT $2'));
    assert.deepEqual(consultaRealizada?.parametros, ['4', 20]);
  });
});
