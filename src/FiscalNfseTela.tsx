// As notas de serviço (NFS-e) dentro da aba "Notas de entrada" (08/12/2026): o que acabou de ser solto, a lista do que está guardado e a janela de cada nota.
// Só guarda e confere: não gera conta a pagar. Só aparece para o Fiscal e o Financeiro (decisão do Matheus: há nome e valor de pessoas que prestam serviço).
// Visual novo (etapa 21, 26/12/2026): Lista, com a nota ao lado, ou Tabela com a mesma ficha na janela.
import React, { useMemo, useState } from 'react';
import { mdiRefresh, mdiDownload } from '@mdi/js';
import { Botao, Faixa, Selo, Chips, type Familia } from './Interface';
import { baixarPlanilha } from './ExportarPlanilha';
import { formatarDocumento } from './ComprasFornecedores';
import { AcoesVn, BarraVn, BuscaVn, DadosVn, ParteVn, SeloVn, TituloVn } from './VisualNovo';
import { ItemVn, ListaDetalhe } from './VisualNovoLista';
import { AbaFis, AchadosFis, ChaveDeAcesso, JanelaFis, RECEBER, SobreFis, type MolduraFis, type Recebimento } from './FiscalPecasVn';
import { LinkDeArquivo } from './ArquivoPrivadoTela';
import { dinheiro, dataCurta, baixarTexto } from './FiscalEntradaComum';
import {
  filtrarServicos, resumoDosServicos, retidoDe, FILTRO_VAZIO_DO_SERVICO, NOMES_DAS_REGRAS_DO_SERVICO,
  type AchadoDoServico, type EmpresaDoServico, type FiltroDoServico, type LinhaDoServico, type ServicoDoLote,
} from './FiscalNfse';
import { lerXmlDoServico, type ArquivoDoServico, type ServicosGuardados, type ValoresGuardados } from './FiscalNfseDados';
import type { Database } from './banco/tipos.fiscal';

const LIMITE_NA_TELA = 200;
const resumir = (t: string, max = 90) => (t.length > max ? t.slice(0, max - 1) + '…' : t);

export type SituacaoDoLido = 'pronta' | 'completa' | 'ja_guardada' | 'barrada';
export type ServicoLido = { s: ServicoDoLote; achados: AchadoDoServico[]; situacao: SituacaoDoLido; empresa: string | null };
const ROTULO_DO_LIDO: Record<SituacaoDoLido, [Familia, string]> = { pronta: ['ok', 'Pronta'], completa: ['info', 'Completa a guardada'], ja_guardada: ['neutro', 'Já guardada'], barrada: ['erro', 'Barrada'] };

// ═══ O que foi solto e ainda não foi guardado ═══════════════════════════════════════════════
export function ServicosLidos({ linhas, verValores }: { linhas: ServicoLido[]; verValores: boolean }) {
  // o que pede atenção vem primeiro
  const peso = (l: ServicoLido) => (l.situacao === 'barrada' ? 0 : l.achados.length ? 1 : 2);
  const ordenadas = [...linhas].sort((a, b) => peso(a) - peso(b));
  return (
    <>
      <h3 className="acn-fis-tit">Notas de serviço lidas ({linhas.length})</h3>
      <div className="acn-rolagem">
        <table className="acn-tabela acn-densa">
          <thead><tr><th>Nota de serviço</th><th>Emissão</th><th>Quem prestou</th><th>Empresa</th>{verValores && <th>Valor</th>}<th>Situação</th><th>Conferência</th></tr></thead>
          <tbody>
            {ordenadas.slice(0, LIMITE_NA_TELA).map(l => {
              const n = l.s.nota;
              return (
                <tr key={l.s.chave}>
                  <td className="acn-fcad-num"><strong>{n.numero || '—'}</strong><div className="acn-fraco">{l.s.xml ? (l.s.hashes.length ? 'XML e PDF' : 'XML') : 'PDF'} · {n.arquivo}</div></td>
                  <td className="acn-fcad-num">{dataCurta(n.emissao)}</td>
                  <td>{n.prestNome || '—'}<div className="acn-fraco acn-fcad-num">{formatarDocumento(n.prestDoc)}</div></td>
                  <td>{l.empresa || '—'}</td>
                  {verValores && <td className="acn-fcad-num">{dinheiro(n.valorServico)}{n.valorLiquido != null && n.valorServico != null && n.valorLiquido !== n.valorServico && <div className="acn-fraco">líquido {dinheiro(n.valorLiquido)}</div>}</td>}
                  <td><Selo familia={ROTULO_DO_LIDO[l.situacao][0]} ponto={false}>{ROTULO_DO_LIDO[l.situacao][1]}</Selo>{l.s.cancelada && <div><Selo familia="erro" ponto={false}>Cancelada</Selo></div>}</td>
                  <td><AchadosFis lista={l.achados} nomes={NOMES_DAS_REGRAS_DO_SERVICO} /></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {linhas.length > LIMITE_NA_TELA && <Faixa tom="atencao">Mostrando as primeiras {LIMITE_NA_TELA} de {linhas.length} notas de serviço lidas; o botão Guardar leva todas.</Faixa>}
    </>
  );
}

// ═══ Uma nota guardada: a mesma ficha ao lado da lista e na janela da Tabela ═══════════════════
type NotaDoBanco = Database['public']['Tables']['fiscal_servicos']['Row'];
type PropsDoServico = { nota: NotaDoBanco; valores: ValoresGuardados | undefined; temXml: boolean; verValores: boolean; quadroDoPdf: React.ReactNode };

function useServico({ nota, valores, temXml, verValores, quadroDoPdf }: PropsDoServico) {
  const [erroXml, setErroXml] = useState('');
  const baixarXml = async () => {
    const r = await lerXmlDoServico(nota.chave);
    if (r.erro) { setErroXml(r.erro); return; }
    setErroXml(''); baixarTexto(`NFSe${nota.chave}.xml`, r.xml);
  };
  const retencoes = valores ? [['ISS', valores.ret_iss], ['IRRF', valores.ret_irrf], ['INSS', valores.ret_inss], ['PIS/COFINS/CSLL', valores.ret_sociais]].filter(([, v]) => Number(v) > 0) : [];
  const titulo = `Nota de serviço ${nota.numero} · ${nota.empresa}`;
  const selos = (<>
    <SeloVn tom={nota.cancelada ? 'ruim' : 'bom'}>{nota.cancelada ? 'Cancelada' : 'Válida'}</SeloVn>
    {nota.so_pdf && <SeloVn>Lida do PDF, sem o XML</SeloVn>}
  </>);
  const baixar = verValores && temXml ? <Botao icone={mdiDownload} onClick={baixarXml}>Baixar o XML</Botao> : null;
  const corpo = (<>
    {nota.cancelada && <Faixa tom="erro">Esta nota está cancelada: não pague.</Faixa>}
    {erroXml && <Faixa tom="erro">{erroXml}</Faixa>}
    <DadosVn dados={[
      { rotulo: 'Emissão', valor: dataCurta(nota.emissao_dia) },
      ...(verValores ? [
        { rotulo: 'Valor do serviço', valor: dinheiro(valores?.valor_servico) },
        { rotulo: 'Impostos retidos', valor: retidoDe(valores) > 0 ? `${dinheiro(retidoDe(valores))}${retencoes.length ? ` (${retencoes.map(([r, v]) => `${r} ${dinheiro(Number(v))}`).join(', ')})` : ''}` : 'nenhum' },
        { rotulo: 'Valor líquido a pagar', valor: dinheiro(valores?.valor_liquido) },
      ] : []),
    ]} />
    <dl className="acn-fcad-dados acn-pcp-caixa">
      <div><dt>Quem prestou</dt><dd>{nota.prestador_nome} ({formatarDocumento(nota.prestador_doc)}{nota.prestador_municipio ? ` · ${nota.prestador_municipio}` : ''})</dd></div>
      <div><dt>Regime</dt><dd>{nota.simples || '—'}</dd></div>
      <div><dt>Empresa que tomou</dt><dd>{nota.empresa}</dd></div>
      <div><dt>Competência</dt><dd>{dataCurta(nota.competencia)}</dd></div>
      <div><dt>Onde foi prestado</dt><dd>{nota.local_prestacao || '—'}{nota.codigo_servico ? ` · código ${nota.codigo_servico}` : ''}</dd></div>
      <div><dt>Veio do arquivo</dt><dd>{nota.arquivo || '—'}</dd></div>
    </dl>
    {verValores && valores?.descricao && <ParteVn titulo="Descrição do serviço"><p className="acn-fcad-dica">{valores.descricao}</p></ParteVn>}
    {verValores && valores?.informacoes && <ParteVn titulo="Informações complementares"><p className="acn-fcad-dica">{valores.informacoes}</p></ParteVn>}
    {quadroDoPdf}
    <ChaveDeAcesso chave={nota.chave} />
  </>);
  return { titulo, selos, baixar, corpo };
}

function ServicoAoLado(props: PropsDoServico) {
  const { titulo, selos, baixar, corpo } = useServico(props);
  return <><TituloVn selos={selos} sub={props.nota.prestador_nome || undefined}>{titulo}</TituloVn>{corpo}{baixar && <AcoesVn>{baixar}</AcoesVn>}</>;
}
function ServicoModal({ onClose, ...props }: PropsDoServico & { onClose: () => void }) {
  const { titulo, selos, baixar, corpo } = useServico(props);
  return <JanelaFis titulo={titulo} selos={selos} onClose={onClose} rodape={<>{baixar}<Botao onClick={onClose}>Fechar</Botao></>}>{corpo}</JanelaFis>;
}

// ═══ A lista das notas guardadas ════════════════════════════════════════════════════════════
export function ListaDeServicos({ moldura, recebimento, dados, carregando, empresasNossas, verValores, podeLancar, onAtualizar, pdfsPorChave, quadroDoPdf }: {
  moldura: MolduraFis; recebimento: Recebimento; dados: ServicosGuardados | null; carregando: boolean; empresasNossas: EmpresaDoServico[]; verValores: boolean; podeLancar: boolean; onAtualizar: () => void;
  pdfsPorChave: Map<string, ArquivoDoServico[]>; quadroDoPdf: (chave: string) => React.ReactNode;
}) {
  const [filtro, setFiltro] = useState<FiltroDoServico>(FILTRO_VAZIO_DO_SERVICO);
  const [aberta, setAberta] = useState<string | null>(null);         // a janela da Tabela
  const [escolhida, setEscolhida] = useState<string | null>(null);   // a nota ao lado da lista
  const set = (p: Partial<FiltroDoServico>) => setFiltro(f => ({ ...f, ...p }));
  const todas = useMemo(() => (dados?.notas || []) as NotaDoBanco[], [dados]);
  const veValores = verValores && !dados?.erros.valores;
  const empresas = useMemo(() => [...new Set(todas.map(n => n.empresa as string).filter(Boolean))].sort(), [todas]);
  const filtradas = useMemo(() => filtrarServicos(todas, filtro, dados?.valores || new Map()), [todas, filtro, dados]);
  const resumo = useMemo(() => resumoDosServicos(filtradas as unknown as LinhaDoServico[], veValores && dados ? dados.valores : null, empresasNossas, filtro.empresa), [filtradas, veValores, dados, empresasNossas, filtro.empresa]);
  const erros = dados ? Object.keys(dados.erros).map(k => ({ notas: 'as notas de serviço', valores: 'os valores', arquivos: 'os PDFs' } as Record<string, string>)[k] || k) : [];
  const vazio = !carregando && dados && !dados.erros.notas && todas.length === 0;
  const comXml = useMemo(() => new Set((dados?.arquivos || []).filter(a => a.tipo === 'xml').map(a => a.chave)), [dados]);
  const notaAberta = aberta ? todas.find(n => n.chave === aberta) : null;

  const exportar = async () => {
    await baixarPlanilha('Notas_de_servico', [{
      nome: 'Serviços', colunas: [{ rotulo: 'Número' }, { rotulo: 'Emissão', largura: 12 }, { rotulo: 'Competência', largura: 12 }, { rotulo: 'Empresa' }, { rotulo: 'Quem prestou', largura: 36 }, { rotulo: 'CPF/CNPJ', largura: 18 },
        { rotulo: 'Município', largura: 20 },
        ...(veValores ? [{ rotulo: 'Valor do serviço', formato: 'moeda' as const }, { rotulo: 'Retido', formato: 'moeda' as const }, { rotulo: 'Líquido', formato: 'moeda' as const }, { rotulo: 'Descrição', largura: 60 }, { rotulo: 'PDF' }] : []),
        { rotulo: 'Cancelada' }, { rotulo: 'Chave', largura: 54 }],
      linhas: filtradas.map(n => {
        const v = dados?.valores.get(n.chave);
        return [n.numero, dataCurta(n.emissao_dia), dataCurta(n.competencia), n.empresa, n.prestador_nome, formatarDocumento(n.prestador_doc), n.prestador_municipio || '',
          ...(veValores ? [v?.valor_servico ?? 0, retidoDe(v), v?.valor_liquido ?? 0, v?.descricao || '', pdfsPorChave.has(n.chave) ? 'sim' : 'não'] : []), n.cancelada ? 'sim' : 'não', n.chave];
      }),
    }]);
  };

  const { ver, troca, visoes, embutida } = moldura;
  const naLista = ver === 'lista' && !vazio;
  const propsDe = (n: NotaDoBanco): PropsDoServico => ({ nota: n, valores: dados?.valores.get(n.chave), temXml: comXml.has(n.chave), verValores: veValores, quadroDoPdf: quadroDoPdf(n.chave) });
  const semNotas = carregando ? 'Carregando…' : dados?.erros.notas ? 'Não foi possível ler.' : 'Nenhuma nota de serviço com esse filtro.';
  const numeros = <DadosVn dados={[
    { rotulo: 'Notas na lista', valor: <>{carregando && !dados ? '…' : resumo.notas}<small>{resumo.canceladas} cancelada(s){resumo.entreNos ? ` · ${resumo.entreNos} entre as nossas, fora da soma` : ''}</small></> },
    ...(verValores ? [
      { rotulo: 'Valor dos serviços', valor: <>{resumo.servico == null ? '—' : dinheiro(resumo.servico)}<small>{resumo.servico == null ? 'valores não lidos' : `sem as canceladas${resumo.semValor ? `; ${resumo.semValor} sem valor` : ''}`}</small></> },
      { rotulo: 'Impostos retidos', valor: <>{resumo.retido == null ? '—' : dinheiro(resumo.retido)}<small>descontados de quem prestou</small></> },
      { rotulo: 'Líquido', valor: <>{resumo.liquido == null ? '—' : dinheiro(resumo.liquido)}<small>o que se paga a quem prestou</small></> },
    ] : []),
  ]} />;
  const limite = filtradas.length > LIMITE_NA_TELA && <Faixa tom="atencao">Mostrando as primeiras {LIMITE_NA_TELA} de {filtradas.length} notas. Use a busca ou os filtros; a planilha leva todas.</Faixa>;
  const barra = vazio ? undefined : (
    <BarraVn direita={<>
      <Botao pequeno icone={mdiRefresh} onClick={onAtualizar} disabled={carregando}>Atualizar</Botao>
      <Botao pequeno icone={mdiDownload} onClick={exportar} disabled={carregando || !filtradas.length}>Baixar planilha</Botao>
      {!embutida && troca}
    </>}>
      <BuscaVn valor={filtro.busca} onChange={v => set({ busca: v })} aria-label="Buscar nota de serviço" dica="Quem prestou, número, CPF/CNPJ…" />
      <select className="acn-input acn-select-mini" value={filtro.empresa} onChange={e => set({ empresa: e.target.value })} aria-label="Empresa da nota de serviço"><option value="todas">Todas as empresas</option>{empresas.map(x => <option key={x}>{x}</option>)}</select>
      <span className="acn-fis-datas">
        <label>De <input className="acn-input" type="date" value={filtro.de} onChange={e => set({ de: e.target.value })} aria-label="Serviços emitidos a partir de" /></label>
        <label>até <input className="acn-input" type="date" value={filtro.ate} onChange={e => set({ ate: e.target.value })} aria-label="Serviços emitidos até" /></label>
      </span>
      <Chips rotulo="Situação do serviço" ativo={filtro.situacao} onChange={v => set({ situacao: v as FiltroDoServico['situacao'] })} itens={[
        { id: 'todas', rotulo: 'Todas' }, { id: 'validas', rotulo: 'Válidas' }, { id: 'canceladas', rotulo: 'Canceladas' }, ...(veValores ? [{ id: 'retencao', rotulo: 'Com retenção' }] : []),
      ]} />
      {naLista && dados && <p className="acn-fis-resumo">{resumo.notas} notas · {resumo.canceladas} cancelada(s){verValores && resumo.liquido != null && ` · líquido ${dinheiro(resumo.liquido)}`}</p>}
    </BarraVn>
  );
  const erroDaLeitura = erros.length > 0 && <Faixa tom="erro" acao={<Botao pequeno onClick={onAtualizar}>Tentar de novo</Botao>}>Não foi possível ler {erros.join('; ')}. {dados?.erros.notas ? 'A lista está incompleta e os números abaixo estão errados.' : 'Os números que dependem disso aparecem como "—".'}</Faixa>;

  return (
    <AbaFis className="acn-fis-entrada" visoes={visoes} embutida={embutida} rola={!naLista} aberta={!!escolhida} barra={naLista ? barra : undefined} faixas={<>{ver === 'lista' && recebimento.avisos}{naLista && erroDaLeitura}</>}>
      {naLista ? (
        <ListaDetalhe<NotaDoBanco | typeof RECEBER> itens={[...(recebimento.tem ? [RECEBER] as const : []), ...filtradas.slice(0, LIMITE_NA_TELA)]} chave={n => (n === RECEBER ? n : n.chave)} escolhido={escolhida} onEscolher={setEscolhida} rotulo="lista de notas de serviço"
          linha={n => { if (n === RECEBER) return recebimento.linha; const nota = n, v = dados?.valores.get(nota.chave), retido = retidoDe(v); return (
            <ItemVn codigo={<>{nota.numero} · {nota.empresa}</>} selo={<SeloVn tom={nota.cancelada ? 'ruim' : 'bom'}>{nota.cancelada ? 'Cancelada' : 'Válida'}</SeloVn>} titulo={nota.prestador_nome}
              sub={[dataCurta(nota.emissao_dia), verValores ? (dados?.erros.valores ? '—' : dinheiro(v?.valor_servico)) : '', verValores && retido > 0 ? `líquido ${dinheiro(v?.valor_liquido)}` : '', verValores && v?.descricao ? resumir(v.descricao) : ''].filter(Boolean).join(' · ')} />
          ); }}
          detalhe={visto => { if (visto === RECEBER) return recebimento.corpo; return <ServicoAoLado {...propsDe(todas.find(n => n.chave === visto.chave) ?? visto)} />; }}
          aviso={!filtradas.length ? <div className="acn-empty">{semNotas}</div> : limite}
          semEscolha={<div className="acn-fis-conjunto">{recebimento.corpo}{numeros}</div>}
          ferramentas={<SobreFis>{recebimento.ajuda}{numeros}</SobreFis>} avisoFora={dados?.erros.notas ? null : undefined} />
      ) : (<>
        {recebimento.corpo}
        <h3 className="acn-fis-tit">Notas de serviço guardadas</h3>
        {erroDaLeitura}
        {vazio ? (
          <div className="acn-fcad-guardar"><div><strong>Nenhuma nota de serviço guardada ainda.</strong><p className="acn-fcad-dica">{podeLancar ? 'Solte os PDFs (ou os XMLs) das notas de serviço na área acima e clique em "Guardar": as notas aparecem aqui.' : 'Quem é do Fiscal ou do Financeiro e vê valores carrega as notas.'}</p></div></div>
        ) : (<>
          {numeros}
          <div className="acn-fis-junto">{barra}</div>
          {limite}
          <div className="acn-rolagem">
            <table className="acn-tabela acn-densa">
              <thead><tr><th>Nota de serviço</th><th>Emissão</th><th>Quem prestou</th>{verValores && <th>Serviço</th>}<th>Empresa</th>{verValores && <th>Valor</th>}<th>Situação</th><th>Ações</th></tr></thead>
              <tbody>
                {filtradas.slice(0, LIMITE_NA_TELA).map(n => {
                  const v = dados?.valores.get(n.chave);
                  const retido = retidoDe(v);
                  const pdf = pdfsPorChave.get(n.chave)?.[0];
                  return (
                    <tr key={n.chave}>
                      <td className="acn-fcad-num"><strong>{n.numero}</strong></td>
                      <td className="acn-fcad-num">{dataCurta(n.emissao_dia)}</td>
                      <td>{n.prestador_nome}<div className="acn-fraco acn-fcad-num">{formatarDocumento(n.prestador_doc)}</div></td>
                      {verValores && <td>{v?.descricao ? resumir(v.descricao) : '—'}</td>}
                      <td>{n.empresa}</td>
                      {verValores && <td className="acn-fcad-num">{dados?.erros.valores ? '—' : dinheiro(v?.valor_servico)}{retido > 0 && <div className="acn-fraco">líquido {dinheiro(v?.valor_liquido)}</div>}</td>}
                      <td><Selo familia={n.cancelada ? 'erro' : 'ok'} ponto={false}>{n.cancelada ? 'Cancelada' : 'Válida'}</Selo></td>
                      <td><div className="acn-fcad-acoes"><Botao pequeno onClick={() => setAberta(n.chave)}>Abrir</Botao>{pdf?.arquivo && <LinkDeArquivo valor={pdf.arquivo} semBaixar>PDF</LinkDeArquivo>}</div></td>
                    </tr>
                  );
                })}
                {!filtradas.length && !carregando && <tr><td colSpan={verValores ? 8 : 6} className="acn-centro acn-fraco">{semNotas}</td></tr>}
              </tbody>
            </table>
          </div>
        </>)}
      </>)}
      {notaAberta && <ServicoModal {...propsDe(notaAberta)} onClose={() => setAberta(null)} />}
    </AbaFis>
  );
}
