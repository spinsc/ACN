import { bancoOp as supabase } from './banco';
import { useAbaNoEndereco } from './AbaNoEndereco';   // 26/11/2026 (Fase 5, parte 2): a visão tem endereço (#/<tela>/<visão>)
import { useFiltroNoEndereco } from './FiltroNoEndereco';   // 26/11/2026 (Fase 5, parte 3): o filtro tem endereço (#/<tela>?filtro=valor)
import { baseOplDe, lerDivisorPorBaseDeLote } from './OpLotes';
import { anexarValoresDasOps, valorSemFrete } from './OpValores';
import { anexarValoresDosPedidos } from './PedidoValores';
import { VeiculoOuEnvio } from './AcnTabShared';
import React, { useState, useEffect } from 'react';
import * as XLSX from 'xlsx';
import { labelHierarquico } from './CentroCustoShared';
import { MARKUP_BANDAS, corMarkup, markupPonderadoItens, cotacaoAlvo, Termometro } from './MarkupTermometro';
import { RelDossieOp } from './OpDossie';
import { hojeISO, diaISO, Botao, Chips, Selo, Tag, Faixa, rotuloStatus } from './Interface';
import Icone from './Icone';
import { mdiPrinterOutline, mdiFileExcelOutline, mdiLinkVariant, mdiFilePdfBox } from '@mdi/js';
import { montarModeloVendedores, montarModeloTecnicos, emitirDocumento, dataBR } from './ComissaoDocumento';
import { calcularComissaoTecnicos, rotuloComissaoTecnicos, percentualDoVendedor, regraDoVendedor } from './ComissaoCalculo';
import { tratarFalhaDeArquivoNovo } from './VersaoNova';
import { STATUS_AGUARDANDO_LIBERACAO_COMERCIAL } from './FluxoEntrega';
import { lerDepartamentos, anexarDepartamentos, departamentosTexto, departamentoPrincipal } from './RhDepartamentos';
import CustoMaoDeObraTela from './CustoMaoDeObraTela';
import DevolucoesPorVeiculoTela from './DevolucoesPorVeiculoTela';
import BomCertaDePrimeiraTela from './BomCertaDePrimeiraTela';   // PCP 3.5 (23/12/2026)
import HorasExtrasDasDemandas from './HorasExtrasDasDemandasTela';   // 24/12/2026: total de hora extra marcada nas demandas, por pessoa
import CargaDoPcpTela from './CargaDoPcpTela';   // PCP 6.4 (23/12/2026)
import { temAbaDe } from './ViagemFluxo';
import { podeVerValores, ehAdminOuGerente } from './utils/permissoes';
import { lerEntregasDosPedidos, entregasDoPedido, estaAtrasada, esperadoDaEntrega, itensComPosicao, chaveDaEntrega } from './ComprasEntregas';
import type { UsuarioLogado } from './UsuarioLogado';
import type { Livre } from './RelatoriosTipos';
import type { PedidoCompra } from './PedidoCompraTipo';


const SETORES_DEMANDA = ['Chicotes','Serralheria','Laboratorio','Compras'];
const semDado = (v: unknown) => !v || !String(v).trim();

function fmtDt(d: unknown) { return d ? new Date(d as string).toLocaleString('pt-BR') : '—'; }
// Etapa 7.33 (R16, resposta do usuário em 01/10/2026): new Date("2026-10-02") é meia-noite de Londres, que no Brasil ainda é o dia 1 — a data de entrada e a previsão de entrega das OPs
// (colunas do tipo DATE) e a previsão de recebimento das compras (guardada como meia-noite UTC) saíam UM DIA ANTES, em todos os relatórios. O dia sai direto do texto; só a data com hora
// de verdade (data_abertura, data_entrega…) continua pelo fuso de quem usa. Mesma regra já aplicada na Logística (7.10) e no RH (7.15).
function fmtData(d: unknown) {
  if (!d) return '—';
  const m = String(d).match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ]00:00(?::00(?:\.0+)?)?(?:Z|\+00(?::?00)?)?)?$/);
  if (m) return `${m[3]}/${m[2]}/${m[1]}`;
  return new Date(d as string).toLocaleDateString('pt-BR');
}
function fmtH(h: unknown) { return h != null ? Number(h).toFixed(1)+'h' : '—'; }
function iniPeriodo() {
  const d = new Date(); d.setDate(d.getDate()-30);
  return diaISO(d);
}

// ── Peças que se repetiam nos 13 relatórios ──────────────────────────────────
// Etapa 12 do plano de UX (30/09/2026): os relatórios pintavam à mão, em cada um, o filtro de período, os cartões de resumo,
// os selos de status (uma tabela de cores hex só para isso) e a barra de abas. Agora usam o design system (Botao, Chips, Selo,
// Tag, Faixa, acn-kpi, acn-tabela, acn-filtros, acn-linha-*): o status tem uma cor por família, igual em todas as telas.
// Só aparência — as consultas, as contas e o que cada tabela mostra são os mesmos de antes.
const TOM: Record<string, string> = { neutro:'var(--acn-neutral)', atencao:'var(--acn-warn)', info:'var(--acn-info)', ok:'var(--acn-ok)', erro:'var(--acn-bad)', marca:'var(--acn-brand)' };

// cartões de resumo: { l: rótulo, v: valor, tom, onClick?, apagado? }
function Indicadores({ itens, carregando = false }: { itens: Livre[]; carregando?: boolean }) {
  return (
    <div className="acn-kpis">
      {itens.map((k: Livre) => (
        <div key={k.l} className={'acn-kpi' + (k.onClick ? ' clicavel' : '') + (k.apagado ? ' apagado' : '')}
          onClick={k.onClick} role={k.onClick ? 'button' : undefined} tabIndex={k.onClick ? 0 : undefined}>
          <span className="rot"><i style={{ background: TOM[k.tom || 'neutro'] }} />{k.l}</span>
          <span className="val acn-num">{carregando ? '...' : k.v}</span>
        </div>
      ))}
    </div>
  );
}

// "De / Até / Filtrar" (+ Imprimir); o que mais o relatório tiver de filtro entra como children
function FiltroPeriodo({ ini, setIni, fim, setFim, onFiltrar, imprimir = false, children = null }: { ini: string; setIni: (v: string) => void; fim: string; setFim: (v: string) => void; onFiltrar: () => void; imprimir?: boolean; children?: React.ReactNode }) {
  return (
    <div className="acn-filtros acn-filtros-campos">
      <div className="form-group"><label className="acn-label">De</label><input type="date" className="acn-input" value={ini} onChange={e=>setIni(e.target.value)}/></div>
      <div className="form-group"><label className="acn-label">Até</label><input type="date" className="acn-input" value={fim} onChange={e=>setFim(e.target.value)}/></div>
      <Botao variante="primario" onClick={onFiltrar}>Filtrar</Botao>
      {imprimir && <Botao variante="secundario" icone={mdiPrinterOutline} onClick={()=>window.print()}>Imprimir</Botao>}
      {children}
    </div>
  );
}

// botão de imprimir só com o ícone, para o cabeçalho de um quadro
const BotaoImprimir = () => <Botao pequeno variante="discreto" icone={mdiPrinterOutline} aria-label="Imprimir" title="Imprimir" onClick={()=>window.print()} />;

// O mês de um relatório (Markup e Comissões) no endereço: `#/relatorios/comissoes?mes=2026-10`. O mês de agora é o padrão e não aparece; "Todos" (vazio na tela) vira a palavra `todos` no endereço,
// porque um valor vazio nunca é escrito (26/11/2026, Fase 5, parte 3).
function useMesDoRelatorio(aba: string): [string, (v: string) => void] {
  const d = new Date();
  const atual = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  const [m, setM] = useFiltroNoEndereco({ tela: 'relatorios', aba, chave: 'mes', padrao: atual, validar: v => v === 'todos' || /^\d{4}-(0[1-9]|1[0-2])$/.test(v) });
  return [m === 'todos' ? '' : m, (v: string) => setM(v === '' ? 'todos' : v)];
}

// ── Relatório por Área (demandas_setoriais) ──
function RelAreaDemandas() {
  const [setor, setSetor] = useFiltroNoEndereco({ tela: 'relatorios', aba: 'area', chave: 'setor', padrao: 'Chicotes', validar: v => SETORES_DEMANDA.includes(v) });
  const [ini, setIni] = useState(iniPeriodo);
  const [fim, setFim] = useState(hojeISO());
  const [dados, setDados] = useState<Livre[]>([]);
  const [carregando, setCarregando] = useState(false);

  const buscar = async () => {
    setCarregando(true);
    const { data } = await supabase.from('demandas_setoriais').select('*')
      .eq('setor_destino', setor)
      .gte('data_abertura', ini+'T00:00:00')
      .lte('data_abertura', fim+'T23:59:59')
      .order('data_abertura', { ascending: false });
    setDados(data || []);
    setCarregando(false);
  };

  useEffect(() => { buscar(); }, [setor]);

  const agora = new Date();
  const pendentes   = dados.filter(d => d.status === 'Pendente');
  const andamento   = dados.filter(d => d.status === 'Em Andamento');
  const concluidos  = dados.filter(d => d.status === 'Concluido');
  const atrasados   = dados.filter(d => d.status !== 'Concluido' && (+agora - +new Date(d.data_abertura || 0)) / 3600000 > 48);
  const paradas     = dados.filter(d => d.status === 'Pendente' && (+agora - +new Date(d.data_abertura || 0)) / 3600000 > 8);
  const tempos      = concluidos.map(d => d.tempo_execucao_horas).filter(v => v > 0);
  const tempoMedio  = tempos.length ? tempos.reduce((a,b) => a+b,0)/tempos.length : null;

  return (
    <div>
      {/* filtros */}
      <div className="sec-card">
        <div className="sec-hdr">Relatório por Área — Demandas Setoriais</div>
        <div className="acn-filtros acn-filtros-campos">
          <div className="form-group">
            <label className="acn-label">Setor</label>
            <Chips rotulo="Setor" ativo={setor} onChange={setSetor} itens={SETORES_DEMANDA.map(s => ({ id: s, rotulo: s }))} />
          </div>
          <div className="form-group"><label className="acn-label">De</label><input type="date" className="acn-input" value={ini} onChange={e=>setIni(e.target.value)}/></div>
          <div className="form-group"><label className="acn-label">Até</label><input type="date" className="acn-input" value={fim} onChange={e=>setFim(e.target.value)}/></div>
          <Botao variante="primario" onClick={buscar}>Filtrar</Botao>
        </div>
      </div>
      <Indicadores carregando={carregando} itens={[
        {l:'Total',v:dados.length,tom:'neutro'},
        {l:'Pendentes',v:pendentes.length,tom:'atencao'},
        {l:'Em Andamento',v:andamento.length,tom:'info'},
        {l:'Concluídas',v:concluidos.length,tom:'ok'},
        {l:'Atrasadas >48h',v:atrasados.length,tom:'erro'},
        {l:'Paradas >8h',v:paradas.length,tom:'atencao'},
        {l:'Tempo Médio',v:tempoMedio?fmtH(tempoMedio):'—',tom:tempoMedio&&tempoMedio<24?'ok':'atencao'},
      ]} />
      {/* tabela */}
      <div className="sec-card">
        <div className="sec-hdr">{setor} — {dados.length} registros no período</div>
        <div className="sec-body acn-rolagem">
          {carregando ? <div className="acn-empty">Carregando...</div> :
           dados.length===0 ? <div className="acn-empty">Nenhuma demanda no período.</div> : (
            <table className="acn-tabela">
              <thead><tr>
                <th>Data</th><th>OP</th><th>Descrição</th><th>Status</th>
                <th>Responsável</th><th>Abertura</th><th>Conclusão</th><th>Tempo</th>
              </tr></thead>
              <tbody>
                {dados.map(d=>{
                  const hrs = d.data_abertura ? (+agora - +new Date(d.data_abertura))/3600000 : 0;
                  const atras = d.status!=='Concluido' && hrs>48;
                  return (
                    <tr key={d.id} className={atras?'acn-linha-alerta':undefined}>
                      <td>{fmtData(d.data_abertura)}</td>
                      <td>{d.numero_opl||'—'}</td>
                      <td className="acn-texto-longo">{d.descricao||'—'}</td>
                      <td><Selo status={d.status} /></td>
                      <td>{d.responsavel_nome||'—'}</td>
                      <td>{fmtDt(d.data_abertura)}</td>
                      <td>{fmtDt(d.data_conclusao)}</td>
                      <td className={atras?'acn-txt-erro':undefined}>{fmtH(d.tempo_execucao_horas)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Relatório de Produção por Responsável ──
function RelProducao() {
  const [ini, setIni] = useState(iniPeriodo);
  const [fim, setFim] = useState(hojeISO());
  const [ops, setOps] = useState<Livre[]>([]);
  const [carregando, setCarregando] = useState(false);
  const [agrupar, setAgrupar] = useState(true);

  const buscar = async () => {
    setCarregando(true);
    const { data } = await supabase.from('oples').select(
      'id,opl,chassi,modelo,placa,tipo_projeto,status_geral,responsavel_producao,tecnicos_producao,data_inicio_producao,data_fim_producao,tempo_producao_horas,fluxo_entrega,quantidade'
    )
      .gte('data_entrada', ini+'T00:00:00')
      .lte('data_entrada', fim+'T23:59:59')
      .not('responsavel_producao','is',null)
      .order('data_inicio_producao', { ascending: false });
    setOps(data || []);
    setCarregando(false);
  };

  useEffect(()=>{ buscar(); },[]);

  // agrupa por responsavel
  const porResp: Record<string, Livre[]> = ops.reduce((acc: Record<string, Livre[]>, o) => {
    const resp = o.responsavel_producao || 'Não informado';
    if (!acc[resp]) acc[resp] = [];
    acc[resp].push(o);
    return acc;
  }, {} as Record<string, Livre[]>);

  const agora = new Date();
  const emProd = ops.filter(o=>o.status_geral==='Em Producao').length;
  const conc   = ops.filter(o=>[STATUS_AGUARDANDO_LIBERACAO_COMERCIAL,'Faturado e Disponivel para Entrega','Faturado'].includes(o.status_geral)).length;
  const tempos = ops.map(o=>o.tempo_producao_horas).filter(v=>v>0);
  const tMedio = tempos.length ? tempos.reduce((a,b)=>a+b,0)/tempos.length : null;

  return (
    <div>
      <div className="sec-card">
        <div className="sec-hdr">Relatório de Produção por Executor</div>
        <FiltroPeriodo ini={ini} setIni={setIni} fim={fim} setFim={setFim} onFiltrar={buscar}>
          <Botao variante={agrupar?'primario':'secundario'} onClick={()=>setAgrupar(!agrupar)}>{agrupar?'Agrupar: ON':'Agrupar: OFF'}</Botao>
        </FiltroPeriodo>
      </div>
      <Indicadores carregando={carregando} itens={[
        {l:'Total OPs',v:ops.length,tom:'neutro'},
        {l:'Em Produção',v:emProd,tom:'info'},
        {l:'Concluídas',v:conc,tom:'ok'},
        {l:'Tempo Médio',v:tMedio?fmtH(tMedio):'—',tom:'marca'},
        {l:'Executores',v:Object.keys(porResp).length,tom:'neutro'},
      ]} />
      {carregando ? <div className="acn-empty">Carregando...</div> : ops.length===0 ? <div className="acn-empty">Nenhum dado no período.</div> :
      agrupar ? (
        Object.entries(porResp).sort((a,b)=>b[1].length-a[1].length).map(([resp,itens])=>{
          const t = itens.map(i=>i.tempo_producao_horas).filter(v=>v>0);
          const med = t.length ? t.reduce((a,b)=>a+b,0)/t.length : null;
          const conc2 = itens.filter(i=>[STATUS_AGUARDANDO_LIBERACAO_COMERCIAL,'Faturado e Disponivel para Entrega','Faturado'].includes(i.status_geral)).length;
          return (
            <div key={resp} className="sec-card">
              <div className="sec-hdr">
                <span>{resp}</span>
                <span className="acn-fraco">
                  {itens.length} OPs | {conc2} concluídas
                  {med ? ` | média: ${fmtH(med)}` : ''}
                </span>
              </div>
              <div className="sec-body acn-rolagem">
                <table className="acn-tabela">
                  <thead><tr><th>OP</th><th>Veículo</th><th>Tipo</th><th>Status</th><th>Técnicos</th><th>Início Prod.</th><th>Fim Prod.</th><th>Tempo</th></tr></thead>
                  <tbody>
                    {itens.map(o=>(
                      <tr key={o.id}>
                        <td><strong className="acn-forte">{o.opl}</strong></td>
                        <td>
                          <VeiculoOuEnvio o={o} />
                        </td>
                        <td>{o.tipo_projeto}</td>
                        <td><Selo status={o.status_geral} /></td>
                        <td>{Array.isArray(o.tecnicos_producao)?o.tecnicos_producao.join(', '):'—'}</td>
                        <td>{fmtDt(o.data_inicio_producao)}</td>
                        <td>{fmtDt(o.data_fim_producao)}</td>
                        <td>{fmtH(o.tempo_producao_horas)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          );
        })
      ) : (
        <div className="sec-card">
          <div className="sec-body acn-rolagem">
            <table className="acn-tabela">
              <thead><tr><th>OP</th><th>Veículo</th><th>Tipo</th><th>Status</th><th>Executor</th><th>Técnicos</th><th>Início Prod.</th><th>Tempo</th></tr></thead>
              <tbody>
                {ops.map(o=>(
                  <tr key={o.id}>
                    <td><strong className="acn-forte">{o.opl}</strong></td>
                    <td>
                      <VeiculoOuEnvio o={o} />
                    </td>
                    <td>{o.tipo_projeto}</td>
                    <td><Selo status={o.status_geral} /></td>
                    <td>{o.responsavel_producao||'—'}</td>
                    <td>{Array.isArray(o.tecnicos_producao)?o.tecnicos_producao.join(', '):'—'}</td>
                    <td>{fmtDt(o.data_inicio_producao)}</td>
                    <td>{fmtH(o.tempo_producao_horas)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Relatório Geral de OPLs por Status ──
function RelOplsGeral() {
  const [ini, setIni] = useState(iniPeriodo);
  const [fim, setFim] = useState(hojeISO());
  const [ops, setOps] = useState<Livre[]>([]);
  const [filtroStatus, setFiltroStatus] = useState('Todos');
  const [carregando, setCarregando] = useState(false);

  const GRUPOS: Record<string, string[]> = {
    'Em Andamento': ['Em Espera PCP','Aguardando Almox','Kit OK - Pronto para Producao','Aguardando Inicio Producao','Em Producao'],
    'Paradas': ['Devolvida Comercial','Retrabalho'],
    'Finalizadas': [STATUS_AGUARDANDO_LIBERACAO_COMERCIAL,'Aguarda Emissao NF','Faturado e Disponivel para Entrega','Faturado'],
  };

  const buscar = async () => {
    setCarregando(true);
    const { data } = await supabase.from('oples').select(
      'id,opl,chassi,modelo,placa,tipo_projeto,status_geral,data_entrada,data_prevista_entrega,tempo_producao_horas,responsavel_engenharia,responsavel_producao,fluxo_entrega,quantidade'
    )
      .gte('data_entrada', ini+'T00:00:00')
      .lte('data_entrada', fim+'T23:59:59')
      .order('data_entrada', { ascending: false });
    setOps(data || []);
    setCarregando(false);
  };

  useEffect(()=>{ buscar(); },[]);

  const filtrar = () => {
    if (filtroStatus === 'Todos') return ops;
    const grupo = GRUPOS[filtroStatus];
    if (grupo) return ops.filter(o=>grupo.includes(o.status_geral));
    return ops.filter(o=>o.status_geral===filtroStatus);
  };
  const lista = filtrar();

  const agora = new Date();
  const andamento = ops.filter(o=>GRUPOS['Em Andamento'].includes(o.status_geral)).length;
  const paradas   = ops.filter(o=>GRUPOS['Paradas'].includes(o.status_geral)).length;
  const finalizadas = ops.filter(o=>GRUPOS['Finalizadas'].includes(o.status_geral)).length;
  const atrasadas = ops.filter(o=>{
    if (!o.data_prevista_entrega) return false;
    return new Date(o.data_prevista_entrega) < agora && !GRUPOS['Finalizadas'].includes(o.status_geral);
  }).length;

  return (
    <div>
      <div className="sec-card">
        <div className="sec-hdr">Relatório Geral de OPs</div>
        <FiltroPeriodo ini={ini} setIni={setIni} fim={fim} setFim={setFim} onFiltrar={buscar}>
          <Chips rotulo="Grupo de status" className="acn-filtros-dir" ativo={filtroStatus} onChange={setFiltroStatus}
            itens={['Todos','Em Andamento','Paradas','Finalizadas'].map(s => ({ id: s, rotulo: s }))} />
        </FiltroPeriodo>
      </div>
      <Indicadores carregando={carregando} itens={[
        {l:'Total',v:ops.length,tom:'neutro'},
        {l:'Em Andamento',v:andamento,tom:'info'},
        {l:'Paradas/Devolvidas',v:paradas,tom:'erro'},
        {l:'Finalizadas',v:finalizadas,tom:'ok'},
        {l:'Atrasadas',v:atrasadas,tom:'erro'},
      ]} />
      <div className="sec-card">
        <div className="sec-hdr">{lista.length} OPs — {filtroStatus}</div>
        <div className="sec-body acn-rolagem">
          {carregando ? <div className="acn-empty">Carregando...</div> :
           lista.length===0 ? <div className="acn-empty">Nenhuma OP no filtro.</div> : (
            <table className="acn-tabela">
              <thead><tr>
                <th>Data Entrada</th><th>OP</th><th>Veículo</th><th>Tipo Projeto</th>
                <th>Status</th><th>Prev. Entrega</th><th>Engenharia</th><th>Produção</th>
              </tr></thead>
              <tbody>
                {lista.map(o=>{
                  const atras = o.data_prevista_entrega && new Date(o.data_prevista_entrega)<agora && !GRUPOS['Finalizadas'].includes(o.status_geral);
                  return (
                    <tr key={o.id} className={atras?'acn-linha-alerta':undefined}>
                      <td>{fmtData(o.data_entrada)}</td>
                      <td><strong className="acn-forte">{o.opl}</strong></td>
                      <td>
                        <VeiculoOuEnvio o={o} />
                      </td>
                      <td>{o.tipo_projeto}</td>
                      <td><Selo status={o.status_geral} /></td>
                      <td className={atras?'acn-txt-erro':undefined}>{fmtData(o.data_prevista_entrega)}</td>
                      <td>{o.responsavel_engenharia||'—'}</td>
                      <td>{o.responsavel_producao||'—'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Relatório: OPLs Finalizadas ──
function RelOplsFinalizadas() {
  const [ini, setIni] = useState(iniPeriodo);
  const [fim, setFim] = useState(hojeISO());
  const [ops, setOps] = useState<Livre[]>([]);
  const [carregando, setCarregando] = useState(false);

  const STATUS_FINAL = [STATUS_AGUARDANDO_LIBERACAO_COMERCIAL,'Aguarda Emissao NF','Faturado e Disponivel para Entrega','Faturado'];

  const buscar = async () => {
    setCarregando(true);
    const { data } = await supabase.from('oples')
      .select('id,opl,chassi,modelo,placa,tipo_projeto,status_geral,data_entrada,data_prevista_entrega,data_entrega,data_fim_producao,cliente_nome,responsavel_producao,fluxo_entrega,quantidade')
      .in('status_geral', STATUS_FINAL)
      .gte('data_entrada', ini+'T00:00:00')
      .lte('data_entrada', fim+'T23:59:59')
      .order('data_entrega', { ascending: false });
    setOps(data || []);
    setCarregando(false);
  };
  useEffect(()=>{ buscar(); },[]);

  const faturadas  = ops.filter(o=>o.status_geral==='Faturado').length;
  const dispEntrega = ops.filter(o=>o.status_geral==='Faturado e Disponivel para Entrega').length;

  return (
    <div>
      <div className="sec-card">
        <div className="sec-hdr">OPs Finalizadas por Período</div>
        <FiltroPeriodo ini={ini} setIni={setIni} fim={fim} setFim={setFim} onFiltrar={buscar} imprimir />
      </div>
      <Indicadores carregando={carregando} itens={[
        {l:'Total Finalizadas',v:ops.length,tom:'neutro'},
        {l:'Faturadas/Entregues',v:faturadas,tom:'ok'},
        {l:'Disp. Entrega',v:dispEntrega,tom:'info'},
      ]} />
      <div className="sec-card">
        <div className="sec-body acn-rolagem">
          {carregando?<div className="acn-empty">Carregando...</div>:ops.length===0?<div className="acn-empty">Nenhuma OP finalizada no período.</div>:(
            <table className="acn-tabela"><thead><tr>
              <th>OP</th><th>Veículo</th><th>Cliente</th><th>Tipo</th><th>Status</th>
              <th>Entrada</th><th>Prev. Entrega</th><th>Data Entrega</th><th>Responsável Prod.</th>
            </tr></thead><tbody>
              {ops.map(o=>(
                <tr key={o.id}>
                  <td><strong className="acn-forte">{o.opl}</strong></td>
                  <td>
                    <VeiculoOuEnvio o={o} />
                  </td>
                  <td>{o.cliente_nome||'—'}</td>
                  <td>{o.tipo_projeto}</td>
                  <td><Selo status={o.status_geral} /></td>
                  <td>{fmtData(o.data_entrada)}</td>
                  <td>{fmtData(o.data_prevista_entrega)}</td>
                  <td>{fmtData(o.data_entrega)||'—'}</td>
                  <td>{o.responsavel_producao||'—'}</td>
                </tr>
              ))}
            </tbody></table>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Relatório: OPLs por Setor (onde estão agora) ──
function RelOplsPorSetor() {
  const [ops, setOps] = useState<Livre[]>([]);
  const [carregando, setCarregando] = useState(false);
  const SETORES_STATUS: Record<string, string[]> = {
    'PCP/Almox':      ['Em Espera PCP','Aguardando Almox','Kit OK - Aguardando PCP','Devolvida PCP'],
    'Produção':       ['Aguardando Inicio Producao','Em Producao','Retrabalho'],
    'Comercial/Fiscal':[STATUS_AGUARDANDO_LIBERACAO_COMERCIAL,'Aguarda Emissao NF','Faturado e Disponivel para Entrega','Devolvida Comercial'],
    'Manutenção':     ['Aguardando Agendamento Manutenção','Manutenção Agendada'],
  };
  // declarado depois da lista porque a validação do endereço a consulta já na primeira leitura
  const [setor, setSetor] = useFiltroNoEndereco({ tela: 'relatorios', aba: 'porsetor', chave: 'setor', padrao: 'Todos', validar: v => v === 'Todos' || Object.prototype.hasOwnProperty.call(SETORES_STATUS, v) });

  const buscar = async () => {
    setCarregando(true);
    const { data } = await supabase.from('oples')
      .select('id,opl,chassi,modelo,placa,tipo_projeto,status_geral,data_entrada,data_prevista_entrega,cliente_nome,fluxo_entrega,quantidade')
      .not('status_geral','in','("Faturado","Cancelado")')
      .order('data_entrada', { ascending: false });
    setOps(data || []);
    setCarregando(false);
  };
  useEffect(()=>{ buscar(); },[]);

  const agora = new Date();
  const lista = setor==='Todos' ? ops : ops.filter(o=>(SETORES_STATUS[setor]||[]).includes(o.status_geral));
  const atrasadas = lista.filter(o=>o.data_prevista_entrega&&new Date(o.data_prevista_entrega)<agora).length;

  return (
    <div>
      <div className="sec-card">
        <div className="sec-hdr">OPs em Andamento — Distribuição por Setor</div>
        <div className="acn-filtros">
          <Chips rotulo="Setor" ativo={setor} onChange={setSetor}
            itens={['Todos',...Object.keys(SETORES_STATUS)].map(s => ({ id: s, rotulo: s }))} />
          <span className="acn-filtros-dir"><BotaoImprimir /></span>
        </div>
      </div>
      <Indicadores carregando={carregando} itens={[
        ...Object.entries(SETORES_STATUS).map(([s,statuses])=>{
          const n = ops.filter(o=>statuses.includes(o.status_geral)).length;
          return { l:s, v:n, tom:'info', onClick:()=>setSetor(s), apagado:n===0 };
        }),
        { l:'Atrasadas', v:atrasadas, tom:'erro' },
      ]} />
      <div className="sec-card">
        <div className="sec-hdr">{lista.length} OPs — {setor}</div>
        <div className="sec-body acn-rolagem">
          {carregando?<div className="acn-empty">Carregando...</div>:lista.length===0?<div className="acn-empty">Nenhuma OP.</div>:(
            <table className="acn-tabela"><thead><tr><th>OP</th><th>Veículo</th><th>Cliente</th><th>Tipo</th><th>Status</th><th>Entrada</th><th>Prev. Entrega</th></tr></thead>
            <tbody>{lista.map(o=>{
              const atras = o.data_prevista_entrega && new Date(o.data_prevista_entrega)<agora;
              return <tr key={o.id} className={atras?'acn-linha-alerta':undefined}>
                <td><strong className="acn-forte">{o.opl}</strong></td>
                <td>
                  <VeiculoOuEnvio o={o} />
                </td>
                <td>{o.cliente_nome||'—'}</td>
                <td>{o.tipo_projeto}</td>
                <td><Selo status={o.status_geral} /></td>
                <td>{fmtData(o.data_entrada)}</td>
                <td className={atras?'acn-txt-erro':undefined}>{fmtData(o.data_prevista_entrega)}</td>
              </tr>;
            })}</tbody></table>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Relatório: OPLs Atrasadas por Setor ──
function RelOplsAtrasadas() {
  const [ops, setOps] = useState<Livre[]>([]);
  const [carregando, setCarregando] = useState(false);

  const STATUS_FINAL = ['Faturado','Cancelado'];

  const buscar = async () => {
    setCarregando(true);
    const agora = new Date().toISOString();
    const { data } = await supabase.from('oples')
      .select('id,opl,chassi,modelo,placa,tipo_projeto,status_geral,data_entrada,data_prevista_entrega,cliente_nome,responsavel_engenharia,responsavel_producao,fluxo_entrega,quantidade')
      .not('status_geral','in','("Faturado","Cancelado","Faturado e Disponivel para Entrega")')
      .lt('data_prevista_entrega', agora)
      .not('data_prevista_entrega','is',null)
      .order('data_prevista_entrega', { ascending: true });
    setOps(data || []);
    setCarregando(false);
  };
  useEffect(()=>{ buscar(); },[]);

  const agora = new Date();
  const SETORES_STATUS = {
    'PCP/Almox':['Em Espera PCP','Aguardando Almox','Kit OK - Aguardando PCP'],
    'Produção':['Aguardando Inicio Producao','Em Producao','Retrabalho'],
    'Comercial':[STATUS_AGUARDANDO_LIBERACAO_COMERCIAL,'Aguarda Emissao NF','Devolvida Comercial'],
  };
  const porSetor = (o: Livre) => Object.entries(SETORES_STATUS).find(([,ss])=>ss.includes(o.status_geral))?.[0] || 'Outros';
  const diasAtraso = (o: Livre) => Math.floor((agora.getTime()-new Date(o.data_prevista_entrega).getTime())/86400000);

  return (
    <div>
      <div className="sec-card">
        <div className="sec-hdr">
          <span>OPs Atrasadas <Selo familia="erro" ponto={false}>{ops.length}</Selo></span>
          <BotaoImprimir />
        </div>
      </div>
      <Indicadores carregando={carregando} itens={Object.keys(SETORES_STATUS).map(s => {
        const n = ops.filter(o=>porSetor(o)===s).length;
        return { l:s, v:n, tom:n>0?'erro':'neutro' };
      })} />
      <div className="sec-card">
        <div className="sec-body acn-rolagem">
          {carregando?<div className="acn-empty">Carregando...</div>:ops.length===0?<div className="acn-empty">Nenhuma OP atrasada!</div>:(
            <table className="acn-tabela"><thead><tr><th>OP</th><th>Veículo</th><th>Cliente</th><th>Setor Atual</th><th>Status</th><th>Prev. Entrega</th><th>Atraso</th></tr></thead>
            <tbody>{ops.map(o=>(
              <tr key={o.id} className="acn-linha-alerta">
                <td><strong className="acn-forte">{o.opl}</strong></td>
                <td>
                  <VeiculoOuEnvio o={o} />
                </td>
                <td>{o.cliente_nome||'—'}</td>
                <td><strong className="acn-txt-erro">{porSetor(o)}</strong></td>
                <td><Selo familia="erro" ponto={false}>{rotuloStatus(o.status_geral)}</Selo></td>
                <td className="acn-txt-erro">{fmtData(o.data_prevista_entrega)}</td>
                <td className="acn-txt-erro">{diasAtraso(o)}d</td>
              </tr>
            ))}</tbody></table>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Relatório: Recebimentos e Envios ──
function RelRecebimentosEnvios() {
  const [ini, setIni] = useState(iniPeriodo);
  const [fim, setFim] = useState(hojeISO());
  const [recebimentos, setRecebimentos] = useState<Livre[]>([]);
  const [erroEntregas, setErroEntregas] = useState('');
  const [envios, setEnvios] = useState<Livre[]>([]);
  const [carregando, setCarregando] = useState(false);
  const [aba, setAba] = useState('rec');

  // E4 (17/11/2026): cada fornecedor de um pedido com mais de um entra no relatório com a SUA data e o SEU valor ("dados reais de quando chega o que"). O pedido de um fornecedor só
  // continua sendo uma linha, como sempre; o pedido de vários traz uma linha por entrega cuja data cai no período (a data do pedido é só a mais distante).
  const montarLinhasDeRecebimento = async (pedidos: PedidoCompra[], ini: string, fim: string) => {
    const ent = await lerEntregasDosPedidos(pedidos);
    const hoje = hojeISO();
    const linhas: Livre[] = [];
    for (const p of pedidos) {
      const entregas = entregasDoPedido(p, ent.linhas);
      if (entregas.length > 1 && !ent.erro) {
        const itens = itensComPosicao(p);
        for (const e of entregas) {
          if (!e.data_prevista || e.data_prevista < ini || e.data_prevista > fim) continue;
          const venc = (p.vencedoras || []).find((v: Livre) => String(v.cotacao_id) === String(e.cotacao_id));
          linhas.push({ chave: p.id + '|' + chaveDaEntrega(e), pedido: p, fornecedor: e.fornecedor, data: e.data_prevista, valor: venc?.valor ?? null,
            qtd: esperadoDaEntrega(p, e) || null, descricao: (e.itens?.length ? itens.filter((i) => e.itens!.includes(i.indice)).map((i) => String(i.nome)).join(' · ') : '') || p.descricao_material,
            situacao: e.situacao === 'recebida' ? 'Recebido' : e.situacao === 'divergencia' ? 'Divergência' : (p.status_compra || ''), atrasada: estaAtrasada(e, hoje) });
        }
      } else {
        const dia = String(p.data_prevista_recebimento || '').slice(0, 10);
        if (!dia || dia < ini || dia > fim) continue;
        linhas.push({ chave: String(p.id), pedido: p, fornecedor: p.fornecedor, data: dia, valor: p.valor_compra, qtd: p.quantidade, descricao: p.descricao_material, situacao: p.status_compra || '',
          atrasada: dia < hoje && p.status_compra !== 'Recebido' });
      }
    }
    return { linhas: linhas.sort((a, b) => String(a.data).localeCompare(String(b.data)) || String(a.pedido.numero_pedido).localeCompare(String(b.pedido.numero_pedido))), erro: ent.erro };
  };

  const buscar = async () => {
    setCarregando(true);
    // além dos pedidos cuja data (a mais distante) cai no período, entram os que têm a data de alguma entrega de fornecedor dentro dele
    const entPeriodo = await supabase.from('compras_entregas').select('pedido_id').gte('data_prevista', ini).lte('data_prevista', fim);
    const [recRes, envRes] = await Promise.all([
      supabase.from('pcp_pedidos_compra').select('*')
        .gte('data_prevista_recebimento', ini)
        .lte('data_prevista_recebimento', fim)
        .order('data_prevista_recebimento', { ascending: true }),
      supabase.from('oples').select('id,opl,chassi,modelo,placa,tipo_projeto,status_geral,data_entrega,data_prevista_entrega,cliente_nome,fluxo_entrega,quantidade')
        .in('status_geral',['Faturado e Disponivel para Entrega','Faturado'])
        .gte('data_entrada', ini+'T00:00:00')
        .lte('data_entrada', fim+'T23:59:59')
        .order('data_entrega', { ascending: false }),
    ]);
    // a leitura que falha não pode virar "nenhum recebimento no período"
    // os pedidos que entram só pela data de uma entrega de fornecedor são lidos por id, em blocos de 80
    let pedidosDoPeriodo = recRes.data || []; let erroExtras = '';
    if (!recRes.error && !entPeriodo.error) {
      const jaLidos = new Set(pedidosDoPeriodo.map((p) => String(p.id)));
      const faltam = [...new Set((entPeriodo.data || []).map((l) => String(l.pedido_id)))].filter(id => !jaLidos.has(id));
      for (let i = 0; i < faltam.length && !erroExtras; i += 80) {
        const { data: extras, error: erroLeitura } = await supabase.from('pcp_pedidos_compra').select('*').in('id', faltam.slice(i, i + 80));
        if (erroLeitura) erroExtras = erroLeitura.message; else pedidosDoPeriodo = [...pedidosDoPeriodo, ...(extras || [])];
      }
    }
    // V3b (24/11/2026): o valor da compra e o de cada fornecedor moram em `pcp_pedidos_compra_valores`
    const pedidosComValor = recRes.error ? { pedidos: pedidosDoPeriodo, erro: '' } : await anexarValoresDosPedidos(pedidosDoPeriodo);
    if (pedidosComValor.erro) erroExtras = erroExtras || 'valores das compras: ' + pedidosComValor.erro;
    const montado = recRes.error ? { linhas: [], erro: null } : await montarLinhasDeRecebimento(pedidosComValor.pedidos, ini, fim);
    setErroEntregas(recRes.error ? `Não foi possível ler os pedidos (${recRes.error.message}).` : entPeriodo.error || erroExtras ? `Não foi possível ler as entregas por fornecedor (${entPeriodo.error?.message || erroExtras}); pedidos de vários fornecedores podem faltar.` : montado.erro ? `Não foi possível ler a data de cada fornecedor (${montado.erro}); os pedidos de vários fornecedores aparecem com a data mais distante.` : '');
    setRecebimentos(montado.linhas);
    setEnvios(envRes.data || []);
    setCarregando(false);
  };
  useEffect(()=>{ buscar(); },[]);

  const fmtVal = (v: unknown) => v ? new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(v as number) : '—';

  return (
    <div>
      <div className="sec-card">
        <div className="sec-hdr">Recebimentos e Envios</div>
        <FiltroPeriodo ini={ini} setIni={setIni} fim={fim} setFim={setFim} onFiltrar={buscar} imprimir />
        <div className="sec-body">
          <Chips rotulo="Mostrar" ativo={aba} onChange={setAba} itens={[
            { id: 'rec', rotulo: `Recebimentos de Mercadoria (${recebimentos.length})` },
            { id: 'env', rotulo: `Envios/Entregas (${envios.length})` },
          ]} />
        </div>
      </div>
      {aba==='rec' && (
        <div className="sec-card">
          <div className="sec-hdr">
            <span>Recebimentos Previstos <Selo familia="info" ponto={false}>{recebimentos.length}</Selo></span>
          </div>
          <div className="sec-body acn-rolagem">
            {erroEntregas && <Faixa tom="erro">{erroEntregas}</Faixa>}
            {carregando?<div className="acn-empty">Carregando...</div>:recebimentos.length===0?<div className="acn-empty">Nenhum recebimento no período.</div>:(
              <table className="acn-tabela"><thead><tr><th>Nº Pedido</th><th>Descrição</th><th>Fornecedor</th><th>Qtd</th><th>Prev. Recebimento</th><th>Valor</th><th>Status</th></tr></thead>
              <tbody>{recebimentos.map(r=>{
                // 'Recebido' desde 22/09/2026 (era 'Concluído'): com o nome
                // antigo, compra já recebida continuava saindo como atrasada
                return <tr key={r.chave} className={r.atrasada?'acn-linha-alerta':undefined}>
                  <td><strong className="acn-forte">{r.pedido.numero_pedido||'—'}</strong></td>
                  <td className="acn-texto-longo">{r.descricao||'—'}</td>
                  <td>{r.fornecedor||'—'}</td>
                  <td>{r.qtd||'—'}</td>
                  <td className={r.atrasada?'acn-txt-erro':undefined}>{fmtData(r.data)}</td>
                  <td>{fmtVal(r.valor)}</td>
                  <td><Selo familia={r.situacao==='Recebido'?'ok':r.situacao==='Divergência'?'atencao':r.situacao==='Em Andamento'?'info':'neutro'}>{r.situacao||'—'}</Selo></td>
                </tr>;
              })}</tbody></table>
            )}
          </div>
        </div>
      )}
      {aba==='env' && (
        <div className="sec-card">
          <div className="sec-hdr">
            <span>Envios/Entregas <Selo familia="ok" ponto={false}>{envios.length}</Selo></span>
          </div>
          <div className="sec-body acn-rolagem">
            {carregando?<div className="acn-empty">Carregando...</div>:envios.length===0?<div className="acn-empty">Nenhum envio no período.</div>:(
              <table className="acn-tabela"><thead><tr><th>OP</th><th>Veículo</th><th>Cliente</th><th>Tipo</th><th>Status</th><th>Data Entrega</th></tr></thead>
              <tbody>{envios.map(o=>(
                <tr key={o.id}>
                  <td><strong className="acn-forte">{o.opl}</strong></td>
                  <td>
                    <VeiculoOuEnvio o={o} />
                  </td>
                  <td>{o.cliente_nome||'—'}</td>
                  <td>{o.tipo_projeto}</td>
                  <td><Selo familia="ok">{rotuloStatus(o.status_geral)}</Selo></td>
                  <td>{fmtData(o.data_entrega)||'—'}</td>
                </tr>
              ))}</tbody></table>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Relatório: Demandas Avulsas ──
function RelDemandasAvulsas() {
  const [ini, setIni] = useState(iniPeriodo);
  const [fim, setFim] = useState(hojeISO());
  const [periodo, setPeriodo] = useState<{ ini: string; fim: string } | null>(null);   // o período do último "Filtrar" (o quadro da hora extra lê por ele, não a cada tecla da data)
  const [dados, setDados] = useState<Livre[]>([]);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState('');

  const buscar = async () => {
    setPeriodo({ ini, fim });
    setCarregando(true);
    const { data, error } = await supabase.from('demandas_setoriais')
      .select('*')
      .or('numero_opl.is.null,numero_opl.eq.')
      .gte('data_abertura', ini+'T00:00:00')
      .lte('data_abertura', fim+'T23:59:59')
      .order('data_abertura', { ascending: false });
    setErro(error ? error.message : '');   // 24/12/2026: a leitura recusada virava "nenhuma demanda avulsa"
    setDados(data || []);
    setCarregando(false);
  };
  useEffect(()=>{ buscar(); },[]);

  const porSetor: Record<string, number> = dados.reduce((acc: Record<string, number>, d)=>{
    const s = d.setor_destino||'Sem setor';
    acc[s] = (acc[s]||0)+1;
    return acc;
  },{} as Record<string, number>);

  return (
    <div>
      <div className="sec-card">
        <div className="sec-hdr">Demandas Avulsas (sem OP vinculada)</div>
        <FiltroPeriodo ini={ini} setIni={setIni} fim={fim} setFim={setFim} onFiltrar={buscar} imprimir />
      </div>
      <Indicadores itens={Object.entries(porSetor).sort((a,b)=>b[1]-a[1]).map(([s,n]) => ({ l:s, v:n, tom:'marca' }))} />
      <div className="sec-card">
        <div className="sec-hdr">{erro ? 'Demandas Avulsas no período' : `${dados.length} Demandas Avulsas no período`}</div>
        <div className="sec-body acn-rolagem">
          {carregando?<div className="acn-empty">Carregando...</div>:erro?<Faixa tom="erro" acao={<Botao pequeno onClick={buscar}>Tentar de novo</Botao>}>Não foi possível ler as demandas avulsas ({erro}). Isto NÃO quer dizer que não haja nenhuma.</Faixa>:dados.length===0?<div className="acn-empty">Nenhuma demanda avulsa no período.</div>:(
            <table className="acn-tabela"><thead><tr><th>Data</th><th>Setor</th><th>Descrição</th><th>Status</th><th>Responsável</th><th>Tempo</th></tr></thead>
            <tbody>{dados.map(d=>(
              <tr key={d.id}>
                <td>{fmtData(d.data_abertura)}</td>
                <td>{d.setor_destino||'—'}</td>
                <td className="acn-texto-longo">{d.descricao||'—'}</td>
                <td><Selo status={d.status} /></td>
                <td>{d.responsavel_nome||'—'}</td>
                <td>{fmtH(d.tempo_execucao_horas)}</td>
              </tr>
            ))}</tbody></table>
          )}
        </div>
      </div>
      {periodo && <HorasExtrasDasDemandas periodo={periodo} />}
    </div>
  );
}

// ── Relatório: OPLs Paradas ──
function RelOplsParadas() {
  const [ops, setOps] = useState<Livre[]>([]);
  const [carregando, setCarregando] = useState(false);

  const STATUS_PARADA = ['Devolvida PCP','Devolvida Comercial','Retrabalho','Aguardando Agendamento Manutenção'];

  const buscar = async () => {
    setCarregando(true);
    const { data } = await supabase.from('oples')
      .select('id,opl,chassi,modelo,placa,tipo_projeto,status_geral,data_entrada,data_prevista_entrega,cliente_nome,responsavel_engenharia,responsavel_producao,fluxo_entrega,quantidade')
      .in('status_geral', STATUS_PARADA)
      .order('data_entrada', { ascending: true });
    setOps(data || []);
    setCarregando(false);
  };
  useEffect(()=>{ buscar(); },[]);

  const agora = new Date();
  const diasParada = (o: Livre) => Math.floor((agora.getTime()-new Date(o.data_entrada).getTime())/86400000);

  return (
    <div>
      <div className="sec-card">
        <div className="sec-hdr">
          <span>OPs Paradas / Devolvidas <Selo familia="atencao" ponto={false}>{ops.length}</Selo></span>
          <BotaoImprimir />
        </div>
      </div>
      <Indicadores carregando={carregando} itens={STATUS_PARADA.map(s => {
        const n = ops.filter(o=>o.status_geral===s).length;
        return { l:s, v:n, tom:n>0?'atencao':'neutro' };
      })} />
      <div className="sec-card">
        <div className="sec-body acn-rolagem">
          {carregando?<div className="acn-empty">Carregando...</div>:ops.length===0?<div className="acn-empty">Nenhuma OP parada!</div>:(
            <table className="acn-tabela"><thead><tr><th>OP</th><th>Veículo</th><th>Cliente</th><th>Motivo</th><th>Entrada</th><th>Prev. Entrega</th><th>Dias Parada</th></tr></thead>
            <tbody>{ops.sort((a,b)=>diasParada(b)-diasParada(a)).map(o=>(
              <tr key={o.id} className="acn-linha-alerta">
                <td><strong className="acn-forte">{o.opl}</strong></td>
                <td>
                  <VeiculoOuEnvio o={o} />
                </td>
                <td>{o.cliente_nome||'—'}</td>
                <td><Selo familia="atencao">{rotuloStatus(o.status_geral)}</Selo></td>
                <td>{fmtData(o.data_entrada)}</td>
                <td className="acn-txt-erro">{fmtData(o.data_prevista_entrega)}</td>
                <td className="acn-txt-erro">{diasParada(o)}d</td>
              </tr>
            ))}</tbody></table>
          )}
        </div>
      </div>
    </div>
  );
}

// ── REL CENTRO DE CUSTO ──
function RelCentroCusto() {
  const [rows, setRows] = useState<Livre[]>([]);
  const [despesas, setDespesas] = useState<Livre[]>([]);
  const [centrosCusto, setCentrosCusto] = useState<Livre[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      setLoading(true);
      const [{ data, error }, { data: dData }, { data: cData }] = await Promise.all([
        supabase.from('pcp_pedidos_compra')
          .select('id,numero_pedido,descricao_material,fornecedor,valor_compra,centro_custo,centro_custo_id,status_compra,data_criacao')
          .or('centro_custo.not.is.null,centro_custo_id.not.is.null')
          .order('data_criacao',{ascending:false}),
        supabase.from('centro_custo_despesas').select('*').order('data',{ascending:false}),
        supabase.from('centros_custo').select('*'),
      ]);
      if (!error && data) {
        const comValor = await anexarValoresDosPedidos(data, true);   // V3b: o valor da compra mora em `pcp_pedidos_compra_valores`
        setRows(comValor.pedidos.map((p) => ({ ...p, valor_total: p.valor_compra, data_pedido: p.data_criacao })));
      }
      setDespesas(dData || []);
      setCentrosCusto(cData || []);
      setLoading(false);
    })();
  }, []);

  // Normaliza despesas avulsas para o mesmo formato de linha das compras,
  // para poderem entrar na mesma tabela/agrupamento.
  const despesasComoLinhas = despesas
    .filter((d) => d.centro_custo_id)
    .map((d) => ({
      id: `desp-${d.id}`, numero_pedido: null as string | null, descricao_material: d.descricao || 'Despesa avulsa',
      fornecedor: d.criado_por_nome || null, valor_total: d.valor, centro_custo: null as string | null,
      centro_custo_id: d.centro_custo_id, status_compra: 'Despesa avulsa', data_pedido: d.data,
      isDespesa: true,
    }));
  const todasLinhas = [...rows, ...despesasComoLinhas];

  // Agrupar por centro de custo — prioriza a FK real (centro_custo_id, com
  // cadeia hierárquica no rótulo) sobre o texto livre legado, propagando
  // cada item também para todos os centros ANCESTRAIS (um pedido/despesa de
  // um centro filho conta também no total do pai, do avô, etc).
  const centrosPorId = Object.fromEntries(centrosCusto.map((c) => [c.id, c]));
  const ancestraisEDe = (centroId: string) => {
    const cadeia: Livre[] = [];
    let atual = centrosPorId[centroId];
    let guarda = 0;
    while (atual && guarda++ < 10) { cadeia.push(atual); atual = atual.parent_id ? centrosPorId[atual.parent_id] : null; }
    return cadeia;
  };
  const grupos: Record<string, Livre[]> = {};
  for (const r of todasLinhas) {
    if (r.centro_custo_id && centrosPorId[r.centro_custo_id]) {
      for (const c of ancestraisEDe(r.centro_custo_id)) {
        const k = labelHierarquico(c, centrosCusto) + ' — ' + c.nome;
        if (!grupos[k]) grupos[k] = [];
        grupos[k].push(r);
      }
    } else {
      const k = r.centro_custo || '—';
      if (!grupos[k]) grupos[k] = [];
      grupos[k].push(r);
    }
  }
  const centros = Object.keys(grupos).sort();

  const fmt = (v: unknown) => v!=null ? `R$ ${Number(v).toLocaleString('pt-BR',{minimumFractionDigits:2})}` : '—';
  const total = (g: Livre[]) => g.reduce((s,r)=>s+Number(r.valor_total||0),0);

  if (loading) return <div className="acn-empty">Carregando...</div>;
  if (centros.length===0) return <div className="acn-empty">Nenhuma compra ou despesa com centro de custo definido.</div>;

  const totalGeral = todasLinhas.reduce((s,r)=>s+Number(r.valor_total||0),0);

  return (
    <div>
      {/* Resumo geral */}
      <Indicadores itens={[
        { l:'CENTROS COM LANÇAMENTOS', v:centros.length, tom:'info' },
        { l:'TOTAL GERAL (COMPRAS + DESPESAS)', v:fmt(totalGeral), tom:'ok' },
        { l:'LANÇAMENTOS TOTAL', v:todasLinhas.length, tom:'atencao' },
      ]} />

      {/* Um quadro por centro de custo, RECOLHIDO ao abrir: o clique no cabeçalho abre e fecha (recolhimento do quadro, o mesmo do resto do sistema) */}
      {centros.map(centro => {
        const itens = grupos[centro];
        const tot = total(itens);
        const pct = totalGeral > 0 ? (tot/totalGeral*100).toFixed(1) : '0';
        return (
          <div key={centro} className="sec-card sec-collapsed">
            <div className="sec-hdr">
              <span className="acn-forte">{centro}</span>
              <span className="acn-fraco">{itens.length} pedido{itens.length!==1?'s':''}</span>
              <Selo familia="info" ponto={false}>{fmt(tot)}</Selo>
              <Tag>{pct}%</Tag>
            </div>
            <div className="sec-body acn-rolagem">
              <table className="acn-tabela">
                <thead>
                  <tr>
                    <th>Pedido</th>
                    <th>Descrição</th>
                    <th>Fornecedor</th>
                    <th>Status</th>
                    <th>Data</th>
                    <th className="acn-dir">Valor</th>
                  </tr>
                </thead>
                <tbody>
                  {itens.map(r=>(
                    <tr key={r.id}>
                      <td><strong className="acn-forte">{r.numero_pedido||'—'}</strong></td>
                      <td className="acn-texto-longo">{r.descricao_material||'—'}</td>
                      <td>{r.fornecedor||'—'}</td>
                      <td><Tag>{r.status_compra||'—'}</Tag></td>
                      <td>{r.data_pedido ? new Date(r.data_pedido).toLocaleDateString('pt-BR') : '—'}</td>
                      <td className="acn-dir acn-forte">{fmt(r.valor_total)}</td>
                    </tr>
                  ))}
                  <tr>
                    <td colSpan={5} className="acn-dir acn-fraco">TOTAL {centro}</td>
                    <td className="acn-dir acn-forte">{fmt(tot)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ── RELATÓRIO DE MARKUP POR VENDEDOR ──
// Agrupa as cotações vinculadas (cotacoes_precos_vinculos) por vendedor —
// responsável no Comercial/CRM, operador/analista em Licitações — usando a
// mesma regra de "cotação alvo" (vencedora, senão a de maior versão) e a
// mesma média por item que já alimenta o termômetro nos cards
// (markupPonderadoItens/cotacaoAlvo, MarkupTermometro.tsx — sem duplicar a conta).
function RelMarkupVendedor() {
  const hoje = new Date();
  const [mes, setMes]     = useMesDoRelatorio('markup');
  const [funil, setFunil] = useState('todos'); // 'todos' | 'crm' | 'licitacao'
  const [linhas, setLinhas] = useState<Livre[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const carregar = async () => {
      setLoading(true);
      const tipos = funil === 'todos' ? ['crm', 'licitacao'] : [funil];
      const { data: vinc } = await supabase.from('cotacoes_precos_vinculos')
        .select('cotacao_id, processo_id, tipo').in('tipo', tipos);
      if (!vinc || !vinc.length) { setLinhas([]); setLoading(false); return; }

      const cotacaoIds = [...new Set(vinc.map((v) => v.cotacao_id))];
      const { data: cotacoes } = await supabase.from('cotacoes_precos')
        .select('id, itens, vencedora, versao, criado_em').in('id', cotacaoIds);
      const cotacaoPorId: Record<string, Livre> = {};
      (cotacoes || []).forEach((c) => { cotacaoPorId[c.id] = c; });

      // Agrupa por processo (tipo+id) — pode haver várias versões da mesma cotação
      const cotsPorProcesso: Record<string, Livre[]> = {};
      vinc.forEach((v) => {
        const c = cotacaoPorId[v.cotacao_id];
        if (!c) return;
        const chave = `${v.tipo}:${v.processo_id}`;
        (cotsPorProcesso[chave] ||= []).push(c);
      });

      // Resolve a cotação alvo de cada processo, filtra por mês (criado_em) e
      // calcula a média — separa os ids por tipo pra buscar o nome do vendedor
      const processosCrm: string[] = [], processosLic: string[] = [];
      const alvoPorProcesso: Record<string, Livre> = {};
      Object.entries(cotsPorProcesso).forEach(([chave, cots]) => {
        const [tipo, processoId] = chave.split(':');
        const alvo = cotacaoAlvo(cots);
        if (!alvo) return;
        if (mes && (alvo.criado_em || '').slice(0, 7) !== mes) return;
        const media = markupPonderadoItens(alvo.itens);
        if (media === null) return;
        alvoPorProcesso[chave] = { tipo, processoId, media };
        (tipo === 'crm' ? processosCrm : processosLic).push(processoId);
      });

      const [{ data: crmData }, { data: licData }] = await Promise.all([
        processosCrm.length ? supabase.from('crm_oportunidades_basico').select('id, responsavel_nome').in('id', processosCrm) : Promise.resolve({ data: [] }),
        processosLic.length ? supabase.from('licitacoes_basico').select('id, operador, analista_nome').in('id', processosLic) : Promise.resolve({ data: [] }),
      ]);
      const nomeCrm: Record<string, string | null> = {}; (crmData || []).forEach((o) => { nomeCrm[o.id!] = o.responsavel_nome || null; });
      const nomeLic: Record<string, string | null> = {}; (licData || []).forEach((l) => { nomeLic[l.id!] = l.operador || l.analista_nome || null; });

      // Agrupa por vendedor (nome + funil, pra não misturar quem atua nos 2)
      const porVendedor: Record<string, Livre> = {};
      Object.values(alvoPorProcesso).forEach(({ tipo, processoId, media }) => {
        const nome = tipo === 'crm' ? nomeCrm[processoId] : nomeLic[processoId];
        if (!nome) return;
        const chave = `${nome}__${tipo}`;
        if (!porVendedor[chave]) porVendedor[chave] = { nome, funil: tipo, qtd: 0, soma: 0, porFaixa: {} };
        const v = porVendedor[chave];
        v.qtd++; v.soma += media;
        const banda = corMarkup(media).id;
        v.porFaixa[banda] = (v.porFaixa[banda] || 0) + 1;
      });

      const resultado = Object.values(porVendedor)
        .map((v): Livre => ({ ...v, mediaMarkup: v.soma / v.qtd }))
        .sort((a, b) => b.qtd - a.qtd);
      setLinhas(resultado);
      setLoading(false);
    };
    carregar();
  }, [mes, funil]);

  const [anoLabel, mesNumLabel] = mes ? mes.split('-') : [null, null];
  const nomesMes = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];
  const labelMes = mes ? `${nomesMes[Number(mesNumLabel) - 1]}/${anoLabel}` : 'todos os períodos';

  const FUNIS = [
    { id: 'todos', label: 'Todos' },
    { id: 'crm', label: 'Comercial/CRM' },
    { id: 'licitacao', label: 'Licitações' },
  ];

  return (
    <div>
      <div className="sec-card">
        <div className="acn-filtros acn-filtros-campos">
          <div className="form-group">
            <label className="acn-label">Mês de Referência</label>
            <input type="month" className="acn-input" value={mes} onChange={(e) => setMes(e.target.value)} />
          </div>
          {mes && <Botao variante="secundario" onClick={() => setMes('')}>Todos</Botao>}
          <div className="form-group">
            <label className="acn-label">Funil</label>
            <Chips rotulo="Funil" ativo={funil} onChange={setFunil} itens={FUNIS.map(f => ({ id: f.id, rotulo: f.label }))} />
          </div>
          {!loading && (
            <span className="acn-fraco">
              {linhas.length} vendedor(es) com cotação vinculada em {labelMes}
            </span>
          )}
        </div>
      </div>

      {loading ? (
        <div className="acn-empty">Carregando...</div>
      ) : linhas.length === 0 ? (
        <div className="acn-empty">
          Nenhuma cotação vinculada encontrada nesse período/funil.
        </div>
      ) : (
        <div className="sec-card">
          <div className="sec-body acn-rolagem">
            <table className="acn-tabela">
              <thead>
                <tr>
                  <th>Vendedor</th>
                  <th>Funil</th>
                  <th className="acn-centro">Propostas</th>
                  <th>Markup Médio</th>
                  {MARKUP_BANDAS.map((b) => (
                    // a cor de cada faixa vem da escala do termômetro de markup (MarkupTermometro.tsx) — é dado, não enfeite
                    <th key={b.id} className="acn-centro" style={{ color: b.cor }} title={b.label}>
                      {b.id === 'dourado' ? '🥇' : '●'}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {linhas.map((v) => (
                  <tr key={v.nome + v.funil}>
                    <td className="acn-forte">{v.nome}</td>
                    <td className="acn-fraco">{v.funil === 'crm' ? 'Comercial/CRM' : 'Licitações'}</td>
                    <td className="acn-centro acn-forte">{v.qtd}</td>
                    <td>
                      <span className="acn-acoes-linha acn-rel-markup">
                        <Termometro pct={v.mediaMarkup} size={16} />
                        <strong style={{ color: corMarkup(v.mediaMarkup).cor }}>{v.mediaMarkup.toFixed(1)}%</strong>
                      </span>
                    </td>
                    {MARKUP_BANDAS.map((b) => (
                      <td key={b.id} className={'acn-centro' + (v.porFaixa[b.id] ? ' acn-forte' : ' acn-fraco')}
                        style={v.porFaixa[b.id] ? { color: b.cor } : undefined}>
                        {v.porFaixa[b.id] || 0}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

// ── RELATÓRIO DE COMISSÕES ──
function RelComissoes() {
  const hoje = new Date();
  const [mes, setMes] = useMesDoRelatorio('comissoes');
  const [funcionarios, setFuncionarios] = useState<Livre[]>([]);
  const [ops, setOps] = useState<Livre[]>([]);
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState('');
  const [divisorLote, setDivisorLote] = useState<Record<string, number>>({});
  const [emitindo, setEmitindo] = useState(false);
  const [tipoPorOp, setTipoPorOp] = useState<Record<string, string | null>>({});   // opId → tipo de negócio do card do CRM
  // 06/10/2026 (pedido do usuário): a tela só calculava a comissão dos VENDEDORES; o pessoal da Produção, Serralheria e Adaptação aparecia como blocos vazios ("Nenhuma OP faturada"). Agora são duas visões
  // do mesmo mês: Vendedores (como sempre) e Produção (a mesma conta do RH › Comissões de Técnicos, vinda de ComissaoCalculo.ts).
  const [visao, setVisao] = useState<'vendedores'|'producao'>('vendedores');

  const fmtR = (v: unknown) => v != null ? `R$ ${Number(v).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2})}` : '—';

  useEffect(() => {
    const carregar = async () => {
      setErro('');
      if (!/^\d{4}-\d{2}$/.test(mes)) { setFuncionarios([]); setOps([]); return; }   // campo de mês apagado: nada a consultar
      setLoading(true);
      // Etapa 7.19 (01/10/2026, R15): (1) o fim do mês era pedido como "AAAA-MM-31": em mês de 30 dias (e fevereiro) o banco RECUSAVA o pedido (data que não existe) e o relatório aparecia vazio,
      // sem aviso; em mês de 31 dias, data_emissao_nf é data-e-hora e "até o dia 31" vira meia-noite UTC — o dia 31 depois das 21h de Brasília ficava de fora. Agora o período é
      // [dia 1 às 00h, dia 1 do mês seguinte às 00h) em Brasília (-03:00, sem horário de verão desde 2019), como na Etapa 7.17. (2) Só contava a OP na situação exatamente "Faturado", e ela sai do
      // relatório ao avançar para "Faturado e Disponivel para Entrega" (em setembro, 3 OPs com NF emitida e nenhuma aparecia): por decisão do usuário, conta TODA OP com NF emitida no mês, em
      // qualquer situação — o mesmo critério da Comissão de Técnicos. (3) O erro do banco passa a ser avisado em vez de virar um relatório vazio.
      const [anoM, mesM] = mes.split('-').map(Number);
      const proximoMes = mesM === 12 ? `${anoM + 1}-01` : `${anoM}-${String(mesM + 1).padStart(2, '0')}`;
      const [resFuncs, resOps, divisores, dep] = await Promise.all([
        supabase.from('rh_funcionarios_basico').select('id,nome,cargo,departamento,ativo,percentual_comissao,percentuais_por_tipo,incide_em,recebe_comissao').eq('recebe_comissao', true),
        // Documento detalhado (05/10/2026): o número da NF e as datas de conclusão e de entrega vão junto, para o PDF mostrar as datas de cada comissão
        supabase.from('oples').select('id,opl,crm_oportunidade_id,responsavel_comercial,cliente_nome,status_geral,data_emissao_nf,numero_nf,nfe,numero_nf_servico,data_conclusao_producao,data_entrega')
          .gte('data_emissao_nf', `${mes}-01T00:00:00-03:00`)
          .lt('data_emissao_nf', `${proximoMes}-01T00:00:00-03:00`),
        lerDivisorPorBaseDeLote(),
        lerDepartamentos(),
      ]);
      const falha = resFuncs.error || resOps.error;
      if (falha) setErro(falha.message);
      // 14/10/2026: os departamentos vêm da lista do RH (se a leitura falhar, vale o texto antigo, que continua no cadastro) — "é do Comercial?" decide quem aparece sem ter vendido
      setFuncionarios(resFuncs.data ? (dep.erro ? resFuncs.data : anexarDepartamentos(resFuncs.data as { id: string }[], dep.departamentos, dep.vinculos)) : []);
      // o valor da OP mora em `oples_valores` (V2b, 24/11/2026); leitura recusada é avisada, nunca vira comissão zerada
      const opsComValor = await anexarValoresDasOps(resOps.data || []);
      if (opsComValor.erro) setErro('Não foi possível ler os valores das OPs: ' + opsComValor.erro);
      setOps(opsComValor.ops);
      // 08/10/2026: tipo de negócio (Revenda/Venda/Pós-vendas) de cada OP = o do card do CRM a que ela está ligada; decide qual percentual do vendedor vale
      const idsCrm = [...new Set((resOps.data || []).map((x) => x.crm_oportunidade_id).filter(Boolean))];
      const tiposCrm: Record<string, string> = {};
      if (idsCrm.length) {
        const { data: cards } = await supabase.from('crm_oportunidades_basico').select('id,tipo_negocio').in('id', idsCrm);
        (cards || []).forEach((c: Livre) => { if (c.tipo_negocio) tiposCrm[c.id] = c.tipo_negocio; });
      }
      setTipoPorOp(Object.fromEntries((resOps.data || []).map((x: Livre) => [x.id, tiposCrm[x.crm_oportunidade_id] || null])));
      setDivisorLote(divisores);
      setLoading(false);
    };
    carregar();
  }, [mes]);

  // Etapa 7.25 (01/10/2026, pedido do usuário): OP de lote (vários veículos) guarda em cada veículo o valor do LOTE inteiro — a base da comissão é o valor de UM veículo, como na
  // Comissão de Técnicos do RH (OpLotes.ts). Exemplo real: o lote 1560.2608 tem 16 veículos de R$ 46.636,32 e só o /15 foi faturado: a base é R$ 2.914,77, não os R$ 46.636,32.
  const divisorDe = (o: Livre) => divisorLote[baseOplDe(o.opl)] || 1;
  // 10/12/2026 (decisão do Matheus): o frete cobrado do cliente soma no valor da OP, mas não entra na comissão do vendedor
  const valorDe = (o: Livre) => { const v = valorSemFrete(o); return v != null ? v / divisorDe(o) : v; };

  // Calcular comissão por vendedor
  const comissoes = funcionarios.map((f): Livre => {
    const opsVendedor = ops.filter(o =>
      (o.responsavel_comercial || '').toLowerCase().trim() === (f.nome || '').toLowerCase().trim()
    );
    // cada OP carrega o tipo de negócio, o percentual que valeu e se foi o do tipo (_porTipo); a comissão é a soma OP a OP
    const opsVendedorPct = opsVendedor.map(o => { const r = percentualDoVendedor(f, tipoPorOp[o.id]); return { ...o, _tipo: r.tipo, _pct: r.pct, _porTipo: r.porTipo }; });
    const baseTotal = opsVendedor.reduce((s, o) => s + (Number(valorDe(o)) || 0), 0);
    const comissao  = opsVendedorPct.reduce((s, o) => s + (Number(valorDe(o)) || 0) * (o._pct / 100), 0);
    return { ...f, opsVendedor: opsVendedorPct, baseTotal, comissao };
  });

  // Vendedores com OPs faturadas mas sem cadastro no RH (aviso)
  const vendedoresOps = [...new Set(ops.map(o => o.responsavel_comercial).filter(Boolean))];
  const semCadastro   = vendedoresOps.filter(v =>
    !funcionarios.some(f => f.nome.toLowerCase().trim() === v.toLowerCase().trim())
  );

  const totalComissoes = comissoes.reduce((s, c) => s + c.comissao, 0);
  const totalBase      = comissoes.reduce((s, c) => s + c.baseTotal, 0);

  // 05/10/2026 (ao testar a comissão de outubro): a OP de um vendedor sem "Recebe comissão" no RH (ou sem vendedor na OP) não entrava em bloco nenhum — só o nome do vendedor
  // aparecia num aviso, e parecia que a tela "não trazia" a nota. Agora cada uma dessas OPs aparece numa tabela com o motivo; e o vendedor com comissão mas SEM percentual
  // (a comissão sai R$ 0,00) é avisado. Quem cadastra o percentual continua sendo o RH.
  const nomeNorm = (s: unknown) => String(s || '').toLowerCase().trim();
  const opsSemComissao = ops.filter(o => !funcionarios.some(f => nomeNorm(f.nome) === nomeNorm(o.responsavel_comercial)));
  const vendedoresSemPercentual = comissoes.filter(c => c.opsVendedor.length > 0 && c.opsVendedor.some((o: Livre) => !(o._pct > 0)));
  // Quem tem "Recebe comissão" mas não vendeu nada no mês e NÃO é do Comercial/Licitações é técnico (Produção, Serralheria, Adaptação): a comissão dele está na visão Produção, e o bloco vazio aqui só confundia.
  // (14/10/2026: quem já foi desligado só aparece se vendeu no mês — o bloco vazio de um desligado ficaria na tela para sempre)
  const ehDoComercial = (f: Livre) => f.ativo !== false && /COMERCIAL|LICITA/i.test(departamentosTexto(f, ' '));
  const comissoesVisiveis = comissoes.filter(c => c.opsVendedor.length > 0 || ehDoComercial(c));
  const foraDaVisao = comissoes.filter(c => !comissoesVisiveis.includes(c));

  const [mesLabel] = mes.split('-').reverse();
  const [anoLabel, mesNumLabel] = mes.split('-');
  const nomesMes = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];
  const labelMes = `${nomesMes[Number(mesNumLabel)-1]}/${anoLabel}`;
  const mesesLongos = ['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];

  // Documento detalhado em PDF (pedido do usuário em 05/10/2026): por vendedor, cada OP com NF, as datas (conclusão, emissão da NF, entrega), a base, o % e a comissão
  const emitirDocumentoPdf = async () => {
    setEmitindo(true);
    try {
      let usuario: UsuarioLogado = {} as UsuarioLogado; try { usuario = JSON.parse(localStorage.getItem('user') || '{}'); } catch {}
      const modelo = montarModeloVendedores({ mesLabel: `${mesesLongos[Number(mesNumLabel)-1]} de ${anoLabel}`, comissoes, ops, valorDe, divisorDe, emitidoPor: usuario?.nome });
      await emitirDocumento(modelo);
    } catch (e: any) { // any-ok: erro qualquer, só se lê a mensagem
      if (!tratarFalhaDeArquivoNovo(e)) alert('Não foi possível gerar o documento: ' + (e?.message || e)); }
    setEmitindo(false);
  };

  return (
    <div>
      {/* Seletor de mês */}
      <div className="sec-card">
        <div className="acn-filtros acn-filtros-campos">
          <div className="form-group">
            <label className="acn-label">Mês de Referência</label>
            <input type="month" className="acn-input" value={mes} onChange={e=>setMes(e.target.value)} />
          </div>
          <Chips ativo={visao} onChange={id => setVisao(id as typeof visao)} rotulo="Quem aparece no relatório" itens={[
            { id:'vendedores', rotulo:'Vendedores' },
            { id:'producao',   rotulo:'Produção, Serralheria e Adaptação' },
          ]} />
          {visao === 'vendedores' && !loading && !erro && (
            <span className="acn-fraco">
              {ops.length} OP(s) faturada(s) em {labelMes} · {comissoesVisiveis.length} vendedor(es) com comissão cadastrada
            </span>
          )}
          {visao === 'vendedores' && (
            <Botao variante="primario" icone={mdiFilePdfBox} onClick={emitirDocumentoPdf} disabled={emitindo || loading || !!erro}>
              {emitindo ? 'Gerando…' : 'Emitir documento detalhado (PDF)'}
            </Botao>
          )}
        </div>
      </div>

      {visao === 'producao' ? (
        <RelComissoesProducao mes={mes} labelMes={labelMes} periodo={`${mesesLongos[Number(mesNumLabel)-1].replace(/^./, s => s.toUpperCase())}/${anoLabel}`} />
      ) : loading ? (
        <div className="acn-empty">Carregando...</div>
      ) : erro ? (
        <Faixa tom="erro">Não consegui ler as OPs faturadas de {labelMes}: {erro}</Faixa>
      ) : (
        <>
          {/* Cards de resumo */}
          <Indicadores itens={[
            { l:'Total Faturado (Base)', v:fmtR(totalBase), tom:'info' },
            { l:'Total Comissões', v:fmtR(totalComissoes), tom:'ok' },
            { l:'OPs Faturadas', v:ops.length, tom:'neutro' },
          ]} />

          {/* Aviso de vendedores sem cadastro */}
          {semCadastro.length > 0 && (
            <Faixa tom="atencao">
              <strong>Vendedores com OPs faturadas mas sem comissão cadastrada no RH:</strong>{' '}
              {semCadastro.join(', ')}
            </Faixa>
          )}

          {vendedoresSemPercentual.length > 0 && (
            <Faixa tom="atencao">
              <strong>Vendedor com OPs faturadas mas sem percentual de comissão cadastrado (a comissão sai R$ 0,00):</strong>{' '}
              {vendedoresSemPercentual.map(c => c.nome).join(', ')}. O percentual se cadastra em RH → Funcionários.
            </Faixa>
          )}

          {opsSemComissao.length > 0 && (
            <div className="sec-card">
              <div className="sec-hdr">
                <span><span className="acn-forte">OPs faturadas em {labelMes} que NÃO geraram comissão</span> <span className="acn-fraco">({opsSemComissao.length})</span></span>
              </div>
              <div className="sec-body acn-rolagem">
                <table className="acn-tabela">
                  <thead><tr><th>OP</th><th>Cliente</th><th>Vendedor na OP</th><th>Motivo</th><th className="acn-dir">Valor Total</th><th>NF em</th></tr></thead>
                  <tbody>
                    {opsSemComissao.map(o => (
                      <tr key={o.id}>
                        <td className="acn-forte">{o.opl}</td>
                        <td>{o.cliente_nome || '—'}</td>
                        <td>{o.responsavel_comercial || '—'}</td>
                        <td className="acn-fraco">{String(o.responsavel_comercial || '').trim() ? 'vendedor sem comissão cadastrada no RH (Recebe comissão)' : 'OP sem vendedor (responsável comercial vazio)'}</td>
                        <td className="acn-dir acn-num">{fmtR(valorDe(o))}</td>
                        <td className="acn-fraco">{o.data_emissao_nf ? new Date(o.data_emissao_nf).toLocaleDateString('pt-BR') : '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {foraDaVisao.length > 0 && (
            <div className="acn-ajuda" title={foraDaVisao.map(c => c.nome).join(', ')}>
              {foraDaVisao.length} pessoa(s) com comissão cadastrada não aparece(m) aqui por não terem vendido em {labelMes} (passe o mouse para ver os nomes):
              a comissão dos técnicos da Produção, Serralheria e Adaptação está na visão <strong>Produção, Serralheria e Adaptação</strong>.
            </div>
          )}

          {/* Tabela de comissões */}
          {comissoes.length === 0 ? (
            <div className="acn-empty">
              Nenhum vendedor com comissão cadastrada encontrado. Configure em RH → Funcionários → Recebe Comissão.
            </div>
          ) : (
            comissoesVisiveis.map(c => (
              <div key={c.id} className="sec-card">
                {/* Cabeçalho vendedor */}
                <div className="sec-hdr">
                  <span>
                    <span className="acn-forte">{c.nome}</span>
                    {c.cargo && <span className="acn-fraco"> {c.cargo}</span>}
                    {' '}<Selo familia="info" ponto={false}>{regraDoVendedor(c)}</Selo>
                  </span>
                  <span className="acn-dir">
                    <span className="acn-fraco">Base: <strong>{fmtR(c.baseTotal)}</strong></span>
                    {' '}<strong className="acn-forte">Comissão: {fmtR(c.comissao)}</strong>
                  </span>
                </div>
                {/* OPs do vendedor */}
                {c.opsVendedor.length === 0 ? (
                  <div className="acn-empty">Nenhuma OP faturada em {labelMes}.</div>
                ) : (
                  <div className="sec-body acn-rolagem">
                    <table className="acn-tabela">
                      <thead>
                        <tr>
                          <th>OP</th>
                          <th>Cliente</th>
                          <th>Tipo</th>
                          <th className="acn-dir">Valor Total</th>
                          <th className="acn-dir">%</th>
                          <th className="acn-dir">Comissão</th>
                          <th>NF em</th>
                        </tr>
                      </thead>
                      <tbody>
                        {c.opsVendedor.map((o: Livre) => {
                          const comOp = (Number(valorDe(o))||0) * ((Number(o._pct)||0)/100);
                          return (
                            <tr key={o.id}>
                              <td className="acn-forte">{o.opl}</td>
                              <td>{o.cliente_nome || '—'}</td>
                              <td className="acn-fraco">{o._tipo || '—'}</td>
                              <td className="acn-dir acn-num">
                                {fmtR(valorDe(o))}
                                {divisorDe(o) > 1 && (
                                  <Selo familia="neutro" ponto={false} title={`Lote de ${divisorDe(o)} veículos — valor unitário (total do lote ÷ ${divisorDe(o)})`}>lote/{divisorDe(o)}</Selo>
                                )}
                              </td>
                              <td className="acn-dir acn-num" title={o._porTipo ? 'Percentual do tipo ' + o._tipo : 'Percentual geral'}>{String(o._pct).replace('.', ',')}%{o._porTipo ? '*' : ''}</td>
                              <td className="acn-dir acn-num acn-forte">{fmtR(comOp)}</td>
                              <td className="acn-fraco">
                                {o.data_emissao_nf ? new Date(o.data_emissao_nf).toLocaleDateString('pt-BR') : '—'}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            ))
          )}
        </>
      )}
    </div>
  );
}

// ── COMISSÃO DA PRODUÇÃO, SERRALHERIA E ADAPTAÇÃO ──
// 06/10/2026 (pedido do usuário): o relatório só trazia os vendedores. Esta visão usa a MESMA conta do RH › Comissões de Técnicos (ComissaoCalculo.ts) — o número daqui é o de lá;
// o crédito vem de quem foi apontado em "Equipe" da OP/OS (responsaveis_producao). Aprovar o fechamento continua sendo no RH.
function RelComissoesProducao({ mes, labelMes, periodo }: { mes: string; labelMes: string; periodo: string }) {
  const [situacao, setSituacao] = useState<'faturada'|'a_faturar'>('faturada');
  const [origem, setOrigem] = useState<'todos'|'adaptacao'>('todos');
  const [res, setRes] = useState<Livre | null>(null);
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState('');
  const [emitindo, setEmitindo] = useState(false);

  const fmtR = (v: unknown) => v != null ? `R$ ${Number(v).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2})}` : '—';

  useEffect(() => {
    let vivo = true;
    (async () => {
      setErro('');
      if (!/^\d{4}-\d{2}$/.test(mes)) { setRes(null); return; }   // campo de mês apagado: nada a consultar
      setLoading(true);
      try {
        const { data: funcs, error } = await supabase.from('rh_funcionarios_basico').select('id,nome,cargo,departamento,percentual_comissao,incide_em,recebe_comissao');
        if (error) throw error;
        const dep = await lerDepartamentos();   // 14/10/2026: o técnico é agrupado pelo departamento da lista do RH; se a leitura falhar, vale o texto antigo do cadastro
        const funcsComDep = dep.erro ? (funcs || []) : anexarDepartamentos((funcs || []) as { id: string }[], dep.departamentos, dep.vinculos);
        const [a, m] = mes.split('-').map(Number);
        const r = await calcularComissaoTecnicos({
          funcionarios: funcsComDep, inicio: `${mes}-01`, fim: diaISO(new Date(a, m, 0)),
          modoFatura: situacao, filtroOrigem: origem, fechamento: { mes: m, ano: a },
        });
        if (!vivo) return;
        if (r.erro) setErro(r.erro);
        setRes(r);
      } catch (e: any) { // any-ok: erro qualquer, só se lê a mensagem
      if (vivo) setErro(e?.message || String(e)); }
      if (vivo) setLoading(false);
    })();
    return () => { vivo = false; };
  }, [mes, situacao, origem]);

  const dados: Livre[] = res?.dados || [];
  const grupos: Livre[] = res?.grupos || [];
  const semTecnico: Livre[] = res?.semTecnico || [];
  const aprovados: Record<string, Livre> = {};
  (res?.fechamentos || []).filter((f: Livre) => f.status === 'aprovado').forEach((f: Livre) => { aprovados[f.tecnico_id] = f; });

  const ORDEM = ['PRODUÇÃO', 'SERRALHERIA'];
  // 14/10/2026: antes lia o texto livre do cadastro, que trazia nome de empresa de prestador ("LIFE WORK BRASIL CONSULT", "DETECH COMERCIO…") e grafias (RADIO) como se fossem departamentos
  const depto = (t: Livre) => String(departamentoPrincipal(t.func, ORDEM)).trim().toUpperCase() || 'SEM DEPARTAMENTO';
  const deptos = [...new Set(dados.map(depto))].sort((a, b) => {
    const ia = ORDEM.indexOf(a), ib = ORDEM.indexOf(b);
    return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib) || String(a).localeCompare(String(b), 'pt-BR');
  });
  const comissaoDoItem = (i: Livre, t: Livre) => i.papel === 'apoio' ? i.base * 0.001 : i.base * (Number(t.percentual) || 0) / 100;
  const totalBase = dados.reduce((s, t) => s + t.totalBase, 0);
  const totalComissao = dados.reduce((s, t) => s + t.totalComissao, 0);
  const qtdItens = new Set(dados.flatMap(t => [...t.ops, ...t.oss].map(i => i.id))).size;
  const semPercentual = dados.filter(t => !(Number(t.percentual) > 0) && [...t.ops, ...t.oss].some(i => i.papel !== 'apoio'));

  const emitirDocumentoPdf = async () => {
    setEmitindo(true);
    try {
      let usuario: UsuarioLogado = {} as UsuarioLogado; try { usuario = JSON.parse(localStorage.getItem('user') || '{}'); } catch {}
      const modelo = montarModeloTecnicos({ periodo, ...rotuloComissaoTecnicos({ modoFatura: situacao, filtroOrigem: origem }), tecnicos: dados, grupos, semTecnico, aprovados, emitidoPor: usuario?.nome });
      await emitirDocumento(modelo);
    } catch (e: any) { // any-ok: erro qualquer, só se lê a mensagem
      if (!tratarFalhaDeArquivoNovo(e)) alert('Não foi possível gerar o documento: ' + (e?.message || e)); }
    setEmitindo(false);
  };

  return (
    <div>
      <div className="sec-card">
        <div className="acn-filtros acn-filtros-campos">
          <Chips ativo={situacao} onChange={id => setSituacao(id as typeof situacao)} rotulo="Situação da nota fiscal" itens={[
            { id:'faturada',  rotulo:'Faturada',  titulo:'OPs/OSs com NF emitida dentro do mês' },
            { id:'a_faturar', rotulo:'A Faturar', titulo:'Produção concluída dentro do mês, NF ainda não emitida (valores estimados)' },
          ]} />
          <select className="acn-input acn-select-mini" aria-label="Origem" value={origem} onChange={e => setOrigem(e.target.value as typeof origem)}>
            <option value="todos">Todas as origens</option>
            <option value="adaptacao">Só Adaptação (veículos)</option>
          </select>
          <Botao variante="primario" icone={mdiFilePdfBox} onClick={emitirDocumentoPdf} disabled={emitindo || loading || !!erro || (dados.length === 0 && semTecnico.length === 0)}
            title="PDF com cada OP/OS, as datas, a base e a comissão de cada técnico do mês">
            {emitindo ? 'Gerando…' : 'Emitir documento detalhado (PDF)'}
          </Botao>
        </div>
        <div className="acn-ajuda">
          {situacao === 'faturada' ? `OPs/OSs com NF emitida em ${labelMes}` : `OPs/OSs concluídas na produção em ${labelMes}, NF ainda não emitida (valores estimados)`}
          {origem === 'adaptacao' && <> · só OPs (transformação veicular) + OS de manutenção veicular</>}
          {' '}· mesma conta do RH › Comissões de Técnicos; a aprovação do fechamento é feita lá.
        </div>
      </div>

      {loading ? (
        <div className="acn-empty">Carregando...</div>
      ) : erro ? (
        <Faixa tom="erro">Não consegui calcular a comissão da produção de {labelMes}: {erro}</Faixa>
      ) : (
        <>
          <Indicadores itens={[
            { l:'Base de cálculo', v:fmtR(totalBase), tom:'info' },
            { l:'Total Comissões', v:fmtR(totalComissao), tom:'ok' },
            { l:'Técnicos', v:dados.length, tom:'neutro' },
            { l:'OPs/OSs', v:qtdItens, tom:'neutro' },
          ]} />

          {semTecnico.length > 0 && (
            <Faixa tom="atencao">
              <strong>{semTecnico.length} OP/OS do período SEM técnico apontado (não geram comissão de produção):</strong>{' '}
              {semTecnico.slice(0, 12).map(i => i.numero).join(', ')}{semTecnico.length > 12 ? ` e mais ${semTecnico.length - 12}` : ''}.
              {' '}Aponte quem trabalhou em "Equipe" da OP/OS (Produção) e abra de novo.
            </Faixa>
          )}
          {semPercentual.length > 0 && (
            <Faixa tom="atencao">
              <strong>Técnico com OP/OS mas sem percentual de comissão cadastrado (a comissão como responsável sai R$ 0,00):</strong>{' '}
              {semPercentual.map(t => t.tecnicoNome).join(', ')}. O percentual se cadastra em RH → Funcionários.
            </Faixa>
          )}

          {dados.length === 0 ? (
            <div className="acn-empty">Nenhuma OP/OS com técnico apontado {situacao === 'faturada' ? `faturada em ${labelMes}` : `concluída em ${labelMes} e ainda sem NF`}.</div>
          ) : (
            <>
              {grupos.length > 0 && (
                <div className="sec-card">
                  <div className="sec-hdr"><span className="acn-forte">OP/OS por técnico, dupla e equipe</span></div>
                  <div className="sec-body">
                    <div className="acn-pipeline">
                      {grupos.map(g => (
                        <div key={g.chave} className="acn-pipe-card">
                          <Selo familia={g.tipo==='equipe' ? 'marca' : g.tipo==='dupla' ? 'info' : 'neutro'} ponto={false}>{g.tipo==='equipe' ? 'Equipe' : g.tipo==='dupla' ? 'Dupla' : 'Individual'}</Selo>
                          <div className="acn-pipe-nome">{g.label}</div>
                          <div className="acn-pipe-qtd">{g.qtdTotal} <span>OP/OS</span></div>
                          <div className="acn-pipe-apoio">
                            {g.qtdComApoio>0 && <span className="acn-txt-atencao">{g.qtdComApoio} c/ apoio</span>}
                            {g.qtdComApoio>0 && g.qtdSemApoio>0 && ' · '}
                            {g.qtdSemApoio>0 && <span>{g.qtdSemApoio} sem apoio</span>}
                          </div>
                          <div className="acn-txt-ok">{fmtR(g.totalComissao)}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {deptos.map(d => {
                const doDepto = dados.filter(t => depto(t) === d);
                return (
                  <div key={d} className="sec-card">
                    <div className="sec-hdr">
                      <span><span className="acn-forte">{d}</span> <span className="acn-fraco">({doDepto.length} técnico(s))</span></span>
                      <span className="acn-dir">
                        <span className="acn-fraco">Base: <strong>{fmtR(doDepto.reduce((s, t) => s + t.totalBase, 0))}</strong></span>
                        {' '}<strong className="acn-forte">Comissão: {fmtR(doDepto.reduce((s, t) => s + t.totalComissao, 0))}</strong>
                      </span>
                    </div>
                    <div className="sec-body">
                      {doDepto.map(tec => {
                        const aprov = aprovados[tec.tecnicoId];
                        const itens = [...tec.ops, ...tec.oss];
                        return (
                          <div key={tec.tecnicoId} className={'acn-com-tec' + (aprov ? ' aprovado' : '')}>
                            <div className="acn-com-cab">
                              <div className="acn-com-id">
                                <div className="acn-forte">{tec.tecnicoNome}{tec.func?.cargo && <span className="acn-fraco"> {tec.func.cargo}</span>}</div>
                                <div className="acn-ajuda">
                                  Incide em: <strong>{tec.incideEm}</strong> · Percentual: <strong className="acn-txt-info">{tec.percentual}%</strong> ·
                                  {tec.ops.length > 0 && <> {tec.ops.length} OP</>}
                                  {tec.oss.length > 0 && <> · {tec.oss.length} OS</>}
                                </div>
                              </div>
                              <div className="acn-com-valores">
                                <div>Base: <strong>{fmtR(tec.totalBase)}</strong></div>
                                <div className={'acn-com-total' + (aprov ? ' ok' : '')}>Comissão: {fmtR(tec.totalComissao)}</div>
                                {aprov && <div className="acn-aprovado">Aprovado por {aprov.aprovado_por}</div>}
                              </div>
                            </div>
                            <div className="acn-rolagem">
                              <table className="acn-tabela acn-compacta">
                                <thead><tr>
                                  <th>Tipo</th><th>Nº</th><th>Cliente</th><th>NF</th>
                                  <th className="acn-centro">Concluída</th><th className="acn-centro">{situacao === 'faturada' ? 'NF emitida' : 'Concluída (A Faturar)'}</th><th className="acn-centro">Entrega</th>
                                  <th className="acn-dir">Valor Total</th><th className="acn-dir">Mão de Obra</th><th className="acn-dir">Base</th><th className="acn-dir">Comissão</th>
                                </tr></thead>
                                <tbody>
                                  {itens.map((i, k) => {
                                    const mdo = i.papel === 'serralheria' ? i.valor_mao_de_obra_serralheria : i.valor_mao_de_obra;
                                    return (
                                      <tr key={k}>
                                        <td>
                                          <Selo familia={i.tipo === 'OP' ? 'ok' : 'info'} ponto={false}>{i.tipo}</Selo>
                                          {i.papel === 'apoio' && <Selo familia="atencao" ponto={false}>APOIO</Selo>}
                                          {i.papel === 'serralheria' && <Selo familia="marca" ponto={false}>SERRALHERIA</Selo>}
                                        </td>
                                        <td className="acn-forte">
                                          {i.numero || '—'}
                                          {i.qtdVeiculosLote > 1 && <Selo familia="neutro" ponto={false} title={`Lote de ${i.qtdVeiculosLote} veículos — valor unitário (total do lote ÷ ${i.qtdVeiculosLote})`}>lote/{i.qtdVeiculosLote}</Selo>}
                                        </td>
                                        <td className="acn-texto-longo">{i.cliente || '—'}</td>
                                        <td className="acn-fraco">{[i.nf, i.nf_servico ? `NFS-e ${i.nf_servico}` : ''].filter(Boolean).join(' · ') || '—'}</td>
                                        <td className="acn-centro acn-num">{dataBR(i.data_conclusao)}</td>
                                        <td className="acn-centro acn-num">{dataBR(i.data_faturamento)}</td>
                                        <td className="acn-centro acn-num">{dataBR(i.data_entrega)}</td>
                                        <td className="acn-dir acn-num">{i.valor_total != null ? fmtR(i.valor_total) : '—'}</td>
                                        <td className="acn-dir acn-num">{mdo != null ? fmtR(mdo) : '—'}</td>
                                        <td className="acn-dir acn-num acn-forte">{fmtR(i.base)}</td>
                                        <td className="acn-dir acn-num acn-txt-info">{fmtR(comissaoDoItem(i, tec))}</td>
                                      </tr>
                                    );
                                  })}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </>
          )}
        </>
      )}
    </div>
  );
}

// ── MAIN ──
// ── Relatório: OPs e OSs em Serviço (planilha) ──
const OP_STATUS_FINALIZADOS = [STATUS_AGUARDANDO_LIBERACAO_COMERCIAL,'Aguarda Emissao NF','Faturado e Disponivel para Entrega','Faturado'];
const OS_STATUS_FINALIZADOS = ['Entregue','Cancelada'];

function obsResumoOpl(o: Livre) {
  const partes = [];
  if (o.observacoes_atencao) partes.push(`Atenção: ${o.observacoes_atencao}`);
  if (o.obs_devolucao) partes.push(`Devolução: ${o.obs_devolucao}`);
  if (o.obs_devolucao_pcp) partes.push(`Devolução PCP: ${o.obs_devolucao_pcp}`);
  if (o.obs_devolucao_producao) partes.push(`Devolução Produção: ${o.obs_devolucao_producao}`);
  if (o.obs_reprovacao_cq) partes.push(`Reprovação CQ: ${o.obs_reprovacao_cq}`);
  if (o.obs_almox) partes.push(`Almoxarifado: ${o.obs_almox}`);
  return partes.join(' | ');
}

function obsResumoOs(o: Livre) {
  const partes = [];
  if (o.observacoes) partes.push(o.observacoes);
  if (o.observacoes_manutencao) partes.push(`Manutenção: ${o.observacoes_manutencao}`);
  if (o.observacoes_lab) partes.push(`Laboratório: ${o.observacoes_lab}`);
  if (o.motivo_reprovacao) partes.push(`Reprovação: ${o.motivo_reprovacao}`);
  if (o.obs_reprovacao_cq) partes.push(`Reprovação CQ: ${o.obs_reprovacao_cq}`);
  return partes.join(' | ');
}

// Agrupa OPs/OSs desmembradas (mesmo número base, sufixos /02, /03...) numa única linha —
// mesma convenção de baseOplDe() usada em Engenharia/PCP/Almoxarifado/Produção.
// (a função baseOplDe vem de OpLotes.ts, importada no topo — a mesma conta que havia aqui)

function agruparLinhas(registros: Livre[]) {
  const grupos: Record<string, Livre[]> = {};
  const ordem = [];
  for (const r of registros) {
    const base = baseOplDe(r.numero);
    if (!grupos[base]) { grupos[base] = []; ordem.push(base); }
    grupos[base].push(r);
  }
  return ordem.map(base => {
    const itens = grupos[base];
    if (itens.length === 1) return { ...itens[0], qtd: 1, statusLista: [{ status: itens[0].status, qtd: 1 }] };
    const lead = itens.find((i) => i.numero === base) || itens[0];
    const contagemStatus: Record<string, number> = {};
    for (const i of itens) contagemStatus[i.status] = (contagemStatus[i.status] || 0) + 1;
    const statusLista = Object.entries(contagemStatus).map(([status, qtd]) => ({ status, qtd }));
    const obsPorUnidade = itens.filter((i: Livre) => i.obs && i.obs !== '—').map((i: Livre) => `${i.numero}: ${i.obs}`);
    return {
      tipo: lead.tipo, numero: base, qtd: itens.length,
      placa: lead.placa, chassi: lead.chassi, modelo: lead.modelo, cliente: lead.cliente,
      statusLista, obs: obsPorUnidade.join(' | ') || '—',
    };
  });
}

const statusResumoTexto = (l: Livre) => l.statusLista.map((s: Livre) => (l.qtd > 1 ? `${s.qtd}x ${s.status}` : s.status)).join(' | ');

function RelOpsOssEmServico() {
  const [linhas, setLinhas] = useState<Livre[]>([]);
  const [carregando, setCarregando] = useState(false);
  const [filtroTipo, setFiltroTipo] = useState('Todos');

  const buscar = async () => {
    setCarregando(true);
    const [opsRes, ossRes] = await Promise.all([
      supabase.from('oples').select(
        'id,opl,placa,chassi,modelo,cliente_nome,status_geral,observacoes_atencao,obs_devolucao,obs_devolucao_pcp,obs_devolucao_producao,obs_reprovacao_cq,obs_almox,fluxo_entrega,quantidade,tipo_projeto'
      ).order('opl'),
      supabase.from('sac_ordens_servico').select(
        'id,numero_os,numero_serie,modelo,cliente_nome,status,observacoes,observacoes_manutencao,observacoes_lab,motivo_reprovacao,obs_reprovacao_cq'
      ).order('numero_os'),
    ]);
    const ops = (opsRes.data || [])
      .filter(o => !OP_STATUS_FINALIZADOS.includes(o.status_geral!))
      .map(o => ({
        tipo: 'OP', numero: o.opl, placa: o.placa || '—', chassi: o.chassi || '—', modelo: o.modelo || '—', _op: o,
        cliente: o.cliente_nome || '—', status: o.status_geral || '—', obs: obsResumoOpl(o) || '—',
      }));
    const oss = (ossRes.data || [])
      .filter(o => !OS_STATUS_FINALIZADOS.includes(o.status!))
      .map(o => ({
        // sac_ordens_servico não tem coluna de placa — numero_serie faz as vezes de chassi/identificador do veículo/equipamento
        tipo: 'OS', numero: o.numero_os, placa: '—', chassi: o.numero_serie || '—', modelo: o.modelo || '—',
        cliente: o.cliente_nome || '—', status: o.status || '—', obs: obsResumoOs(o) || '—',
      }));
    setLinhas([...agruparLinhas(ops), ...agruparLinhas(oss)]);
    setCarregando(false);
  };

  useEffect(() => { buscar(); }, []);

  const exportar = () => {
    const dados = linhasFiltradas.map(l => ({
      'Tipo': l.tipo, 'Número': l.numero, 'Qtd': l.qtd, 'Modelo': l.modelo, 'Chassi': l.chassi, 'Placa': l.placa,
      'Cliente': l.cliente, 'Status': statusResumoTexto(l), 'Observações': l.obs,
    }));
    const ws = XLSX.utils.json_to_sheet(dados);
    ws['!cols'] = [{wch:6},{wch:24},{wch:6},{wch:18},{wch:18},{wch:12},{wch:28},{wch:34},{wch:70}];
    ws['!autofilter'] = { ref: ws['!ref']! };
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Em Serviço');
    XLSX.writeFile(wb, `Relatorio_OPs_OSs_em_Servico_${hojeISO()}.xlsx`);
  };

  const totalOps = linhas.filter(l => l.tipo === 'OP').length;
  const totalOss = linhas.filter(l => l.tipo === 'OS').length;
  const totalUnidades = linhas.reduce((s, l) => s + l.qtd, 0);
  const totalLotes = linhas.filter(l => l.qtd > 1).length;

  const linhasFiltradas = filtroTipo === 'Todos' ? linhas : linhas.filter(l => l.tipo === filtroTipo);

  return (
    <div>
      <div className="sec-card">
        <div className="sec-hdr">
          <span>OPs e OSs em Serviço</span>
          <Botao variante="secundario" icone={mdiFileExcelOutline} onClick={exportar} disabled={carregando || linhasFiltradas.length===0}>
            Baixar Planilha (.xlsx)
          </Botao>
        </div>
        <div className="acn-filtros">
          <Chips rotulo="Tipo" ativo={filtroTipo} onChange={setFiltroTipo}
            itens={['Todos','OP','OS'].map(t => ({ id: t, rotulo: t==='Todos'?'Todos':t==='OP'?'Somente OPs':'Somente OSs' }))} />
        </div>
      </div>
      <Indicadores carregando={carregando} itens={[
        {l:'Unidades em Serviço',v:totalUnidades,tom:'marca'},
        {l:'OPs',v:totalOps,tom:'info'},
        {l:'OSs',v:totalOss,tom:'erro'},
        {l:'Lotes Agrupados',v:totalLotes,tom:'atencao'},
      ]} />
      <div className="sec-card">
        <div className="sec-hdr">{linhasFiltradas.length} linha(s) — {linhasFiltradas.reduce((s,l)=>s+l.qtd,0)} unidade(s)</div>
        <div className="sec-body acn-rolagem">
          {carregando ? <div className="acn-empty">Carregando...</div> :
           linhasFiltradas.length===0 ? <div className="acn-empty">Nenhuma OP/OS em serviço no momento.</div> : (
            <table className="acn-tabela">
              <thead><tr>
                <th>Tipo</th><th>Número</th><th>Qtd</th><th>Veículo</th><th>Cliente</th><th>Status</th><th>Observações</th>
              </tr></thead>
              <tbody>
                {linhasFiltradas.map((l,i)=>(
                  <tr key={l.tipo+l.numero+i} className={l.qtd>1?'acn-linha-marca':undefined}>
                    <td><Selo familia={l.tipo==='OP'?'info':'marca'} ponto={false}>{l.tipo}</Selo></td>
                    <td><strong className="acn-forte">{l.qtd>1 && <span className="acn-rel-elo"><Icone path={mdiLinkVariant} size={14} /></span>}{l.numero}</strong></td>
                    <td className={'acn-centro' + (l.qtd>1 ? ' acn-forte' : '')}>{l.qtd}</td>
                    <td>
                      {/* OP: mesma célula das demais listas (kit/envio não têm veículo) */}
                      {l.tipo === 'OP' && l._op ? <VeiculoOuEnvio o={l._op} /> : (<>
                      <div>{l.modelo==='—' ? <Selo familia="atencao" ponto={false}>sem modelo</Selo> : l.modelo}</div>
                      <div className="acn-fraco">{l.chassi==='—' ? <Selo familia="atencao" ponto={false}>sem chassi</Selo> : l.chassi}</div>
                      <div className="acn-fraco">{l.placa==='—' ? (l.tipo==='OP' ? <Selo familia="atencao" ponto={false}>sem placa</Selo> : <span>—</span>) : l.placa}</div>
                      </>)}
                    </td>
                    <td className="acn-texto-longo" title={l.cliente}>{l.cliente}</td>
                    <td>
                      <div className="acn-selos">
                        {l.statusLista.map((s: Livre, si: number)=>(
                          <Selo key={si} status={s.status}>
                            {l.qtd>1 ? `${s.qtd}x ` : ''}{rotuloStatus(s.status)}
                          </Selo>
                        ))}
                      </div>
                    </td>
                    <td className="acn-texto-longo" title={l.obs}>{l.obs}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}

export default function RelatoriosTab({ currentUser }: { currentUser: UsuarioLogado }) {
  // o relatório aberto tem endereço (#/relatorios/atrasadas); o Custo da mão de obra só abre para quem tem a aba RH e vê valores (a mesma regra da lista abaixo)
  const [aba, setAba] = useAbaNoEndereco({ tela: 'relatorios', permitida: a => a === 'markup' ? ehAdminOuGerente(currentUser) : a !== 'custohora' || (temAbaDe(currentUser, 'rh') && podeVerValores(currentUser)) });
  const ABAS = [
    {id:'servico',    label:'Em Serviço'},
    {id:'opls',       label:'OPs Geral'},
    {id:'finalizadas',label:'Finalizadas'},
    {id:'porsetor',   label:'Por Setor'},
    {id:'atrasadas',  label:'Atrasadas'},
    {id:'paradas',    label:'Paradas'},
    {id:'recebenv',   label:'Receb./Envios'},
    {id:'avulsas',    label:'Dem. Avulsas'},
    {id:'area',       label:'Por Área'},
    {id:'producao',   label:'Produção'},
    {id:'centrocusto',label:'Centro Custo'},
    {id:'comissoes',  label:'Comissões'},
    ...(ehAdminOuGerente(currentUser) ? [{id:'markup', label:'Markup Vendedor'}] : []),   // onda 6e (25/12/2026): só quem vê todas as formações tem a conta inteira
    {id:'dossie',     label:'Dossiê da OP'},
    {id:'devolucoes', label:'Devoluções'},   // Onda 2 do Almoxarifado (15/12/2026): onde a OP volta ao PCP, por veículo e categoria
    {id:'cargapcp',   label:'Carga do PCP'},   // PCP 6.4 (23/12/2026): quantas OPs chegam ao PCP e saem dele por semana, por tipo (só contagem)
    {id:'bomcerta',   label:'BOM certa'},   // PCP 3.5 (23/12/2026): de cada 100 OPs liberadas, quantas não voltam ao PCP; por mês, veículo e item
    // Custo da mão de obra (pedido do diretor em 13/11/2026): lê salário e valor dos serviços do RH, então só aparece para quem tem a aba RH e pode ver valores.
    ...(temAbaDe(currentUser, 'rh') && podeVerValores(currentUser) ? [{id:'custohora', label:'Custo da mão de obra'}] : []),
  ];

  return (
    <div>
      {/* Os 14 relatórios em "chips" que quebram de linha: todos visíveis, sem rolar para o lado (Etapa 12 do plano de UX, 30/09/2026) */}
      <div className="acn-rel-chips">
        <Chips rotulo="Relatório" ativo={aba} onChange={setAba} itens={ABAS.map(a => ({ id: a.id, rotulo: a.label }))} />
      </div>
      {aba==='servico'     && <RelOpsOssEmServico />}
      {aba==='opls'        && <RelOplsGeral />}
      {aba==='finalizadas' && <RelOplsFinalizadas />}
      {aba==='porsetor'    && <RelOplsPorSetor />}
      {aba==='atrasadas'   && <RelOplsAtrasadas />}
      {aba==='paradas'     && <RelOplsParadas />}
      {aba==='recebenv'    && <RelRecebimentosEnvios />}
      {aba==='avulsas'     && <RelDemandasAvulsas />}
      {aba==='area'        && <RelAreaDemandas />}
      {aba==='producao'    && <RelProducao />}
      {aba==='centrocusto' && <RelCentroCusto />}
      {aba==='comissoes'   && <RelComissoes />}
      {aba==='markup'      && ehAdminOuGerente(currentUser) && <RelMarkupVendedor />}
      {aba==='dossie'      && <RelDossieOp />}
      {aba==='devolucoes'  && <DevolucoesPorVeiculoTela />}
      {aba==='bomcerta'    && <BomCertaDePrimeiraTela />}
      {aba==='cargapcp'    && <CargaDoPcpTela />}
      {aba==='custohora'   && ABAS.some(a => a.id === 'custohora') && <CustoMaoDeObraTela />}
    </div>
  );
}
