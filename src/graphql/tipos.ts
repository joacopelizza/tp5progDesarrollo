import type { Comentario, Pedido, PedidoConItems, PedidoItem, ProductoConPrecio, UsuarioSesion } from '../tipos';

export interface ItemPedidoSource extends PedidoItem {}

export interface MesaSource {
  id: string;
  numero: number;
}

export interface ReporteOrigenSource {
  origen: string;
  unidades: number;
  facturado: number;
  pedidos: number;
}

export interface VariedadSource {
  nombre: string;
  descripcion: string;
}

export type ProductoSource = ProductoConPrecio;
export type PedidoSource = Pedido | PedidoConItems;
export type UsuarioSource = UsuarioSesion;
export type ResenaSource = Comentario;
