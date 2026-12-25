import { nomeDoPedido } from './NomeDoPedido';
import { baseOplDe } from './BaseDoLote';
import { BotaoPausarOp, FaixaOpPausada, SeloPausa } from './PausaDaOpTela';
// 11/12/2026: saída conjunta (OPs de envio que saem no mesmo dia): o selo, a faixa e a janela do Comercial
import { FaixaSaidaConjunta, JanelaDaSaidaConjunta, SeloSaidaConjunta } from './SaidaConjuntaTela';
import { podeAbrirSaidaConjunta } from './SaidaConjunta';
import { SeloGarantia } from './SeloGarantia';
import { SeriaisDaOp } from './SeriaisDaOp';   // 16/12/2026: os seriais do Almoxarifado, à vista nas janelas (nunca nas linhas das listas)
import { ehOpDeGarantia } from './FluxoEntrega';   // 11/12/2026: a OP de garantia leva o selo ao lado do número, em toda fila
import { formatarDocumento } from './ClienteDocumentoOp';   // 27/11/2026
import { lerEntregasDosPedidos, temEntrega, chegadaDoPedido } from './ComprasEntregas';
import { PrevisaoDoPedido } from './ComprasEntregasView';
import { bancoOp as supabase } from './banco';
import { anexarValoresDosPedidos } from './PedidoValores';
import { intervaloVisivel } from './IntervaloVisivel';
import { confirmar, pedirTexto, mostrarAviso } from './Feedback';
import { kitFechado, saiuDoComercial } from './MudancaDeVenda';
import { depoisDaMudanca, type UnidadeMudada } from './MudancaDeVendaDados';
import { BotaoPedirMudanca, motivoDoGerente } from './MudancaDeVendaTela';
import { diaBR, hojeISO, Botao, BotaoFechar, BotaoLink, MenuAcoes, Selo } from './Interface';
import { mdiBookOpenPageVariantOutline, mdiPencilOutline, mdiFormatListNumbered, mdiPencilBoxMultipleOutline, mdiLinkVariant, mdiLink, mdiContentCopy, mdiSwapHorizontal, mdiDeleteOutline, mdiMessageTextOutline, mdiAccountWrenchOutline, mdiCartOutline, mdiTruckFastOutline } from '@mdi/js';
import Icone from './Icone';
import React, { useState, useEffect, useMemo, useRef, Suspense, lazy } from 'react';
import type { Opl } from './OpTipo';
import type { Livre } from './AcnTabSharedTipos';
import type { Database as BancoOp } from './banco/tipos.op';
import type { PedidoCompra } from './PedidoCompraTipo';
import type { ItemDemanda } from './DemandaItens';

// O dossiê importa OplProgressBar deste arquivo; para não fechar um ciclo de
// imports, a volta é por import dinâmico (que de quebra deixa o jsPDF fora do
// pacote principal, só baixando quando alguém abre o dossiê).
const ModalDossieOp = lazy(() => import('./OpDossie').then(m => ({ default: m.ModalDossieOp })));
const ModalLote = lazy(() => import('./OpLote').then(m => ({ default: m.ModalLote })));
// Serviços de terceiros (T2, 23/11/2026): a janela de pedir o serviço, ligada a esta OP. Importação preguiçosa só para a janela montar no clique: ela NÃO divide o pacote, porque o menu
// Serviços de terceiros importa o módulo de forma fixa (o aviso INEFFECTIVE_DYNAMIC_IMPORT do build, igual ao do OpDossie, é esperado)
// 27/11/2026 (pedido do usuário): "Solicitar compra" dentro da janela da OP; a janela de pedido é a mesma de todo o sistema e só é baixada quando a pessoa clica
const ModalSolicitarCompra = lazy(() => import('./SolicitacaoCompra').then(m => ({ default: m.ModalSolicitarCompra })));
const SolicitarServicoDeTerceiro = lazy(() => import('./TerceirosSolicitar').then(m => ({ default: m.SolicitarServicoDeTerceiro })));
const LiberarFiscalModal = lazy(() => import('./LiberarFiscalModal'));
const QuadroRemessaDaOp = lazy(() => import('./FiscalVeiculosOp'));   // 16/12/2026: a nota de remessa do carro (sob demanda: traz o leitor de XML)
import { ColaboradorSelect } from './ColaboradorSelect';
import { departamentosDoSetor } from './RhDepartamentos';
import MencaoTextarea, { salvarMencoes } from './MencaoTextarea';
import OplAcompModal from './OplAcompModal';
import { ResumoDosBoxes } from './BoxesDaOp';
import Linkify from './Linkify';
import { horasUteis, dentroDoExpediente } from './utils/horasUteis';
import { combinaBusca } from './SearchUtils';
import { useFieldHighlight, logChange } from './AuditSystem';
import { abrirVinculo } from './VinculoPicker';
import { soEnvio, TIPO_VENDA_ENVIO, terminaEmEnvio, aguardaLiberacaoComercial, fluxoLabel } from './FluxoEntrega';
import { ehEnvioDeMaterial, ehFluxoDeAdaptacao, setorPadraoDaVenda, ehRadioSemVeiculoEmAdaptacao } from './SeparacaoEnvio';
import { textoVeiculo } from './Veiculos';
import { etapaDaOp } from './EtapasOp';
import { OndeEstaAgoraAuto } from './OndeEstaAgora';
import { podeAlterarNumeroOplPv, podeVerValores, temPoderDeGerente, podeCopiarOp, podePedirSaidaConjunta, podeAbrirFrete } from './utils/permissoes';
import { abrirFretePeloEndereco } from './FreteNoEndereco';
import { anexarValoresDasOps, anexarValoresDaOp } from './OpValores';
import { useEnderecoDaOp, copiarLinkDaOpComAviso } from './OpNoEndereco';
import CopiarOpModal from './CopiarOpModal';
import TrocarFluxoModal from './TrocarFluxoModal';
import { excluirOpComMotivo, podeExcluirOp } from './ExclusaoDeOp';
import { renomearOpl } from './RenomearOpl';
import { OrigemVendaBadge, ORIGENS, podeEditarOrigem, origemInfo } from './OrigemVenda';
import { ModalEditarOpl, ModalEditarOplLote, podeEditarOplCompleta } from './OplEdicao';
import { SeletorEscopo } from './EscopoDaEdicao';
import { aplicarNoLote, lerOutrasUnidadesDoLote, textoDoResultadoLote, ehUnidadeDeLote, STATUS_FECHADOS_PARA_LOTE } from './EdicaoDeLote';
import { QuadroItensOp, ItensVendidosEditor } from './OpItens';
import { RespostasDaOp } from './RespostasDaOp';
import { FotosVeiculoVer } from './FotosVeiculo';
import { FotosDoEnvioDaOp } from './FotosDoEnvio';
import { TIPO_FOTO_ENVIO } from './FotosDoEnvioRegras';
import { LinkDeArquivo, GrupoDeArquivos } from './ArquivoPrivadoTela';   // 26/11/2026 (plano do bucket privado, B2)
import { itensPreenchidos } from './DemandaItens';
import { EquipeDaOpResumo } from './EquipeDaOp';
import { lerValorDigitado } from './LerValor';
import { ChegadaDoVeiculo } from './ChegadaDoVeiculoBotao';
import { BlocoPrometida } from './DataPrometidaTela';
import { ChegadaDoLote } from './ChegadaDoLoteTela';
import { TelaSobDemanda } from './CarregarTela';
import { diaEmBrasilia } from './ChegadaDoVeiculo';
import type { UsuarioLogado } from './UsuarioLogado';
import { dividirValorEmUnidades } from './DividirValor';
import { gravarItensVendidos, itensIguais } from './GravarDoComercial';

// ─── Divisão de valor no desmembramento (1 OP com N veículos → N OPs): a conta mora em DividirValor.ts ────────
export { dividirValorEmUnidades };

// ─── Progresso da OP/OS ao longo do pipeline (Comercial → Faturado) ──────────
// Os nomes e percentuais das etapas moraram aqui; agora vêm de EtapasOp.ts, que a faixa
// "Onde está agora" também usa (Etapa 6 do PLANO_UX_FLUXO_TRABALHO.md). A barra é a mesma.
function progressoOpl(status: string, op?: Livre | null) {
  const e = etapaDaOp(status, op);
  return { pct: e.pct, label: e.label, retrabalho: !!e.retrabalho };
}

// `op` (opcional, 22/10/2026): com a OP em mãos a etapa de separar/embalar mostra o setor certo (rádio em envio é do Telecom)
export function OplProgressBar({ status, op }: { status: string; op?: Livre | null }) {
  const { pct, label, retrabalho } = progressoOpl(status, op);
  const tom = retrabalho ? 'retrab' : pct >= 100 ? 'ok' : 'and';
  return (
    <div className="acn-ats-prog">
      <div className="acn-ats-prog-lin">
        <span className="acn-ats-prog-rot">
          {retrabalho && '⚠️ '}Progresso — {label}
        </span>
        <span className={'acn-ats-prog-pct ' + tom}>{pct}%</span>
      </div>
      <div className="acn-ats-prog-trilho">
        <div className={'acn-ats-prog-barra ' + tom} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

// ─── Lista inline de anexos (para OplDetalheModal) ───────────────────────────
function AnexosOPSection({ oplId, semFotosDoEnvio }: { oplId: string; semFotosDoEnvio?: boolean }) {
  const [anexos, setAnexos] = useState<Livre[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState('');
  const TIPO_ICONE: Record<string, string> = { proposta:'📋', orcamento:'💰', documento:'📄', foto:'🖼️', checklist_entrega:'✅', foto_envio:'📦' };

  useEffect(() => {
    if (!oplId) return;
    let vivo = true;
    supabase.from('opl_anexos').select('*').eq('opl_id', oplId).order('criado_em', { ascending: false })
      .then(({ data, error }) => {
        if (!vivo) return;
        // 7.x (15/10/2026): leitura que falha não pode parecer "nenhum documento anexado"
        setErro(error ? error.message : ''); if (!error) setAnexos((data || []).filter(a => !(semFotosDoEnvio && a.tipo === TIPO_FOTO_ENVIO))); setLoading(false);
      });
    return () => { vivo = false; };
  }, [oplId, semFotosDoEnvio]);

  if (loading) return <div className="acn-ats-anx-msg">Carregando documentos...</div>;
  if (erro) return <div className="acn-opl-aviso erro">Não foi possível ler os documentos anexados ({erro}). Isso não quer dizer que não existam.</div>;
  if (anexos.length === 0) return <div className="acn-ats-anx-msg">Nenhum documento anexado.</div>;

  return (
    <GrupoDeArquivos zip="Anexos da OP">
    <div className="acn-ats-anx">
      {anexos.map(a => (
        <div key={a.id} className="acn-ats-anx-item">
          <span className="acn-ats-anx-ic">{TIPO_ICONE[a.tipo] || '📄'}</span>
          <div className="acn-ats-anx-meio">
            {/* a cor do link vem do tipo do documento; tipo desconhecido usa a do "documento" */}
            <LinkDeArquivo nome={a.nome} valor={a.url} className="acn-ats-anx-lnk" data-tipo={TIPO_ICONE[a.tipo] ? a.tipo : 'documento'}>
              {a.nome}
            </LinkDeArquivo>
            <div className="acn-ats-anx-meta">
              {a.setor && <span className="acn-ats-anx-setor">{a.setor}</span>}
              {a.criado_por && <span>{a.criado_por}</span>}
            </div>
          </div>
        </div>
      ))}
    </div>
    </GrupoDeArquivos>
  );
}


// ─── Botão de Pendências por OPL ─────────────────────────────────────────────
export function BotaoPendencias({ opl, opl_id }: { opl: string; opl_id?: string }) {
  const [open, setOpen] = useState(false);
  const [pendencias, setPendencias] = useState<Livre[]>([]);
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState('');

  const buscar = async () => {
    setLoading(true); setErro('');
    const { data, error } = await supabase
      .from('demandas_setoriais')
      .select('*')
      .eq('numero_opl', opl)
      .in('status', ['Pendente', 'Em Andamento'])
      .order('data_abertura', { ascending: false });
    // 7.x (15/10/2026): leitura que falhava mostrava "✓ Nenhuma pendência aberta" — um aval falso; agora a falha aparece
    if (error) { setErro(error.message); setPendencias([]); } else setPendencias(data || []);
    setLoading(false);
  };

  const abrir = () => { setOpen(true); buscar(); };

  return (
    <>
      <Botao className="acn-ats-b acn-ats-pend-bt" onClick={abrir} title="Ver pendências desta OP">
        📋 Pendências
      </Botao>

      {open && (
        <div className="modal-overlay">
          <div className="modal-box acn-ats-pend-box">
            <div className="modal-title">Pendências — OP {opl}</div>
            {loading ? (
              <div className="acn-ats-pend-msg">Carregando...</div>
            ) : erro ? (
              <div>
                <div className="acn-opl-aviso erro">Não foi possível ler as pendências desta OP ({erro}). Isso não quer dizer que não existam.</div>
                <div className="acn-ats-pend-novo"><Botao pequeno onClick={buscar}>Tentar de novo</Botao></div>
              </div>
            ) : pendencias.length === 0 ? (
              <div className="acn-ats-pend-ok">
                ✓ Nenhuma pendência aberta para esta OP.
              </div>
            ) : (
              <>
                <div className="acn-ats-pend-sub">
                  {pendencias.length} pendência(s) em aberto em {[...new Set(pendencias.map(p => p.setor_destino))].join(', ')}
                </div>
                <table className="acn-ats-pend-tab">
                  <thead>
                    <tr className="acn-ats-pend-cab">
                      <th className="acn-ats-pend-th">Setor</th>
                      <th className="acn-ats-pend-th">Descrição</th>
                      <th className="acn-ats-pend-th">Status</th>
                      <th className="acn-ats-pend-th">Responsável</th>
                      <th className="acn-ats-pend-th">Abertura</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pendencias.map(p => {
                      const isAjuste = p.descricao?.startsWith('[AJUSTE]');
                      const desc = isAjuste ? p.descricao.replace('[AJUSTE] ', '') : (p.descricao || '—');
                      return (
                        <tr key={p.id} className={'acn-ats-pend-tr' + (isAjuste ? ' ajuste' : '')}>
                          <td className="acn-ats-pend-td set">{p.setor_destino || '—'}</td>
                          <td className="acn-ats-pend-td desc" title={desc}>
                            {isAjuste && <span className="acn-ats-selo-ajuste">AJUSTE</span>}
                            {desc}
                          </td>
                          <td className="acn-ats-pend-td">
                            <span className="acn-ats-pend-st" data-status={p.status === 'Em Andamento' ? 'and' : 'pend'}>{p.status}</span>
                          </td>
                          <td className="acn-ats-pend-td resp">{p.responsavel_nome || '—'}</td>
                          <td className="acn-ats-pend-td data">
                            {p.data_abertura ? new Date(p.data_abertura).toLocaleDateString('pt-BR') : '—'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </>
            )}
            <div className="acn-ats-pend-rod">
              <Botao data-acn-fechar className="acn-ats-b acn-ats-mbt" onClick={() => setOpen(false)}>Fechar</Botao>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function OplMovimentadas({ setor, aberto }: { setor: string; aberto?: boolean }) {
  const [open, setOpen]     = useState(!!aberto);   // `aberto`: quem tem aba própria para o histórico o mostra já aberto
  const [aba, setAba]       = useState<'logs'|'processo'>('logs');
  const [logs, setLogs]     = useState<Livre[]>([]);
  const [opls, setOpls]     = useState<Livre[]>([]);
  const [operadores, setOperadores] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  // 7.x (15/10/2026): cada leitura que falha aparece, em vez de virar "Nenhum registro encontrado" / lista vazia
  const [erroLogs, setErroLogs] = useState('');
  const [erroOpls, setErroOpls] = useState('');
  const [erroOperadores, setErroOperadores] = useState('');

  // Filtros
  const [fOperador, setFOperador]       = useState('');
  const [fDataInicio, setFDataInicio]   = useState('');
  const [fDataFim, setFDataFim]         = useState('');

  useEffect(() => {
    if (open) fetchData();
  }, [open]);

  // Os filtros entram por parâmetro: o "Limpar" zerava os campos e chamava esta função logo em seguida, mas ela ainda enxergava os valores da tela de antes e lia com os filtros antigos (7.x, 15/10/2026)
  const fetchData = async (f = { operador: fOperador, ini: fDataInicio, fim: fDataFim }) => {
    setLoading(true);
    try {
      // Logs com filtros
      let q = supabase
        .from('logs_movimentacao_opl')
        .select('*')
        .order('data_hora', { ascending: false })
        .limit(200);

      if (f.operador)  q = q.ilike('usuario_nome', `%${f.operador}%`);
      if (f.ini)       q = q.gte('data_hora', f.ini + 'T00:00:00');
      if (f.fim)       q = q.lte('data_hora', f.fim + 'T23:59:59');

      const [logsRes, oplsRes, opersRes] = await Promise.all([
        q,
        supabase.from('oples')
          .select('id,opl,cliente_nome,tipo_projeto,status_geral')
          .not('status_geral', 'in', '("Faturado","Cancelado")')
          .order('data_entrada', { ascending: false })
          .limit(50),
        supabase.from('logs_movimentacao_opl')
          .select('usuario_nome')
          .not('usuario_nome', 'is', null)
          .limit(500),
      ]);

      setErroLogs(logsRes.error ? logsRes.error.message : ''); if (!logsRes.error) setLogs(logsRes.data || []); else setLogs([]);
      setErroOpls(oplsRes.error ? oplsRes.error.message : ''); if (!oplsRes.error) setOpls(oplsRes.data || []); else setOpls([]);
      setErroOperadores(opersRes.error ? opersRes.error.message : '');
      if (!opersRes.error) {
        const uniq = [...new Set((opersRes.data || []).map((r) => r.usuario_nome).filter(Boolean))].sort() as string[];
        setOperadores(uniq);
      }
    } catch (e: any) { // any-ok: erro qualquer, só se lê a mensagem
      // falha de rede: as três leituras contam como recusadas
      const m = e?.message || String(e); setErroLogs(m); setErroOpls(m); setErroOperadores(m);
    } finally {
      setLoading(false);
    }
  };

  const limparFiltros = () => {
    setFOperador(''); setFDataInicio(''); setFDataFim('');
  };

  const fmtDt = (d: unknown) => d
    ? new Date(d as string).toLocaleDateString('pt-BR') + ' ' + new Date(d as string).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
    : '—';

  const temFiltro = fOperador || fDataInicio || fDataFim;

  return (
    <div className="acn-ats-mv">
      <div className="opl-mov-hdr" onClick={() => setOpen(o => !o)}>
        <span>📋 Histórico de Movimentações OP</span>
        <span>{open ? '▲' : '▼'}</span>
      </div>

      {open && (
        <div className="opl-mov-body">
          {/* ── FILTROS ── */}
          <div className="acn-ats-mv-fil">
            <div>
              <div className="acn-ats-mv-rot">Operador</div>
              <select
                value={fOperador} onChange={e => setFOperador(e.target.value)}
                className="acn-ats-mv-campo sel">
                <option value="">Todos</option>
                {operadores.map(op => <option key={op} value={op}>{op}</option>)}
              </select>
            </div>
            <div>
              <div className="acn-ats-mv-rot">Data início</div>
              <input type="date" value={fDataInicio} onChange={e => setFDataInicio(e.target.value)}
                className="acn-ats-mv-campo" />
            </div>
            <div>
              <div className="acn-ats-mv-rot">Data fim</div>
              <input type="date" value={fDataFim} onChange={e => setFDataFim(e.target.value)}
                className="acn-ats-mv-campo" />
            </div>
            <Botao className="acn-ats-b acn-ats-mv-buscar" onClick={() => fetchData()}>
              🔍 Buscar
            </Botao>
            {temFiltro && (
              <Botao className="acn-ats-b acn-ats-mv-limpar" onClick={() => { limparFiltros(); fetchData({ operador: '', ini: '', fim: '' }); }}>
                ✕ Limpar
              </Botao>
            )}
            <span className="acn-ats-mv-cont">
              {loading ? 'Carregando...' : erroLogs ? '—' : `${logs.length} registro(s)`}
            </span>
          </div>
          {erroOperadores && <div className="acn-opl-aviso erro">Não foi possível ler a lista de operadores ({erroOperadores}); o filtro por operador pode estar incompleto.</div>}

          {/* ── ABAS ── */}
          <div className="acn-ats-mv-abas">
            {(['logs','processo'] as const).map(a => (
              <Botao key={a} className={'acn-ats-b acn-ats-mv-aba' + (aba===a ? ' ativa' : '')} onClick={() => setAba(a)}>
                {a === 'logs' ? '📝 Logs de Movimentação' : '⚙️ Em Processo'}
              </Botao>
            ))}
          </div>

          {/* ── ABA LOGS ── */}
          {aba === 'logs' && (
            <div className="acn-ats-mv-rol">
              {loading ? (
                <div className="acn-ats-mv-msg">Carregando...</div>
              ) : erroLogs ? (
                <div className="acn-opl-aviso erro">Não foi possível ler os registros de movimentação ({erroLogs}). Isso não quer dizer que não existam.</div>
              ) : logs.length === 0 ? (
                <div className="acn-ats-mv-msg">Nenhum registro encontrado.</div>
              ) : (
                <table className="acn-ats-mv-tab">
                  <thead><tr className="acn-ats-mv-cab">
                    <th className="acn-ats-mv-th">Data/Hora</th>
                    <th className="acn-ats-mv-th">OP</th>
                    <th className="acn-ats-mv-th">Setor</th>
                    <th className="acn-ats-mv-th">Evento</th>
                    <th className="acn-ats-mv-th">Operador</th>
                    <th className="acn-ats-mv-th">Status anterior → novo</th>
                  </tr></thead>
                  <tbody>
                    {logs.map((l, i) => (
                      <tr key={l.id || i} className="acn-ats-mv-tr">
                        <td className="acn-ats-mv-td data">{fmtDt(l.data_hora)}</td>
                        <td className="acn-ats-mv-td"><strong className="acn-ats-mv-opnum">{l.numero_opl || '—'}</strong></td>
                        <td className="acn-ats-mv-td setor">{l.setor || '—'}</td>
                        <td className="acn-ats-mv-td evento" title={l.evento}>
                          {l.evento || '—'}
                        </td>
                        <td className="acn-ats-mv-td">
                          {l.usuario_nome
                            ? <span className="acn-ats-mv-chip">{l.usuario_nome}</span>
                            : <span className="acn-ats-mv-traco">—</span>}
                        </td>
                        <td className="acn-ats-mv-td status">
                          {l.status_anterior && l.status_novo
                            ? <>{l.status_anterior} <span className="acn-ats-mv-seta">→</span> {l.status_novo}</>
                            : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
              {!loading && !erroLogs && logs.length >= 200 && <div className="acn-ajuda acn-ats-mv-nota">Mostrando os 200 registros mais recentes; use os filtros para ver os mais antigos.</div>}
            </div>
          )}

          {/* ── ABA EM PROCESSO ── */}
          {aba === 'processo' && (
            <div className="acn-ats-mv-rol">
              {erroOpls && <div className="acn-opl-aviso erro">Não foi possível ler as OPs em processo ({erroOpls}). Isso não quer dizer que não existam.</div>}
              <table className="acn-ats-mv-tab">
                <thead><tr className="acn-ats-mv-cab">
                  <th className="acn-ats-mv-th">OP</th>
                  <th className="acn-ats-mv-th">Cliente</th>
                  <th className="acn-ats-mv-th">Tipo</th>
                  <th className="acn-ats-mv-th">Status</th>
                  <th className="acn-ats-mv-th">Último Registro</th>
                  <th className="acn-ats-mv-th">Pendências</th>
                </tr></thead>
                <tbody>
                  {opls.length === 0 ? (
                    <tr><td colSpan={6} className="acn-ats-mv-vazio">{erroOpls ? '—' : 'Nenhuma OP em processo.'}</td></tr>
                  ) : opls.map((o, i) => {
                    const ultimoLog = logs.find(l => l.opl_id === o.id);
                    return (
                      <tr key={o.id} className="acn-ats-mv-tr">
                        <td className="acn-ats-mv-td"><strong className="acn-ats-mv-opnum">{o.opl}</strong></td>
                        <td className="acn-ats-mv-td cli">{o.cliente_nome || '—'}</td>
                        <td className="acn-ats-mv-td tipo">{o.tipo_projeto || '—'}</td>
                        <td className="acn-ats-mv-td">
                          <span className="acn-ats-mv-st">{o.status_geral}</span>
                        </td>
                        <td className="acn-ats-mv-td ult">
                          {ultimoLog ? `${ultimoLog.evento} — ${fmtDt(ultimoLog.data_hora)}` : '—'}
                        </td>
                        <td className="acn-ats-mv-td"><BotaoPendencias opl={o.opl} opl_id={o.id} /></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {!erroOpls && opls.length >= 50 && <div className="acn-ajuda acn-ats-mv-nota">Mostrando as 50 OPs em processo mais recentes.</div>}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// VEÍCULO OU ENVIO — a célula "Veículo" das listas de OP.
// Venda para Envio (e envio de material em geral) não tem veículo: mostrar
// "⚠️ sem modelo / sem chassi / sem placa" em vermelho seria falso alarme em
// toda tela por onde a OP passa. No lugar, o que ela é e a quantidade.
// Uma implementação só, para as telas não divergirem.
// ─────────────────────────────────────────────────────────────────────────────
/** Quem paga o frete desta OP, e o que isso faz acontecer depois da embalagem.
 *  Até 24/09/2026 a resposta ficava guardada no banco sem aparecer em lugar
 *  nenhum: nem no detalhe da OP, nem no dossiê, nem para quem embalava. Aqui
 *  ela é só mostrada; quem responde e corrige são o modal de edição da OP
 *  (OplEdicao.tsx) e a tela de embalagem (AlmoxarifadoTab.tsx). */
export function SeloFrete({ o, compacto = false }: { o: Livre; compacto?: boolean }) {
  if (!terminaEmEnvio(o?.fluxo_entrega) && o?.tipo_projeto !== TIPO_VENDA_ENVIO) return null;
  const v = o?.frete_responsavel;
  const tom = v === 'FOB' ? 'fob' : v === 'CIF' ? 'cif' : 'nada';
  const rotulo = v === 'FOB' ? 'FOB — cliente paga o frete'
               : v === 'CIF' ? 'CIF — a empresa paga o frete'
               :               'Frete não informado';
  const efeito = v === 'FOB' ? 'não vai para cotação: depois de embalada segue direto para liberação comercial'
               : v === 'CIF' ? 'depois de embalada, abre pedido de frete para a Logística cotar'
               :               'sem resposta, a OP é tratada como CIF e vai para cotação';
  return (
    <span title={efeito} className={'acn-ats-frete ' + tom}>
      🚚 {rotulo}
    </span>
  );
}

/** Alerta de frete por conta do cliente (FOB), para todo mundo que olha a OP saber de relance (pedido do usuário em 15/10/2026): a OP não passa por cotação de
 *  frete e, depois de embalada, segue para a liberação comercial e o faturamento. Só aparece em FOB; em CIF a informação está no detalhe da OP (SeloFrete). */
export function SeloFreteCliente({ o }: { o: Livre }) {
  if (o?.frete_responsavel !== 'FOB') return null;
  return (
    <div className="acn-ats-fob">
      <Selo familia="atencao" ponto={false} title="O cliente paga o frete (FOB): esta OP não vai para cotação de frete; depois de embalada segue direto para a liberação comercial e o faturamento.">
        🚚 FRETE DO CLIENTE (FOB)
      </Selo>
    </div>
  );
}

// `semAlertaDeIdentificacao` (15/12/2026, PCP 1.3): antes de o carro dever ter chegado, chassi e placa em branco não são falta de ninguém: a linha não os mostra nem acusa
export function VeiculoOuEnvio(props: { o: Livre; semPlaca?: boolean; semAlertaDeIdentificacao?: boolean }) {
  return (<><VeiculoOuEnvioBase {...props} /><SeloFreteCliente o={props.o} /></>);
}

function VeiculoOuEnvioBase({ o, semPlaca = false, semAlertaDeIdentificacao = false }: { o: Livre; semPlaca?: boolean; semAlertaDeIdentificacao?: boolean }) {
  const vazio = (v: unknown) => !v || !String(v).trim();
  const alerta = (t: string) => <span className="acn-ats-alerta">⚠️ {t}</span>;
  if (o?.tipo_projeto === TIPO_VENDA_ENVIO) {
    return <div className="acn-ats-envio">📦 Venda para envio · {o.quantidade || 1} un.</div>;
  }
  if (soEnvio(o?.fluxo_entrega)) {
    // 03/12/2026: o fluxo de envio NÃO quer dizer que não há veículo (a OP D0838.2611, "Envio para adaptação de terceiro", tinha o DAILY CD vinculado e a lista dizia "sem veículo"):
    // se a OP tem veículo (vinculado ou escrito), mostra o modelo e, só se existirem, chassi e placa; sem alertas de "sem chassi/placa", que no envio não se exigem.
    if (!vazio(o?.veiculo_id) || !vazio(o?.modelo)) {
      return (
        <>
          <div>{vazio(o?.modelo) ? 'Veículo vinculado' : o.modelo}</div>
          {!vazio(o?.chassi) && <div className="acn-ats-apoio">🔧 {o.chassi}</div>}
          {!semPlaca && !vazio(o?.placa) && <div className="acn-ats-apoio">🚘 {o.placa}</div>}
        </>
      );
    }
    return <div className="acn-ats-apoio">— sem veículo (envio)</div>;
  }
  // 01/12/2026: Rádio sem veículo em adaptação não tem carro por desenho (não passa pelo PCP nem pela Adaptação): sem isto a fila do Telecom o mostraria com três alertas de "sem modelo, chassi e placa"
  if (ehRadioSemVeiculoEmAdaptacao(o) && vazio(o?.modelo) && vazio(o?.chassi) && vazio(o?.placa)) {
    return <div className="acn-ats-apoio">— Rádio sem veículo</div>;
  }
  return (
    <>
      <div>{vazio(o?.modelo) ? alerta('sem modelo') : o.modelo}</div>
      {!(semAlertaDeIdentificacao && vazio(o?.chassi)) && <div className="acn-ats-apoio">{vazio(o?.chassi) ? alerta('sem chassi') : `🔧 ${o.chassi}`}</div>}
      {!semPlaca && !(semAlertaDeIdentificacao && vazio(o?.placa)) && <div className="acn-ats-apoio">{vazio(o?.placa) ? alerta('sem placa') : `🚘 ${o.placa}`}</div>}
    </>
  );
}

// Mesma informação do VeiculoOuEnvio em duas linhas (tabelas do guia visual):
// modelo em destaque com o que falta ao lado; chassi e placa na linha de apoio.
export function VeiculoCompacto({ o, semPlaca = false, children }: { o: Livre; semPlaca?: boolean; children?: React.ReactNode }) {
  const vazio = (v: unknown) => !v || !String(v).trim();
  if (o?.tipo_projeto === TIPO_VENDA_ENVIO) {
    return <div className="acn-duas"><span className="acn-forte">Venda para envio · {o.quantidade || 1} un.</span>{children}</div>;
  }
  if (soEnvio(o?.fluxo_entrega)) {
    // 03/12/2026: mesma regra do VeiculoOuEnvio: envio com veículo vinculado ou escrito mostra o veículo, não "sem veículo"
    if (!vazio(o?.veiculo_id) || !vazio(o?.modelo)) {
      const dadosEnvio = [!vazio(o?.chassi) && o.chassi, !semPlaca && !vazio(o?.placa) && o.placa].filter(Boolean);
      return (
        <div className="acn-duas">
          <span className="acn-forte">{vazio(o?.modelo) ? 'Veículo vinculado' : o.modelo}</span>
          {dadosEnvio.length > 0 && <small className="acn-mono">{dadosEnvio.join(' · ')}</small>}
          {children}
        </div>
      );
    }
    return <div className="acn-duas"><span className="acn-fraco">Sem veículo (envio)</span>{children}</div>;
  }
  const falta = [vazio(o?.modelo) && 'sem modelo', vazio(o?.chassi) && 'sem chassi', !semPlaca && vazio(o?.placa) && 'sem placa'].filter(Boolean);
  const dados = [!vazio(o?.chassi) && o.chassi, !semPlaca && !vazio(o?.placa) && o.placa].filter(Boolean);
  return (
    <div className="acn-duas">
      <span className="acn-forte">
        {vazio(o?.modelo) ? '' : o.modelo}
        {falta.length > 0 && <span className={'acn-aviso-mini' + (vazio(o?.modelo) ? ' acn-ats-sem-margem' : '')}>⚠ {falta.join(' · ')}</span>}
      </span>
      {dados.length > 0 && <small className="acn-mono">{dados.join(' · ')}</small>}
      {children}
    </div>
  );
}

// ─── RESUMO DO LOTE ─────────────────────────────────────────────────────────
// OP com lote (BASE/01, /02...): visão da OPL inteira numa tabela só — status,
// progresso, veículo, técnico, serviços e prazo de cada unidade, contagem por
// status e valor total. Aberto pelo detalhe de qualquer unidade.
const baseDoLote = (opl: string) => baseOplDe(opl);
const escLike = (v: string) => v.replace(/[\\%_]/g, m => '\\' + m);

// 7.x (15/10/2026): devolve também o erro da leitura — antes uma falha virava lista vazia e a tela dizia "0 unidade(s)" ou escondia o resumo do lote sem avisar
async function lerUnidadesDoLote(opl: string): Promise<{ lista: Livre[]; erro: string }> {
  const base = baseDoLote(opl);
  if (!base) return { lista: [], erro: '' };
  const { data, error } = await supabase.from('oples')
    .select('id,opl,status_geral,chassi,placa,modelo,responsavel_producao,equipe_nome,modo_execucao,resumo_servicos,data_prevista_entrega,cliente_nome,origem_venda')
    .like('opl', escLike(base) + '/%');
  if (error) return { lista: [], erro: error.message };
  // o valor da OP mora em `oples_valores` (V2b do "ver valores no banco", 24/11/2026); quem não pode ver recebe nulo
  const comValores = await anexarValoresDasOps(data || []);
  return { erro: '', lista: comValores.ops
    .filter((o) => /^\/\d+$/.test(String(o.opl).slice(base.length)))
    .sort((a, b) => String(a.opl).localeCompare(String(b.opl), 'pt-BR', { numeric: true })) };
}
async function buscarUnidadesDoLote(opl: string) { return (await lerUnidadesDoLote(opl)).lista; }

const fmtBRL = (v: unknown) => v == null ? '—' : 'R$ ' + Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2 });
const fmtDataCurta = (d: unknown) => d ? String(d).slice(0, 10).split('-').reverse().join('/') : '—';
const escHtml = (v: unknown) => String(v ?? '').replace(/[&<>"]/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' } as Record<string, string>)[c]);

// R7 (13/10/2026): `verValores` falso (marca "ver valores" desligada no Admin) tira o valor de cada unidade, o valor total e a coluna Valor, na tela e na impressão
export function ResumoLoteModal({ opl, onClose, verValores = true }: { opl: string; onClose: () => void; verValores?: boolean }) {
  const [unidades, setUnidades] = useState<Livre[] | null>(null);
  const [erroLote, setErroLote] = useState('');
  const [tentativaLote, setTentativaLote] = useState(0);
  const base = baseDoLote(opl);
  useEffect(() => { setUnidades(null); setErroLote(''); lerUnidadesDoLote(opl).then(r => { setErroLote(r.erro); setUnidades(r.lista); }); }, [opl, tentativaLote]);

  const lista = unidades || [];
  const porStatus: Record<string, number> = {};
  lista.forEach(u => { const k = u.status_geral || 'Sem status'; porStatus[k] = (porStatus[k] || 0) + 1; });
  const total = lista.reduce((s, u) => s + (Number(u.valor_total) || 0), 0);
  const tecnico = (u: Livre) => (u.modo_execucao === 'equipe' ? u.equipe_nome : u.responsavel_producao) || '';
  const pctMedio = lista.length ? Math.round(lista.reduce((s, u) => s + progressoOpl(u.status_geral).pct, 0) / lista.length) : 0;

  const imprimir = () => {
    const w = window.open('', '_blank');
    if (!w) { alert('O navegador bloqueou a janela de impressão.'); return; }
    const linhas = lista.map(u => `<tr>
      <td><b>${escHtml(u.opl)}</b></td><td>${escHtml(u.status_geral)}</td><td>${progressoOpl(u.status_geral).pct}%</td>
      <td>${escHtml([u.modelo, u.chassi, u.placa].filter(Boolean).join(' · ') || '—')}</td>
      <td>${escHtml(tecnico(u) || '—')}</td><td>${escHtml(u.resumo_servicos || '—')}</td>
      <td>${fmtDataCurta(u.data_prevista_entrega)}</td>${verValores ? `<td style="text-align:right">${fmtBRL(u.valor_total)}</td>` : ''}</tr>`).join('');
    w.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>Resumo do lote ${escHtml(base)}</title>
      <style>body{font-family:Arial,sans-serif;font-size:11px;margin:18px}h2{margin:0 0 4px}table{width:100%;border-collapse:collapse;margin-top:10px}
      th,td{border:1px solid #cbd5e1;padding:4px 6px;vertical-align:top}th{background:#0f172a;color:#fff;font-size:10px;text-align:left}</style></head><body>
      <h2>Resumo do lote — OP ${escHtml(base)}</h2>
      <div>${escHtml(lista[0]?.cliente_nome || '')} · ${lista.length} unidade(s) · progresso médio ${pctMedio}%${verValores ? ` · valor total ${fmtBRL(total)}` : ''}</div>
      <div style="margin-top:4px">${Object.entries(porStatus).map(([k, n]) => escHtml(k) + ': ' + n).join(' · ')}</div>
      <table><thead><tr><th>Unidade</th><th>Status</th><th>Progresso</th><th>Veículo</th><th>Técnico</th><th>Serviços</th><th>Prazo</th>${verValores ? '<th>Valor</th>' : ''}</tr></thead>
      <tbody>${linhas}</tbody></table></body></html>`);
    w.document.close();
    setTimeout(() => w.print(), 300);
  };

  return (
    <div className="modal-overlay acn-ats-rl-ov">
      <div className="modal-box acn-ats-rl-box">
        <div className="acn-ats-rl-cab">
          <div className="acn-ats-rl-tit">
            <div className="acn-ats-rl-nome">📋 Resumo do lote — OP {base}</div>
            {unidades && !erroLote && (
              <div className="acn-ats-rl-sub">
                {lista[0]?.cliente_nome || '—'} · {lista.length} unidade(s) · progresso médio {pctMedio}%{verValores && <> · valor total <b>{fmtBRL(total)}</b></>}
              </div>
            )}
          </div>
          <Botao className="acn-ats-b acn-ats-rl-imp" onClick={imprimir} disabled={!lista.length}>
            🖨️ Imprimir
          </Botao>
          <Botao className="acn-ats-b acn-ats-rl-fechar" onClick={onClose} title="Fechar resumo">
            Fechar
          </Botao>
        </div>
        {!unidades ? (
          <div className="acn-ats-rl-msg">Carregando...</div>
        ) : erroLote ? (
          <div>
            <div className="acn-opl-aviso erro">Não foi possível ler as unidades do lote ({erroLote}). Isso não quer dizer que não existam.</div>
            <div className="acn-ats-pend-novo"><Botao pequeno onClick={() => setTentativaLote(n => n + 1)}>Tentar de novo</Botao></div>
          </div>
        ) : (
          <>
            <div className="acn-ats-rl-stats">
              {Object.entries(porStatus).map(([k, n]) => (
                <span key={k} className="acn-ats-rl-stat">
                  {k}: {n}
                </span>
              ))}
            </div>
            <div className="acn-ats-rl-rol">
              <table className="acn-ats-rl-tab">
                <thead>
                  <tr className="acn-ats-rl-cab-tr">
                    {['Unidade', 'Status', 'Progresso', 'Veículo', 'Técnico', 'Serviços', 'Prazo', ...(verValores ? ['Valor'] : [])].map(h => (
                      <th key={h} className={'acn-ats-rl-th' + (h === 'Valor' ? ' dir' : '')}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {lista.map(u => {
                    const pr = progressoOpl(u.status_geral);
                    return (
                      <tr key={u.id} className={'acn-ats-rl-tr' + (u.opl === opl ? ' atual' : '')}>
                        <td className="acn-ats-rl-td uni">{u.opl}</td>
                        <td className="acn-ats-rl-td">{u.status_geral || '—'}</td>
                        <td className="acn-ats-rl-td prog">
                          <div className="acn-ats-rl-trilho">
                            <div className={'acn-ats-rl-barra ' + (pr.retrabalho ? 'retrab' : pr.pct >= 100 ? 'ok' : 'and')} style={{ width: pr.pct + '%' }} />
                          </div>
                          <div className="acn-ats-rl-pct">{pr.pct}%</div>
                        </td>
                        <td className="acn-ats-rl-td">{[u.modelo, u.chassi, u.placa].filter(Boolean).join(' · ') || '—'}</td>
                        <td className="acn-ats-rl-td">{tecnico(u) || <span className="acn-ats-rl-sem">sem responsável</span>}</td>
                        <td className="acn-ats-rl-td serv">{u.resumo_servicos || '—'}</td>
                        <td className="acn-ats-rl-td prazo">{fmtDataCurta(u.data_prevista_entrega)}</td>
                        {verValores && <td className="acn-ats-rl-td val">{fmtBRL(u.valor_total)}</td>}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

// ─── Modal de Detalhes da OPL ────────────────────────────────────────────────
export function OplDetalheModal({ opl: oplProp, onClose, currentUser }: { opl: Opl; onClose: () => void; currentUser: UsuarioLogado }) {
  const [opl, setOpl]       = useState<Opl>(oplProp);
  const [logs, setLogs]     = useState<Livre[]>([]);
  const [loading, setLoading] = useState(false);
  const [liberando, setLiberando] = useState(false);
  const [comprasVinculadas, setComprasVinculadas] = useState<PedidoCompra[]>([]);
  const [erroCompras, setErroCompras] = useState('');
  const [pedindoCompra, setPedindoCompra] = useState(false);   // janela "Solicitar compra" desta OP
  const [avisoCompra, setAvisoCompra] = useState('');
  const [tickCompras, setTickCompras] = useState(0);           // sobe depois de um pedido novo, para reler a lista de compras
  // E4 (17/11/2026): a data de cada fornecedor dos pedidos com mais de um (a leitura que falha avisa; nunca vale como "uma data só")
  const [linhasEntregasCompras, setLinhasEntregasCompras] = useState<Livre[]>([]);
  const [erroEntregasCompras, setErroEntregasCompras] = useState('');
  // 7.x (15/10/2026): releitura da OP e do histórico que falham aparecem; antes a tela ficava com a linha velha da lista ou com "Nenhum registro de movimentação"
  const [erroOpl, setErroOpl] = useState('');
  const [erroLogs, setErroLogs] = useState('');
  const liberandoRef = useRef(false);
  // 09/12/2026 (pedido do Matheus): o LIBERAR PARA FISCAL abre a conferência dos dados de faturamento (LiberarFiscalModal.tsx), que libera; o e-mail ao Fiscal sai depois
  const [conferindoFiscal, setConferindoFiscal] = useState(false);
  // Seriais dos itens instalados, registrados pelo CQ na auditoria aprovada mais recente (pedido do usuário em 07/10/2026) — migração cq_seriais_dos_itens_instalados
  const [seriaisCq, setSeriaisCq] = useState<Livre | null>(null);
  const [erroSeriaisCq, setErroSeriaisCq] = useState('');
  const [historicoAberto, setHistoricoAberto] = useState(false);
  /**
   * A OP é lida do banco toda vez que o modal abre (28/09/2026).
   *
   * A lista que abre este modal foi carregada uma vez e não sabe do que foi
   * gravado depois — nem por outro setor, nem pela própria pessoa num acesso
   * anterior. Como o modal desmonta ao fechar, reabrir remontava com a linha
   * velha da lista e mostrava o valor antigo.
   *
   * Foi exatamente o que aconteceu na OP 1668: a origem da venda foi salva
   * três vezes seguidas porque, a cada reabertura, a tela dizia "não
   * informada". Estava gravado no banco todas as vezes; quem estava usando é
   * que não tinha como saber.
   *
   * A prop continua servindo para o primeiro desenho, sem piscar a tela.
   */
  const recarregarOpl = async () => {
    if (!oplProp?.id) return;
    const { data: dados, error } = await supabase.from('oples').select('*').eq('id', oplProp.id).maybeSingle();
    setErroOpl(error ? error.message : '');
    const data = dados ? (await anexarValoresDaOp(dados)).op : dados;
    if (data) setOpl(data);
  };
  useEffect(() => { setOpl(oplProp); recarregarOpl(); }, [oplProp?.id]);

  // Pedidos de compra ligados a esta OP — por vínculo direto (oportunidade_id,
  // quando a compra nasceu com vínculo real) ou por número da OP em texto
  // (opl não tem FK pra oples — ver VinculoPicker.tsx/plano de navegação cruzada).
  useEffect(() => {
    if (!opl?.opl && !opl?.crm_oportunidade_id) { setComprasVinculadas([]); return; }
    const filtros = [
      opl?.opl ? `opl.eq.${opl.opl}` : null,
      opl?.crm_oportunidade_id ? `oportunidade_id.eq.${opl.crm_oportunidade_id}` : null,
    ].filter(Boolean).join(',');
    if (!filtros) { setComprasVinculadas([]); return; }
    // Pedido do usuário em 07/10/2026: o status da compra e a previsão de chegada da mercadoria aparecem dentro do card da OP (a previsão é a data_prevista_recebimento que o Compras preenche).
    // E4 (17/11/2026): a previsão é uma por fornecedor quando o pedido tem mais de um (vencedoras, fornecedor, vencedora_id e tem_divergencia montam as entregas)
    supabase.from('pcp_pedidos_compra').select('id,numero_pedido,descricao_material,status_compra,valor_compra,data_prevista_recebimento,fornecedor,vencedoras,vencedora_id,tem_divergencia')
      .or(filtros).order('data_criacao', { ascending: false })
      .then(async ({ data, error }) => {
        // leitura que falha não pode parecer "sem compras vinculadas"
        setErroCompras(error ? error.message : '');
        if (error) return;
        const ent = await lerEntregasDosPedidos(data || []);
        setErroEntregasCompras(ent.erro || '');
        setLinhasEntregasCompras(ent.linhas);
        const comValor = await anexarValoresDosPedidos(data || []);   // V3b: o valor da compra mora em `pcp_pedidos_compra_valores`
        if (comValor.erro) setErroCompras('Não foi possível ler os valores das compras: ' + comValor.erro);
        setComprasVinculadas(comValor.pedidos as PedidoCompra[]);
      });
  }, [opl?.id, opl?.opl, opl?.crm_oportunidade_id, tickCompras]);

  useEffect(() => {
    if (!opl?.id) { setSeriaisCq(null); return; }
    let vivo = true;
    supabase.from('cq_auditorias').select('seriais_instalados, data_auditoria, auditor_nome').eq('opl_id', opl.id).eq('resultado', 'Aprovado')
      .not('seriais_instalados', 'is', null).order('data_auditoria', { ascending: false }).limit(1)
      .then(({ data, error }) => { if (!vivo) return; setErroSeriaisCq(error ? error.message : ''); if (!error) setSeriaisCq((data || [])[0] || null); });
    return () => { vivo = false; };
  }, [opl?.id]);

  // A ficha do veículo do catálogo (marca, nome e faixa de anos) — a OP guarda só o código dela.
  // Lida por id, e não pela lista de fichas ativas, para aparecer mesmo se a ficha for desativada.
  const [fichaVeiculo, setFichaVeiculo] = useState<Livre | null>(null);
  useEffect(() => {
    if (!opl?.veiculo_id) { setFichaVeiculo(null); return; }
    let vivo = true;
    supabase.from('veiculos').select('*').eq('id', opl.veiculo_id).maybeSingle()
      .then(({ data }) => { if (vivo) setFichaVeiculo(data || null); });
    return () => { vivo = false; };
  }, [opl?.veiculo_id]);

  // Auditoria/colaboração (infra global — ver AuditSystem.tsx): este é o modal
  // de "👁 Ver" reutilizado por praticamente todos os módulos (Engenharia, PCP,
  // Almoxarifado, Produção, Comercial/CRM...) — instrumentar aqui uma vez cobre
  // o destaque visual em todos eles de uma vez, sem duplicar por módulo. Cada
  // módulo ainda precisa chamar logChange() nos próprios pontos de gravação
  // (rollout em andamento) — aqui só cobre a gravação que este modal faz.
  const { campoDestaque, marcarComoLido } = useFieldHighlight('oples', opl?.id, currentUser);
  const fecharEMarcarLido = () => { marcarComoLido(); onClose(); };
  // 25/11/2026 (plano de endereços e rotas, Fase 2): a janela da OP tem endereço próprio (`#/op/<número>`), passo no histórico (o Voltar do navegador a fecha), título da aba
  // e se fecha quando o endereço deixa de ser o dela. Fica aqui, e não em cada tela, porque 11 lugares do sistema abrem esta janela. Fechar pelo Voltar também marca como lido.
  useEnderecoDaOp(opl, fecharEMarcarLido);

  // Nem toda tela que abre este modal passa currentUser — cai na sessão salva.
  const usuario = currentUser || (() => { try { return JSON.parse(localStorage.getItem('user') || '{}'); } catch { return {}; } })();
  const podeTrocarNumero = podeAlterarNumeroOplPv(usuario);
  // Admin/Gerente: todos os campos e valores da OP (inclusive status), uma ou o lote
  const podeEditarTudo = podeEditarOplCompleta(usuario);
  // Itens vendidos: o Comercial ajusta até o PCP fechar a BOM (era a Engenharia até a Etapa 18, de 13/10/2026); depois só Admin/Gerente
  const perfilComercial = /comercial|crm|licita/i.test(String(usuario?.perfil || ''));
  const doComercial = perfilComercial || (!!usuario?.nome && usuario.nome === opl?.responsavel_comercial);
  // Onda 3 do Comercial: depois do kit fechado o vendedor também não muda (pede); o gerente muda com motivo
  const podeEditarVendido = podeEditarTudo || (opl?.status_bom !== 'BOM Liberado' && !kitFechado(opl) && doComercial);
  const podePedirMudanca = !podeEditarVendido && doComercial && saiuDoComercial(opl);
  const [editandoVendido, setEditandoVendido] = useState<ItemDemanda[] | null>(null);
  const itensLidosRef = useRef<unknown>([]);   // a lista de quando a edição começou: 0.7 (PLANO_COMERCIAL), só grava se ninguém a mudou
  // 7.x (15/10/2026): a alteração já foi gravada; se o registro dela no histórico falhar, a pessoa precisa saber (antes ficava sem rastro e sem aviso)
  const registrarNoHistorico = async (registro: BancoOp['public']['Tables']['logs_movimentacao_opl']['Insert']) => {
    const { error } = await supabase.from('logs_movimentacao_opl').insert([registro]);
    if (error) alert('A alteração foi salva, mas não ficou registrada no histórico da OP: ' + error.message);
  };
  // "Esta alteração vale para" (16/10/2026): só esta unidade (padrão) ou o lote inteiro — os itens vendidos valem por carro e costumam ser iguais em todos
  const [escopoVendido, setEscopoVendido] = useState<'unidade' | 'lote'>('unidade');
  const salvarVendido = async () => {
    const itens = itensPreenchidos(editandoVendido || []);
    if (!itens.length) { alert('A OP precisa de pelo menos 1 item vendido.'); return; }
    const noLote = escopoVendido === 'lote' && qtdLote > 1;
    if (noLote && !await confirmar(`Aplicar estes itens vendidos nas ${qtdLote} unidades do lote?\n\n${itens.map((v) => `• ${v.quantidade}× ${v.nome}`).join('\n')}\n\nCada unidade fica com esta lista (por carro). Unidade já faturada ou cancelada não é mexida.`)) return;
    const mudouDeFato = !itensIguais(itensLidosRef.current, itens);
    // o motivo do gerente considera todas as unidades que vão mudar, não só a aberta
    let irmasQueMudam: Opl[] = [];
    if (noLote) {
      const outras = await lerOutrasUnidadesDoLote(opl);
      if (outras.erro) { alert(`Não consegui ler as outras unidades do lote (${outras.erro}). Nada foi salvo.`); return; }
      irmasQueMudam = (outras.lista as Opl[]).filter(o => !STATUS_FECHADOS_PARA_LOTE.includes(String(o.status_geral)) && !itensIguais(o.itens_vendidos, itens));
    }
    const quemMuda = [...(mudouDeFato ? [opl as Opl] : []), ...irmasQueMudam];
    const motivoMudanca = quemMuda.length ? await motivoDoGerente(quemMuda, { itens_vendidos: itens }, podeEditarTudo) : '';
    if (motivoMudanca == null) return;
    const antesDaMudanca = { ...opl, itens_vendidos: itensLidosRef.current } as Opl;
    const { erro } = await gravarItensVendidos(String(opl.id), itensLidosRef.current, itens, { travarNoKit: !podeEditarTudo });
    if (erro) { alert(`Não foi possível salvar: ${erro}`); return; }
    await registrarNoHistorico({
      opl_id: opl.id, numero_opl: opl.opl, setor: usuario?.perfil || 'Comercial',
      // a marca de quem separa (Telecom, T2, 22/10/2026) entra no texto: mudar o setor muda quem separa a linha, e isso tem que ficar no histórico
      evento: `Itens vendidos alterados: ${itens.map((v) => `${v.quantidade}× ${v.nome}${v.setor ? ` (separa: ${v.setor})` : ''}`).join('; ')}`
        + ` (antes: ${((itensLidosRef.current || []) as ItemDemanda[]).map((v) => `${v.quantidade}× ${v.nome}`).join('; ') || 'nenhum'})${motivoMudanca ? `. Motivo: ${motivoMudanca}` : ''}`,
      status_anterior: opl.status_geral, status_novo: opl.status_geral,
      usuario_nome: (usuario?.nome || null) as string, usuario_email: usuario?.email || null, data_hora: new Date().toISOString(),
    });
    let outrasUnidades: UnidadeMudada[] = [];
    if (noLote) {
      const r = await aplicarNoLote({ op: opl, mudados: { itens_vendidos: itens }, usuario, ehGerente: podeEditarTudo, origem: 'Itens vendidos alterados (vale para o lote inteiro)', motivo: motivoMudanca, semAviso: true });
      outrasUnidades = r.unidades;
      const outras = r.erroLeitura ? 0 : (r.atualizadas.length + r.iguais + r.puladas.length + r.falhas.length);
      alert(textoDoResultadoLote(r, outras));
    }
    const todasQueMudaram: UnidadeMudada[] = [...(mudouDeFato ? [{ antes: antesDaMudanca, mudados: { itens_vendidos: itens } }] : []), ...outrasUnidades];
    if (todasQueMudaram.length) {
      const avisos = await depoisDaMudanca({ antes: todasQueMudaram[0].antes, mudados: todasQueMudaram[0].mudados, outras: todasQueMudaram.slice(1), usuario, motivo: motivoMudanca, historicoJaGravado: true });
      if (avisos.length) mostrarAviso(avisos.join(' '), 'atencao');
    }
    setEscopoVendido('unidade');
    setEditandoVendido(null);
    await recarregarOpl();      // mostra o que ficou gravado, não o que eu achei que gravei
    recarregarLogs();
  };
  const [editando, setEditando] = useState(false);
  // Copiar OP (pedido do usuário em 23/10/2026): várias OPs iguais, cada uma com o seu número
  const [copiando, setCopiando] = useState(false);
  // Trocar o fluxo da unidade (fluxo misto, M3, 27/10/2026): uma unidade de lote passa de adaptação para envio, ou o contrário, até o Almoxarifado fechar o kit
  const [trocandoFluxo, setTrocandoFluxo] = useState(false);
  const [vendoSaidaConjunta, setVendoSaidaConjunta] = useState(false);   // janela da saída conjunta (11/12/2026)
  const [pedindoTerceiro, setPedindoTerceiro] = useState(false);   // janela "Solicitar serviço de terceiro" desta OP (T2 de Serviços de terceiros, 23/11/2026)
  // 16/11/2026 (pedido do usuário): as atualizações do andamento (com @menção, como a "Nova atualização" das Licitações) abrem de qualquer tela onde a OP é aberta, não só da fila da Produção
  const [atualizando, setAtualizando] = useState(false);
  // Excluir a OP (11/11/2026): só Admin e gerentes, com motivo; a OP some das telas e fica guardada, marcada (ExclusaoDeOp.ts). A função confere o que impede, mostra o que será desligado, pede o motivo e confirma.
  const excluirEstaOp = async () => { if (await excluirOpComMotivo(opl, usuario)) onClose(); };
  const [verDossie, setVerDossie] = useState(false);
  const [editandoLote, setEditandoLote] = useState<Opl[] | null>(null);
  const recarregarLogs = () => supabase.from('logs_movimentacao_opl').select('*').eq('opl_id', opl.id)
    .order('data_hora', { ascending: false }).limit(50).then(({ data, error }) => { setErroLogs(error ? error.message : ''); if (!error) setLogs(data || []); setLoading(false); });
  // 17/11/2026 (pedido do usuário): "Atualizações do andamento" saiu do menu "..." e virou um card acima do histórico, com a última anotação à vista.
  // A janela é a mesma de antes (OplAcompModal); o card só lê quantas anotações há e a mais recente (mesmas chaves da janela: o número da OP e, de reserva, o id).
  const [acomps, setAcomps] = useState<{ total: number; ultima: Livre | null; erro: string }>({ total: 0, ultima: null, erro: '' });
  const recarregarAcomps = () => {
    if (!opl?.opl) return Promise.resolve();
    const chaveNumero = `and(referencia_tipo.eq.op,referencia_id.eq."${String(opl.opl).replace(/"/g, '')}")`;
    const chaveId = `and(referencia_tipo.eq.opl,referencia_id.eq."${String(opl.id).replace(/"/g, '')}")`;
    return supabase.from('op_acompanhamentos').select('id, texto, usuario_nome, setor, criado_em', { count: 'exact' })
      .or(`${chaveNumero},${chaveId}`).order('criado_em', { ascending: false }).limit(1)
      .then(({ data, count, error }) => setAcomps(error ? { total: 0, ultima: null, erro: error.message } : { total: count || 0, ultima: (data || [])[0] || null, erro: '' }));
  };
  useEffect(() => { recarregarAcomps(); }, [opl?.id, opl?.opl]);
  const abrirEdicaoLote = async () => {
    const lote = await lerUnidadesDoLote(opl.opl);
    if (lote.erro) { alert('Não foi possível ler as unidades do lote: ' + lote.erro); return; }
    const ids = lote.lista.map((u) => u.id);
    if (!ids.length) return;
    const { data: dadosLote, error: erroLote } = await supabase.from('oples').select('*').in('id', ids);
    if (erroLote) { alert('Não foi possível ler as unidades do lote: ' + erroLote.message); return; }
    const data = (await anexarValoresDasOps(dadosLote || [])).ops;
    setEditandoLote([...(data || [])].sort((a, b) => String(a.opl).localeCompare(String(b.opl), 'pt-BR', { numeric: true })));
  };

  // Lote: só mostra o "Resumo do lote" se houver unidades /NN desta base
  const [qtdLote, setQtdLote] = useState(0);
  const [verResumoLote, setVerResumoLote] = useState(false);
  const [abrirLote, setAbrirLote] = useState(false);   // a janela do lote inteiro (OpLote.tsx), aberta do detalhe de uma unidade
  const [unidadesDoLote, setUnidadesDoLote] = useState<Livre[]>([]);   // 24/11/2026: a janela de andamento oferece gravar a mesma nota nas outras OPs do lote
  useEffect(() => {
    if (!opl?.opl) { setQtdLote(0); setUnidadesDoLote([]); return; }
    buscarUnidadesDoLote(opl.opl).then(u => { setQtdLote(u.length); setUnidadesDoLote(u); });
  }, [opl?.opl]);

  // Origem da venda (Licitação / Venda direta) — completar nas OPs antigas
  const trocarOrigem = async (nova: string) => {
    if (!nova || nova === opl.origem_venda) return;
    const { error } = await supabase.from('oples').update({ origem_venda: nova }).eq('id', opl.id);
    if (error) { alert('Erro ao salvar a origem: ' + error.message); return; }
    const antes = origemInfo(opl.origem_venda)?.label || 'não informada';
    const depois = origemInfo(nova)?.label || nova;
    await registrarNoHistorico({
      opl_id: opl.id, numero_opl: opl.opl, setor: usuario?.perfil || 'Comercial',
      evento: `Origem da venda: ${antes} → ${depois}.`,
      status_anterior: opl.status_geral, status_novo: opl.status_geral,
      usuario_nome: usuario?.nome || usuario?.email || '—', usuario_email: usuario?.email || null,
      data_hora: new Date().toISOString(),
    });
    await recarregarOpl();
    recarregarLogs();
  };
  const trocarNumero = async () => {
    const novo = await renomearOpl(opl, usuario);
    if (novo) setOpl((o) => ({ ...o, opl: novo }));   // o efeito dos logs recarrega pelo opl.opl
  };

  useEffect(() => {
    if (!opl?.id) return;
    setLoading(true);
    recarregarLogs();
  }, [opl?.id, opl?.opl]);

  // ── Liberar OP para o Fiscal emitir NF ──────────────────────────────────
  // Os números de série agora são informados pelo Almoxarifado no kiting (antes de liberar para o PCP), não mais aqui. O e-mail automático ao Fiscal sai da própria janela
  // de liberação (LiberarFiscalModal.tsx), para valer também na lista, no lote e no reenvio (PLANO_COMERCIAL 0.6, 24/12/2026).
  const confirmarLiberarParaFiscal = () => setConferindoFiscal(true);
  // Depois que a conferência liberou: relê a OP e o histórico
  const depoisDeLiberarAoFiscal = async () => {
    if (liberandoRef.current) return;
    liberandoRef.current = true;
    try {
      const { data: lida } = await supabase.from('oples').select('*').eq('id', opl.id).maybeSingle();
      if (lida?.status_geral !== 'Aguarda Emissao NF') return;   // não foi liberada (a janela já disse por quê)
      const comValor = (await anexarValoresDaOp(lida)).op;
      setOpl(comValor);
      recarregarLogs();
    } finally { liberandoRef.current = false; }
  };

  // Só colunas do tipo date (entrada, recebimento do veículo, previsão, prazos, aceite): o dia vem do texto (R16, 05/10/2026).
  // Antes era `new Date(d)`, que mostrava o dia anterior em 95 de 95 datas conferidas com o banco.
  const fmtDt  = (d: unknown) => diaBR(d);
  const fmtDtH = (d: unknown) => d
    ? new Date(d as string).toLocaleDateString('pt-BR') + ' ' + new Date(d as string).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
    : '—';
  const fmtR$ = (v: unknown) => v != null ? `R$ ${Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}` : '—';

  // Campo depende de campoDestaque (vem do hook useFieldHighlight), entao nao
  // da pra subir pro escopo de modulo como o Sec. O useMemo resolve o mesmo
  // problema: mantem a MESMA identidade de componente entre renders, senao o
  // React trataria cada render como um tipo novo e remontaria os 30 campos do
  // modal a cada mudanca de estado. campoDestaque ja e estavel (useCallback).
  const Campo = useMemo(() =>
    ({ label, value, full = false, field }: { label: string; value: React.ReactNode; full?: boolean; field?: string }) =>
      value != null && value !== '' && value !== false ? (
        <div className={'acn-opl-campo' + (full ? ' cheio' : '')} style={field ? campoDestaque(field) : undefined}>
          <div className="acn-opl-rot">{label}</div>
          <div className="acn-opl-val">{String(value)}</div>
        </div>
      ) : null,
  [campoDestaque]);

  const temServTerceiro = !!opl.servico_terceiro;
  // Suporte a múltiplos tipos (novo) e fallback ao campo único (legado)
  const tiposServ: string[] = Array.isArray(opl.tipos_servico_terceiro) && opl.tipos_servico_terceiro.length
    ? opl.tipos_servico_terceiro
    : (opl.tipo_servico_terceiro ? [opl.tipo_servico_terceiro] : []);
  const obsServTerceiro = opl.obs_servico_terceiro || '';
  // Serviços de terceiros (T2, 23/11/2026): a OP onde a pessoa clicou já vem como a ligação do pedido, travada (o carro não se troca; a janela deixa escolher quais carros da mesma venda levam o serviço).
  // A caixinha "precisa de serviço de terceiro" da OP só sugere o tipo quando marcou UM só, e leva a observação escrita nela. OP cancelada não recebe serviço novo.
  const podePedirTerceiro = opl.status_geral !== 'Cancelado';
  const presetDoServico = {
    ligacao: { tipo: 'op', id: String(opl.id), descricao: `${opl.opl || '—'}${opl.cliente_nome || opl.modelo ? ' — ' + (opl.cliente_nome || opl.modelo) : ''}` },
    bloquearLigacao: true,
    tipoNome: tiposServ.length === 1 ? tiposServ[0] : undefined,
    observacao: obsServTerceiro || undefined,
  };

  // ── Prazos: a lista de datas da OP, com a previsão de entrega em vermelho se já passou e a OP ainda não terminou ──
  const previsaoEntrega = String(opl.data_prevista_entrega || '').slice(0, 10);
  const entregaAtrasada = !!previsaoEntrega && previsaoEntrega < hojeISO() && !['Faturado', 'Cancelado'].includes(opl.status_geral);
  const prazo = (label: string, valor: unknown, field: string, alerta = false) => {
    const v = fmtDt(valor);
    if (!valor || v === '—') return null;
    return (
      <div className={'acn-opl-prazo' + (alerta ? ' atrasado' : '')} style={campoDestaque(field)}>
        <span className="acn-opl-rot">{label}</span><span className="acn-opl-val">{v}{alerta ? ' · atrasada' : ''}</span>
      </div>
    );
  };
  const mostrarFinanceiro = opl.valor_total != null || opl.valor_mao_de_obra != null || opl.valor_mao_de_obra_serralheria != null;
  const mostrarFaturamento = !!(opl.cnpj_faturamento || opl.razao_social_faturamento || opl.centro_custo || opl.observacoes_faturamento);
  const logsVisiveis = historicoAberto ? logs : logs.slice(0, 5);
  const fatos = [opl.cliente_nome, opl.modelo || opl.veiculo, opl.quantidade ? `${opl.quantidade} ${soEnvio(opl.fluxo_entrega) ? 'un' : 'veíc.'}` : null].filter(Boolean);

  return (
    <div className="acn-opl-overlay">
      {abrirLote && (
        <Suspense fallback={null}>
          <ModalLote base={baseDoLote(opl.opl)} currentUser={usuario} onClose={() => setAbrirLote(false)} />
        </Suspense>
      )}
      {conferindoFiscal && (
        <Suspense fallback={null}>
          <LiberarFiscalModal ids={[opl.id]} currentUser={usuario} onClose={() => setConferindoFiscal(false)} onLiberadas={() => { void depoisDeLiberarAoFiscal(); }} />
        </Suspense>
      )}
      {verResumoLote && <ResumoLoteModal opl={opl.opl} onClose={() => setVerResumoLote(false)} verValores={podeVerValores(usuario)} />}
      {copiando && <CopiarOpModal origem={opl} currentUser={usuario} onClose={() => setCopiando(false)} />}
      {atualizando && (
        <OplAcompModal
          referenciaId={opl.opl}
          outrasChaves={[{ tipo: 'opl', id: String(opl.id) }]}
          irmas={unidadesDoLote.map((u) => ({ numero: String(u.opl), desc: `OP ${u.opl}${u.cliente_nome ? ' — ' + u.cliente_nome : ''}` }))}
          referenciaDesc={`OP ${opl.opl}${opl.cliente_nome ? ' — ' + opl.cliente_nome : ''}`}
          referenciaType="op"
          setor={String(usuario?.perfil || 'Sistema').replace(/^Gerente\s+/i, '')}
          currentUser={usuario}
          onClose={() => { setAtualizando(false); recarregarLogs(); recarregarAcomps(); }}
        />
      )}
      {trocandoFluxo && <TrocarFluxoModal op={opl} currentUser={usuario} onClose={() => setTrocandoFluxo(false)} onTrocada={() => { recarregarOpl(); recarregarLogs(); }} />}
      {pedindoCompra && (
        <Suspense fallback={null}>
          {/* a compra nasce ligada à OP (vínculo 'op' + número da OP) e aparece na lista "Compras desta OP"; em lote, a janela oferece multiplicar pelo número de veículos */}
          <ModalSolicitarCompra currentUser={usuario} titulo={`Solicitar compra — OP ${opl.opl}`}
            subtitulo="O pedido vai para o Compras ligado a esta OP: ele aparece aqui, com o andamento."
            valorInicial={{ titulo: `Compra para a OP ${opl.opl}${opl.cliente_nome ? ' — ' + opl.cliente_nome : ''}`, vinculo: { tipo: 'op', id: String(opl.id), descricao: `${opl.opl}${opl.cliente_nome || opl.modelo ? ' — ' + (opl.cliente_nome || opl.modelo) : ''}` } }}
            origemSetor={String(usuario?.perfil || 'Sistema').replace(/^Gerente\s+/i, '')} opl={opl.opl} contexto={`OP ${opl.opl}`}
            unidadesDoLote={qtdLote} itensVendidos={Array.isArray(opl.itens_vendidos) ? opl.itens_vendidos : []}
            onClose={() => setPedindoCompra(false)}
            onCriada={(r: Livre) => { setAvisoCompra(`Requisição ${r.numero_pedido} enviada ao Compras, ligada à OP ${opl.opl}.`); setTickCompras(t => t + 1); }} />
        </Suspense>
      )}
      {vendoSaidaConjunta && (
        <JanelaDaSaidaConjunta op={opl} currentUser={usuario} onClose={() => setVendoSaidaConjunta(false)} onMudou={() => { recarregarOpl(); recarregarLogs(); }} />
      )}
      {pedindoTerceiro && (
        <Suspense fallback={null}>
          <SolicitarServicoDeTerceiro currentUser={usuario} preset={presetDoServico} onClose={() => setPedindoTerceiro(false)} aoPedido={() => setPedindoTerceiro(false)} />
        </Suspense>
      )}
      {editando && (
        <ModalEditarOpl opl={opl} currentUser={usuario} onClose={() => setEditando(false)}
          onSalvo={(nova: Opl) => { setOpl(nova); setEditando(false); recarregarLogs(); }} />
      )}
      {editandoLote && (
        <ModalEditarOplLote ops={editandoLote} currentUser={usuario} onClose={() => setEditandoLote(null)}
          onSalvo={async () => {
            setEditandoLote(null);
            const { data: dadosOp } = await supabase.from('oples').select('*').eq('id', opl.id).maybeSingle();
            const data = dadosOp ? (await anexarValoresDaOp(dadosOp)).op : dadosOp;
            if (data) setOpl(data);
            recarregarLogs();
          }} />
      )}
      {verDossie && (
        <Suspense fallback={null}>
          <ModalDossieOp op={opl} onClose={() => setVerDossie(false)} />
        </Suspense>
      )}
      <div className="acn-opl" role="dialog" aria-label={`OP ${opl.opl}`}>

        {/* ── Cabeçalho: quem é a OP, o essencial em uma linha, o status e as ações agrupadas ── */}
        <header className="acn-opl-cab acn-opl-cab-op">
          <div className="acn-opl-cab-txt">
            <div className="acn-opl-cab-sup">{opl.faturamento_empresa || 'ACN'} · {opl.tipo_projeto || 'OP'}</div>
            <div className="acn-opl-cab-tit">
              <span>OP {opl.opl}</span>
              <OrigemVendaBadge origem={opl.origem_venda} />
              <Selo status={opl.status_geral || 'Sem status'} />
            </div>
            {fatos.length > 0 && <div className="acn-opl-cab-fatos">{fatos.join(' · ')}{previsaoEntrega && <span className={entregaAtrasada ? 'acn-txt-erro' : undefined}> · entrega {fmtDt(opl.data_prevista_entrega)}{entregaAtrasada ? ' (atrasada)' : ''}</span>}</div>}
          </div>
          <div className="acn-opl-cab-acoes">
            <Botao variante="primario" icone={mdiBookOpenPageVariantOutline} onClick={() => setVerDossie(true)}
              title="Tudo que está ligado a esta OP: demandas, compras, frete, engenharia, qualidade e linha do tempo — com PDF">Dossiê</Botao>
            <BotaoPausarOp op={opl} currentUser={usuario} onMudou={() => { recarregarOpl(); recarregarLogs(); }} />
            {/* o link desta OP, para colar numa mensagem ou e-mail (Fase 2 do plano de endereços, 25/11/2026): abre direto nesta janela, em qualquer tela */}
            <Botao variante="discreto" icone={mdiLink} onClick={() => copiarLinkDaOpComAviso(opl)} title="Copiar o link desta OP para colar numa mensagem ou e-mail" aria-label="Copiar o link desta OP"><span className="acn-opl-cab-rot">Copiar link</span></Botao>
            <MenuAcoes rotulo="Mais ações da OP" itens={[
              { rotulo: 'Editar OP', icone: mdiPencilOutline, onClick: () => setEditando(true), oculto: !podeEditarTudo },
              { rotulo: 'Editar lote', icone: mdiPencilBoxMultipleOutline, onClick: abrirEdicaoLote, oculto: !(podeEditarTudo && qtdLote > 1) },
              { rotulo: `Abrir o lote (${qtdLote})`, icone: mdiLinkVariant, onClick: () => setAbrirLote(true), oculto: qtdLote <= 1 },
              { rotulo: `Resumo do lote (${qtdLote})`, icone: mdiFormatListNumbered, onClick: () => setVerResumoLote(true), oculto: qtdLote <= 1 },
              { rotulo: 'Alterar o número da OP', icone: mdiPencilOutline, onClick: trocarNumero, oculto: !podeTrocarNumero },
              // quem abre OP (Admin, gerentes e a equipe de Comercial/CRM e Licitações, que valem como gerente do setor); a cópia nasce como OP nova, no PCP
              { rotulo: 'Copiar OP', icone: mdiContentCopy, onClick: () => setCopiando(true), oculto: !podeCopiarOp(usuario) },
              // só a unidade de um lote (o fluxo misto nasce no lote) e quem tem poder de gerente; a janela confere a etapa e explica quando não dá
              // saída conjunta (11/12/2026): o Comercial pede que esta OP de envio saia no mesmo dia que outras (cada uma com o seu frete); quem já está num grupo vê o grupo
              { rotulo: opl?.saida_conjunta_id ? 'Ver a saída conjunta' : 'Sair no mesmo dia com outras OPs', icone: mdiTruckFastOutline, onClick: () => setVendoSaidaConjunta(true),
                oculto: !podeAbrirSaidaConjunta(opl) || (!opl?.saida_conjunta_id && !podePedirSaidaConjunta(usuario)) },
              { rotulo: 'Trocar o fluxo desta unidade', icone: mdiSwapHorizontal, onClick: () => setTrocandoFluxo(true), oculto: !(temPoderDeGerente(usuario) && qtdLote > 1 && ehUnidadeDeLote(opl?.opl)) },
              // qualquer pessoa pede (decidido em 22/11/2026): película, plotagem, pintura, lavagem e afins feitos por quem é de fora; o quadro está em Serviços de terceiros
              { rotulo: 'Solicitar serviço de terceiro', icone: mdiAccountWrenchOutline, onClick: () => setPedindoTerceiro(true), oculto: !podePedirTerceiro },
              // só Admin e gerentes de verdade (a equipe do Comercial, que vale como gerente do setor, não exclui); o banco confere o perfil de novo
              { rotulo: 'Excluir OP', icone: mdiDeleteOutline, onClick: excluirEstaOp, perigo: true, oculto: !podeExcluirOp(usuario) },
            ]} />
            <BotaoFechar onClick={fecharEMarcarLido} />
          </div>
        </header>

        <div className="acn-opl-corpo">
        {/* ── Situação: onde está agora, o andamento e o que pede ação (rola junto com o resto; o cabeçalho é que fica fixo) ── */}
        <div className="acn-opl-situacao">
          {erroOpl && <div className="acn-opl-aviso erro">Não foi possível atualizar os dados desta OP ({erroOpl}). Estão aparecendo os da lista, que podem estar desatualizados.</div>}
          <FaixaOpPausada op={opl} currentUser={usuario} onMudou={() => { recarregarOpl(); recarregarLogs(); }} />
          <FaixaSaidaConjunta op={opl} currentUser={usuario} onMudou={() => { recarregarOpl(); recarregarLogs(); }} />
          {/* 11/12/2026: OP de garantia: quem abre precisa saber logo que não é venda */}
          {ehOpDeGarantia(opl) && <div className="acn-opl-aviso erro" data-teste="faixa-op-de-garantia"><strong>OP de GARANTIA:</strong> material enviado ao cliente sem cobrança (valor zero, não gera comissão). Depois do frete vai direto ao Fiscal, que emite a nota de remessa em garantia; não passa pela liberação do Comercial.</div>}
          <OndeEstaAgoraAuto op={opl} onAbrirDossie={() => setVerDossie(true)} onAbrirFrete={podeAbrirFrete(usuario) ? abrirFretePeloEndereco : null} />
          {/* 16/12/2026: os seriais à vista logo no alto da janela, em qualquer etapa (antes ficavam no fim do cartão dos itens) */}
          <SeriaisDaOp texto={opl.seriais_equipamentos} />
          {opl.status_geral !== 'Cancelado' && <OplProgressBar status={opl.status_geral} op={opl} />}

          {/* LIBERAR PARA FISCAL (aparece automaticamente quando aguardando) */}
          {aguardaLiberacaoComercial(opl.status_geral) && (
            <div className="acn-opl-aviso ok">
              <div className="acn-opl-aviso-txt">
                {/* "Aprovado pelo CQ" só quando passou pelo CQ: OP de envio não passa (Etapa 5.1, 29/09/2026) */}
                <strong>✅ {opl.resultado_cq === 'Aprovado' ? 'APROVADO PELO CQ — ' : ''}AGUARDANDO LIBERAÇÃO COMERCIAL</strong>
                <span>Esta OP está pronta. Libere para o Fiscal emitir a Nota Fiscal.</span>
                {!opl.seriais_equipamentos && <span className="acn-txt-atencao">⚠️ Números de série ainda não informados pelo Almoxarifado no kiting.</span>}
              </div>
              <Botao variante="primario" onClick={confirmarLiberarParaFiscal} disabled={liberando}>{liberando ? 'Liberando...' : '🟡 LIBERAR PARA FISCAL'}</Botao>
            </div>
          )}

          {/* Alerta serviço de terceiro */}
          {temServTerceiro && (
            <div className="acn-opl-aviso atencao">
              <span className="acn-opl-aviso-ico">⚠️</span>
              <div className="acn-opl-aviso-txt">
                <strong>NECESSITA SERVIÇO DE TERCEIRO</strong>
                <span className="acn-opl-chips">{tiposServ.map(t => <span key={t} className="acn-opl-chip">{t}</span>)}</span>
                {obsServTerceiro && <span>Obs: {obsServTerceiro}</span>}
              </div>
              {/* a caixinha só avisa que a OP precisa; o botão abre o pedido já ligado a ela (T2 de Serviços de terceiros, 23/11/2026) */}
              {podePedirTerceiro && <Botao pequeno variante="secundario" icone={mdiAccountWrenchOutline} onClick={() => setPedindoTerceiro(true)}>Solicitar o serviço</Botao>}
            </div>
          )}
        </div>

          {/* ═════════ Coluna principal: o que é e o que tem que ser feito ═════════ */}
          <div className="acn-opl-col">

            {/* ── Itens: vendido × BOM × separado, fotos de chegada e seriais ── */}
            <section className="acn-opl-card">
              <header className="acn-opl-card-cab"><span>📦 Itens da OP — vendido × BOM × separado no kit</span></header>
              <div className="acn-opl-card-corpo">
                {editandoVendido ? (
                  <div>
                    <SeletorEscopo opl={opl.opl} tamanho={qtdLote} valor={escopoVendido} onChange={setEscopoVendido} />
                    <ItensVendidosEditor itens={editandoVendido} onChange={setEditandoVendido} crmId={opl.crm_oportunidade_id || null} unidades={qtdLote > 1 ? qtdLote : 1}
                      comSetor={ehEnvioDeMaterial(opl) || ehFluxoDeAdaptacao(opl)} setorPadrao={setorPadraoDaVenda(opl)} />
                    <div className="acn-opl-botoes">
                      <Botao data-acn-parte variante="primario" onClick={salvarVendido}>{escopoVendido === 'lote' && qtdLote > 1 ? `Salvar nas ${qtdLote} unidades` : 'Salvar itens vendidos'}</Botao>
                      <Botao onClick={() => { setEscopoVendido('unidade'); setEditandoVendido(null); }}>Cancelar</Botao>
                    </div>
                  </div>
                ) : (
                  <>
                    {/* Como o carro chegou — tirado na abertura da OP. É o que resolve discussão de avaria no fim do serviço (28/09/2026). */}
                    {(opl.fotos_veiculo || []).length > 0 && (
                      <div className="acn-opl-bloco">
                        <div className="acn-opl-rot">📷 Como o carro chegou ({opl.fotos_veiculo.length})</div>
                        <FotosVeiculoVer fotos={opl.fotos_veiculo} tamanho={72} />
                      </div>
                    )}
                    <QuadroItensOp opl={opl} />
                    {!(opl.itens_vendidos || []).length && !(opl.bom_itens || []).length && (
                      <div className="acn-ajuda">Sem itens vendidos nem BOM registrados.</div>
                    )}
                    {/* as respostas sobre o carro e a linha de botões: "Editar itens vendidos" e, ao lado, responder ou corrigir as respostas (07/12/2026) */}
                    <RespostasDaOp op={opl} resumo acoes={podeEditarVendido ? (
                      <Botao pequeno icone={mdiPencilOutline} onClick={() => { itensLidosRef.current = opl.itens_vendidos; setEditandoVendido((opl.itens_vendidos || []).length ? opl.itens_vendidos : []); }}>
                        {(opl.itens_vendidos || []).length ? 'Editar itens vendidos' : 'Informar itens vendidos'}
                      </Botao>
                    ) : podePedirMudanca ? <BotaoPedirMudanca op={opl} currentUser={usuario} /> : undefined} />
                  </>
                )}

                {/* Seriais dos itens instalados (informados pelo CQ na auditoria aprovada) */}
                {erroSeriaisCq && <div className="acn-opl-aviso erro">Não foi possível ler os seriais do CQ ({erroSeriaisCq}).</div>}
                {seriaisCq && Array.isArray(seriaisCq.seriais_instalados) && seriaisCq.seriais_instalados.length > 0 && (
                  <div className="acn-opl-bloco">
                    <div className="acn-opl-rot">🔎 Seriais dos itens instalados (CQ · {seriaisCq.auditor_nome || '—'} · {fmtDtH(seriaisCq.data_auditoria)})</div>
                    <table className="acn-opl-tab">
                      <thead><tr><th>Item</th><th>Qtd</th><th>Seriais</th></tr></thead>
                      <tbody>
                        {seriaisCq.seriais_instalados.map((s: Livre, k: number) => (
                          <tr key={k}>
                            <td>{s.item}</td><td>{s.quantidade}</td>
                            <td>{s.sem_serial ? <span className="acn-fraco">sem serial — {s.motivo || 'sem motivo'}</span> : (s.seriais || []).join(', ')}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </section>

            {/* ── Compras ligadas a esta OP: material que vai chegar ── */}
            {erroCompras && <div className="acn-opl-aviso erro">Não foi possível ler as compras vinculadas ({erroCompras}). Isso não quer dizer que não existam.</div>}
            {erroEntregasCompras && <div className="acn-opl-aviso erro">Não foi possível ler a data de cada fornecedor ({erroEntregasCompras}). Nas compras de vários fornecedores a data mostrada é a mais distante.</div>}
            {/* o cartão aparece sempre: é onde mora o botão de pedir compra (OP cancelada só consulta) */}
            {(
              <section className="acn-opl-card">
                <header className="acn-opl-card-cab">
                  <span>🛒 Compras vinculadas ({comprasVinculadas.length})</span>
                  {opl.status_geral !== 'Cancelado' && (
                    <Botao pequeno variante="secundario" icone={mdiCartOutline} onClick={() => { setAvisoCompra(''); setPedindoCompra(true); }}
                      title="Pedir ao Compras um material para esta OP: o pedido fica ligado a ela">Solicitar compra</Botao>
                  )}
                </header>
                {avisoCompra && <div className="acn-opl-aviso ok">{avisoCompra}</div>}
                {!comprasVinculadas.length && !erroCompras && <div className="acn-opl-card-corpo"><div className="acn-ajuda acn-centro">Nenhuma compra pedida para esta OP ainda.</div></div>}
                {comprasVinculadas.length > 0 && <div className="acn-opl-card-corpo acn-opl-compras">
                  {comprasVinculadas.map(c => (
                    <button key={c.id} type="button" className="acn-opl-compra" onClick={() => abrirVinculo({ tipo: 'compra', id: c.id, descricao: c.numero_pedido! })}>
                      <span className="acn-opl-compra-nome">🔗 {c.numero_pedido} — {nomeDoPedido(c)}</span>
                      <span className="acn-opl-compra-meta">
                        {currentUser?.ver_valores !== false && c.valor_compra != null && <span className="acn-txt-ok">{fmtR$(c.valor_compra)}</span>}
                        {(() => {
                          // Recebida ou descartada não tem mais "chegada" a esperar; nas demais, a previsão vira data (vermelha se já passou) ou "sem previsão"
                          const encerrada = c.status_compra === 'Recebido' || c.status_compra === 'Descartada';
                          if (encerrada) return null;
                          // E4: compra com mais de um fornecedor mostra a data (e o que já chegou) de cada um; uma só, como sempre foi
                          if (temEntrega(c) && !erroEntregasCompras && chegadaDoPedido(c, linhasEntregasCompras, hojeISO()).varias) {
                            return <span className="acn-opl-compra-forn" title="Previsão de chegada de cada fornecedor"><span className="acn-fraco">Chega</span> <PrevisaoDoPedido pedido={c} linhas={linhasEntregasCompras} /></span>;
                          }
                          const prev = c.data_prevista_recebimento ? String(c.data_prevista_recebimento).slice(0, 10) : '';
                          const atrasada = !!prev && prev < hojeISO();
                          return (
                            <span title="Previsão de chegada da mercadoria" className={!prev ? 'acn-fraco' : atrasada ? 'acn-txt-erro' : undefined}>
                              {prev ? `Chega ${prev.split('-').reverse().join('/')}${atrasada ? ' (atrasada)' : ''}` : 'sem previsão'}
                            </span>
                          );
                        })()}
                        <Selo status={c.status_compra} />
                      </span>
                    </button>
                  ))}
                </div>}
              </section>
            )}

            {/* ── O que fazer e como: serviços, especificações e observações ── */}
            {(opl.resumo_servicos || opl.especificacoes || opl.observacoes_comercial || opl.observacoes || opl.observacoes_atencao) && (
              <section className="acn-opl-card">
                <header className="acn-opl-card-cab"><span>🔧 Serviços, especificações e observações</span></header>
                <div className="acn-opl-card-corpo">
                  {opl.observacoes_atencao && (
                    <div className="acn-opl-bloco"><div className="acn-opl-rot acn-txt-erro">⚠️ Atenção</div><div className="acn-opl-texto vermelho"><Linkify text={opl.observacoes_atencao} /></div></div>
                  )}
                  {opl.resumo_servicos && (
                    <div className="acn-opl-bloco"><div className="acn-opl-rot">🔧 Resumo dos serviços a serem executados</div><div className="acn-opl-texto verde"><Linkify text={opl.resumo_servicos} /></div></div>
                  )}
                  {opl.especificacoes && (
                    <div className="acn-opl-bloco"><div className="acn-opl-rot">📐 Especificações</div><div className="acn-opl-texto"><Linkify text={opl.especificacoes} /></div></div>
                  )}
                  {opl.observacoes_comercial && (
                    <div className="acn-opl-bloco"><div className="acn-opl-rot">Observações comerciais</div><div className="acn-opl-texto"><Linkify text={opl.observacoes_comercial} /></div></div>
                  )}
                  {opl.observacoes && (
                    <div className="acn-opl-bloco"><div className="acn-opl-rot">Observações gerais</div><div className="acn-opl-texto"><Linkify text={opl.observacoes} /></div></div>
                  )}
                </div>
              </section>
            )}

            {/* ── Documentos anexados ── */}
            <section className="acn-opl-card">
              <header className="acn-opl-card-cab"><span>📎 Documentos anexados</span></header>
              <div className="acn-opl-card-corpo"><AnexosOPSection oplId={opl.id} semFotosDoEnvio={terminaEmEnvio(opl.fluxo_entrega) || opl.tipo_projeto === TIPO_VENDA_ENVIO} /></div>
            </section>

            {/* ── Fotos da mercadoria enviada (07/12/2026): só na OP que termina em envio ── */}
            {(terminaEmEnvio(opl.fluxo_entrega) || opl.tipo_projeto === TIPO_VENDA_ENVIO) && (
              <section className="acn-opl-card">
                <header className="acn-opl-card-cab"><span>📦 Fotos do envio</span></header>
                <div className="acn-opl-card-corpo"><FotosDoEnvioDaOp opl={opl} usuario={usuario} /></div>
              </section>
            )}

            {/* ── Atualizações do andamento: observação sobre a OP, com @menção; a última à vista e a janela completa no botão ── */}
            <section className="acn-opl-card">
              <header className="acn-opl-card-cab">
                <span>💬 Atualizações do andamento{acomps.total ? ` (${acomps.total})` : ''}</span>
                <Botao pequeno variante="secundario" icone={mdiMessageTextOutline} onClick={() => setAtualizando(true)}
                  title="Registrar uma observação ou atualização sobre a OP, marcar pessoas com @ e ler as anteriores">
                  {acomps.total ? 'Ver todas e registrar' : 'Registrar atualização'}
                </Botao>
              </header>
              <div className="acn-opl-card-corpo">
                {acomps.erro ? (
                  <div className="acn-opl-aviso erro">Não foi possível ler as atualizações do andamento ({acomps.erro}). Isso não quer dizer que não existam.</div>
                ) : !acomps.ultima ? (
                  <div className="acn-ajuda acn-centro">Nenhuma atualização registrada. Use o botão acima para anotar o andamento e marcar pessoas com @.</div>
                ) : (
                  <div className="acn-opl-bloco">
                    <div className="acn-opl-rot">Última · {fmtDtH(acomps.ultima.criado_em)}{acomps.ultima.usuario_nome ? ` · ${acomps.ultima.usuario_nome}` : ''}{acomps.ultima.setor ? ` (${acomps.ultima.setor})` : ''}</div>
                    <div className="acn-opl-texto"><Linkify text={acomps.ultima.texto} /></div>
                  </div>
                )}
              </div>
            </section>

            {/* ── Histórico de movimentações: as 5 últimas à vista, o resto sob demanda ── */}
            <section className="acn-opl-card">
              <header className="acn-opl-card-cab">
                <span>📋 Histórico de movimentações{logs.length ? ` (${logs.length})` : ''}</span>
                {logs.length > 5 && <Botao pequeno variante="discreto" onClick={() => setHistoricoAberto(v => !v)}>{historicoAberto ? 'Mostrar só as últimas 5' : `Ver todas (${logs.length})`}</Botao>}
              </header>
              <div className="acn-opl-card-corpo">
                {loading ? (
                  <div className="acn-ajuda acn-centro">Carregando...</div>
                ) : erroLogs ? (
                  <div className="acn-opl-aviso erro">Não foi possível ler o histórico de movimentações ({erroLogs}). Isso não quer dizer que não exista.</div>
                ) : logs.length === 0 ? (
                  <div className="acn-ajuda acn-centro">Nenhum registro de movimentação.</div>
                ) : (
                  <table className="acn-opl-tab">
                    <thead><tr><th>Data/Hora</th><th>Setor</th><th>Evento</th><th>Operador</th></tr></thead>
                    <tbody>
                      {logsVisiveis.map((l, k) => (
                        <tr key={l.id || k}>
                          <td className="acn-opl-nowrap">{fmtDtH(l.data_hora)}</td>
                          <td>{l.setor || '—'}</td>
                          <td title={l.evento}>{l.evento || '—'}</td>
                          <td>{l.usuario_nome ? <span className="acn-opl-chip claro">{l.usuario_nome}</span> : <span className="acn-fraco">—</span>}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </section>
          </div>

          {/* ═════════ Coluna lateral: quem, quando, onde e quanto ═════════ */}
          <aside className="acn-opl-col lateral">

            {/* ── Identificação ── */}
            <section className="acn-opl-card">
              <header className="acn-opl-card-cab"><span>🔍 Identificação</span></header>
              <div className="acn-opl-card-corpo acn-opl-campos">
                <Campo label="Número OP"         value={opl.opl} />
                <div className="acn-opl-campo">
                  <div className="acn-opl-rot">Origem da venda</div>
                  {podeEditarOrigem(usuario) ? (
                    <select className={'acn-input acn-opl-sel' + (opl.origem_venda ? '' : ' pendente')} value={opl.origem_venda || ''} onChange={e => trocarOrigem(e.target.value)}>
                      {!opl.origem_venda && <option value="">— informar —</option>}
                      {ORIGENS.map(o => <option key={o.valor} value={o.valor}>{o.emoji} {o.label}</option>)}
                    </select>
                  ) : (
                    <OrigemVendaBadge origem={opl.origem_venda} />
                  )}
                </div>
                <Campo label="Empresa"           value={opl.faturamento_empresa} />
                <Campo label="Tipo de Projeto"   value={opl.tipo_projeto} />
                <Campo label="Cliente"           value={opl.cliente_nome} full />
                <Campo label="CPF/CNPJ do cliente" value={formatarDocumento(opl.cliente_documento)} field="cliente_documento" />
                <Campo label="Cliente final"     value={opl.cliente_final} field="cliente_final" />
                <Campo label="Vendedor"          value={opl.vendedor} field="vendedor" />
                <Campo label="Canal de venda"    value={opl.canal_venda} field="canal_venda" />
                <Campo label="Edital"            value={opl.edital} field="edital" />
                <Campo label="Nº da proposta"    value={opl.proposta} field="proposta" />
                {opl.crm_oportunidade_id && (
                  <div className="acn-opl-campo">
                    <div className="acn-opl-rot">Proposta</div>
                    <BotaoLink onClick={() => abrirVinculo({ tipo: 'pv', id: opl.crm_oportunidade_id, descricao: opl.opl })}>🔗 Proposta CRM</BotaoLink>
                  </div>
                )}
                <Campo label="NF-e (material)"   value={opl.numero_nf} />
                {opl.numero_nf_servico && <Campo label="NFS-e (serviço)" value={opl.numero_nf_servico} />}
                <Campo label="Criado por"        value={opl.criado_por_nome || opl.criado_por} />
                {/* a coluna é data_criacao; "criado_em" não existe em oples e o campo saía sempre vazio (29/09/2026) */}
                <Campo label="Cadastrado em"     value={fmtDtH(opl.data_criacao || opl.criado_em)} />
              </div>
            </section>

            {/* ── Prazos ── */}
            <section className="acn-opl-card">
              <header className="acn-opl-card-cab"><span>📅 Prazos</span></header>
              <div className="acn-opl-card-corpo acn-opl-prazos">
                {prazo('Data de entrada', opl.data_entrada, 'data_entrada')}
                {prazo('Previsão de chegada do veículo', opl.data_chegada_veiculo, 'data_chegada_veiculo')}
                {/* 24/11/2026: a chegada de verdade (botão "Veículo chegou à matriz") e o prazo em dias que o Comercial deu na abertura; a entrega é chegada + dias */}
                {prazo('Chegada do veículo à matriz', opl.veiculo_chegou_em ? diaEmBrasilia(opl.veiculo_chegou_em) : null, 'veiculo_chegou_em')}
                {opl.prazo_dias_apos_chegada != null && (
                  <div className="acn-opl-prazo" style={campoDestaque('prazo_dias_apos_chegada')}>
                    <span className="acn-opl-rot">Prazo após a chegada</span><span className="acn-opl-val">{opl.prazo_dias_apos_chegada} dia(s)</span>
                  </div>
                )}
                {prazo('Aceite do cliente', opl.data_aceite_cliente, 'data_aceite_cliente')}
                {prazo('Prazo entrega produção', opl.prazo_entrega_producao, 'prazo_entrega_producao')}
                {prazo('Prazo entrega comercial', opl.prazo_entrega_comercial, 'prazo_entrega_comercial')}
                {prazo('Previsão de entrega', opl.data_prevista_entrega, 'data_prevista_entrega', entregaAtrasada)}
                {!opl.data_entrada && !opl.data_chegada_veiculo && !opl.data_aceite_cliente && !opl.prazo_entrega_producao && !opl.prazo_entrega_comercial && !opl.data_prevista_entrega && (
                  <div className="acn-ajuda">Nenhum prazo registrado.</div>
                )}
                <Campo label="🛡️ Prazo de Garantia" value={opl.prazo_garantia} field="prazo_garantia" />
              </div>
            </section>

            {/* ── Veículo (ou envio) e rota da entrega ── */}
            <section className="acn-opl-card">
              <header className="acn-opl-card-cab"><span>{soEnvio(opl.fluxo_entrega) ? '📦 Envio' : '🚗 Veículo e entrega'}</span></header>
              <div className="acn-opl-card-corpo">
                {/* 24/11/2026: o SAC (ou o PCP, a Adaptação e o Comercial) registra aqui que o carro entrou no pátio; ver ChegadaDoVeiculo.ts */}
                <ChegadaDoVeiculo opl={opl} usuario={usuario} aoRegistrar={() => { recarregarOpl(); recarregarLogs(); recarregarAcomps(); }} />
                <ChegadaDoLote opl={opl} usuario={usuario} aoRegistrar={() => { recarregarOpl(); recarregarLogs(); recarregarAcomps(); }} />
                {/* Comercial, Onda 4: a data prometida ao cliente, separada da previsão da fábrica */}
                <BlocoPrometida opl={opl} usuario={usuario} aoMudar={() => { recarregarOpl(); recarregarLogs(); }} />
                <TelaSobDemanda chave={opl.id}><QuadroRemessaDaOp key={opl.id} opl={opl} currentUser={usuario} /></TelaSobDemanda>
                {/* quem paga o frete só aparece em OP que sai daqui embalada */}
                {(terminaEmEnvio(opl.fluxo_entrega) || opl.tipo_projeto === TIPO_VENDA_ENVIO) && (
                  <div className="acn-opl-bloco"><SeloFrete o={opl} /></div>
                )}
                <div className="acn-opl-campos">
                  <Campo label="Veículo (catálogo)"        value={fichaVeiculo ? textoVeiculo(fichaVeiculo) : null} field="veiculo_id" full />
                  <Campo label="Modelo"                    value={opl.modelo} field="modelo" />
                  <Campo label="Chassi"                    value={opl.chassi} field="chassi" />
                  <Campo label="Placa"                     value={opl.placa} field="placa" />
                  <Campo label="Equipamento / Veículo"     value={opl.veiculo} field="veiculo" />
                  <Campo label="Local de instalação"       value={opl.local_instalacao} field="local_instalacao" />
                  <Campo label={soEnvio(opl.fluxo_entrega) ? "Quantidade" : "Qtd. Veículos"} value={opl.quantidade} field="quantidade" />
                  {/* Rota da entrega: fluxo, destino e frete (cadastrados na criação e na edição) */}
                  <Campo label="🚦 Fluxo de entrega"       value={opl.fluxo_entrega ? fluxoLabel(opl.fluxo_entrega) : null} field="fluxo_entrega" />
                  <Campo label="Cidade / UF de entrega"    value={[opl.destino_cidade, opl.destino_uf].filter(Boolean).join(' / ') || null} field="destino_cidade" />
                  <Campo label="CEP de entrega"            value={opl.destino_cep} field="destino_cep" />
                  <Campo label="🚚 Frete (CIF/FOB)"        value={opl.frete_responsavel} field="frete_responsavel" />
                  <Campo label="Observações do envio"      value={opl.envio_obs} field="envio_obs" full />
                </div>
              </div>
            </section>

            {/* ── Quem cuida: responsáveis, equipe e status por setor ── */}
            <section className="acn-opl-card">
              <header className="acn-opl-card-cab"><span>👥 Responsáveis e situação por setor</span></header>
              <div className="acn-opl-card-corpo">
                <div className="acn-opl-campos">
                  <Campo label="Comercial"    value={opl.responsavel_comercial || opl.criado_por_nome} field="responsavel_comercial" />
                  <Campo label="Engenharia"   value={opl.responsavel_engenharia} field="responsavel_engenharia" />
                  <Campo label="Almoxarifado" value={opl.responsavel_almox} field="responsavel_almox" />
                  <Campo label="Produção"     value={opl.responsavel_producao} field="responsavel_producao" />
                  <Campo label="Fiscal"       value={opl.responsavel_fiscal} field="responsavel_fiscal" />
                  <Campo label="Qualidade"    value={opl.responsavel_qualidade} field="responsavel_qualidade" />
                </div>
                <div className="acn-opl-campos acn-opl-status-setor">
                  <Campo label="Status geral" value={opl.status_geral} field="status_geral" />
                  <Campo label="Status BOM"   value={opl.status_bom} field="status_bom" />
                  <Campo label="Status Almox" value={opl.status_almox} field="status_almox" />
                </div>
                {/* Quem trabalhou na adaptação e na serralheria (30/09/2026): é o apontamento em que a comissão dos técnicos se apoia; pode ser corrigido daqui até o Fiscal faturar (ver EquipeDaOp.tsx). */}
                <div className="acn-opl-bloco"><div className="acn-opl-rot">🛠 Quem trabalhou na OP</div><EquipeDaOpResumo opl={opl} currentUser={usuario} /></div>
                {/* BOX da Adaptação (16/11/2026): onde o carro está e por onde já passou; some quando a OP nunca teve BOX informado */}
                {Array.isArray(opl.boxes_historico) && opl.boxes_historico.length > 0 && <div className="acn-opl-bloco"><ResumoDosBoxes opl={opl} /></div>}
              </div>
            </section>

            {/* ── Dinheiro: valores e faturamento ── */}
            {(mostrarFinanceiro || mostrarFaturamento) && (
              <section className="acn-opl-card">
                <header className="acn-opl-card-cab"><span>💰 Financeiro e faturamento</span></header>
                <div className="acn-opl-card-corpo">
                  {mostrarFinanceiro && (currentUser?.ver_valores === false ? (
                    <div className="acn-opl-aviso neutro">🔒 Valores financeiros restritos — sem permissão de visualização.</div>
                  ) : (
                    <div className="acn-opl-campos">
                      <Campo label="Valor Total"            value={opl.valor_total != null ? fmtR$(opl.valor_total) : null} field="valor_total" />
                      <Campo label="Valor M.O."             value={opl.valor_mao_de_obra != null ? fmtR$(opl.valor_mao_de_obra) : null} field="valor_mao_de_obra" />
                      <Campo label="Valor M.O. Serralheria" value={opl.valor_mao_de_obra_serralheria != null ? fmtR$(opl.valor_mao_de_obra_serralheria) : null} field="valor_mao_de_obra_serralheria" />
                      <Campo label="Faturamento"            value={opl.faturamento_empresa} field="faturamento_empresa" />
                    </div>
                  ))}
                  {mostrarFaturamento && (
                    <div className="acn-opl-campos">
                      <Campo label="CNPJ / CPF de faturamento"   value={opl.cnpj_faturamento} field="cnpj_faturamento" />
                      <Campo label="Razão social de faturamento" value={opl.razao_social_faturamento} field="razao_social_faturamento" />
                      <Campo label="🏷️ Centro de custo"          value={opl.centro_custo} field="centro_custo" />
                      <Campo label="Observações de faturamento"  value={opl.observacoes_faturamento} field="observacoes_faturamento" full />
                    </div>
                  )}
                </div>
              </section>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
}

// ─── Link Clicável de OPL ────────────────────────────────────────────────────
// Usar em qualquer lugar onde o número da OP aparece como texto.
// Recebe o objeto OPL completo OU apenas o número (string) — abre OplDetalheModal ao clicar.
// Quando recebe string, busca o objeto completo no banco ao clicar.
export function LinkOpl({ opl, currentUser, color, discreto = false }: { opl: Opl; currentUser: UsuarioLogado; color?: string; discreto?: boolean }) {
  const [open, setOpen]       = useState(false);
  const [fetched, setFetched] = useState<Opl | null>(null);
  const [loading, setLoading] = useState(false);
  if (!opl) return null;
  const numero = typeof opl === 'string' ? opl : opl?.opl;
  const obj    = fetched || (typeof opl === 'object' ? opl : null);

  const handleClick = async (e: React.SyntheticEvent) => {
    e.stopPropagation();
    if (obj) { setOpen(true); return; }
    // string-only: busca o objeto no banco
    if (!numero) return;
    setLoading(true);
    const { data: dadosOp, error } = await supabase.from('oples').select('*').eq('opl', numero).maybeSingle();
    const data = dadosOp ? (await anexarValoresDaOp(dadosOp)).op : dadosOp;
    setLoading(false);
    // 7.x (15/10/2026): clicar no número e não abrir nada, sem dizer por quê, deixava a pessoa sem saber se era erro ou se a OP não existia
    if (error) { alert(`Não foi possível abrir a OP ${numero}: ${error.message}`); return; }
    if (!data) { alert(`A OP ${numero} não foi encontrada.`); return; }
    setFetched(data); setOpen(true);
  };

  return (
    <>
      <span
        onClick={handleClick}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleClick(e); } }}
        className={'acn-ats-link' + (discreto ? ' discreto' : '') + (loading ? ' carregando' : '') + (String(numero || '').length <= 22 ? ' curto' : '')}
        style={color ? { color } : undefined}
        title="Abrir detalhes da OP"
      >
        {loading ? '...' : numero}
      </span>
      {typeof opl === 'object' && <SeloPausa op={opl} />}
      {typeof opl === 'object' && <SeloSaidaConjunta op={opl} />}
      {typeof opl === 'object' && <SeloGarantia op={opl} />}
      {open && obj && (
        <OplDetalheModal opl={obj} onClose={() => setOpen(false)} currentUser={currentUser} />
      )}
    </>
  );
}

// ─── Busca padrão de OPLs ─────────────────────────────────────────────────────
// Filtro comum: OPL, chassi, cliente, tipo_projeto.
// `porCarro` (05/11/2026, pedido do usuário para a triagem do PCP): passando o segundo argumento, a busca também acha pelo NOME ou MODELO do carro: o modelo e o "equipamento / veículo" escritos na
// OP e o veículo do catálogo ligado a ela (`catalogo`: id do veículo → "marca nome modelo"). Fica ligado só onde foi pedido; as outras telas seguem buscando como antes.
export function filtrarOpls<T extends Livre>(opls: T[], busca: string, porCarro?: { catalogo?: Map<string, string> }): T[] {
  if (!busca) return opls;
  return opls.filter(o => combinaBusca([
    o.opl, o.chassi, o.cliente_nome, o.tipo_projeto,
    ...(porCarro ? [o.modelo, o.veiculo, o.veiculo_id ? porCarro.catalogo?.get(o.veiculo_id) : null] : []),
  ], busca));
}

// ─── Input de busca padrão ────────────────────────────────────────────────────
export function BuscaOplInput({ busca, setBusca, placeholder = 'Buscar por OP, chassi, cliente ou projeto...' }: { busca: string; setBusca: (v: string) => void; placeholder?: string }) {
  return (
    <div className="acn-ats-busca">
      <span className="acn-ats-busca-ic">🔍</span>
      <input
        value={busca}
        onChange={e => setBusca(e.target.value)}
        placeholder={placeholder}
        data-busca-fila
        className="acn-ats-busca-campo"
      />
      {busca && (
        <Botao className="acn-ats-b acn-ats-busca-x" onClick={() => setBusca('')}>✕</Botao>
      )}
    </div>
  );
}

export function DemandaFooter({ setor }: { setor: string }) {
  return (
    <div className="acn-footer-setor">
      <span>Demandas Recebidas — <strong>{setor}</strong></span>
      <span>Mostrando demandas para este setor.</span>
    </div>
  );
}

// ─── Utilitários de horário comercial ────────────────────────────────────────
// Seg-Sex 08:00–17:45 (ver src/utils/horasUteis.ts — fonte única desse cálculo
// no sistema todo). Retorna segundos úteis decorridos desde `startISO`. Se
// `pausadoSince` informado, para de contar naquele instante. Subtrai
// `segundosPausados` acumulados.
function bhElapsed(
  startISO: string,
  segundosPausados: number = 0,
  pausadoSince: string | null = null,
): number {
  const fim = pausadoSince ? new Date(pausadoSince) : new Date();
  const totalSeg = Math.floor(horasUteis(startISO, fim) * 3600);
  return Math.max(0, totalSeg - segundosPausados);
}

function fmtHMS(sec: number): string {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  return `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
}

function dentroHorarioComercial(): boolean {
  return dentroDoExpediente();
}

export function DemandasSetorWidget({ setor, cor, currentUser, onContagem, aoAbrirPorRecado }: { setor: string; cor?: string; currentUser: UsuarioLogado;
  onContagem?: (n: number) => void;      // quantas demandas abertas há (o número da aba)
  aoAbrirPorRecado?: () => void }) {      // um aviso abriu uma demanda: a tela que usa abas vai para a aba certa
  const [demandas, setDemandas] = useState<Livre[]>([]);
  const [modalIniciar, setModalIniciar] = useState<Livre | null>(null);
  const [modalObs, setModalObs] = useState<Livre | null>(null);
  const [modalVer, setModalVer] = useState<Livre | null>(null);
  const [modalAcomp, setModalAcomp] = useState<Livre | null>(null);   // OP acompanhamento
  const [responsavel, setResponsavel] = useState('');
  const [obsTexto, setObsTexto] = useState('');
  const [tick, setTick] = useState(0);
  // 7.x (15/10/2026): leitura da lista que falha aparece (antes a lista sumia ou ficava velha, sem aviso) e as gravações passam a conferir o erro
  const [erroDemandas, setErroDemandas] = useState('');
  const gravandoRef = useRef(false);
  useEffect(() => { onContagem?.(demandas.length); }, [demandas]);

  useEffect(() => {
    fetchDemandas();
    const t = intervaloVisivel(fetchDemandas, 30000);
    return () => clearInterval(t);
  }, [setor]);

  useEffect(() => {
    const t = setInterval(() => setTick(p => p + 1), 1000);
    return () => clearInterval(t);
  }, []);

  // Deep-link vindo do painel de Menções ("Demanda X" clicável) — abre o
  // detalhe da demanda em vez de só cair na aba do setor genérica.
  useEffect(() => {
    const tentarAbrir = () => {
      const pend = (window as Livre).__acnDeepLink;
      if (!pend || pend.contexto !== 'demanda') return;
      (window as Livre).__acnDeepLink = null;
      aoAbrirPorRecado?.();
      supabase.from('demandas_setoriais').select('*').eq('id', pend.contextoId).maybeSingle()
        .then(({ data }) => { if (data) setModalVer(data); });
    };
    tentarAbrir();
    window.addEventListener('acn:abrir-registro', tentarAbrir);
    return () => window.removeEventListener('acn:abrir-registro', tentarAbrir);
  }, []);

  const fetchDemandas = async () => {
    const { data, error } = await supabase
      .from('demandas_setoriais')
      .select('*')
      .eq('setor_destino', setor)
      .in('status', ['Pendente', 'Em Andamento'])
      .order('data_abertura', { ascending: false });
    // leitura que falha mantém a última lista lida e mostra a faixa; antes virava lista vazia e o quadro inteiro sumia
    if (error) { setErroDemandas(error.message); return; }
    setErroDemandas(''); setDemandas(data || []);
  };

  // Uma gravação por vez, e conferida: o clique duplo gravava o histórico em dobro, e a gravação recusada passava como feita.
  const exclusivo = async (fn: () => Promise<void>) => {
    if (gravandoRef.current) return;
    gravandoRef.current = true;
    try { await fn(); } finally { gravandoRef.current = false; }
  };
  const gravarDemanda = async (id: string, campos: BancoOp['public']['Tables']['demandas_setoriais']['Update']): Promise<boolean> => {
    const { error } = await supabase.from('demandas_setoriais').update(campos).eq('id', id);
    if (error) { alert('Não foi possível gravar: ' + error.message); return false; }
    return true;
  };
  // A linha de verdade, lida na hora de gravar: a da lista pode ter até 30 s e outra pessoa pode ter mexido nesse meio-tempo — gravar o histórico em cima da cópia velha apagava o que ela escreveu.
  // Se a releitura falhar, segue com a linha da lista (como era antes).
  const linhaAtual = async (d: Livre) => {
    const { data, error } = await supabase.from('demandas_setoriais').select('*').eq('id', d.id).maybeSingle();
    return !error && data ? data : d;
  };
  const mudouDeSituacao = (acao: string) => { alert(`Esta demanda já mudou de situação (outra pessoa mexeu nela). Não deu para ${acao}; a lista foi atualizada.`); fetchDemandas(); };

  const iniciar = () => exclusivo(async () => {
    if (!responsavel.trim()) { alert('Informe o responsavel!'); return; }
    const d = await linhaAtual(modalIniciar!);
    if (d.status !== 'Pendente') { setModalIniciar(null); setResponsavel(''); mudouDeSituacao('iniciar'); return; }
    const agora = new Date().toISOString();
    const logs = [...(d.logs_demanda || []), { texto: `Iniciado. Responsavel: ${responsavel}`, usuario: currentUser?.nome, hora: agora }];
    if (!await gravarDemanda(d.id, {
      status: 'Em Andamento', data_inicio: agora,
      responsavel_nome: responsavel, logs_demanda: logs,
      pausado: false, segundos_pausados: 0,
    })) return;     // a janela fica aberta para tentar de novo
    setModalIniciar(null); setResponsavel('');
    fetchDemandas();
  });

  const pausar = (d0: Livre) => exclusivo(async () => {
    const d = await linhaAtual(d0);
    if (d.status !== 'Em Andamento' || d.pausado) { mudouDeSituacao('pausar'); return; }
    const agora = new Date().toISOString();
    const logs = [...(d.logs_demanda || []), { texto: 'Atividade PAUSADA manualmente.', usuario: currentUser?.nome, hora: agora }];
    if (!await gravarDemanda(d.id, { pausado: true, data_pausa: agora, logs_demanda: logs })) return;
    fetchDemandas();
  });

  const retomar = (d0: Livre) => exclusivo(async () => {
    const d = await linhaAtual(d0);
    if (d.status !== 'Em Andamento' || !d.pausado) { mudouDeSituacao('retomar'); return; }
    const agora = new Date().toISOString();
    const tempoPausadoAgora = d.data_pausa
      ? Math.floor((new Date(agora).getTime() - new Date(d.data_pausa).getTime()) / 1000)
      : 0;
    const totalPausado = (d.segundos_pausados || 0) + tempoPausadoAgora;
    const logs = [...(d.logs_demanda || []), { texto: `Atividade RETOMADA. Pausa: ${fmtHMS(tempoPausadoAgora)}`, usuario: currentUser?.nome, hora: agora }];
    if (!await gravarDemanda(d.id, { pausado: false, data_pausa: null, segundos_pausados: totalPausado, logs_demanda: logs })) return;
    fetchDemandas();
  });

  const concluir = async (d: Livre) => {
    // Demanda que aponta para um item do cadastro vira saldo na prateleira, e
    // para isso precisamos saber quanto saiu da bancada de verdade — pediram 44
    // e o setor pode ter feito 40 porque acabou o fio. Demanda de texto livre
    // (desenvolvimento) não pergunta nada e segue como sempre foi.
    // Regra definida com o usuário em 25/09/2026.
    let produzida: number | null = null;
    if (d?.item_id) {
      const resposta = await pedirTexto(
        `Quanto foi produzido de verdade?\n\nPedido: ${d.quantidade || 0} ${d.unidade || 'un'}. ` +
        `Esta quantidade entra no estoque quando o Almoxarifado conferir.`,
        String(d.quantidade ?? ''));
      if (resposta === null) return;
      // mesma leitura do valor digitado da Nova OP: "1.000" é mil (antes virava 1), "12,5" é doze e meio, texto é recusado
      const lido = lerValorDigitado(resposta);
      if (!(lido.valor! > 0)) { alert('Informe uma quantidade maior que zero.'); return; }     // em branco e ilegível voltam sem valor
      produzida = lido.valor!;
    } else if (!await confirmar(`Concluir a demanda${d?.numero_opl ? ` da OP ${d.numero_opl}` : ''}? Ela sai da lista de pendentes.`)) {
      return;
    }
    await exclusivo(async () => {
      const f = await linhaAtual(d);
      if (f.status !== 'Em Andamento') { mudouDeSituacao('concluir'); return; }
      const agora = new Date().toISOString();
      const seg = f.data_inicio ? bhElapsed(f.data_inicio, f.segundos_pausados || 0, null) : 0;
      const tempo = seg / 3600;
      const logs = [...(f.logs_demanda || []), {
        texto: `Concluido. Tempo util: ${fmtHMS(seg)}`
          + (produzida != null ? ` Produzido: ${produzida} ${d.unidade || 'un'} (pedido: ${d.quantidade || 0}).` : ''),
        usuario: currentUser?.nome, hora: agora,
      }];
      const campos: Livre = {
        status: 'Concluido', data_conclusao: agora,
        tempo_execucao_horas: tempo, logs_demanda: logs,
      };
      if (produzida != null) campos.quantidade_produzida = produzida;
      // o aviso de "concluída com N" só sai se a gravação deu certo (antes saía mesmo com a gravação recusada)
      if (!await gravarDemanda(f.id, campos)) return;
      if (produzida != null) {
        alert(`Demanda concluída com ${produzida} ${d.unidade || 'un'}. ` +
          `O estoque sobe quando o Almoxarifado conferir o recebimento.`);
      }
      fetchDemandas();
    });
  };

  const salvarObs = () => exclusivo(async () => {
    if (!obsTexto.trim()) return;
    const d = await linhaAtual(modalObs!);
    const logs = [...(d.logs_demanda || []), { texto: obsTexto, usuario: currentUser?.nome, hora: new Date().toISOString() }];
    if (!await gravarDemanda(d.id, { observacoes_execucao: obsTexto, logs_demanda: logs })) return;     // a janela e o texto ficam para tentar de novo
    // Salva @menções da observação
    await salvarMencoes({
      texto:             obsTexto,
      mencionanteId:     String(currentUser?.id || ''),
      mencionanteNome:   currentUser?.nome || 'Sistema',
      contexto:          'demanda',
      contextoId:        String(d.id),
      contextoDescricao: `Demanda ${setor}: ${(d.descricao || '').replace('[AJUSTE] ','').slice(0,50)}`,
      campo:             'observacoes_execucao',
      abaDestino:        setor.toLowerCase().replace('ção','cao').replace('ística','istica'),
    });
    setObsTexto(''); setModalObs(null);
    fetchDemandas();
  });

  const fora = !dentroHorarioComercial();

  if (demandas.length === 0 && !erroDemandas) return null;

  return (
    <div className="sec-card acn-ats-dm">
      <div className="sec-hdr acn-cab-ponto" style={{ ['--acn-cab-cor' as string]: cor || '#1e293b' }}>   {/* a cor do setor é dado da tela: vai só na variável e o cabeçalho é branco com um ponto dessa cor (13a, 03/12/2026: antes o TonsVisuais lia o fundo escrito aqui) */}
        <span>Demandas / Ajustes para {setor} ({demandas.length})</span>
        {fora && (
          <span className="acn-ats-dm-fora">
            ⏸ Fora do horário comercial — timers pausados
          </span>
        )}
      </div>
      {erroDemandas && <div className="acn-opl-aviso erro">Não foi possível atualizar as demandas de {setor} ({erroDemandas}).{demandas.length > 0 ? ' Está aparecendo a última lista lida.' : ''}</div>}
      <div className="sec-body acn-ats-dm-rol">
        <table>
          <thead><tr>
            <th>Data</th><th>OP</th><th>Descricao</th><th>Status</th>
            <th>Responsavel</th><th>Tempo Útil</th><th>Acoes</th>
          </tr></thead>
          <tbody>
            {demandas.map(d => {
              const isAjuste = d.descricao?.startsWith('[AJUSTE]');
              const desc = isAjuste ? d.descricao.replace('[AJUSTE] ', '') : (d.descricao || '—');
              const emAndamento = d.status === 'Em Andamento';
              const pausado = !!d.pausado || fora; // auto-pausa fora do horário
              const seg = emAndamento && d.data_inicio
                ? bhElapsed(d.data_inicio, d.segundos_pausados || 0, (d.pausado || fora) ? (d.data_pausa || new Date().toISOString()) : null)
                : 0;
              // Dos botões "de destaque" da linha (ver, acompanhar, iniciar, pausar/retomar, concluir) só o ÚLTIMO fica no tom principal (verde-água); os outros ficam no tom neutro — era o que o
              // ajuste de cores do sistema fazia ao ler as cores soltas de cada botão. O OBS é sempre neutro.
              const destaques = ['ver', d.numero_opl && 'acomp', d.status === 'Pendente' && 'iniciar', emAndamento && !fora && (!d.pausado ? 'pausar' : 'retomar'), emAndamento && !fora && !d.pausado && 'concluir'].filter(Boolean);
              const principal = destaques[destaques.length - 1];
              const cls = (k: string) => 'acn-ats-b acn-ats-dm-bt' + (k === principal ? ' pri' : '');
              return (
                <tr key={d.id} className={isAjuste ? 'acn-ats-dm-tr ajuste' : 'acn-ats-dm-tr'}>
                  <td>{d.data_abertura ? new Date(d.data_abertura).toLocaleDateString('pt-BR') : '—'}</td>
                  <td>{d.numero_opl || '—'}</td>
                  <td className="acn-ats-dm-desc" title={desc}>
                    {isAjuste && <span className="acn-ats-selo-ajuste dm">AJUSTE</span>}
                    {desc}
                  </td>
                  <td><span className={'acn-badge acn-ats-dm-st ' + (emAndamento ? (pausado ? 'paus' : 'and') : 'pend')}>
                    {emAndamento && pausado ? 'PAUSADO' : d.status}
                  </span></td>
                  <td>{d.responsavel_nome || '—'}</td>
                  <td>
                    {emAndamento && d.data_inicio ? (
                      <span className={'acn-ats-dm-tempo' + (pausado ? ' paus' : '')}>
                        {pausado ? '⏸ ' : ''}{fmtHMS(seg)}
                      </span>
                    ) : '—'}
                  </td>
                  <td>
                    <div className="acn-ats-dm-acoes">
                      <Botao className={cls('ver')} onClick={() => setModalVer(d)}>👁 VER</Botao>
                      {/* Botão de acompanhamento — sempre visível se a demanda tem OP vinculada */}
                      {d.numero_opl && (
                        <Botao className={cls('acomp')} onClick={() => setModalAcomp(d)}>💬 ACOMP.</Botao>
                      )}
                      {/* OBS — visível para qualquer status (Pendente ou Em Andamento) */}
                      <Botao className="acn-ats-b acn-ats-dm-bt"
                        onClick={() => { setModalObs(d); setObsTexto(''); }}>OBS</Botao>
                      {d.status === 'Pendente' && (
                        <Botao className={cls('iniciar')}
                          onClick={() => { setModalIniciar(d); setResponsavel(currentUser?.nome || ''); }}>INICIAR</Botao>
                      )}
                      {emAndamento && !fora && (
                        <>
                          {!d.pausado ? (
                            <Botao className={cls('pausar')} onClick={() => pausar(d)}>⏸ PAUSAR</Botao>
                          ) : (
                            <Botao className={cls('retomar')} onClick={() => retomar(d)}>▶ RETOMAR</Botao>
                          )}
                          {!d.pausado && (
                            <Botao className={cls('concluir')} onClick={() => concluir(d)}>CONCLUIR</Botao>
                          )}
                        </>
                      )}
                      {emAndamento && fora && (
                        <span className="acn-ats-dm-aguard">Aguard. horário</span>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {modalIniciar && (
        <div className="modal-overlay">
          <div className="modal-box acn-ats-dm-m1">
            <div className="modal-title">Iniciar — {modalIniciar.descricao?.replace('[AJUSTE] ', '')}</div>
            <label className="acn-label">Responsável *</label>
            <ColaboradorSelect departamentos={departamentosDoSetor(setor)}
              value={responsavel} onChange={setResponsavel}
              placeholder="Selecione o responsável"
              className="acn-input acn-ats-dm-resp"
              autoFocus onKeyDown={e => e.key === 'Enter' && iniciar()} />
            <div className="acn-ats-dm-mrod">
              <Botao className="acn-ats-b acn-ats-mbt pri grande" onClick={iniciar}>INICIAR</Botao>
              <Botao data-acn-fechar className="acn-ats-b acn-ats-mbt" onClick={() => setModalIniciar(null)}>Cancelar</Botao>
            </div>
          </div>
        </div>
      )}

      {modalObs && (
        <div className="modal-overlay">
          <div className="modal-box acn-ats-dm-m2">
            <div className="modal-title">Observação — {modalObs.descricao?.replace('[AJUSTE] ', '')}</div>
            <div className="acn-ats-dm-dica">
              Use @Nome para mencionar um colega
            </div>
            <MencaoTextarea
              value={obsTexto} onChange={setObsTexto} rows={3}
              placeholder="Adicione uma observação... @Nome para mencionar" />
            <div className="acn-ats-dm-mrod obs">
              <Botao data-acn-salvar className="acn-ats-b acn-ats-mbt pri grande" onClick={salvarObs}>SALVAR</Botao>
              <Botao data-acn-fechar className="acn-ats-b acn-ats-mbt" onClick={() => setModalObs(null)}>Fechar</Botao>
            </div>
          </div>
        </div>
      )}

      {/* MODAL ACOMPANHAMENTO DA OP */}
      {modalAcomp && (
        <OplAcompModal
          referenciaId={modalAcomp.numero_opl || String(modalAcomp.id)}
          referenciaDesc={`OP ${modalAcomp.numero_opl || '—'}`}
          referenciaType="op"
          setor={setor}
          currentUser={currentUser}
          onClose={() => setModalAcomp(null)}
        />
      )}

      {/* MODAL VER DETALHES */}
      {modalVer && (() => {
        const d = modalVer;
        const isAjuste = d.descricao?.startsWith('[AJUSTE]');
        const desc = isAjuste ? d.descricao.replace('[AJUSTE] ', '') : (d.descricao || '—');
        const logs: Livre[] = d.logs_demanda || [];
        const fmt = (v: unknown) => v ? new Date(v as string).toLocaleString('pt-BR') : '—';
        const emAndamento = d.status === 'Em Andamento';
        const pausado = !!d.pausado || fora;
        const seg = emAndamento && d.data_inicio
          ? bhElapsed(d.data_inicio, d.segundos_pausados || 0, (d.pausado || fora) ? (d.data_pausa || new Date().toISOString()) : null)
          : 0;
        return (
          <div className="modal-overlay">
            <div className="modal-box acn-ats-dm-m3">
              <div className="modal-title">
                👁 Detalhes da Demanda
                {isAjuste && <span className="acn-ats-dm-tit-ajuste">AJUSTE</span>}
              </div>

              {/* Info principal */}
              <div className="acn-ats-dm-grade">
                {[
                  ['Descrição', desc],
                  ['Status', d.status + (emAndamento && pausado ? ' (Pausado)' : '')],
                  ['OP', d.numero_opl || '—'],
                  ['Setor', d.setor_destino || '—'],
                  ['Responsável', d.responsavel_nome || 'Não iniciado'],
                  ['Tempo útil', emAndamento && d.data_inicio ? fmtHMS(seg) : d.tempo_execucao_horas ? `${Number(d.tempo_execucao_horas).toFixed(2)}h` : '—'],
                  ['Aberta em', fmt(d.data_abertura)],
                  ['Iniciada em', fmt(d.data_inicio)],
                  ['Concluída em', fmt(d.data_conclusao)],
                  ['Aberto por', d.aberto_por || '—'],
                ].map(([label, value]) => (
                  <div key={label}>
                    <div className="acn-ats-dm-rot">{label}</div>
                    <div className="acn-ats-dm-val">{value}</div>
                  </div>
                ))}
              </div>

              {/* Observações */}
              {d.observacoes_execucao && (
                <div className="acn-ats-dm-obs">
                  <div className="acn-ats-dm-obs-rot">Observações</div>
                  <div className="acn-ats-dm-obs-txt"><Linkify text={d.observacoes_execucao} /></div>
                </div>
              )}

              {/* Logs / histórico */}
              {logs.length > 0 && (
                <div>
                  <div className="acn-ats-dm-hist-rot">Histórico de Ações</div>
                  <div className="acn-ats-dm-hist">
                    {logs.map((l, i: number) => (
                      <div key={i} className="acn-ats-dm-hist-it">
                        <div className="acn-ats-dm-hist-hora">
                          {l.hora ? new Date(l.hora).toLocaleString('pt-BR', { day:'2-digit', month:'2-digit', hour:'2-digit', minute:'2-digit' }) : '—'}
                        </div>
                        <div className="acn-ats-dm-hist-corpo">
                          <span className="acn-ats-dm-hist-txt">{l.texto}</span>
                          {l.usuario && <span className="acn-ats-dm-hist-usu">— {l.usuario}</span>}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="acn-ats-dm-ver-rod">
                <Botao data-acn-fechar className="acn-ats-b acn-ats-mbt larga" onClick={() => setModalVer(null)}>Fechar</Botao>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
