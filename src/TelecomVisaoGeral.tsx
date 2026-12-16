// ─────────────────────────────────────────────────────────────────────────────
// TelecomVisaoGeral — a aba "Visão geral" do Telecom (03/12/2026)
//
// Mostra, num lugar só, onde estão as OPs do Telecom: com o PCP, para separar, kit pronto esperando o PCP, para instalar, em instalação, retrabalho e no CQ. Só lê o que a `TelecomTab`
// já leu (nada é buscado aqui) e só diz a etapa; quem trabalha a OP é a aba da etapa (Separação ou Instalação). A regra de quem é de quem está em `TelecomEtapas.ts`.
// ─────────────────────────────────────────────────────────────────────────────
import React, { useMemo, useState } from 'react';
import { Botao, BotaoLink, Faixa, Selo, diaBR } from './Interface';
import { abaDaEtapa, agruparPorEtapa, ETAPAS_DO_TELECOM, type EtapaDoTelecom, type OpDoTelecom } from './TelecomEtapas';
import { abrirOpPeloEndereco } from './OpNoEndereco';
import './telecom.css';

type OpLida = OpDoTelecom & { id: string; opl?: string | null; cliente_nome?: string | null; modelo?: string | null; data_prevista_entrega?: string | null };

export default function TelecomVisaoGeral({ ops, erro, carregando, aoIrParaAba, aoAtualizar }: {
  ops: OpLida[];
  /** texto do erro da leitura (vazio = leu); com erro a tela diz que não conseguiu ler, nunca "nenhuma OP" */
  erro: string;
  carregando: boolean;
  aoIrParaAba: (aba: 'separacao' | 'instalacao') => void;
  aoAtualizar: () => void;
}) {
  const [filtro, setFiltro] = useState<EtapaDoTelecom | 'todas'>('todas');
  const grupos = useMemo(() => agruparPorEtapa(ops), [ops]);

  const linhas = useMemo(() => {
    const ordem = new Map(ETAPAS_DO_TELECOM.map((e, i) => [e.id, i]));
    return ETAPAS_DO_TELECOM.flatMap(e => (filtro === 'todas' || filtro === e.id ? grupos.porEtapa[e.id].map(o => ({ o, etapa: e })) : []))
      .sort((a, b) => (ordem.get(a.etapa.id)! - ordem.get(b.etapa.id)!) || String(a.o.data_prevista_entrega || '9999').localeCompare(String(b.o.data_prevista_entrega || '9999')));
  }, [grupos, filtro]);

  return (
    <div>
      {erro && (
        <Faixa tom="erro" acao={<Botao pequeno onClick={aoAtualizar}>Tentar de novo</Botao>}>
          Não foi possível ler as OPs do Telecom ({erro}). Isso não quer dizer que não haja OP{ops.length ? '; os números abaixo são os da última leitura que deu certo' : ''}.
        </Faixa>
      )}
      <div className="acn-tel-kpis" role="group" aria-label="OPs do Telecom por etapa">
        {/* sem CQ (16/12/2026) não há mais retrabalho novo: o cartão só aparece se sobrar alguma OP nele */}
        {ETAPAS_DO_TELECOM.filter(e => e.id !== 'retrabalho' || grupos.contagem.retrabalho > 0).map(e => {
          const ligado = filtro === e.id;
          return (
            <button key={e.id} type="button" className={'acn-tel-kpi' + (ligado ? ' on' : '')} aria-pressed={ligado} data-etapa={e.id} title={e.ajuda}
              onClick={() => setFiltro(ligado ? 'todas' : e.id)}>
              <span className="rot"><i data-acn-familia={e.familia} />{e.rotulo}</span>
              <span className="val acn-num">{carregando && !ops.length ? '…' : grupos.contagem[e.id]}</span>
            </button>
          );
        })}
      </div>
      <div className="sec-card">
        <div className="sec-hdr">
          <span>{filtro === 'todas' ? 'OPs do Telecom em andamento' : ETAPAS_DO_TELECOM.find(e => e.id === filtro)!.rotulo} ({linhas.length})</span>
          {filtro !== 'todas' && <Botao pequeno variante="discreto" onClick={() => setFiltro('todas')}>Ver todas</Botao>}
        </div>
        <div className="sec-body acn-rolagem">
          {linhas.length === 0 ? (
            <div className="acn-tel-vazio">{carregando ? 'Carregando…' : erro ? 'Sem leitura das OPs.' : 'Nenhuma OP do Telecom nesta etapa.'}</div>
          ) : (
            <table className="acn-tabela">
              <thead><tr><th>OP</th><th>Cliente</th><th>Veículo / modelo</th><th>Etapa</th><th>Entrega prevista</th><th>Ações</th></tr></thead>
              <tbody>
                {linhas.map(({ o, etapa }) => {
                  const aba = abaDaEtapa(etapa.id);
                  return (
                    <tr key={o.id}>
                      <td><BotaoLink onClick={() => abrirOpPeloEndereco(String(o.opl || ''))} title="Abrir a OP">{o.opl}</BotaoLink></td>
                      <td>{o.cliente_nome || '—'}</td>
                      <td>{o.modelo || '—'}</td>
                      <td><Selo familia={etapa.familia} ponto={false} title={etapa.ajuda}>{etapa.rotulo}</Selo></td>
                      <td>{o.data_prevista_entrega ? diaBR(o.data_prevista_entrega) : '—'}</td>
                      <td>{aba ? <Botao pequeno variante="secundario" onClick={() => aoIrParaAba(aba)}>{aba === 'separacao' ? 'Ir para a separação' : 'Ir para a instalação'}</Botao> : <span className="acn-fraco">Acompanhando</span>}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
