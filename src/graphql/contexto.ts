import type { Request, Response } from 'express';
import { obtenerSesion } from '../middleware/sesion';
import type { UsuarioSesion } from '../tipos';
import { crearLoaders, type LoadersGraphQL } from './loaders';

export interface ContextoGraphQL {
  request: Request;
  response: Response;
  usuario: UsuarioSesion | null;
  loaders: LoadersGraphQL;
}

export function crearContexto(request: Request, response: Response): ContextoGraphQL {
  return {
    request,
    response,
    usuario: obtenerSesion(request)?.usuario ?? null,
    loaders: crearLoaders(),
  };
}
