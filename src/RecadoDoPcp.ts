// PCP 2.5 (17/12/2026, decisão D16 do Matheus: "mostrar as observações ao Almoxarifado, fila e kit").
//
// O recado que acompanha a lista de material para quem a separa mora em `oples.obs_liberacao_bom`: é o campo
// "Observações para o Almoxarifado" da janela Configurar OP (a Engenharia escreve o mesmo campo ao liberar a BOM,
// e a garantia o preenche sozinha). Até aqui nenhuma tela o lia, e reabrir a janela começava em branco: salvar
// apagava o que estava escrito.

import { ehOpDeGarantia } from './FluxoEntrega';

export type OpComRecado = { opl?: unknown; tipo_projeto?: string | null; obs_liberacao_bom?: unknown };

export const recadoDaOp = (o: OpComRecado | null | undefined): string => String(o?.obs_liberacao_bom ?? '').trim();

/** Na OP de garantia quem escreve é o SAC (a lista nasce na ficha e nem passa pelo PCP). */
export const rotuloDoRecado = (o: OpComRecado | null | undefined): string => (ehOpDeGarantia(o) ? 'Recado do SAC' : 'Recado do PCP');

/**
 * Com que texto o campo abre. Várias OPs (lote) com o MESMO recado abrem com ele; com recados diferentes o campo
 * abre em branco (`diferentes`), para não levar o recado de uma unidade às outras sem a pessoa ver.
 */
export function recadoInicial(ops: OpComRecado[]): { texto: string; diferentes: boolean } {
  const textos = ops.map(recadoDaOp);
  const diferentes = new Set(textos).size > 1;
  return { texto: diferentes ? '' : (textos[0] || ''), diferentes };
}

/** O que vai a cada OP. Com recados diferentes, campo em branco mantém o de cada uma; senão vale o que está no campo (apagar apaga). */
export function recadoParaGravar(digitado: string, diferentes: boolean, daOp: OpComRecado | null | undefined): string {
  const t = String(digitado || '').trim();
  return !t && diferentes ? recadoDaOp(daOp) : t;
}

/** Outra pessoa mudou o recado gravado enquanto a janela estava aberta, e salvar o trocaria por outro texto. */
export function recadoMudouNoBanco(aoAbrir: string | undefined, noBanco: OpComRecado | null | undefined, vaiGravar: string): boolean {
  if (!noBanco) return false;
  const agora = recadoDaOp(noBanco);
  return agora !== String(aoAbrir ?? '') && agora !== vaiGravar;
}

/** Os recados das OPs, juntando as que têm o mesmo texto. OP sem recado fica de fora. */
export function recadosDasOps(ops: OpComRecado[]): { texto: string; opls: string[]; rotulo: string }[] {
  const grupos = new Map<string, { texto: string; opls: string[]; rotulo: string }>();
  for (const o of ops) {
    const texto = recadoDaOp(o);
    if (!texto) continue;
    const rotulo = rotuloDoRecado(o);
    const chave = `${rotulo}|${texto}`;
    const g = grupos.get(chave) || { texto, opls: [], rotulo };
    g.opls.push(String(o.opl ?? ''));
    grupos.set(chave, g);
  }
  return [...grupos.values()];
}

/** Os números de um grupo de unidades, curtos: "D0800.2610/01, /02 e /03". */
export function numerosCurtos(opls: string[]): string {
  if (opls.length < 2) return opls[0] || '';
  const base = (opls[0] || '').replace(/\/\d+$/, '');
  const curtos = opls.map((n, i) => (i && n.startsWith(`${base}/`) ? n.slice(base.length) : n));
  return `${curtos.slice(0, -1).join(', ')} e ${curtos[curtos.length - 1]}`;
}
