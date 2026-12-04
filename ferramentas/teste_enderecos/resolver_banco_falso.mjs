// Para testar regras puras de um módulo que também importa o banco (`import { bancoLogistica as supabase } from './banco'`): o teste registra este resolvedor DEPOIS do `resolver_ts.mjs`
// e `./banco` passa a ser um objeto vazio, sem rede. O teste só chama as funções puras, nunca a que grava (04/12/2026).
// `./AuditSystem` (tela .tsx que grava auditoria) também vira um objeto vazio: o `ConfigEstrutura.ts` o importa só para `logChange` (04/12/2026).
export async function resolve(specifier, context, nextResolve) {
  if (specifier === './banco' || specifier === '../banco') {
    const vazio = 'export const bancoLogistica = {}; export const bancoGeral = {}; export const bancoDinamico = {}; export const bancoOp = {};';
    return { url: 'data:text/javascript,' + encodeURIComponent(vazio), shortCircuit: true };
  }
  if (specifier === './AuditSystem') {
    return { url: 'data:text/javascript,' + encodeURIComponent('export const logChange = () => {};'), shortCircuit: true };
  }
  return nextResolve(specifier, context);
}
