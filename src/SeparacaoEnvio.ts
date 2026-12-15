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
import { filaDe, fluxoEfetivo } from './FluxoEntrega';
import type { Livre } from './LivreTipos';

export const SETOR_ALMOXARIFADO = 'Almoxarifado';
export const SETOR_TELECOM = 'Telecom';
/** Os setores que separam, na ordem em que aparecem nas telas. */
export const SETORES_DE_SEPARACAO = [SETOR_ALMOXARIFADO, SETOR_TELECOM] as const;
export type SetorDaSeparacao = typeof SETOR_ALMOXARIFADO | typeof SETOR_TELECOM;
/** O que as regras novas (03/12/2026) leem de uma OP: uma linha de `oples`, inteira ou só com algumas colunas (a chave aberta deixa passar o resto). */
export type OpDeSeparacao = { tipo_projeto?: unknown; fluxo_entrega?: unknown; veiculo_id?: unknown; data_chegada_pcp?: unknown; itens_vendidos?: unknown; envio_partes?: unknown; partes_adaptacao?: unknown; [coluna: string]: unknown };
type OpOuNada = OpDeSeparacao | null | undefined;
/** A parte que um setor guardou ao concluir o que era dele (o que mais vai junto muda com a fase). */
export type ParteDoSetor = { concluida_em?: unknown; por?: unknown; [campo: string]: unknown };

/** Tipo de projeto "Radio" (grafado sem acento, como fica gravado em oples.tipo_projeto). */
export const TIPO_RADIO = 'Radio';

/** A rota é "envio de material": só separar, embalar e enviar (o tipo "Venda para Envio" já define esta rota). */
export const ehEnvioDeMaterial = (o: Livre): boolean => fluxoEfetivo(o?.tipo_projeto, o?.fluxo_entrega) === 'envio_material';

/** Rádio vendido para envio: o tipo é Radio e a rota é "envio de material". Rádio com envio para adaptação de terceiro, ou com adaptação na matriz, NÃO entra:
 *  ali o Almoxarifado segue como sempre (a única exceção é o Rádio SEM veículo, logo abaixo). */
export function ehRadioEmEnvio(o: Livre): boolean {
  return o?.tipo_projeto === TIPO_RADIO && ehEnvioDeMaterial(o);
}

/** Os fluxos em que a OP adapta o carro: adaptação na matriz e adaptação externa. */
export const FLUXOS_DE_ADAPTACAO: readonly string[] = ['adaptacao_matriz', 'adaptacao_externa'];

/** A OP está num dos fluxos de adaptação (matriz ou externa)? É neles que a OP mista (adaptação + rádio) se divide em duas partes depois do PCP (03/12/2026). */
export const ehFluxoDeAdaptacao = (o: OpOuNada): boolean => FLUXOS_DE_ADAPTACAO.includes(fluxoEfetivo(o?.tipo_projeto as string, o?.fluxo_entrega as string));

/** Rádio SEM veículo do catálogo vinculado, em adaptação na matriz ou externa (pedido do usuário em 01/12/2026): não há carro para adaptar, então a OP não passa pelo PCP nem pela
 *  Adaptação; quem separa é o TELECOM, e dali ela segue para a liberação do Comercial (sem pedido de frete). Só o `veiculo_id` conta como veículo: o modelo escrito à mão não.
 *  Calculado da própria OP (nada é gravado a mais). Só vale para a OP que NUNCA passou pelo PCP (`data_chegada_pcp` vazio: é o que a OP direta guarda, ver `naoPassaPeloPcp`): uma OP de
 *  Rádio sem veículo que passou pelo PCP (unidade de um lote misto, fluxo trocado depois, OP de antes de 01/12/2026) segue o caminho de sempre, com o Almoxarifado e a produção,
 *  e nunca é levada ao Comercial sem produzir. Em 01/12/2026 nenhuma OP viva estava neste caso, então nenhuma fila existente muda de lugar. */
export function ehRadioSemVeiculoEmAdaptacao(o: { tipo_projeto?: unknown; fluxo_entrega?: unknown; veiculo_id?: unknown; data_chegada_pcp?: unknown } | null | undefined): boolean {
  return o?.tipo_projeto === TIPO_RADIO && !o?.veiculo_id && o?.data_chegada_pcp == null && FLUXOS_DE_ADAPTACAO.includes(fluxoEfetivo(o?.tipo_projeto as string, o?.fluxo_entrega as string));
}

/** Projeto de RÁDIO, em qualquer fluxo: quem separa é o TELECOM (pedido do usuário em 03/12/2026: "todos esses projetos o Telecom separa e o Telecom instala"; antes o Rádio com
 *  veículo, em adaptação, caía no Almoxarifado para separar e na Adaptação para instalar). Só o tipo de projeto decide; o veículo, o fluxo e o PCP não mudam a regra. */
export const ehProjetoDeRadio = (o: OpOuNada): boolean => o?.tipo_projeto === TIPO_RADIO;

/** O setor de uma linha sem marca: Telecom em qualquer OP de Rádio, Almoxarifado em qualquer outra. */
export const setorPadraoDaVenda = (o: OpOuNada): SetorDaSeparacao => (ehProjetoDeRadio(o) ? SETOR_TELECOM : SETOR_ALMOXARIFADO);

/** Linhas vendidas com nome (a linha em branco do editor não conta). */
export const linhasVendidas = (o: OpOuNada): Livre[] => (Array.isArray(o?.itens_vendidos) ? o.itens_vendidos : []).filter((l: Livre) => String(l?.nome || '').trim());

/** Quem separa esta linha: a marca da própria linha, ou o padrão da venda. */
export function setorDaLinha(linha: Livre, o: OpOuNada): SetorDaSeparacao {
  return linha?.setor === SETOR_TELECOM || linha?.setor === SETOR_ALMOXARIFADO ? linha.setor : setorPadraoDaVenda(o);
}

/** As linhas vendidas que um setor separa. */
export const linhasDoSetor = (o: OpOuNada, setor: string): Livre[] => linhasVendidas(o).filter(l => setorDaLinha(l, o) === setor);

/** Quais setores separam alguma coisa desta OP, na ordem fixa Almoxarifado → Telecom. Na venda de envio de material e na adaptação (matriz ou externa) vale a marca de cada linha vendida
 *  (a OP mista, 03/12/2026: viatura com um rádio, ou Rádio com material de adaptação); nos outros fluxos a OP é inteira de um setor só (o Rádio, do Telecom; o resto, do Almoxarifado). OP sem
 *  linhas vendidas segue o padrão da venda (assim a OP de rádio em envio de antes da T2, sem marca nas linhas, continua no Telecom). */
export function setoresDaSeparacao(o: OpOuNada): SetorDaSeparacao[] {
  if (ehRadioSemVeiculoEmAdaptacao(o)) return [SETOR_TELECOM];   // a OP inteira é do Telecom, sem venda composta (01/12/2026)
  if (!ehEnvioDeMaterial(o as Livre) && !ehFluxoDeAdaptacao(o)) return [ehProjetoDeRadio(o) ? SETOR_TELECOM : SETOR_ALMOXARIFADO];
  const linhas = linhasVendidas(o);
  if (!linhas.length) return [setorPadraoDaVenda(o)];
  const usados = new Set(linhas.map(l => setorDaLinha(l, o)));
  return SETORES_DE_SEPARACAO.filter(s => usados.has(s));
}

/** Venda composta: linhas dos dois setores na mesma OP (rádio + material de adaptação). */
export const ehVendaComposta = (o: OpOuNada): boolean => setoresDaSeparacao(o).length > 1;

/** O setor que separa, embala e abre o frete desta OP quando ela tem um setor só. Na venda composta são os dois (use `setoresPendentes`); aqui devolve o Almoxarifado,
 *  que é quem fecha a OP no caso de ela ser lida sem as partes. */
export function setorDaSeparacao(o: OpOuNada): SetorDaSeparacao {
  const setores = setoresDaSeparacao(o);
  return setores.length === 1 ? setores[0] : SETOR_ALMOXARIFADO;
}

export const separaNoTelecom = (o: OpOuNada): boolean => setorDaSeparacao(o) === SETOR_TELECOM;

// ── Quem INSTALA (03/12/2026) ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// Depois que o PCP libera e o kit fecha, a OP vai para a produção. O Rádio em adaptação é instalado pelo TELECOM (aba Instalação do Telecom, a mesma tela de produção da Adaptação, filtrada);
// o resto, pela ADAPTAÇÃO. A OP mista (adaptação + rádio) tem as duas partes: cada setor instala a sua e a OP só vai para o CQ quando as duas terminam. Tudo calculado da própria OP
// (as linhas vendidas e o fluxo); só o "já concluí a minha parte" é gravado, em `oples.partes_adaptacao`.
export const SETOR_ADAPTACAO = 'Adaptação';
/** Os setores que instalam, na ordem em que aparecem. */
export const SETORES_DE_INSTALACAO = [SETOR_ADAPTACAO, SETOR_TELECOM] as const;
export type SetorDaInstalacao = typeof SETOR_ADAPTACAO | typeof SETOR_TELECOM;

/** Quais setores têm instalação nesta OP. Fora dos fluxos de adaptação (serralheria, OP de fluxo vazio…) é sempre só a Adaptação, como sempre foi; o Rádio sem veículo que nasceu direto no
 *  Telecom também fica com a Adaptação aqui (ele nunca chega à produção; se uma OP dessas aparecesse, não sumiria da tela). Em adaptação vale a separação: só Telecom = o Telecom instala;
 *  só Almoxarifado = a Adaptação instala; os dois = OP mista, as duas partes. */
export function setoresDaInstalacao(o: OpOuNada): SetorDaInstalacao[] {
  if (!ehFluxoDeAdaptacao(o) || ehRadioSemVeiculoEmAdaptacao(o)) return [SETOR_ADAPTACAO];
  const separa = setoresDaSeparacao(o);
  const telecom = separa.includes(SETOR_TELECOM);
  const almox = separa.includes(SETOR_ALMOXARIFADO);
  if (telecom && almox) return [SETOR_ADAPTACAO, SETOR_TELECOM];
  return telecom ? [SETOR_TELECOM] : [SETOR_ADAPTACAO];
}

/** A OP passa, ou está programada para passar, pela ADAPTAÇÃO (pedido do usuário em 04/12/2026: quem gerencia a Adaptação não precisa de aviso nem menção de OP que não vai passar por ela).
 *  Passa: adaptação na matriz ou externa, fabricação da serralheria (que termina na adaptação e no CQ), fluxo vazio (o comportamento antigo, que cai na Adaptação) e a OP mista, em que a
 *  Adaptação instala a sua parte. NÃO passa: envio de material e envio para adaptação de terceiro (só separar e enviar, ou o parceiro adapta), "Somente serviço de terceiro" (vai ao quadro
 *  de terceiros e dali ao Comercial), Rádio inteiro do Telecom (o Telecom instala; antes o Rádio com veículo caía na Adaptação) e o Rádio sem veículo que nasceu direto no Telecom.
 *  Tudo calculado da própria OP, nada é gravado. Quem usa: `ChegadaDoVeiculo.ts` (`quemMencionar`); aviso novo de OP que iria à Adaptação confere esta função antes. */
export function passaPelaAdaptacao(o: OpOuNada): boolean {
  const fila = filaDe(fluxoEfetivo(o?.tipo_projeto as string, o?.fluxo_entrega as string));
  if (fila !== 'adaptacao' && fila !== 'fabricacao') return false;   // envio, envio para terceiro e "somente serviço de terceiro" (fila 'terceiros')
  if (ehRadioSemVeiculoEmAdaptacao(o)) return false;
  return setoresDaInstalacao(o).includes(SETOR_ADAPTACAO);
}

/** O Telecom tem instalação nesta OP (inteira ou a parte dela numa OP mista)? */
export const instalaNoTelecom = (o: OpOuNada): boolean => setoresDaInstalacao(o).includes(SETOR_TELECOM);

/** A instalação está dividida em duas partes (OP mista)? */
export const ehInstalacaoDividida = (o: OpOuNada): boolean => setoresDaInstalacao(o).length > 1;

// ── Venda composta, fatia T3 (22/10/2026): uma OP, duas separações, um só frete ───────────────────────────────────────────────────────────────────────────────────────
// Cada setor embala a sua parte e a guarda em `oples.envio_partes[setor]`; o setor que termina primeiro some da fila dele ("aguardando o outro setor") e, quando o último
// termina, nasce o frete único. Só a venda COMPOSTA tem partes: numa OP de um setor só a OP anda inteira, como sempre andou.

export const outroSetor = (setor: string): SetorDaSeparacao => (setor === SETOR_TELECOM ? SETOR_ALMOXARIFADO : SETOR_TELECOM);

/** As partes já embaladas da OP, por nome do setor (vazio quando nenhuma foi). */
export const partesEmbaladas = (o: Livre): Record<string, Livre> => (o?.envio_partes && typeof o.envio_partes === 'object' && !Array.isArray(o.envio_partes) ? o.envio_partes : {});

/** Quem tem a separação desta OP agora, para os textos das telas de OUTROS setores (PCP etc.): "Telecom", "Almoxarifado" ou, na venda composta com as duas partes
 *  esperando, "Almoxarifado e Telecom". Pedido do usuário em 30/11/2026: a OP D0834 era do Telecom e a triagem do PCP ainda escrevia "Aguardando Almox", porque
 *  mostrava o status cru, que é o mesmo para os dois setores. */
export function nomeDeQuemSepara(o: OpOuNada): string {
  const pendentes = setoresPendentes(o);
  return pendentes.length > 1 ? `${SETOR_ALMOXARIFADO} e ${SETOR_TELECOM}` : pendentes[0];
}

/** O status "Aguardando Almox" escrito com o setor certo ("Aguardando Telecom", "Aguardando Almox e Telecom"); qualquer outro status volta como está. */
export function statusComQuemSepara(status: string, o: OpOuNada): string {
  if (status !== 'Aguardando Almox') return status;
  const nome = nomeDeQuemSepara(o);
  return nome === SETOR_ALMOXARIFADO ? status : `Aguardando ${nome.replace(SETOR_ALMOXARIFADO, 'Almox')}`;
}

/** As partes da OP mista em adaptação (03/12/2026), por fase e por setor: `kit` (a separação) e `instalacao` (a produção). Vazio nas duas quando nenhuma parte foi concluída. */
export function partesDaAdaptacao(o: OpOuNada): { kit: Record<string, ParteDoSetor>; instalacao: Record<string, ParteDoSetor> } {
  const objeto = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' && !Array.isArray(v) ? v as Record<string, unknown> : {});
  const bruto = objeto(o?.partes_adaptacao);
  return { kit: objeto(bruto.kit) as Record<string, ParteDoSetor>, instalacao: objeto(bruto.instalacao) as Record<string, ParteDoSetor> };
}

/** OP mista: os seriais dos dois setores juntos, para o campo da OP (quem grava depois não apaga o do outro). O texto novo vale para o setor que está gravando; vazio mantém o que ele já tinha. */
export function seriaisDasPartes(o: OpOuNada, setor: string, textoNovo: string): string {
  const kit = partesDaAdaptacao(o).kit;
  return SETORES_DE_SEPARACAO.map(s => String((s === setor && textoNovo ? textoNovo : kit[s]?.seriais) || '')).filter(Boolean).join('\n');
}

/** A parte deste setor já foi concluída na separação? Só conta na venda composta (se a venda deixou de ser composta, a marca antiga não segura a OP). No envio é a parte embalada
 *  (`envio_partes`); na adaptação é a parte do kit (`partes_adaptacao.kit`, 03/12/2026). */
export const parteConcluida = (o: OpOuNada, setor: string): boolean =>
  ehVendaComposta(o) && !!(ehFluxoDeAdaptacao(o) ? partesDaAdaptacao(o).kit : partesEmbaladas(o as Livre))[setor]?.concluida_em;

/** Os setores que ainda têm a separar nesta OP. Fora da venda composta é o setor da OP; na composta, os que ainda não embalaram a parte. Se as duas partes constam como embaladas
 *  e a OP ainda está na separação (não deveria acontecer), a OP volta para os dois, em vez de ficar sem dono. */
export function setoresPendentes(o: OpOuNada): SetorDaSeparacao[] {
  const setores = setoresDaSeparacao(o);
  if (setores.length < 2) return setores;
  const faltam = setores.filter(s => !parteConcluida(o, s));
  return faltam.length ? faltam : setores;
}

/** A OP está na fila deste setor? (o filtro da tela do Almoxarifado e da do Telecom) */
export const estaNaFilaDe = (o: OpOuNada, setor: string): boolean => setoresPendentes(o).includes(setor as SetorDaSeparacao);

/** A parte deste setor já está embalada e o outro setor ainda não terminou: a OP fica "aguardando o outro setor" (painel de cada tela). */
export const aguardaOutroSetor = (o: OpOuNada, setor: string): boolean =>
  ehVendaComposta(o) && parteConcluida(o, setor) && !parteConcluida(o, outroSetor(setor));

// ── A instalação dividida da OP mista (03/12/2026) ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────
export const outraInstalacao = (setor: string): SetorDaInstalacao => (setor === SETOR_TELECOM ? SETOR_ADAPTACAO : SETOR_TELECOM);

/** A parte deste setor na instalação já foi concluída? Só conta na OP mista (se ela deixou de ser mista, a marca antiga não segura a OP). */
export const instalacaoConcluida = (o: OpOuNada, setor: string): boolean => ehInstalacaoDividida(o) && !!partesDaAdaptacao(o).instalacao[setor]?.concluida_em;

/** Os setores que ainda têm instalação a fazer: o setor da OP, ou, na mista, os que ainda não concluíram a parte. Se as duas constam como concluídas e a OP ainda está na produção
 *  (não deveria acontecer), a OP volta para os dois, em vez de ficar sem dono. */
export function setoresDaInstalacaoPendentes(o: OpOuNada): SetorDaInstalacao[] {
  const setores = setoresDaInstalacao(o);
  if (setores.length < 2) return setores;
  const faltam = setores.filter(s => !instalacaoConcluida(o, s));
  return faltam.length ? faltam : setores;
}

/** A OP está na fila de instalação deste setor? (o filtro da tela de produção da Adaptação e o da Instalação do Telecom) */
export const estaNaInstalacaoDe = (o: OpOuNada, setor: string): boolean => setoresDaInstalacaoPendentes(o).includes(setor as SetorDaInstalacao);

/** Este setor já concluiu a parte dele na instalação e o outro ainda não: a OP fica "aguardando o outro setor". */
export const aguardaOutraInstalacao = (o: OpOuNada, setor: string): boolean =>
  ehInstalacaoDividida(o) && instalacaoConcluida(o, setor) && !instalacaoConcluida(o, outraInstalacao(setor));

/** Status em que a OP está na mão de quem separa/embala (a fila do Almoxarifado e a do Telecom leem os mesmos dois). */
export const STATUS_DE_SEPARACAO = ['Aguardando Almox', 'Aguardando Embalagem'];
