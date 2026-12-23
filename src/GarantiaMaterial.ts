// ─────────────────────────────────────────────────────────────────────────────
// OP DE GARANTIA — o material que um atendimento em garantia manda ao cliente (pedido do Matheus em 11/12/2026, a partir da OS-0075/2026 e da ficha GAR-0002/2026)
//
// Antes a ficha de garantia não tinha como mandar material: a OS esperava a Adaptação marcar a data de um carro que não vinha, e o material (as peças que o fornecedor
// mandou e o que a gente manda junto) dependia de pedido à mão ao Almoxarifado e de frete aberto à mão na Logística. Decisões do Matheus em 11/12/2026:
//   • a ficha gera uma OP do tipo "Garantia", de VALOR ZERO, que segue o caminho que a OP de envio já tem: nasce direto na fila do Almoxarifado (sem PCP, com a lista de
//     material já pronta como BOM), o Almoxarifado separa (o estoque baixa) e embala, o pedido de frete vai à Logística e, quando o frete SAI, a OP vai direto ao Fiscal
//     para a nota de remessa em garantia (sem a liberação do Comercial: não há venda a liberar; FluxoEntrega.statusDeLiberacaoComercial) e depois à entrega;
//   • o número é "<OP de origem>-G<nº da ficha>" (ex.: A1562.2610-G0002): mostra a venda de onde veio e a letra da empresa vem junto. Sem OP de origem, quem gera digita;
//   • todos os setores veem que é garantia (selo GARANTIA ao lado do número, SeloGarantia.tsx; a descrição do frete e o recado ao Fiscal dizem isso).
// Suposições minhas (a confirmar): o frete é por nossa conta (CIF) e não soma a valor nenhum; a ficha só encerra com as OPs de garantia entregues (ou canceladas) e as OS
// concluídas; só o responsável pelo atendimento e a gerência geram a OP (a mesma regra de quem conduz a ficha).
//
// Regras puras (o teste roda direto no Node: ferramentas/teste_enderecos/teste_garantia_material_regras.mjs). A leitura e a gravação estão em GarantiaMaterialTela.tsx.
// ─────────────────────────────────────────────────────────────────────────────
import { TIPO_GARANTIA_OP, ehOpDeGarantia } from './FluxoEntrega';
import { baseOplDe } from './BaseDoLote';
import { enderecoQueFalta } from './EnderecoEntrega';
import { cepParaGravar } from './Cep';
import { erroDoDocumentoDoCliente, documentoParaGravar } from './ClienteDocumentoOp';
import { codigoDaEmpresa, empresaDaLetraDaOp, type CodigoDeEmpresa } from './Empresas';
import { podeConduzirGarantia, bloqueioForaDaGarantia, evento } from './GarantiaModelo';
import { STATUS_OS_ENCERRADOS } from './SacFluxo';
import type { FichaG } from './GarantiaDominio';
import type { UsuarioParcial } from './UsuarioLogado';
import type { Livre } from './LivreTipos';

export { TIPO_GARANTIA_OP, ehOpDeGarantia };
/** A OP de garantia nasce na fila do Almoxarifado, já com a BOM: não passa pelo PCP (o relógio do PCP não começa). */
export const STATUS_INICIAL_DA_OP_DE_GARANTIA = 'Aguardando Almox';
export const FLUXO_DA_OP_DE_GARANTIA = 'envio_material';
/** Etapas em que a OP de garantia já terminou: entregue ("Faturado", o último passo do Fiscal) ou cancelada. As outras seguram o encerramento da ficha. */
export const ETAPAS_FINAIS_DA_OP = ['Faturado', 'Cancelado'];
/** Etapas em que a OS da ficha já foi executada (o atendimento terminou), cancelada ou entregue: as outras seguram o encerramento da ficha. */
export const ETAPAS_DA_OS_JA_EXECUTADA = ['Concluído', 'Aguardando Envio Fiscal', 'Aguardando Emissão NF', 'Faturada - Aguardando Entrega', ...STATUS_OS_ENCERRADOS];
/** Prazo sugerido para o material chegar ao cliente: uma semana. É só a sugestão da janela; vale o que a pessoa escolher. */
export const DIAS_SUGERIDOS_PARA_CHEGAR = 7;


const txt = (v: unknown) => String(v ?? '').trim();
const diaValido = (v: unknown) => /^\d{4}-\d{2}-\d{2}$/.test(txt(v)) && !Number.isNaN(Date.parse(txt(v) + 'T12:00:00Z'));

/** O sequencial da ficha com 4 dígitos ("GAR-0002/2026" → "0002"); sem número legível, o `seq` gravado; nada disso = null. */
export function sequenciaDaFicha(g: { numero?: unknown; seq?: unknown } | null | undefined): string | null {
  const m = /GAR-(\d+)/i.exec(txt(g?.numero));
  if (m) return m[1].padStart(4, '0');
  const s = Number(g?.seq);
  return Number.isInteger(s) && s > 0 ? String(s).padStart(4, '0') : null;
}

/**
 * O número sugerido da OP de garantia: "<OP de origem>-G<nº da ficha>". O "/NN" de unidade de lote sai do número de propósito: com a barra, a OP de garantia seria lida como
 * mais uma unidade do lote (as telas acham as unidades por "<base>/%"). Sem OP de origem (a ficha veio de uma OS ou de outro lugar) devolve null: quem gera digita.
 */
export function numeroSugerido(g: FichaG | null | undefined, origemOpl: unknown): string | null {
  const base = baseOplDe(txt(origemOpl)).replace(/\//g, '-');
  const seq = sequenciaDaFicha(g);
  if (!base || !seq) return null;
  return `${base}-G${seq}`;
}

/** O número livre: o sugerido ou, se ele já existe (segunda remessa de material da mesma ficha), o mesmo com "-2", "-3"… Comparação sem maiúscula nem espaço nas pontas. */
export function numeroLivre(sugerido: string, existentes: unknown[]): string {
  const usados = new Set((existentes || []).map(e => txt(e).toUpperCase()));
  if (!usados.has(sugerido.toUpperCase())) return sugerido;
  for (let n = 2; n < 100; n++) { const c = `${sugerido}-${n}`; if (!usados.has(c.toUpperCase())) return c; }
  return `${sugerido}-${Date.now()}`;
}

/** O número digitado ou sugerido vale? Vazio = erro; com "/" = erro (seria lido como unidade de lote). */
export function erroDoNumero(numero: unknown): string {
  const n = txt(numero);
  if (!n) return 'Informe o número da OP de garantia.';
  if (n.includes('/')) return 'O número da OP de garantia não pode ter "/": com a barra ela seria lida como uma unidade de lote. Use "-" no lugar.';
  if (n.length > 40) return 'O número da OP de garantia passa de 40 letras: encurte.';
  return '';
}

/** A empresa da OP de garantia: a que fatura a OP de origem; sem ela, a letra do número de origem; sem nenhuma das duas, null (a pessoa escolhe, nunca vira ACN por padrão). */
export function empresaDaOrigem(origem: { opl?: unknown; faturamento_empresa?: unknown } | null | undefined): CodigoDeEmpresa | null {
  return codigoDaEmpresa(origem?.faturamento_empresa) || empresaDaLetraDaOp(origem?.opl);
}

/** O texto que a coluna antiga `oples.faturamento_empresa` guarda (a Nova OP grava "ACN" ou "Detech"; as telas antigas comparam com esse texto). */
export const textoDaEmpresaNaOp = (codigo: CodigoDeEmpresa): string => (codigo === 'DETECH' ? 'Detech' : 'ACN');

/** Quem gera a OP de garantia: o responsável pelo atendimento e a gerência, com a ficha aberta, a avaliação técnica feita e, fora da garantia, o alinhamento e a autorização. */
export function podeEnviarMaterial(g: FichaG | null | undefined, u: UsuarioParcial | null | undefined): { ok: boolean; motivo: string } {
  if (!g || g.situacao !== 'aberto') return { ok: false, motivo: 'O atendimento não está aberto.' };
  if (!u || !podeConduzirGarantia(g, u)) return { ok: false, motivo: 'Só o responsável pelo atendimento e a gerência mandam material ao cliente.' };
  if (!g.avaliacao) return { ok: false, motivo: 'Falta a avaliação técnica do atendimento (é ela que diz se está dentro da garantia).' };
  const fora = bloqueioForaDaGarantia(g);
  if (fora.bloqueado) return { ok: false, motivo: `Atendimento fora da garantia: falta ${fora.faltas.join(' e ')}.` };
  return { ok: true, motivo: '' };
}

export type FormDoMaterial = {
  numero: string;
  empresa: string;        // código: 'ACN' ou 'DETECH' (vazio = ninguém escolheu)
  itens: Livre[];         // linhas no formato da BOM: item_id, codigo, nome, unidade, quantidade, descricao
  destinatario: string;
  documento: string;      // CPF ou CNPJ de quem recebe (a Logística cota o frete com ele)
  telefone: string;
  cep: string; cidade: string; uf: string; logradouro: string; numero_endereco: string; bairro: string; complemento: string;
  prazo: string;          // AAAA-MM-DD: até quando o material deve chegar
  observacao: string;     // recado ao Almoxarifado
};

const somarDias = (dia: string, n: number) => { const d = new Date(dia + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

/** O formulário de partida: o número sugerido, a empresa da origem, quem recebe e o telefone pela ficha, e o prazo de uma semana. O endereço começa vazio de propósito:
 *  o material vai para quem faz o atendimento (cliente ou terceiro), que pode não ser o endereço da venda. */
export function formularioInicial(g: FichaG, origem: { opl?: unknown; faturamento_empresa?: unknown } | null, existentes: unknown[], hoje: string): FormDoMaterial {
  const sugerido = numeroSugerido(g, origem?.opl ?? (g?.origem_tipo === 'op' ? g?.origem_ref : null));
  const contato = txt(g?.cliente_contato);
  return {
    numero: sugerido ? numeroLivre(sugerido, existentes) : '',
    empresa: empresaDaOrigem(origem || (g?.origem_tipo === 'op' ? { opl: g?.origem_ref } : null)) || '',
    itens: [],
    destinatario: txt(g?.cliente_nome),
    documento: '',
    telefone: contato.includes('@') ? '' : contato,
    cep: '', cidade: '', uf: '', logradouro: '', numero_endereco: '', bairro: '', complemento: '',
    prazo: somarDias(hoje, DIAS_SUGERIDOS_PARA_CHEGAR),
    observacao: '',
  };
}

/** As linhas preenchidas da lista de material (as que têm nome). */
export const linhasPreenchidas = (itens: Livre[]): Livre[] => (itens || []).filter(l => txt(l?.nome));

/** O endereço no formato da OP (o mesmo que a embalagem e a Logística leem). */
export const enderecoDaOp = (f: FormDoMaterial) => ({
  destino_cep: txt(f.cep), destino_cidade: txt(f.cidade), destino_uf: txt(f.uf).toUpperCase(),
  destino_logradouro: txt(f.logradouro), destino_numero: txt(f.numero_endereco), destino_bairro: txt(f.bairro), destino_complemento: txt(f.complemento),
  destino_destinatario: txt(f.destinatario), destino_telefone: txt(f.telefone),
});

/** O que impede de gerar a OP; vazio = pode gerar. Na ordem da janela, para a pessoa corrigir de cima para baixo. */
export function erroDoMaterial(f: FormDoMaterial, hoje: string): string {
  const linhas = linhasPreenchidas(f.itens);
  if (!linhas.length) return 'Monte a lista do material: ao menos um item do cadastro.';
  const semCodigo = linhas.filter(l => !l.item_id).map(l => txt(l.nome));
  if (semCodigo.length) return `Escolha do cadastro (com código) ${semCodigo.length === 1 ? 'o item' : 'os itens'}: ${semCodigo.join(', ')}. O Almoxarifado só separa e dá baixa do que tem código.`;
  const semQtd = linhas.filter(l => !(Number(String(l.quantidade ?? '').replace(',', '.')) > 0)).map(l => txt(l.nome));
  if (semQtd.length) return `Informe a quantidade (maior que zero) de: ${semQtd.join(', ')}.`;
  const eNum = erroDoNumero(f.numero); if (eNum) return eNum;
  if (f.empresa !== 'ACN' && f.empresa !== 'DETECH') return 'Escolha a empresa que emite a nota de remessa em garantia (ACN ou DETECH).';
  const eDoc = erroDoDocumentoDoCliente(f.documento, true);
  if (eDoc) return eDoc.replace('do cliente', 'de quem recebe').replace('o Financeiro precisa dele para cotar o frete do envio de material', 'a Logística cota o frete com ele');
  const faltas = enderecoQueFalta(enderecoDaOp(f));
  if (faltas.length) return `Falta no endereço de entrega: ${faltas.join(', ')}.`;
  if (!diaValido(f.prazo)) return 'Informe até quando o material deve chegar ao cliente.';
  if (txt(f.prazo) < hoje) return 'O prazo para o material chegar não pode ser um dia que já passou.';
  return '';
}

/** Quantidade como número (aceita vírgula). */
const qtd = (v: unknown) => Number(String(v ?? '').replace(',', '.')) || 0;

/** As linhas da BOM gravada na OP: só o que tem código, com a quantidade em número. */
export const bomDoMaterial = (itens: Livre[]): Livre[] => linhasPreenchidas(itens).map(l => ({
  item_id: l.item_id, codigo: txt(l.codigo), nome: txt(l.nome), unidade: txt(l.unidade) || 'UN', quantidade: qtd(l.quantidade), descricao: txt(l.descricao), nao_cadastrado: false,
}));

/** O recado que aparece ao Fiscal na fila (RecadoAoFiscal): a nota é de remessa em garantia, sem valor de venda. */
export const recadoAoFiscal = (g: FichaG) =>
  `GARANTIA ${txt(g?.numero)}: material enviado ao cliente SEM COBRANÇA. Emitir a nota de REMESSA EM GARANTIA (não é venda). A OP tem valor zero e não gera comissão.`;

/** A linha do histórico da OP ao nascer. */
export const eventoDaOpDeGarantia = (g: FichaG) =>
  `OP de garantia gerada pela ficha ${txt(g?.numero)}: material enviado ao cliente sem cobrança. Nasceu direto no Almoxarifado, sem passar pelo PCP; depois do frete vai ao Fiscal (nota de remessa em garantia), sem a liberação do Comercial.`;

/** O que a OP de garantia grava ao nascer. Valor zero, frete por nossa conta (CIF) que não soma a nada, BOM pronta e liberada, ligada à ficha (`garantia_id`). */
export function payloadDaOpDeGarantia(g: FichaG, f: FormDoMaterial, u: UsuarioParcial, agora: string, hoje: string): Livre {
  const bom = bomDoMaterial(f.itens);
  const quem = txt(g?.responsavel?.nome) || txt(u?.nome);
  return {
    opl: txt(f.numero),
    tipo_op: 'OPL',
    faturamento_empresa: textoDaEmpresaNaOp(f.empresa as CodigoDeEmpresa),
    tipo_projeto: TIPO_GARANTIA_OP,
    origem_venda: null,
    fluxo_entrega: FLUXO_DA_OP_DE_GARANTIA,
    ...enderecoDaOp(f),
    destino_cep: cepParaGravar(f.cep),
    quantidade: 1,
    frete_responsavel: 'CIF',
    somar_frete: false,
    valor_total: 0,
    data_entrada: hoje,
    data_prevista_entrega: txt(f.prazo),
    cliente_nome: txt(g?.cliente_nome),
    cliente_documento: documentoParaGravar(f.documento),
    // quem responde pela OP é quem conduz o atendimento: é a ela que vão os avisos que iriam ao vendedor (endereço a corrigir, frete sem entrega)
    responsavel_comercial: quem,
    observacoes_comercial: `Garantia ${txt(g?.numero)} — ${txt(g?.veiculo_nome)}${txt(g?.placa) ? ` (${txt(g?.placa)})` : ''}. Material enviado sem cobrança.${txt(f.observacao) ? ` ${txt(f.observacao)}` : ''}`,
    obs_almox: txt(f.observacao) || null,
    obs_fiscal: recadoAoFiscal(g),
    resumo_servicos: `Envio de material em garantia (${txt(g?.numero)})`,
    status_geral: STATUS_INICIAL_DA_OP_DE_GARANTIA,
    data_chegada_pcp: null,
    itens_vendidos: bom.map(l => ({ nome: l.nome, item_id: l.item_id, produto_codigo: l.codigo || null, quantidade: l.quantidade })),
    bom_itens: bom,
    status_bom: 'BOM Liberado',
    data_liberacao_bom: agora,
    usuario_liberacao_bom: u?.nome || null,
    bom_liberada_em: agora,
    obs_liberacao_bom: `Material da garantia ${txt(g?.numero)}: lista feita na ficha pelo SAC.`,
    servico_terceiro: false,
    garantia_id: g.id,
    criado_por: u?.email || null,
    criado_por_nome: u?.nome || null,
  };
}

/** As OPs de garantia que ainda seguram o encerramento da ficha (nem entregues nem canceladas). */
export const opsAindaACaminho = <T extends { status_geral?: unknown }>(ops: T[]): T[] => (ops || []).filter(o => !ETAPAS_FINAIS_DA_OP.includes(txt(o?.status_geral)));
/** As OS da ficha que ainda não foram executadas. */
export const osAindaSemExecucao = <T extends { status?: unknown }>(ordens: T[]): T[] => (ordens || []).filter(o => !ETAPAS_DA_OS_JA_EXECUTADA.includes(txt(o?.status)));

/**
 * O que, do material e das OS, ainda impede encerrar a ficha (somado ao que GarantiaModelo.bloqueiosParaEncerrar já diz). `lido` = a leitura deu certo: leitura recusada
 * nunca vale como "nada a caminho" (a ficha não encerra sem conferir).
 */
export function bloqueiosDoMaterial(leitura: { lido: boolean; ops: Array<{ opl?: unknown; status_geral?: unknown }>; ordens: Array<{ numero_os?: unknown; status?: unknown }> }): string[] {
  if (!leitura.lido) return ['conferir as OPs de garantia e as OS desta ficha (a leitura falhou: tente de novo)'];
  const falta: string[] = [];
  const ops = opsAindaACaminho(leitura.ops);
  if (ops.length) falta.push(`esperar a entrega da${ops.length > 1 ? 's' : ''} OP${ops.length > 1 ? 's' : ''} de garantia ${ops.map(o => `${txt(o.opl)} (${txt(o.status_geral)})`).join(', ')}`);
  const os = osAindaSemExecucao(leitura.ordens);
  if (os.length) falta.push(`registrar a conclusão da${os.length > 1 ? 's' : ''} OS ${os.map(o => `${txt(o.numero_os)} (${txt(o.status)})`).join(', ')}`);
  return falta;
}

/** A linha que a ficha ganha no histórico quando a OP de garantia nasce (o responsável e os copiados são avisados, como em todo evento novo da ficha). */
export function registrarOpDeGarantia(g: FichaG, u: UsuarioParcial, numero: string, itens: number, agora: string): { patch?: Livre; erro?: string } {
  if (g?.situacao !== 'aberto') return { erro: 'Só o atendimento aberto recebe registros.' };
  const historico = [...(Array.isArray(g?.historico) ? g.historico : [])];
  historico.push(evento('op_garantia', u, `${txt(numero)} (${itens} ${itens === 1 ? 'item' : 'itens'}, direto para o Almoxarifado)`, agora));
  return { patch: { historico } };
}
