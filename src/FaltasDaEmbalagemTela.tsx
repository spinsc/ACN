import React from 'react';
import { mdiCheckCircleOutline, mdiChevronDown, mdiChevronUp } from '@mdi/js';
import Icone from './Icone';
import { linhaDeFaltas, type BlocoDaEmbalagem, type FaltaDaEmbalagem, type PassoDaEmbalagem } from './FaltasDaEmbalagem';

// ─────────────────────────────────────────────────────────────────────────────
// A tela dos passos da embalagem (Almoxarifado, Onda 4, item 4.1, 15/12/2026): a faixa de passos que fica no alto da janela, o cabeçalho de cada passo e a linha "Falta: …" do rodapé.
// A conta do que falta é de `FaltasDaEmbalagem.ts`; aqui só se desenha e se rola até o campo.
// Cor: antes de a pessoa tentar finalizar, o que falta é só informação (neutro); depois da tentativa vira vermelho (alerta é vermelho, mas a janela recém-aberta não grita).
// ─────────────────────────────────────────────────────────────────────────────

/** Rola a janela até o campo e põe o cursor nele. O campo some se o passo está recolhido: quem chama abre o passo antes. */
export function rolarAteOCampo(alvo: string, bloco: BlocoDaEmbalagem) {
  const el = document.getElementById(alvo) || document.getElementById('alm-bloco-' + bloco);
  if (!el) return;
  const reduzido = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  el.scrollIntoView({ block: 'center', behavior: reduzido ? 'auto' : 'smooth' });
  if (/^(INPUT|TEXTAREA|SELECT|BUTTON)$/.test(el.tagName)) (el as HTMLElement).focus({ preventScroll: true });
}

/** Os quatro passos, no alto da janela (ficam à vista ao rolar). Clicar leva ao passo. */
export function PassosDaEmbalagem({ passos, tentou, onIr }: { passos: PassoDaEmbalagem[]; tentou: boolean; onIr: (id: BlocoDaEmbalagem) => void }) {
  return (
    <nav className="acn-alm-passos" aria-label="Passos da embalagem" data-teste="passos-da-embalagem">
      {passos.map(p => (
        <button key={p.id} type="button" className="acn-alm-passo" data-passo={p.id} data-estado={p.estado} data-falta={p.estado === 'pendente' && tentou ? 'sim' : undefined}
          title={p.estado === 'pronto' ? `${p.rotulo}: pronto` : p.estado === 'opcional' ? `${p.rotulo}: opcional` : `${p.rotulo}: ${p.faltam === 1 ? 'falta 1 coisa' : `faltam ${p.faltam} coisas`}`}
          onClick={() => onIr(p.id)}>
          <span className="acn-alm-passo-num">{p.estado === 'pronto' ? <Icone path={mdiCheckCircleOutline} size={15} /> : p.numero}</span>
          <span className="acn-alm-passo-rot">{p.rotulo}</span>
          <span className="acn-alm-passo-info">{p.estado === 'pendente' ? `${p.faltam} ${p.faltam === 1 ? 'falta' : 'faltam'}` : p.estado === 'opcional' ? 'opcional' : 'ok'}</span>
        </button>
      ))}
    </nav>
  );
}

/** O cabeçalho de um passo: o número, o nome, um complemento (para onde a OP vai depois) e, se couber, o botão de recolher. */
export function CabecaDoPasso({ passo, titulo, complemento, recolhido, onAlternar }: {
  passo: PassoDaEmbalagem; titulo?: string; complemento?: string; recolhido?: boolean; onAlternar?: () => void;
}) {
  return (
    <div className="acn-quadro-titulo acn-alm-secao acn-alm-passo-cab">
      <span className="acn-alm-num" data-estado={passo.estado}>{passo.numero}</span>
      <span className="acn-alm-passo-titulo">{titulo || passo.rotulo}{complemento ? <span className="acn-alm-passo-compl"> {complemento}</span> : null}</span>
      {onAlternar && (
        <button type="button" className="acn-alm-passo-alterna" onClick={onAlternar} aria-expanded={!recolhido} data-teste="alternar-destino">
          {recolhido ? 'Ver o destino' : 'Recolher'} <Icone path={recolhido ? mdiChevronDown : mdiChevronUp} size={14} />
        </button>
      )}
    </div>
  );
}

/** "Falta: peso do volume 1 · serial de 2 itens · quem paga o frete e mais 1" — cada item leva ao campo. Nada a mostrar quando não falta nada. */
export function LinhaDeFaltas({ faltas, tentou, onIr }: { faltas: FaltaDaEmbalagem[]; tentou: boolean; onIr: (f: FaltaDaEmbalagem) => void }) {
  const { mostradas, restantes, total } = linhaDeFaltas(faltas);
  if (!total) return <span className="acn-alm-falta-linha acn-alm-falta-ok" data-teste="falta-embalagem" data-total="0">Tudo pronto para finalizar.</span>;
  return (
    <span className={'acn-alm-falta-linha' + (tentou ? ' acn-txt-erro' : '')} data-teste="falta-embalagem" data-total={total} role={tentou ? 'alert' : undefined}>
      Falta:{' '}
      {mostradas.map((f, i) => (
        <React.Fragment key={f.chave}>
          {i > 0 && ' · '}
          <button type="button" className="acn-alm-falta-item" data-chave={f.chave} onClick={() => onIr(f)}>{f.texto}</button>
        </React.Fragment>
      ))}
      {restantes > 0 && <span className="acn-alm-falta-mais"> e mais {restantes}</span>}
    </span>
  );
}
