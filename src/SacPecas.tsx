// SAC: as cores das etapas, as contas e os selos que o quadro, a lista, a tabela e a ficha da OS usam (saíram do SacTab.tsx em 27/12/2026, etapa 23 do PLANO_VISUAL_NOVO.md; as regras são as mesmas).
import React from 'react';
import { Selo, type Familia } from './Interface';
import { diasNaEtapa, osParada, progressoDaOS, quemTemQueAgir } from './SacFluxo';
import type { ItemSac, OrdemSac } from './SacTipos';
import type { TomVn } from './VisualNovoRegras';

export const STATUS_COR: Record<string, string> = {
  // Fluxo LAB (OS padrão)
  'Diagnóstico':                   '#0891b2',
  'Aberta':                        '#3b82f6',
  'Orçamento Pronto':              '#7c3aed',
  'Orç. Enviado':                  '#f59e0b',
  'Aprovado':                      '#0ea5e9',   // M5 (03/11/2026): era verde (#22c55e), como se a OS estivesse pronta; ainda falta a execução
  'Reprovado':                     '#ef4444',
  'Em Execução':                   '#8b5cf6',
  'Concluído':                     '#0d9488',
  'Entregue':                      '#166534',
  // Fluxo MANUTENÇÃO VEICULAR
  'Em Cotação':                    '#0891b2',
  'Aguardando Aprovação Cliente':  '#f59e0b',
  'Em Provisionamento':            '#7c3aed',
  'Aguardando Aceite SAC':         '#f59e0b',
  'Provisionada':                  '#0ea5e9',   // M5 (03/11/2026): idem; a data está marcada, mas o serviço não começou
  'Aguardando Início':             '#f59e0b',
  'Verificação e Orçamento':       '#8b5cf6',
  'Aguardando Envio Fiscal':       '#f59e0b',
  'Aguardando Emissão NF':         '#0891b2',
  'Faturada - Aguardando Entrega': '#166534',
  'Cancelada':                     '#6b7280',   // S4 (29/10/2026): cancelada pelo SAC, com motivo
};

// Etapa 12d3 (01/10/2026): na tela a cor do status vem da FAMÍLIA do guia de interface (a mesma de todas as telas), não do hexadecimal acima, que segue valendo só para
// as opções do filtro e para o PDF da OS. Regra: pedindo ação ou resposta de alguém = atenção; em andamento no laboratório/produção = marca; já tratado = ok; recusado = erro.
export const FAMILIA_STATUS_SAC: Record<string, Familia> = {
  'Diagnóstico': 'info', 'Aberta': 'info', 'Orçamento Pronto': 'marca', 'Orç. Enviado': 'atencao', 'Aprovado': 'info', 'Reprovado': 'erro',   // M5 (03/11/2026, escolha do usuário): Aprovado e Provisionada deixam de ser verdes (verde = terminou); viram azul de andamento
  'Em Execução': 'marca', 'Concluído': 'ok', 'Entregue': 'ok',
  'Em Cotação': 'info', 'Aguardando Aprovação Cliente': 'atencao', 'Em Provisionamento': 'marca', 'Aguardando Aceite SAC': 'atencao', 'Provisionada': 'info',
  'Aguardando Início': 'atencao', 'Verificação e Orçamento': 'marca',
  'Aguardando Envio Fiscal': 'atencao', 'Aguardando Emissão NF': 'info', 'Faturada - Aguardando Entrega': 'ok', 'Cancelada': 'neutro',
};

// Etapa 7.21 (01/10/2026, R16): prazo_orcamento e data_prevista_pos_aprovacao são do tipo DATE ("2026-09-30"). new Date("2026-09-30") é meia-noite de Londres, que no
// Brasil ainda é o dia anterior: a lista e o PDF mostravam essas datas um dia antes do real. Texto só com a data: o dia sai direto do texto.
// Data com hora (data_abertura, data_aprovacao, data_saida...) continua pelo fuso de quem usa. Mesmo erro já corrigido na Logística (7.10) e no RH (7.15).
export const fmtDataSAC = (d: string | number | Date | null | undefined) => !d ? '—' : /^\d{4}-\d{2}-\d{2}$/.test(String(d)) ? String(d).split('-').reverse().join('/') : new Date(d).toLocaleDateString('pt-BR');
export const fmtVal = (v: unknown) => v != null ? `R$ ${Number(v).toLocaleString('pt-BR', { minimumFractionDigits:2 })}` : '—';

/** A OS de manutenção veicular, reconhecida pelo nome da categoria. */
export const isVeicular = (tp: string) => {
  const t = (tp||'').toLowerCase().replace(/[çc]/g,'c').replace(/[ãa]/g,'a').replace(/[êe]/g,'e');
  return (t.includes('manutencao') || t.includes('garantia')) &&
         (t.includes('veicular') || t.includes('veiculo'));
};

/** O valor que o quadro, a lista e a tabela mostram: o do orçamento, ou a soma dos itens da cotação. */
export const valorDaOS = (o: OrdemSac) => {
  const v = Number(o.valor_orcamento) || 0;
  const itensTotal = Array.isArray(o.itens_cotacao) && o.itens_cotacao.length
    ? o.itens_cotacao.reduce((acc: number, i: ItemSac) => acc + (Number(i.quantidade) || 1) * (Number(i.valor_unitario) || 0), 0) : 0;
  return v > 0 ? v : (itensTotal > 0 ? itensTotal : null);
};

/** A cor da lateral do cartão: vermelho só no que pede ação (parada, reprovada ou com orçamento a renegociar). */
export const tomDaOS = (o: OrdemSac, naoLida: boolean): TomVn => (o.revisao_pendente || o.status === 'Reprovado' || osParada(o)) ? 'ruim' : naoLida ? 'info' : 'neutro';

// Empresa da OS (ACN ou DETECH), como o faturamento da OP. OS antigas não têm (null) e podem ser definidas clicando na etiqueta.
export const EMPRESAS_OS = ['ACN', 'DETECH'];

export function StatusDaOS({ os }: { os: OrdemSac }) {
  return <Selo familia={FAMILIA_STATUS_SAC[os.status!] || 'neutro'}>{os.status}</Selo>;
}

// S5 (29/10/2026): a barra de progresso serve aos dois caminhos (Laboratório e veículo, cobrada ou sem cobrança): um bloco por etapa do caminho da OS (SacFluxo.ts, `progressoDaOS`), as feitas em verde, a atual em azul.
// Sem barra para a OS cancelada, reprovada ou numa etapa que o caminho dela não conhece (melhor sem barra do que uma barra errada).
export function BarraDaOS({ os }: { os: OrdemSac }) {
  const p = progressoDaOS(os);
  if (!p) return null;
  return (
    <div className="acn-sac-barra-wrap" title={`Etapa ${p.indice + 1} de ${p.total}: ${p.atual}`}>
      <div className="acn-sac-barra" role="progressbar" aria-label={`Progresso da OS ${os.numero_os}`} aria-valuemin={1} aria-valuemax={p.total} aria-valuenow={p.indice + 1}>
        {p.passos.map(x => <span key={x.nome} className={'passo ' + x.estado} />)}
      </div>
      <span className="acn-fraco">etapa {p.indice + 1} de {p.total}</span>
    </div>
  );
}

// S5 (29/10/2026): a OS de garantia aponta a ficha (a ficha já apontava a OS desde a S1); o clique abre a ficha na aba Garantia
export function SeloFichaDaOS({ os, numero, onAbrir }: { os: OrdemSac; numero?: string; onAbrir: (os: OrdemSac) => void }) {
  if (!os?.garantia_id) return null;
  return <Selo familia="marca" ponto={false} title="Abrir a ficha de garantia desta OS" onClick={(e) => { e.stopPropagation(); onAbrir(os); }}>Ficha {numero || 'de garantia'}</Selo>;
}

/** Há quantos dias a OS está na etapa; vermelho quando já está parada (7 dias ou mais na mesma etapa). */
export function DiasNaEtapa({ os }: { os: OrdemSac }) {
  const a = quemTemQueAgir(os), dias = diasNaEtapa(os);
  if (!a || dias == null) return null;
  return osParada(os)
    ? <Selo familia="erro" ponto={false} title={`Há ${dias} dia(s) na mesma etapa. ${a.oque}.`}>parada há {dias} dias</Selo>
    : <span className="acn-fraco">{dias === 0 ? 'nesta etapa desde hoje' : `há ${dias} dia${dias === 1 ? '' : 's'} nesta etapa`}</span>;
}

// S4 (29/10/2026): quem tem que agir na OS e há quantos dias ela está na etapa
export function QuemAgeDaOS({ os }: { os: OrdemSac }) {
  const a = quemTemQueAgir(os);
  if (!a) return null;
  return (
    <div className="acn-selos acn-sac-agir">
      <Selo familia="neutro" ponto={false} title={a.oque}>Aguarda: {a.quem}</Selo>
      <DiasNaEtapa os={os} />
    </div>
  );
}

function EtiquetaEmpresaOS({ os, onTrocar }: { os: OrdemSac; onTrocar: (os: OrdemSac) => void }) {
  // o clique define ou troca a empresa: ACN verde-água da marca, DETECH azul, OS sem empresa cinza com "+ empresa"
  const familia = os.empresa === 'ACN' ? 'marca' : os.empresa === 'DETECH' ? 'info' : 'neutro';
  return (
    <Selo familia={familia} ponto={false} onClick={(e) => { e.stopPropagation(); onTrocar(os); }}
      title={EMPRESAS_OS.includes(os.empresa!) ? 'Clique para trocar a empresa desta OS' : 'OS sem empresa — clique para definir'}>
      {os.empresa || '+ empresa'}
    </Selo>
  );
}

/** Os selos que acompanham o número da OS: empresa, pedido de venda, Telecom, ficha de garantia e lote. */
export function SelosDaOS({ os, numeroDaFicha, onTrocarEmpresa, onAbrirFicha, comLote }: { os: OrdemSac; numeroDaFicha?: string; onTrocarEmpresa: (os: OrdemSac) => void; onAbrirFicha: (os: OrdemSac) => void; comLote?: boolean }) {
  return <>
    <EtiquetaEmpresaOS os={os} onTrocar={onTrocarEmpresa} />
    {/* S3 (29/10/2026): o pedido de venda do card do CRM de onde a OS foi lançada (a OS antiga e a aberta pelo SAC não têm) */}
    {os.numero_pv && <Selo familia="neutro" ponto={false} title="Pedido de venda do card do CRM de onde esta OS foi lançada">PV {os.numero_pv}</Selo>}
    {/* Telecom (03/12/2026): a OS cujo atendimento em campo é do Telecom */}
    {os.atendimento_setor === 'Telecom' && <Selo familia="info" ponto={false} title="O atendimento em campo desta OS é do Telecom (aparece na aba Campo do Telecom)">Telecom</Selo>}
    <SeloFichaDaOS os={os} numero={numeroDaFicha} onAbrir={onAbrirFicha} />
    {comLote && os.lote_id && <Selo familia="marca" ponto={false} title={os.lote_descricao || 'Faz parte de um lote de OS'}>Lote</Selo>}
  </>;
}
