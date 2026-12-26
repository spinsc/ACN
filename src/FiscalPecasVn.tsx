// VISUAL NOVO — as peças das abas do Fiscal (etapa 21 do PLANO_VISUAL_NOVO.md, 26/12/2026): a moldura com a barra e as faixas, a janela e as visões de dentro de uma aba.
import React from 'react';
import { mdiContentCopy } from '@mdi/js';
import { Botao, Chips, Selo } from './Interface';
import { copiarTexto } from './CopiarTexto';
import { mostrarAviso } from './Feedback';
import { podeSairDoDetalhe } from './JanelaFecharFora';
import { ParteVn, TelaVn } from './VisualNovo';
import { JanelaVn } from './VisualNovoJanela';
import './fiscal.css';
import './visual-novo-pcp.css';
import './visual-novo-fiscal.css';

/** A janela das abas do Fiscal: o X e o botão do rodapé fazem o mesmo. */
export function JanelaFis({ titulo, sub, selos, pequena = false, onClose, children, rodape }: { titulo: string; sub?: React.ReactNode; selos?: React.ReactNode; pequena?: boolean; onClose: () => void; children?: React.ReactNode; rodape?: React.ReactNode }) {
  return (
    <JanelaVn titulo={titulo} sub={sub} selos={selos} nome={titulo} tamanho="media" className={pequena ? 'acn-fcad-box-p' : 'acn-fcad-box'} onFechar={onClose} rodape={rodape}>
      <div className="acn-fis-jan">{children}</div>
    </JanelaVn>
  );
}

/** A ajuda e os números da lista, recolhidos em cima dela: aparecem quando o meio da tela (que os mostra antes de escolher) está ocupado ou não cabe. */
export const SobreFis = ({ children }: { children: React.ReactNode }) => <details className="acn-fis-sobre"><summary>Números e explicação</summary><div>{children}</div></details>;

/** As visões de dentro de uma aba. Trocar com algo por salvar no registro ao lado pergunta antes (R15). */
export function VisoesFis({ onChange, ativo, ...resto }: React.ComponentProps<typeof Chips>) {
  const trocar = (id: string) => { if (id !== ativo) void podeSairDoDetalhe().then(pode => { if (pode) onChange(id); }); };
  return <Chips {...resto} ativo={ativo} onChange={trocar} />;
}

/**
 * Uma aba do Fiscal: as visões, a barra (busca, filtros, botões), as faixas de aviso e o conteúdo. Sem `rola`, o conteúdo é a lista com o registro ao lado e ocupa a altura toda.
 * `embutida`: dentro de uma tela que ainda não migrou (Financeiro › Veículos): só as peças novas, sem tomar a área da tela.
 */
export function AbaFis({ visoes, barra, faixas, rola, aberta, embutida, className = '', children }: {
  visoes?: React.ReactNode; barra?: React.ReactNode; faixas?: React.ReactNode; rola?: boolean;
  /** um registro aberto: em tela estreita a barra sai do caminho */
  aberta?: boolean;
  embutida?: boolean; className?: string; children: React.ReactNode;
}) {
  const topo = (<>
    <div className="acn-pcp-topo" data-aberta={aberta && !rola ? '' : undefined}>
      {visoes && <div className="acn-fis-visoes">{visoes}</div>}
      {barra}
    </div>
    <div className="acn-pcp-faixas">{faixas}</div>
  </>);
  if (embutida) return <div className={'acn-vn acn-pcp acn-fis acn-fis-embutida ' + className}>{topo}{children}</div>;
  return <TelaVn className={'acn-pcp acn-fis ' + className} rola={rola} barra={topo}>{children}</TelaVn>;
}

/** O que cada visão das Notas de entrada recebe da aba: os botões das visões, Lista ou Tabela, e se está dentro de uma tela que ainda não migrou. */
export type MolduraFis = { visoes: React.ReactNode; ver: 'lista' | 'tabela'; troca: React.ReactNode; embutida: boolean;
  /** o que a aba tem a avisar nas visões sem a área de receber (as empresas não lidas) */
  avisos: React.ReactNode };

/** A chave de acesso de um documento, com o botão de copiar. */
export function ChaveDeAcesso({ chave }: { chave: string }) {
  const copiar = async () => { const ok = await copiarTexto(chave); mostrarAviso(ok ? 'Chave copiada.' : 'Não foi possível copiar: selecione a chave e copie à mão.', ok ? 'ok' : 'erro'); };
  return (
    <ParteVn titulo="Chave de acesso" extra={<Botao pequeno variante="discreto" icone={mdiContentCopy} aria-label="Copiar a chave" onClick={copiar} />}>
      <div className="acn-fcad-chave">{chave}</div>
    </ParteVn>
  );
}

/** O que a conferência achou num documento que acabou de ser lido. */
export function AchadosFis({ lista, nomes }: { lista: { nivel: string; regra: string; texto: string }[]; nomes: Record<string, string> }) {
  if (!lista.length) return <Selo familia="ok" ponto={false}>Nenhum achado</Selo>;
  return (
    <div className="acn-fcad-resultado">
      {lista.map((a, i) => (
        <div key={i} className={'acn-fcad-achado ' + (a.nivel === 'bloqueia' ? 'acn-fcad-achado-b' : 'acn-fcad-achado-a')}>
          <Selo familia={a.nivel === 'bloqueia' ? 'erro' : 'atencao'} ponto={false}>{a.nivel === 'bloqueia' ? 'Bloqueia' : 'Alerta'}</Selo>
          <span><strong>{nomes[a.regra] || a.regra}.</strong> {a.texto}</span>
        </div>
      ))}
    </div>
  );
}

/** Notas de entrada: o primeiro item da Lista é a área de receber documentos (soltar arquivos, o emissor, o que foi lido e o Guardar). No celular é por ele que se chega lá. */
export const RECEBER = 'receber';
export type Recebimento = { tem: boolean; linha: React.ReactNode; corpo: React.ReactNode; avisos: React.ReactNode; ajuda: React.ReactNode };
