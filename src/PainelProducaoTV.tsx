// ─────────────────────────────────────────────────────────────────────────────
// PAINEL DE PRODUÇÃO (modo TV)
// Fica aberto num computador ligado a uma tela no chão de fábrica: ninguém
// opera, só olha. Por isso é somente leitura, com fonte grande e contraste
// alto, e se atualiza sozinho. Mostra OPs em adaptação OU serralheria em 3
// listas — Atrasados, Vencem hoje, Vencem amanhã — podendo fixar uma ou
// deixar alternando de 30 em 30 segundos.
//
// DECISÃO DE PROJETO: a lista NÃO mostra tudo. Hoje há ~70 OPs atrasadas, e 70
// linhas numa TV ninguém lê. Mostra as mais urgentes que cabem e diz quantas
// ficaram de fora — senão o painel vira parede de texto e perde a função.
//
// 25/12/2026 (etapa 8 do visual novo): as cores e tamanhos saíram do código para visual-novo-tv.css; a letra cresce com a tela e as linhas ocupam a altura
// toda. A leitura que falha passou a dizer que falhou (antes a lista aparecia vazia, como se não houvesse OP).
// ─────────────────────────────────────────────────────────────────────────────
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { bancoGeral as supabase } from './banco';
import { OrigemVendaBadge } from './OrigemVenda';
import { temSerralheria } from './FluxoEntrega';
import { hojeISO, diaISO, rotuloStatus } from './Interface';
import Icone from './Icone';
import { mdiAccount, mdiAlertOutline, mdiFactory, mdiFullscreen, mdiPause, mdiPlay, mdiWeatherSunny, mdiWrenchOutline } from '@mdi/js';
import './visual-novo-tv.css';
import type { Livre } from './LivreTipos';

const STATUS_PRODUCAO = ['Aguardando Inicio Producao', 'Em Producao', 'Retrabalho', 'Em Retrabalho'];
const MAX_LINHAS  = 12;   // quantas cabem legíveis numa TV
const SEG_ROTACAO = 30;
const SEG_REFRESH = 120;

const LISTAS = [
  { id: 'atrasados', titulo: 'Atrasados' },
  { id: 'hoje',      titulo: 'Vencem hoje' },
  { id: 'amanha',    titulo: 'Vencem amanhã' },
];

const amanhaISO = () => { const d = new Date(); d.setDate(d.getDate() + 1); return diaISO(d); };
const fmt = (d: Livre) => (d ? d.split('-').reverse().join('/') : '—');
const diasAtraso = (d: unknown) =>
  Math.round((new Date(hojeISO() + 'T12:00').getTime() - new Date(d + 'T12:00').getTime()) / 86400000);

export default function PainelProducaoTV() {
  const [opls, setOpls]                 = useState<Livre[]>([]);
  const [carregando, setCarregando]     = useState(true);
  const [ativa, setAtiva]               = useState('atrasados');
  const [rodando, setRodando]           = useState(false);
  const [restante, setRestante]         = useState(SEG_ROTACAO);
  const [atualizadoEm, setAtualizadoEm] = useState<Date | null>(null);
  const [erro, setErro]                 = useState('');

  // ── TELA CHEIA ─────────────────────────────────────────────────────────
  // Usa a API de tela cheia do NAVEGADOR no próprio painel, e não um overlay
  // por CSS: só ela esconde também as abas e a barra de endereço. Como o
  // elemento em tela cheia é este painel, menu, cabeçalho e os widgets
  // flutuantes do sistema (chat, avisos) ficam de fora sozinhos.
  //
  // Sai com um clique em qualquer lugar do painel. O ESC não dá para bloquear
  // — é trava de segurança do navegador. No Chrome/Edge dá para chegar perto:
  // o Keyboard Lock faz um toque rápido no ESC não sair mais; só SEGURAR o ESC
  // por uns 2 segundos sai (e o próprio navegador avisa isso na tela).
  const raizRef = useRef<HTMLDivElement>(null);
  const [telaCheia, setTelaCheia]       = useState(false);
  const [cursorOculto, setCursorOculto] = useState(false);

  // O estado acompanha o navegador, não o botão: se sair pelo ESC segurado,
  // o painel tem que voltar a mostrar os controles.
  useEffect(() => {
    const sync = () => {
      const ativo = !!raizRef.current && document.fullscreenElement === raizRef.current;
      setTelaCheia(ativo);
      if (!ativo) { try { navigator.keyboard?.unlock?.(); } catch {} }
    };
    document.addEventListener('fullscreenchange', sync);
    return () => {
      document.removeEventListener('fullscreenchange', sync);
      // saiu da tela do painel ainda em tela cheia: não deixa o navegador preso
      if (raizRef.current && document.fullscreenElement === raizRef.current) {
        document.exitFullscreen().catch(() => {});
      }
    };
  }, []);

  const entrarTelaCheia = async (e: React.MouseEvent) => {
    e.stopPropagation();   // o mesmo clique não pode chegar no "clique para sair"
    try {
      await raizRef.current!.requestFullscreen({ navigationUI: 'hide' });
      try { await navigator.keyboard?.lock?.(['Escape']); } catch {}
    // any-ok: erro capturado no catch, sem forma fixa (lido por .message)
    } catch (err: any) {
      alert('O navegador não permitiu a tela cheia: ' + (err?.message || err));
    }
  };

  const sairTelaCheia = () => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  };

  // Seta do mouse parada no meio da TV incomoda: some depois de 3s sem mexer
  // e volta ao mover, para quem for clicar enxergar onde está.
  useEffect(() => {
    if (!telaCheia) { setCursorOculto(false); return; }
    let t = setTimeout(() => setCursorOculto(true), 3000);
    const mexeu = () => {
      setCursorOculto(false);
      clearTimeout(t);
      t = setTimeout(() => setCursorOculto(true), 3000);
    };
    window.addEventListener('mousemove', mexeu);
    return () => { clearTimeout(t); window.removeEventListener('mousemove', mexeu); };
  }, [telaCheia]);

  // ── TELA SEMPRE LIGADA ─────────────────────────────────────────────────
  // Screen Wake Lock: enquanto o painel estiver aberto, o computador ligado à
  // TV não apaga a tela nem entra em descanso. O navegador SOLTA a trava
  // sozinho quando a aba fica oculta (minimizou, trocou de aba) — por isso
  // pede de novo ao voltar a ficar visível. Onde não existe (navegador antigo,
  // página sem https), avisa ao lado dos controles em vez de falhar calado.
  // Não impede desligamento por energia do Windows se a política for forçada.
  const [telaLigada, setTelaLigada] = useState<'ativa' | 'sem_suporte' | 'negada' | null>(null);
  useEffect(() => {
    const wl = (navigator).wakeLock;
    if (!wl?.request) { setTelaLigada('sem_suporte'); return; }
    let trava: Livre | null = null;
    let desmontado = false;
    const pedir = async () => {
      if (desmontado || document.visibilityState !== 'visible' || (trava && !trava.released)) return;
      try {
        trava = await wl.request('screen');
        if (desmontado) { trava.release().catch(() => {}); return; }
        setTelaLigada('ativa');
        trava.addEventListener('release', () => { if (!desmontado) setTelaLigada(null); });
      } catch {
        if (!desmontado) setTelaLigada('negada');
      }
    };
    pedir();
    document.addEventListener('visibilitychange', pedir);
    // alguns navegadores só liberam depois de uma interação na página
    window.addEventListener('pointerdown', pedir);
    return () => {
      desmontado = true;
      document.removeEventListener('visibilitychange', pedir);
      window.removeEventListener('pointerdown', pedir);
      if (trava && !trava.released) trava.release().catch(() => {});
    };
  }, []);

  const carregar = useCallback(async () => {
    const { data, error } = await supabase.from('oples')
      .select('id,opl,cliente_nome,modelo,status_geral,data_prevista_entrega,fluxo_entrega,tipo_projeto,tem_mo_serralheria,serralheria_status,responsavel_producao,equipe_nome,modo_execucao,origem_venda')
      .in('status_geral', STATUS_PRODUCAO)
      .order('data_prevista_entrega', { ascending: true });
    if (error) { setErro(error.message); setCarregando(false); return; }   // fica a última leitura que deu certo
    setErro('');
    setOpls(data || []);
    setAtualizadoEm(new Date());
    setCarregando(false);
  }, []);

  useEffect(() => { carregar(); }, [carregar]);

  // Recarrega sozinho: a tela fica ligada o dia todo, ninguém vai apertar F5.
  useEffect(() => {
    const t = setInterval(carregar, SEG_REFRESH * 1000);
    return () => clearInterval(t);
  }, [carregar]);

  // Rotação automática entre as 3 listas.
  //
  // Conta pelo RELÓGIO, não somando 1 a cada tique: navegador congela
  // setInterval quando a aba não está visível (confirmado: com a aba oculta o
  // contador travou). Num painel que fica ligado o dia todo isso significaria
  // parar de girar se alguém minimizasse a janela; medindo o tempo decorrido,
  // ele se acerta sozinho assim que a tela volta.
  //
  // A troca de lista fica AQUI e não dentro de um updater de setState: com
  // StrictMode o React roda updaters duas vezes, e o painel pulava uma lista
  // por volta (ia de ATRASADOS direto para VENCEM AMANHÃ).
  useEffect(() => {
    if (!rodando) { setRestante(SEG_ROTACAO); return; }
    let alvo = Date.now() + SEG_ROTACAO * 1000;
    const t = setInterval(() => {
      const faltam = Math.ceil((alvo - Date.now()) / 1000);
      if (faltam > 0) { setRestante(faltam); return; }
      alvo = Date.now() + SEG_ROTACAO * 1000;
      setRestante(SEG_ROTACAO);
      setAtiva(x => LISTAS[(LISTAS.findIndex(l => l.id === x) + 1) % LISTAS.length].id);
    }, 500);
    return () => clearInterval(t);
  }, [rodando]);

  const hoje = hojeISO(), amanha = amanhaISO();
  const separar = (id: unknown) => opls.filter(o => {
    const d = o.data_prevista_entrega;
    if (!d) return false;
    if (id === 'atrasados') return d < hoje;
    if (id === 'hoje')      return d === hoje;
    return d === amanha;
  });

  const lista     = LISTAS.find(l => l.id === ativa)!;
  const itens     = separar(ativa);
  const mostrados = itens.slice(0, MAX_LINHAS);
  const ocultos   = itens.length - mostrados.length;
  const responsavelDe = (o: Livre) => (o.modo_execucao === 'equipe' ? o.equipe_nome : o.responsavel_producao) || null;

  const aba = (l: (typeof LISTAS)[number]) => <>{l.titulo} <b className="acn-num">{separar(l.id).length}</b></>;

  return (
    <div ref={raizRef} className="acn-tv" data-lista={ativa} data-cheia={telaCheia || undefined} data-sem-cursor={(telaCheia && cursorOculto) || undefined}
      onClick={telaCheia ? sairTelaCheia : undefined} title={telaCheia ? 'Clique para sair da tela cheia' : undefined}>
      <header className="acn-tv-alto">
        <h1><Icone path={mdiFactory} size={30} /> Painel de Produção</h1>
        {telaCheia ? (
          // Em tela cheia qualquer clique sai — então aqui nada é botão, senão
          // escolher uma lista tiraria a TV da tela cheia sem querer. Mostra
          // só em que lista está e quanto falta para a próxima.
          <div className="acn-tv-abas">
            {LISTAS.map(l => <span key={l.id} className="acn-tv-aba" data-id={l.id} data-ativa={ativa === l.id || undefined}>{aba(l)}</span>)}
            {rodando && <span className="acn-tv-proxima">próxima em {restante}s</span>}
          </div>
        ) : (
          <div className="acn-tv-abas" role="group" aria-label="Lista do painel">
            {LISTAS.map(l => (
              <button key={l.id} type="button" className="acn-tv-aba" data-id={l.id} data-ativa={ativa === l.id || undefined} aria-pressed={ativa === l.id} onClick={() => { setAtiva(l.id); setRodando(false); }}>{aba(l)}</button>
            ))}
            <button type="button" className="acn-tv-aba" data-id="alternar" data-ativa={rodando || undefined} aria-pressed={rodando} onClick={() => setRodando(r => !r)}>
              <Icone path={rodando ? mdiPause : mdiPlay} size={18} /> {rodando ? 'Alternando (' + restante + 's)' : 'Alternar a cada 30s'}
            </button>
            <button type="button" className="acn-tv-aba" data-id="cheia" onClick={entrarTelaCheia} title="Mostra só o painel, sem menu nem abas. Para sair, clique em qualquer lugar dele.">
              <Icone path={mdiFullscreen} size={18} /> Tela cheia
            </button>
            {telaLigada && (
              <span className="acn-tv-ligada" data-ok={telaLigada === 'ativa' || undefined} title={telaLigada === 'ativa'
                ? 'Enquanto este painel estiver aberto e visível, a tela não apaga nem entra em descanso.'
                : 'Este navegador não deixou manter a tela ligada. Use Chrome ou Edge atualizados, ou desative o descanso de tela no computador da TV.'}>
                <Icone path={telaLigada === 'ativa' ? mdiWeatherSunny : mdiAlertOutline} size={16} /> {telaLigada === 'ativa' ? 'Tela sempre ligada' : 'Descanso de tela não bloqueado'}
              </span>
            )}
          </div>
        )}
      </header>

      {erro && (
        <div className="acn-tv-erro" role="alert"><Icone path={mdiAlertOutline} size={24} /> Não foi possível ler as OPs ({erro}). {opls.length ? 'A lista é a da última leitura que deu certo.' : 'Isso não quer dizer que não haja OP.'} Tenta de novo sozinho.</div>
      )}

      <section className="acn-tv-lista" aria-label={lista.titulo}>
        <div className="acn-tv-titulo"><h2>{lista.titulo}</h2><span className="acn-num">{itens.length} OP{itens.length !== 1 ? 's' : ''}</span></div>
        {carregando ? <div className="acn-tv-vazia">Carregando...</div>
          : itens.length === 0 ? <div className="acn-tv-vazia" data-bom={!erro || undefined}>{erro && !opls.length ? 'Sem leitura das OPs' : 'Nada nesta lista'}</div>
          : (
            <ol className="acn-tv-linhas">
              {mostrados.map(o => (
                <li key={o.id}>
                  <strong className="acn-tv-op">{o.opl}</strong>
                  {/* Origem com o maior destaque da linha depois do número: prazo
                      de licitação é contratual. OP antiga sem origem fica em
                      branco aqui (na TV "origem ?" em quase toda linha só polui);
                      o aviso para completar aparece no Kanban e no detalhe. */}
                  <span className="acn-tv-origem"><OrigemVendaBadge origem={o.origem_venda} tamanho="tv" ocultarSemOrigem /></span>
                  <span className="acn-tv-quem">
                    <b>{o.cliente_nome || '—'}</b>
                    <small>{o.modelo || '—'} · {rotuloStatus(o.status_geral)}{temSerralheria(o) && <> · <Icone path={mdiWrenchOutline} size={15} /> {o.serralheria_status || 'Serralheria pendente'}</>}</small>
                  </span>
                  {/* "Ninguém pegou" x "alguém está tocando" é o sinal mais
                      acionável do painel: a primeira é decisão pendente do
                      gerente, a segunda é acompanhamento. Antes as duas
                      apareciam iguais, com um traço. */}
                  <span className="acn-tv-resp">{responsavelDe(o) ? <><Icone path={mdiAccount} size={18} /> {responsavelDe(o)}</> : <em>Sem responsável</em>}</span>
                  <span className="acn-tv-prazo acn-num"><b>{fmt(o.data_prevista_entrega)}</b>{ativa === 'atrasados' && <small>{diasAtraso(o.data_prevista_entrega)} {diasAtraso(o.data_prevista_entrega) === 1 ? 'dia' : 'dias'}</small>}</span>
                </li>
              ))}
            </ol>
          )}
        {ocultos > 0 && <div className="acn-tv-mais">{'+ ' + ocultos + ' nesta lista — mostrando as ' + MAX_LINHAS + ' mais urgentes'}</div>}
      </section>

      <footer className="acn-tv-pe">
        <span>{telaCheia
          ? 'Adaptação e Serralheria · clique em qualquer lugar para sair da tela cheia'
          : 'Adaptação e Serralheria · somente leitura'}</span>
        <span>
          {'Atualiza sozinho a cada ' + (SEG_REFRESH / 60) + ' min'
            + (atualizadoEm ? ' · última: ' + atualizadoEm.toLocaleTimeString('pt-BR') : '')}
        </span>
      </footer>
    </div>
  );
}
