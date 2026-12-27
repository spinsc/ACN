// Pagamentos de terceiros no Financeiro (pedido do usuário em 02/12/2026): o quadro em que o Financeiro organiza os pagamentos dos serviços de terceiros.
// Os cartões nascem em Serviços de terceiros (botão "Pedir pagamento"), já com o prestador, o valor (somado pelo banco), a nota fiscal e os arquivos. Aqui o Financeiro leva cada um por
// Solicitado → Em análise → Programado → Pago (ou Devolvido, com o motivo); quando o cartão chega a "Pago", o serviço passa sozinho para "Pago" lá (a coluna dele é derivada do cartão).
// Quem grava é o banco (`terceiros_pagamento_mover`); a tela só mostra o que ele já confirmou e relê tudo quando alguém mexeu antes. Pago e devolvido ficam no quadro por 30 dias.
// P4 (11/12/2026, decisão do Matheus): o quadro é só a triagem. Aceitar (escolhendo quem paga) cria o título nas Contas a pagar; programar, aprovar e pagar é lá, e as colunas
// "Nas contas a pagar", "Programado" e "Pago" acompanham o título sozinhas.
// Visual novo (etapa 20, 26/12/2026): continua quadro, e ganhou a Lista com o pedido ao lado. A escolha fica no endereço (`?ver=lista`) e é lembrada neste navegador.
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { mdiAccountOutline, mdiCalendarOutline, mdiLinkVariant, mdiPaperclip, mdiRefresh } from '@mdi/js';
import Icone from './Icone';
import { Botao, Chips, Faixa, Selo, hojeISO } from './Interface';
import { AcoesVn, BarraVn, BuscaVn, SeloVn, TituloVn, VisaoVn } from './VisualNovo';
import { CartaoDoQuadroVn, ColunaVn, QuadroVn } from './VisualNovoQuadro';
import { ItemVn, ListaDetalhe } from './VisualNovoLista';
import type { TomVn } from './VisualNovoRegras';
import { AbaFis, SobreFis } from './FiscalPecasVn';
import { SeletorEtapas, etapaInicial, useCelular } from './Celular';
import { confirmar, mostrarAviso, pedirTexto } from './Feedback';
import { intervaloVisivel } from './IntervaloVisivel';
import { useFiltroNoEndereco } from './FiltroNoEndereco';
import { reaisDoServico, veValores } from './TerceirosFluxo';
import { cancelarPedidoDePagamento, lerPagamentos, moverPagamento } from './PagamentosTerceirosDados';
import { FichaDoPagamento, ModalDoPagamento, ModalDoPasso, PassosDoPagamento } from './PagamentosTerceirosJanelas';
import {
  COLUNAS_DO_QUADRO, FILTROS_DO_QUADRO, FRASE_DA_SITUACAO, dataBR, diasNaColuna, estaNaJanelaDoQuadro, ligacoesDoPedido, ordenarDaColuna, pagamentoCombinaComABusca, passaNoFiltro, passoAte,
  resumoDosServicos, selosDoCartao, situacaoDe, somaDoValor, temArquivoDaNota, temTitulo,
} from './PagamentosTerceiros';
import type { AnexoDePagamento, Pagamento, PedidoDoPasso, SituacaoDoCartao } from './PagamentosTerceiros';
import type { UsuarioLogado } from './UsuarioLogado';
import { OPCOES_DO_FILTRO_DE_EMPRESA, TODAS_AS_EMPRESAS, filtroDeEmpresaValido, passaNoFiltroDeEmpresa } from './Empresas';
import type { FiltroDeEmpresa } from './Empresas';
import './terceiros.css';
import './visual-novo-adaptacao.css';
import './visual-novo-terceiros.css';
import './visual-novo-financeiro.css';

const quandoNaColuna = (dias: number) => (dias === 0 ? 'hoje' : `há ${dias} dia${dias > 1 ? 's' : ''}`);
const FILTROS_VALIDOS = FILTROS_DO_QUADRO.map(f => f.id);
const VISOES = [{ id: 'quadro', rotulo: 'Quadro' }, { id: 'lista', rotulo: 'Lista' }];
const CHAVE_DA_VISAO = 'acn:financeiro-pagamentos-visao';
const visaoLembrada = () => { try { return localStorage.getItem(CHAVE_DA_VISAO) === 'lista' ? 'lista' : 'quadro'; } catch { return 'quadro'; } };
const TOM_DO_SELO: Record<string, TomVn> = { erro: 'ruim', atencao: 'atencao', info: 'info', ok: 'bom' };
const PESO: TomVn[] = ['ruim', 'atencao', 'info', 'bom', 'neutro', 'prazo'];
const tomDoSelo = (s: { familia: string }): TomVn => TOM_DO_SELO[s.familia] ?? 'neutro';
/** O alerta mais grave do pedido: dá a cor da borda do cartão e o selo da linha. */
const maisGrave = <S extends { familia: string }>(selos: S[]): S | undefined => [...selos].sort((a, b) => PESO.indexOf(tomDoSelo(a)) - PESO.indexOf(tomDoSelo(b)))[0];

function Cartao({ p, anexos, anexosLidos, hoje, verValor, aoAbrir, aoComecar, aoTerminar }: {
  p: Pagamento; anexos: AnexoDePagamento[]; anexosLidos: boolean; hoje: string; verValor: boolean; aoAbrir: (p: Pagamento) => void; aoComecar: (p: Pagamento) => void; aoTerminar: () => void;
}) {
  const selos = selosDoCartao(p, anexos, hoje, anexosLidos);
  const ligacoes = ligacoesDoPedido(p);
  const n = resumoDosServicos(p).length;
  const movel = !['devolvido', 'cancelado'].includes(p.status) && !(temTitulo(p) && p.status !== 'aceito');   // devolvido e cancelado não andam mais; com título programado ou pago, só pelas Contas a pagar
  const grave = maisGrave(selos);
  const tom = grave ? tomDoSelo(grave) : 'neutro';
  return (
    <CartaoDoQuadroVn className={'acn-terc-card' + (movel ? ' arrastavel' : '')} data-pagamento={p.id} role="group" aria-label={`Pagamento ${p.numero}, ${p.favorecido}`} tom={tom === 'ruim' || tom === 'atencao' ? tom : 'neutro'}
      draggable={movel}
      onDragStart={e => { e.dataTransfer.setData('text/plain', p.id); e.dataTransfer.effectAllowed = 'move'; aoComecar(p); }}
      onDragEnd={aoTerminar}
      onAbrir={() => aoAbrir(p)}
      codigo={<span title={`Pagamento ${p.numero}`}>{p.favorecido}</span>}
      canto={<span className="acn-pgv-numero">{p.numero}</span>}
      selo={selos.length > 0 && selos.map((s, i) => <Selo key={i} familia={s.familia} title={s.dica}>{s.texto}</Selo>)}>
      <div className="acn-adp-linhas">
        <span>{n} serviço{n === 1 ? '' : 's'}{p.nota_fiscal ? ` · NF ${p.nota_fiscal}` : ''}</span>
        {ligacoes.length > 0 && <span title={ligacoes.join(', ')}><Icone path={mdiLinkVariant} size={13} /> {ligacoes.slice(0, 3).join(', ')}{ligacoes.length > 3 ? ` e mais ${ligacoes.length - 3}` : ''}</span>}
        <span title="Vencimento"><Icone path={mdiCalendarOutline} size={13} /> {p.vencimento ? `Vence ${dataBR(p.vencimento)}` : 'Sem vencimento'}</span>
        <span title="Arquivos anexados"><Icone path={mdiPaperclip} size={13} /> {anexosLidos ? `${anexos.length} arquivo${anexos.length === 1 ? '' : 's'}` : '—'}</span>
        <span title="Quem pediu"><Icone path={mdiAccountOutline} size={13} /> {p.solicitante_nome || '—'}</span>
      </div>
      <div className="acn-adp-pe">
        <span title="Há quanto tempo está nesta coluna">{quandoNaColuna(diasNaColuna(p, hoje))}</span>
        {verValor && <strong className="acn-terc-card-valor" title="Valor do pagamento">{reaisDoServico(p.valor)}</strong>}
      </div>
    </CartaoDoQuadroVn>
  );
}

export default function PagamentosTerceirosTab({ currentUser }: { currentUser: UsuarioLogado }) {
  const hoje = hojeISO();
  const verValor = veValores(currentUser);
  const [pagamentos, setPagamentos] = useState<Pagamento[]>([]);
  const [anexos, setAnexos] = useState<AnexoDePagamento[]>([]);
  const [erro, setErro] = useState<string | null>(null);
  const [erroDosAnexos, setErroDosAnexos] = useState<string | null>(null);
  const [lido, setLido] = useState(false);
  const [carregando, setCarregando] = useState(false);
  const [busca, setBusca] = useState('');
  const [filtro, setFiltro] = useFiltroNoEndereco({ tela: 'financeiro', chave: 'pagamento', padrao: 'todos', aba: 'pagamentos', validar: v => FILTROS_VALIDOS.includes(v) });
  // 04/12/2026 ("Uma operação, dois CNPJ"): tela de dinheiro tem o filtro Todas, ACN, DETECH. O cartão que ainda não diz quem paga (solicitado, em análise) só aparece em "Todas".
  const [empresaTxt, setEmpresa] = useFiltroNoEndereco({ tela: 'financeiro', chave: 'empresa', padrao: TODAS_AS_EMPRESAS, aba: 'pagamentos', validar: v => filtroDeEmpresaValido(v) });
  const empresa: FiltroDeEmpresa = filtroDeEmpresaValido(empresaTxt) ? empresaTxt : TODAS_AS_EMPRESAS;
  const [ver, setVer] = useFiltroNoEndereco({ tela: 'financeiro', chave: 'ver', padrao: useRef(visaoLembrada()).current, aba: 'pagamentos', validar: v => VISOES.some(x => x.id === v) });
  const naLista = ver === 'lista';
  const mudarVisao = (v: string) => { try { localStorage.setItem(CHAVE_DA_VISAO, v); } catch { /* sem armazenamento: vale só agora */ } setVer(v); };
  const celular = useCelular();
  const [etapaCel, setEtapaCel] = useState('');
  const [escolhido, setEscolhido] = useState<string | null>(null);   // o pedido ao lado da Lista
  const [mostrarTudo, setMostrarTudo] = useState(false);
  const [abertoId, setAbertoId] = useState<string | null>(null);
  const [passo, setPasso] = useState<{ id: string; pede: Exclude<PedidoDoPasso, 'nada'>; para: SituacaoDoCartao } | null>(null);
  const [soltarEm, setSoltarEm] = useState<string | null>(null);
  const arrastando = useRef<Pagamento | null>(null);
  const ocupado = useRef(false);
  const [gravando, setGravando] = useState(false);   // ao lado da Lista os botões ficam à vista: esperam a gravação, e mais um instante, porque o passo de volta aparece no mesmo lugar
  const montada = useRef(true);
  useEffect(() => { montada.current = true; return () => { montada.current = false; }; }, []);   // o modo de desenvolvimento monta, desmonta e monta de novo: a marca precisa voltar a true

  const ler = useCallback(async () => {
    setCarregando(true);
    const r = await lerPagamentos();
    if (!montada.current) return;
    setCarregando(false);
    if (r.erro) { setErro(r.erro); return; }   // leitura recusada: mantém o que já tinha e diz (nunca "nenhum pagamento")
    setErro(null); setErroDosAnexos(r.erroDosAnexos); setPagamentos(r.pagamentos);
    if (!r.erroDosAnexos) setAnexos(r.anexos);
    setLido(true);
  }, []);
  useEffect(() => { void ler(); const t = intervaloVisivel(() => { void ler(); }, 60000); return () => clearInterval(t); }, [ler]);

  const anexosLidos = !erroDosAnexos;
  const anexosDe = useMemo(() => {
    const m = new Map<string, AnexoDePagamento[]>();
    for (const a of anexos) { const l = m.get(a.pagamento_id); if (l) l.push(a); else m.set(a.pagamento_id, [a]); }
    return m;
  }, [anexos]);
  const doCartao = (p: Pagamento) => anexosDe.get(p.id) || [];

  const visiveis = useMemo(() => pagamentos.filter(p =>
    estaNaJanelaDoQuadro(p, hoje, mostrarTudo || filtro === 'cancelados') && passaNoFiltro(p, doCartao(p), filtro, hoje, anexosLidos) && passaNoFiltroDeEmpresa(p.empresa, empresa) && pagamentoCombinaComABusca(p, busca, '')),
  // eslint-disable-next-line react-hooks/exhaustive-deps
  [pagamentos, anexosDe, hoje, mostrarTudo, filtro, busca, anexosLidos, empresa]);

  const colunas = filtro === 'cancelados' ? [{ id: 'cancelado' as SituacaoDoCartao, rotulo: 'Cancelados', ajuda: 'Pedidos cancelados por quem pediu.', vazia: 'Nenhum pedido cancelado.' }] : COLUNAS_DO_QUADRO;
  const aberto = abertoId ? pagamentos.find(p => p.id === abertoId) || null : null;
  const noPasso = passo ? pagamentos.find(p => p.id === passo.id) || null : null;
  const emAberto = pagamentos.filter(p => ['solicitado', 'em_analise', 'aceito', 'programado'].includes(p.status));
  const semNota = anexosLidos ? emAberto.filter(p => !temArquivoDaNota(doCartao(p))).length : null;

  /** Grava o passo. Devolve a frase do erro (para a janela do passo mostrar) ou null quando deu certo. */
  const gravarPasso = async (p: Pagamento, para: SituacaoDoCartao, dados: Record<string, string>): Promise<string | null> => {
    if (ocupado.current) return 'Espere o passo anterior terminar.';
    ocupado.current = true; setGravando(true);
    try {
      const r = await moverPagamento(p.id, situacaoDe(p), para, dados);
      if (!r.ok) {
        if (r.reler) { await ler(); return `${r.erro.replace(/\s*Atualize a tela\.?\s*$/i, '')} O quadro já foi atualizado: confira onde o cartão está.`; }
        return r.erro;
      }
      setPagamentos(l => l.map(x => (x.id === p.id ? r.dados : x)));
      mostrarAviso(para === 'aceito' ? `${p.numero} aceito: virou o título ${r.dados.titulo_numero || ''} nas Contas a pagar, onde se programa, aprova e paga.`
        : `${p.numero} foi para "${FRASE_DA_SITUACAO[para]}".`, 'ok');
      if (para === 'devolvido' && temTitulo(p)) await ler();   // o banco devolveu pelo título: relê para ver o cartão como ficou
      return null;
    } finally { ocupado.current = false; setTimeout(() => { if (montada.current && !ocupado.current) setGravando(false); }, 600); }
  };

  /** Pede ao quadro para levar o cartão: grava direto quando o passo não pede nada, senão abre a janela do dado. */
  const levar = (p: Pagamento, para: SituacaoDoCartao) => {
    const via = passoAte(situacaoDe(p), para, temTitulo(p));
    if (!via.pode) { mostrarAviso(via.porque, 'atencao'); return; }
    if (via.pede === 'nada') { void gravarPasso(p, para, {}).then(e => { if (e) mostrarAviso(e, 'erro'); }); return; }
    setPasso({ id: p.id, pede: via.pede, para });
  };

  const soltar = (e: React.DragEvent, coluna: SituacaoDoCartao) => {
    e.preventDefault(); setSoltarEm(null);
    const p = arrastando.current; arrastando.current = null;
    if (p && situacaoDe(p) !== coluna) levar(p, coluna);
  };

  const cancelar = async (p: Pagamento) => {
    const motivo = await pedirTexto(`Cancelar o pedido ${p.numero}? Diga o motivo (pelo menos 5 letras). O serviço volta a poder ser pedido de novo.`);
    if (motivo === null) return;
    if (motivo.trim().length < 5) { mostrarAviso('Diga o motivo do cancelamento (pelo menos 5 letras).', 'atencao'); return; }
    if (!(await confirmar(`Cancelar o pedido de pagamento ${p.numero}?`))) return;
    const r = await cancelarPedidoDePagamento(p.id, motivo.trim());
    if (!r.ok) { mostrarAviso(r.erro, 'erro'); if (r.reler) await ler(); return; }
    setPagamentos(l => l.map(x => (x.id === p.id ? r.dados : x)));
    setAbertoId(null);
    mostrarAviso(`Pedido ${p.numero} cancelado.`, 'ok');
  };

  const ajuda = <p className="acn-ajuda acn-pgv-ajuda" data-ajuda-p4="1">Aqui o Financeiro confere e <strong>aceita</strong> o pedido, escolhendo a empresa que paga: ele vira um título nas <strong>Contas a pagar</strong>, onde se programa, aprova e paga. As colunas "Programado" e "Pago" acompanham o título sozinhas.</p>;
  const prontas = colunas.map(col => ({ col, cartoes: ordenarDaColuna(visiveis.filter(p => situacaoDe(p) === col.id), col.id) }));
  const coluna = ({ col, cartoes }: typeof prontas[number]) => (
    <ColunaVn key={col.id} titulo={col.rotulo} ajuda={col.ajuda} contagem={cartoes.length} className="acn-terc-coluna" data-coluna={col.id} alvo={soltarEm === col.id}
      extra={verValor && cartoes.length > 0 ? <span className="acn-pgv-soma" title="A soma do valor dos pedidos desta coluna">{reaisDoServico(somaDoValor(cartoes))}</span> : undefined}
      onDragOver={e => { e.preventDefault(); if (soltarEm !== col.id) setSoltarEm(col.id); }}
      onDragLeave={e => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setSoltarEm(null); }}
      onDrop={e => soltar(e, col.id)}>
      {cartoes.map(p => (
        <Cartao key={p.id} p={p} anexos={doCartao(p)} anexosLidos={anexosLidos} hoje={hoje} verValor={verValor} aoAbrir={x => setAbertoId(x.id)}
          aoComecar={x => { arrastando.current = x; }} aoTerminar={() => { arrastando.current = null; setSoltarEm(null); }} />
      ))}
      {cartoes.length === 0 && <p className="acn-adp-vazio">{col.vazia}</p>}
    </ColunaVn>
  );
  const quadro = () => {
    // no celular, uma etapa por vez (as outras ficam na faixa, com a contagem)
    if (celular && prontas.length > 1) {
      const etapas = prontas.map(x => ({ id: x.col.id, titulo: x.col.rotulo, total: x.cartoes.length }));
      const ativa = etapas.some(e => e.id === etapaCel) ? etapaCel : etapaInicial(etapas);
      return (
        <div className="acn-adp-celular">
          <SeletorEtapas etapas={etapas} ativa={ativa} onChange={setEtapaCel} />
          <QuadroVn rotulo="Pagamentos por etapa" className="acn-terc-quadro">{prontas.filter(x => x.col.id === ativa).map(coluna)}</QuadroVn>
        </div>
      );
    }
    return <QuadroVn rotulo="Pagamentos por etapa" className="acn-terc-quadro" data-colunas={colunas.length}>{prontas.map(coluna)}</QuadroVn>;
  };
  // no celular a etapa é escolhida uma vez, na primeira leitura: buscar ou mover um cartão não troca a etapa sozinho
  const primeiraEtapa = lido ? etapaInicial(prontas.map(x => ({ id: x.col.id, total: x.cartoes.length }))) : '';
  useEffect(() => { if (primeiraEtapa) setEtapaCel(e => e || primeiraEtapa); }, [primeiraEtapa]);
  const naOrdem = prontas.flatMap(x => x.cartoes);
  const lista = () => (
    <ListaDetalhe<Pagamento> itens={naOrdem} chave={p => p.id} escolhido={escolhido} onEscolher={setEscolhido} rotulo="lista de pedidos" avisoFora={erro ? null : undefined}
      grupos={colunas.map(c => ({ id: c.id, rotulo: c.rotulo, fechado: (c.id === 'pago' || c.id === 'devolvido') && !busca.trim() }))} grupoDe={situacaoDe}
      ferramentas={<SobreFis>{ajuda}</SobreFis>}
      linha={p => {
        const grave = maisGrave(selosDoCartao(p, doCartao(p), hoje, anexosLidos));
        const n = resumoDosServicos(p).length;
        return (
          <ItemVn codigo={p.numero} selo={grave && <SeloVn tom={tomDoSelo(grave)} title={grave.dica}>{grave.texto}</SeloVn>} titulo={p.favorecido}
            sub={[`${n} serviço${n === 1 ? '' : 's'}`, p.nota_fiscal && `NF ${p.nota_fiscal}`, p.vencimento ? `vence ${dataBR(p.vencimento)}` : 'sem vencimento'].filter(Boolean).join(' · ')}
            extra={verValor && <span className="acn-cap-item"><strong className="acn-num">{reaisDoServico(p.valor)}</strong></span>} />
        );
      }}
      aviso={naOrdem.length ? undefined : <div className="acn-empty">Nenhum pedido com este filtro.</div>}
      detalhe={item => {
        const p = pagamentos.find(x => x.id === item.id) ?? item;   // a última leitura, mesmo do que o filtro esconde
        return (<>
          <TituloVn sub={`${p.numero} · pedido por ${p.solicitante_nome || '—'}`}>{p.favorecido}</TituloVn>
          <FichaDoPagamento pagamento={p} anexosDaTela={doCartao(p)} hoje={hoje} verValor={verValor} currentUser={currentUser} aoAnexou={() => void ler()}
            passos={<AcoesVn><PassosDoPagamento pagamento={p} gravando={gravando} aoMover={para => levar(p, para)} aoCancelar={() => void cancelar(p)} /></AcoesVn>} />
        </>);
      }}
      semEscolha={<div className="acn-pcp-inicio acn-cap-inicio"><p>Escolha um pedido para ver os dados para pagar, a nota e os passos.</p>{ajuda}</div>} />
  );

  return (
    <AbaFis className="acn-cap-aba acn-tcv acn-pgv" rola={!naLista && celular} aberta={!!escolhido && naLista} barra={(
      <BarraVn direita={<>
        <Botao pequeno variante="secundario" icone={mdiRefresh} disabled={carregando} onClick={() => void ler()}>{carregando ? 'Atualizando…' : 'Atualizar'}</Botao>
        <VisaoVn ativo={naLista ? 'lista' : 'quadro'} onChange={mudarVisao} itens={VISOES} />
      </>}>
        <BuscaVn valor={busca} onChange={setBusca} aria-label="Buscar pagamentos" dica="Favorecido, número, nota, OP…" title="Buscar por favorecido, número, nota, OP, solicitante…" />
        <Chips rotulo="Empresa que paga" ativo={empresa} onChange={(id: string) => setEmpresa(id || TODAS_AS_EMPRESAS)} itens={OPCOES_DO_FILTRO_DE_EMPRESA.map(o => ({ id: o.id, rotulo: o.rotulo }))} />
        <div className="acn-pgv-filtros">
          <Chips rotulo="Filtrar pagamentos" ativo={filtro} onChange={(id: string) => setFiltro(id || 'todos')} itens={FILTROS_DO_QUADRO} />
          <label className="acn-pgv-tudo"><input type="checkbox" checked={mostrarTudo} onChange={e => setMostrarTudo(e.target.checked)} /> Mostrar tudo (pagos e devolvidos há mais de 30 dias)</label>
        </div>
      </BarraVn>
    )} faixas={<>
      {erro && <Faixa tom="erro" acao={<Botao pequeno onClick={() => void ler()}>Tentar de novo</Botao>}>Não foi possível ler os pagamentos: {erro}. {lido ? 'O quadro mostra o que foi lido da última vez.' : ''}</Faixa>}
      {!erro && erroDosAnexos && <Faixa tom="atencao">Não foi possível ler os arquivos dos pedidos ({erroDosAnexos}): os cartões dizem "Nota não conferida" em vez de "Sem nota fiscal".</Faixa>}
      {lido && semNota !== null && semNota > 0 && filtro !== 'sem-nota' && (
        <Faixa tom="erro" acao={<Botao pequeno onClick={() => setFiltro('sem-nota')}>Ver quais</Botao>}>{semNota} pedido{semNota === 1 ? '' : 's'} em aberto sem o arquivo da nota fiscal.</Faixa>
      )}
      {!naLista && (celular ? <SobreFis>{ajuda}</SobreFis> : ajuda)}
    </>}>
      {!lido && !erro && <div className="acn-empty">Lendo os pagamentos…</div>}
      {lido && (naLista ? lista() : quadro())}
      {aberto && (
        <ModalDoPagamento pagamento={aberto} anexosDaTela={doCartao(aberto)} hoje={hoje} verValor={verValor} currentUser={currentUser}
          aoMover={para => { setAbertoId(null); levar(aberto, para); }} aoCancelar={() => void cancelar(aberto)} aoAnexou={() => void ler()} onClose={() => setAbertoId(null)} />
      )}
      {passo && noPasso && (
        <ModalDoPasso pagamento={noPasso} pede={passo.pede} para={passo.para} hoje={hoje} onClose={() => setPasso(null)}
          aoConfirmar={async dados => { const e = await gravarPasso(noPasso, passo.para, dados); if (!e) setPasso(null); return e; }} />
      )}
    </AbaFis>
  );
}
