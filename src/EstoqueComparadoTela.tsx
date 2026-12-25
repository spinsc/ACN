// A tela do estoque comparado (Compras e Almoxarifado; 25/12/2026, decisões do Matheus Spinelli). Só mostra: o pedido continua pelo botão "Conferir mínimos" e pelo Compras.
// Visual novo: no Almoxarifado (etapa 4) abre em Lista, com o item ao lado, ou em Tabela; no Compras segue só a tabela, no visual antigo, até a etapa 10.
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { mdiAlertOutline, mdiChevronDown, mdiChevronUp, mdiDownload, mdiMagnify, mdiRefresh } from '@mdi/js';
import Icone from './Icone';
import { Botao, Chips, Faixa, Selo, type Familia } from './Interface';
import { useFiltroNoEndereco } from './FiltroNoEndereco';
import { abrirComoLink } from './EnderecoDoNavegador';
import { montarEnderecoDoRegistroDaTela } from './Rotas';
import { dataBr } from './ComprasEntregas';
import { fmtQtd } from './Estoque';
import { lerEstoqueComparado, type ComparadoLido } from './EstoqueComparadoDados';
import { contarFiltros, FILTROS_DO_COMPARADO, passaNoFiltro, ROTULO_DO_FILTRO, textoDaSituacao, type FiltroDoComparado, type LinhaDoComparado, type Situacao } from './EstoqueComparado';
import { BarraVn, BuscaVn, DadosVn, FaixaVn, SeloVn, TituloVn } from './VisualNovo';
import { ItemVn, ListaDetalhe } from './VisualNovoLista';
import type { TomVn } from './VisualNovoRegras';
import './estoquecomparado.css';
import './visual-novo-estoque.css';

const LIMITE_NA_TELA = 300;
const SELO: Record<Situacao, Familia> = { falta: 'erro', coberto: 'atencao', ok: 'ok', sem_saldo: 'neutro' };
const TOM: Record<Situacao, TomVn> = { falta: 'ruim', coberto: 'atencao', ok: 'bom', sem_saldo: 'neutro' };
const semAcento = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const q = (n: number | null, unidade?: string | null) => (n == null ? '—' : `${fmtQtd(n)}${unidade ? ` ${unidade}` : ''}`);

function LinkDoPedido({ id, numero }: { id: string; numero: string }) {
  return <button type="button" className="acn-ecp-link" onClick={() => abrirComoLink(montarEnderecoDoRegistroDaTela('compras', 'pedido', id))}>{numero}</button>;
}

function Detalhe({ l }: { l: LinhaDoComparado }) {
  const u = l.item.unidade;
  return (
    <div className="acn-ecp-detalhe">
      {l.chegadas.length > 0 && <div><h4>Comprado, a chegar</h4><ul>{l.chegadas.map((c, i) => <li key={c.pedidoId + i}>
        <LinkDoPedido id={c.pedidoId} numero={c.numero} /> · {c.fornecedor} · {q(c.quantidade, u)} · {c.quando ? <span className={c.atrasada ? 'acn-ecp-atraso' : ''}>{dataBr(c.quando)}{c.atrasada ? ' (atrasado)' : ''}</span> : 'sem data'}
        {c.conferirUnidade && <span className="acn-ecp-atraso"> · confira a unidade: o pedido está em {c.unidadeCompra}</span>}</li>)}</ul></div>}
      {l.fabricacoes.length > 0 && <div><h4>Fabricação</h4><ul>{l.fabricacoes.map((f, i) => <li key={f.numero + i}>{f.numero} · {f.setor} · {q(f.quantidade, u)}{f.pronta ? ' · pronta, esperando a entrada no estoque' : ''}</li>)}</ul></div>}
      {l.pedidos.length > 0 && <div><h4>Pedido, ainda não comprado (não entra na conta)</h4><ul>{l.pedidos.map((p, i) => <li key={p.pedidoId + i}><LinkDoPedido id={p.pedidoId} numero={p.numero} /> · {p.status} · {q(p.quantidade, u)}{p.opl ? ` · OP ${p.opl}` : ''}</li>)}</ul></div>}
      {l.reservas.length > 0 && <div><h4>Reservado para</h4><ul>{l.reservas.map((r, i) => <li key={(r.numero_opl || '') + i}>{r.numero_opl ? `OP ${r.numero_opl}` : 'sem OP'} · {q(r.quantidade, u)}</li>)}</ul></div>}
      {!l.chegadas.length && !l.fabricacoes.length && !l.pedidos.length && !l.reservas.length && <div className="acn-fraco">Sem reserva, compra ou fabricação em aberto.</div>}
      {l.item.semAcabamento > 0 && <div className="acn-fraco">Há {q(l.item.semAcabamento, u)} sem acabamento, que não entram na conta.</div>}
    </div>
  );
}

/** `lista`: mostra em lista e detalhe (o item escolhido mora em quem chama); sem ela, a tabela. */
export function EstoqueComparadoTela({ tela, lista }: { tela: 'compras' | 'almoxarifado'; lista?: { escolhido: string | null; onEscolher: (id: string | null) => void } | null }) {
  const [lido, setLido] = useState<ComparadoLido | null>(null);
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(true);
  const [busca, setBusca] = useState('');
  const [aberto, setAberto] = useState<Record<string, boolean>>({});
  const [verSemLigacao, setVerSemLigacao] = useState(false);
  const [filtroTxt, setFiltro] = useFiltroNoEndereco({ tela, aba: 'estoque', chave: 'comparar', padrao: 'todos', validar: v => (FILTROS_DO_COMPARADO as readonly string[]).includes(v) });
  const filtro = filtroTxt as FiltroDoComparado;

  const carregar = useCallback(async () => {
    setCarregando(true);
    const r = await lerEstoqueComparado();
    setCarregando(false);
    if (r.erro || !r.lido) { setErro(r.erro || 'não foi possível montar o comparado'); return; }
    setErro(''); setLido(r.lido);
  }, []);
  useEffect(() => { carregar(); }, [carregar]);
  // sair da aba desmonta e a volta lê de novo: sem isto o detalhe abriria dizendo que o item não está na lista enquanto lê
  const soltarEscolha = useRef(lista?.onEscolher);
  useEffect(() => { soltarEscolha.current = lista?.onEscolher; });
  useEffect(() => () => { soltarEscolha.current?.(null); }, []);

  const linhas = useMemo(() => lido?.linhas ?? [], [lido]);
  const contagem = useMemo(() => contarFiltros(linhas), [linhas]);
  const filtradas = useMemo(() => {
    const termos = semAcento(busca).split(/\s+/).filter(Boolean);
    return linhas.filter(l => passaNoFiltro(l, filtro) && termos.every(t => semAcento(`${l.item.codigo || ''} ${l.item.nome}`).includes(t)));
  }, [linhas, filtro, busca]);
  const semLeitura = !lido;

  const exportar = async () => {
    const { baixarPlanilha } = await import('./ExportarPlanilha');
    await baixarPlanilha(`Estoque_comparado_${new Date().toLocaleDateString('pt-BR').replace(/\//g, '-')}`, [{
      nome: 'Estoque comparado',
      colunas: [{ rotulo: 'Código', largura: 12 }, { rotulo: 'Item', largura: 44 }, { rotulo: 'Unidade', largura: 8 }, { rotulo: 'Saldo' }, { rotulo: 'Reservado' }, { rotulo: 'Disponível' },
        { rotulo: 'Comprado a chegar' }, { rotulo: 'Fabricação' }, { rotulo: 'Próxima chegada', largura: 14 }, { rotulo: 'Ainda não comprado' }, { rotulo: 'Mínimo' }, { rotulo: 'Ideal' }, { rotulo: 'Situação', largura: 28 }],
      linhas: filtradas.map(l => [l.item.codigo || '', l.item.nome, l.item.unidade || '', l.item.controla ? l.item.saldo : '', l.reservado, l.disponivel ?? '', l.compra, l.fabricacao,
        l.proxima ? dataBr(l.proxima) : '', l.emPedido, l.item.minimo ?? '', l.item.ideal ?? '', textoDaSituacao(l)]),
    }]);
  };

  const botoes = (<>
          <Botao pequeno icone={mdiRefresh} onClick={carregar} disabled={carregando}>{carregando ? 'Lendo…' : 'Atualizar'}</Botao>
          <Botao pequeno icone={mdiDownload} onClick={exportar} disabled={semLeitura || !filtradas.length}>Baixar planilha</Botao>
  </>);
  const chips = <Chips rotulo="Mostrar" ativo={filtro} onChange={v => setFiltro(v)} itens={FILTROS_DO_COMPARADO.map(f => ({ id: f, rotulo: ROTULO_DO_FILTRO[f], contagem: semLeitura || f === 'todos' ? null : contagem[f] || null }))} />;
  const faixaDoErro = erro && <Faixa tom="erro" acao={<Botao pequeno onClick={carregar}>Tentar de novo</Botao>}>Não foi possível montar o estoque comparado ({erro}).{lido ? ' O que está abaixo é da última leitura que funcionou.' : ''}</Faixa>;
  const faixaSemLigacao = !!lido?.semLigacao.length && <Faixa tom="atencao" acao={<Botao pequeno onClick={() => setVerSemLigacao(v => !v)}>{verSemLigacao ? 'Esconder' : 'Ver quais'}</Botao>}>
        {lido.semLigacao.length} linha(s) de pedido em aberto não dizem qual é o item do cadastro e não entram na conta.
        {verSemLigacao && <ul className="acn-ecp-lista">{lido.semLigacao.map((s, i) => <li key={s.pedidoId + i}><LinkDoPedido id={s.pedidoId} numero={s.numero} /> · {s.status} · {fmtQtd(s.quantidade)} × {s.nome}</li>)}</ul>}
      </Faixa>;
  const faixaDoLimite = filtradas.length > LIMITE_NA_TELA && <Faixa tom="atencao">Mostrando as {LIMITE_NA_TELA} primeiras de {filtradas.length}. Use a busca.</Faixa>;
  const ajuda = <>Para cada item: o que há, o que está reservado, o que ainda vai chegar e se vai faltar. <strong>Vai chegar</strong> conta só o pedido <strong>comprado</strong> e a fabricação em aberto ou pronta; o que está em cotação ou aprovação aparece à parte. <strong>Vermelho:</strong> mesmo contando o que vai chegar, fica no mínimo ou abaixo (a mesma conta do "Conferir mínimos").</>;
  const vazio = carregando && !lido ? 'Lendo o estoque, as compras e a fabricação…' : semLeitura ? 'Nada foi montado.' : 'Nenhum item com esse filtro.';

  if (lista) return (<>
    <div className="acn-pcp-topo acn-estq-barra" data-estoque-comparado="1" data-aberta={lista.escolhido ? '' : undefined}>
      <BarraVn direita={botoes}>
        <BuscaVn valor={busca} onChange={setBusca} dica="Código ou nome do item" />
        {chips}
      </BarraVn>
    </div>
    {(faixaDoErro || faixaSemLigacao) && <div className="acn-pcp-faixas">{faixaDoErro}{faixaSemLigacao}</div>}
    <ListaDetalhe<LinhaDoComparado> itens={filtradas.slice(0, LIMITE_NA_TELA)} chave={l => l.item.id} escolhido={lista.escolhido} onEscolher={lista.onEscolher} rotulo="lista"
      linha={l => <ItemVn codigo={l.item.codigo || 'sem código'} selo={<SeloVn tom={TOM[l.situacao]}>{textoDaSituacao(l)}</SeloVn>} titulo={l.item.nome}
        sub={[l.item.controla ? `saldo ${q(l.item.saldo, l.item.unidade)}` : 'sem saldo', l.reservado ? `${fmtQtd(l.reservado)} reservado` : '', l.compra || l.fabricacao ? `${fmtQtd(l.compra + l.fabricacao)} a chegar${l.proxima ? ` em ${dataBr(l.proxima)}` : ''}` : ''].filter(Boolean).join(' · ')} />}
      detalhe={l => (
        <div data-teste="detalhe-comparado" data-item={l.item.codigo || l.item.id}>
          <TituloVn selos={<SeloVn tom={TOM[l.situacao]}>{textoDaSituacao(l)}</SeloVn>} sub={[l.item.codigo ? `código ${l.item.codigo}` : 'sem código', l.item.unidade ? `em ${l.item.unidade}` : ''].filter(Boolean).join(' · ')}>{l.item.nome}</TituloVn>
          {l.atrasada && <FaixaVn tom="ruim" titulo="Há compra atrasada para este item." />}
          <DadosVn dados={[
            { rotulo: 'Saldo', valor: l.item.controla ? fmtQtd(l.item.saldo) : 'sem saldo' },
            { rotulo: 'Reservado', valor: l.reservado ? fmtQtd(l.reservado) : '—' },
            { rotulo: 'Disponível', valor: l.disponivel == null ? '—' : fmtQtd(l.disponivel), tom: l.disponivel != null && l.disponivel < 0 ? 'ruim' : undefined },
            { rotulo: 'A chegar', valor: l.compra || l.fabricacao ? fmtQtd(l.compra + l.fabricacao) : '—', titulo: 'Comprado e em fabricação' },
            { rotulo: 'Próxima chegada', valor: l.proxima ? dataBr(l.proxima) : l.fabricacao ? 'fabricação' : l.compra ? 'sem data' : '—', tom: l.proxima && l.atrasada ? 'ruim' : undefined },
            { rotulo: 'Não comprado', valor: l.emPedido ? fmtQtd(l.emPedido) : '—', titulo: 'Em cotação ou aprovação: não entra na conta' },
            { rotulo: 'Mínimo', valor: l.item.controla && l.item.minimo != null ? fmtQtd(l.item.minimo) : '—' },
            { rotulo: 'Ideal', valor: l.item.controla && l.item.ideal != null ? fmtQtd(l.item.ideal) : '—' },
          ]} />
          <Detalhe l={l} />
        </div>
      )}
      aviso={!filtradas.length ? <div className="acn-empty">{vazio}</div> : faixaDoLimite}
      semEscolha={<>Escolha um item da lista para ver de onde vem cada número.<p className="acn-ajuda">{ajuda}</p></>} />
  </>);

  return (
    <div className="acn-ecp" data-estoque-comparado="1">
      <div className="acn-ecp-topo">
        <div className="acn-ajuda">{ajuda}</div>
        <div className="acn-ecp-acoes">
          {botoes}
        </div>
      </div>
      {faixaDoErro}

      <div className="acn-kpis">
        {(['falta', 'coberto', 'chegando', 'sem_controle'] as const).map(f => (
          <button key={f} type="button" className={`acn-kpi acn-ecp-kpi${filtro === f ? ' ligado' : ''}`} data-kpi-comparado={f} onClick={() => setFiltro(filtro === f ? 'todos' : f)} aria-pressed={filtro === f}>
            <span className="rot"><i data-acn-familia={f === 'falta' && contagem.falta ? 'erro' : f === 'coberto' && contagem.coberto ? 'atencao' : 'neutro'} />{ROTULO_DO_FILTRO[f]}</span>
            <span className="val acn-num">{semLeitura ? '—' : contagem[f]}</span>
          </button>
        ))}
      </div>

      <div className="acn-fcad-barra">
        <div className="acn-cmp-busca-geral"><Icone path={mdiMagnify} size={14} /><input className="acn-input" type="search" value={busca} onChange={e => setBusca(e.target.value)} aria-label="Buscar item" placeholder="Código ou nome do item…" /></div>
        {chips}
      </div>

      {faixaSemLigacao}
      {faixaDoLimite}

      <div className="acn-rolagem">
        <table className="acn-tabela acn-densa acn-ecp-tabela">
          <thead><tr><th>Item</th><th className="acn-dir">Saldo</th><th className="acn-dir">Reservado</th><th className="acn-dir">Disponível</th><th className="acn-dir">A chegar</th><th className="acn-dir">Não comprado</th><th className="acn-dir">Mínimo / ideal</th><th>Situação</th><th aria-label="Detalhes" /></tr></thead>
          <tbody>
            {filtradas.slice(0, LIMITE_NA_TELA).map(l => {
              const id = l.item.id, u = l.item.unidade;
              return (
                <React.Fragment key={id}>
                  <tr data-item-comparado={l.item.codigo || id} className={l.situacao === 'falta' ? 'acn-linha-alerta' : ''}>
                    <td className="acn-ecp-nome"><strong>{l.item.nome}</strong><div className="acn-fraco">{l.item.codigo || 'sem código'}{u ? ` · ${u}` : ''}</div></td>
                    <td className="acn-dir acn-num">{l.item.controla ? fmtQtd(l.item.saldo) : <span className="acn-fraco">sem saldo</span>}</td>
                    <td className="acn-dir acn-num">{l.reservado ? fmtQtd(l.reservado) : '—'}</td>
                    <td className="acn-dir acn-num">{l.disponivel == null ? '—' : <span className={l.disponivel < 0 ? 'acn-ecp-atraso' : ''}>{fmtQtd(l.disponivel)}</span>}</td>
                    <td className="acn-dir acn-num">{l.compra || l.fabricacao ? <>{fmtQtd(l.compra + l.fabricacao)}
                      <div className="acn-fraco">{l.proxima ? <span className={`acn-ecp-chega${l.atrasada ? ' acn-ecp-atraso' : ''}`}>{l.atrasada ? <Icone path={mdiAlertOutline} size={12} /> : null}{dataBr(l.proxima)}</span> : l.fabricacao ? 'fabricação' : 'sem data'}</div></> : '—'}</td>
                    <td className="acn-dir acn-num acn-fraco">{l.emPedido ? fmtQtd(l.emPedido) : '—'}</td>
                    <td className="acn-dir acn-num acn-fraco acn-nowrap">{l.item.controla ? `${l.item.minimo == null ? '—' : fmtQtd(l.item.minimo)} / ${l.item.ideal == null ? '—' : fmtQtd(l.item.ideal)}` : '—'}</td>
                    <td><Selo familia={SELO[l.situacao]} ponto={false}>{textoDaSituacao(l)}</Selo></td>
                    <td><Botao pequeno variante="discreto" icone={aberto[id] ? mdiChevronUp : mdiChevronDown} aria-expanded={!!aberto[id]} aria-label={`Detalhes de ${l.item.nome}`} onClick={() => setAberto(a => ({ ...a, [id]: !a[id] }))}>Ver</Botao></td>
                  </tr>
                  {aberto[id] && <tr className="acn-ecp-linha-detalhe"><td colSpan={9}><Detalhe l={l} /></td></tr>}
                </React.Fragment>
              );
            })}
            {!filtradas.length && <tr><td colSpan={9} className="acn-centro acn-fraco">{vazio}</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
