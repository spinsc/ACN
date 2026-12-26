// A aba "Contratos e Atas" das Licitações (L2, 30/11/2026, PLANO_LICITACOES_CONTRATOS.md): o acompanhamento das atas e dos contratos que nasceram das licitações vencidas.
// Duas visões: "Cadastrados" (as faixas de vencimento, os filtros e a tabela dos instrumentos) e "A cadastrar" (as licitações Vencidas que ainda não têm nenhum instrumento).
// Dinheiro só com "Ver valores" (decisão de 30/11/2026): sem a permissão ficam as quantidades. Os instrumentos e as licitações chegam lidos da casca (uma leitura só para todas as abas).
// Visual novo (etapa 16, 26/12/2026): a Lista mostra a ata ou o contrato ao lado (ContratosVn.tsx); a Tabela é a de sempre; Números e avisos existe para o celular, onde a Lista ocupa a tela inteira.
// L3b (30/11/2026): a coluna e o filtro "Entrega" (o que falta entregar dos empenhos e se o prazo passou) e o aviso de "com entrega atrasada" no alto; a visão, os filtros e a ordem moram no
// endereço da aba (`#/licitacoes/contratos-atas?vence=ate30&entrega=atrasadas`): o F5, o Voltar, o Avançar e o link colado trazem a mesma lista. Só a busca por texto fica local.
import React, { useEffect, useMemo, useState } from 'react';
import { mdiChevronUp, mdiFileDocumentPlusOutline, mdiFilterVariant, mdiOpenInNew } from '@mdi/js';
import { Botao, Chips, Faixa, Selo, hojeISO } from './Interface';
import { BuscaVn } from './VisualNovo';
import { ListaDetalhe } from './VisualNovoLista';
import { DetalheACadastrar, DetalheDoInstrumento, LinhaACadastrar, LinhaDoInstrumento } from './ContratosVn';
import { CampoRotulado } from './CampoRotulado';
import {
  FAIXAS_DE_VENCIMENTO, FILTROS_PADRAO, ORDENS_DOS_INSTRUMENTOS, SITUACOES_DO_INSTRUMENTO, TIPOS_DE_INSTRUMENTO,
  contarFaixas, contarVencendo, dataBR, diasAteOFim, familiaDaSituacao, familiaDaVigencia, filtrarInstrumentos, fmtReais, licitacoesACadastrar, nomeDoInstrumento,
  ordenarInstrumentos, rotuloDaSituacao, textoDosDias,
  type FiltrosDosInstrumentos, type Instrumento, type OrdemDosInstrumentos,
} from './ContratosAtas';
import { textoDoResumoDeSaldo, type ResumoDeEntregas, type ResumoDeSaldo } from './ContratosItens';
import { FILTROS_DE_ENTREGA, passaNoFiltroDeEntrega, textoDasEntregasNaLista, type FiltroDeEntrega } from './ContratosEntregas';
import { useSaldosDosInstrumentos } from './ContratosItensDados';
import { useFiltroNoEndereco } from './FiltroNoEndereco';
import { CartaoDosAvisos } from './ContratosAvisosTela';
import { useConfigDosAvisos } from './ContratosAvisosDados';
import './contratos.css';
import type { Licitacao } from './DominioTipos';

type Props = {
  instrumentos: Instrumento[];
  carregando: boolean;
  erro: string;
  erroValores: string;
  recarregar: () => void;
  licitacoes: Licitacao[];
  carregandoLicitacoes: boolean;
  erroLicitacoes: string;
  verValores: boolean;
  podeCadastrar: boolean;
  aoAbrirInstrumento: (i: Instrumento) => void;
  aoCadastrar: (licitacao: unknown) => void;
  aoAbrirLicitacao: (licitacao: unknown) => void;
  /** Lista (com a ata ao lado), Tabela (todas as colunas) ou Números e avisos: quem guarda a escolha é a casca, que também sabe se a tela rola */
  visao: string;
  escolhido: string | null;
  onEscolher: (id: string | null) => void;
};

/** O saldo de um instrumento na lista: a porcentagem (ou a contagem de itens, quando as unidades são diferentes) e, embaixo, o detalhe. Sem item cadastrado, diz isso. */
function SaldoNaLista({ resumo }: { resumo: ResumoDeSaldo | undefined }) {
  const t = textoDoResumoDeSaldo(resumo);
  if (t.vazio) return <span className="acn-ajuda">{t.principal}</span>;
  return (
    <div>
      <span className="acn-num">{t.principal}</span>{t.esgotada ? <> <Selo familia="info" ponto={false}>Esgotado</Selo></> : null}
      <div className="acn-ajuda">{t.detalhe}</div>
    </div>
  );
}

/** A coluna "Entregas" da lista: o selo (Tudo entregue, N atrasadas, N empenhos em aberto) e, embaixo, o prazo. Sem empenho ou sem item, só um texto discreto. */
function EntregasNaLista({ saldo, resumo, hoje }: { saldo: ResumoDeSaldo | undefined; resumo: ResumoDeEntregas | undefined; hoje: string }) {
  const t = textoDasEntregasNaLista(saldo, resumo, hoje);
  if (!t.familia) return <span className="acn-ajuda">{t.principal}</span>;
  return (
    <div>
      <Selo familia={t.familia}>{t.principal}</Selo>
      {t.detalhe ? <div className="acn-ajuda">{t.detalhe}</div> : null}
    </div>
  );
}

export function ContratosAtasTab(p: Props) {
  const { instrumentos, carregando, erro, erroValores, recarregar, licitacoes, carregandoLicitacoes, erroLicitacoes, verValores, podeCadastrar } = p;
  const hoje = hojeISO();
  // A visão, os filtros e a ordem têm endereço (L3b): o valor de partida de cada um não aparece na barra, e as chaves não repetem as da tela (`status`, `tipo`, `de`, `ate`).
  const daAba = { tela: 'licitacoes', aba: 'contratos_atas' } as const;
  const [visaoEscolhida, setVisao] = useFiltroNoEndereco({ ...daAba, chave: 'visao', padrao: 'auto', validar: v => v === 'auto' || v === 'cadastrados' || v === 'a_cadastrar' });   // `auto` = ainda não escolhida: abre em "A cadastrar" se nada foi cadastrado
  const [faixa, setFaixa] = useFiltroNoEndereco({ ...daAba, chave: 'vence', padrao: 'todas', validar: v => v === 'todas' || FAIXAS_DE_VENCIMENTO.some(f => f.id === v) });
  const [tipo, setTipo] = useFiltroNoEndereco({ ...daAba, chave: 'instrumento', padrao: 'todos', validar: v => v === 'todos' || TIPOS_DE_INSTRUMENTO.some(t => t.valor === v) });
  const [empresa, setEmpresa] = useFiltroNoEndereco({ ...daAba, chave: 'empresa', padrao: 'todas', validar: v => v === 'todas' || v === 'ACN' || v === 'Detech' });
  const [situacao, setSituacao] = useFiltroNoEndereco({ ...daAba, chave: 'situacao', padrao: 'ativos', validar: v => v === 'ativos' || v === 'todas' || SITUACOES_DO_INSTRUMENTO.some(s => s.valor === v) });
  const [ordem, setOrdem] = useFiltroNoEndereco({ ...daAba, chave: 'ordem', padrao: 'vencimento', validar: v => ORDENS_DOS_INSTRUMENTOS.some(o => o.valor === v) });
  const [entrega, setEntrega] = useFiltroNoEndereco({ ...daAba, chave: 'entrega', padrao: 'todas', validar: v => FILTROS_DE_ENTREGA.some(f => f.id === v) });
  const [maisFiltros, setMaisFiltros] = useState(tipo !== 'todos' || empresa !== 'todas' || situacao !== 'ativos' || ordem !== 'vencimento');   // o que o link trouxe ligado já vem à vista
  const [busca, setBusca] = useState('');   // o texto digitado não vai ao endereço (a cada letra)
  const filtros: FiltrosDosInstrumentos = useMemo(() => ({ faixa: faixa as FiltrosDosInstrumentos['faixa'], tipo, empresa, situacao: situacao as FiltrosDosInstrumentos['situacao'], busca }), [faixa, tipo, empresa, situacao, busca]);
  const limparFiltros = () => { setFaixa(FILTROS_PADRAO.faixa); setTipo(FILTROS_PADRAO.tipo); setEmpresa(FILTROS_PADRAO.empresa); setSituacao(FILTROS_PADRAO.situacao); setEntrega('todas'); setBusca(''); };

  const licitacoesPorId = useMemo(() => Object.fromEntries(licitacoes.map(l => [l.id, l])), [licitacoes]);
  const fila = useMemo(() => licitacoesACadastrar(licitacoes, instrumentos), [licitacoes, instrumentos]);
  const faixas = useMemo(() => contarFaixas(instrumentos.filter(i => i.situacao === 'em_vigor'), hoje), [instrumentos, hoje]);
  const emVigor = instrumentos.filter(i => i.situacao === 'em_vigor');
  const vencendo = contarVencendo(instrumentos, hoje);
  const visaoAtual = visaoEscolhida !== 'auto' ? visaoEscolhida : (!carregando && !erro && instrumentos.length === 0 && fila.length > 0 ? 'a_cadastrar' : 'cadastrados');

  // L3a: o saldo de cada ata e contrato (uma leitura só, quando a aba abre; só quantidades). Leitura recusada diz que falhou, nunca "sem itens".
  // L3b: a mesma leitura traz o resumo das entregas (o aviso no alto, a coluna e o filtro dependem dela, por isso ela vale nas duas visões).
  const { saldos, entregas, erro: erroSaldos, lido: saldosLidos } = useSaldosDosInstrumentos(true);
  const lista = useMemo(
    () => ordenarInstrumentos(filtrarInstrumentos(instrumentos, filtros, hoje, licitacoesPorId), ordem as OrdemDosInstrumentos).filter(i => passaNoFiltroDeEntrega(entregas[i.id], entrega as FiltroDeEntrega)),
    [instrumentos, filtros, ordem, hoje, licitacoesPorId, entregas, entrega]);
  const filtrando = faixa !== 'todas' || tipo !== 'todos' || empresa !== 'todas' || situacao !== 'ativos' || entrega !== 'todas' || !!busca.trim();
  const comEntregaAtrasada = useMemo(() => instrumentos.filter(i => (entregas[i.id]?.atrasadas || 0) > 0).length, [instrumentos, entregas]);

  // o valor global em vigor: só dos que têm valor; os sem valor são contados à parte (nunca viram "zero" calado)
  const comValor = emVigor.filter(i => i.valor_global !== undefined && i.valor_global !== null);
  const somaEmVigor = comValor.reduce((s, i) => s + Number(i.valor_global || 0), 0);

  // A escolha mora na casca (para voltar da página com a mesma ata ao lado), mas a parte e os filtros são desta aba. Só vale a que está na lista de agora ou a que se escolheu nesta visita e o filtro escondeu depois;
  // a que sobrou de outra parte, de outro filtro ou de uma licitação já cadastrada é esquecida, em vez de abrir um quadro vazio.
  const naFila = visaoAtual === 'a_cadastrar';
  const [vista, setVista] = useState<string | null>(null);
  const escolher = (id: string | null) => { setVista(id); p.onEscolher(id); };
  const esperandoEntregas = !naFila && entrega !== 'todas' && !saldosLidos && !erroSaldos;
  const escolhido = p.escolhido === null || esperandoEntregas ? null
    : naFila ? (fila.some(l => l.id === p.escolhido) ? p.escolhido : null)
    : lista.some(i => i.id === p.escolhido) || (vista === p.escolhido && instrumentos.some(i => i.id === p.escolhido)) ? p.escolhido : null;
  if (escolhido !== null && vista !== escolhido) setVista(escolhido);   // ao voltar da página, a ata que está na lista vale como escolhida nesta visita
  const esquecer = p.escolhido !== null && escolhido === null && !esperandoEntregas && !(naFila ? carregandoLicitacoes : carregando);
  const { onEscolher } = p;
  useEffect(() => { if (esquecer) onEscolher(null); }, [esquecer, onEscolher]);
  const avisos = useConfigDosAvisos(true);   // lida uma vez por abertura da aba: o cartão some e volta conforme a escolha
  const naTabela = p.visao === 'tabela';

  // ── as mesmas peças nas três formas de ver ──
  const faixasDeAviso = (
    <>
      {erro && <Faixa tom="erro" acao={<Botao pequeno onClick={recarregar}>Tentar de novo</Botao>}>Não foi possível ler as atas e os contratos ({erro}). Isso não quer dizer que não haja nenhum{instrumentos.length ? '; o que aparece é da última leitura que deu certo' : ''}.</Faixa>}
      {erroLicitacoes && <Faixa tom="atencao">Não foi possível ler as licitações ({erroLicitacoes}). A fila "A cadastrar" pode estar incompleta.</Faixa>}
      {erroSaldos && <Faixa tom="atencao">Não foi possível ler o saldo e as entregas das atas e dos contratos ({erroSaldos}). {naTabela ? 'As colunas Saldo e Entregas e o filtro de entrega ficam em branco' : 'O saldo, as entregas e o filtro de entrega não aparecem'}, mas isso não quer dizer que não haja empenho nem entrega.</Faixa>}
      {verValores && erroValores && <Faixa tom="atencao">Não foi possível ler os valores globais ({erroValores}). Eles não aparecem, mas isso não quer dizer que sejam zero.</Faixa>}
    </>
  );
  const numeros = (
    <div className="acn-kpis" role="group" aria-label="Resumo">
      <div className="acn-kpi"><span className="rot">Em vigor</span><span className="val acn-num">{carregando && !instrumentos.length ? '…' : emVigor.length}</span><span className="sub">atas e contratos</span></div>
      <div className="acn-kpi"><span className="rot">Vencidos ou vencendo em 30 dias</span><span className={'val acn-num' + (vencendo ? ' acn-txt-erro' : '')}>{carregando && !instrumentos.length ? '…' : vencendo}</span><span className="sub">{faixas.vencido ? `${faixas.vencido} já venceu e segue em vigor` : 'peça atenção à vigência'}</span></div>
      <div className="acn-kpi"><span className="rot">Com entrega atrasada</span><span className={'val acn-num' + (comEntregaAtrasada ? ' acn-txt-erro' : '')}>{saldosLidos ? comEntregaAtrasada : erroSaldos ? '—' : '…'}</span><span className="sub">{saldosLidos ? 'empenho com item por entregar e prazo vencido' : erroSaldos ? 'não foi possível ler as entregas' : 'lendo as entregas'}</span></div>
      <div className="acn-kpi"><span className="rot">A cadastrar</span><span className="val acn-num">{carregandoLicitacoes && !licitacoes.length ? '…' : fila.length}</span><span className="sub">licitações vencidas sem ata ou contrato</span></div>
      {verValores && <div className="acn-kpi"><span className="rot">Valor global em vigor</span><span className="val acn-num">{erroValores ? '—' : fmtReais(somaEmVigor)}</span><span className="sub">{emVigor.length - comValor.length > 0 && !erroValores ? `${emVigor.length - comValor.length} sem valor informado` : 'soma dos valores informados'}</span></div>}
    </div>
  );
  const chipsDaVisao = (
    <Chips rotulo="Visão" ativo={visaoAtual} onChange={id => { setVisao(id); escolher(null); }}
      itens={[{ id: 'cadastrados', rotulo: 'Cadastrados', contagem: instrumentos.length }, { id: 'a_cadastrar', rotulo: 'A cadastrar', contagem: fila.length }]} />
  );
  const campos = (
    <>
      <CampoRotulado rotulo="Tipo">{id => (
        <select id={id} className="acn-input acn-lic-auto" value={tipo} onChange={e => setTipo(e.target.value)}>
          <option value="todos">Todos</option>
          {TIPOS_DE_INSTRUMENTO.map(t => <option key={t.valor} value={t.valor}>{t.rotulo}</option>)}
        </select>
      )}</CampoRotulado>
      <CampoRotulado rotulo="Empresa">{id => (
        <select id={id} className="acn-input acn-lic-auto" value={empresa} onChange={e => setEmpresa(e.target.value)}>
          <option value="todas">Todas</option><option>ACN</option><option>Detech</option>
        </select>
      )}</CampoRotulado>
      <CampoRotulado rotulo="Situação">{id => (
        <select id={id} className="acn-input acn-lic-auto" value={situacao} onChange={e => setSituacao(e.target.value)}>
          <option value="ativos">Em vigor e suspensos</option>
          {SITUACOES_DO_INSTRUMENTO.map(s => <option key={s.valor} value={s.valor}>{s.rotulo}</option>)}
          <option value="todas">Todas</option>
        </select>
      )}</CampoRotulado>
    </>
  );
  const campoDaOrdem = (
    <CampoRotulado rotulo="Ordenar por">{id => (
      <select id={id} className="acn-input acn-lic-auto" value={ordem} onChange={e => setOrdem(e.target.value)}>
        {ORDENS_DOS_INSTRUMENTOS.map(o => <option key={o.valor} value={o.valor}>{o.rotulo}</option>)}
      </select>
    )}</CampoRotulado>
  );
  const vazioDosCadastrados = carregando && !instrumentos.length ? <div className="acn-empty">Carregando...</div>
    : lista.length ? null : (
      <div className="acn-empty">{erro ? 'Não foi possível ler a lista (veja o aviso acima).'
        : instrumentos.length === 0 ? 'Nenhuma ata ou contrato cadastrado ainda. Comece pela fila "A cadastrar".'
        : entrega !== 'todas' && !saldosLidos ? (erroSaldos ? 'Não foi possível ler as entregas (veja o aviso acima): o filtro de entrega depende dessa leitura.' : 'Lendo as entregas…')
        : 'Nenhuma ata ou contrato com os filtros de agora.'}</div>
    );
  const vazioDaFila = carregandoLicitacoes && !licitacoes.length ? <div className="acn-empty">Carregando...</div>
    : fila.length ? null : <div className="acn-empty">{erroLicitacoes ? 'Não foi possível montar a fila (veja o aviso acima).' : 'Toda licitação vencida já tem ata ou contrato cadastrado.'}</div>;

  if (p.visao === 'numeros') return <div className="acn-ct-aba">{faixasDeAviso}{numeros}<CartaoDosAvisos leitura={avisos} /></div>;

  if (p.visao === 'lista') {
    const filtrosEscondidos = [tipo !== 'todos', empresa !== 'todas', situacao !== 'ativos', ordem !== 'vencimento'].filter(Boolean).length;
    const inicio = <div className="acn-ct-inicio"><p>{naFila ? 'Escolha uma licitação da lista para cadastrar a ata ou o contrato dela.' : 'Escolha uma ata ou um contrato da lista para ver os dados.'}</p>{numeros}<CartaoDosAvisos leitura={avisos} /></div>;
    return (
      <div className="acn-ct-aba-lista">
        <div className="acn-ct-avisos-topo">{faixasDeAviso}</div>
        {naFila ? (
          <ListaDetalhe<Licitacao> itens={fila} chave={l => l.id} escolhido={escolhido} onEscolher={escolher} rotulo="lista de licitações a cadastrar" aviso={vazioDaFila ?? undefined} ferramentas={chipsDaVisao} semEscolha={inicio}
            linha={l => <LinhaACadastrar l={l} />}
            detalhe={l => <DetalheACadastrar l={l} podeCadastrar={podeCadastrar} aoCadastrar={() => p.aoCadastrar(l)} aoAbrirLicitacao={() => p.aoAbrirLicitacao(l)} />} />
        ) : (
          <ListaDetalhe<Instrumento> itens={lista} chave={i => i.id} escolhido={escolhido} onEscolher={escolher} rotulo="lista de atas e contratos" aviso={vazioDosCadastrados ?? undefined} semEscolha={inicio}
            avisoFora={carregando || erro ? null : undefined}
            ferramentas={<>
              {chipsDaVisao}
              <BuscaVn valor={busca} onChange={setBusca} dica="Número, órgão, responsável…" />
              <div className="acn-ct-campos">
                <CampoRotulado rotulo="Vence em">{id => (
                  <select id={id} className="acn-input" title={FAIXAS_DE_VENCIMENTO.find(f => f.id === faixa)?.ajuda} value={faixa} onChange={e => setFaixa(e.target.value)}>
                    <option value="todas">Todos</option>
                    {FAIXAS_DE_VENCIMENTO.map(f => <option key={f.id} value={f.id} title={f.ajuda}>{f.rotulo} ({faixas[f.id]})</option>)}
                  </select>
                )}</CampoRotulado>
                <CampoRotulado rotulo="Entrega">{id => (
                  <select id={id} className="acn-input" title={FILTROS_DE_ENTREGA.find(f => f.id === entrega)?.ajuda} value={entrega} onChange={e => setEntrega(e.target.value)}>
                    {FILTROS_DE_ENTREGA.map(f => <option key={f.id} value={f.id} title={f.ajuda}>{f.rotulo}{saldosLidos ? ` (${instrumentos.filter(i => passaNoFiltroDeEntrega(entregas[i.id], f.id)).length})` : ''}</option>)}
                  </select>
                )}</CampoRotulado>
                {maisFiltros && <>{campos}{campoDaOrdem}</>}
              </div>
              <div className="acn-ct-acoes-linha">
                <Botao pequeno variante="discreto" icone={maisFiltros ? mdiChevronUp : mdiFilterVariant} aria-expanded={maisFiltros} onClick={() => setMaisFiltros(v => !v)}>{maisFiltros ? 'Menos filtros' : 'Mais filtros'}{filtrosEscondidos ? ` (${filtrosEscondidos})` : ''}</Botao>
                {filtrando && <Botao pequeno variante="discreto" onClick={limparFiltros}>Limpar filtros</Botao>}
                <small className="acn-ct-contagem" role="status">{lista.length} {lista.length === 1 ? 'instrumento' : 'instrumentos'}{filtrando ? ` de ${instrumentos.length}` : ''}</small>
              </div>
            </>}
            linha={i => <LinhaDoInstrumento i={i} licitacao={licitacoesPorId[i.licitacao_id]} hoje={hoje} saldo={saldos[i.id]} entregas={entregas[i.id]} lido={saldosLidos} />}
            // o registro de agora, mesmo que o filtro o esconda: a ata que acabou de ser editada não pode aparecer com o dado antigo
            detalhe={i0 => { const i = instrumentos.find(x => x.id === i0.id) ?? i0; const l = licitacoesPorId[i.licitacao_id]; return (
              <DetalheDoInstrumento i={i} licitacao={l} hoje={hoje} saldo={saldos[i.id]} entregas={entregas[i.id]} lido={saldosLidos} falhou={!!erroSaldos} verValores={verValores}
                aoAbrir={() => p.aoAbrirInstrumento(i)} aoAbrirLicitacao={() => p.aoAbrirLicitacao(l)} />
            ); }} />
        )}
      </div>
    );
  }

  return (
    <div className="acn-ct-aba">
      {faixasDeAviso}
      {numeros}

      {chipsDaVisao}

      {visaoAtual === 'a_cadastrar' ? (
        <div className="sec-card acn-ct-cartao">
          {vazioDaFila ?? (
              <div className="acn-rolagem">
                <table className="acn-tabela">
                  <caption className="acn-ct-legenda">Licitações vencidas que ainda não têm ata nem contrato: cadastre para o sistema acompanhar a vigência e avisar o vencimento.</caption>
                  <thead><tr><th scope="col">Licitação</th><th scope="col">Órgão</th><th scope="col">Empresa</th><th scope="col">Mexida em</th><th scope="col">Ações</th></tr></thead>
                  <tbody>
                    {fila.map(l => (
                      <tr key={l.id}>
                        <td><strong>{l.numero || '—'}</strong>{l.classificacao ? <span className="acn-ajuda"> · {l.classificacao}</span> : null}</td>
                        <td>{l.nome_projeto || l.orgao || '—'}</td>
                        <td>{l.faturamento_empresa || '—'}</td>
                        <td>{l.atualizado_em ? new Date(l.atualizado_em).toLocaleDateString('pt-BR') : '—'}</td>
                        <td>
                          <div className="acn-ct-acoes-linha">
                            {podeCadastrar && <Botao pequeno variante="primario" icone={mdiFileDocumentPlusOutline} onClick={() => p.aoCadastrar(l)}>Cadastrar ata ou contrato</Botao>}
                            <Botao pequeno icone={mdiOpenInNew} onClick={() => p.aoAbrirLicitacao(l)}>Abrir a licitação</Botao>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
        </div>
      ) : (
        <>
          <Chips rotulo="Vence em" ativo={faixa} onChange={id => setFaixa(id)}
            itens={[{ id: 'todas', rotulo: 'Todos' }, ...FAIXAS_DE_VENCIMENTO.map(f => ({ id: f.id, rotulo: f.rotulo, contagem: faixas[f.id], titulo: f.ajuda }))]} />
          <Chips rotulo="Entrega" ativo={entrega} onChange={id => setEntrega(id)}
            itens={FILTROS_DE_ENTREGA.map(f => ({ id: f.id, rotulo: f.rotulo, titulo: f.ajuda, ...(saldosLidos ? { contagem: instrumentos.filter(i => passaNoFiltroDeEntrega(entregas[i.id], f.id)).length } : {}) }))} />

          <div className="sec-card acn-ct-filtros">
            <div className="acn-filtros" role="group" aria-label="Filtros dos instrumentos">
              <CampoRotulado rotulo="Buscar" className="acn-ct-campo-busca">{id => <input id={id} type="search" className="acn-input acn-ct-busca" value={busca} onChange={e => setBusca(e.target.value)} placeholder="Número, órgão, responsável…" autoComplete="off" />}</CampoRotulado>
              {campos}
              {campoDaOrdem}
              {filtrando && <Botao pequeno variante="discreto" onClick={limparFiltros}>Limpar filtros</Botao>}
            </div>
          </div>

          <div className="sec-card acn-ct-cartao">
            <p className="acn-ajuda acn-ct-contagem" role="status">{lista.length} {lista.length === 1 ? 'instrumento' : 'instrumentos'}{filtrando ? ` de ${instrumentos.length}` : ''}</p>
            {vazioDosCadastrados ?? (
                <div className="acn-rolagem">
                  <table className="acn-tabela">
                    <thead><tr>
                      <th scope="col">Instrumento</th><th scope="col">Órgão · licitação</th><th scope="col">Empresa</th><th scope="col">Vigência</th><th scope="col">Situação</th><th scope="col" title="Quanto dos itens já foi empenhado">Saldo</th><th scope="col" title="Os empenhos com item ainda por entregar e se o prazo já passou">Entregas</th><th scope="col">Responsável</th>
                      {verValores && <th scope="col">Valor global</th>}
                    </tr></thead>
                    <tbody>
                      {lista.map(i => {
                        const dias = diasAteOFim(i, hoje);
                        const l = licitacoesPorId[i.licitacao_id];
                        return (
                          <tr key={i.id} className={i.situacao === 'em_vigor' && dias !== null && dias < 0 ? 'acn-linha-alerta' : undefined}>
                            <td><Botao pequeno variante="discreto" onClick={() => p.aoAbrirInstrumento(i)} title="Abrir a página desta ata ou contrato">{nomeDoInstrumento(i)}</Botao></td>
                            <td className="acn-ct-orgao">
                              <div>{i.orgao_gerenciador || l?.nome_projeto || '—'}</div>
                              {l?.numero ? <div className="acn-ajuda acn-ct-orgao-lic" title={l.numero}>{l.numero}</div> : null}
                            </td>
                            <td>{i.empresa}</td>
                            <td>
                              <span className="acn-num">{dataBR(i.vigencia_fim)}</span>{' '}
                              {i.situacao === 'em_vigor' && <Selo familia={familiaDaVigencia(i, hoje)}>{textoDosDias(dias)}</Selo>}
                            </td>
                            <td><Selo familia={familiaDaSituacao(i.situacao)}>{rotuloDaSituacao(i.situacao)}</Selo></td>
                            <td className="acn-ct-saldo">{saldosLidos ? <SaldoNaLista resumo={saldos[i.id]} /> : erroSaldos ? '—' : '…'}</td>
                            <td className="acn-ct-entrega-celula">{saldosLidos ? <EntregasNaLista saldo={saldos[i.id]} resumo={entregas[i.id]} hoje={hoje} /> : erroSaldos ? '—' : '…'}</td>
                            <td>{i.responsavel_nome || '—'}</td>
                            {verValores && <td className="acn-num">{i.valor_global === undefined ? '—' : fmtReais(i.valor_global)}</td>}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
          </div>

          {/* L5 (01/12/2026): os dias dos avisos de vigência, entrega, ata sem empenho e pagamento atrasado, com o botão de ajuste para quem pode */}
          <CartaoDosAvisos leitura={avisos} />
        </>
      )}
    </div>
  );
}

