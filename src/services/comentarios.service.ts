import * as db from '../db';
import type { QueryResult, QueryResultRow } from 'pg';
import type { Comentario } from '../tipos';
import { crearErrorHttp } from '../validacion';


/** Datos de una reseña nueva, tal como llegan en el cuerpo de la petición. */

export interface NuevoComentario {
  autor: string;
  texto: string;
  calificacion: number;
}

export interface ConsultaListaResenas {
  <T extends QueryResultRow = QueryResultRow>(sql: string, parametros?: unknown[]): Promise<QueryResult<T>>;
}

/**
 * Servicio de comentarios / reseñas de la cafetería.
 *
 * -----------------------------------------------------------------------------
 * Validación de entrada (OWASP A04:2021)
 * -----------------------------------------------------------------------------
 * La creación comprueba longitud de nombre y texto, y limita la calificación.
 *
 * -----------------------------------------------------------------------------
 * Protección frente a Cross-Site Scripting almacenado (OWASP A03:2021)
 * -----------------------------------------------------------------------------
 * El texto se guarda como dato y el cliente lo escapa al construir la vista.
 *
 * La CSP se configura en la aplicación como defensa adicional.
 */

/** Lista todos los comentarios, del más nuevo al más viejo. */

export async function listar(limite = 50): Promise<Comentario[]> {
  return listarConConsulta(db.query, limite);
}

export async function listarConConsulta(consulta: ConsultaListaResenas, limite = 50): Promise<Comentario[]> {
  const limit = Number.isSafeInteger(limite) ? Math.min(Math.max(limite, 1), 50) : 50;
  const { rows } = await consulta<Comentario>(
    'SELECT * FROM comentarios ORDER BY id DESC LIMIT $1',
    [limit]
  );
  return rows;
}

/** Crea un comentario. */
export async function crear({ autor, texto, calificacion }: NuevoComentario): Promise<Comentario> {
  if (
    typeof autor !== 'string' || autor.trim().length < 1 || autor.trim().length > 80 ||
    typeof texto !== 'string' || texto.trim().length < 1 || texto.length > 500
  ) {
    throw crearErrorHttp(400, 'El nombre o el texto de la reseña no son válidos.');
  }
  if (!Number.isInteger(calificacion) || calificacion < 1 || calificacion > 5) {
    throw crearErrorHttp(400, 'La calificación debe ser un entero entre 1 y 5.');
  }


  const { rows } = await db.query<Comentario>(
    `INSERT INTO comentarios (autor, texto, calificacion)
     VALUES ($1, $2, $3)
     RETURNING *`,
    [autor, texto, calificacion]
  );
  return rows[0];
}


export async function eliminar(id: number | string): Promise<Comentario | null> {
  const { rows } = await db.query<Comentario>(
    'DELETE FROM comentarios WHERE id = $1 RETURNING *',
    [id]
  );
  return rows[0] || null;
}
