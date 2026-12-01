import * as db from '../db';
import { inicializarBase } from '../inicializar';
import config from '../config';
import { sesiones } from '../middleware/sesion';

export interface OperacionesFixtures {
  resetear(): Promise<boolean>;
  sembrar(): Promise<boolean>;
}

function exigirEntornoTest(): void {
  if (config.nodeEnv !== 'test') throw new Error('Las operaciones de fixtures sólo existen en el entorno de pruebas.');
}

export const operacionesFixtures: OperacionesFixtures = {
  resetear: async () => {
    exigirEntornoTest();
    await db.query('DELETE FROM pedido_items');
    await db.query('DELETE FROM pedidos');
    await db.query('DELETE FROM comentarios');
    await db.query('DELETE FROM productos');
    await db.query('DELETE FROM usuarios');
    sesiones.clear();
    return true;
  },
  sembrar: async () => {
    exigirEntornoTest();
    await inicializarBase();
    return true;
  },
};
