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
// ─────────────────────────────────────────────────────────────────────────────
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { bancoGeral as supabase } from './banco';
import { OrigemVendaBadge } from './OrigemVenda';
import { temSerralheria } from './FluxoEntrega';
import { hojeISO, diaISO } from './Interface';
import type { Livre } from './LivreTipos';

const STATUS_PRODUCAO = ['Aguardando Inicio Producao', 'Em Producao', 'Retrabalho', 'Em Retrabalho'];
const MAX_LINHAS  = 12;   // quantas cabem legíveis numa TV
const SEG_ROTACAO = 30;
const SEG_REFRESH = 120;

const LISTAS = [
  { id: 'atrasados', titulo: 'ATRASADOS',      cor: '#ef4444', fundo: '#450a0a' },
  { id: 'hoje',      titulo: 'VENCEM HOJE',    cor: '#f59e0b', fundo: '#451a03' },
  { id: 'amanha',    titulo: 'VENCEM AMANHÃ',  cor: '#38bdf8', fundo: '#082f49' },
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
  const [atualizadoEm, setAtualizadoEm] = useState<Livre | null>(null);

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

  const entrarTelaCheia = async (e: Livre) => {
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
    const { data } = await supabase.from('oples')
      .select('id,opl,cliente_nome,modelo,status_geral,data_prevista_entrega,fluxo_entrega,tipo_projeto,tem_mo_serralheria,serralheria_status,responsavel_producao,equipe_nome,modo_execucao,origem_venda')
      .in('status_geral', STATUS_PRODUCAO)
      .order('data_prevista_entrega', { ascending: true });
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

  return (
    <div ref={raizRef} onClick={telaCheia ? sairTelaCheia : undefined}
      title={telaCheia ? 'Clique para sair da tela cheia' : undefined}
      style={{ background: '#0f172a', minHeight: '100vh', color: '#f8fafc', padding: '18px 22px',
        fontFamily: "'ACN Icones', 'IBM Plex Sans', system-ui, sans-serif", boxSizing: 'border-box', overflowY: 'auto',
        cursor: telaCheia ? (cursorOculto ? 'none' : 'pointer') : undefined }}>

      <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap', marginBottom: 14 }}>
        <div style={{ fontSize: 26, fontWeight: 900 }}>🏭 Painel de Produção</div>
        {telaCheia ? (
          // Em tela cheia qualquer clique sai — então aqui nada é botão, senão
          // escolher uma lista tiraria a TV da tela cheia sem querer. Mostra
          // só em que lista está e quanto falta para a próxima.
          <div style={{ display: 'flex', gap: 6, marginLeft: 'auto', flexWrap: 'wrap', alignItems: 'center' }}>
            {LISTAS.map(l => (
              <span key={l.id}
                style={{ fontSize: 13, fontWeight: 800, padding: '6px 14px', borderRadius: 20,
                  border: '2px solid ' + l.cor,
                  background: ativa === l.id ? l.cor : 'transparent',
                  color: ativa === l.id ? '#0f172a' : l.cor }}>
                {l.titulo} ({separar(l.id).length})
              </span>
            ))}
            {rodando && (
              <span style={{ fontSize: 13, fontWeight: 800, color: '#22c55e', marginLeft: 4 }}>
                próxima em {restante}s
              </span>
            )}
          </div>
        ) : (
          <div style={{ display: 'flex', gap: 6, marginLeft: 'auto', flexWrap: 'wrap' }}>
            {LISTAS.map(l => (
              <button key={l.id} onClick={() => { setAtiva(l.id); setRodando(false); }}
                style={{ fontSize: 13, fontWeight: 800, padding: '6px 14px', borderRadius: 20, cursor: 'pointer',
                  border: '2px solid ' + l.cor,
                  background: ativa === l.id ? l.cor : 'transparent',
                  color: ativa === l.id ? '#0f172a' : l.cor }}>
                {l.titulo} ({separar(l.id).length})
              </button>
            ))}
            <button onClick={() => setRodando(r => !r)}
              style={{ fontSize: 13, fontWeight: 800, padding: '6px 14px', borderRadius: 20, cursor: 'pointer',
                border: '2px solid #22c55e',
                background: rodando ? '#22c55e' : 'transparent',
                color: rodando ? '#0f172a' : '#22c55e' }}>
              {rodando ? '⏸ Alternando (' + restante + 's)' : '▶ Alternar a cada 30s'}
            </button>
            <button onClick={entrarTelaCheia}
              title="Mostra só o painel, sem menu nem abas. Para sair, clique em qualquer lugar dele."
              style={{ fontSize: 13, fontWeight: 800, padding: '6px 14px', borderRadius: 20, cursor: 'pointer',
                border: '2px solid #e2e8f0', background: 'transparent', color: '#e2e8f0' }}>
              ⛶ Tela cheia
            </button>
            {telaLigada && (
              <span title={telaLigada === 'ativa'
                  ? 'Enquanto este painel estiver aberto e visível, a tela não apaga nem entra em descanso.'
                  : 'Este navegador não deixou manter a tela ligada. Use Chrome ou Edge atualizados, ou desative o descanso de tela no computador da TV.'}
                style={{ fontSize: 11, fontWeight: 700, color: telaLigada === 'ativa' ? '#86efac' : '#fca5a5' }}>
                {telaLigada === 'ativa' ? '🔆 Tela sempre ligada' : '⚠️ Descanso de tela não bloqueado'}
              </span>
            )}
          </div>
        )}
      </div>

      <div style={{ background: lista.fundo, border: '3px solid ' + lista.cor, borderRadius: 12, overflow: 'hidden' }}>
        <div style={{ background: lista.cor, color: '#0f172a', padding: '8px 18px', display: 'flex',
          alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
          <span style={{ fontSize: 24, fontWeight: 900 }}>{lista.titulo}</span>
          <span style={{ fontSize: 20, fontWeight: 900 }}>{itens.length} OP{itens.length !== 1 ? 's' : ''}</span>
        </div>

        {carregando ? (
          <div style={{ padding: 40, textAlign: 'center', fontSize: 20, color: '#94a3b8' }}>Carregando...</div>
        ) : itens.length === 0 ? (
          <div style={{ padding: 48, textAlign: 'center', fontSize: 26, fontWeight: 800, color: '#4ade80' }}>
            Nada nesta lista
          </div>
        ) : (
          <div>
            {mostrados.map((o, i) => (
              <div key={o.id} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '9px 18px',
                borderTop: i === 0 ? 'none' : '1px solid #ffffff18',
                background: i % 2 ? '#ffffff08' : 'transparent' }}>
                <div style={{ fontSize: 20, fontWeight: 900, minWidth: 150, color: lista.cor }}>{o.opl}</div>
                {/* Origem com o maior destaque da linha depois do número: prazo
                    de licitação é contratual. OP antiga sem origem fica em
                    branco aqui (na TV "origem ?" em quase toda linha só polui);
                    o aviso para completar aparece no Kanban e no detalhe. */}
                <div style={{ minWidth: 190 }}><OrigemVendaBadge origem={o.origem_venda} tamanho="tv" ocultarSemOrigem /></div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 17, fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {o.cliente_nome || '—'}
                  </div>
                  <div style={{ fontSize: 13, color: '#94a3b8', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {(o.modelo || '—') + ' · ' + o.status_geral
                      + (temSerralheria(o) ? ' · 🔩 ' + (o.serralheria_status || 'Serralheria pendente') : '')}
                  </div>
                </div>
                {/* "Ninguém pegou" x "alguém está tocando" é o sinal mais
                    acionável do painel: a primeira é decisão pendente do
                    gerente, a segunda é acompanhamento. Antes as duas
                    apareciam iguais, com um traço. */}
                <div style={{ minWidth: 150, textAlign: 'right' }}>
                  {responsavelDe(o) ? (
                    <div style={{ fontSize: 15, fontWeight: 700, color: '#cbd5e1' }}>👤 {responsavelDe(o)}</div>
                  ) : (
                    <div style={{ fontSize: 14, fontWeight: 800, color: '#fdba74',
                      border: '1px dashed #fdba74', borderRadius: 6, padding: '2px 8px', display: 'inline-block' }}>
                      SEM RESPONSÁVEL
                    </div>
                  )}
                </div>
                <div style={{ minWidth: 118, textAlign: 'right' }}>
                  <div style={{ fontSize: 17, fontWeight: 900 }}>{fmt(o.data_prevista_entrega)}</div>
                  {ativa === 'atrasados' && (
                    <div style={{ fontSize: 13, fontWeight: 800, color: lista.cor }}>
                      {diasAtraso(o.data_prevista_entrega)} dias
                    </div>
                  )}
                </div>
              </div>
            ))}
            {ocultos > 0 && (
              <div style={{ padding: '10px 18px', borderTop: '1px solid #ffffff18', textAlign: 'center',
                fontSize: 15, fontWeight: 700, color: '#94a3b8' }}>
                {'+ ' + ocultos + ' nesta lista — mostrando as ' + MAX_LINHAS + ' mais urgentes'}
              </div>
            )}
          </div>
        )}
      </div>

      <div style={{ marginTop: 10, fontSize: 12, color: '#64748b', display: 'flex', gap: 14, flexWrap: 'wrap' }}>
        <span>{telaCheia
          ? 'Adaptação e Serralheria · clique em qualquer lugar para sair da tela cheia'
          : 'Adaptação e Serralheria · somente leitura'}</span>
        <span style={{ marginLeft: 'auto' }}>
          {'Atualiza sozinho a cada ' + (SEG_REFRESH / 60) + ' min'
            + (atualizadoEm ? ' · última: ' + atualizadoEm.toLocaleTimeString('pt-BR') : '')}
        </span>
      </div>
    </div>
  );
}
