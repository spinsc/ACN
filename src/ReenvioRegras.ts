// Regras do reenvio de uma OP devolvida ao Comercial (PLANO_COMERCIAL, Onda 6, item 6.1). Puro: quem, para onde e o que a pergunta diz.
// Saiu de dentro da lista do CrmTab para a janela "Editar a OP" ("Salvar e reenviar") e a janela da OP ("Reenviar") usarem a MESMA regra.
import { destinoDoReenvio } from './Devolucao';
import { nasceuDiretoNoTelecom } from './RadioSemVeiculo';
import type { Opl } from './OpTipo';

/** Linha do histórico que diz quem devolveu e quando (a coluna obs_devolucao guarda só o motivo). */
export type DevolucaoDaOp = { opl_id: string; setor: string | null; usuario_nome: string | null; data_hora: string | null };

/** O que o reenvio ao PCP ou ao Telecom precisa ler da OP agora (a lista não traz esses campos). */
export const COLUNAS_DO_REENVIO = 'id,status_geral,fluxo_entrega,tipo_projeto,origem_venda,itens_vendidos,frete_responsavel,somar_frete,veiculo_id,destino_cep,destino_cidade,destino_uf,destino_logradouro,destino_numero,destino_bairro,destino_complemento,destino_destinatario,destino_telefone,pausa_comercial_em,cancel_pedido_em';

/** A OP como a lista ou a janela a tem (id e número sempre; o resto vem pelo nome). */
export type OpDoReenvio = Opl;
export type Destino = ReturnType<typeof destinoDoReenvio> & { registrado: boolean };

/** Volta para quem devolveu; sem registro de quem foi, vai ao PCP (regra de 29/09/2026 e 13/10/2026). */
export function destinoDaDevolucao(op: OpDoReenvio, dev: DevolucaoDaOp | null | undefined): Destino {
  return { ...destinoDoReenvio(dev?.setor, nasceuDiretoNoTelecom(op)), registrado: !!dev };
}

export const motivoDaDevolucao = (op: Opl): string => String(op?.obs_devolucao || '').trim() || '—';

export function perguntaDoReenvio(op: OpDoReenvio, d: Destino): string {
  return `Reenviar a OP ${op.opl} para ${d.para}?\n\nMotivo apontado: ${motivoDaDevolucao(op)}\n\nConfirme só depois de corrigir o que foi apontado.`
    + (d.registrado ? '' : '\n\nNão há registro de quem devolveu esta OP; ela vai para o PCP.');
}

export type ProntaDoLote<T extends OpDoReenvio> = { o: T; d: Destino };

export function perguntaDoReenvioDoLote<T extends OpDoReenvio>({ prontas, deFora, aoFiscal }: { prontas: ProntaDoLote<T>[]; deFora: string[]; aoFiscal: number }): string {
  return `Reenviar ${prontas.length} OP(s) devolvida(s)?\n\n${prontas.map(x => `${x.o.opl} → ${x.d.para}${x.d.registrado ? '' : ' (sem registro de quem devolveu)'} (${motivoDaDevolucao(x.o)})`).join('\n')}`
    + (deFora.length ? `\n\nFicam de fora:\n${deFora.join('\n')}` : '')
    + (aoFiscal ? `\n\nAs ${aoFiscal} devolvidas pelo Fiscal abrem a conferência do "Liberar Fiscal" em seguida.` : '')
    + '\n\nConfirme só depois de corrigir o que foi apontado.';
}

/** Quem corrige e reenvia: quem tem a aba Comercial (CRM). Lista de abas vazia = todas (mesma conta do menu). Decisão do Matheus, 25/12/2026. */
export function podeCorrigirNoComercial(u: { perfil?: string | null; abas_permitidas?: unknown } | null | undefined): boolean {
  if (!u) return false;
  if (u.perfil === 'Admin') return true;
  const abas = u.abas_permitidas;
  return !Array.isArray(abas) || abas.length === 0 || abas.includes('crm');
}
