// ─────────────────────────────────────────────────────────────────────────────
// VIAGENS — a tela (pedido do usuário em 22/10/2026)
//
// Módulo para montar o roteiro de uma viagem (várias cidades e endereços), calcular km de ida e volta, tempo de viagem, a melhor ordem das paradas, hospedagem quando precisa,
// pedágios e km rodado, e fechar o ORÇAMENTO e o CUSTO. A conta está em ViagemCalculo.ts e o mapa/rota em ViagemRota.ts; aqui só ficam a lista e o editor.
//
// Limites desta primeira versão (a confirmar com o usuário): a rota vem de serviços gratuitos de mapa (sem pedágio), então o pedágio é lançado à mão; a data da viagem e a
// ligação com OP/PV/licitação são só informativas (texto).
// ─────────────────────────────────────────────────────────────────────────────
import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { bancoViagens as supabase } from './banco';
import { useAbaNoEndereco } from './AbaNoEndereco';   // 26/11/2026 (Fase 5, parte 2): a visão tem endereço (#/<tela>/<visão>)
import { useFiltroNoEndereco } from './FiltroNoEndereco';   // 26/11/2026 (Fase 5, parte 3): o filtro tem endereço (#/<tela>?filtro=valor)
import { confirmar, pedirTexto, mostrarAviso } from './Feedback';
import { logChange } from './AuditSystem';
import { ehAdminOuGerente, soSimuladorDeViagens } from './utils/permissoes';
import { Botao, Faixa, Chips, hojeISO } from './Interface';
import { useCelular } from './Celular';
import { BarraVn, BuscaVn, CartaoVn, SeloVn, TelaVn, VisaoVn } from './VisualNovo';   // visual novo (etapa 14, 25/12/2026)
import { JanelaVn } from './VisualNovoJanela';
import { EtapasDaViagem, HistoricoDaViagem, ListaDeViagens, QuadroDeViagens, TabelaDeViagens, type AcoesDaViagem } from './ViagensVn';
import { FILTROS_DE_SAIDA, passaNaSaida, tomDaEtapa } from './ViagensLista';
import { combinaBusca } from './SearchUtils';
import Icone from './Icone';
import { calcularRota, nomeCurto, assinaturaDoRoteiro, type PernaDaRota } from './ViagemRota';
import { liberarVerba } from './ViagemVerba';
import { codigoDaEmpresa, rotuloDaEmpresa } from './Empresas';
import { CUSTOS_PADRAO, calcularViagem, fmtKm, fmtHoras, fmtReais, textoDoOrcamento, textoDoRoteiro, dataComDiaDaSemana } from './ViagemCalculo';
import { CampoNumero } from './ViagemCampos';
import { BlocoFechamento } from './ViagemFechamento';
import { VinculosDaViagem, textoDosVinculos } from './ViagemVinculos';
import { abrirVinculo } from './VinculoPicker';
import { BlocoProvisionamento, FrotaModal, lerFrota, camposDoGrupo, anexarContrato, tirarContrato } from './ViagemProvisionamento';
import { montarRoteiro } from './ViagemRoteiro';
import { gruposAlterados, pedidoDeMotivo, notasDasCorrecoes, colunasDosGrupos } from './ViagemCorrecao';
import { OsDaViagem, lerOsDaViagem, imprimirFichaDaViagem, ligacoesAutomaticasDasOs, juntarLigacoesAutomaticas, dadosParaGerarOs, abrirNovaOsNoSac } from './ViagemOs';
import { anexarComprovante, tirarComprovante } from './ViagemComprovantes';
import { conflitosDaViagem, frasesDosConflitos } from './ViagemConflitos';
import { lerReservas, travaPorReserva } from './ViagemReservas';
import RelatorioDeCustos from './ViagemRelatorioTela';
import SimuladorDeViagem from './ViagemSimuladorTela';   // 09/12/2026: a visão Simulador (orçamento sem criar a viagem)
import { BuscaDeEndereco, ColarEnderecos, ListaDeLinhas, abrirImpressao } from './ViagemEntradas';   // peças que a janela da viagem e o Simulador dividem
import AgendaDasViagens from './ViagemAgendaTela';
import { dadosDaCopia } from './ViagemCopia';
import { useEnderecoDaViagem, copiarLinkDaViagemComAviso } from './ViagemNoEndereco';   // 26/11/2026 (Fase 5 do plano de endereços): a viagem aberta tem endereço (#/viagem/<código>) e o botão "Copiar link"
import {
  statusDaViagem, colunaDaViagem, rotuloDoStatus, movimentosDaViagem, movimentoParaAColuna, faltaParaMover, patchDoMovimento, entradaDoMovimento, entradaDeAlteracao,
  textoParaBusca, permissoesDaViagem, temProvisionamento,
} from './ViagemFluxo';
import type { EntradaDoHistorico, Movimento, StatusViagem } from './ViagemFluxo';
import type { UsuarioLogado } from './UsuarioLogado';
import type { Livre } from './LivreTipos';
import type { ArquivoDaViagem, LigacaoDaViagem, Parada, VeiculoDaFrota, Viagem, ViagemNaJanela } from './ViagemTipos';
import type { Reserva } from './ViagemReservas';
import type { Database as BancoViagens } from './banco/tipos.viagens';
import {
  mdiPlus, mdiClose, mdiArrowUp, mdiArrowDown, mdiMagnify, mdiContentSaveOutline, mdiContentCopy, mdiPrinterOutline,
  mdiTrashCanOutline, mdiMapMarker, mdiRefresh, mdiArrowRight, mdiCarOutline, mdiFileDocumentOutline, mdiLink,
} from '@mdi/js';
import './visual-novo-pcp.css';
import './visual-novo-adaptacao.css';
import './visual-novo-viagens.css';

const viagemVazia = (): ViagemNaJanela => ({ titulo: '', status: 'aberta', data_saida: '', pessoas: 1, vinculo: '', vinculos: [], origem: null, paradas: [], ida_e_volta: true, otimizar_ordem: true, rota: null, custos: { ...CUSTOS_PADRAO } });

// ── o editor ─────────────────────────────────────────────────────────────────
// `comoSetor`: quando a viagem é aberta pela tela de UM setor (hoje, as Pendências do Financeiro), só a parte desse setor edita; o resto fica só para leitura (regra do usuário em 05/11/2026)
export function EditorDeViagem({ inicial: recebida, currentUser, aoFechar, aoSalvar, comoSetor }: { inicial: ViagemNaJanela | Livre; currentUser: UsuarioLogado; aoFechar: () => void; aoSalvar: () => unknown; comoSetor?: string }) {
  const inicial = recebida as ViagemNaJanela;   // as outras telas (Adaptação, Financeiro) a passam como registro aberto
  const [v, setV] = useState<ViagemNaJanela>(() => ({ ...viagemVazia(), ...inicial, custos: { ...CUSTOS_PADRAO, ...(inicial?.custos || {}) }, paradas: inicial?.paradas || [], data_saida: inicial?.data_saida || '', vinculo: inicial?.vinculo || '', vinculos: Array.isArray(inicial?.vinculos) ? inicial.vinculos : [] }));
  const fotoInicial = useRef('');   // o que a janela mostrava ao abrir: serve para avisar de alterações não salvas antes de sair para outro registro
  if (!fotoInicial.current) fotoInicial.current = JSON.stringify(v);
  // 26/11/2026 (Fase 5): a janela da viagem já gravada escreve o endereço dela (#/viagem/<código>); o Voltar do navegador fecha com a mesma ação do X (que nunca perguntou sobre alteração não salva)
  useEnderecoDaViagem(v, aoFechar);
  const [salvando, setSalvando] = useState(false);
  const [calculando, setCalculando] = useState(false);
  const [erroRota, setErroRota] = useState('');
  // fatia 2 (04/11/2026): quem pode mexer em cada parte, a frota e o contrato
  // 05/11/2026 (regra do usuário): "o Financeiro fica com travado o que não compete ao setor". Aberta pelas Pendências do Financeiro, a viagem edita SÓ a parte do Financeiro, mesmo para quem
  // tem também a aba Viagens, Adaptação ou Comercial (e para a direção): o roteiro, a equipe, o veículo, o km, o serviço e o contrato ficam só para leitura. A direção edita tudo pela aba Viagens.
  const podeDaPessoa = permissoesDaViagem(currentUser);
  const pode = comoSetor === 'financeiro' ? { base: false, adaptacao: false, comercial: false, financeiro: podeDaPessoa.financeiro } : podeDaPessoa;
  const [frota, setFrota] = useState<VeiculoDaFrota[]>([]);
  const [erroFrota, setErroFrota] = useState('');
  const [subindoContrato, setSubindoContrato] = useState(false);
  const [semente, setSemente] = useState<{ texto: string; n: number } | null>(null);   // manda o destino que a OP indica para a busca de parada
  useEffect(() => { lerFrota().then(r => { setFrota(r.lista); setErroFrota(r.erro); }); }, []);
  // as outras viagens que ainda ocupam equipe e carro, para avisar de conflito de datas (04/11/2026); leitura que falha vira aviso, nunca "sem conflito" calado
  const [outras, setOutras] = useState<Viagem[]>([]);
  const [erroOutras, setErroOutras] = useState('');
  const [reservas, setReservas] = useState<Livre[]>([]);   // o carro reservado para uso interno (04/11/2026), para o aviso de conflito aparecer ao escolher o veículo
  const [erroReservas, setErroReservas] = useState('');
  useEffect(() => {
    if (!temProvisionamento(inicial || {})) return;
    lerReservas(hojeISO()).then(r => { setReservas(r.lista); setErroReservas(r.erro); });
    supabase.from('viagens').select('*').in('status', ['aberta', 'em_aprovacao', 'provisionamento', 'aprovada', 'andamento']).then(({ data, error }) => { setErroOutras(error ? error.message : ''); setOutras(error ? [] : (data || [])); });
  }, []);
  // as OS da viagem (05/11/2026): as que nasceram dela e as ligadas à mão; leitura recusada vira aviso, nunca "sem OS"
  const [osLida, setOsLida] = useState<Livre[]>([]);
  const [erroOs, setErroOs] = useState('');
  const [carregandoOs, setCarregandoOs] = useState(!!inicial?.id);
  useEffect(() => {
    if (!inicial?.id) return;
    let vivo = true;
    lerOsDaViagem(inicial).then(r => { if (vivo) { setOsLida(r.lista); setErroOs(r.erro); setCarregandoOs(false); } });
    return () => { vivo = false; };
  }, []);
  const set = (campo: string, valor: unknown) => setV((x) => ({ ...x, [campo]: valor }));
  const setCusto = (campo: string, valor: unknown) => setV((x) => ({ ...x, custos: { ...x.custos, [campo]: valor } }));
  const r = useMemo(() => calcularViagem(v), [v]);
  const roteiro = useMemo(() => montarRoteiro(v), [v]);
  const assinaturaAtual = assinaturaDoRoteiro(v.origem, v.paradas, v.ida_e_volta, v.otimizar_ordem);
  const rotaVelha = !!v.rota && v.rota.assinatura !== assinaturaAtual;
  const coluna = colunaDaViagem(inicial || v);   // a etapa que está gravada (a pessoa não a troca no formulário: ela passa pelos botões do rodapé)
  const passos = movimentosDaViagem(inicial || v, currentUser);
  const podeApagar = !!v.id && (ehAdminOuGerente(currentUser) || String(v.criado_por_nome || '') === String(currentUser?.nome || currentUser?.email || ''));

  const mover = (i: number, d: number) => setV((x) => {
    const l = [...x.paradas]; const j = i + d;
    if (j < 0 || j >= l.length) return x;
    [l[i], l[j]] = [l[j], l[i]];
    return { ...x, paradas: l };
  });
  const mudarParada = (id: string, campo: string, valor: unknown) => set('paradas', v.paradas.map((p: Parada) => (p.id === id ? { ...p, [campo]: valor } : p)));

  const calcular = async () => {
    setErroRota(''); setCalculando(true);
    try {
      const rota = await calcularRota({ origem: v.origem, paradas: v.paradas, idaEVolta: v.ida_e_volta, otimizar: v.otimizar_ordem });
      setV((x) => {
        let paradas = x.paradas;
        if (rota.otimizada) { const porId = new Map(x.paradas.map((p: Parada) => [p.id, p])); paradas = rota.ordem.map((id: string) => porId.get(id)).filter(Boolean); }
        return { ...x, paradas, rota: { ...rota, assinatura: assinaturaDoRoteiro(x.origem, paradas, x.ida_e_volta, x.otimizar_ordem) } };
      });
    } catch (e: any) { // any-ok: erro qualquer, só se lê a mensagem
      setErroRota('Não foi possível calcular a rota: ' + (e?.message || e)); }
    finally { setCalculando(false); }
  };

  /** Grava a viagem. Com `mov`, grava junto a passagem de coluna (um só passo: ou tudo ou nada), com a conferência do que falta e o motivo quando a passagem pede. */
  const salvar = async (mov?: Movimento) => {
    if (salvando) return;
    if (pode.base && !String(v.titulo || '').trim()) { mostrarAviso('Dê um título à viagem.', 'atencao'); return; }
    if (!v.id && !pode.base) { mostrarAviso('Você não tem permissão para criar viagens.', 'atencao'); return; }
    if (mov) {
      // a saída confere AGORA as reservas do veículo (04/11/2026): a que acabou de ser feita por outra pessoa também vale, e leitura recusada não vira "sem reserva"
      let travas: string[] = [];
      if (mov.para === 'andamento') {
        const rr = await lerReservas(hojeISO());
        if (rr.erro) { mostrarAviso(`Não foi possível conferir as reservas do veículo (${rr.erro}); a viagem não saiu.`); return; }
        travas = travaPorReserva(v, rr.lista, hojeISO());
      }
      const falta = faltaParaMover(v, mov.para, travas);
      if (falta.length) { mostrarAviso(`Não foi possível mandar para "${rotuloDoStatus(mov.para)}": falta ${falta.join(', ')}.`); return; }
    }
    let motivo: string | null = null;
    if (mov?.pedeMotivo) {
      const t = await pedirTexto(`${mov.rotulo}: qual o motivo? (obrigatório)`);
      if (t === null) return;
      if (!t.trim()) { mostrarAviso('Não foi possível passar a viagem: o motivo é obrigatório.'); return; }
      motivo = t.trim();
    }
    if (mov?.para === 'andamento') {
      const frases = frasesDosConflitos(conflitosDaViagem(v, outras, hojeISO()));
      if (frases.length && !await confirmar(['Conflito de datas:', '', ...frases, '', 'Iniciar a viagem mesmo assim?'].join(String.fromCharCode(10)))) return;
    }
    if (!mov && pode.base && rotaVelha && !await confirmar('O roteiro mudou depois do último cálculo: o km, o tempo e os custos gravados são os da rota ANTIGA.\n\nSalvar mesmo assim? (Para atualizar, cancele e use "Calcular rota".)')) return;
    // 05/11/2026 (regra do usuário): o Financeiro altera livremente o que é dele, mas corrigir o que JÁ estava preenchido (verba, pedágio, hotel, custo real) exige o motivo, pedido aqui, antes de gravar
    const corrigidos = pode.financeiro && v.id ? gruposAlterados(inicial, v) : [];
    let motivoDaCorrecao = '';
    if (corrigidos.length) {
      const t = await pedirTexto(pedidoDeMotivo(corrigidos));
      if (t === null) return;
      if (!t.trim()) { mostrarAviso('Não foi possível salvar a viagem: o motivo da correção é obrigatório.'); return; }
      motivoDaCorrecao = t.trim();
    }
    setSalvando(true);
    const agora = new Date().toISOString();
    const por = currentUser?.nome || currentUser?.email || null;
    // 05/11/2026: as ligações automáticas das OS (o banco as acrescenta quando a OS entra na viagem) vêm sempre da leitura de agora, para uma janela aberta há tempo não apagá-las
    let vinculosParaGravar = v.vinculos || [];
    if (pode.base && v.id) {
      const au = await ligacoesAutomaticasDasOs(v.id);
      if (au.erro) { setSalvando(false); mostrarAviso('Não foi possível salvar a viagem: não deu para conferir as OS ligadas (' + au.erro + ').'); return; }
      vinculosParaGravar = juntarLigacoesAutomaticas(vinculosParaGravar, au.lista);
    }
    // cada pessoa grava só o grupo que pode editar (a parte da Adaptação, do Comercial e do Financeiro vai separada), para não passar por cima do que outro setor preencheu
    const linhaBase: Livre = {
      titulo: String(v.titulo).trim(), data_saida: v.data_saida || null, pessoas: Math.max(1, Math.floor(Number(v.pessoas) || 1)),
      // o texto curto sai da lista de ligações; viagem antiga, só com o texto escrito à mão, mantém o texto
      vinculos: vinculosParaGravar, vinculo: (vinculosParaGravar.length ? textoDosVinculos(vinculosParaGravar) : String(v.vinculo || '').trim()) || null, origem: v.origem, paradas: v.paradas, ida_e_volta: !!v.ida_e_volta, otimizar_ordem: !!v.otimizar_ordem,
      atendimento_setor: v.atendimento_setor === 'Telecom' ? 'Telecom' : null,
      rota: v.rota, custos: v.custos, km_total: r.temRota ? r.km : null, horas_viagem: r.temRota ? r.horasDirecao : null, total_custo: r.custoTotal, total_orcamento: r.orcamento,
    };
    const linha: Livre = { ...(pode.base ? linhaBase : {}), ...camposDoGrupo(v, pode) };
    // o histórico: a criação, a passagem de coluna e, se a viagem já saiu de Aberta, o rastro de que o roteiro ou o valor mudou
    let historico: EntradaDoHistorico[] = Array.isArray(inicial?.historico) ? [...inicial.historico] : [];
    if (!v.id) historico.push({ em: agora, por, de: '', para: 'aberta', nota: 'Viagem criada.' });
    if (mov) {
      const p = patchDoMovimento(v.id ? inicial : { ...v, status: 'aberta' }, mov, por, motivo, agora);
      Object.assign(linha, { status: p.status, status_desde: p.status_desde });
      historico.push(p.historico[p.historico.length - 1]);
    } else if (pode.base && v.id && statusDaViagem(inicial) !== 'aberta') {
      const mudouRoteiro = JSON.stringify([inicial.origem, inicial.paradas, inicial.ida_e_volta]) !== JSON.stringify([v.origem, v.paradas, v.ida_e_volta]);
      const mudouValor = Math.round(Number(inicial.total_orcamento || 0) * 100) !== Math.round(Number(r.orcamento || 0) * 100);
      if (mudouRoteiro || mudouValor) historico.push(entradaDeAlteracao(inicial, inicial.total_orcamento ?? null, r.orcamento, por, agora));
    }
    // cada setor que preenche a sua parte deixa o rastro no histórico (quem, quando e quais campos)
    if (v.id && !mov) {
      const mudou = (campos: (keyof Viagem)[]) => campos.some(k => JSON.stringify(inicial?.[k] ?? null) !== JSON.stringify(v[k] ?? null));
      const notas: string[] = [];
      if (pode.adaptacao && mudou(['equipe', 'frota_id', 'km_saida', 'km_volta'])) notas.push('Adaptação atualizou a equipe, o veículo ou o km.');
      if (pode.comercial && mudou(['servico_descricao', 'contrato_obs'])) notas.push('Comercial atualizou o serviço ou o contrato.');
      // o que foi corrigido tem nota própria (com o motivo e o valor de antes); a nota genérica fica para o que se preencheu pela primeira vez
      const comNotaPropria = colunasDosGrupos(corrigidos);
      if (pode.financeiro && mudou((['verba_total', 'verba_empresa', 'pedagio_modo', 'hotel', 'custo_real'] as const).filter(k => !comNotaPropria.includes(k)))) notas.push('Financeiro atualizou a verba, o pedágio, o hotel ou o custo real.');
      const st = statusDaViagem(inicial);
      for (const nota of notas) historico.push({ em: agora, por, de: st, para: st, nota });
    }
    // 05/11/2026: a correção de um campo do Financeiro já preenchido deixa quem, o motivo e o valor de antes no histórico (vale também quando a gravação passa a viagem de coluna)
    if (v.id && corrigidos.length) {
      const st2 = statusDaViagem(inicial);
      for (const nota of notasDasCorrecoes(corrigidos, motivoDaCorrecao, inicial, v, por!)) historico.push({ em: agora, por, de: st2, para: st2, nota });
    }
    // só regrava o histórico quando há entrada nova: quem salva a parte de um setor não pode apagar o que outro setor acabou de registrar
    if (historico.length !== (Array.isArray(inicial?.historico) ? inicial.historico.length : 0)) linha.historico = historico;
    // a gravação de quem passa de coluna só vale se a viagem ainda está na coluna que a pessoa viu (duas pessoas não passam a mesma viagem)
    const { data, error } = v.id
      ? await (mov ? supabase.from('viagens').update({ ...linha, atualizado_em: agora, atualizado_por_nome: por }).eq('id', v.id).eq('status', inicial.status) : supabase.from('viagens').update({ ...linha, atualizado_em: agora, atualizado_por_nome: por }).eq('id', v.id)).select('id').maybeSingle()
      : await supabase.from('viagens').insert([{ ...linha, status: linha.status || 'aberta', status_desde: linha.status_desde || agora, criado_por_nome: por, atualizado_por_nome: por } as BancoViagens['public']['Tables']['viagens']['Insert']]).select('id').single();
    setSalvando(false);
    if (error || !data) { mostrarAviso('Não foi possível salvar a viagem: ' + (error?.message || (mov ? 'ela já mudou de coluna: feche e abra de novo' : 'o banco não confirmou a gravação'))); return; }
    logChange({ module: 'viagens', entityType: 'viagens', entityId: data.id, changeType: v.id ? 'UPDATE' : 'INSERT', oldRow: v.id ? inicial : null, newRow: { ...linha }, user: currentUser });
    aoSalvar();
  };

  const apagar = async () => {
    if (!await confirmar(`Apagar a viagem "${v.titulo}"?\n\nIsso não pode ser desfeito.`)) return;
    const { error } = await supabase.from('viagens').delete().eq('id', v.id!);
    if (error) { alert('Não foi possível apagar a viagem: ' + error.message); return; }
    logChange({ module: 'viagens', entityType: 'viagens', entityId: v.id, changeType: 'DELETE', oldRow: inicial, newRow: null, user: currentUser });
    aoSalvar();
  };

  const copiar = async () => {
    try { await navigator.clipboard.writeText(textoDoOrcamento(v, r)); alert('Orçamento copiado. É só colar na mensagem ou no e-mail.'); }
    catch { alert('Não foi possível copiar automaticamente. Use "Imprimir" ou selecione o texto na tela.'); }
  };

  const copiarRoteiro = async () => {
    try { await navigator.clipboard.writeText(textoDoRoteiro(v, roteiro)); alert('Roteiro copiado. É só colar na mensagem ou no e-mail.'); }
    catch { alert('Não foi possível copiar automaticamente. Use "Imprimir" ou selecione o texto na tela.'); }
  };

  // o contrato sobe e a lista é gravada na hora (só essa coluna): o arquivo não se perde se a janela fechar sem salvar
  const aoAnexarContrato = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const arquivos = Array.from(e.target.files || []) as File[];
    e.target.value = '';
    if (!arquivos.length || !v.id) return;
    setSubindoContrato(true);
    const res = await anexarContrato(v, arquivos, currentUser);
    setSubindoContrato(false);
    set('contrato_anexos', res.lista);
    if (res.erro) mostrarAviso(res.erro);
  };
  // comprovantes da prestação de contas (04/11/2026): sobem e a lista é gravada na hora, como o contrato
  const [subindoComprovante, setSubindoComprovante] = useState(false);
  const aoAnexarComprovante = async (item: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const arquivos = Array.from(e.target.files || []) as File[];
    e.target.value = '';
    if (!arquivos.length || !v.id) return;
    setSubindoComprovante(true);
    const res = await anexarComprovante(v, item, arquivos, currentUser);
    setSubindoComprovante(false);
    set('comprovantes', res.lista);
    if (res.erro) mostrarAviso(res.erro);
  };
  const aoTirarComprovante = async (i: number) => {
    const res = await tirarComprovante(v, i, currentUser);
    set('comprovantes', res.lista);
    if (res.erro) mostrarAviso(res.erro);
  };
  // 04/11/2026: o Financeiro libera a verba. Vale a verba GRAVADA (`inicial`): com alteração não salva na janela, pede para salvar antes (a janela fecha ao liberar, para o histórico não ficar velho)
  const [liberandoVerba, setLiberandoVerba] = useState(false);
  const aoLiberarVerba = async () => {
    if (liberandoVerba) return;
    if (JSON.stringify(v) !== fotoInicial.current) { mostrarAviso('Salve as alterações da viagem antes de liberar a verba (a liberação vale o valor que está gravado).', 'atencao'); return; }
    if (!codigoDaEmpresa(inicial.verba_empresa)) { mostrarAviso('Escolha a empresa que paga a verba (ACN ou DETECH) e salve a viagem antes de liberar.', 'atencao'); return; }
    if (!await confirmar(`Liberar a verba de ${fmtReais(Number(inicial.verba_total))}, paga pela ${rotuloDaEmpresa(inicial.verba_empresa)}, para a viagem "${v.titulo}"?`)) return;
    setLiberandoVerba(true);
    const res = await liberarVerba(inicial, currentUser);
    setLiberandoVerba(false);
    if (res.erro) { mostrarAviso(res.erro); return; }
    mostrarAviso('Verba liberada.', 'ok');
    aoSalvar();
  };
  const aoTirarContrato = async (i: number) => {
    const res = await tirarContrato(v, i, currentUser);
    set('contrato_anexos', res.lista);
    if (res.erro) mostrarAviso(res.erro);
  };
  // abrir a OP, o card ou a licitação ligados: a janela da viagem sai da frente (senão ela cobre a tela que abriria), avisando se há algo não salvo
  const abrirLigacao = async (x: LigacaoDaViagem) => {
    if (JSON.stringify(v) !== fotoInicial.current && !await confirmar('Há alterações não salvas nesta viagem. Abrir o registro mesmo assim? O que não foi salvo se perde.')) return;
    await abrirVinculo(x);
    aoFechar();
  };
  const nadaParaSalvar = !pode.base && !pode.adaptacao && !pode.comercial && !pode.financeiro;
  // 05/11/2026: gera a OS desta viagem no SAC (a Nova OS abre preenchida e ligada à viagem). A viagem precisa estar salva: a OS leva o id dela
  const gerarOs = async () => {
    if (!v.id) { mostrarAviso('Salve a viagem antes de gerar a OS.', 'atencao'); return; }
    if (JSON.stringify(v) !== fotoInicial.current && !await confirmar('Há alterações não salvas nesta viagem. Gerar a OS mesmo assim? O que não foi salvo se perde.')) return;
    const r = await dadosParaGerarOs(v);
    if (r.erro) { mostrarAviso('Não foi possível gerar a OS: ' + r.erro + '.'); return; }
    if (!abrirNovaOsNoSac(r.dados)) { mostrarAviso('Não foi possível gerar a OS: o navegador não deixou levar os dados ao SAC.'); return; }
    aoFechar();
  };
  const c = v.custos;
  // o rodapé, o orçamento e o histórico ficam à vista enquanto o roteiro e as partes dos setores rolam; em tela estreita o orçamento e o histórico vêm no fim, como sempre foi
  const rodape = (
    <>
      <Botao variante="primario" icone={mdiContentSaveOutline} disabled={salvando || nadaParaSalvar} onClick={() => salvar()}>{salvando ? 'Salvando…' : 'Salvar viagem'}</Botao>
      {passos.map(m => (
        <Botao key={m.para} variante={m.perigo ? 'perigo-sec' : m.sentido === 'avanca' ? 'secundario' : 'discreto'} icone={m.sentido === 'avanca' ? mdiArrowRight : undefined} disabled={salvando}
          title={'Grava a viagem e a passa para ' + rotuloDoStatus(m.para)} onClick={() => salvar(m)}>{m.rotulo}</Botao>
      ))}
      <Botao onClick={aoFechar} disabled={salvando}>Fechar</Botao>
      {podeApagar && <Botao variante="perigo-sec" icone={mdiTrashCanOutline} disabled={salvando} onClick={apagar}>Apagar</Botao>}
    </>
  );
  const lado = (
    <>
      <CartaoVn titulo="Orçamento" className="acn-vg-resumo">
        {!r.temRota && <div className="acn-ajuda">A rota ainda não foi calculada: sem ela não há km, tempo, combustível, noites nem alimentação. Os custos lançados à mão já entram no total.</div>}
        <table className="acn-tabela">
          <tbody>
            {r.temRota && <tr><td>Percurso</td><td className="dir acn-num">{fmtKm(r.km)} · {fmtHoras(r.horasDirecao)} de direção · {r.dias} dia(s) · {r.noites} noite(s)</td></tr>}
            <tr><td>Combustível</td><td className="dir acn-num">{fmtReais(r.combustivel)}</td></tr>
            <tr><td>Desgaste do veículo</td><td className="dir acn-num">{fmtReais(r.desgaste)}</td></tr>
            <tr><td>Hospedagem</td><td className="dir acn-num">{fmtReais(r.hospedagem)}</td></tr>
            <tr><td>Alimentação</td><td className="dir acn-num">{fmtReais(r.alimentacao)}</td></tr>
            <tr><td>Pedágios</td><td className="dir acn-num">{fmtReais(r.pedagios)}</td></tr>
            <tr><td>Outros</td><td className="dir acn-num">{fmtReais(r.outros)}</td></tr>
            <tr className="total"><td><strong>Custo total</strong></td><td className="dir acn-num"><strong>{fmtReais(r.custoTotal)}</strong></td></tr>
            {c.margem_pct > 0 && <tr><td>Margem ({c.margem_pct}%)</td><td className="dir acn-num">{fmtReais(r.margem)}</td></tr>}
            {c.margem_pct > 0 && <tr className="total"><td><strong>Valor do orçamento</strong></td><td className="dir acn-num"><strong>{fmtReais(r.orcamento)}</strong></td></tr>}
            {r.temRota && <tr><td>Km rodado: {fmtReais(r.valorKmRodado)}/km × {fmtKm(r.km)}</td><td className="dir acn-num">{fmtReais(r.kmRodadoTotal)}</td></tr>}
          </tbody>
        </table>
        <div className="acn-vg-acoes">
          <Botao pequeno icone={mdiContentCopy} onClick={copiar}>Copiar texto</Botao>
          <Botao pequeno icone={mdiPrinterOutline} onClick={() => abrirImpressao(v, r)}>Imprimir</Botao>
          {temProvisionamento(inicial || v) && <Botao pequeno icone={mdiFileDocumentOutline} title="Uma folha para a equipe levar: roteiro, veículo, hotel, contrato e verba" onClick={async () => { const aviso = await imprimirFichaDaViagem(v); if (aviso) mostrarAviso(aviso, 'atencao'); }}>Ficha da equipe</Botao>}
        </div>
      </CartaoVn>
      {(v.historico || []).length > 0 && <CartaoVn titulo="Histórico da viagem"><HistoricoDaViagem historico={v.historico} /></CartaoVn>}
    </>
  );
  return createPortal(
    <JanelaVn className="acn-vgn-jan" nome="Viagem" titulo={v.id ? inicial.titulo || 'Viagem' : 'Nova viagem'} selos={<SeloVn tom={tomDaEtapa(statusDaViagem(inicial || v))} title={coluna.ajuda}>{coluna.rotulo}</SeloVn>}
      onFechar={aoFechar} lado={lado} rodape={rodape}
      acoes={v.id && <Botao variante="discreto" pequeno icone={mdiLink} aria-label="Copiar o link desta viagem" title="Copiar o link desta viagem para colar numa mensagem ou e-mail" onClick={() => copiarLinkDaViagemComAviso(v.id!)} />}>
        <div className="acn-vgn-corpo">
          <div>
            <EtapasDaViagem status={statusDaViagem(inicial || v)} />
            <div className="acn-ajuda">{coluna.ajuda} Para mudar de etapa use os botões no rodapé.</div>
          </div>

          {comoSetor === 'financeiro'
            ? <Faixa tom="info">Aberta pelo Financeiro: você altera só a parte do Financeiro (verba, pedágio, hotel e custo real). Se corrigir algo que já estava preenchido, o sistema pede o motivo ao salvar. O resto da viagem fica só para leitura.</Faixa>
            : !pode.base && <Faixa tom="info">Você não tem a aba Viagens: pode preencher só a parte do seu setor, mais abaixo. O roteiro e os custos ficam só para leitura.</Faixa>}
          <fieldset className="acn-vg-fs" disabled={!pode.base}>
          <CartaoVn titulo="Dados da viagem">
            <div className="acn-vg-grade">
              <div className="acn-vg-campo acn-vg-largo"><label className="acn-label">Título *</label>
                <input className="acn-input" aria-label="Título da viagem" placeholder="Ex.: Entrega e treinamento — Prefeitura de Sorocaba" value={v.titulo} onChange={e => set('titulo', e.target.value)} /></div>
              <div className="acn-vg-campo"><label className="acn-label">Data de saída</label>
                <input type="date" className="acn-input" aria-label="Data de saída" value={v.data_saida || ''} onChange={e => set('data_saida', e.target.value)} /></div>
              <div className="acn-vg-campo"><label className="acn-label">Horário de saída</label>
                <input type="time" className="acn-input" aria-label="Horário de saída de cada dia" value={v.custos.hora_saida || '08:00'} onChange={e => setCusto('hora_saida', e.target.value || '08:00')} />
                <div className="acn-ajuda">Vale para todos os dias do roteiro.</div></div>
              <CampoNumero rotulo="Pessoas" valor={v.pessoas} inteiro onChange={(n: number) => set('pessoas', Math.max(1, n || 1))} />
            </div>
            <div className="acn-vg-campo"><label className="acn-label">Ligada a (OP, OS, PV, licitação)</label>
              <VinculosDaViagem v={v} set={set} pode={pode} aoAbrir={abrirLigacao} /></div>
            <label className="acn-vg-check"><input type="checkbox" checked={v.atendimento_setor === 'Telecom'} onChange={e => set('atendimento_setor', e.target.checked ? 'Telecom' : null)} /> Atendimento do Telecom (a viagem aparece na aba Campo do Telecom, mesmo sem OP nem OS)</label>
          </CartaoVn>
          </fieldset>

          {v.id && <OsDaViagem v={v} currentUser={currentUser} podeGerar={!nadaParaSalvar} aoGerar={gerarOs} aoAbrir={abrirLigacao} osLida={osLida} erroLeitura={erroOs} carregando={carregandoOs} />}

          {['andamento', 'finalizada'].includes(statusDaViagem(inicial || v)) && <BlocoFechamento v={v} set={set} pode={pode} r={r} aoAnexarComprovante={aoAnexarComprovante} aoTirarComprovante={aoTirarComprovante} subindoComprovante={subindoComprovante} />}

          {temProvisionamento(inicial || v) && (
            <BlocoProvisionamento v={v} set={set} pode={pode} frota={frota} erroFrota={erroFrota} orcamento={r.orcamento}
              aoAnexarContrato={aoAnexarContrato} aoTirarContrato={aoTirarContrato} subindoContrato={subindoContrato} outras={outras} erroOutras={erroOutras} reservas={reservas} erroReservas={erroReservas} aoLiberarVerba={aoLiberarVerba} liberandoVerba={liberandoVerba} />
          )}

          <fieldset className="acn-vg-fs" disabled={!pode.base}>
          <CartaoVn titulo="Roteiro">
            {v.sugestao_destino && !v.paradas.length && (
              <Faixa tom="info">A OP indica o destino: «{v.sugestao_destino}». {pode.base && <Botao pequeno variante="secundario" icone={mdiMagnify} onClick={() => setSemente({ texto: v.sugestao_destino!, n: Date.now() })}>Procurar no mapa</Botao>}</Faixa>
            )}
            <div className="acn-vg-campo"><label className="acn-label">Saída (origem) *</label>
              {v.origem
                ? <div className="acn-vg-ponto"><Icone path={mdiMapMarker} size={15} /> <span title={v.origem.texto}>{nomeCurto(v.origem.texto)}</span>
                    <Botao variante="discreto" pequeno onClick={() => set('origem', null)}>trocar</Botao></div>
                : <BuscaDeEndereco rotulo="Buscar o ponto de saída" placeholder="Endereço ou cidade de saída, ex.: Itatiba, SP" onEscolher={(p) => set('origem', p)} />}
            </div>

            <div className="acn-vg-campo"><label className="acn-label">Paradas ({v.paradas.length})</label>
              {v.paradas.map((p: Parada, i: number) => (
                <div key={p.id} className="acn-vg-parada">
                  <span className="acn-vg-n">{i + 1}</span>
                  <span className="acn-vg-parada-nome" title={p.texto}>{nomeCurto(p.texto)}</span>
                  <div className="acn-vg-parada-dias"><CampoNumero rotulo="" valor={p.dias || 0} inteiro sufixo="dia(s) no local" onChange={(n: number) => mudarParada(p.id, 'dias', Math.max(0, n))} /></div>
                  <Botao data-acn-altera variante="discreto" pequeno icone={mdiArrowUp} aria-label={`Subir a parada ${i + 1}`} title="Subir" disabled={i === 0} onClick={() => mover(i, -1)} />
                  <Botao data-acn-altera variante="discreto" pequeno icone={mdiArrowDown} aria-label={`Descer a parada ${i + 1}`} title="Descer" disabled={i === v.paradas.length - 1} onClick={() => mover(i, 1)} />
                  <Botao variante="discreto" pequeno icone={mdiClose} aria-label={`Tirar a parada ${i + 1}`} title="Tirar" onClick={() => set('paradas', v.paradas.filter((x: Parada) => x.id !== p.id))} />
                </div>
              ))}
              <BuscaDeEndereco rotulo="Buscar uma parada" placeholder="Cidade ou endereço da parada, ex.: Campinas, SP" semente={semente} onEscolher={(p) => set('paradas', [...v.paradas, { ...p, dias: 0 }])} />
              <ColarEnderecos onAdicionar={(lista) => setV((x) => ({ ...x, paradas: [...x.paradas, ...lista] }))} />
              <div className="acn-ajuda">"Dias no local" contam o dia da chegada como o dia 1: com 3 dias a equipe chega e trabalha no dia 1, dorme lá duas noites e sai no fim do dia 3.</div>
            </div>

            <div className="acn-vg-opcoes">
              <label className="acn-vg-check"><input type="checkbox" checked={!!v.ida_e_volta} onChange={e => set('ida_e_volta', e.target.checked)} /> Ida e volta (retorna ao ponto de saída)</label>
              <label className="acn-vg-check"><input type="checkbox" checked={!!v.otimizar_ordem} onChange={e => set('otimizar_ordem', e.target.checked)} /> Achar a melhor ordem das paradas</label>
            </div>
            <div className="acn-vg-acoes">
              <Botao variante="primario" icone={mdiRefresh} disabled={calculando || !v.origem || !v.paradas.length} onClick={calcular}>{calculando ? 'Calculando…' : 'Calcular rota'}</Botao>
              {v.rota && <span className="acn-ajuda">Calculada em {new Date(v.rota.calculada_em).toLocaleString('pt-BR')} · {v.rota.provedor}{v.rota.otimizada ? ' · melhor ordem' : ''}</span>}
            </div>
            {erroRota && <Faixa tom="erro">{erroRota}</Faixa>}
            {rotaVelha && !erroRota && <Faixa tom="atencao">O roteiro mudou depois do último cálculo: recalcule a rota para o km, o tempo e os custos valerem.</Faixa>}
            {v.rota && (
              <table className="acn-tabela acn-vg-pernas">
                <thead><tr><th>De</th><th>Para</th><th className="dir">Distância</th><th className="dir">Tempo</th></tr></thead>
                <tbody>
                  {v.rota.pernas.map((p: PernaDaRota, i: number) => (
                    <tr key={i}><td>{nomeCurto(p.de)}</td><td>{nomeCurto(p.para)}</td><td className="dir acn-num">{fmtKm(p.km)}</td><td className="dir acn-num">{fmtHoras(p.horas)}</td></tr>
                  ))}
                  <tr className="total"><td colSpan={2}><strong>Total{v.ida_e_volta ? ' (ida e volta)' : ''}</strong></td><td className="dir acn-num"><strong>{fmtKm(v.rota.km)}</strong></td><td className="dir acn-num"><strong>{fmtHoras(v.rota.horas)}</strong></td></tr>
                </tbody>
              </table>
            )}
          </CartaoVn>
          </fieldset>

          {roteiro && (
            <CartaoVn titulo={<>ROTEIRO DIA A DIA · {roteiro.totalDias} dia(s), {roteiro.noites} noite(s)</>}>
              {!roteiro.completo && <Faixa tom="atencao">A rota guardada não corresponde às paradas da tela: recalcule a rota para o roteiro ficar certo.</Faixa>}
              {rotaVelha && roteiro.completo && <Faixa tom="atencao">O roteiro mudou depois do último cálculo: recalcule a rota para os dias valerem.</Faixa>}
              <div className="acn-vg-dias">
                {roteiro.dias.map((d) => (
                  <div key={d.n} className="acn-vg-dia">
                    <div className="acn-vg-dia-cab">
                      <strong>Dia {d.n}</strong>
                      {d.data && <span>{dataComDiaDaSemana(d.data)}</span>}
                      {d.km > 0 && <span className="acn-num">{fmtKm(d.km)}</span>}
                      {d.minutosDirecao > 0 && <span className="acn-num">{fmtHoras(d.minutosDirecao / 60)} de direção</span>}
                    </div>
                    <ul className="acn-vg-evs">
                      {d.eventos.map((e, i: number) => (
                        <li key={i} className={'acn-vg-ev acn-vg-ev-' + e.tipo}>
                          <span className="acn-vg-ev-hora acn-num">{e.hora || ''}</span>
                          <span>{e.texto}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
              <div className="acn-ajuda">Os horários consideram só o tempo de direção, sem almoço, abastecimento nem descanso. Os dias contam sábado e domingo.</div>
              <div className="acn-vg-acoes"><Botao pequeno icone={mdiContentCopy} onClick={copiarRoteiro}>Copiar roteiro</Botao></div>
            </CartaoVn>
          )}

          <fieldset className="acn-vg-fs" disabled={!pode.base}>
          <CartaoVn titulo="Custos">
            <div className="acn-vg-grade">
              <CampoNumero rotulo="Consumo do veículo" valor={c.consumo_km_l} sufixo="km/l" onChange={(n: number) => setCusto('consumo_km_l', n)} />
              <CampoNumero rotulo="Combustível" valor={c.preco_combustivel} sufixo="R$/l" onChange={(n: number) => setCusto('preco_combustivel', n)} />
              <CampoNumero rotulo="Desgaste do veículo" valor={c.custo_km_desgaste} sufixo="R$/km" ajuda="Pneus, manutenção, depreciação." onChange={(n: number) => setCusto('custo_km_desgaste', n)} />
              <CampoNumero rotulo="Direção por dia" valor={c.horas_por_dia} sufixo="h/dia" ajuda="Define quantos dias de estrada." onChange={(n: number) => setCusto('horas_por_dia', n)} />
              <CampoNumero rotulo="Diária do quarto" valor={c.diaria_quarto} sufixo="R$" onChange={(n: number) => setCusto('diaria_quarto', n)} />
              <CampoNumero rotulo="Quartos" valor={c.quartos} inteiro onChange={(n: number) => setCusto('quartos', n)} />
              <CampoNumero rotulo="Noites de hotel" valor={c.noites} vazioNulo inteiro placeholder={`automático (${r.noitesSugeridas})`} ajuda={`Em branco = automático: dias − 1 (hoje ${r.noitesSugeridas}).`} onChange={(n: number | null) => setCusto('noites', n)} />
              <CampoNumero rotulo="Alimentação" valor={c.alimentacao_pessoa_dia} sufixo="R$/pessoa/dia" onChange={(n: number) => setCusto('alimentacao_pessoa_dia', n)} />
              <CampoNumero rotulo="Valor do km rodado" valor={c.valor_km_rodado} vazioNulo sufixo="R$/km" placeholder={`custo real (${fmtReais(r.custoPorKm)})`} ajuda="O que se cobra ou reembolsa por km. Em branco = o custo real por km." onChange={(n: number | null) => setCusto('valor_km_rodado', n)} />
              <CampoNumero rotulo="Margem sobre o custo" valor={c.margem_pct} sufixo="%" onChange={(n: number) => setCusto('margem_pct', n)} />
            </div>
            <ListaDeLinhas titulo="Pedágios" linhas={c.pedagios} placeholder="Ex.: Rodovia dos Bandeirantes (ida e volta)" ajuda="Lançados à mão: as fontes gratuitas de mapa não informam pedágio." onChange={(l) => setCusto('pedagios', l)} />
            <ListaDeLinhas titulo="Outros custos" linhas={c.outros} placeholder="Ex.: estacionamento, balsa, aluguel de carro" onChange={(l) => setCusto('outros', l)} />
          </CartaoVn>
          </fieldset>

        </div>
    </JanelaVn>,
    document.body,
  );
}

// ── passar a viagem de coluna (pelo quadro, pelo menu ou arrastando) ──────────
/** Passa a viagem para outra coluna: confere o que falta, pede o motivo quando a passagem pede e só grava se ela ainda está na coluna que a pessoa viu. */
async function moverViagem(v: Viagem, m: Movimento, currentUser: UsuarioLogado): Promise<boolean> {
  let travas: string[] = [];
  if (m.para === 'andamento') {   // reserva do veículo para uso interno trava a saída (04/11/2026); a leitura é feita agora, não a da tela
    const rr = await lerReservas(hojeISO());
    if (rr.erro) { mostrarAviso(`Não foi possível conferir as reservas do veículo (${rr.erro}); "${v.titulo}" não saiu.`); return false; }
    travas = travaPorReserva(v, rr.lista, hojeISO());
  }
  const falta = faltaParaMover(v, m.para, travas);
  if (falta.length) { mostrarAviso(`Não foi possível mandar "${v.titulo}" para "${rotuloDoStatus(m.para)}": falta ${falta.join(', ')}. Abra a viagem para completar.`); return false; }
  let motivo: string | null = null;
  if (m.pedeMotivo) {
    const t = await pedirTexto(`${m.rotulo} — "${v.titulo}": qual o motivo? (obrigatório)`);
    if (t === null) return false;
    if (!t.trim()) { mostrarAviso('Não foi possível passar a viagem: o motivo é obrigatório.'); return false; }
    motivo = t.trim();
  }
  const agora = new Date().toISOString();
  const por = currentUser?.nome || currentUser?.email || null;
  const p = patchDoMovimento(v, m, por, motivo, agora);
  const { data, error } = await supabase.from('viagens').update({ ...p, atualizado_em: agora, atualizado_por_nome: por }).eq('id', v.id).eq('status', v.status).select('id');
  if (error || !data?.length) { mostrarAviso('Não foi possível passar a viagem: ' + (error?.message || 'ela já mudou de coluna; atualize a tela')); return false; }
  logChange({ module: 'viagens', entityType: 'viagens', entityId: v.id, changeType: 'UPDATE', oldRow: { status: v.status }, newRow: { status: p.status, motivo }, user: currentUser });
  mostrarAviso(`"${v.titulo}" agora está em ${rotuloDoStatus(m.para)}.`, 'ok');
  return true;
}

/** As visões que não usam o filtro de data de saída nem a busca (09/12/2026: o Simulador não lista viagens). */
const VISOES_SEM_FILTRO = ['custos', 'agenda', 'simulador'];
const VISOES = [{ id: 'quadro', rotulo: 'Quadro' }, { id: 'lista', rotulo: 'Lista' }, { id: 'tabela', rotulo: 'Tabela' }, { id: 'agenda', rotulo: 'Agenda' }, { id: 'custos', rotulo: 'Custos' }, { id: 'simulador', rotulo: 'Simulador' }];

export default function ViagensTab({ currentUser }: { currentUser: UsuarioLogado }) {
  const [lista, setLista] = useState<Viagem[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  // 09/12/2026: quem faz orçamento no Comercial, CRM ou Licitações sem ter a aba Viagens vê só o Simulador (a tela nem lê as viagens)
  const soSimulador = soSimuladorDeViagens(currentUser);
  const [visaoDoEndereco, setVisao, corrigirVisao] = useAbaNoEndereco({ tela: 'viagens', permitida: (a: string) => !soSimulador || a === 'simulador' });   // Quadro, Lista, Tabela, Agenda, Custos e Simulador: #/viagens/lista…
  const visao = soSimulador ? 'simulador' : visaoDoEndereco;
  useEffect(() => { if (soSimulador && visaoDoEndereco !== 'simulador') corrigirVisao('simulador'); }, [soSimulador, visaoDoEndereco]);
  const [busca, setBusca] = useState('');
  const [saida, setSaida] = useFiltroNoEndereco({ tela: 'viagens', chave: 'saida', padrao: 'todas', validar: v => FILTROS_DE_SAIDA.some(f => f.id === v) });   // `#/viagens/lista?saida=semana`: vale em qualquer visão (passa de Quadro a Lista sem perder)
  const [editando, setEditando] = useState<ViagemNaJanela | null>(null);
  const [frotaAberta, setFrotaAberta] = useState(false);   // o cadastro de frota (fatia 2, 04/11/2026)
  const [escolhida, setEscolhida] = useState<string | null>(null);   // a viagem ao lado da Lista
  const celular = useCelular();
  const [reservasDoCarro, setReservasDoCarro] = useState<Reserva[]>([]);   // reservas de veículo para uso interno (04/11/2026): entram no selo "Falta para sair" e na Agenda
  const [erroReservasDoCarro, setErroReservasDoCarro] = useState('');
  const hoje = hojeISO();
  const emAcao = React.useRef(false);

  const carregar = useCallback(async () => {
    if (soSimulador) { setCarregando(false); return; }
    setCarregando(true);
    const { data, error } = await supabase.from('viagens').select('*').order('data_saida', { ascending: true, nullsFirst: false }).order('criado_em', { ascending: false });
    if (error) { setErro(error.message); setCarregando(false); return; }   // a lista que já estava na tela fica; a faixa diz o motivo
    setErro(''); setLista(data || []); setCarregando(false);
  }, []);
  useEffect(() => { carregar(); }, [carregar]);
  // 26/11/2026 (Fase 5): a viagem aberta pelo endereço (`ViagemDoEndereco`) por cima desta tela e salva avisa aqui, para a lista não mostrar a viagem de antes
  useEffect(() => { window.addEventListener('acn:viagens-mudaram', carregar); return () => window.removeEventListener('acn:viagens-mudaram', carregar); }, [carregar]);
  const carregarReservas = useCallback(async () => { if (soSimulador) return; const r = await lerReservas(hojeISO()); setReservasDoCarro(r.lista as Reserva[]); setErroReservasDoCarro(r.erro); }, []);
  useEffect(() => { carregarReservas(); }, [carregarReservas]);

  // Menções (o aviso de que a viagem espera aprovação), o card do CRM e a licitação abrem a viagem por aqui (04/11/2026): o recado fica em window.__acnDeepLink e o evento cobre a tela já aberta
  useEffect(() => {
    const abrir = async () => {
      const pend = window.__acnDeepLink;
      // 03/12/2026 (aba Campo do Telecom): "Criar viagem" chega com o título e as ligações (OPs e OS marcadas) em `viagemNova`; só abre a Nova viagem preenchida, nada é gravado até a pessoa salvar
      if (pend?.viagemNova) {
        const n = pend.viagemNova;
        window.__acnDeepLink = null;
        const ligacoes: Livre[] = (Array.isArray(n.vinculos) ? n.vinculos : []).filter((x: Livre) => x && ['op', 'os'].includes(x.tipo) && x.id);
        // 03/12/2026: a marca do Telecom vai junto (a visita avulsa chega só com ela, sem ligações)
        setEditando({ ...viagemVazia(), titulo: String(n.titulo || ''), vinculos: ligacoes, vinculo: textoDosVinculos(ligacoes), atendimento_setor: n.atendimento_setor === 'Telecom' ? 'Telecom' : null });
        mostrarAviso(ligacoes.length ? 'Nova viagem aberta com as OPs e OS do Telecom que você marcou: confira o roteiro e a data de saída e salve para criar a viagem.' : 'Nova visita avulsa do Telecom aberta: dê um título, informe o destino e a data de saída e salve para criar a viagem.', 'info');
        return;
      }
      if (!pend || pend.contexto !== 'viagem') return;
      window.__acnDeepLink = null;
      const { data, error } = await supabase.from('viagens').select('*').eq('id', pend.contextoId).maybeSingle();
      if (data) setEditando(data); else mostrarAviso('Não foi possível abrir a viagem: ' + (error?.message || 'ela não foi encontrada (pode ter sido apagada).'));
    };
    abrir();
    window.addEventListener('acn:abrir-registro', abrir);
    return () => window.removeEventListener('acn:abrir-registro', abrir);
  }, []);

  const daBusca = useMemo(() => lista.filter(v => combinaBusca(textoParaBusca(v), busca)), [lista, busca]);
  const visiveis = daBusca.filter(v => passaNaSaida(v, saida, hoje));

  // duplicar (04/11/2026): abre uma Nova viagem já com o roteiro e os custos da escolhida; nada é gravado até a pessoa salvar
  // 09/12/2026: "Criar a viagem a partir desta simulação" abre a Nova viagem com o roteiro, a rota e os custos do Simulador; nada é gravado até a pessoa salvar
  const criarDaSimulacao = (dados: Partial<ViagemNaJanela>) => { setEditando({ ...viagemVazia(), ...dados }); mostrarAviso('Nova viagem aberta com a simulação: confira o título e a data de saída e salve para criar a viagem.', 'info'); };
  const duplicar = (v: Viagem) => { setEditando({ ...viagemVazia(), ...dadosDaCopia(v) }); mostrarAviso('Cópia aberta: confira a data de saída e salve para criar a viagem.', 'info'); };
  const mover = async (v: Viagem, m: Movimento) => {
    if (emAcao.current) return;
    emAcao.current = true;
    try { if (await moverViagem(v, m, currentUser)) await carregar(); } finally { emAcao.current = false; }
  };
  const soltar = (id: string, coluna: StatusViagem) => {
    const v = lista.find(x => x.id === id);
    if (!v) return;
    const { movimento, porque } = movimentoParaAColuna(v, coluna, currentUser);
    if (movimento) mover(v, movimento);
    else if (porque) mostrarAviso(porque, 'atencao');
  };
  const imprimirFicha = async (v: Viagem) => { const aviso = await imprimirFichaDaViagem(v); if (aviso) mostrarAviso(aviso, 'atencao'); };

  const comFiltro = !VISOES_SEM_FILTRO.includes(visao);
  const naoLida = (carregando || !!erro) && !lista.length;
  const vazio = visao === 'simulador' ? null : carregando && !lista.length ? 'Carregando viagens…' : naoLida ? visao === 'agenda' ? null : 'Não foi possível ler: veja o aviso no alto.'
    : !comFiltro ? null : !lista.length ? 'Nenhuma viagem ainda. Use "Nova viagem" para montar o roteiro e o orçamento.' : !visiveis.length ? 'Nenhuma viagem com essa busca ou filtro.' : null;
  const acoes: AcoesDaViagem = { currentUser, hoje, reservas: reservasDoCarro, aoAbrir: setEditando, aoMover: mover, aoDuplicar: duplicar, aoImprimirFicha: imprimirFicha };
  const semLinhas = !!vazio && (naoLida || (visao === 'lista' ? !lista.length : visao !== 'quadro'));   // sem resultado, as seis colunas do quadro e a viagem aberta ao lado da Lista continuam
  const cheia = !semLinhas && (visao === 'lista' || (visao === 'quadro' && !celular));   // a lista e as colunas rolam por dentro; o resto rola a página

  return (
    <>
      <TelaVn className="acn-vgn" rola={!cheia} barra={<>
        {soSimulador ? <div className="acn-pcp-topo"><BarraVn><span className="acn-ajuda">Simulador: estime o orçamento de uma viagem sem criar a viagem</span></BarraVn></div> : <div className="acn-pcp-topo" data-aberta={visao === 'lista' && !semLinhas && escolhida ? '' : undefined}>
          <BarraVn direita={<>
            <VisaoVn ativo={visao} onChange={setVisao} rotulo="Forma de ver" itens={VISOES} />
            {permissoesDaViagem(currentUser).base && <>
              <Botao icone={mdiCarOutline} onClick={() => setFrotaAberta(true)}>Frota</Botao>
              <Botao variante="primario" icone={mdiPlus} onClick={() => setEditando(viagemVazia())}>Nova viagem</Botao>
            </>}
          </>}>
            {comFiltro && <BuscaVn valor={busca} onChange={setBusca} dica="Buscar título, cidade, OP/PV ou quem criou" aria-label="Buscar viagem" />}
            {comFiltro && <Chips ativo={saida} onChange={setSaida} rotulo="Data de saída" itens={FILTROS_DE_SAIDA.map(f => ({ ...f, contagem: daBusca.filter(v => passaNaSaida(v, f.id, hoje)).length }))} />}
          </BarraVn>
        </div>}
        {(erro || (comFiltro && erroReservasDoCarro)) && (
          <div className="acn-pcp-faixas">
            {erro && <Faixa tom="erro" acao={<Botao pequeno onClick={carregar}>Tentar de novo</Botao>}>Não foi possível ler as viagens ({erro}).</Faixa>}
            {comFiltro && erroReservasDoCarro && <Faixa tom="erro" acao={<Botao pequeno onClick={carregarReservas}>Tentar de novo</Botao>}>Não foi possível ler as reservas de veículo ({erroReservasDoCarro}): "Falta para sair" não conta o carro reservado para uso interno.</Faixa>}
          </div>
        )}
      </>}>
        {vazio && (visao !== 'lista' || semLinhas) && <div className="acn-empty">{vazio}</div>}
        {visao === 'simulador' ? <SimuladorDeViagem currentUser={currentUser} aoCriarViagem={criarDaSimulacao} />
          : semLinhas ? null
          : visao === 'custos' ? <RelatorioDeCustos viagens={lista} aoAbrir={setEditando} />
          : visao === 'agenda' ? <AgendaDasViagens viagens={lista} aoAbrir={setEditando} reservas={reservasDoCarro} erroReservas={erroReservasDoCarro} aoMudarReservas={carregarReservas} currentUser={currentUser} />
          : visao === 'tabela' ? <TabelaDeViagens viagens={visiveis} {...acoes} />
          : visao === 'lista' ? <ListaDeViagens aviso={vazio} viagens={visiveis} todas={lista} procurando={!!busca.trim()} relendo={carregando} erro={!!erro} escolhida={escolhida} aoEscolher={setEscolhida} {...acoes} />
          : <QuadroDeViagens viagens={visiveis} aoSoltar={soltar} {...acoes} />}
      </TelaVn>
      {frotaAberta && <FrotaModal currentUser={currentUser} aoFechar={() => setFrotaAberta(false)} aoMudar={() => {}} />}
      {editando && <EditorDeViagem key={editando.id || 'nova'} inicial={editando} currentUser={currentUser} aoFechar={() => setEditando(null)} aoSalvar={() => { setEditando(null); carregar(); }} />}
    </>
  );
}
