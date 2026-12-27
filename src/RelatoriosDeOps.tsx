// Relatórios que listam OPs: Em Serviço, OPs Geral, Finalizadas, Por Setor, Atrasadas, Paradas e Produção. Saíram do RelatoriosTab.tsx na etapa 24 do visual novo (27/12/2026), com as mesmas leituras e contas.
import React, { useState, useEffect } from 'react';
import * as XLSX from 'xlsx';
import { mdiFileExcelOutline, mdiLinkVariant } from '@mdi/js';
import { bancoOp as supabase } from './banco';
import { useFiltroNoEndereco } from './FiltroNoEndereco';
import { baseOplDe } from './OpLotes';
import { VeiculoOuEnvio } from './AcnTabShared';
import { hojeISO, Botao, Chips, Selo, rotuloStatus } from './Interface';
import Icone from './Icone';
import { STATUS_AGUARDANDO_LIBERACAO_COMERCIAL } from './FluxoEntrega';
import { BlocoVn } from './VisualNovoBloco';
import { BotaoImprimir, CabecaDoRelatorio, CamposDoPeriodo, NaoLido, Numeros, NumeroDaOp, Resultado, fmtData, fmtDt, fmtH, iniPeriodo, type OpDoRelatorio } from './RelatoriosPecas';

const mediaDe = (horas: (number | null | undefined)[]) => { const v = horas.filter((h): h is number => h != null && h > 0); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
const PRONTAS = [STATUS_AGUARDANDO_LIBERACAO_COMERCIAL,'Faturado e Disponivel para Entrega','Faturado'];

// ── Relatório de Produção por Responsável ──
function LinhasDaProducao({ ops, comExecutor }: { ops: OpDoRelatorio[]; comExecutor: boolean }) {
  return (
    <div className="acn-rolagem">
      <table className="acn-tabela">
        <thead><tr><th>OP</th><th>Veículo</th><th>Tipo</th><th>Status</th>{comExecutor && <th>Executor</th>}<th>Técnicos</th><th>Início Prod.</th>{!comExecutor && <th>Fim Prod.</th>}<th>Tempo</th></tr></thead>
        <tbody>
          {ops.map(o=>(
            <tr key={o.id}>
              <td><NumeroDaOp opl={o.opl} /></td>
              <td className="acn-relv-veiculo"><VeiculoOuEnvio o={o} /></td>
              <td>{o.tipo_projeto}</td>
              <td><Selo status={o.status_geral} /></td>
              {comExecutor && <td>{o.responsavel_producao||'—'}</td>}
              <td>{Array.isArray(o.tecnicos_producao)?o.tecnicos_producao.join(', '):'—'}</td>
              <td>{fmtDt(o.data_inicio_producao)}</td>
              {!comExecutor && <td>{fmtDt(o.data_fim_producao)}</td>}
              <td className="acn-num">{fmtH(o.tempo_producao_horas)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function RelProducao() {
  const [ini, setIni] = useState(iniPeriodo);
  const [fim, setFim] = useState(hojeISO());
  const [ops, setOps] = useState<OpDoRelatorio[]>([]);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState('');
  const [agrupar, setAgrupar] = useState(true);

  const buscar = async () => {
    setCarregando(true);
    const { data, error } = await supabase.from('oples').select(
      'id,opl,chassi,modelo,placa,tipo_projeto,status_geral,responsavel_producao,tecnicos_producao,data_inicio_producao,data_fim_producao,tempo_producao_horas,fluxo_entrega,quantidade'
    )
      .gte('data_entrada', ini+'T00:00:00')
      .lte('data_entrada', fim+'T23:59:59')
      .not('responsavel_producao','is',null)
      .order('data_inicio_producao', { ascending: false });
    setErro(error ? error.message : '');
    setOps(data || []);
    setCarregando(false);
  };

  useEffect(()=>{ buscar(); },[]);

  // agrupa por responsavel
  const porResp = ops.reduce((acc: Record<string, OpDoRelatorio[]>, o) => {
    const resp = o.responsavel_producao || 'Não informado';
    if (!acc[resp]) acc[resp] = [];
    acc[resp].push(o);
    return acc;
  }, {});

  const emProd = ops.filter(o=>o.status_geral==='Em Producao').length;
  const conc   = ops.filter(o=>PRONTAS.includes(o.status_geral!)).length;
  const tMedio = mediaDe(ops.map(o=>o.tempo_producao_horas));

  return (
    <>
      <CabecaDoRelatorio titulo="Produção por executor">
        <CamposDoPeriodo ini={ini} setIni={setIni} fim={fim} setFim={setFim} onFiltrar={buscar} />
        <Botao aria-pressed={agrupar} onClick={()=>setAgrupar(!agrupar)}>{agrupar?'Agrupar: ON':'Agrupar: OFF'}</Botao>
      </CabecaDoRelatorio>
      <Numeros carregando={carregando} naoLido={!!erro} itens={[
        {l:'Total OPs',v:ops.length},
        {l:'Em Produção',v:emProd},
        {l:'Concluídas',v:conc},
        {l:'Tempo Médio',v:tMedio?fmtH(tMedio):'—'},
        {l:'Executores',v:Object.keys(porResp).length},
      ]} />
      <Resultado carregando={carregando} erro={erro} oQue="as OPs em produção" onTentar={buscar} vazio={ops.length===0 && 'Nenhum dado no período.'}>
        {agrupar ? (
          Object.entries(porResp).sort((a,b)=>b[1].length-a[1].length).map(([resp,itens])=>{
            const med = mediaDe(itens.map(i=>i.tempo_producao_horas));
            const conc2 = itens.filter(i=>PRONTAS.includes(i.status_geral!)).length;
            return (
              <BlocoVn key={resp} titulo={resp} extra={<span className="acn-fraco">{itens.length} OPs | {conc2} concluídas{med ? ` | média: ${fmtH(med)}` : ''}</span>}>
                <LinhasDaProducao ops={itens} comExecutor={false} />
              </BlocoVn>
            );
          })
        ) : <LinhasDaProducao ops={ops} comExecutor />}
      </Resultado>
    </>
  );
}

// ── Relatório Geral de OPLs por Status ──
const GRUPOS: Record<string, string[]> = {
  'Em Andamento': ['Em Espera PCP','Aguardando Almox','Kit OK - Pronto para Producao','Aguardando Inicio Producao','Em Producao'],
  'Paradas': ['Devolvida Comercial','Retrabalho'],
  'Finalizadas': [STATUS_AGUARDANDO_LIBERACAO_COMERCIAL,'Aguarda Emissao NF','Faturado e Disponivel para Entrega','Faturado'],
};

export function RelOplsGeral() {
  const [ini, setIni] = useState(iniPeriodo);
  const [fim, setFim] = useState(hojeISO());
  const [ops, setOps] = useState<OpDoRelatorio[]>([]);
  const [filtroStatus, setFiltroStatus] = useState('Todos');
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState('');

  const buscar = async () => {
    setCarregando(true);
    const { data, error } = await supabase.from('oples').select(
      'id,opl,chassi,modelo,placa,tipo_projeto,status_geral,data_entrada,data_prevista_entrega,tempo_producao_horas,responsavel_engenharia,responsavel_producao,fluxo_entrega,quantidade'
    )
      .gte('data_entrada', ini+'T00:00:00')
      .lte('data_entrada', fim+'T23:59:59')
      .order('data_entrada', { ascending: false });
    setErro(error ? error.message : '');
    setOps(data || []);
    setCarregando(false);
  };

  useEffect(()=>{ buscar(); },[]);

  const filtrar = () => {
    if (filtroStatus === 'Todos') return ops;
    const grupo = GRUPOS[filtroStatus];
    if (grupo) return ops.filter(o=>grupo.includes(o.status_geral!));
    return ops.filter(o=>o.status_geral===filtroStatus);
  };
  const lista = filtrar();

  const agora = new Date();
  const doGrupo = (g: string) => ops.filter(o=>GRUPOS[g].includes(o.status_geral!)).length;
  const paradas = doGrupo('Paradas');
  const estaAtrasada = (o: OpDoRelatorio) => !!o.data_prevista_entrega && new Date(o.data_prevista_entrega) < agora && !GRUPOS['Finalizadas'].includes(o.status_geral!);
  const atrasadas = ops.filter(estaAtrasada).length;

  return (
    <>
      <CabecaDoRelatorio titulo="Relatório geral de OPs">
        <CamposDoPeriodo ini={ini} setIni={setIni} fim={fim} setFim={setFim} onFiltrar={buscar} />
        <Chips rotulo="Grupo de status" ativo={filtroStatus} onChange={setFiltroStatus}
          itens={['Todos','Em Andamento','Paradas','Finalizadas'].map(s => ({ id: s, rotulo: s }))} />
      </CabecaDoRelatorio>
      <Numeros carregando={carregando} naoLido={!!erro} itens={[
        {l:'Total',v:ops.length},
        {l:'Em Andamento',v:doGrupo('Em Andamento')},
        {l:'Paradas/Devolvidas',v:paradas,tom:paradas?'atencao':undefined},
        {l:'Finalizadas',v:doGrupo('Finalizadas')},
        {l:'Atrasadas',v:atrasadas,tom:atrasadas?'ruim':undefined},
      ]} />
      <Resultado carregando={carregando} erro={erro} oQue="as OPs" onTentar={buscar} vazio={lista.length===0 && 'Nenhuma OP no filtro.'}>
        <div className="acn-relv-conta">{lista.length} OPs — {filtroStatus}</div>
        <table className="acn-tabela">
          <thead><tr>
            <th>Data Entrada</th><th>OP</th><th>Veículo</th><th>Tipo Projeto</th>
            <th>Status</th><th>Prev. Entrega</th><th>Engenharia</th><th>Produção</th>
          </tr></thead>
          <tbody>
            {lista.map(o=>{
              const atras = estaAtrasada(o);
              return (
                <tr key={o.id} data-tom={atras?'ruim':undefined}>
                  <td>{fmtData(o.data_entrada)}</td>
                  <td><NumeroDaOp opl={o.opl} /></td>
                  <td className="acn-relv-veiculo"><VeiculoOuEnvio o={o} /></td>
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
      </Resultado>
    </>
  );
}

// ── Relatório: OPLs Finalizadas ──
export function RelOplsFinalizadas() {
  const [ini, setIni] = useState(iniPeriodo);
  const [fim, setFim] = useState(hojeISO());
  const [ops, setOps] = useState<OpDoRelatorio[]>([]);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState('');

  const STATUS_FINAL = [STATUS_AGUARDANDO_LIBERACAO_COMERCIAL,'Aguarda Emissao NF','Faturado e Disponivel para Entrega','Faturado'];

  const buscar = async () => {
    setCarregando(true);
    const { data, error } = await supabase.from('oples')
      .select('id,opl,chassi,modelo,placa,tipo_projeto,status_geral,data_entrada,data_prevista_entrega,data_entrega,data_fim_producao,cliente_nome,responsavel_producao,fluxo_entrega,quantidade')
      .in('status_geral', STATUS_FINAL)
      .gte('data_entrada', ini+'T00:00:00')
      .lte('data_entrada', fim+'T23:59:59')
      .order('data_entrega', { ascending: false });
    setErro(error ? error.message : '');
    setOps(data || []);
    setCarregando(false);
  };
  useEffect(()=>{ buscar(); },[]);

  const faturadas  = ops.filter(o=>o.status_geral==='Faturado').length;
  const dispEntrega = ops.filter(o=>o.status_geral==='Faturado e Disponivel para Entrega').length;

  return (
    <>
      <CabecaDoRelatorio titulo="OPs finalizadas por período" acoes={<BotaoImprimir />}>
        <CamposDoPeriodo ini={ini} setIni={setIni} fim={fim} setFim={setFim} onFiltrar={buscar} />
      </CabecaDoRelatorio>
      <Numeros carregando={carregando} naoLido={!!erro} itens={[
        {l:'Total Finalizadas',v:ops.length},
        {l:'Faturadas/Entregues',v:faturadas},
        {l:'Disp. Entrega',v:dispEntrega},
      ]} />
      <Resultado carregando={carregando} erro={erro} oQue="as OPs finalizadas" onTentar={buscar} vazio={ops.length===0 && 'Nenhuma OP finalizada no período.'}>
        <table className="acn-tabela"><thead><tr>
          <th>OP</th><th>Veículo</th><th>Cliente</th><th>Tipo</th><th>Status</th>
          <th>Entrada</th><th>Prev. Entrega</th><th>Data Entrega</th><th>Responsável Prod.</th>
        </tr></thead><tbody>
          {ops.map(o=>(
            <tr key={o.id}>
              <td><NumeroDaOp opl={o.opl} /></td>
              <td className="acn-relv-veiculo"><VeiculoOuEnvio o={o} /></td>
              <td>{o.cliente_nome||'—'}</td>
              <td>{o.tipo_projeto}</td>
              <td><Selo status={o.status_geral} /></td>
              <td>{fmtData(o.data_entrada)}</td>
              <td>{fmtData(o.data_prevista_entrega)}</td>
              <td>{fmtData(o.data_entrega)}</td>
              <td>{o.responsavel_producao||'—'}</td>
            </tr>
          ))}
        </tbody></table>
      </Resultado>
    </>
  );
}

// ── Relatório: OPLs por Setor (onde estão agora) ──
const STATUS_POR_SETOR: Record<string, string[]> = {
  'PCP/Almox':      ['Em Espera PCP','Aguardando Almox','Kit OK - Aguardando PCP','Devolvida PCP'],
  'Produção':       ['Aguardando Inicio Producao','Em Producao','Retrabalho'],
  'Comercial/Fiscal':[STATUS_AGUARDANDO_LIBERACAO_COMERCIAL,'Aguarda Emissao NF','Faturado e Disponivel para Entrega','Devolvida Comercial'],
  'Manutenção':     ['Aguardando Agendamento Manutenção','Manutenção Agendada'],
};

export function RelOplsPorSetor() {
  const [ops, setOps] = useState<OpDoRelatorio[]>([]);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState('');
  const [setor, setSetor] = useFiltroNoEndereco({ tela: 'relatorios', aba: 'porsetor', chave: 'setor', padrao: 'Todos', validar: v => v === 'Todos' || Object.prototype.hasOwnProperty.call(STATUS_POR_SETOR, v) });

  const buscar = async () => {
    setCarregando(true);
    const { data, error } = await supabase.from('oples')
      .select('id,opl,chassi,modelo,placa,tipo_projeto,status_geral,data_entrada,data_prevista_entrega,cliente_nome,fluxo_entrega,quantidade')
      .not('status_geral','in','("Faturado","Cancelado")')
      .order('data_entrada', { ascending: false });
    setErro(error ? error.message : '');
    setOps(data || []);
    setCarregando(false);
  };
  useEffect(()=>{ buscar(); },[]);

  const agora = new Date();
  const lista = setor==='Todos' ? ops : ops.filter(o=>(STATUS_POR_SETOR[setor]||[]).includes(o.status_geral!));
  const atrasada = (o: OpDoRelatorio) => !!o.data_prevista_entrega && new Date(o.data_prevista_entrega) < agora;
  const atrasadas = lista.filter(atrasada).length;

  return (
    <>
      <CabecaDoRelatorio titulo="OPs em andamento, por setor" acoes={<BotaoImprimir />}>
        <Chips rotulo="Setor" ativo={setor} onChange={setSetor}
          itens={['Todos',...Object.keys(STATUS_POR_SETOR)].map(s => ({ id: s, rotulo: s }))} />
      </CabecaDoRelatorio>
      <Numeros carregando={carregando} naoLido={!!erro} itens={[
        ...Object.entries(STATUS_POR_SETOR).map(([s,statuses])=>({ l:s, v:ops.filter(o=>statuses.includes(o.status_geral!)).length, onClick:()=>setSetor(s), ligado:setor===s })),
        { l:'Atrasadas', v:atrasadas, tom:atrasadas?'ruim':undefined },
      ]} />
      <Resultado carregando={carregando} erro={erro} oQue="as OPs em andamento" onTentar={buscar} vazio={lista.length===0 && 'Nenhuma OP.'}>
        <div className="acn-relv-conta">{lista.length} OPs — {setor}</div>
        <table className="acn-tabela"><thead><tr><th>OP</th><th>Veículo</th><th>Cliente</th><th>Tipo</th><th>Status</th><th>Entrada</th><th>Prev. Entrega</th></tr></thead>
        <tbody>{lista.map(o=>{
          const atras = atrasada(o);
          return <tr key={o.id} data-tom={atras?'ruim':undefined}>
            <td><NumeroDaOp opl={o.opl} /></td>
            <td className="acn-relv-veiculo"><VeiculoOuEnvio o={o} /></td>
            <td>{o.cliente_nome||'—'}</td>
            <td>{o.tipo_projeto}</td>
            <td><Selo status={o.status_geral} /></td>
            <td>{fmtData(o.data_entrada)}</td>
            <td className={atras?'acn-txt-erro':undefined}>{fmtData(o.data_prevista_entrega)}</td>
          </tr>;
        })}</tbody></table>
      </Resultado>
    </>
  );
}

// ── Relatório: OPLs Atrasadas por Setor ──
const SETOR_DO_ATRASO: Record<string, string[]> = {
  'PCP/Almox':['Em Espera PCP','Aguardando Almox','Kit OK - Aguardando PCP'],
  'Produção':['Aguardando Inicio Producao','Em Producao','Retrabalho'],
  'Comercial':[STATUS_AGUARDANDO_LIBERACAO_COMERCIAL,'Aguarda Emissao NF','Devolvida Comercial'],
};

export function RelOplsAtrasadas() {
  const [ops, setOps] = useState<OpDoRelatorio[]>([]);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState('');

  const buscar = async () => {
    setCarregando(true);
    const agora = new Date().toISOString();
    const { data, error } = await supabase.from('oples')
      .select('id,opl,chassi,modelo,placa,tipo_projeto,status_geral,data_entrada,data_prevista_entrega,cliente_nome,responsavel_engenharia,responsavel_producao,fluxo_entrega,quantidade')
      .not('status_geral','in','("Faturado","Cancelado","Faturado e Disponivel para Entrega")')
      .lt('data_prevista_entrega', agora)
      .not('data_prevista_entrega','is',null)
      .order('data_prevista_entrega', { ascending: true });
    setErro(error ? error.message : '');
    setOps(data || []);
    setCarregando(false);
  };
  useEffect(()=>{ buscar(); },[]);

  const agora = new Date();
  const porSetor = (o: OpDoRelatorio) => Object.entries(SETOR_DO_ATRASO).find(([,ss])=>ss.includes(o.status_geral!))?.[0] || 'Outros';
  const diasAtraso = (o: OpDoRelatorio) => Math.floor((agora.getTime()-new Date(o.data_prevista_entrega!).getTime())/86400000);

  return (
    <>
      <CabecaDoRelatorio titulo="OPs atrasadas" contagem={carregando || erro ? null : ops.length} acoes={<BotaoImprimir />} />
      <Numeros carregando={carregando} naoLido={!!erro} itens={Object.keys(SETOR_DO_ATRASO).map(s => {
        const n = ops.filter(o=>porSetor(o)===s).length;
        return { l:s, v:n, tom:n>0?'ruim':undefined };
      })} />
      <Resultado carregando={carregando} erro={erro} oQue="as OPs atrasadas" onTentar={buscar} vazio={ops.length===0 && 'Nenhuma OP atrasada!'}>
        <table className="acn-tabela"><thead><tr><th>OP</th><th>Veículo</th><th>Cliente</th><th>Setor Atual</th><th>Status</th><th>Prev. Entrega</th><th>Atraso</th></tr></thead>
        <tbody>{ops.map(o=>(
          <tr key={o.id}>
            <td><NumeroDaOp opl={o.opl} /></td>
            <td className="acn-relv-veiculo"><VeiculoOuEnvio o={o} /></td>
            <td>{o.cliente_nome||'—'}</td>
            <td><strong className="acn-forte">{porSetor(o)}</strong></td>
            <td><Selo status={o.status_geral} /></td>
            <td>{fmtData(o.data_prevista_entrega)}</td>
            <td className="acn-txt-erro">{diasAtraso(o)}d</td>
          </tr>
        ))}</tbody></table>
      </Resultado>
    </>
  );
}

// ── Relatório: OPLs Paradas ──
const STATUS_PARADA = ['Devolvida PCP','Devolvida Comercial','Retrabalho','Aguardando Agendamento Manutenção'];

export function RelOplsParadas() {
  const [ops, setOps] = useState<OpDoRelatorio[]>([]);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState('');

  const buscar = async () => {
    setCarregando(true);
    const { data, error } = await supabase.from('oples')
      .select('id,opl,chassi,modelo,placa,tipo_projeto,status_geral,data_entrada,data_prevista_entrega,cliente_nome,responsavel_engenharia,responsavel_producao,fluxo_entrega,quantidade')
      .in('status_geral', STATUS_PARADA)
      .order('data_entrada', { ascending: true });
    setErro(error ? error.message : '');
    setOps(data || []);
    setCarregando(false);
  };
  useEffect(()=>{ buscar(); },[]);

  const agora = new Date();
  const diasParada = (o: OpDoRelatorio) => Math.floor((agora.getTime()-new Date(o.data_entrada!).getTime())/86400000);

  return (
    <>
      <CabecaDoRelatorio titulo="OPs paradas ou devolvidas" contagem={carregando || erro ? null : ops.length} acoes={<BotaoImprimir />} />
      <Numeros carregando={carregando} naoLido={!!erro} itens={STATUS_PARADA.map(s => {
        const n = ops.filter(o=>o.status_geral===s).length;
        return { l:s, v:n, tom:n>0?'atencao':undefined };
      })} />
      <Resultado carregando={carregando} erro={erro} oQue="as OPs paradas" onTentar={buscar} vazio={ops.length===0 && 'Nenhuma OP parada!'}>
        <table className="acn-tabela"><thead><tr><th>OP</th><th>Veículo</th><th>Cliente</th><th>Motivo</th><th>Entrada</th><th>Prev. Entrega</th><th>Dias Parada</th></tr></thead>
        <tbody>{[...ops].sort((a,b)=>diasParada(b)-diasParada(a)).map(o=>(
          <tr key={o.id}>
            <td><NumeroDaOp opl={o.opl} /></td>
            <td className="acn-relv-veiculo"><VeiculoOuEnvio o={o} /></td>
            <td>{o.cliente_nome||'—'}</td>
            <td><Selo familia="atencao">{rotuloStatus(o.status_geral)}</Selo></td>
            <td>{fmtData(o.data_entrada)}</td>
            <td className={o.data_prevista_entrega && new Date(o.data_prevista_entrega) < agora ? 'acn-txt-erro' : undefined}>{fmtData(o.data_prevista_entrega)}</td>
            <td className="acn-forte">{diasParada(o)}d</td>
          </tr>
        ))}</tbody></table>
      </Resultado>
    </>
  );
}

// ── Relatório: OPs e OSs em Serviço (planilha) ──
const OP_STATUS_FINALIZADOS = [STATUS_AGUARDANDO_LIBERACAO_COMERCIAL,'Aguarda Emissao NF','Faturado e Disponivel para Entrega','Faturado'];
const OS_STATUS_FINALIZADOS = ['Entregue','Cancelada'];

const comRotulo = (partes: [string, string | null | undefined][]) => partes.filter(([, t]) => t).map(([r, t]) => (r ? `${r}: ${t}` : t)).join(' | ');

type Registro = { tipo: 'OP' | 'OS'; numero: string; placa: string; chassi: string; modelo: string; cliente: string; status: string; obs: string; _op?: OpDoRelatorio };
type LinhaEmServico = Omit<Registro, 'status'> & { qtd: number; statusLista: { status: string; qtd: number }[] };

// Agrupa OPs/OSs desmembradas (mesmo número base, sufixos /02, /03...) numa única linha —
// mesma convenção de baseOplDe() usada em Engenharia/PCP/Almoxarifado/Produção.
// (a função baseOplDe vem de OpLotes.ts, importada no topo — a mesma conta que havia aqui)
function agruparLinhas(registros: Registro[]): LinhaEmServico[] {
  const grupos: Record<string, Registro[]> = {};
  const ordem: string[] = [];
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
    const obsPorUnidade = itens.filter((i) => i.obs && i.obs !== '—').map((i) => `${i.numero}: ${i.obs}`);
    return {
      tipo: lead.tipo, numero: base, qtd: itens.length,
      placa: lead.placa, chassi: lead.chassi, modelo: lead.modelo, cliente: lead.cliente,
      statusLista, obs: obsPorUnidade.join(' | ') || '—',
    };
  });
}

const statusResumoTexto = (l: LinhaEmServico) => l.statusLista.map((s) => (l.qtd > 1 ? `${s.qtd}x ${s.status}` : s.status)).join(' | ');

export function RelOpsOssEmServico() {
  const [linhas, setLinhas] = useState<LinhaEmServico[]>([]);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState('');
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
    // a leitura que falha é dita por nome: sem as OSs, a lista só de OPs pareceria completa
    setErro([opsRes.error && `OPs: ${opsRes.error.message}`, ossRes.error && `OSs: ${ossRes.error.message}`].filter(Boolean).join('; '));
    const ops = (opsRes.data || [])
      .filter(o => !OP_STATUS_FINALIZADOS.includes(o.status_geral!))
      .map((o): Registro => ({
        tipo: 'OP', numero: o.opl!, placa: o.placa || '—', chassi: o.chassi || '—', modelo: o.modelo || '—', _op: o,
        cliente: o.cliente_nome || '—', status: o.status_geral || '—',
        obs: comRotulo([['Atenção', o.observacoes_atencao], ['Devolução', o.obs_devolucao], ['Devolução PCP', o.obs_devolucao_pcp], ['Devolução Produção', o.obs_devolucao_producao], ['Reprovação CQ', o.obs_reprovacao_cq], ['Almoxarifado', o.obs_almox]]) || '—',
      }));
    const oss = (ossRes.data || [])
      .filter(o => !OS_STATUS_FINALIZADOS.includes(o.status!))
      .map((o): Registro => ({
        // sac_ordens_servico não tem coluna de placa — numero_serie faz as vezes de chassi/identificador do veículo/equipamento
        tipo: 'OS', numero: o.numero_os!, placa: '—', chassi: o.numero_serie || '—', modelo: o.modelo || '—',
        cliente: o.cliente_nome || '—', status: o.status || '—',
        obs: comRotulo([['', o.observacoes], ['Manutenção', o.observacoes_manutencao], ['Laboratório', o.observacoes_lab], ['Reprovação', o.motivo_reprovacao], ['Reprovação CQ', o.obs_reprovacao_cq]]) || '—',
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
    <>
      <CabecaDoRelatorio titulo="OPs e OSs em serviço" acoes={
        <Botao variante="secundario" icone={mdiFileExcelOutline} onClick={exportar} disabled={carregando || linhasFiltradas.length===0}>
          Baixar Planilha (.xlsx)
        </Botao>}>
        <Chips rotulo="Tipo" ativo={filtroTipo} onChange={setFiltroTipo}
          itens={['Todos','OP','OS'].map(t => ({ id: t, rotulo: t==='Todos'?'Todos':t==='OP'?'Somente OPs':'Somente OSs' }))} />
      </CabecaDoRelatorio>
      <Numeros carregando={carregando} naoLido={!!erro} itens={[
        {l:'Unidades em Serviço',v:totalUnidades},
        {l:'OPs',v:totalOps},
        {l:'OSs',v:totalOss},
        {l:'Lotes Agrupados',v:totalLotes},
      ]} />
      {erro && !carregando && <NaoLido oQue="tudo o que está em serviço" erro={erro} onTentar={buscar} />}
      <Resultado carregando={carregando} oQue="" vazio={!erro && linhasFiltradas.length===0 && 'Nenhuma OP/OS em serviço no momento.'}>
        <div className="acn-relv-conta">{linhasFiltradas.length} linha(s) — {linhasFiltradas.reduce((s,l)=>s+l.qtd,0)} unidade(s)</div>
        <table className="acn-tabela">
          <thead><tr>
            <th>Tipo</th><th>Número</th><th>Qtd</th><th>Veículo</th><th>Cliente</th><th>Status</th><th>Observações</th>
          </tr></thead>
          <tbody>
            {linhasFiltradas.map((l,i)=>(
              <tr key={l.tipo+l.numero+i}>
                <td><Selo familia={l.tipo==='OP'?'info':'neutro'} ponto={false}>{l.tipo}</Selo></td>
                {/* a linha de um lote junta várias OPs: o número é o da venda, que não é uma OP para abrir */}
                <td>{l._op && l.qtd === 1 ? <NumeroDaOp opl={l.numero} /> : <strong className="acn-forte acn-nowrap">{l.qtd>1 && <span className="acn-rel-elo" title="Lote: várias unidades numa linha"><Icone path={mdiLinkVariant} size={14} /></span>}{l.numero}</strong>}</td>
                <td className={'acn-centro' + (l.qtd>1 ? ' acn-forte' : '')}>{l.qtd}</td>
                <td className="acn-relv-veiculo">
                  {/* OP: mesma célula das demais listas (kit/envio não têm veículo) */}
                  {l.tipo === 'OP' && l._op ? <VeiculoOuEnvio o={l._op} /> : (<>
                  <div>{l.modelo==='—' ? <Selo familia="atencao" ponto={false}>sem modelo</Selo> : l.modelo}</div>
                  <div className={l.chassi==='—' ? undefined : 'acn-fraco'}>{l.chassi==='—' ? <Selo familia="atencao" ponto={false}>sem chassi</Selo> : l.chassi}</div>
                  <div className={l.placa==='—' && l.tipo==='OP' ? undefined : 'acn-fraco'}>{l.placa==='—' ? (l.tipo==='OP' ? <Selo familia="atencao" ponto={false}>sem placa</Selo> : <span>—</span>) : l.placa}</div>
                  </>)}
                </td>
                <td className="acn-texto-longo" title={l.cliente}>{l.cliente}</td>
                <td>
                  <div className="acn-selos">
                    {l.statusLista.map((s, si)=>(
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
      </Resultado>
    </>
  );
}
