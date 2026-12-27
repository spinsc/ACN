// ─────────────────────────────────────────────────────────────────────────────
// DOSSIÊ DA OP — tudo o que aconteceu e tudo o que está pendurado numa OP,
// numa página só, com saída em PDF.
//
// Pedido do usuário em 21/09/2026: "quero tirar relatório de uma OPL específica
// e tudo vinculado a ela vir no relatório — todas as demandas, sendo compra,
// serralheria ou chicote, análise da engenharia e etc".
//
// Quem acha o que está ligado à OP é OpVinculos.ts (um lugar só). Aqui só se
// desenha. Aparece em dois lugares:
//   • aba "Dossiê" dentro do detalhe da OP (abre de qualquer tela pelo número);
//   • aba "Dossiê da OP" em Relatórios, buscando por OPL ou por PV.
//
// Visual novo (etapa 2, 25/12/2026): peças de VisualNovo.tsx e estilos `acn-doss-*` (visual-novo-op.css).
//
// 12e80 (25/11/2026): a leitura recusada passou a ser
// dita em voz alta: o que o banco não deixou ler (`falhas` do `carregarDossie`) aparece numa faixa vermelha com "Tentar de novo", no PDF e no "Onde está
// agora"; antes a página mostrava "nenhuma compra" e "sem pendências" quando a leitura tinha falhado. Nenhuma regra de negócio mudou.
// ─────────────────────────────────────────────────────────────────────────────
import React, { useState, useEffect, useRef } from 'react';
import { CABECA_DO_PDF, COR_DO_PDF } from './VisualNovoImpresso';
import { mdiArrowLeft, mdiCalendarClock, mdiCartOutline, mdiCheckDecagramOutline, mdiClipboardListOutline, mdiDownload, mdiMagnify, mdiPackageVariantClosed, mdiPaperclip, mdiRulerSquare, mdiTruckOutline, mdiWrenchOutline } from '@mdi/js';
import { tratarFalhaDeArquivoNovo } from './VersaoNova';
import { carregarDossie, buscarOps } from './OpVinculos';
import { QuadroItensOp, conferenciaInicial } from './OpItens';
import { RespostasDaOp } from './RespostasDaOp';
import { fluxoLabel, fluxoEfetivo, soTerceiros } from './FluxoEntrega';
import { OplProgressBar } from './AcnTabShared';
import { diaBR, Botao, Selo } from './Interface';
import Icone from './Icone';
import { CartaoVn, FaixaVn, LinhaVn, PassosVn, SeloVn, TituloVn } from './VisualNovo';
import { JanelaVn } from './VisualNovoJanela';
import { passosDaOp } from './OpPassos';
import { SeriaisDaOp } from './SeriaisDaOp';
import { linhasDeSeriais } from './SeriaisDaOpRegras';
import { mostrarAviso } from './Feedback';
import { textosDasOps } from './TextosDaOp';
import { OndeEstaAgora } from './OndeEstaAgora';
import { DossieLote, baseDoLote, tomDoVinculo } from './OpDossieLote';
import { lotesDaBusca, type LoteDaBusca } from './OpVinculosLote';
import { QuadroComprasLigadas, podePedirCompraDaOp, usuarioAtual } from './ComprasLigadas';
import { QuadroServicosLigados } from './TerceirosLigados';
import { QuadroFiscalDaOp } from './FiscalProntidaoTela';
import type { Opl } from './OpTipo';
import type { Livre } from './LivreTipos';

/** O dossiê de UMA OP, como `carregarDossie` o devolve (sem o `null` de OP que não existe). */
type Dossie = NonNullable<Awaited<ReturnType<typeof carregarDossie>>>;

// Entrada, prazo e data do pedido são colunas do tipo date, e a data dos vínculos mistura date e data com hora: `diaBR` lê do texto a data pura e converte a que tem hora (R16, 05/10/2026; antes `new Date(d)`: 0 de 32 batiam com o banco).
const fmtD   = (d: Parameters<typeof diaBR>[0]) => diaBR(d);
const fmtDH  = (d: string | null | undefined) => (d ? new Date(d).toLocaleString('pt-BR') : '—');
const fmtR   = (v: unknown) => (v == null || v === '' ? '—' : Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }));
const fmtH   = (h: unknown) => `${Number(h || 0).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} h`;

const GRUPOS = [
  { id: 'demanda',     titulo: 'Demandas dos setores', icone: mdiClipboardListOutline },
  { id: 'compra',      titulo: 'Compras',              icone: mdiCartOutline },
  { id: 'engenharia',  titulo: 'Engenharia',           icone: mdiRulerSquare },
  { id: 'ajuste',      titulo: 'Ajustes',              icone: mdiWrenchOutline },
  { id: 'qualidade',   titulo: 'Qualidade',            icone: mdiCheckDecagramOutline },
  { id: 'frete',       titulo: 'Frete',                icone: mdiTruckOutline },
  { id: 'agendamento', titulo: 'Agendamentos',         icone: mdiCalendarClock },
  { id: 'anexo',       titulo: 'Anexos',               icone: mdiPaperclip },
];

/** O que a faixa e o PDF dizem quando o banco recusou alguma leitura. Leitura que falha não vale como "nenhum". */
const AVISO_INCOMPLETO = 'Este dossiê pode estar incompleto: o que não foi lido não aparece aqui, e isso não quer dizer que não exista.';
export const frasePorFalhas = (falhas: string[] | null | undefined) => `Não foi possível ler: ${(falhas || []).join(', ')}. ${AVISO_INCOMPLETO}`;

// ── Lista de vínculos de um grupo ────────────────────────────────────────────
function ListaVinculos({ itens, valorNaoLido }: { itens: Dossie['vinculos']; valorNaoLido?: boolean }) {
  if (!itens.length) return null;
  return (
    <div className="acn-rolagem">
      <table className="acn-vn-tabela acn-doss-tab">
        <thead><tr>
          <th>O quê</th><th>Setor</th><th>Situação</th>
          <th>Responsável</th><th>Aberto em</th><th className="acn-dir">Valor</th>
        </tr></thead>
        <tbody>
          {itens.map((v) => (
            <tr key={`${v.tipo}:${v.id}`}>
              <td>
                <b>{v.numero ? `${v.numero} · ` : ''}{v.titulo}</b>
                {v.descricao && <small>{String(v.descricao).slice(0, 160)}</small>}
                {v.porTexto && (
                  <Selo familia="atencao" ponto={false} title="Encontrado pelo número escrito no texto — não é um vínculo gravado">por menção</Selo>
                )}
              </td>
              <td>{v.setor || '—'}</td>
              <td>{v.status ? <SeloVn tom={tomDoVinculo(v)}>{v.status}</SeloVn> : '—'}</td>
              <td>{v.responsavel || '—'}</td>
              <td>{fmtD(v.data)}</td>
              {/* a leitura do valor das compras recusada: o campo diz "não lido" em vez de "—" (que significa "sem valor") */}
              <td className="acn-dir">{v.grupo === 'compra' && valorNaoLido ? 'não lido' : v.valor != null ? fmtR(v.valor) : '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ── O dossiê ─────────────────────────────────────────────────────────────────
/** `naJanela`: dentro da janela do Dossiê, que já traz o número no título. */
export function DossieOp({ op, dossieCarregado = null, naJanela = false }: { op?: Opl; dossieCarregado?: Dossie | null; naJanela?: boolean }) {
  const [d, setD] = useState<Dossie | null>(dossieCarregado);
  const [carregando, setCarregando] = useState(!dossieCarregado);
  const [gerandoPdf, setGerandoPdf] = useState(false);
  const pdfOcupado = useRef(false);   // dois cliques no mesmo instante geravam dois PDFs (o botão só desliga depois do desenho)
  const [erroMontagem, setErroMontagem] = useState('');
  const [tentativa, setTentativa] = useState(0);
  // dossiê do lote inteiro (pedido do usuário em 16/10/2026): troca esta tela pela do lote, com o botão de voltar
  const [verLote, setVerLote] = useState(false);

  useEffect(() => {
    if (dossieCarregado && tentativa === 0) { setD(dossieCarregado); return; }
    if (!op?.id) return;
    let vivo = true;
    setCarregando(true);
    carregarDossie(op)
      .then(r => { if (vivo) { setD(r); setErroMontagem(''); setCarregando(false); } })
      .catch(() => { if (vivo) { setErroMontagem('Não foi possível montar o dossiê agora: o banco não respondeu.'); setCarregando(false); } });
    return () => { vivo = false; };
  }, [op?.id, dossieCarregado, tentativa]);

  const tentarDeNovo = <Botao pequeno onClick={() => setTentativa(n => n + 1)}>Tentar de novo</Botao>;
  if (carregando) return <div className="acn-doss-estado" role="status">Montando o dossiê...</div>;
  if (erroMontagem && !d) return <FaixaVn tom="ruim" titulo={erroMontagem} acao={tentarDeNovo} />;
  if (!d) return <div className="acn-doss-estado">OP não encontrada.</div>;

  const { op: o, origem, vinculos, logs, acompanhamentos, irmas, pendencias, tempos, marcos } = d;
  const falhas = d.falhas || [];
  const valorDaOpNaoLido = falhas.includes('valor da OP');
  const valorDasComprasNaoLido = falhas.includes('valor das compras');
  if (verLote) return <DossieLote base={baseDoLote(o.opl)} onVoltar={() => setVerLote(false)} />;
  const passos = passosDaOp(o);
  const porGrupo = (g: string) => vinculos.filter((v) => v.grupo === g);
  const totalHoras = tempos.reduce((s: number, t) => s + t.horas, 0);

  const baixarPdf = async () => {
    if (pdfOcupado.current) return;
    pdfOcupado.current = true;
    try { await gerarPdfDossie(d, setGerandoPdf); } finally { pdfOcupado.current = false; }
  };

  const apoio = `${o.cliente_nome || '—'}${o.modelo ? ` · ${o.modelo}` : ''}${o.placa ? ` · ${o.placa}` : ''}`;
  const descricaoDaOp = `${o.opl || ''} — ${o.cliente_nome || o.modelo || ''}`.replace(/ — $/, '');
  const botoes = (
    <>
      {irmas.length > 0 && (
        <Botao icone={mdiPackageVariantClosed} onClick={() => setVerLote(true)} title="O lote inteiro numa página só, com PDF para imprimir">
          Dossiê do lote ({irmas.length + 1} unidades)
        </Botao>
      )}
      <Botao variante="primario" icone={mdiDownload} onClick={baixarPdf} disabled={gerandoPdf}>
        {gerandoPdf ? 'Gerando...' : 'Baixar PDF'}
      </Botao>
    </>
  );

  return (
    <div id="dossie-op" className="acn-doss">
      {naJanela
        ? <div className="acn-doss-topo"><p>{apoio}</p><div>{botoes}</div></div>
        : <TituloVn sub={apoio} acoes={botoes}>{o.opl}</TituloVn>}

      <div className="acn-jop-situacao">
        {/* leitura recusada: o dossiê segue na tela com o que foi lido, e diz o que faltou */}
        {falhas.length > 0 && <FaixaVn tom="ruim" titulo={`Não foi possível ler: ${falhas.join(', ')}`} acao={tentarDeNovo}>{AVISO_INCOMPLETO}</FaixaVn>}
        {erroMontagem && <FaixaVn tom="ruim" titulo={erroMontagem} acao={tentarDeNovo}>O que está na tela pode estar desatualizado.</FaixaVn>}
        <OndeEstaAgora op={o} vinculos={vinculos} logs={logs} falhas={falhas} />
        <div className="acn-jop-andamento" data-passos={passos ? '' : undefined}>
          {passos && <PassosVn etapas={passos.etapas} atual={passos.atual} />}
          <OplProgressBar status={o.status_geral} op={o} />
        </div>
        {/* ── Pendências em aberto: o que interessa de imediato ── */}
        {pendencias.length > 0 && (
          <FaixaVn tom="atencao" titulo={`${pendencias.length} pendência(s) em aberto nesta OP`}>
            <ul className="acn-doss-pend">{pendencias.map((p) => <li key={`${p.tipo}:${p.id}`}>{`${p.setor || p.grupo}: ${p.titulo}`}</li>)}</ul>
          </FaixaVn>
        )}
      </div>

      <div className="acn-doss-cols">
        {/* ═════════ O que a OP é: em tela estreita vem antes do resto ═════════ */}
        <aside className="acn-doss-lado">
          <CartaoVn titulo="Identificação">
            <LinhaVn nome="Situação">{o.status_geral ?? '—'}</LinhaVn>
            <LinhaVn nome="Tipo de projeto">{o.tipo_projeto ?? '—'}</LinhaVn>
            <LinhaVn nome="Fluxo de entrega">{fluxoLabel(fluxoEfetivo(o.tipo_projeto, o.fluxo_entrega)) ?? '—'}</LinhaVn>
            <LinhaVn nome="Quantidade">{o.quantidade || 1}</LinhaVn>
            <LinhaVn nome="Empresa">{o.faturamento_empresa ?? '—'}</LinhaVn>
            <LinhaVn nome="Responsável comercial">{(o.responsavel_comercial || o.vendedor) ?? '—'}</LinhaVn>
            <LinhaVn nome="Entrada">{fmtD(o.data_entrada)}</LinhaVn>
            <LinhaVn nome="Prazo de entrega">{fmtD(o.prazo_entrega_comercial || o.data_prevista_entrega)}</LinhaVn>
            <LinhaVn nome="Destino">{[o.destino_cidade, o.destino_uf].filter(Boolean).join('/') || '—'}</LinhaVn>
            <LinhaVn nome="Chassi">{o.chassi ?? '—'}</LinhaVn>
            <LinhaVn nome="NF-e">{(o.numero_nf || o.nfe) ?? '—'}</LinhaVn>
            {o.numero_nf_servico && <LinhaVn nome="NFS-e (serviço)">{o.numero_nf_servico}</LinhaVn>}
            <LinhaVn nome="Valor total">{valorDaOpNaoLido ? 'não lido' : fmtR(o.valor_total)}</LinhaVn>
            {irmas.length > 0 && <p className="acn-doss-lote">Lote: mais {irmas.length} unidade(s) — {irmas.map((i) => i.opl).join(', ')}</p>}
          </CartaoVn>

          {/* ── Origem da venda ── */}
          <CartaoVn titulo="Origem da venda">
            {(origem.oportunidade || origem.licitacao || origem.formacoes.length) ? (
              <>
                {origem.oportunidade && <LinhaVn nome="Oportunidade (CRM)">{origem.oportunidade.titulo ?? '—'}</LinhaVn>}
                {origem.oportunidade && <LinhaVn nome="Pedido de venda">{origem.oportunidade.numero_pv || '—'}</LinhaVn>}
                {origem.oportunidade && <LinhaVn nome="Vendedor">{origem.oportunidade.responsavel_nome ?? '—'}</LinhaVn>}
                {origem.licitacao && <LinhaVn nome="Licitação">{origem.licitacao.numero ?? '—'}</LinhaVn>}
                {origem.licitacao && <LinhaVn nome="Órgão">{origem.licitacao.orgao ?? '—'}</LinhaVn>}
                {origem.pedido && <LinhaVn nome="Empenho / pedido">{origem.pedido.documento || '—'}</LinhaVn>}
                {origem.pedido && <LinhaVn nome="Qtd. do empenho">{origem.pedido.quantidade ?? '—'}</LinhaVn>}
                {origem.pedido && <LinhaVn nome="Data do pedido">{fmtD(origem.pedido.data_pedido)}</LinhaVn>}
                {origem.formacoes.length > 0 && (
                  <LinhaVn nome="Formação de preços">
                    {origem.formacoes.map((f) => `${f.nome || 'sem nome'} v${f.versao || 1}${f.vencedora ? ' (oficial)' : ''}`).join(' · ')}
                  </LinhaVn>
                )}
              </>
            ) : (
              <div className="acn-ajuda">{falhas.some((f) => /card do CRM|pedido da licitação|licitação|formação/i.test(f))
                ? 'Não foi possível ler a origem da venda agora (veja o aviso no alto).'
                : 'Sem card do CRM nem empenho de licitação ligados — OP criada direto.'}</div>
            )}
          </CartaoVn>

          {/* ── Tempos ── */}
          {tempos.length > 0 && (
            <CartaoVn titulo={`Tempo por setor — ${fmtH(totalHoras)} no total`}>
              {tempos.map((t) => <LinhaVn key={t.setor} nome={t.setor}>{fmtH(t.horas)}</LinhaVn>)}
            </CartaoVn>
          )}

          {/* ── Marcos ── */}
          {marcos.length > 0 && (
            <CartaoVn titulo="Marcos">
              {marcos.map((m) => <LinhaVn key={m.etapa} nome={m.etapa}>{fmtDH(m.data)}</LinhaVn>)}
            </CartaoVn>
          )}
        </aside>

        <div className="acn-doss-meio">
          {/* ── Nota fiscal (26/11/2026, preparação do módulo fiscal): sem nota, o que falta para a OP virar nota; com nota, a guardada no arquivo do Fiscal ── */}
          {o.status_geral !== 'Cancelado' && (
            <CartaoVn titulo="Nota fiscal"><QuadroFiscalDaOp op={o} currentUser={usuarioAtual()} /></CartaoVn>
          )}

          {/* ── Seriais (16/12/2026): à vista no dossiê, não só na coluna da BOM ── */}
          {linhasDeSeriais(o.seriais_equipamentos).length > 0 && (
            <CartaoVn titulo="Seriais dos equipamentos" className="acn-doss-seriais">
              <SeriaisDaOp texto={o.seriais_equipamentos} rotulo="Informados na separação" />
            </CartaoVn>
          )}

          {/* ── Descrição e observações (22/10/2026: não apareciam no dossiê) ── */}
          {textosDasOps([o]).length > 0 && (
            <CartaoVn titulo="Descrição e observações" className="acn-jop-textos">
              {textosDasOps([o]).map(tx => tx.atencao
                ? <FaixaVn key={tx.campo} tom="ruim" titulo={tx.rotulo}>{tx.grupos[0].texto}</FaixaVn>
                : <div key={tx.campo}><div className="acn-opl-rot">{tx.rotulo}</div><div className="acn-jop-texto">{tx.grupos[0].texto}</div></div>)}
            </CartaoVn>
          )}

          {/* ── Vendido × BOM × Separado ── */}
          <CartaoVn titulo="O que foi vendido, o que a BOM pediu e o que saiu do estoque" className="acn-doss-pilha">
            {(o.itens_vendidos?.length || o.bom_itens?.length) ? (
              <>
                <QuadroItensOp opl={o} />
                {/* etapa 4 (15/10/2026): as respostas sobre o carro e a troca delas enquanto a OP ainda não saiu do PCP */}
                <RespostasDaOp op={o} />
              </>
            ) : <div className="acn-ajuda">Esta OP não tem itens vendidos nem BOM estruturada (OPs anteriores a set/2026).</div>}
          </CartaoVn>

          {/* 26/10/2026: o SAC pede compra a partir da OP; a compra nasce ligada à OP e aparece no grupo "Compras" logo abaixo (a lista não se repete aqui) */}
          {podePedirCompraDaOp(usuarioAtual()) && (
            <QuadroComprasLigadas vinculoTipo="op" vinculoId={o.id} descricao={descricaoDaOp}
              titulo="Pedir compra para esta OP" origemSetor="SAC" opl={o.opl} mostrarLista={false} />
          )}

          {/* 23/11/2026 (T5 de Serviços de terceiros): o que já foi pedido a quem é de fora para esta OP (película, pintura, lavagem…), com a situação, e o botão de pedir mais; qualquer pessoa pede, como no menu "Mais ações da OP" */}
          <QuadroServicosLigados ligacaoTipo="op" ligacaoId={o.id} descricao={descricaoDaOp}
            podePedir={o.status_geral !== 'Cancelado'} titulo="Serviços de terceiros desta OP" exigeServico={soTerceiros(o.fluxo_entrega) && o.status_geral !== 'Cancelado'} marcada={o.servico_terceiro === true && o.status_geral !== 'Cancelado'} />

          {/* ── Grupos de vínculos ── */}
          {GRUPOS.map(g => {
            const itens = porGrupo(g.id);
            if (!itens.length) return null;
            return (
              <CartaoVn key={g.id} titulo={<span className="acn-doss-grupo"><Icone path={g.icone} size={17} />{`${g.titulo} (${itens.length})`}</span>}>
                <ListaVinculos itens={itens} valorNaoLido={valorDasComprasNaoLido} />
              </CartaoVn>
            );
          })}

          {/* ── Acompanhamento do comercial ── */}
          {acompanhamentos.length > 0 && (
            <CartaoVn titulo={`Acompanhamento (${acompanhamentos.length})`} className="acn-jop-textos">
              {acompanhamentos.map((a) => (
                <div key={a.id}>
                  <div className="acn-opl-rot">{fmtDH(a.criado_em)} · {a.usuario_nome || '—'}{a.setor ? ` · ${a.setor}` : ''}</div>
                  <div className="acn-jop-texto">{a.texto}</div>
                </div>
              ))}
            </CartaoVn>
          )}

          {/* ── Linha do tempo ── */}
          <CartaoVn titulo={`Linha do tempo (${logs.length} evento(s))`}>
            {logs.length ? (
              <ul className="acn-jop-hist acn-doss-hist acn-doss-log" tabIndex={0} aria-label="Linha do tempo">
                {logs.map((l) => (
                  <li key={l.id}>
                    <span>{fmtDH(l.data_hora)}</span>
                    <span><b>{l.setor || '—'}</b>{` · ${l.usuario_nome || '—'}`}</span>
                    <p>{l.evento}{l.status_anterior !== l.status_novo && <small>{l.status_anterior} → {l.status_novo}</small>}</p>
                  </li>
                ))}
              </ul>
            ) : <div className="acn-ajuda">{falhas.includes('histórico') ? 'Não foi possível ler o histórico agora (veja o aviso no alto).' : 'Sem eventos registrados.'}</div>}
          </CartaoVn>
        </div>
      </div>
    </div>
  );
}

// ── PDF ──────────────────────────────────────────────────────────────────────
async function gerarPdfDossie(d: Dossie, setGerando: (v: boolean) => void) {
  setGerando(true);
  try {
    const { jsPDF } = await import('jspdf');
    const autoTable = (await import('jspdf-autotable')).default;
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const { op: o, origem, vinculos, logs, pendencias, tempos, marcos } = d;
    const falhas = d.falhas || [];
    let y = 16;

    const novaPagina = (precisa = 12) => { if (y + precisa > 285) { doc.addPage(); y = 16; } };
    const titulo = (t: string, cor = COR_DO_PDF.marca) => {
      novaPagina(14);
      doc.setFont('helvetica', 'bold'); doc.setFontSize(10.5);
      doc.setTextColor(cor[0], cor[1], cor[2]);
      doc.text(t, 14, y); doc.setTextColor(0, 0, 0); y += 5;
    };
    const tabela = (head: string[], body: string[][]) => {
      if (!body.length) return;
      autoTable(doc, {
        head: [head], body, startY: y, theme: 'grid',
        headStyles: { ...CABECA_DO_PDF, fontSize: 7 },
        bodyStyles: { fontSize: 7, cellPadding: 1.4 },
        margin: { left: 14, right: 14 },
      });
      y = doc.lastAutoTable.finalY + 5;
    };

    doc.setFont('helvetica', 'bold'); doc.setFontSize(15);
    doc.text('DOSSIÊ DA ORDEM DE PRODUÇÃO', 105, y, { align: 'center' }); y += 7;
    doc.setFontSize(12); doc.text(String(o.opl || ''), 105, y, { align: 'center' }); y += 6;
    doc.setFont('helvetica', 'normal'); doc.setFontSize(8);
    doc.setTextColor(...COR_DO_PDF.apagado); doc.text(`Emitido em ${new Date().toLocaleString('pt-BR')}`, 105, y, { align: 'center' });
    doc.setTextColor(0); y += 8;

    // 12e80: papel impresso não pode afirmar "nenhuma pendência" nem "sem compras" quando a leitura falhou: o aviso vai no alto, em vermelho (como no dossiê do lote)
    if (falhas.length) {
      doc.setFont('helvetica', 'bold'); doc.setFontSize(8.5);   // a letra antes da quebra: medida com a letra anterior, a linha passava da margem
      const aviso = doc.splitTextToSize(`ATENÇÃO — ${frasePorFalhas(falhas).replace(/^Não foi possível ler/, 'NÃO FOI POSSÍVEL LER')}`, 182);
      doc.setTextColor(...COR_DO_PDF.ruim);
      doc.text(aviso, 14, y); doc.setTextColor(0); y += aviso.length * 4 + 4;
    }

    titulo('IDENTIFICAÇÃO');
    tabela(['Campo', 'Valor', 'Campo', 'Valor'], [
      ['Cliente', o.cliente_nome || '—', 'Situação', o.status_geral || '—'],
      ['Modelo / veículo', o.modelo || o.veiculo || '—', 'Tipo de projeto', o.tipo_projeto || '—'],
      ['Fluxo de entrega', fluxoLabel(fluxoEfetivo(o.tipo_projeto, o.fluxo_entrega)), 'Quantidade', String(o.quantidade || 1)],
      ['Chassi', o.chassi || '—', 'Placa', o.placa || '—'],
      ['Entrada', fmtD(o.data_entrada), 'Prazo', fmtD(o.prazo_entrega_comercial || o.data_prevista_entrega)],
      ['Comercial', o.responsavel_comercial || o.vendedor || '—', 'Empresa', o.faturamento_empresa || '—'],
      ['Destino', [o.destino_cidade, o.destino_uf].filter(Boolean).join('/') || '—', 'NF-e', [o.numero_nf || o.nfe, o.numero_nf_servico ? 'NFS-e ' + o.numero_nf_servico : ''].filter(Boolean).join(' · ') || '—'],
    ]);

    titulo('ORIGEM DA VENDA');
    tabela(['Item', 'Informação'], [
      ['Oportunidade (CRM)', origem.oportunidade?.titulo || '—'],
      ['Pedido de venda', origem.oportunidade?.numero_pv || '—'],
      ['Licitação', origem.licitacao ? `${origem.licitacao.numero || ''} —${origem.licitacao.orgao || ''}` : '—'],
      ['Empenho / pedido', origem.pedido ? `${origem.pedido.documento || 's/ documento'} — ${origem.pedido.quantidade} un. em ${fmtD(origem.pedido.data_pedido)}` : '—'],
      ['Formação de preços', origem.formacoes.length
        ? origem.formacoes.map((f) => `${f.nome || 'sem nome'} v${f.versao || 1}${f.vencedora ? ' (oficial)' : ''}`).join('; ') : '—'],
    ]);

    const seriaisDoPdf = linhasDeSeriais(o.seriais_equipamentos);
    if (seriaisDoPdf.length) { titulo('SERIAIS DOS EQUIPAMENTOS'); tabela(['Seriais'], seriaisDoPdf.map(l => [l])); }

    const vendidos = o.itens_vendidos || [], bom = o.bom_itens || [], conf = o.kit_conferencia?.linhas || [];
    if (vendidos.length || bom.length) {
      titulo('VENDIDO × BOM × SEPARADO');
      if (vendidos.length) tabela(['Vendido ao cliente', 'Qt', 'Descrição'],
        vendidos.map((i: Livre) => [i.nome || '—', String(i.quantidade ?? '—'), i.descricao || '']));
      if (bom.length) {
        // 06/11/2026: por ITEM, como a separação do Almoxarifado (os itens iguais da BOM somados; a conferência antiga, linha a linha, vem somada por item)
        const itensDaBom = conferenciaInicial(o);
        const comSerial = conf.some((x: Livre) => String(x?.seriais || '').trim() || String(x?.sem_serial || '').trim());   // o serial de cada item (separação do Almoxarifado, 23/10/2026) só ganha coluna quando existe
        tabela(['BOM (material da OP)', 'Qt', 'Separado', ...(comSerial ? ['Serial(is)'] : []), 'Observação'],
          itensDaBom.map(b => [b.nome || '—', String(b.planejado ?? '—'), conf.length ? String(b.separado ?? '—') : '—', ...(comSerial ? [[b.seriais || '', b.sem_serial ? `sem número: ${b.sem_serial}` : ''].filter(Boolean).join(' · ')] : []), conf.length ? (b.obs || '') : '']));
      }
    }

    if (pendencias.length) {
      titulo(`PENDÊNCIAS EM ABERTO (${pendencias.length})`, COR_DO_PDF.atencao);
      tabela(['Setor', 'O quê', 'Situação', 'Responsável', 'Aberto em'],
        pendencias.map((p) => [p.setor || p.grupo, p.titulo, p.status || '—', p.responsavel || '—', fmtD(p.data)]));
    }

    const valorDasComprasNaoLido = falhas.includes('valor das compras');
    GRUPOS.forEach(g => {
      const itens = vinculos.filter((v) => v.grupo === g.id);
      if (!itens.length) return;
      titulo(`${g.titulo.toUpperCase()} (${itens.length})`);
      tabela(['Nº', 'O quê', 'Setor', 'Situação', 'Responsável', 'Data', 'Valor'],
        itens.map((v) => [
          v.numero || '—', `${v.titulo}${v.porTexto ? ' [por menção]' : ''}`, v.setor || '—',
          v.status || '—', v.responsavel || '—', fmtD(v.data), g.id === 'compra' && valorDasComprasNaoLido ? 'não lido' : v.valor != null ? fmtR(v.valor) : '—',
        ]));
    });

    if (tempos.length) {
      titulo('TEMPO POR SETOR');
      tabela(['Setor', 'Horas'], tempos.map((t) => [t.setor, fmtH(t.horas)]));
    }
    if (marcos.length) {
      titulo('MARCOS');
      tabela(['Etapa', 'Quando'], marcos.map((m) => [m.etapa, fmtDH(m.data)]));
    }
    if (logs.length) {
      titulo(`LINHA DO TEMPO (${logs.length})`);
      tabela(['Quando', 'Setor', 'Usuário', 'Evento'],
        logs.map((l) => [fmtDH(l.data_hora), l.setor || '—', l.usuario_nome || '—', l.evento || '']));
    }

    const paginas = doc.getNumberOfPages();
    for (let p = 1; p <= paginas; p++) {
      doc.setPage(p); doc.setFontSize(7); doc.setTextColor(...COR_DO_PDF.apagado);
      doc.text(`Dossiê da OP ${o.opl} — página ${p} de ${paginas}`, 105, 292, { align: 'center' });
    }
    doc.save(`Dossie_${String(o.opl || 'OP').replace(/[^\w.-]/g, '_')}.pdf`);
  } catch (e: any) { // any-ok: erro qualquer, só se lê a mensagem
    if (!tratarFalhaDeArquivoNovo(e)) mostrarAviso('Não foi possível gerar o PDF: ' + (e?.message || e), 'erro');
  } finally {
    setGerando(false);
  }
}

// ── Relatórios: busca por OPL ou PV e mostra o dossiê ────────────────────────
export function RelDossieOp() {
  const [termo, setTermo] = useState('');
  const [opcoes, setOpcoes] = useState<Opl[] | null>(null);
  const [buscando, setBuscando] = useState(false);
  const [dossie, setDossie] = useState<Dossie | null>(null);
  const [montando, setMontando] = useState(false);
  const [erro, setErro] = useState('');   // a busca ou a leitura da OP recusada pelo banco: nunca vale como "nenhuma OP"
  const ocupado = useRef(false);
  // lote inteiro (pedido do usuário em 16/10/2026): quando o número digitado casa com várias unidades de um mesmo lote, a busca oferece o dossiê dele
  const [lote, setLote] = useState<string | null>(null);
  const [lotes, setLotes] = useState<LoteDaBusca[]>([]);
  const [achadas, setAchadas] = useState(0);   // quantas OPs o número casa; a lista traz no máximo 30

  const buscar = async (e?: React.FormEvent) => {
    e?.preventDefault?.();
    if (!termo.trim() || ocupado.current) return;
    ocupado.current = true;
    setBuscando(true); setDossie(null); setLote(null); setErro(''); setLotes([]); setAchadas(0);
    try {
      const falhas: string[] = [];
      const contagem = { total: 0 };
      const ops = await buscarOps(termo, falhas, contagem);
      if (!ops.length && falhas.length) { setOpcoes(null); setErro('Não foi possível buscar agora: o banco não respondeu. Isso não quer dizer que a OP não exista — tente de novo.'); return; }
      // as unidades de cada lote são contadas no banco: a busca traz no máximo 30 OPs
      setLotes(ops.length > 1 ? await lotesDaBusca(ops) : []);
      setOpcoes(ops);
      setAchadas(contagem.total);
      if (ops.length === 1) await abrir(ops[0]);
    } catch {
      setOpcoes(null); setErro('Não foi possível buscar agora: o banco não respondeu. Tente de novo.');
    } finally {
      ocupado.current = false;
      setBuscando(false);
    }
  };

  const abrir = async (op: Opl) => {
    setMontando(true); setErro('');
    try {
      const d = await carregarDossie(op.id);
      if (!d) setErro(`A OP ${op.opl} não foi encontrada.`);
      setDossie(d);
    } catch {
      setDossie(null);
      setErro(`Não foi possível abrir a OP ${op.opl} agora: o banco não respondeu. Tente de novo.`);
    } finally {
      setMontando(false);
    }
  };

  return (
    <div className="acn-vn acn-doss-rel">
      <form onSubmit={buscar} className="acn-doss-busca">
        <input value={termo} onChange={e => setTermo(e.target.value)} aria-label="Número da OP ou do pedido de venda" className="acn-input"
          placeholder="Número da OP (ex.: A1530.2608) ou do pedido de venda (ex.: 1212)" />
        <Botao type="submit" variante="primario" icone={mdiMagnify} disabled={buscando}>
          {buscando ? 'Buscando...' : 'Buscar'}
        </Botao>
      </form>

      {erro && <FaixaVn tom="ruim" titulo={erro} />}
      {opcoes && opcoes.length === 0 && !erro && (
        <FaixaVn tom="atencao" titulo={`Nenhuma OP encontrada para "${termo}".`} />
      )}
      {lote && <DossieLote base={lote} onVoltar={() => setLote(null)} />}
      {opcoes && opcoes.length > 1 && !dossie && !lote && (
        <div className="acn-doss-opcoes">
          {lotes.map(({ base, unidades }) => (
            <Botao key={base} icone={mdiPackageVariantClosed} className="acn-doss-opcao acn-doss-opcao-lote" onClick={() => setLote(base)}>
              Dossiê do lote inteiro: {base}{unidades != null ? ` (${unidades} unidades)` : ''}
            </Botao>
          ))}
          {achadas > opcoes.length && (
            <FaixaVn tom="atencao" titulo={`A busca achou ${achadas} OPs`}>A lista mostra só as {opcoes.length} primeiras. Para achar outra, digite o número mais completo.</FaixaVn>
          )}
          <p>{achadas > opcoes.length ? `${opcoes.length} de ${achadas} OPs` : `${opcoes.length} OPs encontradas`} — escolha uma:</p>
          {opcoes.map((op: Opl) => (
            <Botao key={op.id} className="acn-doss-opcao" onClick={() => abrir(op)}>
              <strong>{op.opl}</strong> — {op.cliente_nome || '—'} · {op.status_geral}
            </Botao>
          ))}
        </div>
      )}
      {montando && <div className="acn-doss-estado" role="status">Montando o dossiê...</div>}
      {dossie && (
        <>
          {(opcoes?.length as number) > 1 && (
            <Botao variante="discreto" icone={mdiArrowLeft} className="acn-doss-volta" onClick={() => setDossie(null)}>
              voltar à lista
            </Botao>
          )}
          <DossieOp op={dossie.op} dossieCarregado={dossie} />
        </>
      )}
    </div>
  );
}

// ── Modal: o dossiê aberto por cima do detalhe da OP ─────────────────────────
export function ModalDossieOp({ op, onClose }: { op?: Opl; onClose: () => void }) {
  return (
    <JanelaVn nome={`Dossiê da OP ${op?.opl}`} titulo={`Dossiê da OP ${op?.opl}`} classeFundo="acn-dos-fundo" className="acn-doss-jan" onFechar={onClose}>
      <DossieOp op={op} naJanela />
    </JanelaVn>
  );
}
