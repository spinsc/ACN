// Mudar a venda de uma OP que já saiu do Comercial (Onda 3 do PLANO_COMERCIAL.md, 3.1; decisões D2, D21 e D22 do Matheus em 24/12/2026): o que trava depois do kit,
// quem precisa de motivo, quem é avisado e como o "de → para" é escrito. Regras puras; gravação e aviso em MudancaDeVendaDados.ts.
import { setorComAOp, type SetorComAOp } from './PausaDaOpRegras.ts';
import { formatarCep } from './Cep.ts';
import { enderecoEmLinha } from './EnderecoEntrega.ts';
import { temNota } from './Retiradas.ts';

/** Depois do kit fechado só mudam por pedido (D21): é o que refaz o que já foi separado. Chassi, placa, datas, cliente, endereço e observações seguem livres. */
export const TRAVADOS_NO_KIT: readonly string[] = ['itens_vendidos', 'veiculo_id', 'modelo', 'veiculo', 'fluxo_entrega', 'quantidade', 'tipo_projeto', 'frete_responsavel'];

export const CAMPOS_DO_ENDERECO: readonly string[] = ['destino_cep', 'destino_cidade', 'destino_uf', 'destino_logradouro', 'destino_numero', 'destino_bairro', 'destino_complemento', 'destino_destinatario', 'destino_telefone'];

/** A mudança de venda que quem está com a OP precisa saber (3.1): itens, carro, fluxo, destino, CIF/FOB, quantidade e prazo. */
export const AVISADOS: readonly string[] = [...TRAVADOS_NO_KIT, ...CAMPOS_DO_ENDERECO, 'data_prevista_entrega', 'prazo_entrega_comercial', 'prazo_entrega_producao', 'prazo_dias_apos_chegada'];

/** Etapas em que o kit ainda não foi fechado. A OP devolvida ao Comercial entra: foi devolvida justamente para ser corrigida. */
export const ETAPAS_ANTES_DO_KIT: readonly string[] = ['Em Espera Engenharia', 'Em Analise Engenharia', 'Devolvida para Engenharia', 'Em Espera PCP', 'Devolvida PCP', 'Devolvida Comercial',
  'Aguardando Almox', 'Aguardando Servico de Terceiro', 'Aguardando Agendamento Manutenção', 'Manutenção Agendada'];
export const ETAPAS_ENCERRADAS: readonly string[] = ['Faturado', 'Cancelado'];
const ETAPAS_NA_LIBERACAO = ['Aguardando Liberacao Comercial', 'Aprovado CQ - Aguardando Liberacao Comercial'];
const ETAPAS_NO_FISCAL = ['Aguarda Emissao NF', 'Faturado e Disponivel para Entrega'];

export type OpDaMudanca = { id?: unknown; opl?: unknown; status_geral?: unknown; status_bom?: unknown; envio_partes?: unknown };

export function kitFechado(op: OpDaMudanca): boolean {
  const s = String(op.status_geral || '');
  if (!s) return false;
  if (!ETAPAS_ANTES_DO_KIT.includes(s)) return true;
  const partes = op.envio_partes;   // venda composta: a parte de um setor já embalada conta como kit fechado
  return !!partes && typeof partes === 'object' && Object.keys(partes).length > 0;
}

export const camposTravados = (mudados: object): string[] => TRAVADOS_NO_KIT.filter(k => k in mudados);
export const camposDaVenda = (mudados: object): string[] => AVISADOS.filter(k => k in mudados);
export const mudouOEndereco = (mudados: object): boolean => CAMPOS_DO_ENDERECO.some(k => k in mudados);

const ROTULOS: Record<string, string> = {
  itens_vendidos: 'Itens vendidos', veiculo_id: 'Veículo do catálogo', modelo: 'Modelo', veiculo: 'Equipamento/veículo', fluxo_entrega: 'Fluxo de entrega', quantidade: 'Quantidade',
  tipo_projeto: 'Tipo de projeto', frete_responsavel: 'Frete (CIF/FOB)', destino_cep: 'CEP de entrega', destino_cidade: 'Cidade de entrega', destino_uf: 'UF de entrega',
  destino_logradouro: 'Rua de entrega', destino_numero: 'Número', destino_bairro: 'Bairro', destino_complemento: 'Complemento', destino_destinatario: 'Quem recebe',
  destino_telefone: 'Telefone de quem recebe', data_prevista_entrega: 'Previsão de entrega', prazo_entrega_comercial: 'Prazo comercial', prazo_entrega_producao: 'Prazo de produção',
  prazo_dias_apos_chegada: 'Prazo após a chegada (dias)', valor_total: 'Valor total', numero_nf: 'NF-e', numero_nf_servico: 'NFS-e',
};
export const rotuloDaMudanca = (campo: string): string => ROTULOS[campo] || campo;

/** Vazio = pode gravar. Quem não é gerente não muda, depois do kit, o que refaz (D21). */
export function motivoDaTrava(op: OpDaMudanca, mudados: object, ehGerente: boolean): string {
  const travados = camposTravados(mudados);
  if (ehGerente || !travados.length || !kitFechado(op)) return '';
  return `O kit desta OP já foi fechado (${String(op.status_geral || 'sem etapa')}): ${travados.map(rotuloDaMudanca).join(', ')} só muda por pedido. Use "Pedir mudança", ou peça ao gerente. Nada foi gravado.`;
}

/** Gerente e Admin mudam mesmo depois do kit, com um motivo escrito (D22). */
export const pedeMotivo = (op: OpDaMudanca, mudados: object, ehGerente: boolean): boolean => ehGerente && camposTravados(mudados).length > 0 && kitFechado(op);
export const erroDoMotivo = (motivo: unknown): string => (String(motivo ?? '').trim().length >= 5 ? '' : 'Escreva o motivo (pelo menos 5 letras).');

// D7 do Comercial (decisão do Matheus em 26/12/2026): com a nota emitida, o Comercial vê mas não muda o valor nem o número da nota; quem tem a edição completa (gerentes e Admin) corrige.
export const TRAVADOS_NA_NOTA: readonly string[] = ['valor_total', 'numero_nf', 'numero_nf_servico'];
const ETAPAS_FATURADAS: readonly string[] = ['Faturado', 'Faturado e Disponivel para Entrega'];
export type OpDaNota = { id?: unknown; numero_nf?: unknown; numero_nf_servico?: unknown; data_emissao_nf?: unknown; status_geral?: unknown };

/** A nota já saiu: há número (zeros e traços não valem), dia de emissão (vale o faturamento antecipado) ou a OP já está faturada. */
export const notaEmitida = (op: OpDaNota): boolean =>
  temNota(op.numero_nf) || temNota(op.numero_nf_servico) || !!op.data_emissao_nf || ETAPAS_FATURADAS.includes(String(op.status_geral || ''));

export const camposDaNotaMudados = (mudados: object): string[] => TRAVADOS_NA_NOTA.filter(k => k in mudados);

/** Vazio = pode gravar. */
export function motivoDaNota(op: OpDaNota, mudados: object, ehGerente: boolean): string {
  const travados = camposDaNotaMudados(mudados);
  if (ehGerente || !travados.length || !notaEmitida(op)) return '';
  return `A nota desta OP já saiu: ${travados.map(rotuloDaMudanca).join(', ')} só muda com um gerente ou o Admin. Nada foi gravado.`;
}

/** Já saiu do Comercial e não terminou: a mudança de venda tem de chegar a quem está com ela. */
export function saiuDoComercial(op: OpDaMudanca): boolean {
  const s = String(op.status_geral || '');
  return !!s && s !== 'Devolvida Comercial' && !ETAPAS_ENCERRADAS.includes(s);
}

const PCP: SetorComAOp = { rotulo: 'PCP', aba: 'pcp', responsaveis: 'PCP' };
const FISCAL: SetorComAOp = { rotulo: 'Fiscal', aba: 'fiscal', responsaveis: 'Fiscal' };

/** Quem está com a OP (a conta da pausa) e, com a lista de material já liberada, também o PCP para rever. `noTelecom` = a separação ou a instalação dela é do Telecom. */
export function setoresDaMudanca(op: OpDaMudanca, noTelecom: boolean): SetorComAOp[] {
  const s = String(op.status_geral || '');
  const setores: SetorComAOp[] = [];
  if (ETAPAS_NO_FISCAL.includes(s)) setores.push(FISCAL);
  else if (!ETAPAS_NA_LIBERACAO.includes(s)) setores.push(setorComAOp(s, noTelecom));   // na liberação a OP está com o próprio Comercial
  if (String(op.status_bom || '') === 'BOM Liberado' && !setores.some(x => x.aba === 'pcp')) setores.push(PCP);
  return setores;
}

const itensEmTexto = (v: unknown): string => {
  const lista = Array.isArray(v) ? v as { quantidade?: unknown; nome?: unknown }[] : [];
  return lista.length ? lista.map(i => `${i.quantidade ?? 1}× ${i.nome ?? ''}`).join(', ') : 'nenhum';
};
const valorEmTexto = (campo: string, v: unknown): string => {
  if (campo === 'itens_vendidos') return itensEmTexto(v);
  const t = String(v ?? '').trim();
  if (!t) return 'vazio';
  const dia = /^(\d{4})-(\d{2})-(\d{2})/.exec(t);
  return dia && campo !== 'quantidade' ? `${dia[3]}/${dia[2]}/${dia[1]}` : t;
};

/** "Fluxo de entrega: envio_material → adaptacao_matriz; Quantidade: 1 → 2". O veículo do catálogo aparece pelo modelo (o código da ficha não diz nada a ninguém). */
export function textoDaMudanca(antes: Record<string, unknown>, mudados: Record<string, unknown>): string {
  return camposDaVenda(mudados)
    .filter(k => !(k === 'veiculo_id' && 'modelo' in mudados))
    .map(k => k === 'veiculo_id' ? `${rotuloDaMudanca(k)}: trocado` : `${rotuloDaMudanca(k)}: ${valorEmTexto(k, antes[k])} → ${valorEmTexto(k, mudados[k])}`)
    .join('; ');
}

// ── 3.3: o frete aberto e quem pediu a correção ──

export type EnderecoDaOp = { id?: unknown; opl?: unknown; destino_cep?: unknown; destino_cidade?: unknown; destino_uf?: unknown; destino_logradouro?: unknown; destino_numero?: unknown; destino_bairro?: unknown; destino_complemento?: unknown; destino_destinatario?: unknown; destino_telefone?: unknown };
const t = (v: unknown) => String(v ?? '').trim();

/** Os mesmos campos que a embalagem põe no pedido de frete (PlanoDaEmbalagem.destinoNoFrete): a Logística lê daqui. */
export function destinoDoFrete(op: EnderecoDaOp) {
  return {
    destino: [t(op.destino_cidade), t(op.destino_uf)].filter(Boolean).join(' / '),
    cep_destino: formatarCep(op.destino_cep),
    destino_endereco: enderecoEmLinha(op as never) || null,
    destino_destinatario: t(op.destino_destinatario) || null,
    destino_telefone: t(op.destino_telefone) || null,
  };
}

/** O frete aberto aponta para outro lugar que a OP? Só compara quando os dois têm CEP (frete manual sem CEP não acusa nada). */
export function freteComOutroEndereco(frete: { cep_destino?: unknown; destino_endereco?: unknown }, op: EnderecoDaOp): boolean {
  const cepFrete = t(frete.cep_destino).replace(/\D/g, ''), cepOp = t(op.destino_cep).replace(/\D/g, '');
  if (!cepFrete || !cepOp) return false;
  if (cepFrete !== cepOp) return true;
  const linha = (v: unknown) => t(v).toLocaleLowerCase('pt-BR').replace(/\s+/g, ' ');
  return !!linha(frete.destino_endereco) && linha(frete.destino_endereco) !== linha(destinoDoFrete(op).destino_endereco);
}

export type Andamento = { texto?: unknown; usuario_id?: unknown; usuario_nome?: unknown; criado_em?: unknown };
export type QuemPediu = { id: string; nome: string };
export const textoDoCorrigido = (opl: unknown, o: 'endereco' | 'documento', quem: string): string =>
  `Corrigido na OP ${opl}: ${o === 'endereco' ? 'o endereço de entrega' : 'o CPF/CNPJ do cliente'} (${quem}). Pode seguir.`;

/** Quem pediu a correção e ainda não teve resposta (o último pedido de cada tipo no andamento da OP, sem um "Corrigido" depois). */
export function pedidosEmAberto(andamentos: readonly Andamento[], opl: unknown): { endereco: QuemPediu | null; documento: QuemPediu | null } {
  const ordem = [...andamentos].sort((a, b) => String(b.criado_em || '').localeCompare(String(a.criado_em || '')));
  const achar = (pedido: string, corrigido: string): QuemPediu | null => {
    for (const a of ordem) {
      const texto = t(a.texto);
      if (texto.startsWith(corrigido)) return null;
      if (texto.startsWith(pedido)) return a.usuario_id ? { id: String(a.usuario_id), nome: t(a.usuario_nome) || 'Quem pediu' } : null;
    }
    return null;
  };
  return {
    endereco: achar(`Endereço de entrega da OP ${opl} precisa ser corrigido`, `Corrigido na OP ${opl}: o endereço`),
    documento: achar(`Falta o CPF/CNPJ do cliente na OP ${opl}:`, `Corrigido na OP ${opl}: o CPF/CNPJ`),
  };
}
