// ─────────────────────────────────────────────────────────────────────────────
// VISUAL NOVO (modelo Q) — peças de tela. Plano: PLANO_VISUAL_NOVO.md. Visual: visual-novo.css.
//
// Como se monta uma tela:
//   <TelaVn abas={<AbasVn … />}> <ListaDetalhe … /> </TelaVn>            tela que hoje é tabela (R4)
//   <TelaVn abas={…} barra={<BarraVn …/>}> <QuadroVn>…</QuadroVn> </TelaVn>   tela que hoje é kanban (R3)
//   <TelaVn abas={…} rola> … </TelaVn>                                      página comum, que rola inteira
// Dentro de `acn-vn` as peças de sempre (Botao, Chips, Selo, Faixa, tabela, campo) já saem com o visual novo: não é preciso trocá-las.
// ─────────────────────────────────────────────────────────────────────────────
import React, { useRef } from 'react';
import { mdiAlertOutline, mdiCheck, mdiClockOutline, mdiClose, mdiInformationOutline, mdiMagnify } from '@mdi/js';
import Icone from './Icone';
import { Abas, Chips } from './Interface';
import { podeSairDoDetalhe } from './JanelaFecharFora';
import type { TomVn } from './VisualNovoRegras';

const juntar = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

/** A área da tela inteira. Sem `rola`, o conteúdo ocupa a altura que sobra e cada parte rola por dentro (lista e detalhe, quadro). */
export function TelaVn({ abas, barra, rola, className, children }: { abas?: React.ReactNode; barra?: React.ReactNode; rola?: boolean; className?: string; children: React.ReactNode }) {
  return (
    <div className={juntar('acn-vn acn-vn-tela', rola && 'acn-vn-rola', className)}>
      {abas}
      {barra}
      <div className="acn-vn-conteudo">{children}</div>
    </div>
  );
}

/** Troca que tira a pessoa do detalhe: pergunta antes se há algo por salvar NESTA tela ou janela (R15). */
function useTrocaComPergunta(ativo: string, onChange: (id: string) => void) {
  const ref = useRef<HTMLDivElement>(null);
  const trocar = (id: string) => { if (id !== ativo) void podeSairDoDetalhe(ref.current?.closest('.acn-vn')).then(pode => { if (pode) onChange(id); }); };
  return { ref, trocar };
}

/** As abas da tela. Trocar de aba com algo por salvar no detalhe pergunta antes. */
export function AbasVn({ onChange, className, ...resto }: React.ComponentProps<typeof Abas>) {
  const { ref, trocar } = useTrocaComPergunta(resto.ativa, onChange);
  return <div ref={ref} className="acn-vn-marca"><Abas {...resto} className={juntar('acn-vn-abas', className)} onChange={trocar} /></div>;
}

/** Quadro | Lista | Tabela. Também sai do detalhe, então também pergunta (R15). */
export function VisaoVn({ onChange, className, rotulo = 'Como mostrar', ...resto }: React.ComponentProps<typeof Chips>) {
  const { ref, trocar } = useTrocaComPergunta(resto.ativo, onChange);
  return <div ref={ref} className="acn-vn-marca"><Chips {...resto} rotulo={rotulo} className={juntar('acn-vn-visao', className)} onChange={trocar} /></div>;
}

/** Busca, filtros e, à direita, a troca de visão e o botão principal. */
export function BarraVn({ children, direita }: { children: React.ReactNode; direita?: React.ReactNode }) {
  return <div className="acn-vn-barra">{children}{direita && <div className="acn-vn-barra-dir">{direita}</div>}</div>;
}

export function BuscaVn({ valor, onChange, dica, className, ...resto }: { valor: string; onChange: (v: string) => void; dica: string; className?: string } & Omit<React.InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'type' | 'placeholder'>) {
  return (
    <label className={juntar('acn-vn-busca', className)}>
      <Icone path={mdiMagnify} size={17} />
      <input {...resto} type="search" value={valor} placeholder={dica} aria-label={resto['aria-label'] ?? dica} onChange={e => onChange(e.target.value)} />
      {valor && <button type="button" className="acn-vn-busca-limpar" title="Limpar a busca" aria-label="Limpar a busca" onClick={() => onChange('')}><Icone path={mdiClose} size={16} /></button>}
    </label>
  );
}

const DESENHO: Record<TomVn, string | null> = { ruim: mdiAlertOutline, atencao: mdiClockOutline, bom: mdiCheck, prazo: mdiCheck, info: mdiInformationOutline, neutro: null };

/** A situação, sempre com cor, desenho e texto (R14). */
export function SeloVn({ tom = 'neutro', icone, title, children }: { tom?: TomVn; icone?: string; title?: string; children: React.ReactNode }) {
  const desenho = icone ?? DESENHO[tom];
  return <span className="acn-vn-selo" data-tom={tom} title={title}>{desenho && <Icone path={desenho} size={15} />}<span>{children}</span></span>;
}

/** O recado que a pessoa precisa ver antes de agir: o que houve em negrito, o que fazer embaixo. */
export function FaixaVn({ tom = 'info', titulo, icone, acao, children }: { tom?: 'ruim' | 'atencao' | 'bom' | 'info'; titulo?: React.ReactNode; icone?: string; acao?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="acn-vn-faixa" data-tom={tom} role={tom === 'ruim' ? 'alert' : 'status'}>
      <Icone path={icone ?? DESENHO[tom] ?? mdiInformationOutline} size={24} />
      <div className="acn-vn-faixa-texto">{titulo && <b>{titulo}</b>}{children && <div>{children}</div>}</div>
      {acao}
    </div>
  );
}

/** O nome do registro, a situação ao lado e uma linha de apoio. */
export function TituloVn({ selos, sub, children, acoes }: { selos?: React.ReactNode; sub?: React.ReactNode; children: React.ReactNode; acoes?: React.ReactNode }) {
  return (
    <div className="acn-vn-titulo">
      <div className="acn-vn-titulo-linha"><h1>{children}</h1>{selos}{acoes && <div className="acn-vn-titulo-acoes">{acoes}</div>}</div>
      {sub && <p>{sub}</p>}
    </div>
  );
}

/** Os números e datas que se olha primeiro, em cartões. */
export function DadosVn({ dados }: { dados: { rotulo: string; valor: React.ReactNode; tom?: 'ruim' | 'atencao'; titulo?: string }[] }) {
  return (
    <dl className="acn-vn-dados">
      {dados.map(d => <div key={d.rotulo} title={d.titulo} data-tom={d.tom}><dt>{d.rotulo}</dt><dd>{d.valor}</dd></div>)}
    </dl>
  );
}

/** As etapas por que o registro passa. `atual` é o índice da etapa de agora; as de antes ficam feitas. */
export function PassosVn({ etapas, atual, dicas }: { etapas: string[]; atual: number; /** o que aparece ao parar o mouse em cada passo */ dicas?: string[] }) {
  return (
    <ol className="acn-vn-passos">
      {etapas.map((e, i) => (
        <li key={e} title={dicas?.[i]} data-passo={i < atual ? 'feito' : i === atual ? 'agora' : undefined} aria-current={i === atual ? 'step' : undefined}>
          <i>{i < atual ? <Icone path={mdiCheck} size={16} title="feito" /> : i + 1}</i><span>{e}</span>
        </li>
      ))}
    </ol>
  );
}

/** Título pequeno de uma parte do detalhe. */
export function ParteVn({ titulo, extra, children }: { titulo: React.ReactNode; extra?: React.ReactNode; children?: React.ReactNode }) {
  return <section className="acn-vn-parte"><h3><span>{titulo}</span>{extra}</h3>{children}</section>;
}

/** Cartão branco com título. */
export function CartaoVn({ titulo, extra, className, children }: { titulo?: React.ReactNode; extra?: React.ReactNode; className?: string; children: React.ReactNode }) {
  return <section className={juntar('acn-vn-cartao', className)}>{titulo && <h3><span>{titulo}</span>{extra}</h3>}{children}</section>;
}

/** Uma linha "nome … valor" dentro de um cartão. */
export function LinhaVn({ nome, tom, children }: { nome: React.ReactNode; tom?: 'ruim'; children: React.ReactNode }) {
  return <div className="acn-vn-linha" data-tom={tom}><span>{nome}</span><span>{children}</span></div>;
}

/** Os botões do registro: o próximo passo primeiro; `fim` fica à direita (devolver, imprimir, o menu ⋯). */
export function AcoesVn({ children, fim }: { children?: React.ReactNode; fim?: React.ReactNode }) {
  return <div className="acn-vn-acoes">{children}{fim && <div className="acn-vn-acoes-fim">{fim}</div>}</div>;
}
