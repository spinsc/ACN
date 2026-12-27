// Adaptação no visual novo (etapa 5 do PLANO_VISUAL_NOVO.md, 25/12/2026): as peças que o Quadro, a Lista e a Tabela dividem. O botão do próximo passo e o menu ⋯ saem de UM lugar só (`useAcoesDaOp`),
// então as três visões oferecem sempre a mesma coisa, na mesma condição. Quem grava é a ProducaoTab (`onAction`).
import React, { useState } from 'react';
import { mdiAccountMultipleOutline, mdiArrowULeftTop, mdiCameraOutline, mdiCarWrench, mdiCheck, mdiEyeOutline, mdiFormatListChecks, mdiHammerWrench, mdiMapMarkerOutline, mdiMessageTextOutline, mdiOpenInNew, mdiPaperclip,
  mdiPause, mdiPencilOutline, mdiPlay, mdiSwapVertical, mdiTrayArrowDown } from '@mdi/js';
import { VeiculoOuEnvio } from './AcnTabShared';
import { ModalAnexos, useContagemAnexos } from './OplAnexosWidget';
import { Botao, MenuAcoes, Selo, Tag, diaBR, hojeISO, rotuloStatus } from './Interface';
import { AcoesVn, DadosVn, FaixaVn, ParteVn, PassosVn, SeloVn, TituloVn } from './VisualNovo';
import { Material, TituloDaOp } from './PcpDetalhe';
import { textoDoPrazo, tomDoPrazo } from './VisualNovoRegras';
import { SERRALHERIA_STATUS, motivoSerralheria, temSerralheria } from './FluxoEntrega';
import { BadgeForaExpediente, useTempoUtil } from './PausaWidget';
import { OrigemVendaBadge } from './OrigemVenda';
import { rotuloDoStatus, statusDaViagem } from './ViagemFluxo';
import { esperaCarroNaFabrica } from './ConferenciaDaProducao';
import { textoDoCarro } from './PcpFila';
import { boxesDaOp, textoDosBoxes } from './ProducaoBoxes';
import { colunaDe, contarLote, diasAteAEntrega, etapaDe, nomeDeQuemExecuta } from './ProducaoLista';
import { passosDaOp } from './OpPassos';
import { RoteiroNoDetalhe } from './RoteiroDaOpTela';
import type { Opl } from './OpTipo';
import type { UsuarioLogado } from './UsuarioLogado';

/** O prazo de entrega como o quadro o separa: vencida em vermelho, hoje em âmbar, o resto no prazo. */
export function SeloDaEntrega({ prazo, hoje }: { prazo: string | null | undefined; hoje: string }) {
  const dias = diasAteAEntrega(prazo, hoje);
  return <SeloVn tom={tomDoPrazo(dias)}>{textoDoPrazo(dias)}</SeloVn>;
}

/** O que a tela passa a cada OP desenhada. `lendo` = releitura depois de uma ação: os botões esperam, porque o que está na tela ainda é de antes dela. */
export type ContextoDaProducao = {
  onAction: (tipo: string, o: Opl) => void;
  onSerralheria?: (o: Opl, status: string) => void;
  currentUser: UsuarioLogado;
  lendo: boolean;
  /** quem instala nesta tela: 'Adaptação' ou 'Telecom' (o roteiro da OP mista mostra só a parte dele) */
  setor: string;
};

/** Cronômetro em horas úteis (seg a sex, 8h às 17h45): já desconta a pausa e não anda fora do expediente. `null` = não está contando nem pausada. */
export function useCronometro(o: Opl): string | null {
  const { emProd, emRetrab } = etapaDe(o);
  const texto = useTempoUtil(emProd ? o.data_inicio_producao : emRetrab ? o.data_inicio_retrabalho : null, o.pausado, o.data_pausa, o.tempo_pausado_horas).texto;
  return emProd || emRetrab ? texto : null;
}

/** A frase de chegada do carro que o PCP também vê (5.1), só enquanto a OP espera começar. */
export const carroDaOp = (o: Opl) => (etapaDe(o).aguardando && esperaCarroNaFabrica(o) ? textoDoCarro(o, hojeISO()) : null);

export const Trava = ({ lendo, children }: { lendo: boolean; children: React.ReactNode }) => <fieldset className="acn-pcp-trava" disabled={lendo}>{children}</fieldset>;

export function useAcoesDaOp(o: Opl, { onAction, onSerralheria, currentUser }: ContextoDaProducao, grande = false) {
  const [qtdAnexos, recarregarAnexos] = useContagemAnexos(o.id);
  const [anexosAberto, setAnexosAberto] = useState(false);
  const { emProd, aguardando, retrabalho, emRetrab } = etapaDe(o);
  const trabalhando = emProd || emRetrab;
  const botao = (rotulo: string, tipo: string, icone: string, cheio: boolean, title?: string) => (
    <Botao pequeno={!grande} variante={cheio || grande ? 'primario' : 'secundario'} icone={icone} title={title} onClick={() => onAction(tipo, o)}>{rotulo}</Botao>
  );
  const principal = aguardando ? botao('Iniciar', 'iniciar', mdiPlay, true, 'Informe a equipe (ou o técnico) e o BOX em que o carro está')
    : retrabalho ? botao('Iniciar retrabalho', 'iniciar_retrabalho', mdiPlay, true)
    : trabalhando && o.pausado ? botao('Retomar', 'retomar', mdiPlay, false)
    : emProd ? botao('Concluir', 'checklist', mdiCheck, false, 'Conclui a produção; a OP segue para a etapa seguinte')
    : emRetrab ? botao('Concluir', 'concluir_retrabalho', mdiCheck, false)
    : null;
  const serralheriaAtual = o.serralheria_status || 'Pendente';
  const menu = (
    <MenuAcoes pequeno={!grande} itens={[
      { rotulo: 'Ver detalhes', icone: mdiEyeOutline, onClick: () => onAction('ver', o) },
      { rotulo: 'Acompanhamento', icone: mdiMessageTextOutline, onClick: () => onAction('acomp', o) },
      { rotulo: 'Viagem desta OP', icone: mdiCarWrench, onClick: () => onAction('viagem', o), oculto: !o._viagem },
      { rotulo: 'Roteiro de montagem', icone: mdiFormatListChecks, onClick: () => onAction('roteiro', o), oculto: !o.veiculo_id },
      { rotulo: qtdAnexos ? `Anexos (${qtdAnexos})` : 'Anexos', icone: mdiPaperclip, onClick: () => setAnexosAberto(true) },
      { rotulo: 'Prioridade no dia', icone: mdiSwapVertical, onClick: () => onAction('prioridade', o), titulo: 'Só muda a ordem entre OPs que vencem no mesmo dia' },
      { rotulo: 'BOX do carro', icone: mdiMapMarkerOutline, onClick: () => onAction('box', o), oculto: !trabalhando, titulo: 'Informar ou trocar o BOX em que o carro está; os BOX anteriores ficam guardados' },
      { rotulo: 'Pausar', icone: mdiPause, onClick: () => onAction('pausar', o), oculto: !(trabalhando && !o.pausado) },
      { rotulo: 'Concluir', icone: mdiCheck, onClick: () => onAction('checklist', o), oculto: !(emProd && o.pausado) },
      { rotulo: 'Concluir', icone: mdiCheck, onClick: () => onAction('concluir_retrabalho', o), oculto: !(emRetrab && o.pausado) },
      { rotulo: 'Editar responsável', icone: mdiPencilOutline, onClick: () => onAction('editar_resp', o), oculto: !trabalhando },
      { rotulo: 'Equipe', icone: mdiAccountMultipleOutline, onClick: () => onAction('gerenciar_equipe', o), oculto: !trabalhando },
      ...(temSerralheria(o) && onSerralheria
        ? SERRALHERIA_STATUS.filter(st => st !== serralheriaAtual).map(st => ({
            rotulo: `Serralheria: ${rotuloStatus(st)}`, icone: mdiHammerWrench, onClick: () => onSerralheria(o, st), titulo: `Marcar serralheria como ${st}`,
          }))
        : []),
      { rotulo: 'Devolver ao PCP', icone: mdiArrowULeftTop, onClick: () => onAction('devolver', o), perigo: true, oculto: !(aguardando || trabalhando || retrabalho) },   // 4.2 (16/12/2026): antes só com a produção iniciada
    ]} />
  );
  // fora do cartão e da linha: clicar dentro da janela não pode contar como clique no cartão
  const anexos = anexosAberto && <ModalAnexos opl={o} setor="Producao" currentUser={currentUser} tipo={null} onClose={() => { setAnexosAberto(false); recarregarAnexos(); }} />;
  return { principal, menu, anexos, qtdAnexos };
}

/** Serralheria, OP mista e viagem: o que muda o jeito de trabalhar naquela OP e precisa aparecer em qualquer visão. */
export function MarcasDaOp({ o, onAction }: { o: Opl; onAction: ContextoDaProducao['onAction'] }) {
  const mista = o._instalacaoDividida;
  return (
    <>
      {temSerralheria(o) && <span className="acn-eng-selo-linha"><Tag title={motivoSerralheria(o)}>Serralheria · {rotuloStatus(o.serralheria_status || 'Pendente')}</Tag></span>}
      {mista && <span className="acn-eng-selo-linha"><Tag title="Venda que junta adaptação e rádio: cada setor instala a sua parte e a OP só segue quando as duas terminam.">{`OP mista · sua parte: ${mista.minha} · ${mista.outra} ${mista.outraConcluiu ? 'já concluiu' : 'ainda instala'}`}</Tag></span>}
      {o._viagem && <span className="acn-eng-selo-linha"><Botao pequeno variante="secundario" title="Abrir a viagem desta OP (equipe, veículo e km)" onClick={() => onAction('viagem', o)}>Viagem · {rotuloDoStatus(statusDaViagem(o._viagem))}</Botao></span>}
    </>
  );
}

/** Etapa, cronômetro, e o aviso de fora do expediente. */
export function EtapaDaOp({ o }: { o: Opl }) {
  const timer = useCronometro(o);
  return (
    <>
      <Selo status={o.status_geral} />
      {timer && <small className={'acn-mono acn-prod-nowrap' + (o.pausado ? ' acn-txt-atencao' : '')}>{o.pausado ? 'Pausado · ' : ''}{timer}</small>}
      {timer && <BadgeForaExpediente />}
    </>
  );
}

export function SelosDoLote({ irmaos, comDono }: { irmaos: Opl[]; comDono?: boolean }) {
  const n = contarLote(irmaos);
  return (
    <>
      {n.aguardando > 0 && <Selo familia="neutro">{n.aguardando} aguardando início</Selo>}
      {n.emProducao > 0 && <Selo familia="info">{n.emProducao} em produção</Selo>}
      {n.retrabalho > 0 && <Selo familia="erro">{n.retrabalho} em retrabalho</Selo>}
      {comDono && n.semDono > 0 && <Selo familia="atencao" ponto={false}>{n.semDono} sem responsável</Selo>}
    </>
  );
}

/** Uma OP da fila, ao lado da lista. `naFila` falso = ela já saiu: fica a última leitura, sem botão velho. */
export function DetalheDaProducao({ o, ctx, hoje, naFila, naoLida, aoVoltarAoLote }: { o: Opl; ctx: ContextoDaProducao; hoje: string; naFila: boolean; naoLida: boolean; aoVoltarAoLote?: () => void }) {
  const { principal, menu, anexos, qtdAnexos } = useAcoesDaOp(o, ctx, true);
  const timer = useCronometro(o);
  const e = etapaDe(o), quem = nomeDeQuemExecuta(o), box = textoDosBoxes(boxesDaOp(o)), carro = carroDaOp(o), passos = passosDaOp(o);
  const abrir = () => ctx.onAction('ver', o);
  const atrasada = colunaDe(o, hoje) === 'atrasadas';
  return (
    <div data-teste="detalhe-op" data-op={o.opl}>
      <TituloDaOp o={o} onAbrir={abrir} selos={<SeloDaEntrega prazo={o.data_prevista_entrega} hoje={hoje} />} sub={[o.cliente_nome || 'Sem cliente', o.modelo || o.tipo_projeto].filter(Boolean).join(' · ')}
        acoes={aoVoltarAoLote && <Botao variante="discreto" onClick={aoVoltarAoLote}>Ver o lote</Botao>} />
      {!naFila && <FaixaVn tom="info" titulo="Esta OP saiu da fila.">O que aparece aqui é a última leitura. Abra a OP inteira para ver onde ela está agora.</FaixaVn>}
      {(e.retrabalho || e.emRetrab) && o.obs_reprovacao_cq && (
        <FaixaVn tom="ruim" titulo={`Motivo da reprovação no CQ · Auditor: ${o.cq_auditor || '—'}`}>
          {o.obs_reprovacao_cq}{o.tempo_retrabalho_horas ? <div>Retrabalho anterior: {Number(o.tempo_retrabalho_horas).toFixed(1)} h</div> : null}
        </FaixaVn>
      )}
      {o.liberado_divulgacao && <FaixaVn tom="info" icone={mdiCameraOutline} titulo="Autorização de marketing.">Momento ideal para foto ou vídeo: avise o Marketing.</FaixaVn>}
      <DadosVn dados={[
        { rotulo: 'Entrega', valor: o.data_prevista_entrega ? diaBR(o.data_prevista_entrega) : 'sem prazo', tom: atrasada ? 'ruim' : undefined },
        { rotulo: 'Responsável', valor: quem || 'Sem responsável', tom: quem ? undefined : 'atencao' },
        { rotulo: 'BOX do carro', valor: box || (e.emProd || e.emRetrab ? 'Sem BOX informado' : '—'), tom: !box && (e.emProd || e.emRetrab) ? 'atencao' : undefined },
        { rotulo: e.emRetrab || e.retrabalho ? 'Tempo de retrabalho' : 'Tempo de produção', valor: timer ? (o.pausado ? 'Pausado · ' : '') + timer : 'não começou', tom: timer && o.pausado ? 'atencao' : undefined },
      ]} />
      {passos && <ParteVn titulo="Onde a OP está"><PassosVn etapas={passos.etapas} atual={passos.atual} /></ParteVn>}
      <div className="acn-pcp-duas">
        <ParteVn titulo="Situação">
          <div className="acn-pcp-caixa acn-adp-situacao" data-teste="situacao">
            <EtapaDaOp o={o} />
            {o.prioridade_dia != null && <Tag title="Prioridade no dia">{o.prioridade_dia}º no dia</Tag>}
            <OrigemVendaBadge origem={o.origem_venda} />
            {naoLida && <SeloVn tom="info">Alterada desde que você viu</SeloVn>}
            {(o.quantidade || 1) > 1 && <span>{o.quantidade} unidades</span>}
            {!!qtdAnexos && <span>{qtdAnexos} anexo{qtdAnexos !== 1 ? 's' : ''}</span>}
            <MarcasDaOp o={o} onAction={ctx.onAction} />
          </div>
        </ParteVn>
        <ParteVn titulo="Veículo">
          <div className="acn-pcp-caixa acn-pcp-veiculo"><VeiculoOuEnvio o={o} />{carro && <p className={carro.atrasado ? 'acn-txt-erro' : undefined} data-teste="carro">{carro.texto}</p>}<p>{o.tipo_projeto || '—'}</p></div>
        </ParteVn>
      </div>
      <AcoesVn fim={<><Botao icone={mdiOpenInNew} onClick={abrir}>Abrir a OP inteira</Botao>{naFila && <Trava lendo={ctx.lendo}>{menu}</Trava>}</>}>
        {naFila && <Trava lendo={ctx.lendo}>{principal}</Trava>}
        <Botao icone={mdiMessageTextOutline} title="Dar um recado sobre esta OP (1 clique)" onClick={() => ctx.onAction('acomp', o)}>Dar um recado</Botao>
      </AcoesVn>
      <RoteiroNoDetalhe key={o.id} opl={o} setor={ctx.setor} onAbrir={() => ctx.onAction('roteiro', o)} />
      <Material titulo="Lista de material" itens={o.bom_itens} teste="detalhe-bom" vazio="Esta OP não tem lista de material." />
      <Material titulo="Itens vendidos" itens={o.itens_vendidos} teste="detalhe-vendidos" vazio="Nenhum item vendido lançado nesta OP." />
      {anexos}
    </div>
  );
}

/** Um lote da fila: as unidades numa tabela, e cada número abre a unidade aqui ao lado. */
export function DetalheDoLoteDaProducao({ base, irmaos, hoje, naFila, lendo, todasMarcadas, onUnidade, onImportar, onMarcar }: {
  base: string; irmaos: Opl[]; hoje: string; naFila: boolean; lendo: boolean; todasMarcadas: boolean; onUnidade: (o: Opl) => void; onImportar: () => void; onMarcar: () => void;
}) {
  const prazo = irmaos.map(o => o.data_prevista_entrega).filter(Boolean).sort()[0] || null;
  const n = contarLote(irmaos);
  return (
    <div data-teste="detalhe-lote" data-lote={base}>
      <TituloVn selos={<SeloDaEntrega prazo={prazo} hoje={hoje} />} sub={`${irmaos[0]?.cliente_nome || '—'} · ${irmaos[0]?.modelo || irmaos[0]?.tipo_projeto || '—'} · lote de ${irmaos.length} unidades`}>{base}</TituloVn>
      {!naFila && <FaixaVn tom="info" titulo="Este lote saiu da fila.">O que aparece aqui é a última leitura: abra uma unidade para ver onde ela está agora.</FaixaVn>}
      <DadosVn dados={[
        { rotulo: 'Entrega mais próxima', valor: prazo ? diaBR(prazo) : 'sem prazo', tom: tomDoPrazo(diasAteAEntrega(prazo, hoje)) === 'ruim' ? 'ruim' : undefined },
        { rotulo: 'Aguardando início', valor: n.aguardando }, { rotulo: 'Em produção', valor: n.emProducao },
        { rotulo: 'Em retrabalho', valor: n.retrabalho, tom: n.retrabalho ? 'ruim' : undefined }, { rotulo: 'Sem responsável', valor: n.semDono, tom: n.semDono ? 'atencao' : undefined },
      ]} />
      {naFila && <AcoesVn>
        <Trava lendo={lendo}>
          <Botao variante="primario" icone={mdiTrayArrowDown} onClick={onImportar}>Importar técnicos/equipes</Botao>
          <Botao onClick={onMarcar} title="Marca as unidades para iniciar, concluir ou atribuir técnicos a todas de uma vez, na barra que aparece embaixo">{todasMarcadas ? 'Desmarcar as unidades' : `Marcar as ${irmaos.length} unidades`}</Botao>
        </Trava>
      </AcoesVn>}
      <ParteVn titulo={`As ${irmaos.length} unidades`}>
        <table className="acn-tabela" data-teste="unidades-do-lote">
          <thead><tr><th>OP</th><th>Veículo</th><th>Etapa</th><th>Responsável</th><th>Prazo</th></tr></thead>
          <tbody>
            {irmaos.map(o => (
              <tr key={o.id}>
                <td><Botao variante="discreto" pequeno title={naFila ? 'Ver esta unidade aqui ao lado' : 'Abrir detalhes da OP'} onClick={() => onUnidade(o)}>{o.opl}</Botao></td>
                <td><VeiculoOuEnvio o={o} /></td>
                <td>{rotuloStatus(o.status_geral)}</td>
                <td>{nomeDeQuemExecuta(o) || 'Sem responsável'}</td>
                <td><SeloDaEntrega prazo={o.data_prevista_entrega} hoje={hoje} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </ParteVn>
    </div>
  );
}
