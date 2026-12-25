// Peças da demanda do setor (etapa 7 do visual novo, 25/12/2026): o resumo, os anexos e o histórico, iguais na janela Resumo e no detalhe ao lado da lista.
import React from 'react';
import { mdiPaperclip } from '@mdi/js';
import { GrupoDeArquivos, LinkDeArquivo } from './ArquivoPrivadoTela';
import { LinhaVn, ParteVn } from './VisualNovo';
import Icone from './Icone';
import Linkify from './Linkify';
import type { Database } from './banco/tipos.demandas';

/** a demanda como a tela a tem: a linha do banco mais o valor da compra, que mora em outra tabela */
export type DemandaDaTela = Partial<Database['public']['Tables']['demandas_setoriais']['Row']>;
type LogDaDemanda = { texto?: string; usuario?: string; hora?: string };
type AnexoDaDemanda = { nome?: string; url?: string; descricao?: string };

export const descricaoLimpa = (d: { descricao?: string | null }) => d.descricao?.replace('[AJUSTE] ', '').replace('[SAC-DIAG] ', '').replace('[SAC-EXEC] ', '') || '—';
const dataHora = (v: string | null | undefined) => (v ? new Date(v).toLocaleString('pt-BR') : null);

/** as linhas do resumo; o que está vazio não aparece. `menos` tira o que o detalhe já mostra no alto. */
export function LinhasDaDemanda({ d, menos = [] }: { d: DemandaDaTela; menos?: string[] }) {
  const itens: [string, React.ReactNode][] = [
    ['Status', d.status],
    ['Tipo', d.tipo_solicitacao === 'cotacao' ? 'Cotação' : d.tipo_solicitacao === 'compra' ? 'Compra' : d.tipo_solicitacao],
    ['Setor', [d.setor_origem, d.setor_destino].filter(Boolean).join(' → ')],
    ['OP', d.numero_opl || (d as { opl?: string | null }).opl],
    ['Quantidade', d.quantidade ? `${d.quantidade} ${d.unidade || ''}`.trim() : null],
    ['Solicitado por', d.criado_por_nome || d.criado_por],
    ['Aberta em', dataHora(d.data_abertura)],
    ['Responsável', d.responsavel_nome],
    ['Concluída em', dataHora(d.data_conclusao)],
    ['Tempo de execução', d.tempo_execucao_horas != null ? `${Number(d.tempo_execucao_horas).toFixed(1)}h úteis` : null],
    ['Valor da compra', d.valor_compra != null ? Number(d.valor_compra).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) : null],
    ['Prev. recebimento', d.data_prevista_recebimento ? new Date(String(d.data_prevista_recebimento).slice(0, 10) + 'T00:00:00').toLocaleDateString('pt-BR') : null],
    ['Centro de custo', d.centro_custo],
    ['Prioridade', d.prioridade],
  ];
  return <>{itens.filter(([k, v]) => v !== null && v !== undefined && v !== '' && !menos.includes(k)).map(([k, v]) => <LinhaVn key={k} nome={k}>{v}</LinhaVn>)}</>;
}

/** descrição inteira, anexos e observações de execução */
export function TextosDaDemanda({ d }: { d: DemandaDaTela }) {
  const anexos = (Array.isArray(d.anexos) ? d.anexos : []) as AnexoDaDemanda[];
  return (
    <>
      <ParteVn titulo="Descrição"><div className="acn-set-texto"><Linkify text={descricaoLimpa(d)} /></div></ParteVn>
      <GrupoDeArquivos zip="Anexos da demanda">
        {anexos.length > 0 && (
          <ParteVn titulo="Anexos">
            <div className="acn-selos">
              {anexos.map((a, i) => (
                <span key={i} className="acn-sd-anexo">
                  <LinkDeArquivo nome={a.nome} valor={a.url} className="acn-tag"><Icone path={mdiPaperclip} size={12} /> {a.nome || 'arquivo'}</LinkDeArquivo>
                  {a.descricao && <span className="acn-ajuda acn-sd-anexo-desc">{a.descricao}</span>}
                </span>
              ))}
            </div>
          </ParteVn>
        )}
      </GrupoDeArquivos>
      {d.observacoes_execucao && <ParteVn titulo="Observações de execução"><div className="acn-set-texto"><Linkify text={d.observacoes_execucao} /></div></ParteVn>}
    </>
  );
}

/** o histórico da demanda, na ordem em que foi escrito */
export function LogsDaDemanda({ d }: { d: DemandaDaTela }) {
  const logs = (Array.isArray(d.logs_demanda) ? d.logs_demanda : []) as LogDaDemanda[];
  return (
    <div className="acn-set-logs">
      {logs.map((l, i) => (
        <div key={i}>
          <span>{l.hora ? new Date(l.hora).toLocaleString('pt-BR') : ''} · {l.usuario || ''}</span>
          <p>{l.texto}</p>
        </div>
      ))}
    </div>
  );
}
