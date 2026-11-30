// A aba "Contratos e Atas" das Licitações (L2, 30/11/2026, PLANO_LICITACOES_CONTRATOS.md): o acompanhamento das atas e dos contratos que nasceram das licitações vencidas.
// Duas visões: "Cadastrados" (as faixas de vencimento, os filtros e a tabela dos instrumentos) e "A cadastrar" (as licitações Vencidas que ainda não têm nenhum instrumento).
// Dinheiro só com "Ver valores" (decisão de 30/11/2026): sem a permissão ficam as quantidades. Os instrumentos e as licitações chegam lidos da casca (uma leitura só para todas as abas).
import React, { useMemo, useState } from 'react';
import { mdiFileDocumentPlusOutline, mdiOpenInNew } from '@mdi/js';
import { Botao, Chips, Faixa, Selo, hojeISO } from './Interface';
import { CampoRotulado } from './CampoRotulado';
import {
  FAIXAS_DE_VENCIMENTO, FILTROS_PADRAO, ORDENS_DOS_INSTRUMENTOS, SITUACOES_DO_INSTRUMENTO, TIPOS_DE_INSTRUMENTO,
  contarFaixas, contarVencendo, dataBR, diasAteOFim, familiaDaSituacao, familiaDaVigencia, filtrarInstrumentos, fmtReais, licitacoesACadastrar, nomeDoInstrumento,
  ordenarInstrumentos, rotuloDaSituacao, textoDosDias,
  type FiltrosDosInstrumentos, type Instrumento, type OrdemDosInstrumentos,
} from './ContratosAtas';
import { textoDoResumoDeSaldo, type ResumoDeSaldo } from './ContratosItens';
import { useSaldosDosInstrumentos } from './ContratosItensDados';
import './contratos.css';
import type { Licitacao } from './DominioTipos';

type Props = {
  instrumentos: Instrumento[];
  carregando: boolean;
  erro: string;
  erroValores: string;
  recarregar: () => void;
  licitacoes: any[];
  carregandoLicitacoes: boolean;
  erroLicitacoes: string;
  verValores: boolean;
  podeCadastrar: boolean;
  aoAbrirInstrumento: (i: Instrumento) => void;
  aoCadastrar: (licitacao: any) => void;
  aoAbrirLicitacao: (licitacao: any) => void;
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

export function ContratosAtasTab(p: Props) {
  const { instrumentos, carregando, erro, erroValores, recarregar, licitacoes, carregandoLicitacoes, erroLicitacoes, verValores, podeCadastrar } = p;
  const hoje = hojeISO();
  const [visao, setVisao] = useState<'cadastrados' | 'a_cadastrar' | null>(null);   // `null` = ainda não escolhida: abre em "A cadastrar" se nada foi cadastrado
  const [filtros, setFiltros] = useState<FiltrosDosInstrumentos>(FILTROS_PADRAO);
  const [ordem, setOrdem] = useState<OrdemDosInstrumentos>('vencimento');
  const setF = <K extends keyof FiltrosDosInstrumentos>(k: K, v: FiltrosDosInstrumentos[K]) => setFiltros(f => ({ ...f, [k]: v }));

  const licitacoesPorId = useMemo(() => Object.fromEntries(licitacoes.map(l => [l.id, l])), [licitacoes]);
  const fila = useMemo(() => licitacoesACadastrar(licitacoes, instrumentos), [licitacoes, instrumentos]);
  const faixas = useMemo(() => contarFaixas(instrumentos.filter(i => i.situacao === 'em_vigor'), hoje), [instrumentos, hoje]);
  const emVigor = instrumentos.filter(i => i.situacao === 'em_vigor');
  const vencendo = contarVencendo(instrumentos, hoje);
  const visaoAtual = visao ?? (!carregando && !erro && instrumentos.length === 0 && fila.length > 0 ? 'a_cadastrar' : 'cadastrados');

  // L3a: o saldo de cada ata e contrato (uma leitura só, quando a lista abre; só quantidades). Leitura recusada diz que falhou, nunca "sem itens".
  const { saldos, erro: erroSaldos, lido: saldosLidos } = useSaldosDosInstrumentos(visaoAtual === 'cadastrados');
  const lista = useMemo(() => ordenarInstrumentos(filtrarInstrumentos(instrumentos, filtros, hoje, licitacoesPorId), ordem), [instrumentos, filtros, ordem, hoje, licitacoesPorId]);
  const filtrando = filtros.faixa !== 'todas' || filtros.tipo !== 'todos' || filtros.empresa !== 'todas' || filtros.situacao !== 'ativos' || !!filtros.busca.trim();

  // o valor global em vigor: só dos que têm valor; os sem valor são contados à parte (nunca viram "zero" calado)
  const comValor = emVigor.filter(i => i.valor_global !== undefined && i.valor_global !== null);
  const somaEmVigor = comValor.reduce((s, i) => s + Number(i.valor_global || 0), 0);

  return (
    <div className="acn-ct-aba">
      {erro && <Faixa tom="erro" acao={<Botao pequeno onClick={recarregar}>Tentar de novo</Botao>}>Não foi possível ler as atas e os contratos ({erro}). Isso não quer dizer que não haja nenhum{instrumentos.length ? '; a lista abaixo é a da última leitura que deu certo' : ''}.</Faixa>}
      {erroLicitacoes && <Faixa tom="atencao">Não foi possível ler as licitações ({erroLicitacoes}). A fila "A cadastrar" pode estar incompleta.</Faixa>}
      {visaoAtual === 'cadastrados' && erroSaldos && <Faixa tom="atencao">Não foi possível ler o saldo das atas e dos contratos ({erroSaldos}). A coluna Saldo fica em branco, mas isso não quer dizer que não haja empenho.</Faixa>}
      {verValores && erroValores && <Faixa tom="atencao">Não foi possível ler os valores globais ({erroValores}). Eles não aparecem, mas isso não quer dizer que sejam zero.</Faixa>}

      <div className="acn-kpis" role="group" aria-label="Resumo">
        <div className="acn-kpi"><span className="rot">Em vigor</span><span className="val acn-num">{carregando && !instrumentos.length ? '…' : emVigor.length}</span><span className="sub">atas e contratos</span></div>
        <div className="acn-kpi"><span className="rot">Vencidos ou vencendo em 30 dias</span><span className={'val acn-num' + (vencendo ? ' acn-txt-erro' : '')}>{carregando && !instrumentos.length ? '…' : vencendo}</span><span className="sub">{faixas.vencido ? `${faixas.vencido} já venceu e segue em vigor` : 'peça atenção à vigência'}</span></div>
        <div className="acn-kpi"><span className="rot">A cadastrar</span><span className="val acn-num">{carregandoLicitacoes && !licitacoes.length ? '…' : fila.length}</span><span className="sub">licitações vencidas sem ata ou contrato</span></div>
        {verValores && <div className="acn-kpi"><span className="rot">Valor global em vigor</span><span className="val acn-num">{erroValores ? '—' : fmtReais(somaEmVigor)}</span><span className="sub">{emVigor.length - comValor.length > 0 && !erroValores ? `${emVigor.length - comValor.length} sem valor informado` : 'soma dos valores informados'}</span></div>}
      </div>

      <Chips rotulo="Visão" ativo={visaoAtual} onChange={id => setVisao(id as 'cadastrados' | 'a_cadastrar')}
        itens={[{ id: 'cadastrados', rotulo: 'Cadastrados', contagem: instrumentos.length }, { id: 'a_cadastrar', rotulo: 'A cadastrar', contagem: fila.length }]} />

      {visaoAtual === 'a_cadastrar' ? (
        <div className="sec-card acn-ct-cartao">
          {carregandoLicitacoes && !licitacoes.length ? <div className="acn-empty">Carregando...</div>
            : !fila.length ? <div className="acn-empty">{erroLicitacoes ? 'Não foi possível montar a fila (veja o aviso acima).' : 'Toda licitação vencida já tem ata ou contrato cadastrado.'}</div>
            : (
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
          <Chips rotulo="Vence em" ativo={filtros.faixa} onChange={id => setF('faixa', id as FiltrosDosInstrumentos['faixa'])}
            itens={[{ id: 'todas', rotulo: 'Todos' }, ...FAIXAS_DE_VENCIMENTO.map(f => ({ id: f.id, rotulo: f.rotulo, contagem: faixas[f.id], titulo: f.ajuda }))]} />

          <div className="sec-card acn-ct-filtros">
            <div className="acn-filtros" role="group" aria-label="Filtros dos instrumentos">
              <CampoRotulado rotulo="Buscar" className="acn-ct-campo-busca">{id => <input id={id} type="search" className="acn-input acn-ct-busca" value={filtros.busca} onChange={e => setF('busca', e.target.value)} placeholder="Número, órgão, responsável…" autoComplete="off" />}</CampoRotulado>
              <CampoRotulado rotulo="Tipo">{id => (
                <select id={id} className="acn-input acn-lic-auto" value={filtros.tipo} onChange={e => setF('tipo', e.target.value)}>
                  <option value="todos">Todos</option>
                  {TIPOS_DE_INSTRUMENTO.map(t => <option key={t.valor} value={t.valor}>{t.rotulo}</option>)}
                </select>
              )}</CampoRotulado>
              <CampoRotulado rotulo="Empresa">{id => (
                <select id={id} className="acn-input acn-lic-auto" value={filtros.empresa} onChange={e => setF('empresa', e.target.value)}>
                  <option value="todas">Todas</option><option>ACN</option><option>Detech</option>
                </select>
              )}</CampoRotulado>
              <CampoRotulado rotulo="Situação">{id => (
                <select id={id} className="acn-input acn-lic-auto" value={filtros.situacao} onChange={e => setF('situacao', e.target.value as FiltrosDosInstrumentos['situacao'])}>
                  <option value="ativos">Em vigor e suspensos</option>
                  {SITUACOES_DO_INSTRUMENTO.map(s => <option key={s.valor} value={s.valor}>{s.rotulo}</option>)}
                  <option value="todas">Todas</option>
                </select>
              )}</CampoRotulado>
              <CampoRotulado rotulo="Ordenar por">{id => (
                <select id={id} className="acn-input acn-lic-auto" value={ordem} onChange={e => setOrdem(e.target.value as OrdemDosInstrumentos)}>
                  {ORDENS_DOS_INSTRUMENTOS.map(o => <option key={o.valor} value={o.valor}>{o.rotulo}</option>)}
                </select>
              )}</CampoRotulado>
              {filtrando && <Botao pequeno variante="discreto" onClick={() => setFiltros(FILTROS_PADRAO)}>Limpar filtros</Botao>}
            </div>
          </div>

          <div className="sec-card acn-ct-cartao">
            <p className="acn-ajuda acn-ct-contagem" role="status">{lista.length} {lista.length === 1 ? 'instrumento' : 'instrumentos'}{filtrando ? ` de ${instrumentos.length}` : ''}</p>
            {carregando && !instrumentos.length ? <div className="acn-empty">Carregando...</div>
              : !lista.length ? (
                <div className="acn-empty">{erro ? 'Não foi possível ler a lista (veja o aviso acima).'
                  : instrumentos.length === 0 ? 'Nenhuma ata ou contrato cadastrado ainda. Comece pela fila "A cadastrar".'
                  : 'Nenhuma ata ou contrato com os filtros de agora.'}</div>
              ) : (
                <div className="acn-rolagem">
                  <table className="acn-tabela">
                    <thead><tr>
                      <th scope="col">Instrumento</th><th scope="col">Órgão · licitação</th><th scope="col">Empresa</th><th scope="col">Vigência</th><th scope="col">Situação</th><th scope="col" title="Quanto dos itens já foi empenhado">Saldo</th><th scope="col">Responsável</th>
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
        </>
      )}
    </div>
  );
}

