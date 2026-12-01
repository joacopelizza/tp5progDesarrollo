import { EstadoPedido as EstadoPedidoGraphQL } from './generated';

export type EstadoPedidoInterno = 'abierto' | 'preparando' | 'listo' | 'entregado' | 'cancelado';

const desdeGraphQL: Record<EstadoPedidoGraphQL, EstadoPedidoInterno> = {
  [EstadoPedidoGraphQL.Pendiente]: 'abierto',
  [EstadoPedidoGraphQL.EnPreparacion]: 'preparando',
  [EstadoPedidoGraphQL.Listo]: 'listo',
  [EstadoPedidoGraphQL.Entregado]: 'entregado',
  [EstadoPedidoGraphQL.Cancelado]: 'cancelado',
};

const aGraphQL: Record<EstadoPedidoInterno, EstadoPedidoGraphQL> = {
  abierto: EstadoPedidoGraphQL.Pendiente,
  preparando: EstadoPedidoGraphQL.EnPreparacion,
  listo: EstadoPedidoGraphQL.Listo,
  entregado: EstadoPedidoGraphQL.Entregado,
  cancelado: EstadoPedidoGraphQL.Cancelado,
};

const transiciones: Record<EstadoPedidoInterno, readonly EstadoPedidoInterno[]> = {
  abierto: ['preparando', 'cancelado'],
  preparando: ['listo'],
  listo: ['entregado'],
  entregado: [],
  cancelado: [],
};

export function estadoDesdeGraphQL(estado: EstadoPedidoGraphQL): EstadoPedidoInterno {
  return desdeGraphQL[estado];
}

export function estadoAGraphQL(estado: string): EstadoPedidoGraphQL {
  if (estado in aGraphQL) return aGraphQL[estado as EstadoPedidoInterno];
  throw new Error('El pedido tiene un estado desconocido.');
}

export function transicionPedidoValida(actual: string, siguiente: string): boolean {
  return actual in transiciones && transiciones[actual as EstadoPedidoInterno].includes(siguiente as EstadoPedidoInterno);
}
