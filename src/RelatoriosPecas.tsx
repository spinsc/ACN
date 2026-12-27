// VISUAL NOVO — RELATÓRIOS (etapa 24, 27/12/2026): as peças que se repetem em cada relatório. As contas e as leituras moram no arquivo de cada assunto. Visual: visual-novo-relatorios.css.
import React from 'react';
import { mdiPrinterOutline } from '@mdi/js';
import { Botao, Faixa, Selo, diaISO } from './Interface';
import { TituloVn } from './VisualNovo';
import { useFiltroNoEndereco } from './FiltroNoEndereco';
import { abrirOpPeloEndereco } from './OpNoEndereco';
import type { Database } from './banco/tipos.op';
import './visual-novo-relatorios.css';

type LinhaDaOp = Database['public']['Tables']['oples']['Row'];
/** A OP como cada relatório a lê: o número e a etapa sempre, o resto conforme as colunas pedidas. */
export type OpDoRelatorio = Pick<LinhaDaOp, 'id' | 'opl' | 'status_geral'> & Partial<LinhaDaOp>;

export function fmtDt(d: unknown) { return d ? new Date(d as string).toLocaleString('pt-BR') : '—'; }
// Etapa 7.33 (R16, resposta do usuário em 01/10/2026): new Date("2026-10-02") é meia-noite de Londres, que no Brasil ainda é o dia 1 — a data de entrada e a previsão de entrega das OPs
// (colunas do tipo DATE) e a previsão de recebimento das compras (guardada como meia-noite UTC) saíam UM DIA ANTES, em todos os relatórios. O dia sai direto do texto; só a data com hora
// de verdade (data_abertura, data_entrega…) continua pelo fuso de quem usa. Mesma regra já aplicada na Logística (7.10) e no RH (7.15).
export function fmtData(d: unknown) {
  if (!d) return '—';
  const m = String(d).match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ]00:00(?::00(?:\.0+)?)?(?:Z|\+00(?::?00)?)?)?$/);
  if (m) return `${m[3]}/${m[2]}/${m[1]}`;
  return new Date(d as string).toLocaleDateString('pt-BR');
}
export function fmtH(h: unknown) { return h != null ? Number(h).toFixed(1)+'h' : '—'; }
export function iniPeriodo() {
  const d = new Date(); d.setDate(d.getDate()-30);
  return diaISO(d);
}

/** O mês de um relatório (Markup e Comissões) no endereço: `#/relatorios/comissoes?mes=2026-10`. O mês de agora é o padrão e não aparece; "Todos" (vazio na tela) vira a palavra `todos` no endereço,
 *  porque um valor vazio nunca é escrito (26/11/2026, Fase 5, parte 3). */
export function useMesDoRelatorio(aba: string): [string, (v: string) => void] {
  const d = new Date();
  const atual = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  const [m, setM] = useFiltroNoEndereco({ tela: 'relatorios', aba, chave: 'mes', padrao: atual, validar: v => v === 'todos' || /^\d{4}-(0[1-9]|1[0-2])$/.test(v) });
  return [m === 'todos' ? '' : m, (v: string) => setM(v === '' ? 'todos' : v)];
}

/** O nome do relatório, o que se faz com ele (imprimir, baixar) e, embaixo, os filtros. */
export function CabecaDoRelatorio({ titulo, contagem, sub, acoes, children }: { titulo: string; contagem?: number | null; sub?: React.ReactNode; acoes?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <header className="acn-relv-cabeca">
      <TituloVn sub={sub} acoes={acoes} selos={contagem != null ? <Selo familia="neutro" ponto={false}>{contagem}</Selo> : undefined}>{titulo}</TituloVn>
      {children && <div className="acn-filtros acn-filtros-campos acn-relv-filtros">{children}</div>}
    </header>
  );
}

export type Numero = { l: string; v: React.ReactNode; sub?: React.ReactNode; tom?: 'ruim' | 'atencao' | 'bom'; onClick?: () => void; ligado?: boolean; teste?: string };
/** Os números do alto. O vermelho e o âmbar só acendem quando há o que olhar (R14). `naoLido`: a leitura falhou, e zero seria mentira. */
export function Numeros({ itens, carregando = false, naoLido = false, teste }: { itens: Numero[]; carregando?: boolean; naoLido?: boolean; teste?: string }) {
  if (!itens.length) return null;
  return (
    <div className="acn-kpis acn-relv-numeros" data-teste={teste}>
      {itens.map(k => {
        const dentro = <><span className="rot">{k.l}</span><span className="val acn-num" data-teste={k.teste}>{carregando ? '...' : naoLido ? '—' : k.v}</span>{k.sub && <span className="sub">{k.sub}</span>}</>;
        const tom = carregando || naoLido ? undefined : k.tom;
        return k.onClick
          ? <button key={k.l} type="button" className="acn-kpi clicavel" data-tom={tom} aria-pressed={!!k.ligado} data-zero={k.v === 0 && !naoLido ? '' : undefined} onClick={k.onClick}>{dentro}</button>
          : <div key={k.l} className="acn-kpi" data-tom={tom}>{dentro}</div>;
      })}
    </div>
  );
}

/** De, Até e Filtrar. */
export function CamposDoPeriodo({ ini, setIni, fim, setFim, onFiltrar }: { ini: string; setIni: (v: string) => void; fim: string; setFim: (v: string) => void; onFiltrar: () => void }) {
  return (
    <>
      <div className="form-group"><label className="acn-label">De</label><input type="date" className="acn-input" aria-label="De" value={ini} onChange={e=>setIni(e.target.value)}/></div>
      <div className="form-group"><label className="acn-label">Até</label><input type="date" className="acn-input" aria-label="Até" value={fim} onChange={e=>setFim(e.target.value)}/></div>
      <Botao variante="primario" onClick={onFiltrar}>Filtrar</Botao>
    </>
  );
}

export const BotaoImprimir = () => <Botao variante="secundario" icone={mdiPrinterOutline} onClick={()=>window.print()}>Imprimir</Botao>;

/** O número da OP abre a janela-resumo dela (R5), por cima do relatório. */
export function NumeroDaOp({ opl, children }: { opl: string | null | undefined; children?: React.ReactNode }) {
  if (!opl) return <>—</>;
  return <button type="button" className="acn-vn-kc-codigo acn-relv-op" title={`Abrir a OP ${opl}`} onClick={() => abrirOpPeloEndereco(opl)}>{children ?? opl}</button>;
}

/** O corpo de um relatório: carregando, não lido, vazio ou a tabela. Leitura recusada nunca vira "nenhum registro". */
export function Resultado({ carregando, erro, oQue, onTentar, vazio, children }: { carregando: boolean; erro?: string; oQue: string; onTentar?: () => void; vazio?: string | false | null; children: React.ReactNode }) {
  if (carregando) return <div className="acn-empty">Carregando...</div>;
  if (erro) return <NaoLido oQue={oQue} erro={erro} onTentar={onTentar} />;
  if (vazio) return <div className="acn-empty">{vazio}</div>;
  return <div className="acn-rolagem">{children}</div>;
}

/** A leitura que o banco recusou, com o Tentar de novo. */
export function NaoLido({ oQue, erro, onTentar }: { oQue: string; erro: string; onTentar?: () => void }) {
  return <Faixa tom="erro" acao={onTentar && <Botao pequeno onClick={onTentar}>Tentar de novo</Botao>}>Não foi possível ler {oQue} ({erro}). Isto NÃO quer dizer que não haja nada.</Faixa>;
}
