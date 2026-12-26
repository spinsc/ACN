// ─────────────────────────────────────────────────────────────────────────────
// VISUAL NOVO — LISTA E DETALHE: a fila à esquerda, o registro escolhido à direita (R4). Em espaço estreito (celular, tablet em pé, meia janela)
// aparece um de cada vez, com "Voltar à lista".
//
// R15, a mesma proteção das janelas: com algo digitado e não salvo no detalhe, trocar de item ou voltar pergunta antes (`podeSairDoDetalhe`), e a
// releitura da lista nunca troca nem limpa o detalhe aberto (`itemDoDetalhe`). A troca de aba e de visão está em AbasVn e VisaoVn.
// ─────────────────────────────────────────────────────────────────────────────
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { mdiChevronDown, mdiChevronLeft, mdiChevronRight } from '@mdi/js';
import Icone from './Icone';
import { detalheTemAlteracao, podeSairDoDetalhe } from './JanelaFecharFora';
import { FaixaVn } from './VisualNovo';
import { agruparItens, itemDoDetalhe, proximoFoco, type GrupoVn } from './VisualNovoRegras';

/** Abaixo desta largura a lista e o detalhe não cabem lado a lado. */
const LARGURA_PARA_OS_DOIS = 860;

type Props<T> = {
  itens: T[];
  chave: (item: T) => string;
  escolhido: string | null;
  /** já passou pela pergunta de "não salvo"; `null` = voltar à lista */
  onEscolher: (id: string | null) => void;
  /** o conteúdo da linha: normalmente <ItemVn … /> */
  linha: (item: T) => React.ReactNode;
  /** o que fica ao lado do botão da linha e não abre o registro: caixinha de marcar, menu ⋯ */
  ladoDaLinha?: (item: T) => React.ReactNode;
  detalhe: (item: T) => React.ReactNode;
  /** acima da lista: busca e filtros */
  ferramentas?: React.ReactNode;
  grupos?: GrupoVn[];
  grupoDe?: (item: T) => string;
  /** fila grande: uma linha a menos em cada item */
  compacta?: boolean;
  /** carregando, vazia ou "não consegui ler": aparece no lugar dos itens */
  aviso?: React.ReactNode;
  /** nada escolhido */
  semEscolha?: React.ReactNode;
  /** o aviso de que o registro aberto saiu da lista; `null` = a tela já diz o motivo (relendo, leitura recusada) */
  avisoFora?: React.ReactNode | null;
  /** nome da lista para o leitor de tela e para o "Voltar" ("fila", "lista de pedidos") */
  rotulo?: string;
};

export function ListaDetalhe<T>({ itens, chave, escolhido, onEscolher, linha, ladoDaLinha, detalhe, ferramentas, grupos, grupoDe, compacta, aviso, semEscolha, avisoFora, rotulo = 'lista' }: Props<T>) {
  const raiz = useRef<HTMLDivElement>(null);
  const lista = useRef<HTMLDivElement>(null);
  const caixaDoDetalhe = useRef<HTMLDivElement>(null);
  const [estreito, setEstreito] = useState(false);
  const [alternados, setAlternados] = useState<Record<string, boolean>>({});
  const guardado = useRef<{ id: string; item: T } | null>(null);

  // A largura é a da própria peça, não a da janela: com o menu ao lado, um tablet deitado pode não caber os dois. (Uma consulta de contêiner prenderia as janelas abertas de dentro do detalhe.)
  useLayoutEffect(() => {
    const el = raiz.current;
    if (!el) return;
    const medir = () => setEstreito(el.clientWidth > 0 && el.clientWidth < LARGURA_PARA_OS_DOIS);
    medir();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(medir) : null;
    ro?.observe(el);
    return () => ro?.disconnect();
  }, []);

  // salvou (ou descartou): o detalhe volta a acompanhar a lista, mesmo que ela já tenha sido relida
  const [, redesenhar] = useState(0);
  useEffect(() => {
    const el = caixaDoDetalhe.current;
    if (!el) return;
    const f = () => redesenhar(n => n + 1);
    el.addEventListener('acn:detalhe-limpo', f);
    return () => el.removeEventListener('acn:detalhe-limpo', f);
  }, [escolhido]);

  const { item, naLista } = itemDoDetalhe({ escolhido, itens, chave, guardado: guardado.current, sujo: raiz.current !== null && detalheTemAlteracao(raiz.current) });
  useLayoutEffect(() => { guardado.current = escolhido !== null && item !== null ? { id: escolhido, item } : null; });

  const trocar = (id: string | null) => {
    if (id === escolhido) return;
    void podeSairDoDetalhe(raiz.current).then(pode => { if (pode) onEscolher(id); });
  };

  // Em espaço estreito a tela troca: o foco acompanha (o leitor de tela e o teclado não ficam numa parte escondida)
  const antes = useRef(escolhido);
  useEffect(() => {
    const de = antes.current;
    antes.current = escolhido;
    if (!estreito || de === escolhido) return;
    if (escolhido !== null) caixaDoDetalhe.current?.focus({ preventScroll: true });
    else Array.from(lista.current?.querySelectorAll<HTMLElement>('.acn-vn-item-abrir') ?? []).find(b => b.dataset.id === de)?.focus({ preventScroll: true });
  }, [escolhido, estreito]);

  const aoTeclar = (e: React.KeyboardEvent) => {
    if (!(e.target instanceof HTMLElement) || !e.target.classList.contains('acn-vn-item-abrir')) return;
    const botoes = Array.from(lista.current?.querySelectorAll<HTMLElement>('.acn-vn-item-abrir') ?? []);
    const para = proximoFoco(e.key, botoes.indexOf(e.target), botoes.length);
    if (para === null) return;
    e.preventDefault();
    botoes[para].focus();
  };

  const desenhar = (it: T) => {
    const id = chave(it);
    const lado = ladoDaLinha?.(it);
    return (
      <li key={id} className="acn-vn-item" data-escolhido={id === escolhido || undefined}>
        <button type="button" className="acn-vn-item-abrir" data-id={id} aria-current={id === escolhido || undefined} onClick={() => trocar(id)}>{linha(it)}</button>
        {lado && <div className="acn-vn-item-lado">{lado}</div>}
      </li>
    );
  };

  return (
    <div ref={raiz} className="acn-vn-ld" data-estreito={estreito || undefined} data-mostra={escolhido !== null ? 'detalhe' : 'lista'}>
      <div className="acn-vn-lista" data-compacta={compacta || undefined}>
        {ferramentas && <div className="acn-vn-ferramentas">{ferramentas}</div>}
        <div ref={lista} className="acn-vn-itens" onKeyDown={aoTeclar}>
          {aviso}
          {grupos && grupoDe ? agruparItens(itens, grupos, grupoDe).map(({ grupo, itens: doGrupo }) => {
            const aberto = alternados[grupo.id] ?? !grupo.fechado;
            return (
              <section key={grupo.id} aria-label={grupo.rotulo}>
                <button type="button" className="acn-vn-grupo" data-tom={grupo.tom} aria-expanded={aberto} onClick={() => setAlternados(a => ({ ...a, [grupo.id]: !aberto }))}>
                  <Icone path={aberto ? mdiChevronDown : mdiChevronRight} size={16} /><span>{grupo.rotulo} · {doGrupo.length}</span>
                </button>
                {aberto && <ul>{doGrupo.map(desenhar)}</ul>}
              </section>
            );
          }) : itens.length > 0 && <ul aria-label={rotulo}>{itens.map(desenhar)}</ul>}
        </div>
      </div>
      <div className="acn-vn-painel">
        {escolhido === null
          ? <div className="acn-vn-vazio">{semEscolha ?? 'Escolha um item da lista para ver os detalhes.'}</div>
          : (
            // a chave é o registro: trocar de item monta um detalhe novo; reler a lista, não
            <div key={escolhido} ref={caixaDoDetalhe} className="acn-vn-detalhe" tabIndex={-1}>
              {estreito && <button type="button" className="acn-vn-voltar" onClick={() => trocar(null)}><Icone path={mdiChevronLeft} size={22} />Voltar à {rotulo}</button>}
              {item !== null && !naLista && avisoFora !== null && <FaixaVn tom="info">{avisoFora ?? <>Este registro não está mais na {rotulo} ao lado: mudou de situação ou o filtro o esconde.</>}</FaixaVn>}
              {item !== null ? detalhe(item) : <div className="acn-vn-vazio">Este registro não está na {rotulo}. Limpe a busca e os filtros ou escolha outro.</div>}
            </div>
          )}
      </div>
    </div>
  );
}

/** A linha da lista: o código e a situação em cima, o nome em negrito e uma linha de apoio. */
export function ItemVn({ codigo, selo, titulo, sub, extra }: { codigo: React.ReactNode; selo?: React.ReactNode; titulo?: React.ReactNode; sub?: React.ReactNode; extra?: React.ReactNode }) {
  return (
    <>
      <span className="acn-vn-item-topo"><strong>{codigo}</strong>{selo}</span>
      {titulo && <b>{titulo}</b>}
      {sub && <small>{sub}</small>}
      {extra}
    </>
  );
}
