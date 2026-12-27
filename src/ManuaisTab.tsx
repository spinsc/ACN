// ─────────────────────────────────────────────────────────────────────────────
// MANUAIS
//
// Pedido do usuário em 30/10/2026: uma opção no menu lateral para os manuais do sistema, um manual por setor
// (o primeiro é o do SAC), ajustado a cada mudança de tela. Aberta a todos, como "Minhas solicitações": o
// manual não tem dado de ninguém, só explica a tela.
//
// De onde vem: a lista é o catálogo (public/manuais/catalogo.json) e cada manual é uma página pronta em
// public/manuais/<id>/index.html; os dois são gerados por `node MANUAIS/gerar_manuais.cjs` a partir do texto
// em MANUAIS/<id>/fonte. Manual novo = pasta nova em MANUAIS (manual.json + fonte) e rodar o gerador: esta
// tela não muda. O manual abre dentro da própria tela (iframe: o estilo dele não se mistura com o do sistema).
// Visual novo desde a etapa 26 do PLANO_VISUAL_NOVO.md (27/12/2026).
// ─────────────────────────────────────────────────────────────────────────────
import React, { useState, useEffect, useRef } from 'react';
import { Botao, Faixa, Selo } from './Interface';
import { mdiBookOpenPageVariantOutline, mdiOpenInNew, mdiPrinterOutline, mdiArrowLeft, mdiRefresh } from '@mdi/js';
import { combinaBusca } from './SearchUtils';
import { BarraVn, BuscaVn, CartaoVn, TelaVn } from './VisualNovo';
import './visual-novo-pcp.css';
import './visual-novo-cadastros.css';
import './visual-novo-solicitacoes.css';

type Manual = { id: string; setor: string; titulo: string; descricao: string; caminho: string; atualizadoEm: string; mudancas?: { data: string; texto: string }[] };

const base = () => import.meta.env.BASE_URL || '/';
const diaBR = (iso: string) => String(iso || '').split('-').reverse().join('/');

export default function ManuaisTab() {
  const [manuais, setManuais] = useState<Manual[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [busca, setBusca] = useState('');
  const [aberto, setAberto] = useState<string | null>(null);
  const quadro = useRef<HTMLIFrameElement>(null);

  const carregar = async () => {
    setCarregando(true); setErro('');
    try {
      // sem cache: o catálogo muda a cada publicação de manual, e o navegador não pode mostrar a lista antiga
      const r = await fetch(base() + 'manuais/catalogo.json', { cache: 'no-cache' });
      if (!r.ok) throw new Error('resposta ' + r.status);
      const lista = await r.json();
      setManuais(Array.isArray(lista) ? lista : []);
    } catch (e) {
      setErro(e instanceof Error ? e.message : String(e));
    }
    setCarregando(false);
  };
  useEffect(() => { carregar(); }, []);

  const atual = manuais.find(m => m.id === aberto);
  const enderecoDe = (m: Manual) => base() + m.caminho + '?v=' + encodeURIComponent(m.atualizadoEm || '');
  // o manual acompanha o claro e o escuro do sistema (sozinho ele seguiria o do computador)
  const vestido = useRef<string>('');
  const vestir = (paginaNova = true) => {
    const tema = document.body.classList.contains('dark') ? 'dark' : 'light';
    if (!paginaNova && tema === vestido.current) return;   // outra classe da página mudou: fica o que a pessoa escolheu no próprio manual
    vestido.current = tema;
    try { quadro.current?.contentDocument?.documentElement.setAttribute('data-theme', tema); } catch { /* página que não abriu */ }
  };
  useEffect(() => {
    if (!aberto) return;
    const olho = new MutationObserver(() => vestir(false));
    olho.observe(document.body, { attributes: true, attributeFilter: ['class'] });
    return () => olho.disconnect();
  }, [aberto]);

  if (atual) {
    return (
      <TelaVn className="acn-cad acn-sol" barra={
        <div className="acn-pcp-topo">
          <BarraVn direita={<>
            <Botao icone={mdiPrinterOutline} onClick={() => { try { quadro.current?.contentWindow?.print(); } catch { window.open(enderecoDe(atual), '_blank'); } }}>Imprimir / salvar em PDF</Botao>
            <Botao icone={mdiOpenInNew} onClick={() => window.open(enderecoDe(atual), '_blank')}>Abrir em outra aba</Botao>
          </>}>
            <Botao variante="discreto" icone={mdiArrowLeft} onClick={() => setAberto(null)}>Voltar aos manuais</Botao>
            <strong className="acn-sol-conta">{atual.titulo}</strong>
            <span className="acn-ajuda">Atualizado em {diaBR(atual.atualizadoEm)}</span>
          </BarraVn>
        </div>}>
        <iframe ref={quadro} className="acn-sol-manual" title={atual.titulo} src={enderecoDe(atual)} onLoad={() => vestir()} />
      </TelaVn>
    );
  }

  const mostrados = manuais.filter(m => combinaBusca([m.titulo, m.setor, m.descricao], busca));
  return (
    <TelaVn className="acn-cad acn-sol" rola barra={
      <div className="acn-pcp-topo">
        <BarraVn direita={<Botao variante="discreto" icone={mdiRefresh} title="Atualizar" aria-label="Atualizar" onClick={carregar} disabled={carregando} />}>
          <BuscaVn valor={busca} onChange={setBusca} dica="Buscar por setor ou assunto..." />
        </BarraVn>
      </div>}>
      <p className="acn-ajuda acn-sol-ajuda">Um manual por setor, com o passo a passo de cada tela. Cada manual traz a data da última atualização e o que mudou.</p>
      {erro && <Faixa tom="erro">Não foi possível carregar a lista de manuais ({erro}). Tente atualizar a página.</Faixa>}
      {carregando && !erro && manuais.length === 0 && <div className="acn-empty">Carregando…</div>}
      {!carregando && !erro && manuais.length === 0 && <Faixa tom="info">Ainda não há manuais publicados.</Faixa>}
      {manuais.length > 0 && mostrados.length === 0 && <div className="acn-empty">Nenhum manual com esta busca.</div>}
      <div className="acn-sol-manuais">
        {mostrados.map(m => (
          <CartaoVn key={m.id}>
            <Selo familia="marca" ponto={false}>{m.setor}</Selo>
            <h2>{m.titulo}</h2>
            <p>{m.descricao}</p>
            <p className="acn-ajuda">Atualizado em {diaBR(m.atualizadoEm)}</p>
            {Array.isArray(m.mudancas) && m.mudancas.length > 0 && (
              <details>
                <summary>O que mudou</summary>
                <ul>
                  {[...m.mudancas].sort((a, b) => String(b.data).localeCompare(String(a.data))).slice(0, 8).map((c, k) => (
                    <li key={k}><strong>{diaBR(c.data)}</strong> — {c.texto}</li>
                  ))}
                </ul>
              </details>
            )}
            <Botao variante="primario" icone={mdiBookOpenPageVariantOutline} onClick={() => setAberto(m.id)}>Abrir o manual</Botao>
          </CartaoVn>
        ))}
      </div>
    </TelaVn>
  );
}
