// ─────────────────────────────────────────────────────────────────────────────
// QUEM SEPARA E EMBALA UMA OP DE ENVIO — Almoxarifado ou Telecom
//
// Pedido do usuário em 22/10/2026: quando a OP é um projeto de RÁDIO e o fluxo é envio de material (a "venda para envio" do rádio), quem separa, põe o serial,
// embala e passa para a cotação de frete é o setor de TELECOM, não o Almoxarifado. O processo do Telecom é o mesmo do Almoxarifado; a única diferença é que ainda
// não há estoque no Telecom (nada dá baixa, nada é reservado).
//
// Por que derivar e não gravar: o "setor que separa" não é um dado novo da OP — sai do tipo de projeto, do fluxo de entrega e das linhas vendidas, que já existem
// em todas as OPs. Assim a OP que já está esperando no Almoxarifado (A1711.2610, Rádio em envio) aparece sozinha no Telecom, sem migrar nenhuma linha.
//
// Fatia T2 (22/10/2026): cada LINHA vendida pode dizer quem a separa (`itens_vendidos[].setor`, que vem do Cadastro de itens e o vendedor troca). Sem a marca vale o padrão
// da venda: Telecom numa OP de rádio em envio, Almoxarifado no resto. Uma venda com linhas dos dois setores é a venda COMPOSTA (fatia T3).
//
// Só as OPs de ENVIO passam por aqui: adaptação, fabricação e o resto seguem no Almoxarifado como sempre — a marca da linha só vale quando a rota é "envio de material".
// Exceção (01/12/2026): o Rádio sem veículo em adaptação na matriz ou externa também é do Telecom (`ehRadioSemVeiculoEmAdaptacao`).
// ─────────────────────────────────────────────────────────────────────────────
import { fluxoEfetivo } from './FluxoEntrega';

export const SETOR_ALMOXARIFADO = 'Almoxarifado';
export const SETOR_TELECOM = 'Telecom';
/** Os setores que separam, na ordem em que aparecem nas telas. */
export const SETORES_DE_SEPARACAO = [SETOR_ALMOXARIFADO, SETOR_TELECOM] as const;
export type SetorDaSeparacao = typeof SETOR_ALMOXARIFADO | typeof SETOR_TELECOM;
/** Tipo de projeto "Radio" (grafado sem acento, como fica gravado em oples.tipo_projeto). */
export const TIPO_RADIO = 'Radio';

/** A rota é "envio de material": só separar, embalar e enviar (o tipo "Venda para Envio" já define esta rota). */
export const ehEnvioDeMaterial = (o: any): boolean => fluxoEfetivo(o?.tipo_projeto, o?.fluxo_entrega) === 'envio_material';

/** Rádio vendido para envio: o tipo é Radio e a rota é "envio de material". Rádio com envio para adaptação de terceiro, ou com adaptação na matriz, NÃO entra:
 *  ali o Almoxarifado segue como sempre (a única exceção é o Rádio SEM veículo, logo abaixo). */
export function ehRadioEmEnvio(o: any): boolean {
  return o?.tipo_projeto === TIPO_RADIO && ehEnvioDeMaterial(o);
}

/** Os fluxos em que a OP adapta o carro: adaptação na matriz e adaptação externa. */
export const FLUXOS_DE_ADAPTACAO: readonly string[] = ['adaptacao_matriz', 'adaptacao_externa'];

/** Rádio SEM veículo do catálogo vinculado, em adaptação na matriz ou externa (pedido do usuário em 01/12/2026): não há carro para adaptar, então a OP não passa pelo PCP nem pela
 *  Adaptação; quem separa é o TELECOM, e dali ela segue para a liberação do Comercial (sem pedido de frete). Só o `veiculo_id` conta como veículo: o modelo escrito à mão não.
 *  Calculado da própria OP (nada é gravado a mais). Só vale para a OP que NUNCA passou pelo PCP (`data_chegada_pcp` vazio: é o que a OP direta guarda, ver `naoPassaPeloPcp`): uma OP de
 *  Rádio sem veículo que passou pelo PCP (unidade de um lote misto, fluxo trocado depois, OP de antes de 01/12/2026) segue o caminho de sempre, com o Almoxarifado e a produção,
 *  e nunca é levada ao Comercial sem produzir. Em 01/12/2026 nenhuma OP viva estava neste caso, então nenhuma fila existente muda de lugar. */
export function ehRadioSemVeiculoEmAdaptacao(o: { tipo_projeto?: unknown; fluxo_entrega?: unknown; veiculo_id?: unknown; data_chegada_pcp?: unknown } | null | undefined): boolean {
  return o?.tipo_projeto === TIPO_RADIO && !o?.veiculo_id && o?.data_chegada_pcp == null && FLUXOS_DE_ADAPTACAO.includes(fluxoEfetivo(o?.tipo_projeto as string, o?.fluxo_entrega as string));
}

/** O setor de uma linha sem marca: Telecom numa OP de rádio em envio (ou de rádio sem veículo em adaptação), Almoxarifado em qualquer outra. */
export const setorPadraoDaVenda = (o: any): SetorDaSeparacao => (ehRadioEmEnvio(o) || ehRadioSemVeiculoEmAdaptacao(o) ? SETOR_TELECOM : SETOR_ALMOXARIFADO);

/** Linhas vendidas com nome (a linha em branco do editor não conta). */
export const linhasVendidas = (o: any): any[] => (Array.isArray(o?.itens_vendidos) ? o.itens_vendidos : []).filter((l: any) => String(l?.nome || '').trim());

/** Quem separa esta linha: a marca da própria linha, ou o padrão da venda. */
export function setorDaLinha(linha: any, o: any): SetorDaSeparacao {
  return linha?.setor === SETOR_TELECOM || linha?.setor === SETOR_ALMOXARIFADO ? linha.setor : setorPadraoDaVenda(o);
}

/** As linhas vendidas que um setor separa. */
export const linhasDoSetor = (o: any, setor: string): any[] => linhasVendidas(o).filter(l => setorDaLinha(l, o) === setor);

/** Quais setores separam alguma coisa desta OP, na ordem fixa Almoxarifado → Telecom. Fora do envio de material é sempre só o Almoxarifado; OP de envio sem linhas
 *  vendidas segue o padrão da venda (assim a OP de rádio em envio de antes da T2, sem marca nas linhas, continua no Telecom). */
export function setoresDaSeparacao(o: any): SetorDaSeparacao[] {
  if (ehRadioSemVeiculoEmAdaptacao(o)) return [SETOR_TELECOM];   // a OP inteira é do Telecom, sem venda composta (01/12/2026)
  if (!ehEnvioDeMaterial(o)) return [SETOR_ALMOXARIFADO];
  const linhas = linhasVendidas(o);
  if (!linhas.length) return [setorPadraoDaVenda(o)];
  const usados = new Set(linhas.map(l => setorDaLinha(l, o)));
  return SETORES_DE_SEPARACAO.filter(s => usados.has(s));
}

/** Venda composta: linhas dos dois setores na mesma OP (rádio + material de adaptação). */
export const ehVendaComposta = (o: any): boolean => setoresDaSeparacao(o).length > 1;

/** O setor que separa, embala e abre o frete desta OP quando ela tem um setor só. Na venda composta são os dois (use `setoresPendentes`); aqui devolve o Almoxarifado,
 *  que é quem fecha a OP no caso de ela ser lida sem as partes. */
export function setorDaSeparacao(o: unknown): SetorDaSeparacao {
  const setores = setoresDaSeparacao(o);
  return setores.length === 1 ? setores[0] : SETOR_ALMOXARIFADO;
}

export const separaNoTelecom = (o: unknown): boolean => setorDaSeparacao(o) === SETOR_TELECOM;

// ── Venda composta, fatia T3 (22/10/2026): uma OP, duas separações, um só frete ───────────────────────────────────────────────────────────────────────────────────────
// Cada setor embala a sua parte e a guarda em `oples.envio_partes[setor]`; o setor que termina primeiro some da fila dele ("aguardando o outro setor") e, quando o último
// termina, nasce o frete único. Só a venda COMPOSTA tem partes: numa OP de um setor só a OP anda inteira, como sempre andou.

export const outroSetor = (setor: string): SetorDaSeparacao => (setor === SETOR_TELECOM ? SETOR_ALMOXARIFADO : SETOR_TELECOM);

/** As partes já embaladas da OP, por nome do setor (vazio quando nenhuma foi). */
export const partesEmbaladas = (o: any): Record<string, any> => (o?.envio_partes && typeof o.envio_partes === 'object' && !Array.isArray(o.envio_partes) ? o.envio_partes : {});

/** Quem tem a separação desta OP agora, para os textos das telas de OUTROS setores (PCP etc.): "Telecom", "Almoxarifado" ou, na venda composta com as duas partes
 *  esperando, "Almoxarifado e Telecom". Pedido do usuário em 30/11/2026: a OP D0834 era do Telecom e a triagem do PCP ainda escrevia "Aguardando Almox", porque
 *  mostrava o status cru, que é o mesmo para os dois setores. */
export function nomeDeQuemSepara(o: any): string {
  const pendentes = setoresPendentes(o);
  return pendentes.length > 1 ? `${SETOR_ALMOXARIFADO} e ${SETOR_TELECOM}` : pendentes[0];
}

/** O status "Aguardando Almox" escrito com o setor certo ("Aguardando Telecom", "Aguardando Almox e Telecom"); qualquer outro status volta como está. */
export function statusComQuemSepara(status: string, o: any): string {
  if (status !== 'Aguardando Almox') return status;
  const nome = nomeDeQuemSepara(o);
  return nome === SETOR_ALMOXARIFADO ? status : `Aguardando ${nome.replace(SETOR_ALMOXARIFADO, 'Almox')}`;
}

/** A parte deste setor já foi embalada? Só conta na venda composta (se a venda deixou de ser composta, a marca antiga não segura a OP). */
export const parteConcluida = (o: any, setor: string): boolean => ehVendaComposta(o) && !!partesEmbaladas(o)[setor]?.concluida_em;

/** Os setores que ainda têm a separar nesta OP. Fora da venda composta é o setor da OP; na composta, os que ainda não embalaram a parte. Se as duas partes constam como embaladas
 *  e a OP ainda está na separação (não deveria acontecer), a OP volta para os dois, em vez de ficar sem dono. */
export function setoresPendentes(o: unknown): SetorDaSeparacao[] {
  const setores = setoresDaSeparacao(o);
  if (setores.length < 2) return setores;
  const faltam = setores.filter(s => !parteConcluida(o, s));
  return faltam.length ? faltam : setores;
}

/** A OP está na fila deste setor? (o filtro da tela do Almoxarifado e da do Telecom) */
export const estaNaFilaDe = (o: any, setor: string): boolean => setoresPendentes(o).includes(setor as SetorDaSeparacao);

/** A parte deste setor já está embalada e o outro setor ainda não terminou: a OP fica "aguardando o outro setor" (painel de cada tela). */
export const aguardaOutroSetor = (o: any, setor: string): boolean =>
  ehVendaComposta(o) && parteConcluida(o, setor) && !parteConcluida(o, outroSetor(setor));

/** Status em que a OP está na mão de quem separa/embala (a fila do Almoxarifado e a do Telecom leem os mesmos dois). */
export const STATUS_DE_SEPARACAO = ['Aguardando Almox', 'Aguardando Embalagem'];
