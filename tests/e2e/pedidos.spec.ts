import { expect, test, type APIRequestContext } from '@playwright/test';

const OPERACIONES = {
  productos: 'query ProductosE2E { productos(filtro: { tipo: EXPRESO, origen: "Colombia" }, limit: 1) { id nombre } }',
  crearPedido: 'mutation CrearPedidoE2E($input: NuevoPedidoInput!) { crearPedido(input: $input) { id estado total } }',
  resetearSembrar: 'mutation ReiniciarFixtureE2E { resetear sembrar }',
  estadoPedido: 'query EstadoPedidoE2E($id: ID!) { pedido(id: $id) { estado } }',
};

async function prepararBase(request: APIRequestContext): Promise<void> {
  const respuesta = await request.post('/graphql', { data: { query: OPERACIONES.resetearSembrar } });
  expect(respuesta.ok()).toBeTruthy();
  const cuerpo: unknown = await respuesta.json();
  expect(cuerpo).toMatchObject({ data: { resetear: true, sembrar: true } });
}

async function crearPedidoDePrueba(request: APIRequestContext): Promise<string> {
  const respuestaProductos = await request.post('/graphql', { data: { query: OPERACIONES.productos } });
  const datosProductos = await respuestaProductos.json() as { data?: { productos?: Array<{ id: string }> } };
  const productoId = datosProductos.data?.productos?.[0]?.id;
  if (!productoId) throw new Error('El catálogo de prueba no tiene productos.');
  const respuestaPedido = await request.post('/graphql', {
    data: {
      query: OPERACIONES.crearPedido,
      variables: { input: { mesaId: 4, items: [{ productoId, cantidad: 1 }] } },
    },
  });
  const datosPedido = await respuestaPedido.json() as { data?: { crearPedido?: { id: string } } };
  const pedidoId = datosPedido.data?.crearPedido?.id;
  if (!pedidoId) throw new Error('No se pudo crear el pedido de prueba.');
  return pedidoId;
}

test.beforeEach(async ({ request }) => {
  await prepararBase(request);
});

test('cliente agrega un producto y envía el pedido desde el sitio', async ({ page }) => {
  await page.goto('/');
  const producto = page.locator('.product-card').filter({ hasText: 'Espresso Pocillo Colombia' }).first();
  await expect(producto).toBeVisible();
  await producto.getByRole('button', { name: 'Agregar' }).click();
  await page.locator('#pedido-mesa').fill('4');
  await page.locator('#form-pedido button[type="submit"]').click();
  await expect(page.locator('#pedido-feedback')).toContainText('recibido');
  await expect(page.locator('#carrito')).toContainText('vacío');
});

test('barista ve un pedido y lo avanza a LISTO', async ({ page, request }) => {
  const pedidoId = await crearPedidoDePrueba(request);
  const contrasena = process.env.BARISTA_INITIAL_PASSWORD;
  if (!contrasena) throw new Error('Definí BARISTA_INITIAL_PASSWORD en .env antes de ejecutar E2E.');

  await page.goto('/barra.html');
  await page.locator('#usuario-barra').fill('barista');
  await page.locator('#contrasena-barra').fill(contrasena);
  await page.locator('#login-barra button[type="submit"]').click();

  const tarjeta = page.locator('#cola-pedidos article').filter({ hasText: `Pedido #${pedidoId}` });
  await expect(tarjeta).toBeVisible();
  await tarjeta.getByRole('button', { name: 'Empezar preparación' }).click();
  await expect(tarjeta).toContainText('EN_PREPARACION');
  await tarjeta.getByRole('button', { name: 'Marcar listo' }).click();
  await expect(tarjeta).toHaveCount(0);
  const estado = await request.post('/graphql', {
    data: { query: OPERACIONES.estadoPedido, variables: { id: pedidoId } },
  });
  expect(await estado.json()).toMatchObject({ data: { pedido: { estado: 'LISTO' } } });
});
