// ─────────────────────────────────────────────────────────────────────────────
// TelecomVisaoGeral — a aba "Visão geral" do Telecom (03/12/2026)
//
// Mostra, num lugar só, onde estão as OPs do Telecom: com o PCP, para separar, kit pronto esperando o PCP, para instalar, em instalação e retrabalho. Só lê o que a `TelecomTab`
// já leu (nada é buscado aqui) e só diz a etapa; quem trabalha a OP é a aba da etapa (Separação ou Instalação). A regra de quem é de quem está em `TelecomEtapas.ts`.
// 25/12/2026 (etapa 6 do visual novo): abre em Lista, com a OP ao lado; a Tabela é a de sempre (`?ver=tabela`).
// ─────────────────────────────────────────────────────────────────────────────
import React, { useMemo, useState } from 'react';
import { Botao, BotaoLink, Faixa, Selo, diaBR, hojeISO } from './Interface';
import { AcoesVn, DadosVn, LinhaVn, ParteVn, SeloVn, TituloVn, VisaoVn } from './VisualNovo';
import { ItemVn, ListaDetalhe } from './VisualNovoLista';
import { textoDoPrazo, tomDoPrazo } from './VisualNovoRegras';
import { useFiltroNoEndereco } from './FiltroNoEndereco';
import { diasAteAEntrega } from './ProducaoLista';
import { abaDaEtapa, agruparPorEtapa, ETAPAS_DO_TELECOM, type EtapaDoTelecom, type OpDoTelecom } from './TelecomEtapas';
import { abrirOpPeloEndereco } from './OpNoEndereco';
import './telecom.css';

type OpLida = OpDoTelecom & { id: string; opl?: string | null; cliente_nome?: string | null; modelo?: string | null; data_prevista_entrega?: string | null };
type Linha = { o: OpLida; etapa: (typeof ETAPAS_DO_TELECOM)[number] };
type Vendido = { nome?: string | null; quantidade?: number | string | null; setor?: string | null };

function PrazoDaEntrega({ o, hoje }: { o: OpLida; hoje: string }) {
  const dias = diasAteAEntrega(o.data_prevista_entrega, hoje);
  return <SeloVn tom={tomDoPrazo(dias)}>{textoDoPrazo(dias)}</SeloVn>;
}

export default function TelecomVisaoGeral({ ops, erro, carregando, aoIrParaAba, aoAtualizar }: {
  ops: OpLida[];
  /** texto do erro da leitura (vazio = leu); com erro a tela diz que não conseguiu ler, nunca "nenhuma OP" */
  erro: string;
  carregando: boolean;
  aoIrParaAba: (aba: 'separacao' | 'instalacao') => void;
  aoAtualizar: () => void;
}) {
  const [filtro, setFiltro] = useState<EtapaDoTelecom | 'todas'>('todas');
  const [ver, setVer] = useFiltroNoEndereco({ tela: 'telecom', aba: 'visao', chave: 'ver', padrao: 'lista', validar: v => v === 'lista' || v === 'tabela' });
  const [escolhido, setEscolhido] = useState<string | null>(null);
  const hoje = hojeISO();
  const grupos = useMemo(() => agruparPorEtapa(ops), [ops]);

  const linhas = useMemo<Linha[]>(() => {
    const ordem = new Map(ETAPAS_DO_TELECOM.map((e, i) => [e.id, i]));
    return ETAPAS_DO_TELECOM.flatMap(e => (filtro === 'todas' || filtro === e.id ? grupos.porEtapa[e.id].map(o => ({ o, etapa: e })) : []))
      .sort((a, b) => (ordem.get(a.etapa.id)! - ordem.get(b.etapa.id)!) || String(a.o.data_prevista_entrega || '9999').localeCompare(String(b.o.data_prevista_entrega || '9999')));
  }, [grupos, filtro]);

  const vazio = carregando ? 'Carregando…' : erro ? 'Sem leitura das OPs.' : 'Nenhuma OP do Telecom nesta etapa.';
  const botaoDaAba = (etapa: EtapaDoTelecom, principal = false) => {
    const aba = abaDaEtapa(etapa);
    return aba ? <Botao pequeno={!principal} variante={principal ? 'primario' : 'secundario'} onClick={() => aoIrParaAba(aba)}>{aba === 'separacao' ? 'Ir para a separação' : 'Ir para a instalação'}</Botao> : null;
  };

  const detalhe = (linha: Linha) => {
    // com um cartão filtrando, a OP aberta pode ter mudado de etapa: vale a última leitura
    const etapaAgora = ETAPAS_DO_TELECOM.find(e => grupos.porEtapa[e.id].some(x => x.id === linha.o.id));
    const { o, etapa } = etapaAgora ? { o: grupos.porEtapa[etapaAgora.id].find(x => x.id === linha.o.id)!, etapa: etapaAgora } : linha;
    const vendidos = (Array.isArray(o.itens_vendidos) ? o.itens_vendidos : []) as Vendido[];
    const dias = diasAteAEntrega(o.data_prevista_entrega, hoje);
    return (
      <div data-teste="tel-detalhe">
        <TituloVn selos={<PrazoDaEntrega o={o} hoje={hoje} />} sub={[o.cliente_nome || 'Sem cliente', o.modelo].filter(Boolean).join(' · ')}>{o.opl}</TituloVn>
        <AcoesVn>
          {botaoDaAba(etapa.id, true)}
          <Botao variante="secundario" onClick={() => abrirOpPeloEndereco(String(o.opl || ''))}>Abrir a OP</Botao>
        </AcoesVn>
        <DadosVn dados={[
          { rotulo: 'Etapa', valor: etapa.rotulo, tom: etapa.familia === 'erro' ? 'ruim' : undefined },
          { rotulo: 'Entrega prevista', valor: o.data_prevista_entrega ? diaBR(o.data_prevista_entrega) : '—', tom: dias != null && dias < 0 ? 'ruim' : undefined },
          { rotulo: 'Veículo / modelo', valor: o.modelo || '—' },
        ]} />
        <p className="acn-tel-ajuda">{etapa.ajuda}{!abaDaEtapa(etapa.id) && ' O Telecom só acompanha.'}</p>
        <ParteVn titulo="Itens vendidos">
          {vendidos.length ? vendidos.map((v, i) => <LinhaVn key={i} nome={v.nome || '—'}>{v.quantidade ?? '—'}{v.setor ? ` · separa: ${v.setor}` : ''}</LinhaVn>) : <p className="acn-tel-ajuda">Nenhum item lançado na OP.</p>}
        </ParteVn>
      </div>
    );
  };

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
              <span className="val acn-num">{carregando && !ops.length ? '…' : grupos.contagem[e.id]}</span>
              <span className="rot"><i data-acn-familia={e.familia} />{e.rotulo}</span>
            </button>
          );
        })}
      </div>
      <section className="acn-tel-quadro" aria-label="OPs do Telecom">
        <header className="acn-tel-quadro-cab">
          <h2>{filtro === 'todas' ? 'OPs do Telecom em andamento' : ETAPAS_DO_TELECOM.find(e => e.id === filtro)!.rotulo} ({linhas.length})</h2>
          {filtro !== 'todas' && <Botao pequeno variante="discreto" onClick={() => setFiltro('todas')}>Ver todas</Botao>}
          <VisaoVn ativo={ver} onChange={setVer} itens={[{ id: 'lista', rotulo: 'Lista' }, { id: 'tabela', rotulo: 'Tabela' }]} />
        </header>
        {ver === 'lista' ? (
          <div className="acn-tel-ld" data-poucas={linhas.length <= 3 || undefined}>
            <ListaDetalhe<Linha> itens={linhas} chave={l => l.o.id} escolhido={escolhido} onEscolher={setEscolhido} detalhe={detalhe} rotulo="lista de OPs" semEscolha="Escolha uma OP para ver a etapa e o que fazer."
              grupos={ETAPAS_DO_TELECOM.map(e => ({ id: e.id, rotulo: e.rotulo, tom: e.familia === 'erro' ? 'ruim' as const : undefined }))} grupoDe={l => l.etapa.id}
              aviso={linhas.length ? undefined : <div className="acn-tel-vazio">{vazio}</div>}
              linha={({ o }) => <ItemVn codigo={o.opl} selo={<PrazoDaEntrega o={o} hoje={hoje} />} titulo={o.cliente_nome || '—'} sub={o.modelo || 'sem modelo'} />} />
          </div>
        ) : (
          <div className="acn-rolagem">
            {linhas.length === 0 ? (
              <div className="acn-tel-vazio">{vazio}</div>
            ) : (
              <table className="acn-tabela">
                <thead><tr><th>OP</th><th>Cliente</th><th>Veículo / modelo</th><th>Etapa</th><th>Entrega prevista</th><th>Ações</th></tr></thead>
                <tbody>
                  {linhas.map(({ o, etapa }) => (
                    <tr key={o.id}>
                      <td><BotaoLink onClick={() => abrirOpPeloEndereco(String(o.opl || ''))} title="Abrir a OP">{o.opl}</BotaoLink></td>
                      <td>{o.cliente_nome || '—'}</td>
                      <td>{o.modelo || '—'}</td>
                      <td><Selo familia={etapa.familia} ponto={false} title={etapa.ajuda}>{etapa.rotulo}</Selo></td>
                      <td>{o.data_prevista_entrega ? diaBR(o.data_prevista_entrega) : '—'}</td>
                      <td>{botaoDaAba(etapa.id) || <span className="acn-fraco">Acompanhando</span>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
