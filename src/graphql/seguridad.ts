import { GraphQLError, Kind, type ValidationRule } from 'graphql';

const MAX_ALIAS = 10;
const MAX_PROFUNDIDAD = 6;
const MAX_COSTO = 200;
const MAX_LIMIT = 50;

export const reglaLimitesGraphQL: ValidationRule = (context) => {
  let alias = 0;
  let costo = 0;
  let excesoReportado = false;

  return {
    OperationDefinition: () => {
      alias = 0;
      costo = 0;
      excesoReportado = false;
    },
    Field(node, _key, _parent, _path, ancestors) {
      const ancestrosCampo = ancestors.filter((ancestor) =>
        !Array.isArray(ancestor) && 'kind' in ancestor && ancestor.kind === Kind.FIELD
      );
      const profundidad = ancestrosCampo.length + 1;
      if (node.alias) alias += 1;
      costo += 1;

      const emitirExceso = (mensaje: string): void => {
        if (excesoReportado) return;
        excesoReportado = true;
        context.reportError(new GraphQLError(mensaje, {
          nodes: node,
          extensions: { code: 'TOO_MANY_REQUESTS' },
        }));
      };

      if (alias > MAX_ALIAS) emitirExceso('La operación supera el límite de alias permitido.');
      if (profundidad > MAX_PROFUNDIDAD) emitirExceso('La consulta supera la profundidad máxima permitida.');
      if (costo > MAX_COSTO) emitirExceso('La operación supera el costo máximo permitido.');

      const limite = node.arguments?.find((argumento) => argumento.name.value === 'limit');
      if (limite?.value.kind === Kind.INT && Number(limite.value.value) > MAX_LIMIT) {
        context.reportError(new GraphQLError(`El límite máximo por lista es ${MAX_LIMIT}.`, {
          nodes: limite,
          extensions: { code: 'BAD_USER_INPUT' },
        }));
      }
    },
  };
};
