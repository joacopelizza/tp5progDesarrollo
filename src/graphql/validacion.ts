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
