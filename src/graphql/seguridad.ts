import { GraphQLError, Kind, type FieldNode, type ValidationRule } from 'graphql';

const MAX_ALIAS = 10;
const MAX_PROFUNDIDAD = 6;
const MAX_CAMPOS = 200;
const MAX_COSTO = 12_000;
const MAX_LIMIT = 50;
const CAMPOS_CON_LIMIT = new Set(['productos', 'pedidos', 'resenas', 'usuarios']);

function factorDeCampo(campo: FieldNode): number {
  if (campo.name.value === 'items') return 20;
  if (!CAMPOS_CON_LIMIT.has(campo.name.value)) return 1;
  const argumento = campo.arguments?.find((item) => item.name.value === 'limit');
  if (!argumento) return MAX_LIMIT;
  if (argumento.value.kind === Kind.INT) {
    return Math.min(Math.max(Number(argumento.value.value), 1), MAX_LIMIT);
  }
  return MAX_LIMIT;
}

function esCampo(ancestro: unknown): ancestro is FieldNode {
  return typeof ancestro === 'object' && ancestro !== null && 'kind' in ancestro && ancestro.kind === Kind.FIELD;
}

export const reglaLimitesGraphQL: ValidationRule = (context) => {
  let alias = 0;
  let campos = 0;
  let costo = 0;
  let excesoReportado = false;

  return {
    OperationDefinition: () => {
      alias = 0;
      campos = 0;
      costo = 0;
      excesoReportado = false;
    },
    Field(node, _key, _parent, _path, ancestors) {
      const ancestrosCampo = ancestors.filter(esCampo);
      const profundidad = ancestrosCampo.length + 1;
      if (node.alias) alias += 1;
      campos += 1;
      const factorAncestros = ancestrosCampo.reduce((factor, campo) => factor * factorDeCampo(campo), 1);
      costo += factorAncestros * factorDeCampo(node);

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
      if (campos > MAX_CAMPOS || costo > MAX_COSTO) emitirExceso('La operación supera el costo máximo permitido.');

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
