import type { CodegenConfig } from '@graphql-codegen/cli';

const config: CodegenConfig = {
  schema: ['src/graphql/schema.graphql', 'src/graphql/schema.test.graphql'],
  generates: {
    'src/graphql/generated.ts': {
      plugins: ['typescript', 'typescript-resolvers'],
      config: {
        useIndexSignature: false,
        contextType: './contexto#ContextoGraphQL',
        mappers: {
          Producto: './tipos#ProductoSource',
          Pedido: './tipos#PedidoSource',
          ItemPedido: './tipos#ItemPedidoSource',
          Mesa: './tipos#MesaSource',
          Resena: '../tipos#Comentario',
          Usuario: '../tipos#UsuarioSesion',
          ReporteOrigen: './tipos#ReporteOrigenSource',
          Variedad: './tipos#VariedadSource',
        },
        strictScalars: true,
        scalars: { ID: 'string', String: 'string', Boolean: 'boolean', Int: 'number', Float: 'number' },
      },
    },
  },
};

export default config;
