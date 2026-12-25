// ─────────────────────────────────────────────────────────────────────────────
// VISUAL NOVO — CASCA (etapa 1 do PLANO_VISUAL_NOVO.md, 24/12/2026)
//
// Tela larga (1024 px ou mais): o trilho verde da esquerda mostra os grupos; clicar num grupo abre ao lado a lista das telas dele.
// Tela estreita (celular, tablet em pé, meia janela): o trilho dá lugar à barra de baixo (tela atual, Início, Buscar, Menu), e o Menu mostra as
// telas do grupo atual primeiro e os outros grupos para abrir.
//
// As duas formas usam a MESMA lista (`MenuVn`, #acn-menu-principal): tela nova entra em SIDEBAR_GROUPS (DashboardTab.tsx) e aparece nas duas.
// ─────────────────────────────────────────────────────────────────────────────
import React, { useEffect } from 'react';
import {
  mdiHomeOutline, mdiStorefrontOutline, mdiTagOutline, mdiClipboardCheckOutline, mdiFactory, mdiTruckOutline, mdiFolderOutline, mdiHeadset, mdiCogOutline,
  mdiChevronDown, mdiClose, mdiMagnify, mdiMenu, mdiViewDashboardOutline,
} from '@mdi/js';
import Icone from './Icone';
import './visual-novo-casca.css';

export type ItemDoMenu = { id: string; label: string };
export type GrupoDoMenu = { section: string; items: ItemDoMenu[] };
/** Um número ao lado da tela no menu; `alerta` = vermelho (há algo parado). */
export type ContadorDoMenu = { n: number; titulo: string; alerta?: boolean };

/** O nome curto e o desenho de cada grupo no trilho; grupo novo sem linha aqui aparece com o próprio nome. */
const NO_TRILHO: Record<string, { nome: string; titulo?: string; icone: string }> = {
  'Dashboard':            { nome: 'Geral', titulo: 'Geral', icone: mdiHomeOutline },
  'Comercial':            { nome: 'Comercial', icone: mdiStorefrontOutline },
  'Preços e cadastros':   { nome: 'Preços', icone: mdiTagOutline },
  'Controle de produção': { nome: 'Controle', icone: mdiClipboardCheckOutline },
  'Produção':             { nome: 'Produção', icone: mdiFactory },
  'Logística':            { nome: 'Logística', icone: mdiTruckOutline },
  'Administrativo':       { nome: 'Adm.', icone: mdiFolderOutline },
  'SAC':                  { nome: 'SAC', icone: mdiHeadset },
  'Admin':                { nome: 'Admin', icone: mdiCogOutline },
};
/** O nome do grupo por extenso (o grupo do início se chama "Dashboard" no código). */
export const tituloDoGrupo = (secao: string): string => NO_TRILHO[secao]?.titulo || secao;

function Contador({ c }: { c: ContadorDoMenu }) {
  return <span className={'sidebar-contador' + (c.alerta ? ' alerta' : '')} title={c.titulo}>{c.n}</span>;
}

/** O trilho dos grupos. Grupo com uma tela só abre a tela direto. */
export function TrilhoVn({ grupos, telaAtual, aberto, contadores, onGrupo, onTela, onInicio }: {
  grupos: GrupoDoMenu[]; telaAtual: string;
  /** o grupo cuja lista está aberta ao lado */
  aberto: string | null;
  contadores: (id: string) => ContadorDoMenu[];
  onGrupo: (secao: string) => void; onTela: (id: string) => void; onInicio: () => void;
}) {
  return (
    <nav className="acn-vn acn-vn-trilho" aria-label="Grupos de telas" data-acn-cor-livre="">
      <button type="button" className="acn-vn-trilho-logo" title="Ir para a tela inicial" aria-label="Ir para a tela inicial" onClick={onInicio}>
        <img src={import.meta.env.BASE_URL + 'logo.svg'} alt="ACN Sinal Verde" />
      </button>
      {grupos.map(g => {
        const d = NO_TRILHO[g.section] || { nome: g.section, icone: mdiViewDashboardOutline };
        const atual = g.items.some(i => i.id === telaAtual);
        const soUma = g.items.length === 1;
        const cs = g.items.flatMap(i => contadores(i.id));
        const n = cs.reduce((soma, c) => soma + c.n, 0);
        const titulo = [tituloDoGrupo(g.section), ...cs.map(c => c.titulo)].join(' · ');
        return (
          <button type="button" key={g.section} className="acn-vn-trilho-grupo" title={titulo}
            data-atual={atual ? '' : undefined} aria-current={atual ? 'true' : undefined}
            aria-expanded={soUma ? undefined : aberto === g.section} aria-controls={soUma ? undefined : 'acn-menu-principal'}
            onClick={() => (soUma ? onTela(g.items[0].id) : onGrupo(g.section))}>
            <Icone path={d.icone} size={21} />
            <span>{d.nome}</span>
            {n > 0 && <em data-alerta={cs.some(c => c.alerta) ? '' : undefined}>{n > 99 ? '99+' : n}</em>}
          </button>
        );
      })}
    </nav>
  );
}

/** A lista das telas: ao lado do trilho, só o grupo escolhido; em tela estreita, o grupo atual e os outros para abrir. */
export function MenuVn({ grupos, telaAtual, aberto, escolhido, recolhidos, icones, cor, contadores, onRecolher, onTela }: {
  grupos: GrupoDoMenu[]; telaAtual: string; aberto: boolean;
  escolhido: string; recolhidos: Set<string>;
  icones: Record<string, string>; cor: (id: string) => string;
  contadores: (id: string) => ContadorDoMenu[];
  onRecolher: (secao: string) => void; onTela: (id: string) => void;
}) {
  // o grupo escolhido vem primeiro (na tela larga ele é o único à vista)
  const emOrdem = [...grupos].sort((a, b) => Number(b.section === escolhido) - Number(a.section === escolhido));
  return (
    <nav id="acn-menu-principal" className={`acn-vn acn-sidebar${aberto ? ' mob-open' : ''}`} aria-label="Menu principal">
      <div className="acn-nav-lista">
        {emOrdem.map(g => {
          const recolhido = recolhidos.has(g.section);
          const deDentro = g.items.flatMap(i => contadores(i.id));   // grupo fechado: a soma dos números das telas dele
          return (
            <div key={g.section} className="acn-vn-menu-grupo" data-escolhido={g.section === escolhido ? '' : undefined}>
              <strong className="acn-vn-menu-titulo">{tituloDoGrupo(g.section)}</strong>
              <button type="button" className="sidebar-section" aria-expanded={!recolhido} onClick={() => onRecolher(g.section)}>
                <Icone path={(NO_TRILHO[g.section] || { icone: mdiViewDashboardOutline }).icone} size={18} className="acn-vn-menu-desenho" />
                <span>{tituloDoGrupo(g.section)}</span>
                {recolhido && deDentro.length > 0 && <Contador c={{ n: deDentro.reduce((soma, c) => soma + c.n, 0), titulo: deDentro.map(c => c.titulo).join(' · '), alerta: deDentro.some(c => c.alerta) }} />}
                <Icone path={mdiChevronDown} size={18} className={'acn-menu-seta' + (recolhido ? ' recolhida' : '')} />
              </button>
              {!recolhido && g.items.map(item => (
                <button type="button" key={item.id} className={`sidebar-item${telaAtual === item.id ? ' active' : ''}`} data-cor={cor(item.id)}
                  aria-current={telaAtual === item.id ? 'page' : undefined} onClick={() => onTela(item.id)}>
                  <Icone path={icones[item.id] || mdiViewDashboardOutline} size={18} className="sidebar-icone" />
                  <span className="sidebar-rotulo">{item.label}</span>
                  {contadores(item.id).map(c => <Contador key={c.titulo} c={c} />)}
                </button>
              ))}
            </div>
          );
        })}
      </div>
      <div className="acn-parceiro">
        <img src={import.meta.env.BASE_URL + 'motorola.png'} alt="Motorola Solutions Gold Channel Partner" />
      </div>
    </nav>
  );
}

/** A barra de baixo da tela estreita. Enquanto ela existe, os botões e avisos presos ao pé da tela sobem (`acn-vn-com-pe`, visual-novo-casca.css). */
export function PeVn({ atual, menuAberto, buscaAberta, avisos, onAtual, onInicio, onBusca, onMenu }: {
  /** a tela aberta; nada quando ela é a inicial (o botão Início já é ela) ou quando nenhuma está aberta */
  atual: { rotulo: string; icone: string } | null;
  menuAberto: boolean; buscaAberta: boolean;
  /** soma dos avisos que ficam dentro do menu */
  avisos: number;
  onAtual: () => void; onInicio: () => void; onBusca: () => void; onMenu: () => void;
}) {
  useEffect(() => {
    document.body.classList.add('acn-vn-com-pe');
    return () => document.body.classList.remove('acn-vn-com-pe');
  }, []);
  // com o menu cobrindo a tela, o 📌 e o 💬 saem da frente da lista
  useEffect(() => {
    document.body.classList.toggle('acn-vn-menu-aberto', menuAberto);
    return () => document.body.classList.remove('acn-vn-menu-aberto');
  }, [menuAberto]);
  const naTela = !menuAberto && !buscaAberta;
  return (
    <nav className="acn-vn acn-vn-pe" aria-label="Atalhos" data-acn-cor-livre="">
      {atual && (
        <button type="button" data-ligado={naTela ? '' : undefined} aria-current="page" title={atual.rotulo} onClick={onAtual}>
          <Icone path={atual.icone} size={21} /><span>{atual.rotulo}</span>
        </button>
      )}
      <button type="button" data-ligado={!atual && naTela ? '' : undefined} title="Ir para a tela inicial" onClick={onInicio}>
        <Icone path={mdiHomeOutline} size={21} /><span>Início</span>
      </button>
      <button type="button" data-ligado={buscaAberta ? '' : undefined} aria-expanded={buscaAberta} onClick={onBusca}>
        <Icone path={buscaAberta ? mdiClose : mdiMagnify} size={21} /><span>Buscar</span>
      </button>
      <button type="button" className="acn-hamburger" data-ligado={menuAberto ? '' : undefined} aria-label="Menu" aria-expanded={menuAberto} aria-controls="acn-menu-principal"
        title={avisos > 0 ? `Menu — ${avisos} aviso(s) nos itens` : 'Menu'} onClick={onMenu}>
        <Icone path={menuAberto ? mdiClose : mdiMenu} size={21} /><span>Menu</span>
        {!menuAberto && avisos > 0 && <em className="acn-hamburger-aviso">{avisos > 9 ? '9+' : avisos}</em>}
      </button>
    </nav>
  );
}
