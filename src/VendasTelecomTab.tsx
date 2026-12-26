// ─────────────────────────────────────────────────────────────────────────────
// VendasTelecomTab — a aba "Vendas" do Telecom (pedido do usuário em 03/11/2026, Fatia 1)
//
// Comercial enxuto para o operador de vendas do Telecom (setor privado: shoppings, condomínios etc.). Trabalha nos MESMOS cards do CRM, marcados com
// `setor_venda = 'telecom'` (regras em VendasTelecom.ts); o Comercial vê os mesmos cards no CRM. O operador: lança o contato, anota o andamento,
// envia a proposta (com o PV, como no CRM), registra perda ou desistência, FECHA O PEDIDO (empresa que fatura) e LANÇA A OP pela janela Nova OP já preenchida
// (rádio em envio de material, que cai na Separação e envio do Telecom; Fatia 2, 03/11/2026). O faturamento segue no Fiscal; a cotação é a Formação de Preços aberta do card (04/11/2026) e o acompanhamento (retornos de hoje, parados, perdas e @menção no andamento) é a Fatia 3 (04/11/2026).
// ─────────────────────────────────────────────────────────────────────────────
// 25/12/2026 (etapa 6 do visual novo): Quadro (a de partida), Lista com o contato ao lado, Tabela (todas as colunas) e Perdas olham a mesma leitura; as janelas estão em VendasTelecomJanelas.tsx.
import { explicarErroDoBanco } from './ErroDoBanco';
import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { bancoCrm as supabase } from './banco';
import { useAbaNoEndereco } from './AbaNoEndereco';   // 26/11/2026 (Fase 5, parte 2): a visão tem endereço (#/<tela>/<visão>)
import { lerPaginado } from './LerPaginado';
import { logChange } from './AuditSystem';
import { mostrarAviso, confirmar } from './Feedback';
import NovaOpOsModal from './NovaOpOsModal';
import { Botao, Chips, Faixa, Selo, MenuAcoes, hojeISO, diaBR } from './Interface';
import { AcoesVn, BarraVn, BuscaVn, DadosVn, FaixaVn, ParteVn, SeloVn, TituloVn, VisaoVn } from './VisualNovo';
import { ItemVn, ListaDetalhe } from './VisualNovoLista';
import { CartaoDoQuadroVn, ColunaVn, QuadroVn } from './VisualNovoQuadro';
import { combinaBusca } from './SearchUtils';
import { conferirContatoDoCard, mensagemContatoDoCard } from './ContatoObrigatorio';
import { mdiPlus, mdiSendOutline, mdiOpenInNew, mdiRefresh, mdiUndoVariant, mdiCloseCircleOutline, mdiAccountOffOutline, mdiCheckCircleOutline, mdiClipboardTextOutline, mdiCurrencyUsd, mdiPencilOutline } from '@mdi/js';
import {
  COLUNAS_VENDAS, TEMPERATURAS, colunaDoTipo, ehEncerrado, movimentosDoTipo, contatoAtrasado, PADROES_DA_OP_TELECOM,
  FOCOS, passaNoFoco, cardParado, diasSemMovimento, resumoDasPerdas, motivoDoEncerramento, type ColunaVendas,
} from './VendasTelecom';
import type { UsuarioLogado } from './UsuarioLogado';
import type { Livre } from './LivreTipos';
import { retirarPedidos } from './CancelamentoVendaDados';
import type { CardCrm } from './CrmTipos';
import { AndamentoDoContato, JanelaDaCotacao, JanelaDeEncerramento, JanelaDoContato, JanelaEnvioDaProposta, JanelaPedidoFechado, useHistoricoDoContato, type EstagioDaVenda } from './VendasTelecomJanelas';

const reais = (v: unknown) => v == null || v === '' ? '' : Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const agoraISO = () => new Date().toISOString();

export default function VendasTelecomTab({ currentUser }: { currentUser: UsuarioLogado }) {
  const [estagios, setEstagios] = useState<EstagioDaVenda[]>([]);
  const [cards, setCards] = useState<CardCrm[]>([]);
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(true);
  const [visao, setVisao] = useAbaNoEndereco({ tela: 'telecom', nivel: 1, pai: 'vendas' });   // Quadro, Lista, Tabela e Perdas: #/telecom/vendas/lista (este componente só existe com a aba Vendas aberta)
  const [busca, setBusca] = useState('');
  const [foco, setFoco] = useState('todos');          // Fatia 3: todos, retornos de hoje, contato atrasado ou parados
  const [periodoPerdas, setPeriodoPerdas] = useState('90');
  const [escolhido, setEscolhido] = useState<string | null>(null);   // o contato aberto ao lado da lista
  const [janela, setJanela] = useState<{ card: CardCrm | null } | null>(null);      // { card } — card null = contato novo
  const [enviar, setEnviar] = useState<CardCrm | null>(null);      // card que vai receber a proposta
  const [encerrar, setEncerrar] = useState<{ card: CardCrm; tipo: 'perda' | 'desistencia' } | null>(null);  // { card, tipo: 'perda' | 'desistencia' }
  const [fechar, setFechar] = useState<CardCrm | null>(null);      // card que vai a Pedido fechado
  const [novaOp, setNovaOp] = useState<CardCrm | null>(null);      // card para o qual se lança a OP (a janela Nova OP já preenchida)
  const [opsPorCard, setOpsPorCard] = useState<Record<string, string[]>>({});
  const [cotar, setCotar] = useState<CardCrm | null>(null);      // card cuja cotação (Formação de Preços) está aberta
  const [cotacoesPorCard, setCotacoesPorCard] = useState<Record<string, number>>({});   // quantas formações cada card já tem (leitura que falha: sem selo, nunca "zero" afirmado)
  const [opsLidas, setOpsLidas] = useState(false);       // false = não deu para ler as OPs dos cards: não se afirma que "não tem OP"
  const hoje = hojeISO();

  // uma ação por vez nos botões que gravam (o clique duplo gravava duas vezes)
  const emAcao = useRef(new Set<string>());
  const umaVez = <A extends unknown[], R>(chave: string, fn: (...a: A) => Promise<R>) => async (...args: A) => {
    if (emAcao.current.has(chave)) return undefined;
    emAcao.current.add(chave);
    try { return await fn(...args); } finally { emAcao.current.delete(chave); }
  };

  const carregar = useCallback(async (silencioso = false) => {
    if (!silencioso) setCarregando(true);
    try {
      const { data: est, error: errEst } = await supabase.from('crm_estagios_funil').select('id,nome,tipo,ordem').eq('funil', 'venda_direta').order('ordem');
      if (errEst) throw errEst;
      const lista = await lerPaginado(() => supabase.from('crm_oportunidades').select('*').eq('funil', 'venda_direta').eq('setor_venda', 'telecom')
        .order('criado_em', { ascending: false }).order('id'));
      setEstagios(est || []); setCards(lista); setErro('');
      // as OPs que cada card já gerou (o elo é `oples.crm_oportunidade_id`); em blocos, porque o filtro vai na URL
      const porCard: Record<string, string[]> = {};
      let lidas = true;
      const ids = lista.map(c => c.id);
      for (let i = 0; i < ids.length && lidas; i += 100) {
        const { data: ops, error: errOps } = await supabase.from('oples').select('opl,crm_oportunidade_id').in('crm_oportunidade_id', ids.slice(i, i + 100)).order('opl');
        if (errOps) { lidas = false; break; }
        (ops || []).forEach((o: Livre) => { (porCard[o.crm_oportunidade_id] = porCard[o.crm_oportunidade_id] || []).push(o.opl); });
      }
      if (lidas) setOpsPorCard(porCard);
      setOpsLidas(lidas);
      // as formações de preço de cada card (pela tabela de vínculos, que todos leem: conta também a de outro setor; cada versão é uma linha)
      const cots: Record<string, number> = {};
      let cotsLidas = true;
      for (let i = 0; i < ids.length && cotsLidas; i += 100) {
        const { data: fp, error: errFp } = await supabase.from('cotacoes_precos_vinculos').select('cotacao_id,processo_id').eq('tipo', 'crm').in('processo_id', ids.slice(i, i + 100));
        if (errFp) { cotsLidas = false; break; }
        (fp || []).forEach(x => { cots[x.processo_id] = (cots[x.processo_id] || 0) + 1; });
      }
      if (cotsLidas) setCotacoesPorCard(cots);
    } catch (e: any) { // any-ok: erro qualquer, só se lê a mensagem
      // a lista que já estava na tela fica; a faixa diz o motivo (leitura recusada nunca vira "nenhum contato")
      setErro(e ? explicarErroDoBanco(e) : 'erro desconhecido');
    }
    setCarregando(false);
  }, []);

  useEffect(() => {
    carregar();
    // 26/11/2026 (alívio de CPU do Supabase, F0.4 do plano de migração): saiu a assinatura de tempo real desta tabela, que não está na publicação do banco (o aviso nunca chegava; só ocupava o tempo real).
  }, [carregar]);

  const estagioPorId = useMemo(() => new Map(estagios.map(e => [e.id, e])), [estagios]);
  const tipoDe = (c: CardCrm) => estagioPorId.get(c.estagio_id!)?.tipo;
  const estagioDoTipo = (tipo: string) => estagios.find(e => e.tipo === tipo);
  const buscados = useMemo(() => cards.filter(c => combinaBusca([c.titulo, c.orgao, c.nome_contato, c.objeto_principal, c.numero_pv], busca)), [cards, busca]);
  const visiveis = useMemo(() => buscados.filter(c => passaNoFoco(foco, c, hoje, tipoDe(c))), [buscados, foco, hoje, estagios]);
  const doTipoColuna = (col: ColunaVendas) => visiveis.filter(c => col.tipos.includes(String(tipoDe(c) || '')) || (col.id === 'lead' && !estagioPorId.has(c.estagio_id!)));
  const emAndamento = cards.filter(c => ['estimativa', 'lead', 'enviado', 'aguardando_empenho'].includes(String(tipoDe(c) || ''))).length;
  const atrasados = cards.filter(c => contatoAtrasado(c, hoje, tipoDe(c))).length;
  const contagemDoFoco = (id: string) => cards.filter(c => passaNoFoco(id, c, hoje, tipoDe(c))).length;
  const perdas = useMemo(() => resumoDasPerdas(buscados, tipoDe, hoje, Number(periodoPerdas)), [buscados, periodoPerdas, hoje, estagios]);

  const podeCrm = (currentUser?.abas_permitidas || []).includes('crm');
  const abrirNoCrm = (c: CardCrm) => {
    if (!podeCrm) { mostrarAviso('Você não tem a aba CRM liberada. Peça ao Comercial para abrir este card por lá.', 'atencao'); return; }
    (window as Livre).__acnDeepLink = { contexto: 'crm', contextoId: c.id };
    window.dispatchEvent(new CustomEvent('acn:ir-para-aba', { detail: { aba: 'crm' } }));
  };

  // ── enviar a proposta: a mesma exigência do CRM (PV de 4 dígitos, temperatura e dia do próximo contato) ──
  const comecarEnvio = (c: CardCrm) => {
    const contato = conferirContatoDoCard(c);
    if (!contato.ok) { mostrarAviso(mensagemContatoDoCard(contato, true) + '\nO contato foi aberto para você preencher.', 'atencao'); setJanela({ card: c }); return; }
    setEnviar(c);
  };

  const reativar = umaVez('reativar', async (c: CardCrm) => {
    const lead = estagioDoTipo('lead'); if (!lead) { mostrarAviso('Não encontrei a etapa Lead do funil. Tente atualizar a tela.', 'erro'); return; }
    const { data, error } = await supabase.from('crm_oportunidades').update({ estagio_id: lead.id, motivo_desistencia: null, atualizado_em: agoraISO() })
      .eq('id', c.id).eq('estagio_id', c.estagio_id!).select('id');
    if (error || !data?.length) { mostrarAviso('Não foi possível reativar o contato: ' + (error ? explicarErroDoBanco(error) : 'ele mudou de etapa enquanto você olhava; atualize a tela.'), 'erro'); await carregar(true); return; }
    logChange({ module: 'crm', entityType: 'crm_oportunidades', entityId: c.id, changeType: 'UPDATE', oldRow: { estagio: 'Desistência' }, newRow: { estagio: 'Lead' }, user: currentUser });
    const aviso = await retirarPedidos(c, currentUser);   // o cliente voltou: o pedido de cancelamento sai
    if (aviso) mostrarAviso(aviso, 'atencao');
    await carregar(true);
  });

  // lançar a OP: abre a Nova OP com o card, o PV e os itens da formação já preenchidos e o tipo/fluxo do Telecom (rádio em envio de material)
  const lancarOp = async (c: CardCrm) => {
    const jaTem = opsPorCard[c.id] || [];
    if (!opsLidas) { if (!await confirmar('Não consegui conferir se este contato já tem OP.\n\nLançar uma OP assim mesmo?')) return; }
    else if (jaTem.length && !await confirmar(`Este contato já tem ${jaTem.length === 1 ? 'a OP ' + jaTem[0] : 'as OPs ' + jaTem.join(', ')}.\n\nLançar mais uma OP para o mesmo contato?`)) return;
    setNovaOp(c);
  };

  const itensDoMenu = (c: CardCrm) => {
    const mov = movimentosDoTipo(tipoDe(c));
    return [
      { rotulo: 'Abrir e anotar', onClick: () => setJanela({ card: c }) },
      { rotulo: (cotacoesPorCard[c.id] || 0) ? 'Cotação (Formação de Preços)' : 'Fazer a cotação', icone: mdiCurrencyUsd, onClick: () => setCotar(c), oculto: !mov.includes('cotar') },
      { rotulo: 'Enviar proposta', icone: mdiSendOutline, onClick: () => comecarEnvio(c), oculto: !mov.includes('enviar_proposta') },
      { rotulo: 'Pedido fechado', icone: mdiCheckCircleOutline, onClick: () => setFechar(c), oculto: !mov.includes('pedido_fechado') },
      { rotulo: (opsPorCard[c.id] || []).length ? 'Lançar outra OP' : 'Lançar OP', icone: mdiClipboardTextOutline, onClick: () => lancarOp(c), oculto: !mov.includes('lancar_op') },
      { rotulo: 'Reativar contato', icone: mdiUndoVariant, onClick: () => reativar(c), oculto: !mov.includes('reativar') },
      { rotulo: 'Abrir no CRM', icone: mdiOpenInNew, onClick: () => abrirNoCrm(c) },
      { rotulo: 'Registrar perda', icone: mdiCloseCircleOutline, perigo: true, onClick: () => setEncerrar({ card: c, tipo: 'perda' }), oculto: !mov.includes('perda'), grupo: 'Encerrar' },
      { rotulo: 'O cliente desistiu', icone: mdiAccountOffOutline, perigo: true, onClick: () => setEncerrar({ card: c, tipo: 'desistencia' }), oculto: !mov.includes('desistencia'), grupo: 'Encerrar' },
    ];
  };

  /** o próximo passo do contato, o mesmo do menu; vira o botão principal do detalhe */
  const proximoPasso = (c: CardCrm) => {
    const mov = movimentosDoTipo(tipoDe(c));
    if (mov.includes('enviar_proposta')) return { rotulo: 'Enviar proposta', icone: mdiSendOutline, agir: () => comecarEnvio(c) };
    if (mov.includes('pedido_fechado')) return { rotulo: 'Pedido fechado', icone: mdiCheckCircleOutline, agir: () => setFechar(c) };
    if (mov.includes('lancar_op') && opsLidas && !(opsPorCard[c.id] || []).length) return { rotulo: 'Lançar OP', icone: mdiClipboardTextOutline, agir: () => { void lancarOp(c); } };
    if (mov.includes('reativar')) return { rotulo: 'Reativar contato', icone: mdiUndoVariant, agir: () => { void reativar(c); } };
    return null;
  };

  /** os selos do contato, iguais no cartão, na lista e no detalhe */
  const selosDoContato = (c: CardCrm) => {
    const tipo = tipoDe(c), ops = opsPorCard[c.id] || [], cots = cotacoesPorCard[c.id] || 0;
    return (
      <>
        {c.numero_pv && <Selo familia="neutro" ponto={false}>PV {c.numero_pv}</Selo>}
        {cots > 0 && !ehEncerrado(tipo) && <Selo familia="info" ponto={false} title="Este contato já tem formação de preços: clique para abrir a cotação" onClick={e => { e.stopPropagation(); setCotar(c); }}>Cotação{cots > 1 ? ` (${cots} versões)` : ''}</Selo>}
        {ops.map(o => <Selo key={o} familia="ok" ponto={false} title="OP lançada a partir deste contato">OP {o}</Selo>)}
        {String(tipo) === 'ganho' && opsLidas && !ops.length && <Selo familia="erro" ponto={false} title="O pedido está fechado, mas nenhuma OP foi lançada ainda: use Lançar OP no menu">Sem OP</Selo>}
        {cardParado(c, hoje, tipo) && <Selo familia="erro" ponto={false} title="Ninguém mexeu neste contato e não há retorno marcado: ligue para o cliente ou registre a perda">Parado há {diasSemMovimento(c, hoje)} dias</Selo>}
        {c.temperatura && <Selo familia={c.temperatura === 'morno' || c.temperatura === 'quente' ? 'atencao' : 'info'} ponto={false} title="Temperatura do lead">{TEMPERATURAS.find(t => t.id === c.temperatura)?.rotulo || c.temperatura}</Selo>}
        {String(tipo) === 'desistencia' && <Selo familia="neutro" ponto={false}>Desistiu</Selo>}
      </>
    );
  };
  const textoDoProximo = (c: CardCrm) => c.prox_contato ? `${contatoAtrasado(c, hoje, tipoDe(c)) ? 'Contato atrasado: ' : 'Próximo contato: '}${diaBR(c.prox_contato)}${c.hora_prox_contato ? ' às ' + String(c.hora_prox_contato).slice(0, 5) : ''}` : '';

  // função, não componente: declarado aqui dentro, um componente era recriado a cada atualização e fechava o menu aberto
  const cartao = (c: CardCrm) => {
    const atrasado = contatoAtrasado(c, hoje, tipoDe(c)), alerta = atrasado || cardParado(c, hoje, tipoDe(c));
    return (
      <CartaoDoQuadroVn key={c.id} className="acn-vtel-kc" data-teste="vtel-card" codigo={c.orgao || '—'} tom={alerta ? 'ruim' : 'neutro'} titulo={c.titulo} sub={c.nome_contato || undefined}
        selo={selosDoContato(c)} canto={<MenuAcoes itens={itensDoMenu(c)} />} onAbrir={() => setJanela({ card: c })}>
        {c.valor_registrado != null && <strong className="acn-vtel-valor acn-num">{reais(c.valor_registrado)}</strong>}
        {c.prox_contato && <div className={'acn-vtel-card-prox' + (atrasado ? ' atrasado' : '')}>{textoDoProximo(c)}</div>}
      </CartaoDoQuadroVn>
    );
  };
  const seloDaEtapa = (c: CardCrm) => { const tipo = tipoDe(c), col = colunaDoTipo(tipo); return <Selo familia={col.familia} ponto={false}>{String(tipo) === 'desistencia' ? 'Desistiu' : col.rotulo}</Selo>; };

  const detalhe = (escolhidoNaLista: CardCrm) => {
    // o filtro ou a busca podem esconder o contato aberto: vale sempre a última leitura dele, nunca a cópia de quando ele estava na lista
    const c = cards.find(x => x.id === escolhidoNaLista.id) ?? escolhidoNaLista;
    const passo = proximoPasso(c), tipo = tipoDe(c), atrasado = contatoAtrasado(c, hoje, tipo);
    return (
      <div data-teste="vtel-detalhe">
        <TituloVn selos={seloDaEtapa(c)} sub={c.titulo}>{c.orgao || '—'}</TituloVn>
        <div className="acn-vtel-selos">{selosDoContato(c)}</div>
        {atrasado && <FaixaVn tom="ruim" titulo={textoDoProximo(c)}>Fale com o cliente e marque o próximo contato em "Abrir e anotar".</FaixaVn>}
        {ehEncerrado(tipo) && <FaixaVn tom="info" titulo={String(tipo) === 'desistencia' ? 'O cliente desistiu.' : 'Venda perdida.'}>{motivoDoEncerramento(c, tipo) || 'Sem motivo informado'}</FaixaVn>}
        <AcoesVn fim={<MenuAcoes itens={itensDoMenu(c)} />}>
          {passo && <Botao variante="primario" icone={passo.icone} onClick={passo.agir}>{passo.rotulo}</Botao>}
          <Botao variante="secundario" icone={mdiPencilOutline} onClick={() => setJanela({ card: c })}>Abrir e anotar</Botao>
        </AcoesVn>
        <DadosVn dados={[
          { rotulo: 'Valor estimado', valor: reais(c.valor_registrado) || '—' },
          { rotulo: 'Próximo contato', valor: c.prox_contato ? diaBR(c.prox_contato) + (c.hora_prox_contato ? ' às ' + String(c.hora_prox_contato).slice(0, 5) : '') : 'não marcado', tom: atrasado ? 'ruim' : undefined },
          { rotulo: 'Contato', valor: <>{c.nome_contato || '—'}{c.contato && <><br /><a href={`tel:${String(c.contato).replace(/[^\d+]/g, '')}`}>{c.contato}</a></>}{c.contato_email && <><br /><a href={`mailto:${c.contato_email}`}>{c.contato_email}</a></>}</> },
          { rotulo: 'Responsável', valor: c.responsavel_nome || '—' },
        ]} />
        <ParteVn titulo="O que o cliente precisa"><p className="acn-vtel-precisa">{c.objeto_principal || 'Nenhum item anotado.'}</p></ParteVn>
        <ParteVn titulo="Andamento"><AndamentoLido card={c} /></ParteVn>
      </div>
    );
  };

  const semLinhas = carregando ? 'Carregando…' : erro && !cards.length ? 'Não foi possível ler: veja o aviso no alto.' : `Nenhum contato${busca ? ' com essa busca' : ''}${foco !== 'todos' ? ' neste filtro' : ''}.`;
  const vazia = !carregando && !erro && cards.length === 0;
  return (
    <div className="acn-vtel" data-teste="vendas-telecom" data-visao={visao}>
      <div className="acn-vtel-alto" data-aberta={visao === 'lista' && escolhido ? '' : undefined}>
        <BarraVn direita={<>
          <VisaoVn ativo={visao} onChange={setVisao} rotulo="Forma de ver" itens={[{ id: 'quadro', rotulo: 'Quadro' }, { id: 'lista', rotulo: 'Lista' }, { id: 'tabela', rotulo: 'Tabela' }, { id: 'perdas', rotulo: 'Perdas' }]} />
          <Botao icone={mdiRefresh} onClick={() => carregar()} title="Ler de novo do banco">Atualizar</Botao>
          <Botao variante="primario" icone={mdiPlus} onClick={() => setJanela({ card: null })}>Novo contato</Botao>
        </>}>
          <BuscaVn valor={busca} onChange={setBusca} dica="Buscar cliente, assunto ou contato" />
          {visao !== 'perdas' && <Chips className="acn-vtel-focos" ativo={foco} onChange={setFoco} rotulo="Acompanhar" itens={FOCOS.map(f => ({ id: f.id, rotulo: f.id === 'todos' ? f.rotulo : `${f.rotulo} (${contagemDoFoco(f.id)})` }))} />}
          <span className="acn-ajuda acn-vtel-resumo">{carregando ? 'Carregando…' : `${emAndamento} contato(s) em andamento${atrasados ? ` · ${atrasados} com o contato atrasado` : ''}${contagemDoFoco('parados') ? ` · ${contagemDoFoco('parados')} parado(s)` : ''}`}</span>
        </BarraVn>
        {erro && <Faixa tom="erro" acao={<Botao pequeno onClick={() => carregar()}>Tentar de novo</Botao>}>Não consegui ler os contatos ({erro}). {cards.length ? 'A lista abaixo é a da última leitura.' : ''}</Faixa>}
        {vazia && <div className="acn-vtel-vazio">Nenhum contato ainda. Use <strong>Novo contato</strong> para lançar o primeiro cliente do setor privado.</div>}
      </div>

      {visao === 'perdas' ? (
        <div className="acn-vtel-rola"><RelatorioDePerdas resumo={perdas} periodo={periodoPerdas} onPeriodo={setPeriodoPerdas} onAbrir={(c: CardCrm) => setJanela({ card: c })} /></div>
      ) : visao === 'quadro' ? (
        <QuadroVn rotulo="Contatos por etapa">
          {COLUNAS_VENDAS.map(col => {
            const lista = doTipoColuna(col);
            return (
              <ColunaVn key={col.id} data-coluna={col.id} titulo={col.rotulo} contagem={lista.length} extra={<span className="acn-vtel-col-ajuda">{col.ajuda}</span>}>
                {lista.length === 0 ? <div className="acn-vtel-col-vazia">Nenhum</div> : lista.map(cartao)}
              </ColunaVn>
            );
          })}
        </QuadroVn>
      ) : visao === 'lista' ? (
        <ListaDetalhe<CardCrm> itens={visiveis} chave={c => c.id} escolhido={escolhido} onEscolher={setEscolhido} rotulo="lista de contatos" semEscolha="Escolha um contato para ver o andamento e o próximo passo."
          grupos={COLUNAS_VENDAS.map(col => ({ id: col.id, rotulo: col.rotulo, fechado: col.id === 'faturado' || col.id === 'perdido' }))} grupoDe={c => colunaDoTipo(tipoDe(c)).id}
          linha={c => <ItemVn codigo={c.orgao || '—'} titulo={c.titulo} sub={[c.nome_contato, reais(c.valor_registrado)].filter(Boolean).join(' · ')}
            selo={contatoAtrasado(c, hoje, tipoDe(c)) ? <SeloVn tom="ruim">Contato atrasado</SeloVn> : cardParado(c, hoje, tipoDe(c)) ? <SeloVn tom="ruim">Parado há {diasSemMovimento(c, hoje)} dias</SeloVn> : String(tipoDe(c)) === 'ganho' && opsLidas && !(opsPorCard[c.id] || []).length ? <SeloVn tom="ruim">Sem OP</SeloVn> : c.prox_contato && !ehEncerrado(tipoDe(c)) ? <SeloVn tom={c.prox_contato === hoje ? 'atencao' : 'neutro'}>{c.prox_contato === hoje ? 'Retorno hoje' : 'Retorno ' + diaBR(c.prox_contato)}</SeloVn> : undefined} />}
          ladoDaLinha={c => <MenuAcoes itens={itensDoMenu(c)} />} detalhe={detalhe} aviso={visiveis.length ? undefined : <div className="acn-vtel-col-vazia">{semLinhas}</div>} />
      ) : (
        <div className="acn-vtel-rola"><div className="acn-vtel-tabela-caixa">
          <table className="acn-vtel-tabela">
            <thead><tr><th>Cliente</th><th>Assunto</th><th>Contato</th><th>Etapa</th><th>Valor</th><th>Próximo contato</th><th>Responsável</th><th>Ações</th></tr></thead>
            <tbody>
              {visiveis.map(c => {
                const tipo = tipoDe(c);
                return (
                  <tr key={c.id} onClick={() => setJanela({ card: c })}>
                    <td><strong>{c.orgao || '—'}</strong></td>
                    <td>{c.titulo}</td>
                    <td>{c.nome_contato || '—'}</td>
                    <td>{seloDaEtapa(c)}</td>
                    <td>{reais(c.valor_registrado) || '—'}</td>
                    <td className={contatoAtrasado(c, hoje, tipo) ? 'acn-vtel-atrasado' : ''}>{c.prox_contato ? diaBR(c.prox_contato) : '—'}</td>
                    <td>{c.responsavel_nome || '—'}</td>
                    <td onClick={e => e.stopPropagation()}><MenuAcoes itens={itensDoMenu(c)} /></td>
                  </tr>
                );
              })}
              {!visiveis.length && <tr><td colSpan={8} className="acn-vtel-col-vazia">{semLinhas}</td></tr>}
            </tbody>
          </table>
        </div></div>
      )}

      {janela && (
        <JanelaDoContato card={janela.card} encerrado={janela.card ? ehEncerrado(tipoDe(janela.card)) : false} currentUser={currentUser} umaVez={umaVez}
          estagioLeadId={estagioDoTipo('lead')?.id}
          onFechar={anotou => { setJanela(null); if (anotou) void carregar(true); }} onGravado={async () => { setJanela(null); await carregar(true); }} />
      )}
      {enviar && (
        <JanelaEnvioDaProposta card={enviar} currentUser={currentUser} umaVez={umaVez} estagioEnviadoId={estagioDoTipo('enviado')?.id} nomeEtapa={estagioDoTipo('enviado')?.nome}
          onFechar={() => setEnviar(null)} onGravado={async () => { setEnviar(null); await carregar(true); }} />
      )}
      {cotar && (
        <JanelaDaCotacao card={cotar} currentUser={currentUser} onFechar={() => { setCotar(null); carregar(true); }} />
      )}
      {fechar && (
        <JanelaPedidoFechado card={fechar} currentUser={currentUser} umaVez={umaVez} estagioGanho={estagioDoTipo('ganho')}
          onFechar={() => setFechar(null)}
          onGravado={async (cardAtualizado: CardCrm) => { setFechar(null); await carregar(true); setNovaOp(cardAtualizado); }} />
      )}
      {/* a Nova OP ainda tem o visual dela (etapa 15): sai de dentro da tela nova para não misturar os dois */}
      {novaOp && createPortal(
        <NovaOpOsModal isOpen currentUser={currentUser} crmCard={novaOp} padroes={PADROES_DA_OP_TELECOM}
          onClose={() => { setNovaOp(null); carregar(true); }}
          onSaved={(r) => { carregar(true); mostrarAviso(`OP ${r?.opl ? r.opl + ' ' : ''}lançada. Sem veículo e em envio de material, ela já está na Separação e envio; nos outros casos segue para o PCP.`, 'ok'); }} />, document.body)}
      {encerrar && (
        <JanelaDeEncerramento {...encerrar} currentUser={currentUser} umaVez={umaVez} estagio={estagioDoTipo(encerrar.tipo === 'perda' ? 'perdido' : 'desistencia')}
          onFechar={() => setEncerrar(null)} onGravado={async () => { setEncerrar(null); await carregar(true); }} />
      )}
    </div>
  );
}

/** o andamento dentro do detalhe, só para ler (anotar é na janela do contato) */
function AndamentoLido({ card }: { card: CardCrm }) {
  const { historico, erroHistorico } = useHistoricoDoContato(card, card.atualizado_em);
  return <AndamentoDoContato historico={historico} erroHistorico={erroHistorico} />;
}

// ── Relatório de perdas: por que os contatos foram perdidos ou desistiram, no período escolhido ──
function RelatorioDePerdas({ resumo, periodo, onPeriodo, onAbrir }: { resumo: ReturnType<typeof resumoDasPerdas>; periodo: string; onPeriodo: (p: string) => unknown; onAbrir: (c: CardCrm) => unknown }) {
  return (
    <div className="acn-vtel-perdas" data-teste="vtel-perdas">
      <div className="acn-vtel-barra">
        <Chips ativo={periodo} onChange={onPeriodo} rotulo="Período" itens={[{ id: '30', rotulo: 'Últimos 30 dias' }, { id: '90', rotulo: 'Últimos 90 dias' }, { id: '0', rotulo: 'Tudo' }]} />
        <span className="acn-vtel-resumo">{resumo.total} contato(s) encerrado(s){resumo.valor ? ` · ${reais(resumo.valor)} deixaram de ser vendidos` : ''}{resumo.porEngano ? ` · ${resumo.porEngano} lançado(s) por engano ou repetido(s), fora da conta` : ''}</span>
      </div>
      {!resumo.linhas.length ? <div className="acn-vtel-vazio">Nenhuma perda ou desistência neste período.</div> : (
        <>
          <div className="acn-vtel-motivos">
            {resumo.porMotivo.map(m => (
              <div key={m.motivo} className="acn-vtel-motivo"><strong>{m.qtd}</strong><span>{m.motivo}</span>{m.valor ? <em>{reais(m.valor)}</em> : null}</div>
            ))}
          </div>
          <div className="acn-vtel-tabela-caixa">
            <table className="acn-vtel-tabela">
              <thead><tr><th>Quando</th><th>Cliente</th><th>Assunto</th><th>Situação</th><th>Motivo</th><th>Valor</th><th>Responsável</th></tr></thead>
              <tbody>
                {resumo.linhas.map(l => (
                  <tr key={l.card.id} onClick={() => onAbrir(l.card)}>
                    <td>{l.quando ? diaBR(l.quando) : '—'}</td><td><strong>{l.card.orgao || '—'}</strong></td><td>{l.card.titulo}</td>
                    <td><Selo familia={String(l.tipo) === 'desistencia' ? 'neutro' : 'erro'} ponto={false}>{String(l.tipo) === 'desistencia' ? 'Desistiu' : 'Perdido'}</Selo></td>
                    <td>{l.motivo}</td><td>{reais(l.card.valor_registrado) || '—'}</td><td>{l.card.responsavel_nome || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
