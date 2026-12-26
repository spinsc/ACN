// O título das Contas a pagar: o que ele é, em que etapa está e o que se faz com ele. É a mesma ficha ao lado da lista e dentro da janela (Tabela e Notas de serviço).
// Saiu do ContasAPagarTela.tsx em 26/12/2026 (visual novo, etapa 20): as ações, as condições e as gravações são as mesmas; só a ordem mudou (etapa, números e próximo passo em cima).
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  mdiCalendarCheck, mdiCallSplit, mdiCancel, mdiUndo, mdiCalendarClock, mdiCheckDecagram, mdiLockOpenVariantOutline, mdiCashCheck, mdiCashRefund, mdiCalendarRemove,
  mdiCloseCircleOutline, mdiPencil, mdiCheckAll,
} from '@mdi/js';
import { Botao, Faixa, Selo, type Tom } from './Interface';
import { fraseDoMesFechado, type NoFechamento } from './FechamentoDoFinanceiro';
import { confirmar, pedirTexto } from './Feedback';
import { LinkDeArquivo } from './ArquivoPrivadoTela';
import { rotuloDaEmpresa } from './Empresas';
import { lerConferenciaDosPedidos } from './ComprasConferenciaDados';
import { SeloDaConferencia } from './ComprasConferenciaTela';
import type { LinhaDaConferencia } from './ComprasConferencia';
import {
  dataBR, erroDoMotivo, nomeDaNota, podeCancelar, podeDividir, podeMexerNoVencimento, podeReabrir, rotuloDoTipoDaNota, seloDoVencimento, textoDaParcela, textoDoCancelamento,
  MOTIVO_MINIMO_DE_LETRAS, desprogramarPedeMotivo, ehGerenteOuAdmin, etapaDoTitulo, motivoQueNaoAprova, motivoQueNaoPrograma, podeAprovar, podeDesaprovar, podeDesprogramar,
  podeEstornar, podeLiberar, podePagar, podeProgramar, seloDaEtapa, textoDaTrava, ehContaAvulsa, nomeDoDocumento, podeEditarConta, prazoDoTitulo,
  familiaDaOrigem, motivoQueNaoCancela, type FamiliaDaOrigem, podeRegistrarPago, observacaoDoPagoFora, type EtapaDoTitulo, type PoderNasContas, type Titulo,
} from './ContasAPagar';
import { aprovarTitulos, gravarTitulo, lerTitulosDoBanco, type LeituraDosTitulos, type PedidoDoTitulo } from './ContasAPagarDados';
import { ArquivosDoPedido } from './ContasAPagarComprovantes';
import { QuadroDaFaturaNoTitulo, EstaNoCartao } from './CartoesNoTitulo';   // cartões (C2)
import { abrirViagemPeloEndereco } from './ViagemNoEndereco';
import { abrirComoLink } from './EnderecoDoNavegador';
import { montarEnderecoDaAba } from './Rotas';
import { JanelaDaConta, QuadroDaConta } from './ContasAPagarAvulsoTela';
import { QuadroDoCentroDoFornecedor } from './CentroDoFornecedorTela';
import { JanelaDoVencimento, JanelaDaDivisao, JanelaDaProgramacao, JanelaDaBaixa, JanelaDosJaPagos, dinheiro, quando, type ContasLidas } from './ContasAPagarJanelas';
import { DadosVn, ParteVn, PassosVn, TituloVn } from './VisualNovo';
import { JanelaFis } from './FiscalPecasVn';
import type { UsuarioLogado } from './UsuarioLogado';

export const formatarDoc = (d: string | null) => { const s = String(d || '').replace(/\D/g, ''); return s.length === 14 ? s.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, '$1.$2.$3/$4-$5') : s.length === 11 ? s.replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, '$1.$2.$3-$4') : (d || ''); };
export const ROTULO_DA_ETAPA: Record<EtapaDoTitulo, string> = { a_pagar: 'A pagar', programado: 'Programado (a aprovar)', aprovado: 'Aprovado', pago: 'Pago', cancelado: 'Cancelado' };
export const SeloDoTitulo = ({ t, hoje }: { t: Titulo; hoje: string }) => { const s = seloDoVencimento(t, hoje); return <Selo familia={s.familia} ponto={false}>{s.texto}</Selo>; };
export const SeloDaEtapa = ({ t }: { t: Titulo }) => { const s = seloDaEtapa(t); return s ? <Selo familia={s.familia} ponto={false}>{s.texto}</Selo> : null; };

const PASSO_DA_ETAPA: Partial<Record<EtapaDoTitulo, number>> = { a_pagar: 0, programado: 1, aprovado: 2, pago: 4 };
/** O caminho do título. O que foi pago sem programar nem aprovar (já pago fora do sistema, ou pelo extrato) não mostra passos que não existiram. */
function Caminho({ t }: { t: Titulo }) {
  const atual = PASSO_DA_ETAPA[etapaDoTitulo(t)];
  if (atual === undefined) return null;
  return t.situacao === 'pago' && !t.aprovado_em ? <PassosVn etapas={['A pagar', 'Pago']} atual={2} /> : <PassosVn etapas={['A pagar', 'Programado', 'Aprovado', 'Pago']} atual={atual} />;
}

type AcaoComMotivo = 'cancelar' | 'reabrir' | 'desprogramar' | 'desaprovar' | 'liberar' | 'estornar';
export function FichaDoTitulo({ titulo, repetidas, irmaos, noFechado, hoje, eu, contas, currentUser, emJanela, leitura, parada, onClose, onMudou, onCentroMarcado, onAbrir, baixarJuntos, registrarJuntos, onVarios }: {
  titulo: Titulo; noFechado: NoFechamento | null; onCentroMarcado: () => void; repetidas: Titulo[]; irmaos: Titulo[]; hoje: string; eu: PoderNasContas | null; contas: ContasLidas | null; currentUser: UsuarioLogado;
  /** dentro da janela (Tabela, Notas de serviço); sem isto, ao lado da lista */
  emJanela?: boolean;
  /** relendo, ou a última leitura falhou: o que está à vista pode ser o de antes, então não se grava por cima */
  parada?: boolean;
  /** a leitura da lista: a cada nova, a ficha aberta também relê (a trava da nota com o pedido muda sem mudar o carimbo do título) */
  leitura: unknown;
  onClose: () => void; onMudou: (texto: string, tom?: Tom) => void; onAbrir: (id: string) => void;
  /** Os marcados na lista, quando este é um deles (o botão da ficha leva todos). */
  baixarJuntos: string[]; registrarJuntos: string[]; onVarios: (modo: 'pagar' | 'ja_pago', ids: string[]) => void;
}) {
  const [detalhe, setDetalhe] = useState<LeituraDosTitulos | null>(null);
  const [conferencia, setConferencia] = useState<{ linhas: LinhaDaConferencia[]; erro: string } | null>(null);
  const [passo, setPasso] = useState<'vencimento' | 'dividir' | 'programar' | 'pagar' | 'conta' | 'ja_pago' | null>(null);
  const [erro, setErro] = useState('');
  const [reler, setReler] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const t = detalhe?.lidos?.titulos[0] ?? titulo;
  const etapa = etapaDoTitulo(t);
  const avulsa = ehContaAvulsa(t);   // P3b: conta sem nota (lançada à mão ou de conta fixa)
  const familia = familiaDaOrigem(t.origem);   // P4: nota, conta, terceiro, frete (CT-e) ou verba de viagem
  const daNota = familia === 'nota';
  const parado = ocupado || !!parada;

  const vez = useRef(0);
  const ler = useCallback(async () => {
    const minha = ++vez.current;
    setDetalhe(null);
    const r = await lerTitulosDoBanco([titulo.id]);
    if (minha === vez.current) setDetalhe(r);   // só vale a última leitura pedida
  }, [titulo.id]);
  // a ficha ao lado da lista acompanha cada releitura sem se desmontar (o que está escolhido no centro do fornecedor não se perde); o erro de antes já não vale
  useEffect(() => { setErro(''); setReler(false); void ler(); }, [ler, leitura]);
  useEffect(() => {
    if (!titulo.pedidos.length) { setConferencia({ linhas: [], erro: '' }); return; }
    let vivo = true;
    void lerConferenciaDosPedidos(titulo.pedidos.map(p => p.id)).then(r => {
      if (!vivo) return;
      setConferencia({ linhas: (r.conferencia?.linhas ?? []).filter(l => l.notas.some(n => n.chave === titulo.chave)), erro: r.erro });
    });
    return () => { vivo = false; };
  }, [titulo.chave, titulo.pedidos]);

  const PERGUNTA: Record<AcaoComMotivo, { oQue: string; pergunta: string; feito: string }> = {
    cancelar: { oQue: 'cancelar este título', pergunta: familia === 'terceiro'
      ? `Cancelar o título ${t.numero} (${dinheiro(t.valor)}) DEVOLVE o pedido ${t.pedido_terceiro?.numero || 'de pagamento'} a quem pediu, que pede de novo se for o caso. Por quê? (${MOTIVO_MINIMO_DE_LETRAS} letras ou mais; quem pediu lê este motivo.)`
      : `Por que cancelar o título ${t.numero} (${dinheiro(t.valor)})? (${MOTIVO_MINIMO_DE_LETRAS} letras ou mais; fica no histórico. O sistema não o recria sozinho.)`, feito: familia === 'terceiro' ? 'cancelado (o pedido voltou a quem pediu como devolvido)' : 'cancelado' },
    reabrir: { oQue: 'reabrir este título', pergunta: `Por que reabrir o título ${t.numero}? (${MOTIVO_MINIMO_DE_LETRAS} letras ou mais; fica no histórico.)`, feito: 'reaberto' },
    desprogramar: { oQue: 'tirar da programação', pergunta: `O título ${t.numero} já foi aprovado: tirar da programação desfaz a aprovação. Por quê? (${MOTIVO_MINIMO_DE_LETRAS} letras ou mais; fica no histórico.)`, feito: 'tirado da programação' },
    desaprovar: { oQue: 'desfazer a aprovação', pergunta: `Por que desfazer a aprovação de ${t.numero} (${dinheiro(t.valor)})? Ele volta a esperar a aprovação. (${MOTIVO_MINIMO_DE_LETRAS} letras ou mais; fica no histórico.)`, feito: 'com a aprovação desfeita' },
    liberar: { oQue: 'liberar a trava', pergunta: `Liberar o pagamento de ${t.numero} mesmo com ${textoDaTrava(t) || 'a diferença da nota com o pedido'}? Diga o motivo (${MOTIVO_MINIMO_DE_LETRAS} letras ou mais; fica no histórico). Se a conferência mudar, o título trava de novo.`, feito: 'liberado da trava' },
    estornar: { oQue: 'estornar a baixa', pergunta: `Estornar a baixa de ${t.numero} (pago em ${dataBR(t.pago_em)}, ${dinheiro(t.valor_pago)})? O título volta a "A pagar" (sem programação nem aprovação) e o comprovante fica no histórico. Diga o motivo (${MOTIVO_MINIMO_DE_LETRAS} letras ou mais).`, feito: 'com a baixa estornada' },
  };
  const comMotivo = async (acao: AcaoComMotivo) => {
    if (ocupado) return;
    const q = PERGUNTA[acao];
    const motivo = await pedirTexto(q.pergunta);
    if (motivo == null) return;
    const e = erroDoMotivo(motivo, q.oQue);
    if (e) { setErro(e + ' Nada foi gravado.'); return; }
    await executar({ acao, motivo: motivo.trim() } as PedidoDoTitulo, `${t.numero} ${q.feito}.`);
  };
  const executar = async (pedido: PedidoDoTitulo, feito: string) => {
    setErro(''); setReler(false); setOcupado(true);
    const r = await gravarTitulo(t, pedido, currentUser);
    setOcupado(false);
    if (!r.ok) { setErro(r.erro); setReler(r.reler); return; }
    onMudou(feito + (r.comprasPagas.length ? ` O pagamento da compra ${r.comprasPagas.join(', ')} mudou junto.` : ''));
  };
  const desprogramar = async () => {
    if (ocupado) return;
    if (desprogramarPedeMotivo(t)) { await comMotivo('desprogramar'); return; }
    if (!(await confirmar(`Tirar ${t.numero} da programação (${dataBR(t.programado_para)}${t.programado_conta ? `, ${t.programado_conta}` : ''})? Ele volta a "A pagar".`))) return;
    await executar({ acao: 'desprogramar', motivo: '' }, `${t.numero} tirado da programação.`);
  };
  const aprovarEste = async () => {
    if (ocupado) return;
    if (!(await confirmar(`Aprovar o pagamento de ${t.numero} (${dinheiro(t.valor)}, ${t.credor_nome}) para ${dataBR(t.programado_para)}${t.programado_conta ? `, pela conta ${t.programado_conta}` : ''}?`))) return;
    setErro(''); setReler(false); setOcupado(true);
    const r = await aprovarTitulos([t], currentUser);
    setOcupado(false);
    if (!r.ok) { setErro(r.erro); setReler(r.reler); return; }
    onMudou(`${t.numero} aprovado.`);
  };

  const historico = detalhe?.lidos?.titulos[0]?.historico ?? null;
  const nota = detalhe?.lidos?.titulos[0]?.nota ?? null;
  const pedidoT = detalhe?.lidos?.titulos[0]?.pedido_terceiro ?? t.pedido_terceiro;
  const ROTULO_DO_CREDOR: Record<FamiliaDaOrigem, string> = { nota: 'Fornecedor', conta: 'Fornecedor', terceiro: 'Favorecido', cte: 'Transportadora', viagem: 'Equipe', cartao: 'Cartão', focco: 'Fornecedor', servico: 'Prestador' };
  const motivoAprovar = etapa === 'programado' ? motivoQueNaoAprova(t, eu) : '';
  const motivoProgramar = t.situacao === 'aberto' && !t.aprovado_em ? motivoQueNaoPrograma(t) : '';
  const prazo = prazoDoTitulo(t, hoje);
  const pedeAtencao = prazo === 'vencido' || prazo === 'hoje' || (t.situacao === 'aberto' && !t.antes_do_inicio && t.vencimento_a_confirmar);
  const selos = <><SeloDoTitulo t={t} hoje={hoje} /><SeloDaEtapa t={t} /></>;
  const sub = `${t.credor_nome}${t.credor_doc ? ` · ${formatarDoc(t.credor_doc)}` : ''}`;
  const corpo = (
    <div className="acn-fin-corpo acn-cap-ficha">
      {erro && <Faixa tom="erro" acao={reler ? <Botao pequeno onClick={() => { setErro(''); setReler(false); onMudou('', 'info'); }}>{emJanela ? 'Fechar e ler de novo' : 'Ler de novo'}</Botao> : undefined}>{erro}</Faixa>}
      {t.situacao === 'cancelado' && <Faixa tom="erro">{textoDoCancelamento(t)}</Faixa>}
      {noFechado && <Faixa tom={noFechado.chegouDepois && t.situacao !== 'cancelado' ? 'erro' : 'info'}>{fraseDoMesFechado(noFechado, 'pagar')}</Faixa>}
      {repetidas.length > 0 && <Faixa tom="erro">Há outra conta deste prestador ({repetidas.map(o => o.numero).join(', ')}). Confira antes de pagar, para não pagar duas vezes o mesmo serviço.</Faixa>}
      <Caminho t={t} />
      <DadosVn dados={[
        { rotulo: 'Valor', valor: dinheiro(t.valor) },
        { rotulo: 'Vencimento', valor: <>{dataBR(t.vencimento)}{t.vencimento_original && t.vencimento_original !== t.vencimento ? <small>na nota: {dataBR(t.vencimento_original)}</small> : null}</>, tom: pedeAtencao ? 'ruim' : undefined },
        { rotulo: 'Quem deve', valor: rotuloDaEmpresa(t.empresa) },
      ]} />
      {t.situacao !== 'cancelado' && (
        <div className="acn-quadro" data-pagamento-do-titulo="1">
          <div className="acn-quadro-titulo">Pagamento</div>
          {t.situacao === 'pago' && t.pago_sem_aprovacao && <Faixa tom="erro">Pago <strong>sem aprovação</strong>: a baixa foi confirmada pelo extrato do banco.</Faixa>}
          {t.situacao === 'pago' && t.pago_pelo_extrato && !t.pago_sem_aprovacao && <Faixa tom="info">Baixa confirmada pelo <strong>extrato do banco</strong> (sem comprovante anexado: o extrato é a prova).</Faixa>}
          {t.situacao === 'pago' && t.pago_fora && <Faixa tom="atencao">Registrado como <strong>já pago fora do sistema</strong>, sem programação nem aprovação.{observacaoDoPagoFora(t) ? ` Observação: ${observacaoDoPagoFora(t)}` : ''}</Faixa>}
          {t.travado && <Faixa tom="erro">Pagamento travado: {textoDaTrava(t)}. Só se aprova e paga depois de o Admin ou o gerente liberar, com motivo.</Faixa>}
          {!t.travado && t.trava?.liberada && <Faixa tom="atencao">Trava liberada por {t.trava.liberada_por || '—'} em {quando(t.trava.liberada_em)}: {t.trava.liberada_motivo || '—'} ({textoDaTrava(t)}).</Faixa>}
          <dl className="acn-fcad-dados">
            <div><dt>Etapa</dt><dd><Selo familia={etapa === 'pago' ? 'ok' : etapa === 'aprovado' ? 'ok' : etapa === 'programado' ? 'atencao' : 'neutro'} ponto={false}>{ROTULO_DA_ETAPA[etapa]}</Selo></dd></div>
            {t.programado_para && <div><dt>Programado</dt><dd>{dataBR(t.programado_para)} · {t.programado_conta || '—'}<div className="acn-fraco">por {t.programado_por || '—'}</div></dd></div>}
            {t.programado_para && <div><dt>Aprovação</dt><dd>{t.aprovado_em ? <>por {t.aprovado_por || '—'} em {quando(t.aprovado_em)}</> : <span className="acn-txt-erro">falta aprovar</span>}</dd></div>}
            {t.situacao === 'pago' && (
              <>
                <div><dt>Pago em</dt><dd>{dataBR(t.pago_em)} · {t.pago_conta || '—'}<div className="acn-fraco">baixa por {t.baixa_por || '—'} em {quando(t.baixa_em)}</div></dd></div>
                <div><dt>Valor pago</dt><dd><strong>{dinheiro(t.valor_pago)}</strong>{t.juros || t.multa || t.desconto ? <div className="acn-fraco">{[t.juros ? `juros ${dinheiro(t.juros)}` : '', t.multa ? `multa ${dinheiro(t.multa)}` : '', t.desconto ? `desconto ${dinheiro(t.desconto)}` : ''].filter(Boolean).join(' · ')}</div> : null}</dd></div>
                <div><dt>Comprovante</dt><dd>{t.comprovante ? <LinkDeArquivo valor={t.comprovante} nome={t.comprovante_nome || 'comprovante'}>{t.comprovante_nome || 'comprovante'}</LinkDeArquivo> : '—'}</dd></div>
              </>
            )}
          </dl>
          <div className="acn-vn-acoes" data-acoes-do-pagamento="1">
            {podeProgramar(t) && <Botao variante={etapa === 'a_pagar' ? 'primario' : 'secundario'} icone={mdiCalendarClock} disabled={parado} onClick={() => { setErro(''); setPasso('programar'); }}>{t.programado_para ? 'Mudar a programação' : 'Programar o pagamento'}</Botao>}
            {etapa === 'programado' && podeAprovar(t, eu) && <Botao variante="primario" icone={mdiCheckDecagram} onClick={aprovarEste} disabled={parado}>Aprovar o pagamento</Botao>}
            {podeLiberar(t, eu) && <Botao variante="primario" icone={mdiLockOpenVariantOutline} onClick={() => comMotivo('liberar')} disabled={parado}>Liberar a trava</Botao>}
            {/* com outros marcados na lista, o botão daqui leva todos (antes só ia este, e a pessoa baixava um por um) */}
            {podePagar(t) && baixarJuntos.length > 1 && <Botao variante="primario" icone={mdiCashCheck} disabled={parado} onClick={() => onVarios('pagar', baixarJuntos)}>{`Dar baixa nos ${baixarJuntos.length} marcados`}</Botao>}
            {podePagar(t) && <Botao variante={baixarJuntos.length > 1 ? 'secundario' : 'primario'} icone={mdiCashCheck} disabled={parado} onClick={() => { setErro(''); setPasso('pagar'); }}>{baixarJuntos.length > 1 ? 'Dar baixa só neste' : 'Dar baixa (pago)'}</Botao>}
            {podeRegistrarPago(t, eu, hoje) && registrarJuntos.length > 1 && <Botao icone={mdiCheckAll} disabled={parado} onClick={() => onVarios('ja_pago', registrarJuntos)}>{`Registrar os ${registrarJuntos.length} marcados como já pagos`}</Botao>}
            {podeRegistrarPago(t, eu, hoje) && <Botao icone={mdiCheckAll} disabled={parado} onClick={() => { setErro(''); setPasso('ja_pago'); }}>{registrarJuntos.length > 1 ? 'Registrar só este' : 'Registrar como já pago'}</Botao>}
            {podeDesaprovar(t, eu) && <Botao icone={mdiCloseCircleOutline} onClick={() => comMotivo('desaprovar')} disabled={parado}>Desfazer a aprovação</Botao>}
            {podeDesprogramar(t) && <Botao icone={mdiCalendarRemove} onClick={desprogramar} disabled={parado}>Tirar da programação</Botao>}
            {podeEstornar(t, eu) && <Botao variante="perigo-sec" icone={mdiCashRefund} onClick={() => comMotivo('estornar')} disabled={parado}>Estornar a baixa</Botao>}
          </div>
          {motivoProgramar && <div className="acn-fraco" data-por-que-nao-programa="1">{motivoProgramar}</div>}
          {etapa === 'programado' && motivoAprovar && <div className="acn-fraco" data-por-que-nao-aprova="1">{ehGerenteOuAdmin(eu) ? motivoAprovar : 'A aprovação é do Admin ou do gerente da alçada.'}</div>}
        </div>
      )}
      <div className="acn-vn-acoes acn-cap-acoes-titulo" data-acoes-do-titulo="1">
        {podeEditarConta(t) && <Botao variante={t.valor_a_confirmar ? 'primario' : 'secundario'} icone={mdiPencil} disabled={parado} onClick={() => { setErro(''); setPasso('conta'); }}>{t.valor_a_confirmar ? 'Confirmar o valor' : 'Editar a conta'}</Botao>}
        {!avulsa && podeMexerNoVencimento(t) && <Botao variante={t.vencimento_a_confirmar ? 'primario' : 'secundario'} icone={mdiCalendarCheck} disabled={parado} onClick={() => { setErro(''); setPasso('vencimento'); }}>{t.vencimento_a_confirmar ? 'Confirmar o vencimento' : 'Mudar o vencimento'}</Botao>}
        {podeDividir(t) && <Botao icone={mdiCallSplit} disabled={parado} onClick={() => { setErro(''); setPasso('dividir'); }}>Dividir em parcelas</Botao>}
        {podeCancelar(t) && <Botao icone={mdiCancel} onClick={() => comMotivo('cancelar')} disabled={parado}>Cancelar o título</Botao>}
        {podeReabrir(t) && <Botao icone={mdiUndo} onClick={() => comMotivo('reabrir')} disabled={parado}>Reabrir</Botao>}
      </div>
      {t.situacao === 'aberto' && t.programado_para && <div className="acn-fraco">Programado: para {avulsa ? 'editar' : 'dividir'} ou cancelar, tire da programação antes.</div>}
      {t.situacao === 'aberto' && motivoQueNaoCancela(t) && <div className="acn-fraco" data-por-que-nao-cancela="1">{motivoQueNaoCancela(t)}</div>}

      <ParteVn titulo="O que se paga">
        <dl className="acn-fcad-dados acn-pcp-caixa">
          <div><dt>{ROTULO_DO_CREDOR[familia]}</dt><dd><strong>{t.credor_nome}</strong>{t.credor_doc ? ` · ${formatarDoc(t.credor_doc)}` : ''}{t.entre_empresas ? ' · nota da outra empresa do grupo' : ''}</dd></div>
          {daNota && <div><dt>Nota</dt><dd>{nomeDaNota(t)} · emitida em {dataBR(t.emissao_dia)}{nota?.valor_nf != null ? ` · ${dinheiro(nota.valor_nf)}` : ''}{nota?.so_pdf ? ' · registrada só pelo PDF' : ''}<div className="acn-fraco">{textoDaParcela(t)} · {rotuloDoTipoDaNota(t.tipo_nota)}</div></dd></div>}
          {familia === 'focco' && <div><dt>Do Focco</dt><dd>{nomeDoDocumento(t)} · {textoDaParcela(t)}<div className="acn-fraco">Veio pela carga do Focco. Quando o XML da nota chegar, a conta que nasce dele substitui esta.</div></dd></div>}
          {daNota && nota?.natureza && <div><dt>Natureza da operação</dt><dd>{nota.natureza}</dd></div>}
          {familia === 'servico' && <div><dt>Nota de serviço</dt><dd>{nomeDoDocumento(t)} · emitida em {dataBR(t.emissao_dia)}<div className="acn-fraco">{textoDaParcela(t)}</div></dd></div>}
          {familia === 'cte' && <div><dt>Conhecimento de frete</dt><dd>{nomeDoDocumento(t)} · emitido em {dataBR(t.emissao_dia)}{t.cte?.valor_prestacao != null ? ` · frete ${dinheiro(t.cte.valor_prestacao)}` : ''}{t.cte?.so_pdf ? ' · registrado só pelo PDF' : ''}<div className="acn-fraco">{textoDaParcela(t)}</div></dd></div>}
        </dl>
      </ParteVn>
      {avulsa && <QuadroDaConta t={t} />}
      {daNota && t.credor_doc && <QuadroDoCentroDoFornecedor documentoDoCredor={t.credor_doc} currentUser={currentUser} onMudou={onCentroMarcado} />}
      {t.servico && (
        <div className="acn-quadro" data-origem-do-titulo="servico">
          <div className="acn-quadro-titulo">{familia === 'servico' ? 'A nota de serviço' : 'Nota de serviço ligada a esta conta'} (NFS-e {t.servico.numero ?? '—'})</div>
          {t.servico.cancelada && <Faixa tom="erro">Esta nota de serviço foi cancelada.</Faixa>}
          <dl className="acn-fcad-dados">
            <div><dt>Valor do serviço</dt><dd>{dinheiro(t.servico.valor_servico)}{t.servico.desconto ? ` · desconto ${dinheiro(t.servico.desconto)}` : ''}</dd></div>
            {!!t.servico.total_retencoes && <div><dt>Imposto retido</dt><dd>{dinheiro(t.servico.total_retencoes)}<div className="acn-fraco">{[t.servico.ret_iss ? `ISS ${dinheiro(t.servico.ret_iss)}` : '', t.servico.ret_irrf ? `IRRF ${dinheiro(t.servico.ret_irrf)}` : '', t.servico.ret_inss ? `INSS ${dinheiro(t.servico.ret_inss)}` : '', t.servico.ret_sociais ? `PIS, COFINS e CSLL ${dinheiro(t.servico.ret_sociais)}` : ''].filter(Boolean).join(' · ')} (a guia se lança à parte)</div></dd></div>}
            <div><dt>Líquido ao prestador</dt><dd><strong>{dinheiro(t.servico.valor_liquido)}</strong></dd></div>
            {t.servico.descricao && <div><dt>Serviço</dt><dd>{t.servico.descricao}</dd></div>}
            {t.servico.municipio && <div><dt>Município</dt><dd>{t.servico.municipio}</dd></div>}
          </dl>
        </div>
      )}
      {familia === 'cartao' && <QuadroDaFaturaNoTitulo chave={t.chave} />}
      {daNota && <EstaNoCartao titulo={t} irmaos={irmaos.length ? irmaos : [t]} currentUser={currentUser} parada={parado} onFeito={texto => onMudou(texto)} />}
      {familia === 'terceiro' && (
        <div className="acn-quadro" data-origem-do-titulo="terceiro">
          <div className="acn-quadro-titulo">Pedido de pagamento de terceiro {pedidoT?.numero || ''}</div>
          {!pedidoT ? <Faixa tom="atencao">Não foi possível ler o pedido que gerou este título.</Faixa> : (
            <>
              <dl className="acn-fcad-dados">
                <div><dt>Nota do prestador</dt><dd>{pedidoT.nota_fiscal ? `Nº ${pedidoT.nota_fiscal}` : <span className="acn-txt-erro">número não informado</span>}</dd></div>
                <div><dt>Forma</dt><dd>{pedidoT.forma || '—'}</dd></div>
                <div><dt>Dados para pagar</dt><dd>{pedidoT.dados_pagamento || <span className="acn-fraco">não informados</span>}</dd></div>
                <div><dt>Quem pediu</dt><dd>{pedidoT.solicitante || '—'}</dd></div>
                {pedidoT.observacao && <div><dt>Observações</dt><dd>{pedidoT.observacao}</dd></div>}
              </dl>
              {pedidoT.servicos && pedidoT.servicos.length > 0 && (
                <ul className="acn-cap-irmaos" data-servicos-do-pedido="1">
                  {pedidoT.servicos.map((s, i) => <li key={`${s.numero}-${i}`}><span><strong>{s.ligacao_rotulo ? `${String(s.ligacao_tipo || '').toUpperCase()} ${s.ligacao_rotulo}` : s.numero}</strong> · {s.tipo || '—'} · {s.numero}{s.valor != null ? ` · ${dinheiro(s.valor)}` : ''}</span></li>)}
                </ul>
              )}
            </>
          )}
          <ArquivosDoPedido t={t} numero={pedidoT?.numero || ''} />
          <div className="acn-fcad-barra"><Botao pequeno onClick={() => abrirComoLink(montarEnderecoDaAba('financeiro', ['pagamentos']))}>Abrir o quadro de pagamentos de terceiros</Botao></div>
          <div className="acn-fraco">O quadro acompanha este título sozinho (Programado, Pago). Cancelar o título devolve o pedido a quem pediu.</div>
        </div>
      )}
      {familia === 'cte' && (
        <div className="acn-quadro" data-origem-do-titulo="cte">
          <div className="acn-quadro-titulo">O frete</div>
          {!t.cte ? <Faixa tom="atencao">Não foi possível ler o conhecimento de frete deste título.</Faixa> : (
            <dl className="acn-fcad-dados">
              <div><dt>De → para</dt><dd>{t.cte.origem || '—'} → {t.cte.destino || '—'}</dd></div>
              <div><dt>Remetente</dt><dd>{t.cte.remetente || '—'}</dd></div>
              <div><dt>Destinatário</dt><dd>{t.cte.destinatario || '—'}</dd></div>
              <div><dt>Notas transportadas</dt><dd>{t.cte.notas.length ? t.cte.notas.map(k => `NF ${Number(k.slice(25, 34))}`).join(', ') : '—'}</dd></div>
            </dl>
          )}
          <div className="acn-fraco">O título nasceu sozinho quando o conhecimento de frete pago por nós foi guardado. Se ele for cancelado na Fazenda, o título se cancela sozinho.</div>
        </div>
      )}
      {familia === 'viagem' && (
        <div className="acn-quadro" data-origem-do-titulo="viagem">
          <div className="acn-quadro-titulo">A viagem</div>
          {!t.viagem ? <Faixa tom="atencao">Não foi possível ler a viagem deste título.</Faixa> : (
            <dl className="acn-fcad-dados">
              <div><dt>Viagem</dt><dd><strong>{t.viagem.titulo || '—'}</strong></dd></div>
              <div><dt>Saída</dt><dd>{dataBR(t.viagem.data_saida)}</dd></div>
              <div><dt>Verba liberada</dt><dd>{dinheiro(t.viagem.verba_liberada_valor)}{t.viagem.verba_liberada_por ? ` · por ${t.viagem.verba_liberada_por}` : ''}</dd></div>
            </dl>
          )}
          {t.viagem && <div className="acn-fcad-barra"><Botao pequeno onClick={() => abrirViagemPeloEndereco(t.viagem!.id)}>Abrir a viagem</Botao></div>}
          <div className="acn-fraco">O título acompanha a viagem: mudar a verba depois da liberação o cancela (o Financeiro libera de novo) e a viagem que sai do provisionamento também.</div>
        </div>
      )}

      {irmaos.length > 1 && (
        <div className="acn-quadro" data-irmaos-do-titulo="1">
          <div className="acn-quadro-titulo">{avulsa ? 'As parcelas desta conta' : familia === 'servico' ? 'Os títulos desta nota de serviço' : familia === 'cte' ? 'Os títulos deste conhecimento de frete' : familia === 'viagem' ? 'Os títulos desta verba' : 'Os títulos desta nota'}</div>
          <ul className="acn-cap-irmaos">
            {irmaos.map(o => (
              <li key={o.id} className={o.id === t.id ? 'acn-cap-este' : undefined}>
                <button type="button" className="acn-cap-link" onClick={() => onAbrir(o.id)} disabled={o.id === t.id}>{o.numero}</button>
                <span>{textoDaParcela(o)} · {dataBR(o.vencimento)} · {dinheiro(o.valor)}</span><SeloDoTitulo t={o} hoje={hoje} /><SeloDaEtapa t={o} />
              </li>
            ))}
          </ul>
        </div>
      )}

      {daNota && <div className="acn-quadro" data-pedido-do-titulo="1">
        <div className="acn-quadro-titulo">Pedido de compra</div>
        {!t.pedidos.length
          ? <div className="acn-ajuda">Nenhum pedido ligado a esta nota. A ligação nota × pedido é feita na aba Notas de entrada › Pedidos (ou sozinha, quando a Logística digita o número da nota no recebimento).</div>
          : !conferencia ? <div className="acn-ajuda">Conferindo a nota com o pedido…</div>
            : conferencia.erro ? <Faixa tom="atencao">Não foi possível conferir a nota com o pedido ({conferencia.erro}). Pedido(s): {t.pedidos.map(p => p.numero || '—').join(', ')}.</Faixa>
              : conferencia.linhas.length
                ? conferencia.linhas.map(l => <div key={`${l.pedido_id}-${l.cotacao_id || ''}`} className="acn-fcnf-linha"><div className="acn-fcnf-texto"><strong>{l.numero_pedido || '—'}</strong> · {l.fornecedor} <SeloDaConferencia l={l} /></div></div>)
                : <div className="acn-ajuda">Pedido(s) {t.pedidos.map(p => p.numero || '—').join(', ')}: a conferência não trouxe a linha desta nota.</div>}
        <div className="acn-fraco">Se a nota passar da tolerância do pedido, o pagamento trava até o Admin ou o gerente liberar, com motivo. Dentro da tolerância, a conferência só avisa.</div>
      </div>}

      <div className="acn-quadro">
        <div className="acn-quadro-titulo">Histórico</div>
        {!detalhe ? <div className="acn-ajuda">Lendo o histórico…</div>
          : detalhe.erro ? <Faixa tom="atencao" acao={<Botao pequeno onClick={ler}>Tentar de novo</Botao>}>Não foi possível ler o histórico ({detalhe.erro}).</Faixa>
            : !historico?.length ? <div className="acn-ajuda">Sem registros.</div>
              : <ul className="acn-cap-historico">{[...historico].reverse().map((h, i) => (
                <li key={i}><span className="acn-fraco">{quando(h.em)} · {h.por}</span><span>{h.texto}</span>
                  {h.comprovante && <span><LinkDeArquivo valor={h.comprovante} nome={h.comprovante_nome || 'comprovante'}>{h.comprovante_nome || 'comprovante'}</LinkDeArquivo></span>}</li>
              ))}</ul>}
      </div>
    </div>
  );
  return (
    <>
      {emJanela
        ? <JanelaFis titulo={`Título ${t.numero}`} selos={selos} sub={sub} onClose={onClose} rodape={<Botao onClick={onClose}>Fechar</Botao>}>{corpo}</JanelaFis>
        : <><TituloVn selos={selos} sub={sub}>{t.numero}</TituloVn>{corpo}</>}
      {passo === 'vencimento' && <JanelaDoVencimento t={t} hoje={hoje} currentUser={currentUser} onClose={() => setPasso(null)} onReler={() => { setPasso(null); onMudou('', 'info'); }} onGravou={texto => { setPasso(null); onMudou(texto); }} />}
      {passo === 'dividir' && <JanelaDaDivisao t={t} hoje={hoje} currentUser={currentUser} onClose={() => setPasso(null)} onReler={() => { setPasso(null); onMudou('', 'info'); }} onGravou={texto => { setPasso(null); onMudou(texto); }} />}
      {passo === 'programar' && <JanelaDaProgramacao t={t} hoje={hoje} contas={contas} currentUser={currentUser} onClose={() => setPasso(null)} onReler={() => { setPasso(null); onMudou('', 'info'); }} onGravou={texto => { setPasso(null); onMudou(texto); }} />}
      {passo === 'ja_pago' && <JanelaDosJaPagos titulos={[t]} hoje={hoje} eu={eu} contas={contas} currentUser={currentUser} onClose={() => setPasso(null)} onReler={() => { setPasso(null); onMudou('', 'info'); }} onGravou={texto => { setPasso(null); onMudou(texto); }} />}
      {passo === 'conta' && <JanelaDaConta original={t} hoje={hoje} currentUser={currentUser} onClose={() => setPasso(null)} onReler={() => { setPasso(null); onMudou('', 'info'); }} onGravado={texto => { setPasso(null); onMudou(texto); }} />}
      {passo === 'pagar' && <JanelaDaBaixa t={t} hoje={hoje} contas={contas} currentUser={currentUser} onClose={() => setPasso(null)} onReler={() => { setPasso(null); onMudou('', 'info'); }} onGravou={texto => { setPasso(null); onMudou(texto); }} />}
    </>
  );
}
