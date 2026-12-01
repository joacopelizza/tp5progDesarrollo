export type EstadoPedidoPersistido = 'abierto' | 'preparando' | 'listo' | 'entregado' | 'cancelado';

const transiciones: Record<EstadoPedidoPersistido, readonly EstadoPedidoPersistido[]> = {
  abierto: ['preparando', 'cancelado'],
  preparando: ['listo'],
  listo: ['entregado'],
  entregado: [],
  cancelado: [],
};

export function transicionPedidoValida(actual: string, siguiente: string): boolean {
  return actual in transiciones && transiciones[actual as EstadoPedidoPersistido].includes(siguiente as EstadoPedidoPersistido);
}
