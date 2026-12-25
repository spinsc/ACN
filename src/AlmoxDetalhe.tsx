// Almoxarifado (e Telecom › Separação e envio) no visual novo (etapa 4 do PLANO_VISUAL_NOVO.md, 25/12/2026): o que aparece ao lado da fila. Só desenho: quem decide o que cada OP permite é a
// AlmoxarifadoTab, que passa os botões, os selos e o menu já prontos, os MESMOS da Tabela (uma condição só para as duas visões).
import React from 'react';
import { mdiOpenInNew } from '@mdi/js';
import { VeiculoOuEnvio } from './AcnTabShared';
import { LinkLote } from './OpLote';
import { Botao, diaBR } from './Interface';
import { AcoesVn, DadosVn, FaixaVn, ParteVn, SeloVn, TituloVn } from './VisualNovo';
import { conferenciaPorItem } from './ItensAgrupados';
import { linhasDaSeparacao, quantosSeparados, type LinhaSeparada } from './AlmoxLista';
import { Material, SeloDoPrazoVn, TituloDaOp } from './PcpDetalhe';
import { seloDoPrazo } from './PcpLista';
import type { ResumoDaFila } from './AlmoxFila';
import type { Opl } from './OpTipo';
import type { UsuarioLogado } from './UsuarioLogado';

const SELO_DO_ITEM: Record<LinhaSeparada['situacao'], React.ReactNode> = {
  separado: <SeloVn tom="bom">Separado</SeloVn>,
  parcial: <SeloVn tom="atencao">Em parte</SeloVn>,
  a_separar: <SeloVn>A separar</SeloVn>,
  a_mais: <SeloVn tom="atencao">A mais</SeloVn>,
};

/** O que já foi salvo da separação, só para ler: marcar item continua na janela do kit. */
export function Separacao({ o, vazio }: { o: Opl; vazio: string }) {
  const linhas = linhasDaSeparacao(conferenciaPorItem(o));
  return (
    <ParteVn titulo={linhas.length ? `Separação · ${quantosSeparados(linhas)} de ${linhas.length} ${linhas.length === 1 ? 'item' : 'itens'}` : 'Lista de material'}>
      {!linhas.length ? <p className="acn-pcp-vazio">{vazio}</p> : (
        <table className="acn-tabela acn-pcp-material" data-teste="detalhe-separacao">
          <thead><tr><th>Item</th><th className="acn-dir">Pedido</th><th className="acn-dir">Separado</th><th>Situação</th></tr></thead>
          <tbody>
            {linhas.map((l, i) => (
              <tr key={i}>
                <td><b>{l.nome}</b>{l.codigo && <small>cód. {l.codigo}</small>}</td>
                <td className="acn-dir">{l.pedido}</td>
                <td className="acn-dir">{l.separado}</td>
                <td>{SELO_DO_ITEM[l.situacao]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </ParteVn>
  );
}

/** Uma OP da fila. `acoes` e `menu` nulos = a OP já saiu da fila (o detalhe mostra o que se via, sem botão velho). */
export function DetalheDaOp({ o, hoje, naFilaHa, recado, situacao, bom, porque, acoes, menu, marcar, separacao, onAbrir, aoVoltarAoLote }: {
  o: Opl; hoje: string; naFilaHa: string;
  recado: React.ReactNode; situacao: React.ReactNode; bom: React.ReactNode; porque: React.ReactNode; acoes: React.ReactNode; menu: React.ReactNode; marcar?: React.ReactNode;
  /** o quadro da separação; nulo quando a lista de material é do outro setor */
  separacao: React.ReactNode;
  onAbrir: () => void; aoVoltarAoLote?: () => void;
}) {
  const prazo = seloDoPrazo(o.data_prevista_entrega, hoje);
  return (
    <div data-teste="detalhe-op" data-op={o.opl}>
      <TituloDaOp o={o} onAbrir={onAbrir} selos={<SeloDoPrazoVn prazo={o.data_prevista_entrega} hoje={hoje} />} sub={[o.cliente_nome || '—', o.modelo || o.tipo_projeto].filter(Boolean).join(' · ')}
        acoes={aoVoltarAoLote && <Botao variante="discreto" onClick={aoVoltarAoLote}>Ver o lote</Botao>} />
      {!acoes && <FaixaVn tom="info" titulo="Esta OP saiu da fila.">O que aparece aqui é a última leitura. Abra a OP inteira para ver onde ela está agora.</FaixaVn>}
      {recado}
      <DadosVn dados={[
        { rotulo: 'Entrega', valor: o.data_prevista_entrega ? diaBR(o.data_prevista_entrega) : 'sem prazo', tom: prazo.tom === 'ruim' ? 'ruim' : undefined },
        { rotulo: 'Na fila há', valor: naFilaHa },
        { rotulo: 'Quantidade', valor: `${o.quantidade || 1} un.` },
        { rotulo: 'Tipo de projeto', valor: o.tipo_projeto || '—' },
      ]} />
      <div className="acn-pcp-duas">
        <ParteVn titulo="Situação" extra={marcar}><div className="acn-pcp-caixa acn-alm-situacao" data-teste="situacao">{bom}{situacao}</div></ParteVn>
        <ParteVn titulo="Veículo"><div className="acn-pcp-caixa acn-pcp-veiculo"><VeiculoOuEnvio o={o} /></div></ParteVn>
      </div>
      {porque}
      <AcoesVn fim={<><Botao icone={mdiOpenInNew} onClick={onAbrir}>Abrir a OP inteira</Botao>{menu}</>}>{acoes}</AcoesVn>
      {separacao}
      <Material titulo="Itens vendidos" itens={o.itens_vendidos} teste="detalhe-vendidos" vazio="Nenhum item vendido lançado nesta OP." />
    </div>
  );
}

/** Um lote da fila: as unidades viram uma tabela e cada número abre a unidade aqui ao lado. */
export function DetalheDoLote({ base, irmaos, hoje, prazo, naFilaHa, currentUser, saiu, recado, selos, situacao, acoes, menu, marcar, resumoDe, onUnidade }: {
  base: string; irmaos: Opl[]; hoje: string; prazo: string | null; naFilaHa: string; currentUser: UsuarioLogado;
  /** nenhuma unidade está mais na fila */
  saiu: boolean;
  recado: React.ReactNode; selos: React.ReactNode; situacao: React.ReactNode; acoes: React.ReactNode; menu: React.ReactNode; marcar?: React.ReactNode;
  resumoDe: (o: Opl) => string; onUnidade: (o: Opl) => void;
}) {
  const s = seloDoPrazo(prazo, hoje);
  return (
    <div data-teste="detalhe-lote" data-lote={base}>
      <TituloVn selos={<SeloDoPrazoVn prazo={prazo} hoje={hoje} />} sub={`${irmaos[0]?.cliente_nome || '—'} · lote de ${irmaos.length} unidades`}>
        <LinkLote base={base} currentUser={currentUser} tag="span" tamanho={22} />
      </TituloVn>
      {saiu && <FaixaVn tom="info" titulo="Este lote saiu da fila.">O que aparece aqui é a última leitura. Abra o lote inteiro para ver onde ele está agora.</FaixaVn>}
      <div className="acn-selos">{selos}</div>
      {recado}
      <DadosVn dados={[
        { rotulo: 'Entrega mais próxima', valor: prazo ? diaBR(prazo) : 'sem prazo', tom: s.tom === 'ruim' ? 'ruim' : undefined },
        { rotulo: 'Na fila (a mais antiga)', valor: naFilaHa },
        { rotulo: 'Unidades', valor: irmaos.length },
        { rotulo: 'Tipo de projeto', valor: irmaos[0]?.tipo_projeto || '—' },
      ]} />
      <ParteVn titulo="Situação" extra={marcar}><div className="acn-pcp-caixa" data-teste="situacao">{situacao}</div></ParteVn>
      <AcoesVn fim={menu}>{acoes}</AcoesVn>
      <ParteVn titulo={`As ${irmaos.length} unidades`}>
        <table className="acn-tabela" data-teste="unidades-do-lote">
          <thead><tr><th>OP</th><th>Veículo</th><th>Situação</th><th>Prazo</th></tr></thead>
          <tbody>
            {irmaos.map(o => (
              <tr key={o.id}>
                <td><Botao variante="discreto" pequeno title="Ver esta unidade aqui ao lado" onClick={() => onUnidade(o)}>{o.opl}</Botao></td>
                <td><VeiculoOuEnvio o={o} /></td>
                <td>{resumoDe(o)}</td>
                <td><SeloDoPrazoVn prazo={o.data_prevista_entrega} hoje={hoje} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </ParteVn>
    </div>
  );
}

const numero = (n: number | null) => (n === null ? '—' : n.toLocaleString('pt-BR', { maximumFractionDigits: 1 }));

/** "Almoxarifado hoje": os números do dia, numa faixa fina no alto da fila. */
export function PainelHoje({ r, kit }: { r: ResumoDaFila; kit: { mediana: number | null; n: number } | null }) {
  const itens: { rot: string; val: React.ReactNode; sub: string; ruim?: boolean }[] = [
    { rot: 'Na fila', val: r.total, sub: 'OPs aguardando' },
    { rot: 'Atrasadas', val: r.atrasadas, sub: 'passaram do prazo', ruim: r.atrasadas > 0 },
    { rot: 'Espera do meio', val: numero(r.esperaMediana), sub: 'dias: metade espera até isso' },
    { rot: 'A mais antiga', val: r.maisAntiga ? r.maisAntiga.dias : '—', sub: r.maisAntiga ? `dias · ${r.maisAntiga.opl}` : '' },
    { rot: 'Kit fecha em', val: kit?.mediana == null ? '—' : `${numero(kit.mediana)} h`, sub: kit?.n ? `úteis: metade de ${kit.n} kits (30 dias)` : 'últimos 30 dias' },
  ];
  return (
    <div className="acn-alm-hoje" data-painel="hoje">
      {itens.map(i => (
        <div key={i.rot} className="acn-kpi" data-tom={i.ruim ? 'ruim' : undefined}><span className="rot">{i.rot}</span><span className="val acn-num">{i.val}</span><span className="sub">{i.sub}</span></div>
      ))}
    </div>
  );
}

/** A moldura da tela: no Almoxarifado é a tela inteira; no Telecom, a aba "Separação e envio" dele. `antigo` = a aba Estoque, que ainda não migrou (fatia 3), fica fora do visual novo.
 *  A árvore é a mesma nos dois casos: trocar de aba não pode remontar os quadros que ficam sempre lendo. */
export function MolduraDoAlmoxarifado({ telecom, rola, antigo, abas, faixas, children }: { telecom: boolean; rola: boolean; antigo: boolean; abas: React.ReactNode; faixas: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className={['acn-vn-tela acn-pcp acn-almx', telecom && 'acn-almx-dentro', rola && 'acn-vn-rola', !antigo && 'acn-vn'].filter(Boolean).join(' ')}>
      <div className="acn-vn acn-almx-alto">{abas}{faixas}</div>
      <div className="acn-vn-conteudo">{children}</div>
    </div>
  );
}
