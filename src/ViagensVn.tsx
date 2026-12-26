// VIAGENS no visual novo (etapa 14 do PLANO_VISUAL_NOVO.md, 25/12/2026): o quadro, a Lista com a viagem ao lado e a Tabela.
// Só mostra e avisa o que foi feito: quem lê, passa de coluna e abre a janela é a ViagensTab.tsx. O que cada viagem diz está em ViagensLista.ts e os passos, em ViagemFluxo.ts.
import React, { useState } from 'react';
import { mdiAccountGroupOutline, mdiArrowRight, mdiCalendarOutline, mdiCarOutline, mdiContentCopy, mdiFileDocumentOutline, mdiLink, mdiLinkVariant, mdiMapMarkerPath, mdiOpenInNew } from '@mdi/js';
import Icone from './Icone';
import { Botao, BotaoLink, MenuAcoes, type ItemMenu } from './Interface';
import { AcoesVn, DadosVn, FaixaVn, LinhaVn, ParteVn, PassosVn, SeloVn, TituloVn } from './VisualNovo';
import { CartaoDoQuadroVn, ColunaVn, QuadroVn } from './VisualNovoQuadro';
import { ItemVn, ListaDetalhe } from './VisualNovoLista';
import { SeletorEtapas, etapaInicial, useCelular } from './Celular';
import { calcularViagem, fmtHoras, fmtKm, fmtReais } from './ViagemCalculo';
import { COLUNAS_VIAGEM, colunaDaViagem, movimentosDaViagem, permissoesDaViagem, rotuloDoStatus, statusDaViagem, temProvisionamento, type EntradaDoHistorico, type Movimento, type StatusViagem } from './ViagemFluxo';
import { travaPorReserva } from './ViagemReservas';
import { textoDaVerba } from './ViagemVerba';
import { copiarLinkDaViagemComAviso } from './ViagemNoEndereco';
import { placaParaMostrar } from './ViagemProvisionamento';
import { nomeCurto } from './ViagemRota';
import { diasParada, faltaParaSair, gruposDaLista, motivoDaRecusa, recadoDaSaida, resumoRoteiro, tomDaEtapa, tomDaViagem } from './ViagensLista';
import type { Reserva } from './ViagemReservas';
import type { LigacaoDaViagem, Parada, PessoaDaEquipe, Viagem } from './ViagemTipos';
import type { UsuarioLogado } from './UsuarioLogado';

export const diaBR = (d: string | null | undefined) => (d ? new Date(d + 'T12:00:00').toLocaleDateString('pt-BR') : '—');
const temValor = (v: Viagem) => v.total_orcamento != null && Number(v.total_orcamento) > 0;
const equipeDe = (v: Viagem): PessoaDaEquipe[] => (Array.isArray(v.equipe) ? v.equipe : []);
const diasDe = (v: Viagem) => (v.rota ? calcularViagem(v).dias : 0);

/** O que a tela faz com uma viagem. As três visões recebem as mesmas ações. */
export type AcoesDaViagem = {
  currentUser: UsuarioLogado; hoje: string; reservas: Reserva[];
  aoAbrir: (v: Viagem) => void; aoMover: (v: Viagem, m: Movimento) => void; aoDuplicar: (v: Viagem) => void; aoImprimirFicha: (v: Viagem) => void;
};

/** O menu ⋯ da viagem, o mesmo no quadro, na Lista e na Tabela. */
function itensDoMenu(v: Viagem, a: AcoesDaViagem): ItemMenu[] {
  return [
    { rotulo: 'Abrir a viagem', icone: mdiOpenInNew, onClick: () => a.aoAbrir(v) },
    ...(permissoesDaViagem(a.currentUser).base ? [{ rotulo: 'Duplicar a viagem', icone: mdiContentCopy, onClick: () => a.aoDuplicar(v) }] : []),
    ...(temProvisionamento(v) ? [{ rotulo: 'Ficha da equipe (imprimir)', icone: mdiFileDocumentOutline, onClick: () => a.aoImprimirFicha(v) }] : []),
    ...movimentosDaViagem(v, a.currentUser).map(m => ({ rotulo: m.rotulo, onClick: () => a.aoMover(v, m), perigo: m.perigo, grupo: 'Passar para' })),
  ];
}

/** Os selos que pedem atenção: o que falta para sair e o recado do dia da saída. */
function SelosDaSaida({ v, a }: { v: Viagem; a: AcoesDaViagem }) {
  const falta = faltaParaSair(v, a.hoje, travaPorReserva(v, a.reservas, a.hoje));
  const recado = recadoDaSaida(v, a.hoje);
  return (
    <>
      {falta && <SeloVn tom="ruim" title={'A equipe só sai com isso preenchido: ' + falta.falta.join(', ')}>{falta.texto}</SeloVn>}
      {recado && <SeloVn tom={recado.tom}>{recado.texto}</SeloVn>}
    </>
  );
}

// ── o quadro ─────────────────────────────────────────────────────────────────
function CartaoDaViagem({ v, a }: { v: Viagem; a: AcoesDaViagem }) {
  const passos = movimentosDaViagem(v, a.currentUser);
  const proximo = passos.find(m => m.sentido === 'avanca');
  const dias = diasDe(v), parada = diasParada(v), recusa = motivoDaRecusa(v), equipe = equipeDe(v);
  return (
    <CartaoDoQuadroVn className="acn-vgn-card" tom={tomDaViagem(v, a.hoje, travaPorReserva(v, a.reservas, a.hoje))} data-viagem={v.id} draggable={passos.length > 0}
      onDragStart={e => { e.dataTransfer.setData('text/plain', v.id); e.dataTransfer.effectAllowed = 'move'; }}
      onAbrir={() => a.aoAbrir(v)} codigo={v.titulo} canto={<MenuAcoes itens={itensDoMenu(v, a)} rotulo="Mais ações da viagem" />} selo={<SelosDaSaida v={v} a={a} />}>
      <div className="acn-adp-linhas">
        <span><Icone path={mdiMapMarkerPath} size={13} /> {resumoRoteiro(v) || 'Roteiro ainda não montado'}</span>
        <span><Icone path={mdiCalendarOutline} size={13} /> {[diaBR(v.data_saida), dias > 0 && `${dias} dia(s)`, v.km_total != null && fmtKm(v.km_total)].filter(Boolean).join(' · ')}</span>
        {v.vinculo && <span><Icone path={mdiLinkVariant} size={13} /> {v.vinculo}</span>}
        {v.veiculo_nome && <span title="Veículo da frota"><Icone path={mdiCarOutline} size={13} /> {v.veiculo_nome}{v.veiculo_placa ? ' · ' + v.veiculo_placa : ''}</span>}
        {equipe.length > 0 && <span title={equipe.map(m => m.nome).join(', ')}><Icone path={mdiAccountGroupOutline} size={13} /> {equipe.length} na equipe</span>}
        {parada > 0 && <span title="Dias na etapa atual">há {parada} dias nesta etapa</span>}
        {recusa && <span>Motivo: {recusa}</span>}
      </div>
      <div className="acn-adp-pe">
        <strong className="acn-vgn-valor">{temValor(v) ? fmtReais(Number(v.total_orcamento)) : 'sem valor'}</strong>
        {proximo && <Botao pequeno className="acn-vgn-passo" icone={mdiArrowRight} onClick={() => a.aoMover(v, proximo)}>{proximo.rotulo}</Botao>}
      </div>
    </CartaoDoQuadroVn>
  );
}

export function QuadroDeViagens({ viagens, aoSoltar, ...a }: AcoesDaViagem & { viagens: Viagem[]; aoSoltar: (id: string, coluna: StatusViagem) => void }) {
  const [soltarEm, setSoltarEm] = useState<string | null>(null);   // a coluna sobre a qual o cartão está sendo arrastado
  const celular = useCelular();
  const [etapaCel, setEtapaCel] = useState('');
  const prontas = COLUNAS_VIAGEM.map(col => ({ col, cartoes: viagens.filter(v => statusDaViagem(v) === col.id) }));
  const coluna = ({ col, cartoes }: typeof prontas[number]) => (
    <ColunaVn key={col.id} titulo={col.rotulo} ajuda={col.ajuda} contagem={cartoes.length} data-coluna={col.id} alvo={soltarEm === col.id}
      onDragOver={e => { e.preventDefault(); if (soltarEm !== col.id) setSoltarEm(col.id); }}
      onDragLeave={e => { if (!(e.relatedTarget instanceof Node && e.currentTarget.contains(e.relatedTarget))) setSoltarEm(null); }}
      onDrop={e => { e.preventDefault(); setSoltarEm(null); aoSoltar(e.dataTransfer.getData('text/plain'), col.id); }}>
      {cartoes.length === 0 ? <p className="acn-adp-vazio">Nenhuma</p> : cartoes.map(v => <CartaoDaViagem key={v.id} v={v} a={a} />)}
    </ColunaVn>
  );
  // no celular, uma etapa por vez (as outras ficam na faixa, com a contagem)
  if (celular) {
    const etapas = prontas.map(x => ({ id: x.col.id as string, titulo: x.col.rotulo, total: x.cartoes.length }));
    const ativa = etapaCel || etapaInicial(etapas);
    return (
      <div className="acn-adp-celular">
        <SeletorEtapas etapas={etapas} ativa={ativa} onChange={setEtapaCel} />
        <QuadroVn rotulo="Viagens por etapa">{prontas.filter(x => x.col.id === ativa).map(coluna)}</QuadroVn>
      </div>
    );
  }
  return <QuadroVn rotulo="Viagens por etapa">{prontas.map(coluna)}</QuadroVn>;
}

// ── as etapas e o histórico (no detalhe e na janela) ─────────────────────────
const CAMINHO = COLUNAS_VIAGEM.filter(c => c.id !== 'nao_aprovada');
/** As cinco etapas do caminho. A viagem recusada saiu dele: quem mostra diz isso numa faixa. */
export function EtapasDaViagem({ status }: { status: StatusViagem }) {
  if (status === 'nao_aprovada') return null;
  return <PassosVn etapas={CAMINHO.map(c => c.rotulo)} dicas={CAMINHO.map(c => c.ajuda)} atual={CAMINHO.findIndex(c => c.id === status)} />;
}

export function HistoricoDaViagem({ historico }: { historico: EntradaDoHistorico[] }) {
  return (
    <ul className="acn-vgn-hist">
      {[...historico].reverse().map((h, i) => (
        <li key={i}>
          <small>{new Date(h.em).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })} · {h.por || 'sistema'}</small>
          <span>{h.nota ? h.nota : `${h.de ? rotuloDoStatus(h.de) + ' → ' : ''}${rotuloDoStatus(h.para)}`}{h.motivo ? ` — ${h.motivo}` : ''}</span>
        </li>
      ))}
    </ul>
  );
}

// ── a Lista, com a viagem ao lado ────────────────────────────────────────────
function DetalheDaViagem({ v, relendo, a }: { v: Viagem; relendo: boolean; a: AcoesDaViagem }) {
  const passos = movimentosDaViagem(v, a.currentUser);
  const recado = recadoDaSaida(v, a.hoje), recusa = motivoDaRecusa(v), parada = diasParada(v), dias = diasDe(v), equipe = equipeDe(v);
  const falta = faltaParaSair(v, a.hoje, travaPorReserva(v, a.reservas, a.hoje));
  const ligacoes: LigacaoDaViagem[] = Array.isArray(v.vinculos) ? v.vinculos : [];
  const historico: EntradaDoHistorico[] = Array.isArray(v.historico) ? v.historico : [];
  const st = statusDaViagem(v);
  return (
    <div data-teste="detalhe-da-viagem">
      <TituloVn selos={<><SeloVn tom={tomDaEtapa(statusDaViagem(v))} title={colunaDaViagem(v).ajuda}>{colunaDaViagem(v).rotulo}</SeloVn>{recado && <SeloVn tom={recado.tom}>{recado.texto}</SeloVn>}</>}
        sub={resumoRoteiro(v) || 'Roteiro ainda não montado'}>{v.titulo}</TituloVn>
      <EtapasDaViagem status={st} />
      {st === 'nao_aprovada' && <FaixaVn tom="info" titulo="A direção não aprovou esta viagem.">{recusa && <>Motivo: {recusa}</>}</FaixaVn>}
      {falta && <FaixaVn tom="ruim" titulo="Falta para a equipe sair">{falta.falta.join(', ')}. Abra a viagem para completar.</FaixaVn>}
      <AcoesVn fim={<MenuAcoes pequeno={false} rotulo="Mais ações da viagem" itens={[...itensDoMenu(v, a).filter(i => i.rotulo !== 'Abrir a viagem' && i.grupo !== 'Passar para'), { rotulo: 'Copiar o link', icone: mdiLink, onClick: () => { void copiarLinkDaViagemComAviso(v.id); } }]} />}>
        {passos.filter(m => m.sentido === 'avanca').map(m => <Botao key={m.para} variante="primario" icone={mdiArrowRight} disabled={relendo} onClick={() => a.aoMover(v, m)}>{m.rotulo}</Botao>)}
        <Botao icone={mdiOpenInNew} variante={passos.some(m => m.sentido === 'avanca') ? 'secundario' : 'primario'} onClick={() => a.aoAbrir(v)}>Abrir a viagem</Botao>
        {passos.filter(m => m.sentido !== 'avanca').map(m => <Botao key={m.para} variante={m.perigo ? 'perigo-sec' : 'discreto'} disabled={relendo} onClick={() => a.aoMover(v, m)}>{m.rotulo}</Botao>)}
      </AcoesVn>
      <DadosVn dados={[
        { rotulo: 'Saída', valor: diaBR(v.data_saida), tom: recado?.tom === 'ruim' || recado?.tom === 'atencao' ? recado.tom : undefined },
        { rotulo: 'Dias', valor: dias > 0 ? dias : '—' }, { rotulo: 'Distância', valor: v.km_total != null ? fmtKm(v.km_total) : '—' },
        { rotulo: 'Orçamento', valor: temValor(v) ? fmtReais(Number(v.total_orcamento)) : '—' },
      ]} />
      <div className="acn-pcp-duas">
        <ParteVn titulo="Roteiro"><div className="acn-pcp-caixa">
          <LinhaVn nome="Ponto de saída">{v.origem?.texto ? nomeCurto(v.origem.texto) : '—'}</LinhaVn>
          {(v.paradas || []).map((p: Parada, i: number) => <LinhaVn key={p.id || i} nome={`Parada ${i + 1}`}>{nomeCurto(p.texto)}{p.dias ? ` · ${p.dias} dia(s) no local` : ''}</LinhaVn>)}
          {v.rota && <LinhaVn nome="Tempo de direção">{fmtHoras(Number(v.rota.horas))}</LinhaVn>}
        </div></ParteVn>
        <ParteVn titulo="Equipe e veículo"><div className="acn-pcp-caixa">
          <LinhaVn nome="Equipe">{equipe.map(m => m.nome).join(', ') || '—'}</LinhaVn>
          <LinhaVn nome="Veículo">{v.veiculo_nome || '—'}{v.veiculo_placa ? ` · ${placaParaMostrar(v.veiculo_placa)}` : ''}</LinhaVn>
          {temProvisionamento(v) && <LinhaVn nome="Verba">{textoDaVerba(v)}</LinhaVn>}
          {parada > 0 && <LinhaVn nome="Parada nesta etapa">há {parada} dias</LinhaVn>}
        </div></ParteVn>
        <ParteVn titulo="Ligada a"><div className="acn-pcp-caixa">
          {ligacoes.length ? ligacoes.map(l => <div key={l.tipo + l.id}>{l.descricao}</div>) : v.vinculo || 'Nenhuma ligação.'}
        </div></ParteVn>
      </div>
      {historico.length > 0 && <ParteVn titulo="Histórico"><div className="acn-pcp-caixa"><HistoricoDaViagem historico={historico} /></div></ParteVn>}
    </div>
  );
}

export function ListaDeViagens({ aviso, viagens, todas, procurando, relendo, erro, escolhida, aoEscolher, ...a }: AcoesDaViagem & {
  /** as que passam na busca e no filtro (a lista) e todas as lidas: o detalhe mostra sempre a última leitura, mesmo do que o filtro esconde */
  viagens: Viagem[]; todas: Viagem[]; aviso: string | null; procurando: boolean; relendo: boolean; erro: boolean; escolhida: string | null; aoEscolher: (id: string | null) => void;
}) {
  return (
    <ListaDetalhe<Viagem> itens={viagens} chave={v => v.id} escolhido={escolhida} onEscolher={aoEscolher} rotulo="lista de viagens"
      grupos={gruposDaLista(procurando)} grupoDe={statusDaViagem} aviso={aviso && <div className="acn-empty">{aviso}</div>} avisoFora={erro || !todas.some(x => x.id === escolhida) ? null : undefined}
      semEscolha="Escolha uma viagem da lista para ver o roteiro, a equipe e o próximo passo."
      linha={v => (
        <ItemVn codigo={v.titulo} selo={<SelosDaSaida v={v} a={a} />}
          sub={[resumoRoteiro(v) || 'Roteiro ainda não montado', v.data_saida ? `saída em ${diaBR(v.data_saida)}` : 'sem data', v.veiculo_nome].filter(Boolean).join(' · ')} />
      )}
      detalhe={v => {
        const atual = todas.find(x => x.id === v.id);
        if (!atual && !relendo && !erro) return <FaixaVn tom="info" titulo="Esta viagem não existe mais">Ela foi apagada. Escolha outra na lista.</FaixaVn>;
        return <DetalheDaViagem v={atual ?? v} relendo={relendo} a={a} />;
      }} />
  );
}

// ── a Tabela, com todas as colunas ───────────────────────────────────────────
export function TabelaDeViagens({ viagens, ...a }: AcoesDaViagem & { viagens: Viagem[] }) {
  return (
    <div className="acn-rolagem"><table className="acn-tabela" data-teste="tabela-de-viagens">
      <thead><tr><th>Viagem</th><th>Etapa</th><th>Saída</th><th>Roteiro</th><th>Veículo</th><th className="dir">Dias</th><th className="dir">Distância</th><th className="dir">Orçamento</th><th>Ligada a</th><th>Ações</th></tr></thead>
      <tbody>
        {viagens.map(v => {
          const recado = recadoDaSaida(v, a.hoje), dias = diasDe(v);
          return (
            <tr key={v.id} className="acn-vgn-linha" onClick={() => a.aoAbrir(v)}>
              <td><BotaoLink onClick={e => { e.stopPropagation(); a.aoAbrir(v); }}>{v.titulo}</BotaoLink></td>
              <td><SeloVn tom={tomDaEtapa(statusDaViagem(v))}>{colunaDaViagem(v).rotulo}</SeloVn></td>
              <td className="acn-nowrap">{diaBR(v.data_saida)}{recado && <small className={recado.atraso ? 'acn-txt-erro' : undefined}>{recado.texto}</small>}</td>
              <td>{resumoRoteiro(v) || '—'}</td>
              <td>{v.veiculo_nome || '—'}{v.veiculo_nome && v.veiculo_placa && <small>{v.veiculo_placa}</small>}</td>
              <td className="dir acn-num">{dias > 0 ? dias : '—'}</td>
              <td className="dir acn-num acn-nowrap">{v.km_total != null ? fmtKm(v.km_total) : '—'}</td>
              <td className="dir acn-num acn-nowrap">{temValor(v) ? fmtReais(Number(v.total_orcamento)) : '—'}</td>
              <td>{v.vinculo || '—'}</td>
              <td onClick={e => e.stopPropagation()}><MenuAcoes itens={itensDoMenu(v, a)} rotulo="Mais ações da viagem" /></td>
            </tr>
          );
        })}
      </tbody>
    </table></div>
  );
}
