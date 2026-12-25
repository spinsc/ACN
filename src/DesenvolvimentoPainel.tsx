// ─────────────────────────────────────────────────────────────────────────────
// DESENVOLVIMENTO — painel de atenção (D6 do PLANO_DESENVOLVIMENTO_ENGENHARIA.md, 19/10/2026)
//
// No alto da aba: o que precisa de alguém agora — esperando a MINHA decisão, esperando decisão de alguém, atrasadas, paradas há 7 dias ou mais, com o custo acima da meta e com ressalva em aberto.
// Cada cartão é também um filtro da lista (clicar de novo desliga). A conta de cada alerta é uma só (alertasDaDemanda, em DesenvolvimentoModelo.ts), a mesma dos selos que aparecem no cartão da demanda.
// ─────────────────────────────────────────────────────────────────────────────
import React from 'react';
import { Selo, type Familia } from './Interface';
import { DIAS_PARADA, alertasDaDemanda, dadosDoEntregavel, custoEstimado, modeloGuiado } from './DesenvolvimentoModelo';
import type { Livre } from './LivreTipos';
import type { DemandaDev } from './DesenvolvimentoDominio';

const brl = (v: unknown) => Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

export const ALERTAS: { id: string; rotulo: string; tom: string; vale: (a: ReturnType<typeof alertasDaDemanda>) => boolean }[] = [
  // 28/10/2026: o material de uma compra chegou e o desenvolvimento ainda não começou (vermelho: é o que a Engenharia não pode deixar passar); esperar o material é só informação
  { id: 'material', rotulo: 'Material chegou', tom: 'erro', vale: a => a.materialChegouDias !== null },
  { id: 'espera', rotulo: 'Aguardando material', tom: 'atencao', vale: a => a.esperandoMaterial },
  { id: 'minha', rotulo: 'Esperando a minha decisão', tom: 'atencao', vale: a => a.esperandoMinha },
  { id: 'decisao', rotulo: 'Esperando decisão', tom: 'info', vale: a => a.esperandoDecisao },
  { id: 'atrasada', rotulo: 'Atrasadas', tom: 'erro', vale: a => a.atrasadaEtapa > 0 || a.prazoVencido > 0 },
  { id: 'parada', rotulo: `Paradas há ${DIAS_PARADA}+ dias`, tom: 'atencao', vale: a => a.parada > 0 },
  { id: 'custo', rotulo: 'Custo acima da meta', tom: 'erro', vale: a => a.custoAcima },
  { id: 'ressalva', rotulo: 'Com ressalva em aberto', tom: 'marca', vale: a => a.ressalvas > 0 },
];
export const passaNoAlerta = (al: ReturnType<typeof alertasDaDemanda>, alerta: string) => alerta === 'todos' || !!ALERTAS.find(a => a.id === alerta)?.vale(al);

const SUB: Record<string, (n: number, itens: { al: ReturnType<typeof alertasDaDemanda> }[]) => string> = {
  material: (n) => (n ? 'falta iniciar o desenvolvimento' : 'nenhum esperando início'),
  espera: (n) => (n ? 'esperam chegar uma compra' : 'nenhum esperando compra'),
  minha: (n, itens) => (n ? 'esperam você decidir' : 'nada esperando você'),
  decisao: (n) => (n ? 'portas ou mudanças pedidas' : 'nenhuma porta pedida'),
  atrasada: (n) => (n ? 'etapa ou prazo do projeto vencido' : 'tudo no prazo'),
  parada: (n) => (n ? 'sem ninguém mexer' : 'todas andando'),
  custo: (n) => (n ? 'estimado ou real acima da meta' : 'dentro da meta'),
  ressalva: (n, itens) => (n ? `${itens.reduce((s, i) => s + i.al.ressalvas, 0)} ressalva(s) no total` : 'nenhuma em aberto'),
};

type ComAlertas = { d: DemandaDev; al: ReturnType<typeof alertasDaDemanda> };
export function PainelDaEngenharia({ itens, alerta, onAlerta }: { itens: ComAlertas[]; alerta: string; onAlerta: (id: string) => void }) {
  if (!itens.length) return null;
  return (
    <div className="acn-dev-painel-kpis" data-painel>
      {ALERTAS.map(a => {
        const n = itens.filter(i => a.vale(i.al)).length;
        const ativo = alerta === a.id;
        return (
          <button key={a.id} type="button" aria-pressed={ativo} data-alerta={a.id} data-tom={n > 0 ? a.tom : undefined} title={SUB[a.id](n, itens.filter(i => a.vale(i.al)))}
            className={'acn-dev-alerta' + (ativo ? ' ativo' : '') + (n === 0 && !ativo ? ' apagado' : '')} onClick={() => onAlerta(ativo ? 'todos' : a.id)}>
            <span>{a.rotulo}</span><strong className="val">{n}</strong>
          </button>
        );
      })}
    </div>
  );
}

/** Os selos de alerta no alto do cartão de uma demanda. */
export function SelosDeAlerta({ al }: Livre) {
  const pl = (n: number, s: string, p: string) => `${n} ${n === 1 ? s : p}`;
  const itens: [Familia, string][] = [];
  if (al.materialChegouDias !== null && al.materialChegouDias !== undefined) itens.push(['erro', al.materialChegouDias === 0 ? 'Material chegou hoje: pode iniciar' : `Material chegou há ${pl(al.materialChegouDias, 'dia', 'dias')} e o desenvolvimento não começou`]);
  if (al.esperandoMaterial) itens.push(['atencao', 'Aguardando material']);
  if (al.atrasadaEtapa > 0) itens.push(['erro', `Etapa atrasada há ${pl(al.atrasadaEtapa, 'dia', 'dias')}`]);
  if (al.prazoVencido > 0) itens.push(['erro', `Prazo do projeto vencido há ${pl(al.prazoVencido, 'dia', 'dias')}`]);
  if (al.parada > 0) itens.push(['atencao', `Parada há ${al.parada} dias`]);
  if (al.esperandoMinha) itens.push(['atencao', 'Esperando a sua decisão']);
  else if (al.esperandoDecisao) itens.push(['info', 'Esperando decisão']);
  if (al.mudancaPendente && !al.esperandoDecisao) itens.push(['info', 'Mudança aprovada: falta a nova revisão']);
  if (al.custoAcima) itens.push(['erro', 'Custo acima da meta']);
  if (al.ressalvas > 0) itens.push(['atencao', pl(al.ressalvas, 'ressalva em aberto', 'ressalvas em aberto')]);
  if (!itens.length) return null;
  return <div className="acn-dev-alertas" data-alertas>{itens.map(([f, t], i) => <Selo key={i} familia={f} ponto={false}>{t}</Selo>)}</div>;
}

/** Meta × estimado × real, uma linha por demanda que já tenha algum desses números. */
export function TabelaDeCustos({ itens }: { itens: ComAlertas[] }) {
  const linhas = itens.filter((i: Livre) => modeloGuiado(i.d)).map((i: Livre) => {
    const meta = Number(dadosDoEntregavel(i.d, 'meta_custo')?.custo_alvo) || 0;
    const bom = dadosDoEntregavel(i.d, 'bom_prelim');
    const estimado = bom?.linhas?.length ? custoEstimado(bom) : 0;
    const real = Number(dadosDoEntregavel(i.d, 'custo_real')?.custo_real) || 0;
    return { d: i.d, meta, estimado, real };
  }).filter((l: Livre) => l.meta || l.estimado || l.real);
  if (!linhas.length) return null;
  const pct = (a: number, meta: number) => { if (!a || !meta) return null; const p = Math.round(((a - meta) / meta) * 1000) / 10; return <Selo familia={p > 0 ? 'erro' : 'ok'} ponto={false}>{p > 0 ? '+' : ''}{p.toLocaleString('pt-BR')}%</Selo>; };
  return (
    <details className="acn-dev-historico acn-dev-custos">
      <summary>Custo estimado × meta por demanda ({linhas.length})</summary>
      <div className="acn-rolagem"><table className="acn-tabela acn-densa">
        <thead><tr><th>Demanda</th><th>Meta</th><th>Estimado</th><th>Real</th></tr></thead>
        <tbody>
          {linhas.map((l: Livre) => (
            <tr key={l.d.id}>
              <td>{l.d.numero_opl ? `OP ${l.d.numero_opl} — ` : ''}{l.d.titulo}</td>
              <td>{l.meta ? brl(l.meta) : '—'}</td>
              <td>{l.estimado ? <>{brl(l.estimado)} {pct(l.estimado, l.meta)}</> : '—'}</td>
              <td>{l.real ? <>{brl(l.real)} {pct(l.real, l.meta)}</> : '—'}</td>
            </tr>
          ))}
        </tbody>
      </table></div>
    </details>
  );
}
