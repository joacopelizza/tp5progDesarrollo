import * as db from '../db';
import { calcularPrecio } from '../catalogo';
import type { QueryResult, QueryResultRow } from 'pg';
import type { Pedido, PedidoConItems, PedidoItem, Producto } from '../tipos';
import { crearErrorHttp, idPositivo, textoDentroDeRango, valoresValidos } from '../validacion';
import { transicionPedidoValida } from '../estados-pedido';


/** Un renglÃ³n del pedido, tal como llega en el cuerpo de la peticiÃ³n. */
export interface ItemPedido {
  productoId: number;
  cantidad: number;
}

/** Pedido nuevo, tal como llega en el cuerpo de la peticiÃ³n. */
export interface NuevoPedido {
  mesa: string | null;
  cliente: string;
  items: ItemPedido[];
}

/** Id tal como llega en la URL (texto) o ya convertido. */
type Id = number | string;

export interface ConsultaListaPedidos {
  <T extends QueryResultRow = QueryResultRow>(sql: string, parametros?: unknown[]): Promise<QueryResult<T>>;
}


/**
 * Servicio de pedidos.
 *
 * -----------------------------------------------------------------------------
 * ValidaciÃ³n de entrada (OWASP A04:2021)
 * -----------------------------------------------------------------------------
 * El servidor verifica los lÃ­mites de mesa, cliente, cantidad e items antes
 * de calcular o insertar el pedido. Los estados se limitan a la lista
 * valoresValidos.estadosPedido.
 * -----------------------------------------------------------------------------
 */

/**
 * Crea un pedido a partir de una lista de items { productoId, cantidad }.
 * Total = suma de calcularPrecio(producto) x cantidad
 */
export async function crear({ mesa, cliente, items }: NuevoPedido): Promise<PedidoConItems | null> {
  if ((mesa !== null && !mesaValida(mesa)) || !textoDentroDeRango(cliente, 2, 40)) {
    throw crearErrorHttp(400, 'Los datos del pedido no son vÃ¡lidos.');
  }
  if (!Array.isArray(items) || items.length === 0 || items.length > 20) {
    throw crearErrorHttp(400, 'El pedido debe contener entre 1 y 20 productos.');
  }

  const filas: { productoId: number; cantidad: number; precioUnitario: number }[] = [];

  for (const item of items) {
    const productoId = idPositivo(item && item.productoId);
    const cantidad = item && item.cantidad;
    if (!productoId || !Number.isInteger(cantidad) || cantidad < 1 || cantidad > 20) {
      throw crearErrorHttp(400, 'El producto o la cantidad no son vÃ¡lidos.');
    }

    const producto = await buscarProducto(productoId);
    if (!producto) throw crearErrorHttp(404, 'Producto no encontrado.');
    const precioUnitario = calcularPrecio(producto);
    filas.push({
      productoId: producto.id,
      cantidad,
      precioUnitario,
    });
  }

  const total = filas.reduce(
    (acc, f) => acc + f.precioUnitario * f.cantidad,
    0
  );

  const { rows } = await db.query<Pedido>(
    `INSERT INTO pedidos (mesa, cliente, estado, total)
     VALUES ($1, $2, 'abierto', $3)
     RETURNING *`,
    [mesa, cliente, total]
  );
  const pedido = rows[0];

  for (const fila of filas) {
    await db.query(
      `INSERT INTO pedido_items (pedido_id, producto_id, cantidad, precio_unitario)
       VALUES ($1, $2, $3, $4)`,
      [pedido.id, fila.productoId, fila.cantidad, fila.precioUnitario]
    );
  }

  return obtenerConItems(pedido.id);
}

/** Busca un producto por id (helper interno). */
async function buscarProducto(productoId: number): Promise<Producto | null> {
  const { rows } = await db.query<Producto>('SELECT * FROM productos WHERE id = $1', [productoId]);
  return rows[0] || null;
}

/** Lista pedidos (con filtro opcional por mesa). */
export async function listar(mesa?: string, limite = 50, estado?: string | null): Promise<Pedido[]> {
  return listarConConsulta(db.query, mesa, limite, estado);
}

export async function listarConConsulta(
  consulta: ConsultaListaPedidos,
  mesa?: string,
  limite = 50,
  estado?: string | null
): Promise<Pedido[]> {
  if (mesa !== undefined && !mesaValida(mesa)) {
    throw crearErrorHttp(400, 'El filtro de mesa no es vÃ¡lido.');
  }
  let sql = 'SELECT * FROM pedidos';
  const parametros: unknown[] = [];
  const filtros: string[] = [];
  if (mesa) {
    parametros.push(mesa);
    filtros.push(`mesa = $${parametros.length}`);
  }
  if (estado) {
    parametros.push(estado);
    filtros.push(`estado = $${parametros.length}`);
  }
  if (filtros.length > 0) sql += ` WHERE ${filtros.join(' AND ')}`;
  sql += ' ORDER BY id DESC';
  parametros.push(Number.isSafeInteger(limite) ? Math.min(Math.max(limite, 1), 50) : 50);
  sql += ` LIMIT $${parametros.length}`;

  const { rows } = await consulta<Pedido>(sql, parametros);
  return rows;
}

/** A mesa identifica un número positivo, no texto libre. */
function mesaValida(mesa: unknown): mesa is string {
  return typeof mesa === 'string' && /^[1-9]\d{0,9}$/.test(mesa);
}

/** Devuelve un pedido con sus items. */
export async function obtenerConItems(id: Id): Promise<PedidoConItems | null> {
  const { rows: pedidos } = await db.query<Pedido>(
    'SELECT * FROM pedidos WHERE id = $1',
    [id]
  );
  const pedido = pedidos[0];
  if (!pedido) return null;

  const { rows: items } = await db.query<PedidoItem>(
    `SELECT pi.*, pr.nombre AS producto_nombre
       FROM pedido_items pi
       JOIN productos pr ON pr.id = pi.producto_id
      WHERE pi.pedido_id = $1`,
    [id]
  );

  return { ...pedido, items };
}


/** Cambia el estado de un pedido. */
export async function cambiarEstado(id: Id, estado: string): Promise<Pedido | null> {
  if (!valoresValidos.estadosPedido.includes(estado as (typeof valoresValidos.estadosPedido)[number])) {
    throw crearErrorHttp(400, 'El estado del pedido no es vÃ¡lido.');
  }

  const { rows } = await db.query<Pedido>(
    'UPDATE pedidos SET estado = $1 WHERE id = $2 RETURNING *',
    [estado, id]
  );
  return rows[0] || null;
}

/** Cambia un estado sólo si sigue la secuencia permitida por el dominio. */
export async function cambiarEstadoConTransicion(id: Id, estado: string): Promise<Pedido | null> {
  const idNumerico = idPositivo(id);
  if (!idNumerico || !(valoresValidos.estadosPedido as readonly string[]).includes(estado) && estado !== 'cancelado') {
    throw crearErrorHttp(400, 'El estado del pedido no es válido.');
  }
  const { rows: actuales } = await db.query<Pedido>('SELECT * FROM pedidos WHERE id = $1', [idNumerico]);
  const actual = actuales[0];
  if (!actual) return null;
  if (!transicionPedidoValida(actual.estado, estado)) {
    throw crearErrorHttp(400, 'La transición de estado no es válida.');
  }
  const { rows } = await db.query<Pedido>(
    'UPDATE pedidos SET estado = $1 WHERE id = $2 AND estado = $3 RETURNING *',
    [estado, idNumerico, actual.estado]
  );
  if (!rows[0]) throw crearErrorHttp(400, 'La transición de estado no es válida.');
  return rows[0];
}
