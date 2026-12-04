import { GraphQLError } from 'graphql';
import { z, ZodError } from 'zod';

const esquemaPedido = z.object({
  mesaId: z.number().int().min(1).max(40).nullable().optional(),
  items: z.array(z.object({
    productoId: z.string().regex(/^[1-9]\d{0,9}$/, 'El producto no es válido.').transform(Number),
    cantidad: z.number().int().min(1, 'La cantidad debe estar entre 1 y 20.').max(20, 'La cantidad debe estar entre 1 y 20.'),
  })).min(1, 'El pedido debe contener entre 1 y 20 ítems.')
    .max(20, 'El pedido debe contener entre 1 y 20 ítems.'),
});

const esquemaResena = z.object({
  texto: z.string().min(1, 'El texto debe tener entre 1 y 500 caracteres.')
    .max(500, 'El texto debe tener entre 1 y 500 caracteres.')
    .refine((texto) => texto.trim().length > 0, 'El texto no puede estar vacío.'),
  puntaje: z.number().int().min(1).max(5),
});

const esquemaLogin = z.object({
  usuario: z.string().min(1).max(80),
  contrasena: z.string().min(1).max(128),
});

const esquemaCambioRol = z.object({
  usuarioId: z.string().regex(/^[1-9]\d{0,9}$/),
  rol: z.enum(['ADMIN', 'BARISTA', 'MOZO', 'CLIENTE']),
});

const esquemaHost = z.object({
  host: z.enum(['localhost', '127.0.0.1', 'proveedor.origen.com']),
});

const esquemaReporte = z.object({
  desde: z.string().datetime({ offset: true }).nullable().optional(),
  hasta: z.string().datetime({ offset: true }).nullable().optional(),
}).refine((rango) => !rango.desde || !rango.hasta || rango.desde <= rango.hasta, {
  message: 'El inicio debe ser anterior al fin del reporte.',
});

const esquemaProducto = z.object({
  nombre: z.string().trim().min(2).max(100),
  tipo: z.enum(['EXPRESO', 'FILTRADO', 'PASTELERIA']),
  origen: z.enum(['Brasil', 'Colombia', 'Etiopía']).nullable().optional(),
  tamanio: z.string().max(40).nullable().optional(),
  gramosCafe: z.number().int().min(0).max(200).nullable().optional(),
  precioBase: z.number().int().min(0).max(1_000_000),
  precioPorGramo: z.number().int().min(0).max(100_000),
  descripcion: z.string().max(500),
});

const esquemaContrasena = z.object({
  nueva: z.string().min(12).max(128),
});

const esquemaLimiteLista = z.number().int().min(1).max(50);

function validar<T>(esquema: z.ZodType<T>, valor: unknown): T {
  try {
    return esquema.parse(valor);
  } catch (error) {
    if (error instanceof ZodError) {
      throw new GraphQLError(error.issues[0]?.message ?? 'Los datos ingresados no son válidos.', {
        extensions: { code: 'BAD_USER_INPUT' },
      });
    }
    throw error;
  }
}

export function validarPedido(valor: unknown): z.infer<typeof esquemaPedido> {
  return validar(esquemaPedido, valor);
}

export function validarResena(valor: unknown): z.infer<typeof esquemaResena> {
  return validar(esquemaResena, valor);
}

export function validarLogin(valor: unknown): z.infer<typeof esquemaLogin> {
  return validar(esquemaLogin, valor);
}

export function validarCambioRol(valor: unknown): z.infer<typeof esquemaCambioRol> {
  return validar(esquemaCambioRol, valor);
}

export function validarHost(valor: unknown): z.infer<typeof esquemaHost> {
  return validar(esquemaHost, valor);
}

export function validarRangoReporte(valor: unknown): z.infer<typeof esquemaReporte> {
  return validar(esquemaReporte, valor);
}

export function validarProducto(valor: unknown): z.infer<typeof esquemaProducto> {
  return validar(esquemaProducto, valor);
}

export function validarContrasena(valor: unknown): z.infer<typeof esquemaContrasena> {
  return validar(esquemaContrasena, valor);
}

export function validarLimiteLista(valor: number): number {
  return validar(esquemaLimiteLista, valor);
}

export function validarNoCambiarPropioRol(usuarioActualId: number, usuarioObjetivoId: string): void {
  if (Number(usuarioObjetivoId) === usuarioActualId) {
    throw new GraphQLError('No podés cambiar tu propio rol.', { extensions: { code: 'FORBIDDEN' } });
  }
}
