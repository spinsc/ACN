// DASHBOARD GERAL (etapa 24 do visual novo, 27/12/2026): os indicadores por setor, a BOM certa, o resumo do Telecom e o gráfico. Saiu do DashboardTab.tsx com as mesmas leituras e contas.
// Lê ao abrir a tela e no botão Atualizar (26/11/2026, lentidão: antes estas leituras saíam em toda abertura do sistema, para todo mundo).
import React, { useEffect, useRef, useState } from 'react';
import { mdiRefresh } from '@mdi/js';
import { lerTudo } from './LerPaginado';
import { bancoMencoes as supabase } from './banco';
import { medianaDosKits, desdeDoIndicadorDoAlmox } from './AlmoxFila';
import { TRECHOS_DO_PCP } from './MedicaoDoPcp';   // 6.2 do PCP (16/12/2026)
import { lerIndicadorDoPcp } from './MedicaoDoPcpDados';
import { tratarFalhaDeArquivoNovo } from './VersaoNova';
import { Botao, Faixa, Selo } from './Interface';
import { TelaVn } from './VisualNovo';
import { BlocoVn } from './VisualNovoBloco';
import { CartaoBomCertaNoDashboard } from './BomCertaDePrimeiraTela';
import { CabecaDoRelatorio, Numeros } from './RelatoriosPecas';

const METRICAS_CONFIG = [
  { key: 'engenharia',   nome: 'Engenharia',   desc: 'Lead time liberação BOM',               meta: 8,  tol: 16,  campo: 'tempo_engenharia_horas',   diretriz: 'Parâmetros normais mantidos.' },
  // o PCP em dois trechos, medidos pelo banco (MedicaoDoPcp.ts)
  ...TRECHOS_DO_PCP.map(t => ({ key: t.chave, nome: t.nome, desc: t.desc, meta: t.meta, tol: t.tol, campo: t.campo, diretriz: 'Triagem e distribuição em fluxo.' })),
  { key: 'compras',      nome: 'Compras',       desc: 'Solicitação × efetivação do pedido',    meta: 24, tol: 72,  campo: 'tempo_compras_horas',       diretriz: 'Velocidade de compras.' },
  { key: 'almoxarifado', nome: 'Almoxarifado',  desc: 'Tempo do kit: mediana dos últimos 30 dias (horas úteis)', meta: 8,  tol: 24,  campo: 'tempo_almoxarifado_horas',  diretriz: 'Separação operacional.' },
  { key: 'chicotes',     nome: 'Chicotes',      desc: 'Tempo fabricação (pedido × entrega)',   meta: 48, tol: 96,  campo: 'tempo_chicotes_horas',      diretriz: 'Linha de chicotes.' },
  { key: 'laboratorio',  nome: 'Laboratório',   desc: 'Solicitação × devolução',               meta: 24, tol: 72,  campo: 'tempo_laboratorio_horas',   diretriz: 'Bancada de ensaios.' },
  { key: 'producao',     nome: 'Produção',      desc: 'Lead time execução (início × fim)',     meta: 16, tol: 48,  campo: 'tempo_producao_horas',      diretriz: 'Execução de linha.' },
  { key: 'logistica',    nome: 'Logística',     desc: 'Despacho × retorno',                    meta: 48, tol: 120, campo: 'tempo_logistica_horas',     diretriz: 'Manifestos em movimento.' },
  { key: 'serralheria',  nome: 'Serralheria',   desc: 'Mobilização + execução (total)',        meta: 24, tol: 72,  campo: 'tempo_serralheria_horas',   diretriz: 'Mobilização e execução.' },
  { key: 'fiscal',       nome: 'Fiscal',        desc: 'Liberação comercial × emissão NF',      meta: 2,  tol: 6,   campo: 'tempo_fiscal_horas',        diretriz: 'Faturamento síncrono.' },
];

type Situacao = 'ok' | 'atencao' | 'erro' | 'neutro';
const NOME: Record<Situacao, string> = { ok: 'No prazo', atencao: 'Atenção', erro: 'Crítico', neutro: 'Sem dados' };
const TOM: Record<Situacao, string | undefined> = { ok: 'bom', atencao: 'atencao', erro: 'ruim', neutro: undefined };
const situacaoDe = (real: number | null, meta: number, tol: number): Situacao => (real == null ? 'neutro' : real <= meta ? 'ok' : real <= tol ? 'atencao' : 'erro');
const h = (v: number) => v.toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' h';

type Grafico = { destroy: () => void };
let ultimos: Record<string, number | null> = {};   // ao voltar à tela, os números de antes ficam à vista enquanto os novos chegam

type ResumoDoTelecom = { pendentes: number; vencidas: number; proximas: number; concluidas30: number };
let ultimoTelecom: ResumoDoTelecom | null = null;

export default function DashboardGeral() {
  const [realizados, setRealizados] = useState(ultimos);
  const [falhas, setFalhas] = useState<string[]>([]);
  const [telecom, setTelecom] = useState(ultimoTelecom);
  const [erroTelecom, setErroTelecom] = useState('');
  const [versaoBomCerta, setVersaoBomCerta] = useState(0);   // 3.5: o botão Atualizar manda o cartão da BOM certa ler de novo
  const chartRef  = useRef<Grafico | null>(null);   // 26/11/2026 (lentidão): a biblioteca de gráficos (~500 KB) só é baixada quando o Dashboard abre, não no pacote de abertura
  // o gráfico é pintado com as cores do tema: trocar entre claro e escuro redesenha
  const [escuro, setEscuro] = useState(() => document.body.classList.contains('dark'));
  useEffect(() => { const o = new MutationObserver(() => setEscuro(document.body.classList.contains('dark'))); o.observe(document.body, { attributes: true, attributeFilter: ['class'] }); return () => o.disconnect(); }, []);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const buscarTelecom = async () => {
    setErroTelecom('');
    const { data, error } = await supabase.from('analise_setores')
      .select('id, status, analisado_em, analise_solicitacoes(origem, origem_id, status)')
      .eq('setor', 'Telecom').in('status', ['pendente', 'analisado']);
    if (error) { setErroTelecom(error.message); return; }
    const agora = Date.now(), em7 = agora + 7 * 86400000, ha30 = agora - 30 * 86400000;
    const lista = data || [];
    const pend = lista.filter((i) => i.status === 'pendente' && i.analise_solicitacoes?.status === 'em_andamento');
    const concluidas30 = lista.filter((i) => i.status === 'analisado' && i.analisado_em && new Date(i.analisado_em).getTime() >= ha30).length;
    // data de disputa do processo de origem (mesma regra da lista do Telecom, em AnaliseWidget): licitação = data_disputa (com hora); card do CRM = data_sessao (só o dia)
    const idsDe = (o: string) => [...new Set(pend.map((i) => i.analise_solicitacoes).filter((x) => x?.origem === o && x?.origem_id).map((x) => String(x!.origem_id)))];
    const lic = idsDe('licitacao'), crm = idsDe('crm');
    const [rl, rc] = await Promise.all([
      lic.length ? supabase.from('licitacoes_basico').select('id,data_disputa').in('id', lic) : Promise.resolve({ data: [], error: null }),
      crm.length ? supabase.from('crm_oportunidades_basico').select('id,data_sessao').in('id', crm) : Promise.resolve({ data: [], error: null }),
    ]);
    if (rl.error || rc.error) { setErroTelecom((rl.error || rc.error)!.message); return; }
    const quando: Record<string, number> = {};
    (rl.data || []).forEach((l) => { if (l.data_disputa) quando[l.id!] = new Date(l.data_disputa).getTime(); });
    (rc.data || []).forEach((c) => { if (c.data_sessao) quando[c.id!] = new Date(String(c.data_sessao).slice(0, 10) + 'T23:59:59').getTime(); });
    let vencidas = 0, proximas = 0;
    pend.forEach((i) => { const q = quando[i.analise_solicitacoes?.origem_id || '']; if (q == null) return; if (q < agora) vencidas++; else if (q <= em7) proximas++; });
    ultimoTelecom = { pendentes: pend.length, vencidas, proximas, concluidas30 };
    setTelecom(ultimoTelecom);
  };
  const buscarRealizados = async () => {
    try {
      const naoLidos: string[] = [];
      // Métricas baseadas em oples (fluxo OPL)
      const METRICAS_OPL = ['engenharia','producao','logistica','fiscal'];
      const camposOpl = METRICAS_CONFIG
        .filter(m => METRICAS_OPL.includes(m.key))
        .map(m => m.campo).join(', ');

      // Métricas baseadas em demandas_setoriais (setores de apoio)
      const SETOR_MAP: Record<string, string> = {
        chicotes:     'Chicotes',
        serralheria:  'Serralheria',
        laboratorio:  'Laboratorio',
        compras:      'Compras',
      };

      // o Almoxarifado não vem das demandas: é o tempo do kit, mediana dos últimos 30 dias (AlmoxFila.ts), o mesmo número do painel da tela dele
      const [oplsRes, demandasRes, kitsRes, pcp] = await Promise.all([
        lerTudo(() => supabase.from('oples').select(camposOpl).order('id')),
        lerTudo(() => supabase.from('demandas_setoriais')
          .select('setor_destino, tempo_execucao_horas')
          .eq('status', 'Concluido')
          .gt('tempo_execucao_horas', 0).order('id')),
        supabase.from('oples').select('tempo_almoxarifado_horas').gte('data_recebimento_almox', desdeDoIndicadorDoAlmox()).not('tempo_almoxarifado_horas', 'is', null).limit(1000),
        lerIndicadorDoPcp().catch(() => null),
      ]);
      if (oplsRes.error) naoLidos.push('Engenharia, Produção, Logística e Fiscal');
      if (demandasRes.error) naoLidos.push('Compras, Chicotes, Laboratório e Serralheria');
      if (kitsRes.error) naoLidos.push('Almoxarifado');
      if (!pcp) naoLidos.push('PCP');

      const medias: Record<string, number | null> = {};
      medias.almoxarifado = medianaDosKits(kitsRes.data || []).mediana;
      for (const trecho of TRECHOS_DO_PCP) medias[trecho.chave] = pcp ? pcp[trecho.chave].mediana : null;

      // Calcula médias OPL
      if (oplsRes.data && oplsRes.data.length > 0) {
        METRICAS_CONFIG.filter(m => METRICAS_OPL.includes(m.key)).forEach(m => {
          const vals = (oplsRes.data as unknown as Record<string, number | null>[]).map(r => r[m.campo]).filter((v): v is number => v != null && v > 0);
          medias[m.key] = vals.length > 0 ? vals.reduce((a: number, b: number) => a + b, 0) / vals.length : null;
        });
      }

      // Calcula médias por setor (demandas_setoriais)
      const demandasData = demandasRes.data || [];
      Object.entries(SETOR_MAP).forEach(([key, setorNome]) => {
        const vals = demandasData
          .filter((d) => d.setor_destino === setorNome)
          .map((d) => Number(d.tempo_execucao_horas))
          .filter(v => v > 0);
        medias[key] = vals.length > 0 ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
      });

      ultimos = medias; setRealizados(medias); setFalhas(naoLidos);
    } catch (e) { console.error(e); setFalhas(['os indicadores']); }
  };


  useEffect(() => { buscarTelecom(); buscarRealizados(); }, []);

  useEffect(() => {
    if (!canvasRef.current) return;
    if (chartRef.current) { chartRef.current.destroy(); chartRef.current = null; }
    const ctx = canvasRef.current.getContext('2d');
    if (!ctx) return;
    let cancelado = false;
    // as cores são as da tela (claro e escuro), e não números soltos
    const cor = (v: string) => getComputedStyle(canvasRef.current!).getPropertyValue(v).trim();
    const letra = cor('--acn-vn-apagado');
    import('chart.js/auto').then(({ default: Chart }) => {
    if (cancelado || !canvasRef.current) return;
    chartRef.current = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: METRICAS_CONFIG.map(m => m.nome),
        datasets: [
          { label: 'Meta',       data: METRICAS_CONFIG.map(m => m.meta),                       borderColor:cor('--acn-vn-bom-borda'), borderDash:[5,5], fill:false, type:'line', pointRadius:0, tension:0 },
          { label: 'Tolerância', data: METRICAS_CONFIG.map(m => m.tol),                        borderColor:cor('--acn-vn-atencao-borda'), borderDash:[5,5], fill:false, type:'line', pointRadius:0, tension:0 },
          { label: 'Realizado',  data: METRICAS_CONFIG.map(m => realizados[m.key] ?? 0),       backgroundColor:cor('--acn-vn-link'), borderColor:cor('--acn-vn-link'), borderWidth:0, borderRadius:4, maxBarThickness:36 },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { position: 'top', align: 'end', labels: { font: { size: 12, family: "'IBM Plex Sans', sans-serif" }, boxWidth: 12, color: letra } } },
        scales:  {
          x: { grid: { display: false }, ticks: { font: { size: 11, family: "'IBM Plex Sans', sans-serif" }, color: letra } },
          y: { beginAtZero: true, grid: { color: cor('--acn-vn-linha-2') }, border: { display: false },
               ticks: { font: { size: 11, family: "'IBM Plex Sans', sans-serif" }, color: letra },
               title: { display: true, text: 'Horas', font: { size: 12, family: "'IBM Plex Sans', sans-serif" }, color: letra } },
        },
      },
    });
    }).catch((e) => { if (!tratarFalhaDeArquivoNovo(e)) console.error('Falha ao abrir o gráfico:', e); });
    return () => { cancelado = true; if (chartRef.current) { chartRef.current.destroy(); chartRef.current = null; } };
  }, [realizados, escuro]);


  const conta = (s: Situacao) => METRICAS_CONFIG.filter(m => situacaoDe(realizados[m.key] ?? null, m.meta, m.tol) === s).length;
  const atencao = conta('atencao'), critico = conta('erro');

  return (
    <TelaVn rola className="acn-relv acn-dashv">
      <CabecaDoRelatorio titulo="Dashboard" sub="Lead time por setor · período atual"
        acoes={<Botao variante="secundario" icone={mdiRefresh} onClick={() => { buscarRealizados(); buscarTelecom(); setVersaoBomCerta((v) => v + 1); }}>Atualizar</Botao>} />
      {falhas.length > 0 && <Faixa tom="erro" acao={<Botao pequeno onClick={buscarRealizados}>Tentar de novo</Botao>}>Não foi possível ler: {falhas.join('; ')}. "Sem dados" ali quer dizer que a leitura falhou.</Faixa>}
      {/* Resumo de status dos setores — mesma regra da tabela abaixo */}
      <Numeros itens={[
        { l: 'No prazo',   v: conta('ok'),     sub: 'indicadores dentro da meta' },
        { l: 'Em atenção', v: atencao,         sub: 'acima da meta',           tom: atencao ? 'atencao' : undefined },
        { l: 'Crítico',    v: critico,         sub: 'acima da tolerância',     tom: critico ? 'ruim' : undefined },
        { l: 'Sem dados',  v: conta('neutro'), sub: 'sem registro no período' },
      ]} />

      <BlocoVn titulo="KPIs por setor" extra={<Selo familia="neutro" ponto={false}>{METRICAS_CONFIG.length} indicadores</Selo>}>
        <div className="acn-rolagem">
          <table className="acn-tabela">
            <thead><tr>
              <th>Setor</th>
              <th>Indicador</th>
              <th className="acn-dir">Meta</th>
              <th className="acn-dir">Tolerância</th>
              <th className="acn-dir">Realizado</th>
              <th>Status</th>
              <th>Diretriz</th>
            </tr></thead>
            <tbody>
              {METRICAS_CONFIG.map(m => {
                const real = realizados[m.key] ?? null;
                const fam = situacaoDe(real, m.meta, m.tol);
                const usoTol = real != null && m.tol ? Math.min(100, Math.round((real / m.tol) * 100)) : 0;
                return (
                  <tr key={m.key} data-tom={fam === 'erro' ? 'ruim' : undefined}>
                    <td className="acn-forte acn-nowrap">{m.nome}</td>
                    <td className="acn-kpi-desc">{m.desc}</td>
                    <td className="acn-num acn-dir acn-nowrap">{h(m.meta)}</td>
                    <td className="acn-num acn-dir acn-nowrap">{h(m.tol)}</td>
                    <td className="acn-nowrap">
                      {real != null ? (
                        <div className="acn-barra acn-relv-barra" data-tom={TOM[fam]} title={`${usoTol}% da tolerância`}>
                          <span><i style={{ width: `${Math.max(3, usoTol)}%` }} /></span>
                          <b className="acn-num acn-forte">{h(real)}</b>
                        </div>
                      ) : <div className="acn-fraco acn-dir">—</div>}
                    </td>
                    <td><Selo familia={fam}>{NOME[fam]}</Selo></td>
                    <td className="acn-fraco acn-kpi-diretriz">{m.diretriz}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </BlocoVn>

      {/* PCP 3.5: de cada 100 OPs liberadas ao kiting, quantas não voltam ao PCP por erro da lista */}
      <CartaoBomCertaNoDashboard versao={versaoBomCerta} />

      {/* Telecom: análises técnicas (contagem; ver o comentário em buscarTelecom) */}
      <BlocoVn titulo="Telecom — análises técnicas" extra={<Selo familia="neutro" ponto={false}>contagem</Selo>}>
        {erroTelecom && <Faixa tom="erro" acao={<Botao pequeno onClick={buscarTelecom}>Tentar de novo</Botao>}>Não foi possível ler as análises do Telecom ({erroTelecom}).</Faixa>}
        {!erroTelecom && !telecom && <div className="acn-fraco">Carregando…</div>}
        {telecom && (
          <Numeros itens={[
            { l: 'Pendentes',          v: telecom.pendentes,    sub: 'aguardando parecer do Telecom' },
            { l: 'Disputa vencida',    v: telecom.vencidas,     sub: 'pendentes com a data já passada', tom: telecom.vencidas ? 'ruim' : undefined },
            { l: 'Disputa em 7 dias',  v: telecom.proximas,     sub: 'pendentes com data próxima',      tom: telecom.proximas ? 'atencao' : undefined },
            { l: 'Concluídas (30 d)',  v: telecom.concluidas30, sub: 'pareceres dos últimos 30 dias' },
          ]} />
        )}
      </BlocoVn>

      <BlocoVn titulo="Lead times por setor">
        <div className="chart-wrap acn-relv-grafico">
          <canvas ref={canvasRef} role="img" aria-label="Gráfico do lead time realizado de cada setor, com a meta e a tolerância; os mesmos números estão na tabela KPIs por setor" />
        </div>
      </BlocoVn>
    </TelaVn>
  );
}
