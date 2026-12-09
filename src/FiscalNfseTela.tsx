// As notas de serviço (NFS-e) dentro da aba "Notas de entrada" (08/12/2026): o que acabou de ser solto, a lista do que está guardado e a janela de cada nota.
// Só guarda e confere: não gera conta a pagar. Só aparece para o Fiscal e o Financeiro (decisão do Matheus: há nome e valor de pessoas que prestam serviço).
import { useMemo, useState } from 'react';
import { mdiMagnify, mdiRefresh, mdiDownload, mdiContentCopy } from '@mdi/js';
import Icone from './Icone';
import { Botao, Faixa, Selo, Chips, type Familia } from './Interface';
import { baixarPlanilha } from './ExportarPlanilha';
import { copiarTexto } from './CopiarTexto';
import { mostrarAviso } from './Feedback';
import { formatarDocumento } from './ComprasFornecedores';
import { Janela } from './FiscalCadastrosTela';
import { LinkDeArquivo } from './ArquivoPrivadoTela';
import { dinheiro, dataCurta, baixarTexto } from './FiscalEntradaComum';
import {
  filtrarServicos, resumoDosServicos, retidoDe, FILTRO_VAZIO_DO_SERVICO, NOMES_DAS_REGRAS_DO_SERVICO,
  type AchadoDoServico, type EmpresaDoServico, type FiltroDoServico, type LinhaDoServico, type ServicoDoLote,
} from './FiscalNfse';
import { lerXmlDoServico, type ArquivoDoServico, type ServicosGuardados, type ValoresGuardados } from './FiscalNfseDados';
import type { Livre } from './LivreTipos';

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
      <h3 className="acn-fcad-secao-tit">Notas de serviço lidas ({linhas.length})</h3>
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
                  <td>
                    {!l.achados.length ? <Selo familia="ok" ponto={false}>Nenhum achado</Selo> : (
                      <div className="acn-fcad-resultado">
                        {l.achados.map((a, i) => (
                          <div key={i} className={'acn-fcad-achado ' + (a.nivel === 'bloqueia' ? 'acn-fcad-achado-b' : 'acn-fcad-achado-a')}>
                            <Selo familia={a.nivel === 'bloqueia' ? 'erro' : 'atencao'} ponto={false}>{a.nivel === 'bloqueia' ? 'Bloqueia' : 'Alerta'}</Selo>
                            <span><strong>{NOMES_DAS_REGRAS_DO_SERVICO[a.regra] || a.regra}.</strong> {a.texto}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </td>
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

// ═══ A janela de uma nota guardada ══════════════════════════════════════════════════════════
function ServicoModal({ nota, valores, temXml, verValores, quadroDoPdf, onClose }: { nota: Livre; valores: ValoresGuardados | undefined; temXml: boolean; verValores: boolean; quadroDoPdf: React.ReactNode; onClose: () => void }) {
  const [erroXml, setErroXml] = useState('');
  const baixar = async () => {
    const r = await lerXmlDoServico(nota.chave);
    if (r.erro) { setErroXml(r.erro); return; }
    setErroXml(''); baixarTexto(`NFSe${nota.chave}.xml`, r.xml);
  };
  const copiar = async () => { const ok = await copiarTexto(nota.chave); mostrarAviso(ok ? 'Chave copiada.' : 'Não foi possível copiar: selecione a chave e copie à mão.', ok ? 'ok' : 'erro'); };
  const retencoes = valores ? [['ISS', valores.ret_iss], ['IRRF', valores.ret_irrf], ['INSS', valores.ret_inss], ['PIS/COFINS/CSLL', valores.ret_sociais]].filter(([, v]) => Number(v) > 0) : [];
  return (
    <Janela titulo={`Nota de serviço ${nota.numero} · ${nota.empresa}`} onClose={onClose}
      rodape={<>{verValores && temXml && <Botao icone={mdiDownload} onClick={baixar}>Baixar o XML</Botao>}<Botao onClick={onClose}>Fechar</Botao></>}>
      <div className="acn-fcad-secao-tit">
        <Selo familia={nota.cancelada ? 'erro' : 'ok'} ponto={false}>{nota.cancelada ? 'Cancelada' : 'Válida'}</Selo>
        {nota.so_pdf && <Selo familia="neutro" ponto={false}>Lida do PDF, sem o XML</Selo>}
      </div>
      {nota.cancelada && <Faixa tom="erro">Esta nota está cancelada: não pague.</Faixa>}
      {erroXml && <Faixa tom="erro">{erroXml}</Faixa>}
      <dl className="acn-fcad-dados">
        <div><dt>Emissão</dt><dd>{dataCurta(nota.emissao_dia)}</dd></div>
        <div><dt>Competência</dt><dd>{dataCurta(nota.competencia)}</dd></div>
        <div><dt>Quem prestou</dt><dd>{nota.prestador_nome} ({formatarDocumento(nota.prestador_doc)}{nota.prestador_municipio ? ` · ${nota.prestador_municipio}` : ''})</dd></div>
        <div><dt>Regime</dt><dd>{nota.simples || '—'}</dd></div>
        <div><dt>Empresa que tomou</dt><dd>{nota.empresa}</dd></div>
        <div><dt>Onde foi prestado</dt><dd>{nota.local_prestacao || '—'}{nota.codigo_servico ? ` · código ${nota.codigo_servico}` : ''}</dd></div>
        {verValores && <div><dt>Valor do serviço</dt><dd>{dinheiro(valores?.valor_servico)}</dd></div>}
        {verValores && <div><dt>Impostos retidos</dt><dd>{retidoDe(valores) > 0 ? `${dinheiro(retidoDe(valores))}${retencoes.length ? ` (${retencoes.map(([r, v]) => `${r} ${dinheiro(Number(v))}`).join(', ')})` : ''}` : 'nenhum'}</dd></div>}
        {verValores && <div><dt>Valor líquido a pagar</dt><dd>{dinheiro(valores?.valor_liquido)}</dd></div>}
        <div><dt>Veio do arquivo</dt><dd>{nota.arquivo || '—'}</dd></div>
      </dl>
      <div><span className="acn-fcad-dica">Chave de acesso</span> <Botao pequeno variante="discreto" icone={mdiContentCopy} aria-label="Copiar a chave" onClick={copiar} />
        <div className="acn-fcad-chave">{nota.chave}</div></div>
      {quadroDoPdf}
      {verValores && valores?.descricao && <div className="acn-fcad-resultado"><h3 className="acn-fcad-secao-tit">Descrição do serviço</h3><p className="acn-fcad-dica">{valores.descricao}</p></div>}
      {verValores && valores?.informacoes && <div className="acn-fcad-resultado"><h3 className="acn-fcad-secao-tit">Informações complementares</h3><p className="acn-fcad-dica">{valores.informacoes}</p></div>}
    </Janela>
  );
}

// ═══ A lista das notas guardadas ════════════════════════════════════════════════════════════
export function ListaDeServicos({ dados, carregando, empresasNossas, verValores, podeLancar, onAtualizar, pdfsPorChave, quadroDoPdf }: {
  dados: ServicosGuardados | null; carregando: boolean; empresasNossas: EmpresaDoServico[]; verValores: boolean; podeLancar: boolean; onAtualizar: () => void;
  pdfsPorChave: Map<string, ArquivoDoServico[]>; quadroDoPdf: (chave: string) => React.ReactNode;
}) {
  const [filtro, setFiltro] = useState<FiltroDoServico>(FILTRO_VAZIO_DO_SERVICO);
  const [aberta, setAberta] = useState<string | null>(null);
  const set = (p: Partial<FiltroDoServico>) => setFiltro(f => ({ ...f, ...p }));
  const todas = useMemo(() => (dados?.notas || []) as Livre[], [dados]);
  const veValores = verValores && !dados?.erros.valores;
  const empresas = useMemo(() => [...new Set(todas.map(n => n.empresa as string).filter(Boolean))].sort(), [todas]);
  const filtradas = useMemo(() => filtrarServicos(todas as unknown as LinhaDoServico[], filtro, dados?.valores || new Map()) as unknown as Livre[], [todas, filtro, dados]);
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

  return (
    <>
      <h3 className="acn-fcad-secao-tit">Notas de serviço guardadas</h3>
      {erros.length > 0 && <Faixa tom="erro" acao={<Botao pequeno onClick={onAtualizar}>Tentar de novo</Botao>}>Não foi possível ler {erros.join('; ')}. {dados?.erros.notas ? 'A lista está incompleta e os números abaixo estão errados.' : 'Os números que dependem disso aparecem como "—".'}</Faixa>}
      {vazio ? (
        <div className="acn-fcad-guardar"><div><strong>Nenhuma nota de serviço guardada ainda.</strong><p className="acn-fcad-dica">{podeLancar ? 'Solte os PDFs (ou os XMLs) das notas de serviço na área acima e clique em "Guardar": as notas aparecem aqui.' : 'Quem é do Fiscal ou do Financeiro e vê valores carrega as notas.'}</p></div></div>
      ) : (
        <>
          <div className="acn-kpis">
            <div className="acn-kpi"><span className="rot">Notas na lista</span><span className="val acn-num">{carregando && !dados ? '…' : resumo.notas}</span><span className="sub">{resumo.canceladas} cancelada(s){resumo.entreNos ? ` · ${resumo.entreNos} entre as nossas, fora da soma` : ''}</span></div>
            {verValores && <>
              <div className="acn-kpi"><span className="rot">Valor dos serviços</span><span className="val acn-num">{resumo.servico == null ? '—' : dinheiro(resumo.servico)}</span><span className="sub">{resumo.servico == null ? 'valores não lidos' : `sem as canceladas${resumo.semValor ? `; ${resumo.semValor} sem valor` : ''}`}</span></div>
              <div className="acn-kpi"><span className="rot">Impostos retidos</span><span className="val acn-num">{resumo.retido == null ? '—' : dinheiro(resumo.retido)}</span><span className="sub">descontados de quem prestou</span></div>
              <div className="acn-kpi"><span className="rot">Líquido</span><span className="val acn-num">{resumo.liquido == null ? '—' : dinheiro(resumo.liquido)}</span><span className="sub">o que se paga a quem prestou</span></div>
            </>}
          </div>
          <div className="acn-fcad-barra">
            <div className="acn-cmp-busca-geral"><Icone path={mdiMagnify} size={14} /><input className="acn-input" type="search" value={filtro.busca} onChange={e => set({ busca: e.target.value })} aria-label="Buscar nota de serviço" placeholder="Quem prestou, número, CPF/CNPJ…" /></div>
            <select className="acn-input acn-select-mini" value={filtro.empresa} onChange={e => set({ empresa: e.target.value })} aria-label="Empresa da nota de serviço"><option value="todas">Todas as empresas</option>{empresas.map(x => <option key={x}>{x}</option>)}</select>
            <label className="acn-fcad-dica">De <input className="acn-input acn-select-mini" type="date" value={filtro.de} onChange={e => set({ de: e.target.value })} aria-label="Serviços emitidos a partir de" /></label>
            <label className="acn-fcad-dica">até <input className="acn-input acn-select-mini" type="date" value={filtro.ate} onChange={e => set({ ate: e.target.value })} aria-label="Serviços emitidos até" /></label>
            <Botao pequeno icone={mdiRefresh} onClick={onAtualizar} disabled={carregando}>Atualizar</Botao>
            <Botao pequeno icone={mdiDownload} onClick={exportar} disabled={carregando || !filtradas.length}>Baixar planilha</Botao>
          </div>
          <div className="acn-fcad-barra"><Chips rotulo="Situação do serviço" ativo={filtro.situacao} onChange={v => set({ situacao: v as FiltroDoServico['situacao'] })} itens={[
            { id: 'todas', rotulo: 'Todas' }, { id: 'validas', rotulo: 'Válidas' }, { id: 'canceladas', rotulo: 'Canceladas' }, ...(veValores ? [{ id: 'retencao', rotulo: 'Com retenção' }] : []),
          ]} /></div>
          {filtradas.length > LIMITE_NA_TELA && <Faixa tom="atencao">Mostrando as primeiras {LIMITE_NA_TELA} de {filtradas.length} notas. Use a busca ou os filtros; a planilha leva todas.</Faixa>}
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
                {!filtradas.length && !carregando && <tr><td colSpan={verValores ? 8 : 6} className="acn-centro acn-fraco">Nenhuma nota de serviço com esse filtro.</td></tr>}
              </tbody>
            </table>
          </div>
        </>
      )}
      {notaAberta && <ServicoModal nota={notaAberta} valores={dados?.valores.get(notaAberta.chave)} temXml={comXml.has(notaAberta.chave)} verValores={veValores} quadroDoPdf={quadroDoPdf(notaAberta.chave)} onClose={() => setAberta(null)} />}
    </>
  );
}
