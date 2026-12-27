// Histórico da estrutura de instalação (24/12/2026, encerramento do plano de UX): quem mudou o quê na estrutura de um carro, e quando.
// Desde 22/10/2026 cada mudança da tela grava uma linha em `audit_log` (módulo "estrutura", `registrarNaEstrutura`), mas não havia onde ler: quando uma OP saía com o chicote errado, só pelo banco se
// descobria quem tinha mexido na regra. As mudanças feitas por planilha (direto no banco) também estão lá, algumas sem a frase pronta.
// Regra pura, sem banco; a tela é EstruturaHistoricoTela.tsx.
import { combinaBusca } from './SearchUtils';

export type LinhaDoHistorico = {
  id: string; created_at: string; user_nome: string | null; entity_type: string; entity_id: string; change_type: string;
  field_name: string | null; old_value: string | null; new_value: string | null; metadata: unknown;
};
export type MudancaDaEstrutura = {
  id: string; quando: string; quem: string; acao: 'Criou' | 'Mudou' | 'Apagou'; assunto: string; frase: string;
  campos: { campo: string; antes: string; depois: string }[]; veiculoId: string | null;
};

const ASSUNTOS: Record<string, string> = {
  veiculo_item_materiais: 'Material do item', veiculo_regras: 'Regra do veículo', item_perguntas: 'Pergunta', item_pergunta_opcoes: 'Resposta', op_configuracao_respostas: 'Resposta na OP', roteiro_etapas: 'Roteiro de montagem',
  veiculo: 'Estrutura do veículo', veiculos: 'Estrutura do veículo', cadastro_itens: 'Item',
};
const CAMPOS: Record<string, string> = {
  material_item_id: 'Material', opcao_id: 'Resposta', quantidade: 'Quantidade', tipo: 'Tipo', nome: 'Nome', texto: 'Texto', rotulo: 'Resposta', estrutura: 'Origem', regra: 'Regra',
  quando_itens: 'Aparece só com', quando_veiculo_tipo: 'Só para', auto_quando_itens: 'Automática com', multiplicar_pergunta_id: 'Multiplica por', acao: 'Usa ou tira',
};
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const dadosDe = (l: LinhaDoHistorico): Record<string, unknown> => (l.metadata && typeof l.metadata === 'object' && !Array.isArray(l.metadata) ? l.metadata as Record<string, unknown> : {});
const texto = (v: unknown): string => (typeof v === 'string' || typeof v === 'number' ? String(v).trim() : '');

/** O veículo de que a mudança trata, ou `null` quando a linha não diz (pergunta e resposta valem em qualquer carro; algumas mudanças por planilha só o citam na frase). */
export function veiculoDaLinha(l: LinhaDoHistorico): string | null {
  const m = dadosDe(l);
  const candidatos = [m.veiculo_id, m.veiculo, ...(l.entity_type === 'veiculo' || l.entity_type === 'veiculos' ? [l.entity_id] : [])];
  return candidatos.map(texto).find(c => UUID.test(c)) ?? null;
}

/** A frase da mudança: a que a tela gravou; sem ela, o que a linha diz (motivo, pergunta e OP), nunca vazia. */
export function fraseDaLinha(l: LinhaDoHistorico): string {
  const m = dadosDe(l);
  const pronta = texto(m.descricao);
  if (pronta) return pronta;
  const partes = [texto(m.pergunta) && `Pergunta "${texto(m.pergunta)}"`, texto(m.opl) && `na OP ${texto(m.opl)}`, texto(m.motivo)].filter(Boolean);
  return partes.length ? partes.join(' · ') : 'Mudança sem descrição gravada';
}

const acaoDe = (tipo: string): MudancaDaEstrutura['acao'] => (tipo === 'CREATE' ? 'Criou' : tipo === 'DELETE' ? 'Apagou' : 'Mudou');

/** Uma mudança de vários campos é gravada em uma linha por campo, no mesmo instante: vira uma mudança só, com os campos dentro. A ordem de entrada (a do banco, as mais novas primeiro) é mantida. */
export function agruparMudancas(linhas: LinhaDoHistorico[]): MudancaDaEstrutura[] {
  const grupos = new Map<string, MudancaDaEstrutura>();
  for (const l of linhas) {
    const frase = fraseDaLinha(l), quem = l.user_nome || '—';
    const chave = [l.created_at, quem, l.entity_type, l.entity_id, l.change_type, frase].join('|');
    let g = grupos.get(chave);
    if (!g) { g = { id: l.id, quando: l.created_at, quem, acao: acaoDe(l.change_type), assunto: ASSUNTOS[l.entity_type] || 'Estrutura', frase, campos: [], veiculoId: veiculoDaLinha(l) }; grupos.set(chave, g); }
    if (l.field_name && (l.old_value || l.new_value)) g.campos.push({ campo: CAMPOS[l.field_name] || l.field_name.replace(/_/g, ' '), antes: l.old_value || '—', depois: l.new_value || '—' });
  }
  return [...grupos.values()];
}

/** As mudanças que a tela mostra: as do veículo escolhido (ou todas) que combinam com a busca (sem acento, palavra a palavra, em tudo o que aparece na linha). */
export function filtrarMudancas(mudancas: MudancaDaEstrutura[], veiculoId: string | null, busca: string): MudancaDaEstrutura[] {
  return mudancas.filter(m => (!veiculoId || m.veiculoId === veiculoId)
    && combinaBusca([m.quem, m.assunto, m.acao, m.frase, ...m.campos.flatMap(c => [c.campo, c.antes, c.depois])].join(' '), busca));
}

/** Quantas mudanças não dizem de que veículo são: com o filtro "só este veículo" elas ficam de fora, e a tela avisa. */
export const semVeiculo = (mudancas: MudancaDaEstrutura[]): number => mudancas.filter(m => !m.veiculoId).length;
