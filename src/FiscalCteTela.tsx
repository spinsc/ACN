// Os fretes (CT-e) dentro da aba "Notas de entrada" (08/12/2026): o que acabou de ser solto (antes de guardar), a lista do que já está guardado e a janela de cada frete.
// Guarda e confere; o conhecimento pago por nós se liga a um frete da Logística para comparar com o cotado (25/12/2026; FreteCte.ts).
// Visual novo (etapa 21, 26/12/2026): Lista, com o frete ao lado, ou Tabela com a mesma ficha na janela.
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { mdiRefresh, mdiDownload } from '@mdi/js';
import { Botao, Faixa, Selo } from './Interface';
import { baixarPlanilha } from './ExportarPlanilha';
import { formatarDocumento } from './ComprasFornecedores';
import { AcoesVn, BarraVn, BuscaVn, DadosVn, ParteVn, SeloVn, TituloVn } from './VisualNovo';
import { ItemVn, ListaDetalhe } from './VisualNovoLista';
import { AbaFis, AchadosFis, ChaveDeAcesso, JanelaFis, RECEBER, SobreFis, type MolduraFis, type Recebimento } from './FiscalPecasVn';
import { canceladas as chavesCanceladas } from './FiscalArquivo';
import { filtrarCtes, resumoDosCtes, notaDaChave, FILTRO_VAZIO_DO_CTE, NOMES_DAS_REGRAS_DO_CTE, type AchadoDoCte, type CteLido, type FiltroDoCte, type LinhaDoCte } from './FiscalCte';
import { lerXmlDaEntrada } from './FiscalEntradaDados';
import type { CteDoBanco, EventoDoCte, FretesGuardados, ValoresDoCte } from './FiscalCteDados';
import type { PdfGuardado } from './FiscalPdfDados';
import { LinkDeArquivo } from './ArquivoPrivadoTela';
import { CelulaDoFrete, JanelaDeLigarFrete, QuadroDoFrete, SeloDoFreteNaLista } from './FreteCteTela';
import { lerLigacoesDeFrete, type LidoDoFrete } from './FreteCteDados';
import type { CteParaFrete } from './FreteCte';
import { dinheiro, dataCurta, baixarTexto } from './FiscalEntradaComum';
import type { Livre } from './LivreTipos';

const LIMITE_NA_TELA = 200;
const PAPEL: Record<string, string> = { remetente: 'remetente', expedidor: 'expedidor', recebedor: 'recebedor', destinatario: 'destinatário', outro: 'outro' };
const numero = (v: unknown) => (v == null ? null : Number(v));

export type FreteLido = { c: CteLido & { xml: string }; achados: AchadoDoCte[]; barrado: boolean; jaGuardado: boolean; empresa: string | null };

// ═══ O que foi solto e ainda não foi guardado ═══════════════════════════════════════════════
export function FretesLidos({ linhas, verValores }: { linhas: FreteLido[]; verValores: boolean }) {
  return (
    <>
      <h3 className="acn-fis-tit">Fretes (CT-e) lidos ({linhas.length})</h3>
      <div className="acn-rolagem">
        <table className="acn-tabela acn-densa">
          <thead><tr><th>Frete</th><th>Emissão</th><th>Transportadora</th><th>Empresa</th>{verValores && <th>Valor</th>}<th>Situação</th><th>Conferência</th></tr></thead>
          <tbody>
            {linhas.slice(0, LIMITE_NA_TELA).map(l => (
              <tr key={l.c.chave || l.c.arquivo}>
                <td className="acn-fcad-num"><strong>{l.c.numero || '—'}</strong><div className="acn-fraco">{l.c.arquivo}</div></td>
                <td className="acn-fcad-num">{dataCurta(l.c.emissao)}</td>
                <td>{l.c.emitNome || '—'}<div className="acn-fraco acn-fcad-num">{formatarDocumento(l.c.emitCnpj)}</div></td>
                <td>{l.empresa || '—'}</td>
                {verValores && <td className="acn-fcad-num">{dinheiro(l.c.valorPrestacao)}</td>}
                <td>{l.barrado ? <Selo familia="erro" ponto={false}>Barrado</Selo> : l.jaGuardado ? <Selo familia="neutro" ponto={false}>Já guardado</Selo> : <Selo familia="ok" ponto={false}>Pronto</Selo>}</td>
                <td><AchadosFis lista={l.achados} nomes={NOMES_DAS_REGRAS_DO_CTE} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {linhas.length > LIMITE_NA_TELA && <Faixa tom="atencao">Mostrando os primeiros {LIMITE_NA_TELA} de {linhas.length} fretes lidos; o botão Guardar leva todos.</Faixa>}
    </>
  );
}

// ═══ Um frete guardado: a mesma ficha ao lado da lista e na janela da Tabela ═══════════════════
type PropsDoFrete = { quadroDoFrete: React.ReactNode; cte: CteDoBanco; valores: ValoresDoCte | undefined; eventos: EventoDoCte[]; cancelado: boolean; notas: Map<string, Livre>; verValores: boolean; quadroDoPdf: React.ReactNode };

function useFrete({ cte, valores, eventos, cancelado, notas, verValores, quadroDoPdf, quadroDoFrete }: PropsDoFrete) {
  const [erroXml, setErroXml] = useState('');
  const baixarXml = async () => {
    const r = await lerXmlDaEntrada(cte.chave);
    if (r.erro) { setErroXml(r.erro); return; }
    setErroXml(''); baixarTexto(`CTe${cte.chave}.xml`, r.xml);
  };
  const chaves: string[] = cte.nfe_chaves || [];
  const situacao = cancelado ? 'Cancelado' : cte.so_pdf ? 'Só PDF, sem XML' : cte.autorizada ? 'Válido' : 'Sem protocolo';
  const selos = (<>
    <SeloVn tom={cancelado ? 'neutro' : cte.autorizada ? 'bom' : 'atencao'}>{situacao}</SeloVn>
    <SeloVn tom={cte.pago_por_nos ? 'info' : 'neutro'}>{cte.pago_por_nos ? 'Pago por nós' : 'Pago pelo outro lado'}</SeloVn>
  </>);
  const titulo = `Frete ${cte.numero} · série ${cte.serie ?? '—'} · ${cte.empresa}`;
  const baixar = verValores && !cte.so_pdf ? <Botao icone={mdiDownload} onClick={baixarXml}>Baixar o XML</Botao> : null;
  const corpo = (<>
    {erroXml && <Faixa tom="erro">{erroXml}</Faixa>}
    <DadosVn dados={[
      { rotulo: 'Emissão', valor: dataCurta(cte.emissao_dia) },
      ...(verValores ? [{ rotulo: 'Valor do frete', valor: dinheiro(numero(valores?.valor_prestacao)) }] : []),
      { rotulo: 'Trajeto', valor: <>{cte.origem || '—'} → {cte.destino || '—'}</> },
      { rotulo: 'Quem paga', valor: <>{cte.tomador_nome || '—'}{cte.tomador_papel ? ` (${PAPEL[cte.tomador_papel] || cte.tomador_papel})` : ''}</> },
    ]} />
    <dl className="acn-fcad-dados acn-pcp-caixa">
      <div><dt>Transportadora</dt><dd>{cte.emitente_nome || '—'} ({formatarDocumento(cte.emitente_cnpj)}{cte.emitente_uf ? ` · ${cte.emitente_uf}` : ''})</dd></div>
      <div><dt>Remetente</dt><dd>{cte.remetente_nome || '—'}</dd></div>
      <div><dt>Destinatário</dt><dd>{cte.destinatario_nome || '—'}</dd></div>
      <div><dt>Natureza da operação</dt><dd>{cte.natureza || '—'}{cte.cfop ? ` · CFOP ${cte.cfop}` : ''}</dd></div>
      {verValores && <div><dt>ICMS do frete</dt><dd>{dinheiro(numero(valores?.valor_icms))}</dd></div>}
      {verValores && <div><dt>Valor da carga</dt><dd>{dinheiro(numero(valores?.valor_carga))}</dd></div>}
      <div><dt>Veio do arquivo</dt><dd>{cte.arquivo || '—'}</dd></div>
    </dl>
    {quadroDoFrete}
    <ParteVn titulo={`Notas que este frete transportou (${chaves.length})`}><div className="acn-fcad-resultado">
      {!chaves.length && <p className="acn-fcad-dica">O conhecimento não cita nenhuma nota fiscal.</p>}
      {chaves.map(k => {
        const n = notas.get(k);
        return <div key={k} className="acn-fcad-achado"><Selo familia={n ? 'ok' : 'neutro'} ponto={false}>NF {notaDaChave(k).numero}</Selo><span>{n ? `${n.emitente_nome || 'nota de entrada guardada'} · ${dataCurta(n.emissao_dia)}` : `emitente ${formatarDocumento(notaDaChave(k).cnpj)}: não está nas notas de entrada guardadas`}</span></div>;
      })}
    </div></ParteVn>
    {quadroDoPdf}
    <ChaveDeAcesso chave={cte.chave} />
    {cte.observacao && <ParteVn titulo="Observações do conhecimento"><p className="acn-fcad-dica">{cte.observacao}</p></ParteVn>}
    {Array.isArray(cte.regras) && cte.regras.length > 0 && (
      <ParteVn titulo="O que a conferência achou ao guardar"><div className="acn-fcad-resultado">
        {cte.regras.map((r: string) => <div key={r} className="acn-fcad-achado acn-fcad-achado-a"><Selo familia="atencao" ponto={false}>{r}</Selo><span>{NOMES_DAS_REGRAS_DO_CTE[r] || r}</span></div>)}
      </div></ParteVn>
    )}
    {eventos.length > 0 && (
      <ParteVn titulo="Eventos"><div className="acn-fcad-resultado">
        {eventos.map((e, i) => <div key={i} className="acn-fcad-achado"><Selo familia="neutro" ponto={false}>{e.tp_evento === '110111' ? 'Cancelamento' : e.tp_evento === '110110' ? 'Carta de correção' : e.tp_evento}</Selo><span>{dataCurta(e.data_dia)}{e.texto ? ` — ${e.texto}` : ''}</span></div>)}
      </div></ParteVn>
    )}
  </>);
  return { titulo, selos, baixar, corpo };
}

function FreteAoLado(props: PropsDoFrete) {
  const { titulo, selos, baixar, corpo } = useFrete(props);
  return <><TituloVn selos={selos} sub={props.cte.emitente_nome || undefined}>{titulo}</TituloVn>{corpo}{baixar && <AcoesVn>{baixar}</AcoesVn>}</>;
}
function FreteModal({ onClose, ...props }: PropsDoFrete & { onClose: () => void }) {
  const { titulo, selos, baixar, corpo } = useFrete(props);
  return <JanelaFis titulo={titulo} selos={selos} onClose={onClose} rodape={<>{baixar}<Botao onClick={onClose}>Fechar</Botao></>}>{corpo}</JanelaFis>;
}

// ═══ A lista dos fretes guardados ═══════════════════════════════════════════════════════════
export function ListaDeFretes({ moldura, recebimento, dados, carregando, notasGuardadas, verValores, podeLancar, onAtualizar, pdfsPorChave, quadroDoPdf }: {
  moldura: MolduraFis; recebimento: Recebimento;
  dados: FretesGuardados | null; carregando: boolean; notasGuardadas: Livre[]; verValores: boolean; podeLancar: boolean; onAtualizar: () => void; pdfsPorChave: Map<string, PdfGuardado[]>; quadroDoPdf: (chave: string) => React.ReactNode;
}) {
  const [filtro, setFiltro] = useState<FiltroDoCte>(FILTRO_VAZIO_DO_CTE);
  const [aberto, setAberto] = useState<CteDoBanco | null>(null);
  const [leitura, setLeitura] = useState<LidoDoFrete | null>(null);
  const [escolhido, setEscolhido] = useState<string | null>(null);   // o frete ao lado da lista
  const [ligando, setLigando] = useState<CteDoBanco | null>(null);
  const lerLigacoes = useCallback(async () => { setLeitura(await lerLigacoesDeFrete()); }, []);
  useEffect(() => { void lerLigacoes(); }, [lerLigacoes, dados]);
  const set = (p: Partial<FiltroDoCte>) => setFiltro(f => ({ ...f, ...p }));
  const todos = useMemo(() => dados?.ctes || [], [dados]);
  const canceladas = useMemo(() => chavesCanceladas((dados?.eventos || []) as { chave: string; tp_evento: string; cstat?: string | null }[]), [dados]);
  const notas = useMemo(() => new Map(notasGuardadas.map(n => [n.chave as string, n])), [notasGuardadas]);
  const empresas = useMemo(() => [...new Set(todos.map(c => c.empresa as string).filter(Boolean))].sort(), [todos]);
  const filtrados = useMemo(() => filtrarCtes(todos as unknown as LinhaDoCte[], filtro) as unknown as CteDoBanco[], [todos, filtro]);
  const veValores = verValores && !dados?.erros.valores;
  const resumo = useMemo(() => resumoDosCtes(filtrados as unknown as LinhaDoCte[], canceladas, veValores && dados ? new Map([...dados.valores].map(([k, v]) => [k, numero(v.valor_prestacao)])) : null), [filtrados, canceladas, veValores, dados]);
  const erros = dados ? Object.keys(dados.erros).map(k => ({ ctes: 'os fretes', eventos: 'os cancelamentos', valores: 'os valores' } as Record<string, string>)[k] || k) : [];
  const vazio = !carregando && dados && !dados.erros.ctes && todos.length === 0;
  const notasDe = (c: CteDoBanco): string => (c.nfe_chaves || []).map((k: string) => notaDaChave(k).numero).join(', ');
  const paraFrete = useCallback((c: CteDoBanco): CteParaFrete => ({
    chave: c.chave, numero: Number(c.numero), emissao_dia: c.emissao_dia ?? null, emitente_nome: c.emitente_nome ?? null, destino: c.destino ?? null,
    valor_receber: numero(dados?.valores.get(c.chave)?.valor_receber), valor_prestacao: numero(dados?.valores.get(c.chave)?.valor_prestacao),
  }), [dados]);
  const ctesParaFrete = useMemo(() => todos.map(paraFrete), [todos, paraFrete]);
  const semFrete = useMemo(() => {
    const ligadas = new Set((leitura?.lido?.ligacoes || []).map(l => l.chave));
    return leitura?.lido ? todos.filter(c => c.pago_por_nos && !canceladas.has(c.chave) && !ligadas.has(c.chave)).length : null;
  }, [leitura, todos, canceladas]);

  const exportar = async () => {
    await baixarPlanilha('Fretes_recebidos', [{
      nome: 'Fretes', colunas: [{ rotulo: 'Número' }, { rotulo: 'Emissão', largura: 12 }, { rotulo: 'Empresa' }, { rotulo: 'Transportadora', largura: 34 }, { rotulo: 'CNPJ', largura: 18 }, { rotulo: 'Pago por nós' },
        { rotulo: 'Remetente', largura: 30 }, { rotulo: 'Destinatário', largura: 30 }, { rotulo: 'Origem', largura: 18 }, { rotulo: 'Destino', largura: 18 }, { rotulo: 'Notas transportadas', largura: 20 },
        ...(veValores ? [{ rotulo: 'Valor do frete', formato: 'moeda' as const }, { rotulo: 'ICMS', formato: 'moeda' as const }] : []), { rotulo: 'Cancelado' }, { rotulo: 'Chave', largura: 46 }],
      linhas: filtrados.map(c => [c.numero, dataCurta(c.emissao_dia), c.empresa, c.emitente_nome || '', formatarDocumento(c.emitente_cnpj), c.pago_por_nos ? 'sim' : 'não', c.remetente_nome || '', c.destinatario_nome || '', c.origem || '', c.destino || '', notasDe(c),
        ...(veValores ? [numero(dados?.valores.get(c.chave)?.valor_prestacao) ?? 0, numero(dados?.valores.get(c.chave)?.valor_icms) ?? 0] : []), canceladas.has(c.chave) ? 'sim' : 'não', c.chave]),
    }]);
  };

  const { ver, troca, visoes, embutida } = moldura;
  const naLista = ver === 'lista' && !vazio;
  const situacaoDe = (c: CteDoBanco) => (canceladas.has(c.chave) ? 'Cancelado' : c.so_pdf ? 'Só PDF' : c.autorizada ? 'Válido' : 'Sem protocolo');
  const valorDe = (c: CteDoBanco) => (dados?.erros.valores ? '—' : dinheiro(numero(dados?.valores.get(c.chave)?.valor_prestacao)));
  const propsDe = (c: CteDoBanco): PropsDoFrete => ({
    cte: c, valores: dados?.valores.get(c.chave), eventos: (dados?.eventos || []).filter(e => e.chave === c.chave), cancelado: canceladas.has(c.chave), notas, verValores: veValores, quadroDoPdf: quadroDoPdf(c.chave),
    quadroDoFrete: <QuadroDoFrete cte={paraFrete(c)} todos={ctesParaFrete} canceladas={canceladas} leitura={leitura} pagoPorNos={!!c.pago_por_nos} verValores={veValores} onLigar={() => setLigando(c)} onMudou={() => void lerLigacoes()} />,
  });
  const semFretes = carregando ? 'Carregando…' : dados?.erros.ctes ? 'Não foi possível ler.' : 'Nenhum frete com esse filtro.';
  const numeros = <DadosVn dados={[
    { rotulo: 'Fretes na lista', valor: <>{carregando && !dados ? '…' : resumo.fretes}<small>{resumo.cancelados} cancelado(s)</small></> },
    { rotulo: 'Pagos por nós', valor: <>{resumo.nossos}<small>sem os cancelados</small></> },
    { rotulo: 'Sem frete ligado', tom: semFrete ? 'atencao' : undefined, valor: <>{semFrete ?? '—'}<small>pagos por nós sem frete da Logística</small></> },
    ...(verValores ? [{ rotulo: 'Valor pago por nós', valor: <>{resumo.total == null ? '—' : dinheiro(resumo.total)}<small>{resumo.total == null ? 'valores não lidos' : resumo.semValor ? `${resumo.semValor} sem valor` : 'sem os cancelados'}</small></> }] : []),
  ]} />;
  const limite = filtrados.length > LIMITE_NA_TELA && <Faixa tom="atencao">Mostrando os primeiros {LIMITE_NA_TELA} de {filtrados.length} fretes. Use a busca ou os filtros; a planilha leva todos.</Faixa>;
  const barra = vazio ? undefined : (
    <BarraVn direita={<>
      <Botao pequeno icone={mdiRefresh} onClick={onAtualizar} disabled={carregando}>Atualizar</Botao>
      <Botao pequeno icone={mdiDownload} onClick={exportar} disabled={carregando || !filtrados.length}>Baixar planilha</Botao>
      {!embutida && troca}
    </>}>
      <BuscaVn valor={filtro.busca} onChange={v => set({ busca: v })} aria-label="Buscar frete" dica="Transportadora, número, nº da nota…" />
      <select className="acn-input acn-select-mini" value={filtro.empresa} onChange={e => set({ empresa: e.target.value })} aria-label="Empresa do frete"><option value="todas">Todas as empresas</option>{empresas.map(x => <option key={x}>{x}</option>)}</select>
      <select className="acn-input acn-select-mini" value={filtro.pagador} onChange={e => set({ pagador: e.target.value as FiltroDoCte['pagador'] })} aria-label="Quem paga"><option value="todos">Quem quer que pague</option><option value="nos">Pagos por nós</option><option value="outros">Pagos pelo outro lado</option></select>
      {naLista && dados && <p className="acn-fis-resumo">{resumo.fretes} fretes · {resumo.nossos} pagos por nós · {semFrete ?? '—'} sem frete ligado{verValores && resumo.total != null && ` · ${dinheiro(resumo.total)}`}</p>}
    </BarraVn>
  );
  const erroDaLeitura = erros.length > 0 && <Faixa tom="erro" acao={<Botao pequeno onClick={onAtualizar}>Tentar de novo</Botao>}>Não foi possível ler {erros.join('; ')}. {dados?.erros.ctes ? 'A lista está incompleta e os números abaixo estão errados.' : 'Os números que dependem disso aparecem como "—".'}</Faixa>;

  return (
    <AbaFis className="acn-fis-entrada" visoes={visoes} embutida={embutida} rola={!naLista} aberta={!!escolhido} barra={naLista ? barra : undefined} faixas={<>{ver === 'lista' && recebimento.avisos}{naLista && erroDaLeitura}</>}>
      {naLista ? (
        <ListaDetalhe<CteDoBanco | typeof RECEBER> itens={[...(recebimento.tem ? [RECEBER] as const : []), ...filtrados.slice(0, LIMITE_NA_TELA)]} chave={c => (c === RECEBER ? c : c.chave)} escolhido={escolhido} onEscolher={setEscolhido} rotulo="lista de fretes"
          linha={c => (c === RECEBER ? recebimento.linha : (
            <ItemVn codigo={<>CT-e {c.numero} · {c.empresa}</>} selo={<SeloVn tom={canceladas.has(c.chave) ? 'neutro' : c.autorizada ? 'bom' : 'atencao'}>{situacaoDe(c)}</SeloVn>} titulo={c.emitente_nome || '—'}
              sub={[dataCurta(c.emissao_dia), `${c.origem || '—'} → ${c.destino || '—'}`, verValores ? valorDe(c) : '', c.pago_por_nos ? 'pago por nós' : 'pago pelo outro lado', notasDe(c) && `NF ${notasDe(c)}`].filter(Boolean).join(' · ')}
              extra={<span className="acn-fis-selos"><SeloDoFreteNaLista cte={paraFrete(c)} todos={ctesParaFrete} canceladas={canceladas} leitura={leitura} pagoPorNos={!!c.pago_por_nos} verValores={veValores} /></span>} />
          ))}
          detalhe={visto => { if (visto === RECEBER) return recebimento.corpo; return <FreteAoLado {...propsDe(todos.find(c => c.chave === visto.chave) ?? visto)} />; }}
          aviso={!filtrados.length ? <div className="acn-empty">{semFretes}</div> : limite}
          semEscolha={<div className="acn-fis-conjunto">{recebimento.corpo}{numeros}</div>}
          ferramentas={<SobreFis>{recebimento.ajuda}{numeros}</SobreFis>} avisoFora={dados?.erros.ctes ? null : undefined} />
      ) : (<>
        {recebimento.corpo}
        <h3 className="acn-fis-tit">Fretes guardados</h3>
        {erroDaLeitura}
        {vazio ? (
          <div className="acn-fcad-guardar"><div><strong>Nenhum frete guardado ainda.</strong><p className="acn-fcad-dica">{podeLancar ? 'Solte os XMLs dos conhecimentos de frete (CT-e) na área acima e clique em "Guardar": os fretes aparecem aqui.' : 'Quem tem a aba Fiscal, Financeiro ou Compras carrega os XMLs.'}</p></div></div>
        ) : (<>
          {numeros}
          <div className="acn-fis-junto">{barra}</div>
          {limite}
          <div className="acn-rolagem">
            <table className="acn-tabela acn-densa">
              <thead><tr><th>Frete</th><th>Emissão</th><th>Transportadora</th><th>Trajeto</th><th>Empresa</th>{verValores && <th>Valor</th>}<th>Situação</th><th>Frete da Logística</th><th>Ações</th></tr></thead>
              <tbody>
                {filtrados.slice(0, LIMITE_NA_TELA).map(c => (
                  <tr key={c.chave}>
                    <td className="acn-fcad-num"><strong>{c.numero}</strong>{(c.nfe_chaves || []).length > 0 && <div className="acn-fraco">NF {notasDe(c)}</div>}</td>
                    <td className="acn-fcad-num">{dataCurta(c.emissao_dia)}</td>
                    <td>{c.emitente_nome || '—'}<div className="acn-fraco acn-fcad-num">{formatarDocumento(c.emitente_cnpj)}</div></td>
                    <td>{c.origem || '—'} → {c.destino || '—'}</td>
                    <td>{c.empresa}<div className="acn-fraco">{c.pago_por_nos ? 'pago por nós' : 'pago pelo outro lado'}</div></td>
                    {verValores && <td className="acn-fcad-num">{valorDe(c)}</td>}
                    <td><Selo familia={canceladas.has(c.chave) ? 'neutro' : c.autorizada ? 'ok' : 'atencao'} ponto={false}>{situacaoDe(c)}</Selo></td>
                    <td><CelulaDoFrete cte={paraFrete(c)} todos={ctesParaFrete} canceladas={canceladas} leitura={leitura} pagoPorNos={!!c.pago_por_nos} verValores={veValores} onLigar={() => setLigando(c)} /></td>
                    <td><div className="acn-fcad-acoes"><Botao pequeno onClick={() => setAberto(c)}>Abrir</Botao>{pdfsPorChave.get(c.chave)?.[0] && <LinkDeArquivo valor={pdfsPorChave.get(c.chave)![0].arquivo} semBaixar>PDF</LinkDeArquivo>}</div></td>
                  </tr>
                ))}
                {!filtrados.length && !carregando && <tr><td colSpan={verValores ? 9 : 8} className="acn-centro acn-fraco">{semFretes}</td></tr>}
              </tbody>
            </table>
          </div>
        </>)}
      </>)}
      {ligando && leitura?.lido && <JanelaDeLigarFrete cte={paraFrete(ligando)} leitura={leitura} onClose={() => setLigando(null)} onLigou={() => { setLigando(null); void lerLigacoes(); }} />}
      {aberto && !ligando && <FreteModal {...propsDe(aberto)} onClose={() => setAberto(null)} />}
    </AbaFis>
  );
}
