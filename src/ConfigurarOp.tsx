// ─────────────────────────────────────────────────────────────────────────────
// CONFIGURAR A OP NO PCP — estrutura do veículo, perguntas do carro e BOM
//
// Decisão do usuário em 12/10/2026 (Etapa 18 do plano de UX): a OP passa a cair direto no PCP, e é o PCP que configura a
// estrutura, as perguntas e a BOM — antes isso era a janela "Liberar BOM" da Engenharia (EngenhariaTab.tsx). Os blocos são os
// mesmos de lá (conferência da estrutura, copiar a BOM de outra OP, editor da BOM) e não foram copiados: vêm de
// AplicarEstrutura.tsx e OpItens.tsx. O que muda é a gravação: a OP já está em "Em Espera PCP", então salvar NÃO muda o status
// da OP — só grava a BOM e marca `status_bom = 'BOM Liberado'`, que o Almoxarifado e o Marketing já leem.
//
// A fabricação interna (chicotes e serralheria) NÃO aparece aqui: o PCP já a sugere na janela do kiting, que é o próximo passo.
// ─────────────────────────────────────────────────────────────────────────────
import { barradaPorPausa } from './PausaDaOp';
import { ehEnvioDiretoDoTipo } from './EnvioDireto';
import { baseOplDe } from './BaseDoLote';
import React, { useState, useEffect, useRef } from 'react';
import { bancoOp as supabase } from './banco';
import { PainelConferenciaEstrutura } from './AplicarEstrutura';
import { itensConjunto } from './ConfigEstrutura';
import ModalSolicitarDesenvolvimento from './SolicitarDesenvolvimento';
import { AvisoRespostasDiferentes } from './RespostasEmLote';
import { aplicarDiferencaNaBom, avisoDoQueNaoFoiTirado, textoDaDiferenca } from './CalculoDaEstrutura';
import { mudancaDesdeAFoto } from './BomDefasada';   // PCP 3.4: a estrutura mudou depois da lista
import { fotografarEstrutura } from './SinaisDaEstruturaDados';
import type { DiferencaDeMaterial } from './CalculoDaEstrutura';
import { BomEditor, CopiarBomDeOutraOp, bomPreenchida, sugerirBom } from './OpItens';
import { Faixa, Botao, Selo } from './Interface';
import { SeriaisDaOp } from './SeriaisDaOp';
import { TopoDaOpNaJanela } from './TopoDaOpTela';   // PCP 2.3: o topo fixo da janela
import { ColarListaDaBom } from './ColarListaDaBomTela';   // PCP 2.4: colar código;quantidade
import { recadoInicial, recadoParaGravar, recadoMudouNoBanco, recadoDaOp, recadosDasOps, numerosCurtos } from './RecadoDoPcp';   // PCP 2.5: o recado ao Almoxarifado
import { gruposIguais, grupoDeAbertura, proximoGrupo, chaveDoGrupo, type GrupoIgual } from './LoteDoPcp';   // PCP 2.6: o lote por grupos iguais
import { logChange } from './AuditSystem';
import Icone from './Icone';
import { mdiTrayArrowUp, mdiTagOutline, mdiWrenchOutline, mdiCogOutline } from '@mdi/js';
import type { Livre } from './LivreTipos';
import type { ItemDemanda } from './DemandaItens';
import type { UsuarioLogado } from './UsuarioLogado';
import { frasePcpVe, seloDaDevolucao, type ResumoDaDevolucao } from './Devolucao';   // Onda 2 do Almoxarifado, 15/12/2026
import { bloqueiosDaBom, avisosDaBom, fraseDosBloqueios, fraseDosAvisos, type SituacaoDaEstrutura } from './FaltasDaBom';   // Onda 2 do PCP (16/12/2026): a porteira
import { lerDesativados, idsDosItensDaLista } from './FaltasDaBomDados';
import { confirmar, mostrarAviso } from './Feedback';
import { explicarErroDoBanco } from './ErroDoBanco';
import { gravarItensVendidos } from './GravarDoComercial';
import { gravarSeAindaEstiver, gravarHistoricoDaOp } from './PcpSeguroDados';
// Onda 0 do PCP (15/12/2026): as regras da BOM da janela (soma, o que foi mexido, o que mudou no banco) moram em PcpSeguro.ts, onde o teste as exercita
import type { Opl } from './OpTipo';
import { chaveLinha, somarLinhas, retratoDaBom, retratoDasLinhas, bomFoiMexida, bomMudouNoBanco, repetidasNaSoma, fraseBomMudou, fraseBomNaoSalva, fraseSomaDobra, fraseDaFalhaDeGravacao, fraseDoLoteQueParou, type LinhaDaBom } from './PcpSeguro';

/** Monta a BOM inicial da janela: a que a OP já tem; senão a sugerida a partir do que foi vendido. */
async function prepararBom(o: Opl, setter: (v: Livre[] | ((atuais: Livre[]) => Livre[])) => void) {
  if ((o?.bom_itens || []).length) { setter(o.bom_itens); return; }
  setter([]);
  if ((o?.itens_vendidos || []).length) {
    const sugerida = await sugerirBom(o.itens_vendidos);
    // a sugestão chega DEPOIS de a janela abrir (uma consulta por item vendido): ela só soma o que ainda não está na lista, para
    // não apagar o que a pessoa já digitou nesse intervalo (mesmo cuidado de 29/09/2026 na janela da Engenharia)
    setter((atuais: Livre[]) => {
      const ja = new Set((atuais || []).map(chaveLinha));
      return [...(atuais || []), ...sugerida.filter((l) => !ja.has(chaveLinha(l)))];
    });
  }
}

const isEnvioDireto = (o: Opl) => ehEnvioDiretoDoTipo(o);   // 23/12/2026 (PLANO_PCP 7.2): o critério mora em EnvioDireto.ts

/**
 * `ops`: as OPs que a janela atende — uma só, ou as unidades de um lote desmembrado ainda em "Em Espera PCP".
 * `onSalvo(salvas, completo)`: quem chama atualiza a lista; fecha a janela só quando `completo` (todas gravaram).
 * `onPedido`: o PCP enviou um pedido de desenvolvimento por aqui (Etapa 18c); quem chama atualiza a lista, e esta janela continua aberta.
 * `devolucoes` (Onda 2, D5): por OP, quantas vezes voltou ao PCP e o motivo da última; a janela o põe no topo para quem vai refazer a BOM ver o que foi apontado.
 */
type PropsDoConfigurarOp = {
  ops: Opl[]; base?: string | null; currentUser: UsuarioLogado; onClose: () => void;
  onSalvo?: (salvas: Opl[], completo: boolean) => void; onPedido?: () => void; devolucoes?: Map<string, ResumoDaDevolucao>;
};
export default function ModalConfigurarOp({ ops, base = null, currentUser, onClose, onSalvo, onPedido, devolucoes }: PropsDoConfigurarOp) {
  const devolvidas = (ops as { id: unknown; opl: unknown }[]).map((o) => ({ opl: String(o.opl), r: (devolucoes as Map<string, ResumoDaDevolucao> | undefined)?.get(String(o.id)) })).filter((x) => x.r) as { opl: string; r: ResumoDaDevolucao }[];
  const lote = ops.length > 1;
  // 2.6 (17/12/2026): unidades com o mesmo carro e os mesmos itens vendidos formam um grupo; o lote com grupos diferentes abre marcando só um (a mesma BOM iria para todas)
  const [grupoInicial] = useState(() => grupoDeAbertura(gruposIguais(ops as Opl[])));
  const [marcadas, setMarcadas] = useState<Record<string, boolean>>(() => Object.fromEntries(ops.map((o) => [o.id, !grupoInicial || grupoInicial.ops.includes(o)])));
  const [configuradas, setConfiguradas] = useState<Set<string>>(new Set());   // o que foi salvo nesta janela
  const [linhas, setLinhas] = useState<Livre[]>([]);
  // 2.5 (17/12/2026): o campo abre com o que já está gravado (antes abria em branco e salvar apagava); no lote com recados diferentes abre em branco e em branco mantém o de cada uma.
  // 2.6: enquanto a pessoa não digita, o campo acompanha as OPs marcadas (`recadoDoSistema` é o que o sistema pôs ali).
  const [recadoDaAbertura] = useState(() => recadoInicial(grupoInicial?.ops || ops).texto);
  const recadoDoSistema = useRef(recadoDaAbertura);
  const recadoDasOpsAoAbrir = useRef<Map<string, string>>(null!);
  if (!recadoDasOpsAoAbrir.current) recadoDasOpsAoAbrir.current = new Map(ops.map((o) => [String(o.id), recadoDaOp(o)]));
  const [obs, setObs] = useState(recadoDaAbertura);
  const [salvando, setSalvando] = useState(false);
  const [versaoRespostas, setVersaoRespostas] = useState(0);   // sobe quando as respostas mudam: refaz o aviso de respostas diferentes
  const [solicitar, setSolicitar] = useState<Livre | null>(null);          // { itens }: a janela do pedido de desenvolvimento, por cima desta
  const emAcao = useRef(false);                                // clique duplo em "Salvar" gravava duas vezes (cuidado da 7.51/7.52)
  // 0.2 (Onda 0 do PCP): o que a janela viu ao abrir, para saber se há trabalho a perder (a BOM mexida) e se outra pessoa mexeu na BOM gravada
  const linhasRef = useRef<LinhaDaBom[]>([]);
  const obsRef = useRef('');
  linhasRef.current = linhas;
  obsRef.current = obs;
  // para "há trabalho a perder?": o texto que o sistema pôs no campo não é trabalho da pessoa
  const obsDigitado = () => (obsRef.current === recadoDoSistema.current ? '' : `digitado:${obsRef.current}`);
  const vezDaBom = useRef(0);                                    // trocar de grupo depressa: a sugestão do grupo anterior não entra no novo
  const [versaoDaBom, setVersaoDaBom] = useState(0);
  const [bomPronta, setBomPronta] = useState(false);               // a sugestão da BOM chega depois de a janela abrir: ela não é trabalho da pessoa
  const retratoDeQuandoAbriu = useRef<string | null>(null);
  const bomDasOpsAoAbrir = useRef<Map<string, string>>(null!);
  // 2.2 (porteira, D2): o que o painel da estrutura aponta, os itens desativados da lista e se já se tentou salvar (a linha "Falta: …" fica vermelha)
  const [situacao, setSituacao] = useState<SituacaoDaEstrutura>({});
  const [desativados, setDesativados] = useState<Set<string>>(new Set());
  const [tentouSalvar, setTentouSalvar] = useState(false);
  const veioPreenchida = useRef(false);
  if (!bomDasOpsAoAbrir.current) bomDasOpsAoAbrir.current = new Map(ops.map((o) => [String(o.id), retratoDasLinhas(o.bom_itens)]));

  const selecionadas = ops.filter((o) => marcadas[o.id]);
  const recadoDiferentes = recadoInicial(selecionadas).diferentes;
  const chaveDaSelecao = selecionadas.map((o) => String(o.id)).join(',');
  useEffect(() => {
    const anterior = recadoDoSistema.current;
    const novo = recadoInicial(selecionadas).texto;
    recadoDoSistema.current = novo;
    setObs((atual) => (atual === anterior ? novo : atual));   // o que a pessoa digitou fica
  }, [chaveDaSelecao]);
  // a OP de referência da estrutura é a primeira marcada com itens vendidos (no lote, em ordem de número)
  const ref = selecionadas.find((o) => (o.itens_vendidos || []).length) || selecionadas[0] || ops[0];

  // "Sem estrutura" por linha vendida (29/10/2026): decidido pelo PCP aqui. As marcas valem na hora (a janela e o painel recalculam) e são gravadas na venda de cada OP igual.
  const [marcas, setMarcas] = useState<Record<number, boolean>>({});
  const [gravandoMarca, setGravandoMarca] = useState(false);
  useEffect(() => { setMarcas({}); }, [ref?.id]);
  // O Conjunto Elétrico é o gatilho da estrutura, não uma peça que a usa: não tem a caixa "Sem estrutura" (04/11/2026, OP A1749.2611 estava com ele marcado). Se a leitura falhar a caixa continua aparecendo e a marca no conjunto é ignorada pelo cálculo de qualquer jeito.
  const [idsConjunto, setIdsConjunto] = useState<string[]>([]);
  useEffect(() => { itensConjunto().then(l => setIdsConjunto(l.map((c: Livre) => String(c.id)))).catch(() => setIdsConjunto([])); }, []);
  const refComMarcas = { ...ref, itens_vendidos: (ref?.itens_vendidos || []).map((v: Livre, i: number) => (i in marcas ? { ...v, sem_estrutura: marcas[i] ? true : undefined } : v)) };
  const alternarSemEstrutura = async (i: number, valor: boolean) => {
    if (gravandoMarca) return;
    const linhaRef = (ref?.itens_vendidos || [])[i];
    if (!linhaRef) return;
    setGravandoMarca(true);
    try {
      // vale para as OPs marcadas que têm a MESMA linha na mesma posição (lote: a mesma BOM vai para todas); as diferentes ficam como estavam e a janela diz quais
      const alvos = selecionadas.filter((o) => (o.itens_vendidos || [])[i]?.nome === linhaRef.nome && (o.itens_vendidos || [])[i]?.item_id === linhaRef.item_id);
      const fora = selecionadas.filter((o) => !alvos.includes(o)).map((o) => o.opl);
      const falhas: string[] = [];
      for (const o of alvos) {
        if (!!(o.itens_vendidos || [])[i]?.sem_estrutura === valor) continue;   // essa OP já está como foi pedido: nada a gravar
        const novos = (o.itens_vendidos || []).map((v: ItemDemanda, j: number) => (j === i ? { ...v, sem_estrutura: valor ? true : undefined } : v));
        // 0.7 (PLANO_COMERCIAL): só grava se ninguém mudou a lista desde a leitura (o Comercial edita os itens vendidos na janela da OP)
        const { erro } = await gravarItensVendidos(String(o.id), o.itens_vendidos, novos);
        if (erro) { falhas.push(`${o.opl} (${erro})`); continue; }
        logChange({ module: 'pcp', entityType: 'oples', entityId: o.id, changeType: 'UPDATE', oldRow: { itens_vendidos: o.itens_vendidos }, newRow: { itens_vendidos: novos, sem_estrutura: valor ? linhaRef.nome : null }, user: currentUser });
        o.itens_vendidos = novos;   // a lista que a tela guarda acompanha, para a próxima marcação partir do que está gravado
      }
      if (falhas.length) mostrarAviso(`Não foi possível gravar a marca "Sem estrutura" em: ${falhas.join('; ')}. As demais foram gravadas.`, 'erro');
      else if (fora.length) mostrarAviso(`A marca não foi aplicada em ${fora.join(', ')}: a venda delas não tem essa linha na mesma posição.`, 'atencao');
      setMarcas(m => ({ ...m, [i]: valor }));
    } finally { setGravandoMarca(false); }
  };

  // monta a lista a partir das OPs marcadas (na abertura e ao trocar de grupo)
  const montarBom = (doGrupo: Opl[]) => {
    const inicial = doGrupo.find((o) => (o.bom_itens || []).length) || doGrupo.find((o) => (o.itens_vendidos || []).length) || doGrupo[0];
    veioPreenchida.current = !!inicial?.bom_itens?.length && !inicial?.data_liberacao_bom;   // calculada na venda (ou copiada) e ainda não conferida pelo PCP
    const vez = ++vezDaBom.current;
    retratoDeQuandoAbriu.current = null;
    setBomPronta(false);
    prepararBom(inicial, (v) => { if (vez === vezDaBom.current) setLinhas(v); }).finally(() => { if (vez === vezDaBom.current) { setBomPronta(true); setVersaoDaBom((x) => x + 1); } });
  };
  useEffect(() => { montarBom(grupoInicial?.ops || (ops as Opl[])); }, []);
  useEffect(() => { if (bomPronta && retratoDeQuandoAbriu.current === null) retratoDeQuandoAbriu.current = retratoDaBom(linhasRef.current, obsDigitado()); }, [bomPronta, versaoDaBom]);
  const idsDaLista = idsDosItensDaLista(linhas).join(',');
  useEffect(() => {
    let vivo = true;
    lerDesativados(idsDaLista ? idsDaLista.split(',') : []).then((d) => { if (vivo && !d.erro) setDesativados(d.ids); });   // a linha "Falta:" é o aviso adiantado; quem decide é a conferência do Salvar
    return () => { vivo = false; };
  }, [idsDaLista]);
  const bloqueios = bomPronta ? bloqueiosDaBom(linhas, { idsConjunto, desativados }) : [];
  // PCP 3.4: o que a estrutura passou a pedir depois que a lista gravada foi montada e a lista da janela ainda não acompanhou entra nos pontos em aberto
  const comMudanca = (lista: LinhaDaBom[]): SituacaoDaEstrutura => {
    const dif = situacao.calculado ? mudancaDesdeAFoto(ref?.bom_estrutura, situacao.calculado.linhas, lista) : [];
    return dif.length ? { ...situacao, mudouDepois: textoDaDiferenca(dif) } : situacao;
  };
  const avisos = bomPronta ? avisosDaBom(linhas, comMudanca(linhas)) : [];

  // 0.2 (Onda 0 do PCP): sair com a BOM mexida e não salva pergunta antes (o "Cancelar" e o clicar fora passam por aqui; "Fechar sem salvar" do clicar fora já é a resposta)
  const cancelar = async () => {
    if (bomFoiMexida(retratoDeQuandoAbriu.current, linhasRef.current, obsDigitado()) && !await confirmar(fraseBomNaoSalva)) return;
    onClose();
  };

  // "Jogar na BOM" e "Somar" ACRESCENTAM as quantidades: o que já está na lista com o mesmo item e o mesmo pai ficaria em dobro. Avisa antes (0.2); a conta idempotente é a 2.1 do plano.
  const somarNaBom = async (novas: LinhaDaBom[], idsConj: string[] = []) => {
    const repetidas = repetidasNaSoma(linhasRef.current, novas, idsConj);
    if (repetidas > 0 && !await confirmar(fraseSomaDobra(repetidas))) return false;
    setLinhas(atuais => somarLinhas(atuais, novas, idsConj));
    return true;
  };

  // 2.6: trocar de grupo marca só as unidades dele, remonta a lista e o recado. O que foi montado e não salvo é descartado, então pergunta.
  const marcarGrupo = (g: GrupoIgual<Opl>) => {
    setMarcadas(Object.fromEntries(ops.map((o) => [o.id, g.ops.includes(o)])));
    const texto = recadoInicial(g.ops).texto;
    recadoDoSistema.current = texto;
    setObs(texto);
    setTentouSalvar(false);
    setSituacao({});
    montarBom(g.ops);
  };
  const trocarDeGrupo = async (g: GrupoIgual<Opl>) => {
    if (!bomPronta || salvando) return;
    if (bomFoiMexida(retratoDeQuandoAbriu.current, linhasRef.current, obsDigitado()) && !await confirmar('A lista que está na janela não foi salva. Trocar de grupo descarta o que foi montado. Continuar?')) return;
    marcarGrupo(g);
  };

  // 2.4: a lista colada entra somada ou no lugar da que está na janela (trocar uma lista preenchida pergunta antes)
  const colarNaBom = async (novas: LinhaDaBom[], modo: 'somar' | 'substituir') => {
    if (modo === 'somar') return somarNaBom(novas);
    const antes = bomPreenchida(linhasRef.current).length;
    if (antes && !await confirmar(`Substituir a lista? ${antes === 1 ? 'A linha que está' : `As ${antes} linhas que estão`} na BOM desta janela saem e ${novas.length === 1 ? 'entra a colada' : `entram as ${novas.length} coladas`}. O que já está gravado na OP só muda quando você salvar.`)) return false;
    setLinhas(novas);
    return true;
  };

  const salvar = async () => {
    if (emAcao.current) return;
    if (!selecionadas.length) { mostrarAviso('Selecione ao menos uma OP.', 'atencao'); return; }
    emAcao.current = true;
    setSalvando(true);
    try {
      // 2.2 (porteira, D2): barra o erro certo (lista vazia, quantidade em branco ou zero, item desativado, Conjunto como linha) e só avisa o resto
      const des = await lerDesativados(idsDosItensDaLista(linhas));
      if (des.erro) { mostrarAviso(`Não foi possível conferir os itens da lista no cadastro (${des.erro}). Nada foi gravado: tente de novo.`, 'erro'); return; }
      const barra = bloqueiosDaBom(linhas, { idsConjunto, desativados: des.ids });
      if (barra.length) {
        setTentouSalvar(true);
        if (barra[0].tipo === 'vazia') mostrarAviso('Preencha a BOM com pelo menos 1 item: o material ' + (lote ? 'de cada unidade.' : 'que será usado nesta OP.'), 'atencao');
        else mostrarAviso(fraseDosBloqueios('salvar a BOM', barra), 'erro');
        return;
      }
      const pontos = avisosDaBom(linhas, comMudanca(linhas));
      if (pontos.length && !await confirmar(fraseDosAvisos(pontos))) return;
      const bom = bomPreenchida(linhas);
      // 0.1 (Onda 0 do PCP): a BOM que está gravada AGORA pode não ser a que a janela viu ao abrir (outra pessoa a mexeu, ou a Engenharia): gravar a SUBSTITUI. Pergunta antes.
      const { data: atuais, error: erroLeitura } = await supabase.from('oples').select('id,opl,status_geral,bom_itens,obs_liberacao_bom').in('id', selecionadas.map((o) => String(o.id)));
      if (erroLeitura || !atuais) {
        mostrarAviso('Não foi possível conferir a BOM que está gravada antes de salvar (' + explicarErroDoBanco(erroLeitura) + '). Nada foi gravado: tente de novo.', 'erro');
        return;
      }
      const mudadas = selecionadas.filter((o) => { const a = atuais.find(x => String(x.id) === String(o.id)); return !!a && bomMudouNoBanco(bomDasOpsAoAbrir.current.get(String(o.id)), a.bom_itens); });
      if (mudadas.length && !await confirmar(fraseBomMudou(mudadas.map((o) => String(o.opl))))) return;
      // 2.5: o recado de cada OP (no lote com recados diferentes, em branco mantém o que está gravado em cada uma)
      const noBanco = new Map(atuais.map(a => [String(a.id), a]));
      const recadoDe = (o: Opl) => recadoParaGravar(obs, recadoDiferentes, noBanco.get(String(o.id)) || o);
      const comRecadoNovo = selecionadas.filter((o) => recadoMudouNoBanco(recadoDasOpsAoAbrir.current.get(String(o.id)), noBanco.get(String(o.id)), recadoDe(o)));
      if (comRecadoNovo.length && !await confirmar(`O recado para o Almoxarifado mudou enquanto a janela estava aberta (${comRecadoNovo.map((o) => String(o.opl)).join(', ')}): "${recadoDaOp(noBanco.get(String(comRecadoNovo[0].id)))}". Salvar troca pelo que está no campo. Continuar?`)) return;
      // 3.4: junto da lista vai a foto do que a estrutura pede agora, para avisar se ela mudar depois
      const { fotos, erro: erroFoto } = await fotografarEstrutura(selecionadas);
      const agora = new Date().toISOString();
      const salvas: Opl[] = [];
      let algumaFalhou = false;
      for (const o of selecionadas) {
        // `data_liberacao_bom` é o ponto de partida do relógio que a triagem mostra quando a OP não tem a chegada ao PCP: quem já tinha a data (BOM da Engenharia) a mantém.
        // Só vale se a OP ainda está na etapa que a janela mostrava e a linha devolvida é conferida (0.1).
        const r = await gravarSeAindaEstiver(o, 'status_geral', o.status_geral, {
          status_bom: 'BOM Liberado', obs_liberacao_bom: recadoDe(o), bom_itens: bom, data_liberacao_bom: o.data_liberacao_bom || agora,
          bom_estrutura: fotos.get(String(o.id)) ?? null,
          // 15/12/2026 (Onda 1.7): quem e quando liberou por último (a fila do PCP mostra "BOM por/em"); a data de cima é a primeira, que o relógio usa
          usuario_liberacao_bom: currentUser?.nome || null, bom_liberada_em: agora,
        });
        if (r.resultado !== 'gravou') {
          algumaFalhou = true;
          mostrarAviso(lote
            ? fraseDoLoteQueParou(String(o.opl), r.resultado, r.erro, salvas.length, 'foram gravadas') + ' A janela continua aberta para tentar de novo.'
            : fraseDaFalhaDeGravacao(r.resultado, String(o.opl), `gravar a BOM da OP ${o.opl}`, r.erro), 'erro');
          break;
        }
        bomDasOpsAoAbrir.current.set(String(o.id), retratoDasLinhas(bom));   // a próxima gravação desta janela parte do que acabou de ser gravado
        recadoDasOpsAoAbrir.current.set(String(o.id), recadoDe(o));
        salvas.push(o);
        logChange({ module: 'pcp', entityType: 'oples', entityId: o.id, changeType: 'UPDATE',
          oldRow: { status_bom: o.status_bom, obs_liberacao_bom: o.obs_liberacao_bom }, newRow: { status_bom: 'BOM Liberado', obs_liberacao_bom: recadoDe(o) }, user: currentUser });
        // 2.6: a janela segue para o próximo grupo; a OP salva passa a valer aqui como está no banco (voltar ao grupo mostra o que foi salvo)
        Object.assign(o, { status_bom: 'BOM Liberado', bom_itens: bom, obs_liberacao_bom: recadoDe(o), data_liberacao_bom: o.data_liberacao_bom || agora, bom_estrutura: fotos.get(String(o.id)) ?? null });
      }
      if (salvas.length) {
        retratoDeQuandoAbriu.current = retratoDaBom(linhasRef.current, obsDigitado());   // o que está na janela agora está gravado: fechar não perde nada
        const motivoDoHistorico = await gravarHistoricoDaOp(salvas.map(o => ({
          opl_id: o.id, numero_opl: o.opl, setor: 'PCP',
          evento: lote
            ? `BOM configurada pelo PCP em lote (${salvas.length} OPs do grupo ${base}): ${bom.length} item(ns). Obs: ${recadoDe(o) || 'sem observações'}.`
            : `BOM configurada pelo PCP: ${bom.length} item(ns). Obs: ${recadoDe(o) || 'sem observações'}.`,
          status_anterior: o.status_geral, status_novo: o.status_geral,
          usuario_nome: currentUser?.nome, data_hora: agora,
        })));
        if (motivoDoHistorico) mostrarAviso(`A BOM foi gravada, mas o histórico de movimentação não: ${motivoDoHistorico}`, 'erro');
        if (erroFoto) mostrarAviso(`A BOM foi gravada, mas não foi possível guardar o que a estrutura do carro pede (${erroFoto}): se a estrutura mudar, ${salvas.length === 1 ? 'esta OP não será avisada' : 'estas OPs não serão avisadas'}. Salve a lista de novo para corrigir.`, 'erro');
        // 2.6: salvo um grupo inteiro, a janela passa ao próximo grupo sem BOM em vez de fechar
        const jaConfiguradas = new Set([...configuradas, ...salvas.map((o) => String(o.id))]);
        setConfiguradas(jaConfiguradas);
        const completo = salvas.length === selecionadas.length;
        const proximo = lote && completo ? proximoGrupo(gruposIguais(ops as Opl[]), jaConfiguradas) : null;
        onSalvo?.(salvas, completo && !proximo);
        if (proximo) {
          marcarGrupo(proximo);
          mostrarAviso(`BOM salva em ${salvas.length} OP(s). Agora o próximo grupo do lote: ${numerosCurtos(proximo.ops.map((o) => String(o.opl)))} (${proximo.resumo}). Confira a lista e salve.`, 'atencao');
        }
      } else if (algumaFalhou) {
        onSalvo?.([], false);   // nada foi gravado, mas a OP pode já não estar onde a lista a mostrava: a tela do PCP atualiza a lista (a janela segue aberta)
      }
    } finally {
      emAcao.current = false;
      setSalvando(false);
    }
  };

  // quando as marcadas não têm o mesmo veículo e os mesmos itens vendidos, a mesma BOM iria para todas (aviso de 29/09/2026)
  const iguais = selecionadas.every((o) => chaveDoGrupo(o) === chaveDoGrupo(ref));
  const grupos = lote ? gruposIguais(ops as Opl[]) : [];
  const grupoMarcado = (g: GrupoIgual<Opl>) => g.ops.length === selecionadas.length && g.ops.every((o) => marcadas[String(o.id)]);

  return (
    <div className="modal-overlay">
      <div className="modal-box acn-modal-cadastro acn-eng-bom" role="dialog" aria-label={lote ? 'Configurar OPs em lote' : 'Configurar OP'}>
        <div className="acn-modal-cab">
          <span className="modal-title">
            {lote ? <><Icone path={mdiTagOutline} size={16} /> Configurar em Lote — {base}</> : <>Configurar OP — {ops[0].opl}</>}
          </span>
        </div>
        <TopoDaOpNaJanela ops={selecionadas.length ? selecionadas : ops} referencia={ref} lote={lote} currentUser={currentUser}>
          {devolvidas.length > 0 && (
            <div data-teste="faixa-devolvida"><Faixa tom="erro">
              {devolvidas.slice(0, 5).map(({ opl, r }) => <div key={opl}><strong>{opl} — {seloDaDevolucao(r)}:</strong> {frasePcpVe(r)}</div>)}
              {devolvidas.length > 5 && <div>…e mais {devolvidas.length - 5} unidade(s) devolvida(s).</div>}
            </Faixa></div>
          )}
        </TopoDaOpNaJanela>
        <div className="acn-modal-corpo acn-form-cheio">
          <div className="acn-ajuda">
            O PCP confere a estrutura do veículo, responde o que faltar das perguntas do carro e fecha a BOM (a lista de material).
            Salvar não muda a etapa da OP: depois é só liberar o kiting.
          </div>
          {lote && (
            <>
              {grupos.length > 1 && (
                <div className="acn-quadro tom-info" data-teste="grupos-do-lote">
                  <div><strong>Este lote tem {grupos.length} grupos diferentes</strong> (carro ou itens vendidos). Configure um de cada vez: ao salvar, a janela passa ao próximo sem BOM.</div>
                  {grupos.map((g, i) => {
                    const semBom = g.ops.filter((o) => o.status_bom !== 'BOM Liberado').length;
                    return (
                      <div key={g.chave} className="acn-pcp-grupo">
                        <span className="acn-kb-cresce">
                          <strong>Grupo {i + 1}</strong> — {numerosCurtos(g.ops.map((o) => String(o.opl)))}: {g.resumo}
                          <span className="acn-ajuda"> · {semBom ? `${semBom} sem BOM` : 'BOM já configurada'}</span>
                        </span>
                        {grupoMarcado(g)
                          ? <Selo familia="ok" ponto={false}>na janela</Selo>
                          : <Botao pequeno disabled={!bomPronta || salvando} onClick={() => { void trocarDeGrupo(g); }}>Configurar este grupo</Botao>}
                      </div>
                    );
                  })}
                </div>
              )}
              <div className="acn-ajuda">
                {ops.length} OPs deste número ainda na triagem. Desmarque as que não devem receber esta BOM
                (ex.: alguma unidade com especificação diferente das demais).
              </div>
              <div className="acn-acoes-linha quebra">
                <Botao pequeno disabled={selecionadas.length === ops.length} onClick={() => setMarcadas(Object.fromEntries(ops.map((o) => [o.id, true])))}>Marcar todas</Botao>
                <Botao pequeno variante="discreto" disabled={!selecionadas.length} onClick={() => setMarcadas({})}>Desmarcar todas</Botao>
                <span className="acn-ajuda">{selecionadas.length} de {ops.length} marcadas</span>
              </div>
              <div className="acn-quadro acn-eng-selecao">
                {ops.map((o) => (
                  <label key={o.id} className="acn-eng-selecao-linha">
                    <input type="checkbox" checked={!!marcadas[o.id]} onChange={e => setMarcadas((s) => ({ ...s, [o.id]: e.target.checked }))} />
                    <span className="acn-kb-cresce">{o.opl}</span>
                    <span className="acn-ajuda">{o.status_bom === 'BOM Liberado' ? 'BOM já configurada' : 'sem BOM'}</span>
                  </label>
                ))}
              </div>
            </>
          )}
          {ops.map((o) => <SeriaisDaOp key={'serial-' + o.id} texto={o.seriais_equipamentos} rotulo={lote ? `Seriais da OP ${o.opl}` : 'Seriais dos equipamentos'} />)}
          {!lote && isEnvioDireto(ops[0]) && (
            <Faixa tom="atencao" icone={mdiTrayArrowUp}>
              <strong>ENVIO DIRETO AO CLIENTE</strong>
              <div>Este item não requer linha de produção. Depois da BOM, o PCP faz apenas a separação no Almoxarifado e o despacho direto.</div>
            </Faixa>
          )}
          {(ref?.itens_vendidos || []).length > 0 && (
            <div className="acn-quadro tom-info">
              <div><strong>Vendido:</strong></div>
              {/* 29/10/2026 (pedido do usuário, Pulse): quem decide se uma linha vendida usa ou não a estrutura do carro é o PCP, aqui, na hora de montar a BOM (não o vendedor) */}
              <div className="acn-vendido-lista">
                {refComMarcas.itens_vendidos.map((v: Livre, i: number) => (
                  <div key={i} className="acn-vendido-linha">
                    <span className="acn-kb-cresce">{Number(v.quantidade).toLocaleString('pt-BR')}× {v.nome}{v.descricao ? <span className="acn-ajuda"> — {v.descricao}</span> : null}</span>
                    {v.item_id && !idsConjunto.includes(String(v.item_id)) && (
                      <label className="acn-vendido-semestr" title="Marque quando esta linha NÃO usa a estrutura de instalação do carro (ex.: Interled2 fixado com ventosa). Ela continua na venda e na BOM com o mesmo código, mas não recebe material de instalação.">
                        <input type="checkbox" checked={!!v.sem_estrutura} disabled={gravandoMarca} aria-label={`Sem estrutura: ${v.nome}`}
                          onChange={e => alternarSemEstrutura(i, e.target.checked)} /> Sem estrutura
                      </label>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
          {lote && selecionadas.length > 0 && !iguais && (
            <Faixa tom="atencao">
              As OPs marcadas <b>não têm o mesmo veículo e os mesmos itens vendidos</b>. O material calculado abaixo é o da <b>{ref.opl}</b>,
              e a mesma BOM vai para todas — desmarque as diferentes e configure-as à parte.
            </Faixa>
          )}
          {lote && selecionadas.length > 0 && <AvisoRespostasDiferentes ops={selecionadas} refOpl={ref.opl} versao={versaoRespostas} />}
          {lote && <div className="acn-ajuda">Estrutura calculada com base na OP <b>{ref.opl}</b>.</div>}
          {ref && (
            // 3.4 (conserto do 2.6): outro carro ou outra venda = outro painel; senão ele comparava o grupo novo com o anterior. A marca "Sem estrutura" não muda a chave.
            <PainelConferenciaEstrutura key={`${ref.veiculo_id || ''}|${(ref.itens_vendidos || []).map((v: { item_id?: string; nome?: string; quantidade?: unknown }) => `${v.item_id || v.nome}:${v.quantidade}`).join(',')}`} opl={refComMarcas} currentUser={currentUser} bomAtual={linhas} onEstado={setSituacao} linhasRecolhidas
              opsParaResponder={lote ? selecionadas : undefined}
              onRespondido={lote ? () => setVersaoRespostas(v => v + 1) : undefined}
              onSolicitarDesenvolvimento={(itens: unknown[]) => setSolicitar({ itens })}
              onUsar={(faltam: LinhaDaBom[], idsConj: string[] = []) => setLinhas(atuais => somarLinhas(atuais, faltam, idsConj))}   // 2.1: só chega o que falta, então somar não dobra
              onAjustarBom={(dif: DiferencaDeMaterial[], nomeConj?: string) => {
                // etapa 4 (15/10/2026): uma resposta mudou; entra na BOM desta janela só a diferença (o que foi ajustado à mão fica)
                const r = aplicarDiferencaNaBom(linhas, dif, nomeConj);
                setLinhas(r.bom);
                const aviso = avisoDoQueNaoFoiTirado(r.naoAchou);
                if (aviso) mostrarAviso(aviso, 'atencao');
              }} />
          )}
          {ref && (
            <CopiarBomDeOutraOp key={String(ref.id)} oplAtual={lote ? ref : ops[0]} onCopiar={(novas: LinhaDaBom[], modo: string) => { if (modo === 'substituir') setLinhas(novas); else somarNaBom(novas); }} />
          )}
          {bomPronta && <ColarListaDaBom bomAtual={linhas} onJogar={colarNaBom} />}
          {veioPreenchida.current && (
            <div data-teste="bom-veio-preenchida"><Faixa tom="info">Esta lista já veio preenchida (calculada na venda ou copiada de outra OP): confira antes de salvar.</Faixa></div>
          )}
          {!bomPronta && <div className="acn-ajuda" data-teste="montando-bom">Montando a lista com o que foi vendido…</div>}
          <BomEditor linhas={linhas} onChange={setLinhas} vendidos={ref?.itens_vendidos || []} currentUser={currentUser} permiteLimpar />
          {lote && <div className="acn-ajuda">A mesma BOM (por unidade) vai para todas as OPs selecionadas; ajuste uma unidade diferente depois, no detalhe dela.</div>}
          <div className="form-group">
            <label className="acn-label" htmlFor="pcp-obs-bom">Observações para o Almoxarifado{lote ? ' (aplicadas a todas as selecionadas)' : ''}</label>
            <textarea id="pcp-obs-bom" className="acn-input" rows={4}
              placeholder="Detalhes da BOM, itens especiais, pendências..."
              value={obs} onChange={e => setObs(e.target.value)} />
            <div className="acn-ajuda">O Almoxarifado lê este recado na fila e na janela do kit.</div>
            {recadoDiferentes && (
              <div className="acn-ajuda" data-teste="recados-diferentes">
                As unidades têm recados diferentes: em branco, cada uma fica com o seu; o que você escrever vai para todas as marcadas.
                {recadosDasOps(selecionadas).map((g) => <div key={g.texto}><strong>{numerosCurtos(g.opls)}:</strong> {g.texto}</div>)}
              </div>
            )}
          </div>
        </div>
        <div className="acn-modal-rodape acn-sac-rodape">
          <Botao variante="primario" disabled={salvando || !bomPronta} onClick={salvar}>
            {salvando ? 'Salvando...' : !bomPronta ? 'Montando a lista…' : lote ? `SALVAR CONFIGURAÇÃO DE ${selecionadas.length} OPs` : 'SALVAR CONFIGURAÇÃO'}
          </Botao>
          <Botao icone={mdiCogOutline} disabled={salvando} onClick={() => setSolicitar({ itens: [] })}
            title="Algo que nunca foi adaptado e precisa de projeto: pede à Engenharia, com esta OP anexada">
            Solicitar desenvolvimento
          </Botao>
          <Botao disabled={salvando} onClick={cancelar}>Cancelar</Botao>
          {bomPronta && (
            <span className={'acn-alm-falta-linha' + (bloqueios.length ? (tentouSalvar ? ' acn-txt-erro' : '') : avisos.length ? '' : ' acn-alm-falta-ok')} data-teste="falta-bom" data-bloqueios={bloqueios.length}>
              {bloqueios.length ? `Falta: ${bloqueios.map((b) => b.texto).join(' · ')}` : avisos.length ? `Em aberto (dá para salvar): ${avisos.join(' · ')}` : 'Tudo certo para salvar.'}
            </span>
          )}
        </div>
      </div>
      {solicitar && (
        <ModalSolicitarDesenvolvimento ops={selecionadas.length ? selecionadas : ops} base={base} itensSugeridos={solicitar.itens} currentUser={currentUser}
          onClose={() => setSolicitar(null)} onEnviado={() => { setSolicitar(null); onPedido?.(); }} />
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// LIBERAÇÃO PARCIAL PARA A SERRALHERIA — antecipa a parte metálica/estrutural sem esperar o resto da configuração
//
// Era uma ação da Engenharia (EngenhariaTab.tsx); com a Etapa 18 a OP não passa mais por lá, então o PCP passa a poder pedi-la.
// Usa a mesma tabela e a mesma tela de sempre (demandas_setoriais + SetorDemandaTab.tsx): `tipo_solicitacao = 'liberacao_parcial_bom'`
// avisa a Serralheria de que precisa sincronizar `oples.serralheria_status` ao concluir. Não mexe no status geral da OP.
// ─────────────────────────────────────────────────────────────────────────────
export function ModalLiberacaoParcialSerralheria({ opl, currentUser, onClose, onFeito }: Livre) {
  const [obs, setObs] = useState('');
  const [enviando, setEnviando] = useState(false);
  const emAcao = useRef(false);
  const enviar = async () => {
    if (emAcao.current) return;
    if (!obs.trim()) { mostrarAviso('Descreva o que a Serralheria precisa fazer.', 'atencao'); return; }
    if (await barradaPorPausa([opl])) return;
    emAcao.current = true;
    setEnviando(true);
    try {
      const agora = new Date().toISOString();
      const { error: errDemanda } = await supabase.from('demandas_setoriais').insert([{
        setor_destino: 'Serralheria', setor_origem: 'PCP', tipo_solicitacao: 'liberacao_parcial_bom',
        numero_opl: opl.opl, chassi: opl.chassi || null, descricao: obs.trim(),
        status: 'Pendente', criado_por: currentUser?.email, criado_por_nome: currentUser?.nome,
        data_abertura: agora,
        logs_demanda: [{ texto: `Liberação parcial (PCP): ${obs.trim()}`, usuario: currentUser?.nome, hora: agora }],
      }]);
      if (errDemanda) { mostrarAviso('Não foi possível criar a demanda para a Serralheria: ' + explicarErroDoBanco(errDemanda), 'erro'); return; }
      // a demanda já nasceu; se a marca na OP não gravar, o selo "Liberado Parcial" não aparece e a conclusão da Serralheria não sincroniza
      const { error: erroMarca } = await supabase.from('oples').update({ serralheria_status: 'Pendente' }).eq('id', opl.id);
      if (erroMarca) mostrarAviso(`A demanda foi aberta para a Serralheria, mas a OP não foi marcada como "Liberado Parcial": ${explicarErroDoBanco(erroMarca)}\n\nAvise o Admin: não envie de novo (abriria uma segunda demanda).`, 'erro');
      const motivoDoHistorico = await gravarHistoricoDaOp([{
        opl_id: opl.id, numero_opl: opl.opl, setor: 'PCP',
        evento: `Liberação parcial para Serralheria. Obs: ${obs.trim()}`,
        status_anterior: opl.status_geral, status_novo: opl.status_geral,
        usuario_nome: currentUser?.nome, data_hora: agora,
      }]);
      if (motivoDoHistorico) mostrarAviso(`A liberação parcial foi aberta, mas o histórico de movimentação da OP não recebeu a linha: ${motivoDoHistorico}. Avise a TI se isso se repetir.`, 'erro');
      // mesma chave de aviso que a Engenharia usava: quem o Admin configurou para receber continua recebendo
      onFeito?.();
    } finally {
      emAcao.current = false;
      setEnviando(false);
    }
  };
  return (
    <div className="modal-overlay">
      <div className="modal-box acn-modal-cadastro acn-eng-jan" role="dialog" aria-label="Liberação parcial para a Serralheria">
        <div className="acn-modal-cab">
          <span className="modal-title"><Icone path={mdiWrenchOutline} size={16} /> Liberar Parcial p/ Serralheria — {opl.opl}</span>
        </div>
        <div className="acn-modal-corpo acn-form-cheio">
          <div className="acn-ajuda">
            A Serralheria começa essa parte já; o PCP continua a configuração e libera o kiting normalmente quando terminar
            (essa liberação parcial não interfere na liberação do kiting).
          </div>
          <div className="form-group">
            <label className="acn-label" htmlFor="pcp-serr">O que a Serralheria precisa fazer *</label>
            <textarea id="pcp-serr" className="acn-input" rows={4}
              placeholder="Descreva a parte metálica/estrutural a ser feita..."
              value={obs} onChange={e => setObs(e.target.value)} autoFocus />
          </div>
        </div>
        <div className="acn-modal-rodape acn-sac-rodape">
          <Botao variante="primario" disabled={enviando} onClick={enviar}>{enviando ? 'Enviando...' : 'ENVIAR PARA SERRALHERIA'}</Botao>
          <Botao disabled={enviando} onClick={onClose}>Cancelar</Botao>
        </div>
      </div>
    </div>
  );
}
