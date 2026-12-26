// Comercial no visual novo (etapa 15 do PLANO_VISUAL_NOVO.md, 26/12/2026): a OP e o lote ao lado da lista "OPs em aberto". Só desenho: os botões, os selos e o menu chegam prontos da
// CrmTab e são os MESMOS da Tabela (uma condição só para as duas visões).
import React from 'react';
import { mdiOpenInNew } from '@mdi/js';
import { LinkLote } from './OpLote';
import { Botao, diaBR } from './Interface';
import { AcoesVn, DadosVn, FaixaVn, ParteVn, TituloVn } from './VisualNovo';
import { SeloDoPrazoVn, TituloDaOp } from './PcpDetalhe';
import { seloDoPrazo } from './PcpLista';
import type { Opl } from './OpTipo';
import type { UsuarioLogado } from './UsuarioLogado';

export function DetalheDaOpDoCrm({ o, hoje, ativa, relendo, status, devolucao, onde, carro, prazo, card, acoes, menu, extras, onAbrir, aoVoltarAoLote }: {
  o: Opl; hoje: string;
  /** a OP ainda está na leitura de agora; fora dela o que se tem é cópia antiga e não há botões */
  ativa: boolean; relendo: boolean;
  status: React.ReactNode; devolucao: { quem: string; motivo: string } | null; onde: React.ReactNode; carro: React.ReactNode; prazo: React.ReactNode; card: React.ReactNode;
  acoes: React.ReactNode; menu: React.ReactNode; extras: React.ReactNode; onAbrir: () => void; aoVoltarAoLote?: () => void;
}) {
  return (
    <div data-teste="crm-detalhe-op" data-op={o.opl}>
      <TituloDaOp o={o} onAbrir={onAbrir} selos={status} sub={[o.cliente_nome || '—', o.modelo || o.tipo_projeto].filter(Boolean).join(' · ')}
        acoes={aoVoltarAoLote && <Botao variante="discreto" onClick={aoVoltarAoLote}>Ver o lote</Botao>} />
      {!ativa && !relendo && <FaixaVn tom="info" titulo="Esta OP saiu das OPs em aberto.">O que aparece aqui é a última leitura. Abra a OP inteira para ver onde ela está agora.</FaixaVn>}
      {devolucao && <FaixaVn tom="ruim" titulo={`Devolvida ao Comercial: ${devolucao.quem}`}>{devolucao.motivo || 'Sem motivo escrito.'}</FaixaVn>}
      <AcoesVn fim={<><Botao icone={mdiOpenInNew} onClick={onAbrir}>Abrir a OP inteira</Botao>{ativa && menu}</>}>{ativa && acoes}</AcoesVn>
      {ativa && extras && <div className="acn-crm-det-extras">{extras}</div>}
      <DadosVn dados={[
        { rotulo: 'Entrega prevista', valor: prazo, tom: seloDoPrazo(o.data_prevista_entrega, hoje).tom === 'ruim' ? 'ruim' : undefined },
        { rotulo: 'Entrada', valor: o.data_entrada ? diaBR(o.data_entrada) : '—' },
        { rotulo: 'Responsável', valor: o.responsavel_comercial || '—' },
        { rotulo: 'Empresa', valor: o.faturamento_empresa || 'ACN' },
      ]} />
      <div className="acn-pcp-duas">
        <ParteVn titulo="Onde está e desde quando"><div className="acn-pcp-caixa acn-crm-det-onde" data-teste="crm-onde">{onde}</div></ParteVn>
        <ParteVn titulo="Veículo e entrega"><div className="acn-pcp-caixa acn-crm-det-carro">{carro}</div></ParteVn>
      </div>
      <ParteVn titulo="Card do Comercial"><div className="acn-pcp-caixa">{card}</div></ParteVn>
    </div>
  );
}

export function DetalheDoLoteDoCrm({ base, irmaos, hoje, menorPrazo, ativo, relendo, currentUser, selos, faltas, resumo, acoes, menu, onUnidade }: {
  base: string; irmaos: Opl[]; hoje: string; menorPrazo: string | null; ativo: boolean; relendo: boolean; currentUser: UsuarioLogado;
  selos: React.ReactNode; faltas: React.ReactNode; resumo: React.ReactNode; acoes: React.ReactNode; menu: React.ReactNode; onUnidade: (o: Opl) => void;
}) {
  const clientes = new Set(irmaos.map(o => o.cliente_nome || ''));
  return (
    <div data-teste="crm-detalhe-lote" data-lote={base}>
      <TituloVn selos={<SeloDoPrazoVn prazo={menorPrazo} hoje={hoje} />} sub={`${clientes.size > 1 ? 'vários clientes' : irmaos[0]?.cliente_nome || '—'} · lote de ${irmaos.length} unidades`}>
        <LinkLote base={base} currentUser={currentUser} tag="span" tamanho={22} />
      </TituloVn>
      <div className="acn-selos">{selos}</div>
      {!ativo && !relendo && <FaixaVn tom="info" titulo="Este lote saiu das OPs em aberto.">O que aparece aqui é a última leitura.</FaixaVn>}
      <AcoesVn fim={ativo && menu}>{ativo && acoes}</AcoesVn>
      <div className="acn-pcp-duas">
        <ParteVn titulo="O que o lote pede"><div className="acn-pcp-caixa acn-crm-det-onde">{resumo}</div></ParteVn>
        <ParteVn titulo="Dados dos carros"><div className="acn-pcp-caixa">{faltas}</div></ParteVn>
      </div>
      <ParteVn titulo={`As ${irmaos.length} unidades`}>
        <table className="acn-tabela" data-teste="crm-unidades">
          <thead><tr><th>OP</th><th>Chassi e placa</th><th>Situação</th><th>Prazo</th></tr></thead>
          <tbody>
            {irmaos.map(o => (
              <tr key={o.id}>
                <td><Botao variante="discreto" pequeno title="Ver esta unidade aqui ao lado" onClick={() => onUnidade(o)}>{o.opl}</Botao></td>
                <td>{[o.chassi, o.placa].filter(Boolean).join(' · ') || '—'}</td>
                <td>{o.status_geral || '—'}</td>
                <td><SeloDoPrazoVn prazo={o.data_prevista_entrega} hoje={hoje} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </ParteVn>
    </div>
  );
}
