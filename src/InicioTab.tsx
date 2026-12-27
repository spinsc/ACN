// ────────────────────────────────────────────────────────────────────────────────────────────────────────────
// TELA INÍCIO (09/11/2026, pedido do RH: um lugar para postar a imagem dos aniversariantes do mês). É a tela em que o sistema abre; o Dashboard geral continua no menu (grupo Dashboard).
// Decidido com o usuário: quem posta é quem tem a marca "Pode postar na tela Início" no cadastro de usuários (e o Admin); o tempo é o de Palhoça/SC; a tela foi feita completa de uma vez.
// As regras (o que está no ar, ordem, feriados, tempo) estão em InicioModelo.ts; a leitura e a gravação em InicioDados.ts; a janela de postar em InicioGerenciar.tsx.
// Etapa 25 do visual novo (27/12/2026): "O que resolver primeiro" vem no alto (R11 do PLANO_VISUAL_NOVO.md), com o que está pendente na frente; o carrossel e os cartões embaixo. Visual: inicio.css.
// Cada cartão lê o que é dele e falha sozinho: se o tempo ou os aniversariantes não vierem, o carrossel e os outros cartões continuam.
// ────────────────────────────────────────────────────────────────────────────────────────────────────────────
import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import Icone from './Icone';
import { Botao, Selo, Faixa, diaISO, diaBR } from './Interface';
import { TelaVn, TituloVn, ParteVn, CartaoVn } from './VisualNovo';
import { lerVendasEsperando, type LeituraDasVendas } from './VendasEsperandoDados';
import { idadeEmPalavras } from './VendasEsperando';
import { mostrarAviso } from './Feedback';
import { podePostarNoInicio } from './utils/permissoes';
import {
  SEGUNDOS_POR_SLIDE, slidesDoCarrossel, proximasDatas, rotuloDoAniversario, iniciais, nomeProprio, primeiroNome, saudacao, dataPorExtenso, semanaIso,
  diaDoMes, mesCurto, nomeDoMes, avisoDaCoberturaDosAniversarios, CIDADE_DO_CLIMA, type ClimaMontado, type DataDaEmpresa, type Slide,
} from './InicioModelo';
import { lerSlides, enderecosDasImagens, lerDatas, lerAniversariantesDoMes, lerCoberturaDosAniversarios, type Aniversariante } from './InicioDados';
import { lerClima } from './InicioClima';
import InicioGerenciar from './InicioGerenciar';
import './inicio.css';
import { mdiSendOutline,
  mdiChevronLeft, mdiChevronRight, mdiPause, mdiPlay, mdiFullscreen, mdiFullscreenExit, mdiPencilOutline, mdiAt, mdiClipboardSearchOutline, mdiBellOutline, mdiCartCheck, mdiClipboardTextOutline, mdiRefresh,
  mdiWeatherSunny, mdiWeatherPartlyCloudy, mdiWeatherCloudy, mdiWeatherRainy, mdiWeatherLightningRainy, mdiWeatherFog, mdiWeatherSnowy, mdiViewDashboardOutline,
  mdiFileDocumentPlusOutline, mdiFormatListChecks, mdiCalendarOutline, mdiBookOpenPageVariantOutline, mdiMagnify, mdiImageOutline, mdiAlertOutline,
} from '@mdi/js';
import type { UsuarioLogado } from './UsuarioLogado';

const ICONE_DO_CLIMA: Record<string, string> = { sol: mdiWeatherSunny, sol_nuvem: mdiWeatherPartlyCloudy, nuvem: mdiWeatherCloudy, chuva: mdiWeatherRainy, tempestade: mdiWeatherLightningRainy, neblina: mdiWeatherFog, neve: mdiWeatherSnowy };
const IconeDoClima = ({ icone, size = 28 }: { icone: string; size?: number }) => <span className={`acn-ini-clima-icone ${icone}`}><Icone path={ICONE_DO_CLIMA[icone] || mdiWeatherCloudy} size={size} /></span>;

// ── o carrossel ──────────────────────────────────────────────────────────────────────────────────────────
/** O foco veio do teclado? (`:focus-visible`). Navegador que não conhece o seletor: trata como teclado, o lado seguro (o carrossel para). */
const focoDoTeclado = (el: EventTarget): boolean => { try { return el instanceof Element && el.matches(':focus-visible'); } catch { return true; } };

function Carrossel({ slides, enderecos, aoAbrir, aoFalharImagem, podePostar, aoGerenciar }: {
  slides: Slide[]; enderecos: Record<string, string>; aoAbrir: (s: Slide) => void; aoFalharImagem: () => void; podePostar: boolean; aoGerenciar: () => void;
}) {
  const n = slides.length;
  const [i, setI] = useState(0);
  const [pausaMouse, setPausaMouse] = useState(false);
  const [pausaFoco, setPausaFoco] = useState(false);
  const [pausaManual, setPausaManual] = useState(false);
  const [cheia, setCheia] = useState(false);
  const caixa = useRef<HTMLDivElement>(null);
  const toque = useRef<number | null>(null);
  // quem pediu menos movimento no sistema operacional não leva a passagem automática (as setas e os pontos continuam)
  const reduzir = useMemo(() => { try { return !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches; } catch { return false; } }, []);
  const parado = pausaMouse || pausaFoco || pausaManual || reduzir;
  const ir = useCallback((k: number) => setI(((k % n) + n) % n), [n]);

  useEffect(() => { if (i >= n) setI(0); }, [n, i]);
  useEffect(() => {
    if (n < 2 || parado) return;
    const t = setTimeout(() => setI(x => (x + 1) % n), SEGUNDOS_POR_SLIDE * 1000);
    return () => clearTimeout(t);
  }, [i, n, parado]);
  useEffect(() => {
    const h = () => setCheia(document.fullscreenElement === caixa.current);
    document.addEventListener('fullscreenchange', h);
    return () => document.removeEventListener('fullscreenchange', h);
  }, []);

  const atual: Slide | undefined = slides[Math.min(i, n - 1)];
  const alternarTelaCheia = () => {
    try { if (document.fullscreenElement) document.exitFullscreen(); else caixa.current?.requestFullscreen?.(); }
    catch { mostrarAviso('Não foi possível abrir em tela cheia neste navegador.'); }
  };
  const podeTelaCheia = typeof document !== 'undefined' && !!document.fullscreenEnabled;

  return (
    <div className="acn-ini-carrossel-card">
      {/* Pausa só pelo MOUSE em cima e pelo foco do TECLADO (09/11/2026): o toque no celular dispara "mouse em cima" de mentira e o clique numa seta ou ponto deixa o foco nele; sem essa distinção,
          o primeiro toque nos cantos da imagem deixava o carrossel parado até a pessoa tocar fora. Quem quer parar de vez usa o botão de pausa ("1 de 5"). */}
      <div ref={caixa} className="acn-ini-carrossel" tabIndex={0} role="region" aria-roledescription="carrossel" aria-label="Imagens e comunicados"
        onPointerEnter={e => { if (e.pointerType === 'mouse') setPausaMouse(true); }} onPointerLeave={e => { if (e.pointerType === 'mouse') setPausaMouse(false); }}
        onFocus={e => setPausaFoco(focoDoTeclado(e.target))} onBlur={() => setPausaFoco(false)}
        onKeyDown={e => { if (e.key === 'ArrowLeft') { e.preventDefault(); ir(i - 1); } else if (e.key === 'ArrowRight') { e.preventDefault(); ir(i + 1); } }}
        onTouchStart={e => { toque.current = e.touches[0]?.clientX ?? null; }}
        onTouchEnd={e => { const x0 = toque.current; toque.current = null; const x1 = e.changedTouches[0]?.clientX; if (x0 != null && x1 != null && Math.abs(x1 - x0) > 50) ir(i + (x1 < x0 ? 1 : -1)); }}>
        <div className="acn-ini-janela" aria-live={parado ? 'polite' : 'off'}>
          <div className="acn-ini-faixa" style={{ transform: `translateX(-${i * 100}%)` }}>
            {slides.map((s, k) => {
              const url = enderecos[s.imagem_path];
              const abre = s.link_tipo && s.link_tipo !== 'nenhum' && s.link_destino;
              const conteudo = url
                ? <img src={url} alt={s.titulo} draggable={false} onError={aoFalharImagem} />
                : <div className="acn-ini-sem-imagem">{s.titulo}</div>;
              return (
                <div key={s.id} className="acn-ini-slide" role="group" aria-roledescription="slide" aria-label={`${k + 1} de ${n}`} aria-hidden={k !== i}>
                  {abre
                    ? <button type="button" className="acn-ini-slide-link" tabIndex={k === i ? 0 : -1} aria-label={`${s.titulo}: abrir`} onClick={() => aoAbrir(s)}>{conteudo}</button>
                    : conteudo}
                </div>
              );
            })}
          </div>
          {n > 1 && <button type="button" className="acn-ini-seta e" aria-label="Slide anterior" onClick={() => ir(i - 1)}><Icone path={mdiChevronLeft} size={24} /></button>}
          {n > 1 && <button type="button" className="acn-ini-seta d" aria-label="Próximo slide" onClick={() => ir(i + 1)}><Icone path={mdiChevronRight} size={24} /></button>}
          {podeTelaCheia && <button type="button" className="acn-ini-tela-cheia" aria-label={cheia ? 'Sair da tela cheia' : 'Abrir em tela cheia (para a TV)'} title={cheia ? 'Sair da tela cheia' : 'Tela cheia (para a TV)'} onClick={alternarTelaCheia}><Icone path={cheia ? mdiFullscreenExit : mdiFullscreen} size={20} /></button>}
          {n > 1 && (
            <div className="acn-ini-base">
              <div className="acn-ini-pontos">
                {slides.map((s, k) => <button key={s.id} type="button" className="acn-ini-ponto" aria-label={`Ir para o slide ${k + 1}: ${s.titulo}`} aria-current={k === i} onClick={() => ir(k)} />)}
              </div>
              <button type="button" className="acn-ini-contador" aria-label={pausaManual ? 'Voltar a passar os slides sozinho' : 'Parar de passar os slides sozinho'} onClick={() => setPausaManual(p => !p)}>
                <Icone path={pausaManual || reduzir ? mdiPlay : mdiPause} size={14} />{Math.min(i, n - 1) + 1} de {n}
              </button>
            </div>
          )}
        </div>
      </div>
      <div className="acn-ini-rodape">
        {atual?.area && <Selo familia="marca" ponto={false}>{atual.area}</Selo>}
        <span className="texto">{atual?.legenda || atual?.titulo}</span>
        {atual?.exibir_ate && <Selo familia="neutro" ponto={false}>no ar até {diaBR(atual.exibir_ate).slice(0, 5)}</Selo>}
        {podePostar && <span className="cresce"><Botao pequeno icone={mdiPencilOutline} onClick={aoGerenciar}>Gerenciar slides</Botao></span>}
      </div>
    </div>
  );
}

// ── a tela ───────────────────────────────────────────────────────────────────────────────────────────────
type Acao = () => void;
export default function InicioTab({ currentUser, podeAbrir, irPara, contagens, abrir, abasParaLink }: {
  currentUser: UsuarioLogado; podeAbrir: (id: string) => boolean; irPara: (id: string) => void;
  /** `null` = a pessoa não cuida disso, e a linha não aparece */
  contagens: { mencoes: number; analises: number; avisos: number; comprasEsperando: number | null; pcp: number | null; pcpTexto: string };
  abrir: { mencoes: Acao; analises: Acao; avisos: Acao }; abasParaLink: { id: string; label: string }[];
}) {
  const [agora, setAgora] = useState(() => new Date());
  useEffect(() => { const t = setInterval(() => setAgora(new Date()), 60000); return () => clearInterval(t); }, []);
  const hoje = diaISO(agora);
  const podePostar = podePostarNoInicio(currentUser);   // botões de editar: só o Admin e quem tem a marca no cadastro; ver o carrossel é de todos

  const [slides, setSlides] = useState<{ todos: Slide[]; carregando: boolean; erro: string }>({ todos: [], carregando: true, erro: '' });
  const [enderecos, setEnderecos] = useState<Record<string, string>>({});
  const [datas, setDatas] = useState<{ lista: DataDaEmpresa[]; erro: string }>({ lista: [], erro: '' });
  const [aniv, setAniv] = useState<{ lista: Aniversariante[]; erro: string; carregando: boolean }>({ lista: [], erro: '', carregando: true });
  const [cobertura, setCobertura] = useState<{ ativos: number; com_nascimento: number } | null | undefined>(null);   // quantas pessoas ativas têm a data de nascimento (só quem edita a lê: o aviso é para o RH)
  const [clima, setClima] = useState<{ clima?: ClimaMontado; antigo?: boolean; carregando: boolean }>({ carregando: true });
  const [gerenciando, setGerenciando] = useState(false);
  // PLANO_COMERCIAL 2.2: as vendas que esperam a liberação ao Fiscal, para quem abre o Comercial
  const [vendas, setVendas] = useState<LeituraDasVendas | null>(null);
  const veComercial = podeAbrir('crm');
  useEffect(() => { if (veComercial) lerVendasEsperando(currentUser).then(setVendas); else setVendas(null); }, [veComercial, currentUser?.id]);

  const carregarSlides = useCallback(async () => {
    const r = await lerSlides();
    if (r.erro) { const erro = r.erro; setSlides(s => ({ ...s, carregando: false, erro })); return; }
    setSlides({ todos: r.lista, carregando: false, erro: '' });
    const doDia = slidesDoCarrossel(r.lista, diaISO(new Date()));
    const e = await enderecosDasImagens(doDia.map((s) => s.imagem_path));
    setEnderecos(e.mapa);
    if (e.erro) setSlides(s => ({ ...s, erro: 'Não foi possível abrir as imagens do carrossel (' + e.erro + ').' }));
  }, []);
  const carregarOutros = useCallback(async () => {
    // o número de pessoas sem a data de nascimento só interessa a quem edita (o RH): os outros nem fazem a leitura
    const [d, a, c] = await Promise.all([lerDatas(diaISO(new Date())), lerAniversariantesDoMes(), podePostar ? lerCoberturaDosAniversarios() : Promise.resolve(null)]);
    setDatas({ lista: d.lista, erro: d.erro || '' });
    setAniv({ lista: a.lista, erro: a.erro || '', carregando: false });
    setCobertura(c && !c.erro ? c.cobertura : null);   // sem número que se possa usar, sem aviso (nunca inventa)
  }, [podePostar]);
  const carregarClima = useCallback(async (forcar = false) => {
    if (forcar) setClima(c => ({ ...c, carregando: true }));
    const r = await lerClima({ forcar });
    setClima({ ...r, carregando: false });
  }, []);

  useEffect(() => {
    carregarSlides(); carregarOutros(); carregarClima();
    // os endereços das imagens valem 1 hora: a cada 30 minutos a tela pede de novo (e já traz slide novo e dado novo)
    const t = setInterval(() => { carregarSlides(); carregarOutros(); carregarClima(); }, 30 * 60 * 1000);
    return () => clearInterval(t);
  }, [carregarSlides, carregarOutros, carregarClima]);

  const noAr = useMemo(() => slidesDoCarrossel(slides.todos, hoje), [slides.todos, hoje]);
  // a imagem que não abre (endereço vencido) pede os endereços de novo, no máximo uma vez por minuto
  const ultimaRenovacao = useRef(0);
  const aoFalharImagem = useCallback(() => { if (Date.now() - ultimaRenovacao.current < 60000) return; ultimaRenovacao.current = Date.now(); carregarSlides(); }, [carregarSlides]);

  const abrirSlide = (s: Slide) => {
    if (!s.link_destino) return;
    if (s.link_tipo === 'aba') {
      if (!podeAbrir(s.link_destino)) { mostrarAviso('Você não tem acesso a essa tela. Peça a liberação a um Admin.', 'atencao'); return; }
      irPara(s.link_destino);
    } else if (s.link_tipo === 'url') window.open(s.link_destino, '_blank', 'noopener,noreferrer');
  };

  const proximos = useMemo(() => proximasDatas(hoje, datas.lista, { limite: 5, dias: 60 }), [hoje, datas.lista]);
  const hora = agora.getHours();
  const nome = primeiroNome(currentUser?.nome);
  const atalhos = [
    { id: 'ajustes', rotulo: 'Nova demanda', icone: mdiFileDocumentPlusOutline, vai: () => irPara('ajustes') },
    { id: 'minhas_solicitacoes', rotulo: 'Minhas solicitações', icone: mdiFormatListChecks, vai: () => irPara('minhas_solicitacoes') },
    { id: 'calendario', rotulo: 'Calendário', icone: mdiCalendarOutline, vai: () => irPara('calendario') },
    { id: 'manuais', rotulo: 'Manuais', icone: mdiBookOpenPageVariantOutline, vai: () => irPara('manuais') },
    { id: '*', rotulo: 'Buscar OP, OS, cliente', icone: mdiMagnify, vai: () => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true })) },
    { id: 'dashboard', rotulo: 'Dashboard geral', icone: mdiViewDashboardOutline, vai: () => irPara('dashboard') },
  ].filter(a => a.id === '*' || podeAbrir(a.id));

  type Linha = { chave: string; rotulo: string; texto: string; n: number; icone: string; vai: Acao; naoLido?: boolean };
  const linhaDasVendas: Linha[] = vendas && (vendas.erro || vendas.resumo.vendas) ? [{
    chave: 'liberar', rotulo: 'Liberar ao Fiscal', icone: mdiSendOutline, naoLido: !!vendas.erro,
    texto: vendas.erro ? 'não foi possível contar' : `venda${vendas.resumo.vendas === 1 ? '' : 's'}${vendas.todas ? '' : vendas.resumo.vendas === 1 ? ' sua' : ' suas'} esperando${vendas.resumo.dias !== null ? `, a mais antiga ${idadeEmPalavras(vendas.resumo.dias)}` : ''}`,
    n: vendas.erro ? 0 : vendas.resumo.vendas,
    vai: () => { window.__acnDeepLink = { contexto: 'crm_liberacao', contextoId: '' }; irPara('crm'); },
  }] : [];
  const todas: Linha[] = [
    ...linhaDasVendas,
    { chave: 'mencoes', rotulo: 'Menções', texto: 'pendentes para você', n: contagens.mencoes, vai: abrir.mencoes, icone: mdiAt },
    { chave: 'analises', rotulo: 'Análises', texto: 'entre setores, do seu setor', n: contagens.analises, vai: abrir.analises, icone: mdiClipboardSearchOutline },
    { chave: 'avisos', rotulo: 'Avisos', texto: 'das OPs e das compras', n: contagens.avisos, vai: abrir.avisos, icone: mdiBellOutline },
    ...(contagens.pcp != null ? [{ chave: 'pcp', rotulo: 'PCP', texto: `OPs esperando o PCP${contagens.pcpTexto ? ', ' + contagens.pcpTexto : ''}`, n: contagens.pcp, vai: () => irPara('pcp'), icone: mdiClipboardTextOutline }] : []),
    ...(contagens.comprasEsperando != null ? [{ chave: 'compras', rotulo: 'Compras', texto: 'esperando a sua aprovação', n: contagens.comprasEsperando, vai: () => irPara('compras'), icone: mdiCartCheck }] : []),
  ];
  // o que está pendente vem na frente; o resto continua à vista, apagado
  const pende = (l: Linha) => l.naoLido || l.n > 0;
  const linhasDeHoje = [...todas.filter(pende), ...todas.filter(l => !pende(l))];

  const c = clima.clima;
  return (
    <TelaVn rola className="acn-ini">
      <TituloVn sub={`${dataPorExtenso(hoje)} · semana ${semanaIso(hoje)}`} acoes={<>
        {c && <span className="acn-ini-chip" title={`Previsão para ${CIDADE_DO_CLIMA.nome}`}><IconeDoClima icone={c.agora.icone} size={18} />{c.agora.temp}° · {c.agora.texto.toLowerCase()}</span>}
        {podeAbrir('dashboard') && <Botao icone={mdiViewDashboardOutline} onClick={() => irPara('dashboard')}>Dashboard geral</Botao>}
      </>}>{`${saudacao(hora)}${nome ? ', ' + nome : ''}`}</TituloVn>

      <ParteVn titulo="O que resolver primeiro">
        <div className="acn-ini-primeiro">
          {linhasDeHoje.map(l => (
            <button key={l.chave} type="button" className="acn-ini-linha-botao" data-tom={l.naoLido ? 'ruim' : pende(l) ? undefined : 'zero'} onClick={l.vai}>
              <Icone path={l.naoLido ? mdiAlertOutline : l.icone} size={22} />
              <span className="texto"><b>{l.rotulo}</b><small>{pende(l) ? l.texto : 'nada pendente'}</small></span>
              <span className="numero">{l.naoLido ? '!' : l.n}</span>
            </button>
          ))}
        </div>
      </ParteVn>

      <div className="acn-ini-grade">
        <div className="acn-ini-col">
          {slides.erro && <Faixa tom="erro" acao={<Botao pequeno icone={mdiRefresh} onClick={carregarSlides}>Tentar de novo</Botao>}>Não foi possível ler o carrossel: {slides.erro}</Faixa>}
          {noAr.length > 0
            ? <Carrossel slides={noAr} enderecos={enderecos} aoAbrir={abrirSlide} aoFalharImagem={aoFalharImagem} podePostar={podePostar} aoGerenciar={() => setGerenciando(true)} />
            : (
              <div className="acn-ini-carrossel-card">
                <div className="acn-ini-vazio">
                  <Icone path={mdiImageOutline} size={40} />
                  <strong>{slides.carregando ? 'Carregando…' : `Bem-vindo(a) ao sistema da ACN Sinal Verde${nome ? ', ' + nome : ''}`}</strong>
                  {/* com a leitura recusada a faixa vermelha acima já diz o que houve: não afirmar "não há imagem" (pode haver) nem abrir a postagem sobre uma lista que não foi lida (a ordem dos slides sairia errada) */}
                  {!slides.carregando && !slides.erro && <p>{podePostar ? 'Ainda não há nenhuma imagem no ar. Poste a primeira (por exemplo, os aniversariantes do mês) e ela aparece aqui para todo mundo.' : 'Quando houver comunicados em imagem, eles passam aqui.'}</p>}
                  {!slides.carregando && !slides.erro && podePostar && <Botao variante="primario" icone={mdiPencilOutline} onClick={() => setGerenciando(true)}>Postar um slide</Botao>}
                </div>
              </div>
            )}

          <div className="acn-ini-dois">
            {/* 11/11/2026 (pedido do usuário): o cartão "Novidades do sistema" saiu; as novidades continuam nos Avisos do cabeçalho */}
            <CartaoVn titulo="Próximos dias">
              {datas.erro && <Faixa tom="erro">Não foi possível ler as datas da empresa: {datas.erro} Os feriados continuam valendo.</Faixa>}
              <div className="acn-ini-lista">
                {proximos.map((p, k) => (
                  <div key={k} className="acn-ini-item">
                    <div className="acn-ini-dia"><span>{mesCurto(p.data)}</span><b>{diaDoMes(p.data)}</b></div>
                    <div className="texto"><b>{p.titulo}</b><small>{p.detalhe}</small></div>
                  </div>
                ))}
              </div>
            </CartaoVn>

            <CartaoVn titulo="Atalhos">
              <div className="acn-ini-atalhos">
                {atalhos.map(a => <button key={a.id} type="button" className="acn-ini-atalho" onClick={a.vai}><Icone path={a.icone} size={20} />{a.rotulo}</button>)}
              </div>
            </CartaoVn>
          </div>
        </div>

        <div className="acn-ini-col">
          <CartaoVn titulo="Previsão do tempo" extra={<span className="acn-ini-extra">{CIDADE_DO_CLIMA.nome}</span>}>
            {clima.carregando && !c && <div className="acn-ini-fraco">Carregando…</div>}
            {!clima.carregando && !c && <Faixa tom="atencao" acao={<Botao pequeno icone={mdiRefresh} onClick={() => carregarClima(true)}>Tentar de novo</Botao>}>A previsão do tempo está indisponível agora.</Faixa>}
            {c && (<>
              {clima.antigo && <div className="acn-ini-fraco">Mostrando a última previsão guardada: o serviço não respondeu agora.</div>}
              <div className="acn-ini-clima-topo">
                <IconeDoClima icone={c.agora.icone} size={48} />
                <span className="temp">{c.agora.temp}°</span>
                <div className="texto"><b>{c.agora.texto}</b><br />máx {c.agora.max}° · mín {c.agora.min}°<br />{c.agora.chuva != null ? `chuva ${c.agora.chuva}% · ` : ''}vento {c.agora.vento} km/h</div>
              </div>
              <div className="acn-ini-dias">
                {c.dias.map(d => <div key={d.data} title={d.texto}><b>{d.rotulo}</b><IconeDoClima icone={d.icone} size={26} /><span>{d.max}° / {d.min}°</span></div>)}
              </div>
            </>)}
          </CartaoVn>

          {/* o MÊS inteiro, em ordem de dia (pedido do usuário em 09/11/2026: "deve aparecer todos os aniversariantes do mês"). Quem já fez aniversário no mês aparece com o dia, mais apagado */}
          <CartaoVn titulo={`Aniversariantes de ${nomeDoMes(hoje)}`} extra={aniv.lista.length > 0 && <Selo familia="marca" ponto={false}>{aniv.lista.length}</Selo>}>
            {aniv.erro && <Faixa tom="erro">Não foi possível ler os aniversariantes: {aniv.erro}</Faixa>}
            {!aniv.erro && !aniv.carregando && !aniv.lista.length && <div className="acn-ini-fraco">Ninguém faz aniversário em {nomeDoMes(hoje)} no cadastro do RH.</div>}
            <div className="acn-ini-lista">
              {aniv.lista.map((a, k) => (
                <div key={k} className={`acn-ini-item${a.em_dias < 0 ? ' passado' : ''}`}>
                  <span className={`acn-ini-avatar${a.em_dias === 0 ? ' hoje' : ''}`}>{iniciais(nomeProprio(a.nome))}</span>
                  <div className="texto"><b>{nomeProprio(a.nome)}</b>{a.departamento && <small>{a.departamento}</small>}</div>
                  {a.em_dias === 0 ? <Selo familia="ok" ponto={false}>hoje</Selo> : <span className="acn-ini-fraco">{rotuloDoAniversario(a.em_dias, hoje)}</span>}
                </div>
              ))}
            </div>
            {/* só para quem edita (o RH): o cartão só mostra quem tem a data de nascimento no cadastro; sem o aviso, quem não aparece parece defeito do cartão */}
            {podePostar && !aniv.erro && avisoDaCoberturaDosAniversarios(cobertura) && <Faixa tom="atencao">{avisoDaCoberturaDosAniversarios(cobertura)}</Faixa>}
          </CartaoVn>
        </div>
      </div>

      {gerenciando && <InicioGerenciar currentUser={currentUser} abasParaLink={abasParaLink} aoFechar={() => setGerenciando(false)} aoMudar={() => { carregarSlides(); carregarOutros(); }} />}
    </TelaVn>
  );
}
