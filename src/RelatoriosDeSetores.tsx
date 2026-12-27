// Relatórios de setores, compras e centros: Por Área, Recebimentos e Envios, Demandas Avulsas, Centro de Custo e Markup por Vendedor.
// Saíram do RelatoriosTab.tsx na etapa 24 do visual novo (27/12/2026), com as mesmas leituras e contas.
import React, { useState, useEffect } from 'react';
import { bancoOp as supabase } from './banco';
import { useFiltroNoEndereco } from './FiltroNoEndereco';
import { anexarValoresDosPedidos } from './PedidoValores';
import { VeiculoOuEnvio } from './AcnTabShared';
import { labelHierarquico } from './CentroCustoShared';
import { MARKUP_BANDAS, corMarkup, markupPonderadoItens, cotacaoAlvo, Termometro } from './MarkupTermometro';
import { hojeISO, Botao, Chips, Selo, Tag, Faixa, rotuloStatus } from './Interface';
import HorasExtrasDasDemandas from './HorasExtrasDasDemandasTela';   // 24/12/2026: total de hora extra marcada nas demandas, por pessoa
import { lerEntregasDosPedidos, entregasDoPedido, estaAtrasada, esperadoDaEntrega, itensComPosicao, chaveDaEntrega } from './ComprasEntregas';
import { BlocoVn } from './VisualNovoBloco';
import { BotaoImprimir, CabecaDoRelatorio, CamposDoPeriodo, Numeros, NumeroDaOp, Resultado, fmtData, fmtDt, fmtH, iniPeriodo, useMesDoRelatorio, type OpDoRelatorio } from './RelatoriosPecas';
import type { Database } from './banco/tipos.op';
import type { Livre } from './RelatoriosTipos';
import type { PedidoCompra } from './PedidoCompraTipo';

type Demanda = Database['public']['Tables']['demandas_setoriais']['Row'];
const SETORES_DEMANDA = ['Chicotes','Serralheria','Laboratorio','Compras'];

// ── Relatório por Área (demandas_setoriais) ──
export function RelAreaDemandas() {
  const [setor, setSetor] = useFiltroNoEndereco({ tela: 'relatorios', aba: 'area', chave: 'setor', padrao: 'Chicotes', validar: v => SETORES_DEMANDA.includes(v) });
  const [ini, setIni] = useState(iniPeriodo);
  const [fim, setFim] = useState(hojeISO());
  const [dados, setDados] = useState<Demanda[]>([]);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState('');

  const buscar = async () => {
    setCarregando(true);
    const { data, error } = await supabase.from('demandas_setoriais').select('*')
      .eq('setor_destino', setor)
      .gte('data_abertura', ini+'T00:00:00')
      .lte('data_abertura', fim+'T23:59:59')
      .order('data_abertura', { ascending: false });
    setErro(error ? error.message : '');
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
  const tempos      = concluidos.map(d => d.tempo_execucao_horas).filter((v): v is number => v != null && v > 0);
  const tempoMedio  = tempos.length ? tempos.reduce((a,b) => a+b,0)/tempos.length : null;

  return (
    <>
      <CabecaDoRelatorio titulo="Demandas por área">
        <Chips rotulo="Setor" ativo={setor} onChange={setSetor} itens={SETORES_DEMANDA.map(s => ({ id: s, rotulo: s }))} />
        <CamposDoPeriodo ini={ini} setIni={setIni} fim={fim} setFim={setFim} onFiltrar={buscar} />
      </CabecaDoRelatorio>
      <Numeros carregando={carregando} naoLido={!!erro} itens={[
        {l:'Total',v:dados.length},
        {l:'Pendentes',v:pendentes.length},
        {l:'Em Andamento',v:andamento.length},
        {l:'Concluídas',v:concluidos.length},
        {l:'Atrasadas >48h',v:atrasados.length,tom:atrasados.length?'ruim':undefined},
        {l:'Paradas >8h',v:paradas.length,tom:paradas.length?'atencao':undefined},
        {l:'Tempo Médio',v:tempoMedio?fmtH(tempoMedio):'—',tom:tempoMedio&&tempoMedio>=24?'atencao':undefined},
      ]} />
      <Resultado carregando={carregando} erro={erro} oQue={'as demandas de ' + setor} onTentar={buscar} vazio={dados.length===0 && 'Nenhuma demanda no período.'}>
        <div className="acn-relv-conta">{setor} — {dados.length} registros no período</div>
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
                    <tr key={d.id} data-tom={atras?'ruim':undefined}>
                      <td>{fmtData(d.data_abertura)}</td>
                      <td><NumeroDaOp opl={d.numero_opl} /></td>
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
      </Resultado>
    </>
  );
}

// ── Relatório: Recebimentos e Envios ──
export function RelRecebimentosEnvios() {
  const [ini, setIni] = useState(iniPeriodo);
  const [fim, setFim] = useState(hojeISO());
  const [recebimentos, setRecebimentos] = useState<Livre[]>([]);
  const [erroEntregas, setErroEntregas] = useState('');
  const [envios, setEnvios] = useState<OpDoRelatorio[]>([]);
  const [erroEnvios, setErroEnvios] = useState('');
  const [carregando, setCarregando] = useState(false);
  const [aba, setAba] = useState('rec');
  const [naoLeuRecebimentos, setNaoLeuRecebimentos] = useState(false);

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
    setNaoLeuRecebimentos(!!recRes.error);
    setRecebimentos(montado.linhas);
    setErroEnvios(envRes.error ? envRes.error.message : '');
    setEnvios(envRes.data || []);
    setCarregando(false);
  };
  useEffect(()=>{ buscar(); },[]);

  const fmtVal = (v: unknown) => v ? new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(v as number) : '—';

  return (
    <>
      <CabecaDoRelatorio titulo="Recebimentos e envios" acoes={<BotaoImprimir />}>
        <CamposDoPeriodo ini={ini} setIni={setIni} fim={fim} setFim={setFim} onFiltrar={buscar} />
        <Chips rotulo="Mostrar" ativo={aba} onChange={setAba} itens={[
          { id: 'rec', rotulo: `Recebimentos de Mercadoria (${carregando || naoLeuRecebimentos ? '—' : recebimentos.length})` },
          { id: 'env', rotulo: `Envios/Entregas (${carregando || erroEnvios ? '—' : envios.length})` },
        ]} />
      </CabecaDoRelatorio>
      {aba==='rec' && (
        <>
          {erroEntregas && <Faixa tom="erro" acao={<Botao pequeno onClick={buscar}>Tentar de novo</Botao>}>{erroEntregas}</Faixa>}
          <Resultado carregando={carregando} oQue="" vazio={recebimentos.length===0 && (erroEntregas ? 'Sem leitura: isto não quer dizer que não haja recebimento.' : 'Nenhum recebimento no período.')}>
              <table className="acn-tabela"><thead><tr><th>Nº Pedido</th><th>Descrição</th><th>Fornecedor</th><th>Qtd</th><th>Prev. Recebimento</th><th>Valor</th><th>Status</th></tr></thead>
              <tbody>{recebimentos.map(r=>{
                // 'Recebido' desde 22/09/2026 (era 'Concluído'): com o nome
                // antigo, compra já recebida continuava saindo como atrasada
                return <tr key={r.chave} data-tom={r.atrasada?'ruim':undefined}>
                  <td><strong className="acn-forte">{r.pedido.numero_pedido||'—'}</strong></td>
                  <td className="acn-texto-longo">{r.descricao||'—'}</td>
                  <td>{r.fornecedor||'—'}</td>
                  <td>{r.qtd||'—'}</td>
                  <td className={r.atrasada?'acn-txt-erro':undefined}>{fmtData(r.data)}</td>
                  <td>{fmtVal(r.valor)}</td>
                  <td><Selo familia={r.situacao==='Recebido'?'ok':r.situacao==='Divergência'?'atencao':r.situacao==='Em Andamento'?'info':'neutro'}>{r.situacao||'—'}</Selo></td>
                </tr>;
              })}</tbody></table>
          </Resultado>
        </>
      )}
      {aba==='env' && (
          <Resultado carregando={carregando} erro={erroEnvios} oQue="os envios" onTentar={buscar} vazio={envios.length===0 && 'Nenhum envio no período.'}>
              <table className="acn-tabela"><thead><tr><th>OP</th><th>Veículo</th><th>Cliente</th><th>Tipo</th><th>Status</th><th>Data Entrega</th></tr></thead>
              <tbody>{envios.map(o=>(
                <tr key={o.id}>
                  <td><NumeroDaOp opl={o.opl} /></td>
                  <td className="acn-relv-veiculo"><VeiculoOuEnvio o={o} /></td>
                  <td>{o.cliente_nome||'—'}</td>
                  <td>{o.tipo_projeto}</td>
                  <td><Selo familia="ok">{rotuloStatus(o.status_geral)}</Selo></td>
                  <td>{fmtData(o.data_entrega)}</td>
                </tr>
              ))}</tbody></table>
          </Resultado>
      )}
    </>
  );
}

// ── Relatório: Demandas Avulsas ──
export function RelDemandasAvulsas() {
  const [ini, setIni] = useState(iniPeriodo);
  const [fim, setFim] = useState(hojeISO());
  const [periodo, setPeriodo] = useState<{ ini: string; fim: string } | null>(null);   // o período do último "Filtrar" (o quadro da hora extra lê por ele, não a cada tecla da data)
  const [dados, setDados] = useState<Demanda[]>([]);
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
    <>
      <CabecaDoRelatorio titulo="Demandas avulsas" sub="As demandas dos setores sem OP vinculada" acoes={<BotaoImprimir />}>
        <CamposDoPeriodo ini={ini} setIni={setIni} fim={fim} setFim={setFim} onFiltrar={buscar} />
      </CabecaDoRelatorio>
      <Numeros carregando={carregando} itens={Object.entries(porSetor).sort((a,b)=>b[1]-a[1]).map(([s,n]) => ({ l:s, v:n }))} />
      <Resultado carregando={carregando} erro={erro} oQue="as demandas avulsas" onTentar={buscar} vazio={dados.length===0 && 'Nenhuma demanda avulsa no período.'}>
        <div className="acn-relv-conta">{dados.length} Demandas Avulsas no período</div>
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
      </Resultado>
      {periodo && <HorasExtrasDasDemandas periodo={periodo} />}
    </>
  );
}

// ── REL CENTRO DE CUSTO ──
export function RelCentroCusto() {
  const [rows, setRows] = useState<Livre[]>([]);
  const [despesas, setDespesas] = useState<Livre[]>([]);
  const [centrosCusto, setCentrosCusto] = useState<Livre[]>([]);
  const [loading, setLoading] = useState(true);
  const [falhas, setFalhas] = useState<string[]>([]);
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    (async () => {
      setLoading(true);
      const naoLidos: string[] = [];
      const [{ data, error }, { data: dData, error: dErro }, { data: cData, error: cErro }] = await Promise.all([
        supabase.from('pcp_pedidos_compra')
          .select('id,numero_pedido,descricao_material,fornecedor,valor_compra,centro_custo,centro_custo_id,status_compra,data_criacao')
          .or('centro_custo.not.is.null,centro_custo_id.not.is.null')
          .order('data_criacao',{ascending:false}),
        supabase.from('centro_custo_despesas').select('*').order('data',{ascending:false}),
        supabase.from('centros_custo').select('*'),
      ]);
      if (error) { naoLidos.push('as compras'); setRows([]); }
      if (dErro) naoLidos.push('as despesas');
      if (cErro) naoLidos.push('a lista de centros');
      if (!error && data) {
        const comValor = await anexarValoresDosPedidos(data, true);   // V3b: o valor da compra mora em `pcp_pedidos_compra_valores`
        if (comValor.erro) naoLidos.push('os valores das compras');
        setRows(comValor.pedidos.map((p) => ({ ...p, valor_total: p.valor_compra, data_pedido: p.data_criacao })));
      }
      setDespesas(dData || []);
      setCentrosCusto(cData || []);
      setFalhas(naoLidos);
      setLoading(false);
    })();
  }, [tentativa]);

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

  const totalGeral = todasLinhas.reduce((s,r)=>s+Number(r.valor_total||0),0);
  const cabeca = <CabecaDoRelatorio titulo="Centro de custo" sub="Compras e despesas de cada centro; o que é de um centro conta também nos que estão acima dele" />;
  if (loading) return <>{cabeca}<div className="acn-empty">Carregando...</div></>;

  return (
    <>
      {cabeca}
      {falhas.length > 0 && <Faixa tom="erro" acao={<Botao pequeno onClick={() => setTentativa(n => n + 1)}>Tentar de novo</Botao>}>Não foi possível ler {falhas.join(', ')}. Os totais abaixo estão incompletos.</Faixa>}
      {centros.length===0 ? (!falhas.length && <div className="acn-empty">Nenhuma compra ou despesa com centro de custo definido.</div>) : (
        <Numeros itens={[
          { l:'CENTROS COM LANÇAMENTOS', v:centros.length },
          { l:'TOTAL GERAL (COMPRAS + DESPESAS)', v:fmt(totalGeral) },
          { l:'LANÇAMENTOS TOTAL', v:todasLinhas.length },
        ]} />
      )}

      {/* Um quadro por centro de custo, RECOLHIDO ao abrir: o clique no título abre e fecha */}
      {centros.map(centro => {
        const itens = grupos[centro];
        const tot = total(itens);
        const pct = totalGeral > 0 ? (tot/totalGeral*100).toFixed(1) : '0';
        return (
          <BlocoVn key={centro} fechado titulo={centro} extra={<>
            <span className="acn-fraco">{itens.length} pedido{itens.length!==1?'s':''}</span>
            <Selo familia="info" ponto={false}>{fmt(tot)}</Selo>
            <Tag>{pct}%</Tag>
          </>}>
            <div className="acn-rolagem">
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
          </BlocoVn>
        );
      })}
    </>
  );
}

// ── RELATÓRIO DE MARKUP POR VENDEDOR ──
// Agrupa as cotações vinculadas (cotacoes_precos_vinculos) por vendedor —
// responsável no Comercial/CRM, operador/analista em Licitações — usando a
// mesma regra de "cotação alvo" (vencedora, senão a de maior versão) e a
// mesma média por item que já alimenta o termômetro nos cards
// (markupPonderadoItens/cotacaoAlvo, MarkupTermometro.tsx — sem duplicar a conta).
export function RelMarkupVendedor() {
  const [mes, setMes]     = useMesDoRelatorio('markup');
  const [funil, setFunil] = useState('todos'); // 'todos' | 'crm' | 'licitacao'
  const [linhas, setLinhas] = useState<Livre[]>([]);
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState('');
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    let vivo = true;   // a resposta de um mês ou funil anterior não toma o lugar da de agora
    const carregar = async () => {
      setLoading(true); setErro('');
      const recusou = (e: { message: string }) => { if (!vivo) return; setErro(e.message); setLinhas([]); setLoading(false); };
      const tipos = funil === 'todos' ? ['crm', 'licitacao'] : [funil];
      const { data: vinc, error: erroVinc } = await supabase.from('cotacoes_precos_vinculos')
        .select('cotacao_id, processo_id, tipo').in('tipo', tipos);
      if (erroVinc) return recusou(erroVinc);
      if (!vivo) return;
      if (!vinc || !vinc.length) { setLinhas([]); setLoading(false); return; }

      const cotacaoIds = [...new Set(vinc.map((v) => v.cotacao_id))];
      const { data: cotacoes, error: erroCot } = await supabase.from('cotacoes_precos')
        .select('id, itens, vencedora, versao, criado_em').in('id', cotacaoIds);
      if (erroCot) return recusou(erroCot);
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

      const [{ data: crmData, error: erroCrm }, { data: licData, error: erroLic }] = await Promise.all([
        processosCrm.length ? supabase.from('crm_oportunidades_basico').select('id, responsavel_nome').in('id', processosCrm) : Promise.resolve({ data: [], error: null }),
        processosLic.length ? supabase.from('licitacoes_basico').select('id, operador, analista_nome').in('id', processosLic) : Promise.resolve({ data: [], error: null }),
      ]);
      if (erroCrm || erroLic) return recusou((erroCrm || erroLic)!);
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
      if (!vivo) return;
      setLinhas(resultado);
      setLoading(false);
    };
    carregar();
    return () => { vivo = false; };
  }, [mes, funil, tentativa]);

  const [anoLabel, mesNumLabel] = mes ? mes.split('-') : [null, null];
  const nomesMes = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];
  const labelMes = mes ? `${nomesMes[Number(mesNumLabel) - 1]}/${anoLabel}` : 'todos os períodos';

  const FUNIS = [
    { id: 'todos', label: 'Todos' },
    { id: 'crm', label: 'Comercial/CRM' },
    { id: 'licitacao', label: 'Licitações' },
  ];

  return (
    <>
      <CabecaDoRelatorio titulo="Markup por vendedor" sub={!loading && !erro && `${linhas.length} vendedor(es) com cotação vinculada em ${labelMes}`}>
        <div className="form-group">
          <label className="acn-label">Mês de Referência</label>
          <input type="month" className="acn-input" aria-label="Mês de Referência" value={mes} onChange={(e) => setMes(e.target.value)} />
        </div>
        {mes && <Botao variante="secundario" onClick={() => setMes('')}>Todos</Botao>}
        <Chips rotulo="Funil" ativo={funil} onChange={setFunil} itens={FUNIS.map(f => ({ id: f.id, rotulo: f.label }))} />
      </CabecaDoRelatorio>
      <Resultado carregando={loading} erro={erro} oQue="as cotações vinculadas" onTentar={() => setTentativa(n => n + 1)} vazio={linhas.length === 0 && 'Nenhuma cotação vinculada encontrada nesse período/funil.'}>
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
      </Resultado>
    </>
  );
}

