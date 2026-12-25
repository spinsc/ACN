// PCP no visual novo (etapa 3 do PLANO_VISUAL_NOVO.md, 25/12/2026): o que aparece ao lado da lista. Só desenho: quem decide o que cada OP permite é a PCPTab, que passa os botões,
// os selos e o menu já prontos, os MESMOS da Tabela (uma condição só para as duas visões).
import React from 'react';
import { mdiOpenInNew } from '@mdi/js';
import { LinkOpl, VeiculoOuEnvio } from './AcnTabShared';
import { LinkLote } from './OpLote';
import { Botao, diaBR } from './Interface';
import { SeloPausa } from './PausaDaOpTela';
import { SeloSaidaConjunta } from './SaidaConjuntaTela';
import { SeloGarantia } from './SeloGarantia';
import { AcoesVn, DadosVn, FaixaVn, ParteVn, PassosVn, SeloVn, TituloVn } from './VisualNovo';
import { passosDaOp } from './OpPassos';
import { linhasDeMaterial, seloDoPrazo } from './PcpLista';
import { textoNoPcp, tomNoPcp } from './PcpFila';
import type { GrupoAcompanhado } from './PcpAbas';
import type { OpNoComercial } from './AguardandoComercial';
import type { Opl } from './OpTipo';
import type { UsuarioLogado } from './UsuarioLogado';

export function SeloDoPrazoVn({ prazo, hoje }: { prazo: string | null | undefined; hoje: string }) {
  const s = seloDoPrazo(prazo, hoje);
  return <SeloVn tom={s.tom}>{s.texto}</SeloVn>;
}

/** O nome da OP no alto do detalhe: o número abre a OP inteira, e ao lado vão os selos que o número leva nas listas (pausa, saída conjunta, garantia). */
export function TituloDaOp({ o, selos, sub, acoes, onAbrir }: { o: Opl; selos?: React.ReactNode; sub: React.ReactNode; acoes?: React.ReactNode; onAbrir: () => void }) {
  return (
    <TituloVn sub={sub} acoes={acoes} selos={<>{selos}<SeloPausa op={o} /><SeloSaidaConjunta op={o} /><SeloGarantia op={o} /></>}>
      <button type="button" className="acn-ats-link acn-pcp-numero" title="Abrir detalhes da OP" onClick={onAbrir}>{o.opl}</button>
    </TituloVn>
  );
}

const tomDoTempo = (horas: number | null): 'ruim' | 'atencao' | undefined => { const t = tomNoPcp(horas); return t === 'erro' ? 'ruim' : t === 'atencao' ? 'atencao' : undefined; };

export const Material = ({ titulo, itens, vazio, teste }: { titulo: string; itens: unknown; vazio: string; teste: string }) => {
  const linhas = linhasDeMaterial(itens);
  return (
    <ParteVn titulo={linhas.length ? `${titulo} · ${linhas.length} ${linhas.length === 1 ? 'item' : 'itens'}` : titulo}>
      {!linhas.length ? <p className="acn-pcp-vazio">{vazio}</p> : (
        <table className="acn-tabela acn-pcp-material" data-teste={teste}>
          <thead><tr><th>Item</th><th className="acn-dir">Quantidade</th></tr></thead>
          <tbody>{linhas.map((l, i) => <tr key={i}><td><b>{l.nome}</b>{l.codigo && <small>cód. {l.codigo}</small>}</td><td className="acn-dir">{l.quantidade}</td></tr>)}</tbody>
        </table>
      )}
    </ParteVn>
  );
};

/** Uma OP da triagem. `acoes` e `menu` nulos = a OP já saiu da triagem (o detalhe mostra o que se via, sem botão velho). */
export function DetalheDaOp({ o, hoje, horas, situacao, carro, acoes, menu, onAbrir, aoVoltarAoLote, semBom }: {
  o: Opl; hoje: string; horas: number | null;
  situacao: React.ReactNode; carro: React.ReactNode; acoes: React.ReactNode; menu: React.ReactNode;
  onAbrir: () => void; aoVoltarAoLote?: () => void;
  /** o que dizer quando não há lista de material */
  semBom?: string;
}) {
  const passos = passosDaOp(o);
  const prazo = seloDoPrazo(o.data_prevista_entrega, hoje);
  return (
    <div data-teste="detalhe-op" data-op={o.opl}>
      <TituloDaOp o={o} onAbrir={onAbrir} selos={<SeloDoPrazoVn prazo={o.data_prevista_entrega} hoje={hoje} />} sub={[o.cliente_nome || '—', o.modelo || o.tipo_projeto].filter(Boolean).join(' · ')}
        acoes={aoVoltarAoLote && <Botao variante="discreto" onClick={aoVoltarAoLote}>Ver o lote</Botao>} />
      {!acoes && <FaixaVn tom="info" titulo="Esta OP saiu da triagem.">O que aparece aqui é a última leitura. Abra a OP inteira para ver onde ela está agora.</FaixaVn>}
      <DadosVn dados={[
        { rotulo: 'Entrega', valor: o.data_prevista_entrega ? diaBR(o.data_prevista_entrega) : 'sem prazo', tom: prazo.tom === 'ruim' ? 'ruim' : undefined },
        { rotulo: 'No PCP', valor: textoNoPcp(horas), tom: tomDoTempo(horas) },
        { rotulo: 'Quantidade', valor: `${o.quantidade || 1} un.` },
        { rotulo: 'Tipo de projeto', valor: o.tipo_projeto || '—' },
      ]} />
      {passos && <ParteVn titulo="Onde a OP está"><PassosVn etapas={passos.etapas} atual={passos.atual} /></ParteVn>}
      <div className="acn-pcp-duas">
        <ParteVn titulo="Situação"><div className="acn-pcp-situacao acn-pcp-caixa" data-teste="situacao">{situacao}</div></ParteVn>
        <ParteVn titulo="Veículo"><div className="acn-pcp-caixa acn-pcp-veiculo">{carro}</div></ParteVn>
      </div>
      <AcoesVn fim={<><Botao icone={mdiOpenInNew} onClick={onAbrir}>Abrir a OP inteira</Botao>{menu}</>}>{acoes}</AcoesVn>
      <Material titulo="Lista de material" itens={o.bom_itens} teste="detalhe-bom" vazio={semBom || 'Ainda sem lista de material: ela se monta em Configurar.'} />
      <Material titulo="Itens vendidos" itens={o.itens_vendidos} teste="detalhe-vendidos" vazio="Nenhum item vendido lançado nesta OP." />
    </div>
  );
}

/** Um lote da triagem: as unidades viram uma tabela e cada número abre a unidade aqui ao lado. */
export function DetalheDoLote({ base, irmaos, hoje, prazo, horas, currentUser, selos, situacao, acoes, menu, etapaDe, onUnidade }: {
  base: string; irmaos: Opl[]; hoje: string; prazo: string | null; horas: number | null; currentUser: UsuarioLogado;
  selos: React.ReactNode; situacao: React.ReactNode; acoes: React.ReactNode; menu: React.ReactNode;
  etapaDe: (o: Opl) => string; onUnidade: (o: Opl) => void;
}) {
  const clientes = new Set(irmaos.map(o => o.cliente_nome || ''));
  const s = seloDoPrazo(prazo, hoje);
  return (
    <div data-teste="detalhe-lote" data-lote={base}>
      <TituloVn selos={<SeloDoPrazoVn prazo={prazo} hoje={hoje} />} sub={`${clientes.size > 1 ? 'vários clientes' : irmaos[0]?.cliente_nome || '—'} · lote de ${irmaos.length} unidades`}>
        <LinkLote base={base} currentUser={currentUser} tag="span" tamanho={22} />
      </TituloVn>
      <div className="acn-selos">{selos}</div>
      <DadosVn dados={[
        { rotulo: 'Entrega mais próxima', valor: prazo ? diaBR(prazo) : 'sem prazo', tom: s.tom === 'ruim' ? 'ruim' : undefined },
        { rotulo: 'No PCP (a mais antiga)', valor: textoNoPcp(horas), tom: tomDoTempo(horas) },
        { rotulo: 'Unidades', valor: irmaos.length },
        { rotulo: 'Tipo de projeto', valor: irmaos[0]?.tipo_projeto || '—' },
      ]} />
      <ParteVn titulo="Situação"><div className="acn-pcp-situacao acn-pcp-caixa" data-teste="situacao">{situacao}</div></ParteVn>
      <AcoesVn fim={menu}>{acoes}</AcoesVn>
      <ParteVn titulo={`As ${irmaos.length} unidades`}>
        <table className="acn-tabela" data-teste="unidades-do-lote">
          <thead><tr><th>OP</th><th>Veículo</th><th>Situação</th><th>Prazo</th></tr></thead>
          <tbody>
            {irmaos.map(o => (
              <tr key={o.id}>
                <td><Botao variante="discreto" pequeno title="Ver esta unidade aqui ao lado" onClick={() => onUnidade(o)}>{o.opl}</Botao></td>
                <td><VeiculoOuEnvio o={o} semAlertaDeIdentificacao /></td>
                <td>{etapaDe(o)}</td>
                <td><SeloDoPrazoVn prazo={o.data_prevista_entrega} hoje={hoje} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </ParteVn>
    </div>
  );
}

const quando = (iso: string) => (iso ? new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '—');

/** Devolvida pelo PCP e ainda com o Comercial: só leitura. */
export function DetalheNoComercial({ o, hoje, onAbrir }: { o: OpNoComercial; hoje: string; onAbrir: () => void }) {
  return (
    <div data-teste="detalhe-comercial">
      <TituloDaOp o={o} onAbrir={onAbrir} selos={<SeloDoPrazoVn prazo={o.data_prevista_entrega} hoje={hoje} />} sub={o.cliente_nome || '—'} />
      <FaixaVn tom="atencao" titulo="Aguardando o Comercial.">{o.obs_devolucao || 'Devolvida sem motivo escrito.'}</FaixaVn>
      <DadosVn dados={[{ rotulo: 'Devolvida em', valor: quando(o.devolvidaEm) }, { rotulo: 'Devolvida por', valor: o.devolvidaPor || '—' }, { rotulo: 'Quantidade', valor: `${o.quantidade || 1} un.` }, { rotulo: 'Tipo de projeto', valor: o.tipo_projeto || '—' }]} />
      <ParteVn titulo="Veículo"><div className="acn-pcp-caixa acn-pcp-veiculo"><VeiculoOuEnvio o={o} /></div></ParteVn>
      <AcoesVn fim={<Botao icone={mdiOpenInNew} onClick={onAbrir}>Abrir a OP inteira</Botao>} />
    </div>
  );
}

export const textoLiberadaHa = (dias: number | null): string => dias === null ? '—' : dias === 0 ? 'hoje' : dias === 1 ? '1 dia' : `${dias} dias`;

/** Liberada e ainda sem começar: só para acompanhar. */
export function DetalheAcompanhada({ g, hoje, currentUser, onAbrir }: { g: GrupoAcompanhado<Opl>; hoje: string; currentUser: UsuarioLogado; onAbrir: (o: Opl) => void }) {
  return (
    <div data-teste="detalhe-acompanhada">
      {g.unidades.length > 1
        ? <TituloVn selos={<SeloDoPrazoVn prazo={g.prazo} hoje={hoje} />} sub={g.clientes}><LinkLote base={g.base} currentUser={currentUser} tag="span" tamanho={22} /></TituloVn>
        : <TituloDaOp o={g.unidades[0]} onAbrir={() => onAbrir(g.unidades[0])} selos={<SeloDoPrazoVn prazo={g.prazo} hoje={hoje} />} sub={g.clientes} />}
      <DadosVn dados={[{ rotulo: 'Falta começar', valor: g.situacao }, { rotulo: 'Carro', valor: g.carro }, { rotulo: 'Liberada há', valor: textoLiberadaHa(g.liberadaHaDias) }, { rotulo: 'Entrega', valor: g.prazo ? diaBR(g.prazo) : 'sem prazo' }]} />
      <FaixaVn tom="info">Nada aqui pede ação sua: já saiu do PCP e ainda não começou.</FaixaVn>
      {g.unidades.length > 1 && <ParteVn titulo={`As ${g.unidades.length} unidades`}><div className="acn-pcp-caixa acn-pcp-unidades">{g.unidades.map(u => <LinkOpl key={u.id} opl={u} currentUser={currentUser} />)}</div></ParteVn>}
    </div>
  );
}

/** Foi direto ao Telecom ou ao Almoxarifado, sem passar pelo PCP. */
export function DetalheDireta({ o, onde, hoje, onAbrir }: { o: Opl; onde: string; hoje: string; onAbrir: () => void }) {
  return (
    <div data-teste="detalhe-direta">
      <TituloDaOp o={o} onAbrir={onAbrir} selos={<SeloDoPrazoVn prazo={o.data_prevista_entrega} hoje={hoje} />} sub={o.cliente_nome || '—'} />
      <DadosVn dados={[{ rotulo: 'Onde está', valor: onde }, { rotulo: 'Entrega', valor: o.data_prevista_entrega ? diaBR(o.data_prevista_entrega) : 'sem prazo' }]} />
      <FaixaVn tom="info">Foi direto, sem passar pelo PCP.</FaixaVn>
      <ParteVn titulo="Veículo"><div className="acn-pcp-caixa acn-pcp-veiculo"><VeiculoOuEnvio o={o} semAlertaDeIdentificacao /></div></ParteVn>
      <AcoesVn fim={<Botao icone={mdiOpenInNew} onClick={onAbrir}>Abrir a OP inteira</Botao>} />
    </div>
  );
}
