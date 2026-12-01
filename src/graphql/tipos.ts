import type { Comentario, Pedido, PedidoItem, ProductoConPrecio, UsuarioSesion } from '../tipos';

export interface ItemPedidoSource extends PedidoItem {}

export interface MesaSource {
  id: string;
  numero: number;
}

export interface ReporteOrigenSource {
  origen: string;
  unidades: number;
  facturado: number;
}

export interface VariedadSource {
  nombre: string;
  descripcion: string;
}

export type ProductoSource = ProductoConPrecio;
export type PedidoSource = Pedido;
export type UsuarioSource = UsuarioSesion;
export type ResenaSource = Comentario;
