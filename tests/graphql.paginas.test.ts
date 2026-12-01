import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { QueryResult, QueryResultRow } from 'pg';
import { listarConConsulta, type ConsultaListaPedidos } from '../src/services/pedidos.service';
import { crearLoadersConConsulta, type ConsultaGraphQL } from '../src/graphql/loaders';
import { listarConConsulta as listarCatalogoConConsulta, type ConsultaListaCatalogo } from '../src/services/catalogo.service';
import { listarConConsulta as listarResenasConConsulta, type ConsultaListaResenas } from '../src/services/comentarios.service';
import { listarConConsulta as listarUsuariosConConsulta, type ConsultaListaUsuarios } from '../src/services/usuarios.service';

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

  it('CA-13: acota en SQL los pedidos cargados desde Mesa.pedidos', async () => {
    let consultaRealizada: { sql: string; parametros: unknown[] } | undefined;
    const consulta: ConsultaGraphQL = async <T extends QueryResultRow>(sql: string, parametros: unknown[] = []): Promise<QueryResult<T>> => {
      consultaRealizada = { sql, parametros };
      return { command: 'SELECT', rowCount: 0, oid: 0, fields: [], rows: [] };
    };
    const loaders = crearLoadersConConsulta(consulta);

    await loaders.pedidosPorMesa.load({ mesaId: 4, estado: null, limit: 12 });

    assert.match(consultaRealizada?.sql ?? '', /ROW_NUMBER\(\) OVER/i);
    assert.match(consultaRealizada?.sql ?? '', /fila <= \$2/);
    assert.deepEqual(consultaRealizada?.parametros, [['4'], 12]);
  });

  it('CA-13: pagina el catálogo junto con filtros parametrizados', async () => {
    let consultaRealizada: { sql: string; parametros: unknown[] } | undefined;
    const consulta: ConsultaListaCatalogo = async <T extends QueryResultRow>(sql: string, parametros: unknown[] = []): Promise<QueryResult<T>> => {
      consultaRealizada = { sql, parametros };
      return { command: 'SELECT', rowCount: 0, oid: 0, fields: [], rows: [] };
    };

    await listarCatalogoConConsulta(consulta, { tipo: 'espresso', variedad: 'Brasil', q: 'moka', limit: 80 });

    assert.ok(consultaRealizada?.sql.endsWith('LIMIT $4'));
    assert.deepEqual(consultaRealizada?.parametros, ['espresso', 'Brasil', '%moka%', 50]);
  });

  it('CA-13: pagina las reseñas en SQL y limita el valor máximo', async () => {
    let consultaRealizada: { sql: string; parametros: unknown[] } | undefined;
    const consulta: ConsultaListaResenas = async <T extends QueryResultRow>(sql: string, parametros: unknown[] = []): Promise<QueryResult<T>> => {
      consultaRealizada = { sql, parametros };
      return { command: 'SELECT', rowCount: 0, oid: 0, fields: [], rows: [] };
    };

    await listarResenasConConsulta(consulta, 1000);

    assert.ok(consultaRealizada?.sql.endsWith('LIMIT $1'));
    assert.deepEqual(consultaRealizada?.parametros, [50]);
  });

  it('CA-13: pagina usuarios en SQL con el máximo permitido', async () => {
    let consultaRealizada: { sql: string; parametros: unknown[] } | undefined;
    const consulta: ConsultaListaUsuarios = async <T extends QueryResultRow>(sql: string, parametros: unknown[] = []): Promise<QueryResult<T>> => {
      consultaRealizada = { sql, parametros };
      return { command: 'SELECT', rowCount: 0, oid: 0, fields: [], rows: [] };
    };

    await listarUsuariosConConsulta(consulta, 300);

    assert.ok(consultaRealizada?.sql.endsWith('LIMIT $1'));
    assert.deepEqual(consultaRealizada?.parametros, [50]);
  });
});
