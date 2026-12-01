import type { Request, Response } from 'express';
import { obtenerSesion } from '../middleware/sesion';
import type { UsuarioSesion } from '../tipos';

export interface ContextoGraphQL {
  request: Request;
  response: Response;
  usuario: UsuarioSesion | null;
}

export function crearContexto(request: Request, response: Response): ContextoGraphQL {
  return {
    request,
    response,
    usuario: obtenerSesion(request)?.usuario ?? null,
  };
}
