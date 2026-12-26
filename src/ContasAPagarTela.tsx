// A aba "Contas a pagar" do Financeiro (P1 e P2, 10/12/2026, plano local MODULO_FISCAL/PLANO_CONTAS_A_PAGAR.md; decisões do Matheus Spinelli no mesmo dia).
// Os títulos nascem sozinhos das notas de entrada (cada parcela do XML; a nota sem parcela gera um título "a confirmar"). Aqui o Financeiro vê o que vence, confirma ou muda o vencimento,
// divide o título da nota sem parcela e cancela ou reabre com motivo (P1). P2: o título anda A pagar → Programado (dia e conta) → Aprovado (alçada, em lote; quem programou não aprova o
// próprio) → Pago (baixa com conta da mesma empresa e comprovante); a nota fora da tolerância do pedido trava até o Admin ou o gerente liberar com motivo; o estorno devolve a "A pagar".
// P3a (mesmo dia): a visão "Previsão dos pedidos" (o que ainda vamos pagar pelos pedidos de compra sem nota; PrevisaoDePagamentoTela.tsx), fora dos números dos títulos.
// P4 (11/12/2026): entram aqui o pedido de pagamento de terceiro aceito pelo Financeiro, o conhecimento de frete pago por nós e a verba de viagem liberada; a janela do título mostra
// de onde ele veio (o pedido e os serviços, o frete, a viagem) e o filtro "Origem" separa cada um. O título abre pelo endereço: #/financeiro/contas-a-pagar?titulo=TP-00001.
// 14/12/2026: "Registrar como já pago": o que foi pago fora do sistema é marcado na lista (ou pela janela do título) e vai direto a Pago, sem programar nem aprovar, até 31/01/2027 (era 31/12/2026).
// 15/12/2026 (pedido do Financeiro): dar baixa em vários títulos de uma vez; o comprovante e a nota do cartão do pagamento de terceiro aparecem no título e o comprovante vem
// preenchido na baixa; a observação do "já pago" é opcional.
// Só o Financeiro com "Ver valores" e o Admin veem (o banco confere tudo de novo). Regras em ContasAPagar.ts, leitura e gravação em ContasAPagarDados.ts.
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  mdiMagnify, mdiRefresh, mdiDownload, mdiCalendarCheck, mdiCallSplit, mdiClose, mdiCancel, mdiUndo, mdiFileDocumentCheckOutline,
  mdiCalendarClock, mdiCheckDecagram, mdiLockOpenVariantOutline, mdiCashCheck, mdiCashRefund, mdiCalendarRemove, mdiCloseCircleOutline, mdiScaleBalance,
  mdiPlus, mdiCalendarSync, mdiPencil, mdiCheckAll, mdiUpload, mdiSitemapOutline,
} from '@mdi/js';
import Icone from './Icone';
import { Botao, Chips, Faixa, Selo, hojeISO, type Tom } from './Interface';
import { lerFechamentos, type Fechamento } from './CentroCustoFechamento';
import { fraseDoMesFechado, mesDoTituloAPagar, noMesFechado, SELO_CHEGOU_DEPOIS, type NoFechamento } from './FechamentoDoFinanceiro';
import { CampoMoeda } from './CampoMoeda';
import { confirmar, pedirTexto } from './Feedback';
import { baixarPlanilha } from './ExportarPlanilha';
import { useFiltroNoEndereco } from './FiltroNoEndereco';
import { LinkDeArquivo } from './ArquivoPrivadoTela';
import { OPCOES_DO_FILTRO_DE_EMPRESA, filtroDeEmpresaValido, passaNoFiltroDeEmpresa, rotuloDaEmpresa, TODAS_AS_EMPRESAS, type FiltroDeEmpresa } from './Empresas';
import { lerConferenciaDosPedidos } from './ComprasConferenciaDados';
import { SeloDaConferencia } from './ComprasConferenciaTela';
import type { LinhaDaConferencia } from './ComprasConferencia';
import { prazoDoTitulo,
  centavos, dataBR, erroDaDivisao, erroDoMotivo, erroDoVencimento, filtrarTitulos, formatarReais, MAXIMO_DE_PARCELAS, MOSTRAR, nomeDaNota, ordenarTitulos,
  parcelasIguais, podeCancelar, podeDividir, podeMexerNoVencimento, podeReabrir, resumoDosTitulos, rotuloDoTipoDaNota, seloDoVencimento, textoDaParcela,
  textoDoCancelamento, vencimentoPedeMotivo, INICIO_DAS_CONTAS, MOTIVO_MINIMO_DE_LETRAS,
  contasDaEmpresa, desprogramarPedeMotivo, diaSugeridoParaProgramar, ehGerenteOuAdmin, erroDaAlcada, erroDaBaixa, erroDaProgramacao, etapaDoTitulo,
  motivoQueNaoAprova, motivoQueNaoPrograma, perfisDoTexto, podeAprovar, podeDesaprovar, podeDesprogramar, podeEstornar, podeLiberar, podePagar, podeProgramar,
  seloDaEtapa, somaDosTitulos, textoDaAlcada, textoDaTrava, valorPagoEmCentavos, MAXIMO_DO_COMPROVANTE_MB,
  ehContaAvulsa, nomeDoDocumento, podeEditarConta, tipoDoDocumento,
  familiaDaOrigem, FILTROS_DA_ORIGEM, filtroDaOrigemValido, motivoQueNaoCancela, type FiltroDaOrigem, type FamiliaDaOrigem,
  atalhoDoJaPagoValendo, diaSugeridoDoJaPago, erroDoRegistro, podeRegistrarPago, valorDaLinhaJaPaga, type LinhaJaPaga,
  comprovanteEscolhido, contaDaBaixaEmLote, erroDaBaixaEmLote, observacaoDoPagoFora, LINHA_DA_BAIXA_VAZIA, MAXIMO_POR_BAIXA, type LinhaDaBaixa,
  type AlcadaLida, type BaixaDigitada, type ContaParaPagar, type EtapaDoTitulo, type FiltroDosTitulos, type Mostrar, type ParcelaDigitada, type PoderNasContas,
  type Soma, type Titulo,
} from './ContasAPagar';
import {
  aprovarTitulos, conferirComAsNotas, gravarAlcada, gravarTitulo, lerAlcadaDoBanco, lerContasParaPagar, lerTitulosDoBanco, pagarEmLote, registrarJaPagos,
  type ItemDaBaixa, type ItemJaPago, type LeituraDosTitulos, type PedidoDoTitulo,
} from './ContasAPagarDados';
import { ArquivosDoPedido, EscolhaDoComprovante, FaixaDosArquivosNaoLidos, comprovanteParaGravar, useArquivosDosPedidos } from './ContasAPagarComprovantes';
import { QuadroDaFaturaNoTitulo, EstaNoCartao } from './CartoesNoTitulo';   // cartões (C2)
import { PrevisaoDosPedidos } from './PrevisaoDePagamentoTela';
import { NotasDeServicoAPagarTela } from './NotasDeServicoTela';
import { resumoDaFila } from './NotasDeServicoAPagar';
import { lerFilaDeServicos, type LeituraDaFila } from './ContasAPagarDados';
import { outrasContasDoServico } from './ContasAPagar';
import { abrirViagemPeloEndereco } from './ViagemNoEndereco';
import { abrirComoLink } from './EnderecoDoNavegador';
import { montarEnderecoDaAba } from './Rotas';
import { JanelaDaConta, JanelaDasContasFixas, QuadroDaConta } from './ContasAPagarAvulsoTela';
import { JanelaDosCentrosPorFornecedor, QuadroDoCentroDoFornecedor } from './CentroDoFornecedorTela';
import { resumoDaPrevisao } from './PrevisaoDePagamento';
import { lerPrevisoesDoBanco, type LeituraDasPrevisoes } from './ContasAPagarDados';
import { JanelaDaCargaDoFocco } from './CargaDoFoccoTela';
import type { UsuarioLogado } from './UsuarioLogado';
import './fiscal.css';
import './contasapagar.css';

const LIMITE_NA_TELA = 300;
const MAXIMO_POR_APROVACAO = 200;   // o mesmo limite do banco (financeiro_titulos_aprovar)
const dinheiro = (v: number | null | undefined) => (v == null ? '—' : v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }));
const somaEmTexto = (s: Soma) => `${s.qtd} · ${formatarReais(s.centavos)}`;
const quando = (iso: string | null) => { if (!iso) return '—'; const d = new Date(iso); return Number.isNaN(d.getTime()) ? iso : d.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }); };
const formatarDoc = (d: string | null) => { const s = String(d || '').replace(/\D/g, ''); return s.length === 14 ? s.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, '$1.$2.$3/$4-$5') : s.length === 11 ? s.replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, '$1.$2.$3-$4') : (d || ''); };
const ROTULO_DA_ETAPA: Record<EtapaDoTitulo, string> = { a_pagar: 'A pagar', programado: 'Programado (a aprovar)', aprovado: 'Aprovado', pago: 'Pago', cancelado: 'Cancelado' };
const ONDE_CADASTRAR_CONTA = 'Financeiro › Conciliação bancária › Contas bancárias';

type ContasLidas = { contas: ContaParaPagar[]; erro: string };

function Janela({ titulo, onClose, larga = false, children, rodape }: { titulo: string; onClose: () => void; larga?: boolean; children?: React.ReactNode; rodape?: React.ReactNode }) {
  return (
    <div className="modal-overlay">
      <div className={'modal-box acn-modal-cadastro ' + (larga ? 'acn-fcad-box' : 'acn-fcad-box-p')} role="dialog" aria-label={titulo}>
        <div className="acn-modal-cab"><span className="modal-title">{titulo}</span><Botao pequeno variante="discreto" icone={mdiClose} aria-label="Fechar" onClick={onClose} /></div>
        <div className="acn-modal-corpo acn-form-cheio">{children}</div>
        {rodape && <div className="acn-modal-rodape">{rodape}</div>}
      </div>
    </div>
  );
}

const SeloDoTitulo = ({ t, hoje }: { t: Titulo; hoje: string }) => { const s = seloDoVencimento(t, hoje); return <Selo familia={s.familia} ponto={false}>{s.texto}</Selo>; };
const SeloDaEtapa = ({ t }: { t: Titulo }) => { const s = seloDaEtapa(t); return s ? <Selo familia={s.familia} ponto={false}>{s.texto}</Selo> : null; };

// ═══ A conta bancária (só as ativas da empresa do título) ═════════════════════════════════
function CampoConta({ id, t, contas, valor, onChange }: { id: string; t: Pick<Titulo, 'empresa'>; contas: ContasLidas | null; valor: string; onChange: (v: string) => void }) {
  const daEmpresa = contas && !contas.erro ? contasDaEmpresa(contas.contas, t.empresa) : [];
  const ids = daEmpresa.map(c => c.id).join('|');
  // a escolha que saiu da lista (conta desativada, outra empresa) volta ao vazio, senão a tela mostraria "Escolha" e guardaria a antiga; com UMA conta só, ela já vem escolhida
  useEffect(() => {
    if (!contas || contas.erro) return;
    if (valor && !daEmpresa.some(c => c.id === valor)) onChange('');
    else if (!valor && daEmpresa.length === 1) onChange(daEmpresa[0].id);
  }, [contas, ids, valor]);   // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <>
      {contas?.erro && <Faixa tom="erro">Não foi possível ler as contas bancárias ({contas.erro}).</Faixa>}
      {contas && !contas.erro && !daEmpresa.length && <Faixa tom="erro">Nenhuma conta bancária ativa da {rotuloDaEmpresa(t.empresa)} cadastrada. Cadastre em {ONDE_CADASTRAR_CONTA}.</Faixa>}
      <div className="acn-fcad-campo"><label className="acn-label" htmlFor={id}>Conta bancária (da {rotuloDaEmpresa(t.empresa)})</label>
        <select id={id} className="acn-input" value={valor} onChange={e => onChange(e.target.value)} disabled={!contas || !!contas.erro || !daEmpresa.length}>
          <option value="">{!contas ? 'Lendo as contas…' : contas.erro ? 'As contas não foram lidas' : daEmpresa.length ? 'Escolha a conta' : 'Nenhuma conta desta empresa'}</option>
          {daEmpresa.map(c => <option key={c.id} value={c.id}>{c.apelido}</option>)}
        </select>
      </div>
    </>
  );
}

// ═══ Confirmar ou mudar o vencimento ═══════════════════════════════════════════════════════
function JanelaDoVencimento({ t, hoje, currentUser, onClose, onGravou, onReler }: { t: Titulo; hoje: string; currentUser: UsuarioLogado; onClose: () => void; onGravou: (texto: string) => void; onReler: () => void }) {
  const [venc, setVenc] = useState(t.vencimento);
  const [motivo, setMotivo] = useState('');
  const [erro, setErro] = useState('');
  const [reler, setReler] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const pede = vencimentoPedeMotivo(t);
  const gravar = async () => {
    if (ocupado) return;
    const e = erroDoVencimento(t, venc, motivo, hoje);
    if (e) { setErro(e); return; }
    setErro(''); setOcupado(true);
    const r = await gravarTitulo(t, { acao: 'vencimento', vencimento: venc, motivo: motivo.trim() }, currentUser);
    setOcupado(false);
    if (!r.ok) { setErro(r.erro); setReler(r.reler); return; }
    onGravou(`${t.numero}: vencimento ${t.vencimento_a_confirmar ? 'confirmado' : 'mudado'} para ${dataBR(venc)}.`);
  };
  return (
    <Janela titulo={`${t.vencimento_a_confirmar ? 'Confirmar' : 'Mudar'} o vencimento — ${t.numero}`} onClose={onClose}
      rodape={<><Botao onClick={onClose}>Voltar</Botao><Botao variante="primario" icone={mdiCalendarCheck} onClick={gravar} disabled={ocupado}>{ocupado ? 'Gravando…' : t.vencimento_a_confirmar ? 'Confirmar o vencimento' : 'Mudar o vencimento'}</Botao></>}>
      <div className="acn-ajuda">{t.credor_nome} · {nomeDoDocumento(t)} · {textoDaParcela(t)} · {dinheiro(t.valor)}</div>
      {t.vencimento_a_confirmar
        ? <div className="acn-ajuda">O dia que está aqui é provisório ({t.origem === 'nota_sem_parcela' ? 'a nota não traz parcelas: é o dia da emissão' : 'o XML não traz o vencimento desta parcela'}). Confira no boleto ou com o fornecedor.</div>
        : <div className="acn-ajuda">Este vencimento {t.ajustado_em ? 'já foi confirmado por uma pessoa' : 'veio escrito na nota'}. Para mudar, diga o motivo: fica no histórico com o dia de antes.</div>}
      {erro && <Faixa tom="erro" acao={reler ? <Botao pequeno onClick={onReler}>Fechar e ler de novo</Botao> : undefined}>{erro}</Faixa>}
      <div className="acn-fcad-grade">
        <div className="acn-fcad-campo"><label className="acn-label" htmlFor="cap-venc">Vencimento</label><input id="cap-venc" className="acn-input" type="date" value={venc} onChange={e => setVenc(e.target.value)} /></div>
        <div className="acn-fcad-campo"><label className="acn-label" htmlFor="cap-motivo">{pede ? `Motivo (obrigatório, ${MOTIVO_MINIMO_DE_LETRAS} letras ou mais)` : 'Observação (opcional)'}</label>
          <input id="cap-motivo" className="acn-input" value={motivo} onChange={e => setMotivo(e.target.value)} placeholder={pede ? 'Ex.: o boleto veio com outro dia' : ''} /></div>
      </div>
    </Janela>
  );
}

// ═══ Dividir o título da nota sem parcela ══════════════════════════════════════════════════
function JanelaDaDivisao({ t, hoje, currentUser, onClose, onGravou, onReler }: { t: Titulo; hoje: string; currentUser: UsuarioLogado; onClose: () => void; onGravou: (texto: string) => void; onReler: () => void }) {
  const total = centavos(t.valor);
  const [qtd, setQtd] = useState('2');
  const [primeiro, setPrimeiro] = useState(t.vencimento < hoje ? hoje : t.vencimento);
  const [intervalo, setIntervalo] = useState('30');
  const [parcelas, setParcelas] = useState<ParcelaDigitada[]>(() => parcelasIguais(total, 2, t.vencimento < hoje ? hoje : t.vencimento, 30));
  const [erro, setErro] = useState('');
  const [reler, setReler] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const montar = () => {
    const n = Number(qtd), d = Number(intervalo);
    if (!Number.isInteger(n) || n < 2 || n > MAXIMO_DE_PARCELAS) { setErro(`Divida em 2 a ${MAXIMO_DE_PARCELAS} parcelas.`); return; }
    if (!Number.isInteger(d) || d < 0 || d > 366) { setErro('O intervalo entre as parcelas é de 0 a 366 dias.'); return; }
    const novas = parcelasIguais(total, n, primeiro, d);
    if (!novas.length) { setErro('Informe o vencimento da primeira parcela.'); return; }
    setErro(''); setParcelas(novas);
  };
  const muda = (i: number, p: Partial<ParcelaDigitada>) => setParcelas(ps => ps.map((x, j) => (j === i ? { ...x, ...p } : x)));
  const soma = parcelas.reduce((s, p) => s + (Number.isFinite(Number(p.valor)) ? Math.round(Number(p.valor) * 100) : 0), 0);
  const gravar = async () => {
    if (ocupado) return;
    const e = erroDaDivisao(total, parcelas, hoje);
    if (e) { setErro(e); return; }
    setErro(''); setOcupado(true);
    const r = await gravarTitulo(t, { acao: 'dividir', parcelas, motivo: '' }, currentUser);
    setOcupado(false);
    if (!r.ok) { setErro(r.erro); setReler(r.reler); return; }
    onGravou(`${t.numero} dividido em ${parcelas.length} parcelas${r.numeros.length ? `: ${r.numeros.join(', ')}` : ''}.`);
  };
  return (
    <Janela titulo={`Dividir em parcelas — ${t.numero}`} onClose={onClose} larga
      rodape={<><Botao onClick={onClose}>Voltar</Botao><Botao variante="primario" icone={mdiCallSplit} onClick={gravar} disabled={ocupado}>{ocupado ? 'Gravando…' : `Dividir em ${parcelas.length} parcelas`}</Botao></>}>
      <div className="acn-ajuda">{t.credor_nome} · {nomeDoDocumento(t)} · valor do título <strong>{dinheiro(t.valor)}</strong>. A nota não traz parcelas: informe como o fornecedor cobra. O título {t.numero} é cancelado e nascem os das parcelas (a soma tem de ser o valor dele).</div>
      {erro && <Faixa tom="erro" acao={reler ? <Botao pequeno onClick={onReler}>Fechar e ler de novo</Botao> : undefined}>{erro}</Faixa>}
      <div className="acn-fcad-grade">
        <div className="acn-fcad-campo"><label className="acn-label" htmlFor="cap-qtd">Quantas parcelas</label><input id="cap-qtd" className="acn-input" inputMode="numeric" value={qtd} onChange={e => setQtd(e.target.value.replace(/\D/g, '').slice(0, 2))} /></div>
        <div className="acn-fcad-campo"><label className="acn-label" htmlFor="cap-prim">Vencimento da primeira</label><input id="cap-prim" className="acn-input" type="date" value={primeiro} onChange={e => setPrimeiro(e.target.value)} /></div>
        <div className="acn-fcad-campo"><label className="acn-label" htmlFor="cap-int">A cada (dias)</label><input id="cap-int" className="acn-input" inputMode="numeric" value={intervalo} onChange={e => setIntervalo(e.target.value.replace(/\D/g, '').slice(0, 3))} /></div>
        <div className="acn-fcad-campo acn-cap-montar"><Botao onClick={montar}>Montar parcelas iguais</Botao></div>
      </div>
      <div className="acn-rolagem">
        <table className="acn-tabela acn-densa acn-tab-livre acn-cap-parcelas">
          <thead><tr><th>Parcela</th><th>Vencimento</th><th className="acn-dir">Valor</th></tr></thead>
          <tbody>
            {parcelas.map((p, i) => (
              <tr key={i}>
                <td>{i + 1} de {parcelas.length}</td>
                <td><input className="acn-input" type="date" aria-label={`Vencimento da parcela ${i + 1}`} value={p.vencimento} onChange={e => muda(i, { vencimento: e.target.value })} /></td>
                <td className="acn-dir"><CampoMoeda className="acn-input acn-cap-valor" aria-label={`Valor da parcela ${i + 1}`} value={p.valor} onChange={(v: string) => muda(i, { valor: v })} /></td>
              </tr>
            ))}
          </tbody>
          <tfoot><tr><td colSpan={2}>Soma das parcelas</td><td className={'acn-dir acn-num' + (soma !== total ? ' acn-txt-erro' : '')} data-soma-das-parcelas="1">{formatarReais(soma)}{soma !== total ? ` (${soma < total ? 'faltam' : 'sobram'} ${formatarReais(Math.abs(total - soma))})` : ''}</td></tr></tfoot>
        </table>
      </div>
    </Janela>
  );
}

// ═══ Programar o pagamento (o dia e a conta) ═══════════════════════════════════════════════
function JanelaDaProgramacao({ t, hoje, contas, currentUser, onClose, onGravou, onReler }: {
  t: Titulo; hoje: string; contas: ContasLidas | null; currentUser: UsuarioLogado; onClose: () => void; onGravou: (texto: string) => void; onReler: () => void;
}) {
  const [dia, setDia] = useState(t.programado_para && t.programado_para >= hoje ? t.programado_para : diaSugeridoParaProgramar(t, hoje));
  const [conta, setConta] = useState(t.programado_conta_id || '');
  const [erro, setErro] = useState('');
  const [reler, setReler] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const gravar = async () => {
    if (ocupado) return;
    const e = erroDaProgramacao(t, dia, conta, contas?.contas ?? [], hoje);
    if (e) { setErro(e); return; }
    setErro(''); setReler(false); setOcupado(true);
    const r = await gravarTitulo(t, { acao: 'programar', programado_para: dia, conta_id: conta }, currentUser);
    setOcupado(false);
    if (!r.ok) { setErro(r.erro); setReler(r.reler); return; }
    const apelido = contas?.contas.find(c => c.id === conta)?.apelido || 'conta escolhida';
    onGravou(`${t.numero}: pagamento programado para ${dataBR(dia)} (${apelido}). Falta a aprovação.`);
  };
  return (
    <Janela titulo={`${t.programado_para ? 'Mudar a programação' : 'Programar o pagamento'} — ${t.numero}`} onClose={onClose}
      rodape={<><Botao onClick={onClose}>Voltar</Botao><Botao variante="primario" icone={mdiCalendarClock} onClick={gravar} disabled={ocupado}>{ocupado ? 'Gravando…' : 'Programar'}</Botao></>}>
      <div className="acn-ajuda">{t.credor_nome} · {nomeDoDocumento(t)} · {textoDaParcela(t)} · <strong>{dinheiro(t.valor)}</strong> · vence {dataBR(t.vencimento)}</div>
      <div className="acn-ajuda">Escolha o dia em que o pagamento vai sair e a conta de onde sai o dinheiro (da mesma empresa do título). Depois disso o título vai para a <strong>aprovação</strong>: quem programou não aprova o próprio.</div>
      {t.travado && <Faixa tom="erro">O pagamento está travado: {textoDaTrava(t)}. Dá para programar, mas só se aprova e paga depois de o Admin ou o gerente liberar.</Faixa>}
      {erro && <Faixa tom="erro" acao={reler ? <Botao pequeno onClick={onReler}>Fechar e ler de novo</Botao> : undefined}>{erro}</Faixa>}
      <div className="acn-fcad-grade">
        <div className="acn-fcad-campo"><label className="acn-label" htmlFor="cap-prog-dia">Dia do pagamento</label><input id="cap-prog-dia" className="acn-input" type="date" min={hoje} value={dia} onChange={e => setDia(e.target.value)} /></div>
        <CampoConta id="cap-prog-conta" t={t} contas={contas} valor={conta} onChange={setConta} />
      </div>
    </Janela>
  );
}

// ═══ Dar baixa (o pagamento foi feito) ══════════════════════════════════════════════════════
function JanelaDaBaixa({ t, hoje, contas, currentUser, onClose, onGravou, onReler }: {
  t: Titulo; hoje: string; contas: ContasLidas | null; currentUser: UsuarioLogado; onClose: () => void; onGravou: (texto: string) => void; onReler: () => void;
}) {
  const [b, setB] = useState<BaixaDigitada>({ pago_em: hoje, conta_id: t.programado_conta_id || '', juros: '', multa: '', desconto: '' });
  const [arquivo, setArquivo] = useState<File | null>(null);
  // o comprovante que já está no cartão do pagamento de terceiro vem escolhido
  const arquivos = useArquivosDosPedidos([t]);
  const opcoes = arquivos.comprovantesDe(t);
  const [escolha, setEscolha] = useState<string | undefined>(undefined);
  const doCartao = comprovanteEscolhido(opcoes, escolha);
  // o que já subiu é reaproveitado se o banco recusar e a pessoa tentar de novo (o arquivo não sobe duas vezes)
  const enviados = useRef(new Map<string, string>());
  const [erro, setErro] = useState('');
  const [reler, setReler] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const muda = (p: Partial<BaixaDigitada>) => setB(x => ({ ...x, ...p }));
  const pagoC = valorPagoEmCentavos(t, b);
  const temAcerto = pagoC != null && pagoC !== centavos(t.valor);
  const gravar = async () => {
    if (ocupado || arquivos.lendo) return;
    const e = erroDaBaixa(t, b, contas?.contas ?? [], doCartao ? null : arquivo, hoje, !!doCartao);
    if (e || pagoC == null) { setErro(e || 'Confira os campos.'); return; }
    setErro(''); setReler(false); setOcupado(true);
    const comp = await comprovanteParaGravar(enviados.current, t, doCartao, doCartao ? null : arquivo);
    if (!comp.enviado) { setOcupado(false); setErro(comp.erro || 'Anexe o comprovante do pagamento.'); return; }
    const r = await gravarTitulo(t, {
      acao: 'pagar', pago_em: b.pago_em, conta_id: b.conta_id, juros: b.juros, multa: b.multa, desconto: b.desconto,
      valor_pago: (pagoC / 100).toFixed(2), comprovante: comp.enviado.valor, comprovante_nome: comp.enviado.nome,
    }, currentUser);
    setOcupado(false);
    if (!r.ok) { setErro(r.erro); setReler(r.reler); return; }
    onGravou(`${t.numero} pago em ${dataBR(b.pago_em)} (${formatarReais(pagoC)}).${r.comprasPagas.length ? ` O pagamento da compra ${r.comprasPagas.join(', ')} passou a pago.` : ''}`);
  };
  return (
    <Janela titulo={`Dar baixa — ${t.numero}`} onClose={onClose}
      rodape={<><Botao onClick={onClose}>Voltar</Botao><Botao variante="primario" icone={mdiCashCheck} onClick={gravar} disabled={ocupado || arquivos.lendo}>{ocupado ? 'Gravando…' : arquivos.lendo ? 'Lendo os arquivos…' : 'Dar baixa'}</Botao></>}>
      <div className="acn-ajuda">{t.credor_nome} · {nomeDoDocumento(t)} · {textoDaParcela(t)} · <strong>{dinheiro(t.valor)}</strong> · programado para {dataBR(t.programado_para)}{t.programado_conta ? ` (${t.programado_conta})` : ''}</div>
      <div className="acn-ajuda">Registre o pagamento já feito no banco. A conta tem de ser da {rotuloDaEmpresa(t.empresa)} e o <strong>comprovante é obrigatório</strong> (PDF ou imagem, até {MAXIMO_DO_COMPROVANTE_MB} MB); o que foi anexado no pagamento de terceiro já vem escolhido. Pagamento em parte não existe: o valor pago é o do título, mais juros e multa, menos o desconto.</div>
      {erro && <Faixa tom="erro" acao={reler ? <Botao pequeno onClick={onReler}>Fechar e ler de novo</Botao> : undefined}>{erro}</Faixa>}
      <FaixaDosArquivosNaoLidos arquivos={arquivos} />
      <div className="acn-fcad-grade">
        <div className="acn-fcad-campo"><label className="acn-label" htmlFor="cap-pago-em">Pago em</label><input id="cap-pago-em" className="acn-input" type="date" max={hoje} value={b.pago_em} onChange={e => muda({ pago_em: e.target.value })} /></div>
        <CampoConta id="cap-pago-conta" t={t} contas={contas} valor={b.conta_id} onChange={v => muda({ conta_id: v })} />
        <div className="acn-fcad-campo"><label className="acn-label" htmlFor="cap-juros">Juros (opcional)</label><CampoMoeda id="cap-juros" className="acn-input acn-cap-valor" value={b.juros} onChange={(v: string) => muda({ juros: v })} /></div>
        <div className="acn-fcad-campo"><label className="acn-label" htmlFor="cap-multa">Multa (opcional)</label><CampoMoeda id="cap-multa" className="acn-input acn-cap-valor" value={b.multa} onChange={(v: string) => muda({ multa: v })} /></div>
        <div className="acn-fcad-campo"><label className="acn-label" htmlFor="cap-desconto">Desconto (opcional)</label><CampoMoeda id="cap-desconto" className="acn-input acn-cap-valor" value={b.desconto} onChange={(v: string) => muda({ desconto: v })} /></div>
        {opcoes.length > 0 && <EscolhaDoComprovante id="cap-comp-cartao" opcoes={opcoes} escolhido={doCartao} onChange={setEscolha} rotuloDoOutro="Outro arquivo (anexar agora)" />}
        {!doCartao && !arquivos.lendo && <div className="acn-fcad-campo"><label className="acn-label" htmlFor="cap-comp">Comprovante (obrigatório)</label>
          <input id="cap-comp" className="acn-input" type="file" accept="application/pdf,image/png,image/jpeg,image/webp" onChange={e => setArquivo(e.target.files?.[0] ?? null)} /></div>}
      </div>
      <div className="acn-cap-valor-pago" data-valor-pago="1">
        Valor pago: <strong className={pagoC == null || pagoC <= 0 ? 'acn-txt-erro' : undefined}>{pagoC == null ? 'confira juros, multa e desconto' : formatarReais(pagoC)}</strong>
        {temAcerto && <span className="acn-fraco"> (título {dinheiro(t.valor)}{b.juros ? ` + juros ${formatarReais(centavos(Number(b.juros) || 0))}` : ''}{b.multa ? ` + multa ${formatarReais(centavos(Number(b.multa) || 0))}` : ''}{b.desconto ? ` − desconto ${formatarReais(centavos(Number(b.desconto) || 0))}` : ''})</span>}
      </div>
    </Janela>
  );
}

// ═══ Dar baixa em vários títulos de uma vez (15/12/2026) ═══════════════════════════════════
function JanelaDaBaixaEmLote({ titulos, hoje, contas, currentUser, onClose, onGravou, onReler }: {
  titulos: Titulo[]; hoje: string; contas: ContasLidas | null; currentUser: UsuarioLogado; onClose: () => void; onGravou: (texto: string) => void; onReler: () => void;
}) {
  const [pagoEm, setPagoEm] = useState(hoje);
  const [linhas, setLinhas] = useState<Record<string, LinhaDaBaixa>>({});
  const [fora, setFora] = useState<string[]>([]);
  const [contaPorEmpresa, setContaPorEmpresa] = useState<Record<string, string>>(() => Object.fromEntries(titulos.map(t => [t.empresa, contaDaBaixaEmLote(titulos, t.empresa)])));
  const [arquivo, setArquivo] = useState<File | null>(null);
  const arquivos = useArquivosDosPedidos(titulos);
  const [escolhas, setEscolhas] = useState<Record<string, string>>({});
  const enviados = useRef(new Map<string, string>());
  const [erro, setErro] = useState('');
  const [reler, setReler] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const lista = titulos.filter(t => !fora.includes(t.id));
  const empresas = [...new Set(lista.map(t => t.empresa))].sort();
  const linha = (id: string) => linhas[id] ?? LINHA_DA_BAIXA_VAZIA;
  const muda = (id: string, p: Partial<LinhaDaBaixa>) => setLinhas(x => ({ ...x, [id]: { ...(x[id] ?? LINHA_DA_BAIXA_VAZIA), ...p } }));
  const doCartao = (t: Titulo) => comprovanteEscolhido(arquivos.comprovantesDe(t), escolhas[t.id]);
  const pedeArquivo = !arquivos.lendo && lista.some(t => !doCartao(t));
  const totalC = lista.reduce((s, t) => s + (valorPagoEmCentavos(t, linha(t.id)) ?? 0), 0);
  const gravar = async () => {
    if (ocupado || arquivos.lendo) return;
    const comCartao = Object.fromEntries(lista.map(t => [t.id, !!doCartao(t)]));
    const e = erroDaBaixaEmLote({ titulos: lista, linhas, pago_em: pagoEm, contaPorEmpresa, comCartao, arquivo }, contas?.contas ?? [], hoje);
    if (e) { setErro(e); return; }
    if (!(await confirmar(`Dar baixa em ${lista.length} título(s), ${formatarReais(totalC)}, pagos em ${dataBR(pagoEm)}? O banco paga todos ou nenhum.`))) return;
    setErro(''); setReler(false); setOcupado(true);
    const itens: ItemDaBaixa[] = [];
    for (const t of lista) {
      const c = doCartao(t);
      const comp = await comprovanteParaGravar(enviados.current, t, c, c ? null : arquivo);
      if (!comp.enviado) { setOcupado(false); setErro(`${t.numero}: ${comp.erro || 'Anexe o comprovante do pagamento.'} Nenhum título recebeu baixa.`); return; }
      itens.push({ titulo: t, conta_id: contaPorEmpresa[t.empresa], pago_em: pagoEm, ...linha(t.id), valor_pago: ((valorPagoEmCentavos(t, linha(t.id)) ?? 0) / 100).toFixed(2), comprovante: comp.enviado });
    }
    const r = await pagarEmLote(itens, currentUser);
    setOcupado(false);
    if (!r.ok) { setErro(r.erro); setReler(r.reler); return; }
    onGravou(`${r.pagos} título(s) pago(s) em ${dataBR(pagoEm)} (${formatarReais(totalC)}).${r.comprasPagas.length ? ` O pagamento da compra ${r.comprasPagas.join(', ')} passou a pago.` : ''}`);
  };
  return (
    <Janela titulo="Dar baixa em vários títulos" onClose={onClose} larga
      rodape={<><Botao onClick={onClose}>Voltar</Botao><Botao variante="primario" icone={mdiCashCheck} onClick={gravar} disabled={ocupado || arquivos.lendo || !lista.length}>{ocupado ? 'Gravando…' : arquivos.lendo ? 'Lendo os arquivos…' : `Dar baixa em ${lista.length} título(s)`}</Botao></>}>
      <div className="acn-ajuda">Registre o pagamento já feito no banco. Vale o mesmo dia para todos, a conta é a da empresa de cada um e o <strong>comprovante é obrigatório</strong> (PDF ou imagem, até {MAXIMO_DO_COMPROVANTE_MB} MB): um arquivo pode valer para vários, e o que já está no pagamento de terceiro vem escolhido. O banco dá baixa em todos ou em nenhum.</div>
      {erro && <Faixa tom="erro" acao={reler ? <Botao pequeno onClick={onReler}>Fechar e ler de novo</Botao> : undefined}>{erro}</Faixa>}
      <FaixaDosArquivosNaoLidos arquivos={arquivos} />
      <div className="acn-fcad-grade">
        <div className="acn-fcad-campo"><label className="acn-label" htmlFor="cap-lote-dia">Pago em (vale para todos)</label><input id="cap-lote-dia" className="acn-input" type="date" max={hoje} value={pagoEm} onChange={e => setPagoEm(e.target.value)} /></div>
        {empresas.map(emp => <CampoConta key={emp} id={`cap-lote-conta-${emp}`} t={{ empresa: emp }} contas={contas} valor={contaPorEmpresa[emp] ?? ''} onChange={v => setContaPorEmpresa(x => ({ ...x, [emp]: v }))} />)}
      </div>
      <ul className="acn-cap-japagos" data-lista-da-baixa="1">
        {lista.map(t => {
          const l = linha(t.id);
          const v = valorPagoEmCentavos(t, l);
          const opcoes = arquivos.comprovantesDe(t);
          return (
            <li key={t.id} data-baixa={t.numero}>
              <div className="acn-cap-japago-cab">
                <span><strong>{t.numero}</strong> · {t.credor_nome}<span className="acn-fraco"> · vence {dataBR(t.vencimento)} · {dinheiro(t.valor)}</span></span>
                {titulos.length > 1 && <Botao pequeno variante="discreto" icone={mdiClose} aria-label={`Tirar ${t.numero} da lista`} onClick={() => setFora(f => [...f, t.id])} />}
              </div>
              <div className="acn-cap-japago-campos">
                <div className="acn-fcad-campo"><label className="acn-label" htmlFor={`cap-lote-juros-${t.id}`}>Juros</label><CampoMoeda id={`cap-lote-juros-${t.id}`} className="acn-input acn-cap-valor" value={l.juros} onChange={(x: string) => muda(t.id, { juros: x })} /></div>
                <div className="acn-fcad-campo"><label className="acn-label" htmlFor={`cap-lote-multa-${t.id}`}>Multa</label><CampoMoeda id={`cap-lote-multa-${t.id}`} className="acn-input acn-cap-valor" value={l.multa} onChange={(x: string) => muda(t.id, { multa: x })} /></div>
                <div className="acn-fcad-campo"><label className="acn-label" htmlFor={`cap-lote-desc-${t.id}`}>Desconto</label><CampoMoeda id={`cap-lote-desc-${t.id}`} className="acn-input acn-cap-valor" value={l.desconto} onChange={(x: string) => muda(t.id, { desconto: x })} /></div>
                <div className="acn-fcad-campo"><span className="acn-label">Valor pago</span><strong className={v == null || v <= 0 ? 'acn-txt-erro' : undefined}>{v == null ? 'confira' : formatarReais(v)}</strong></div>
              </div>
              {opcoes.length > 0 && <EscolhaDoComprovante id={`cap-lote-comp-${t.id}`} opcoes={opcoes} escolhido={doCartao(t)} onChange={x => setEscolhas(m => ({ ...m, [t.id]: x }))} rotuloDoOutro="O arquivo escolhido abaixo" />}
            </li>
          );
        })}
      </ul>
      <div className="acn-cap-valor-pago" data-total-da-baixa="1">{lista.length} título(s) · total pago <strong>{formatarReais(totalC)}</strong></div>
      {pedeArquivo && <div className="acn-fcad-campo"><label className="acn-label" htmlFor="cap-lote-arquivo">Comprovante (vale para os que não usam o do pagamento de terceiro)</label>
        <input id="cap-lote-arquivo" className="acn-input" type="file" accept="application/pdf,image/png,image/jpeg,image/webp" onChange={e => setArquivo(e.target.files?.[0] ?? null)} /></div>}
    </Janela>
  );
}

// ═══ Registrar como já pago fora do sistema (um ou vários) ════════════════════════════════
function JanelaDosJaPagos({ titulos, hoje, eu, contas, currentUser, onClose, onGravou, onReler }: {
  titulos: Titulo[]; hoje: string; eu: PoderNasContas | null; contas: ContasLidas | null; currentUser: UsuarioLogado; onClose: () => void; onGravou: (texto: string) => void; onReler: () => void;
}) {
  const [linhas, setLinhas] = useState<Record<string, LinhaJaPaga>>(() => Object.fromEntries(titulos.map(t => [t.id, { pago_em: diaSugeridoDoJaPago(t, hoje), juros: '', desconto: '' }])));
  const [fora, setFora] = useState<string[]>([]);
  const [contaPorEmpresa, setContaPorEmpresa] = useState<Record<string, string>>({});
  const [motivo, setMotivo] = useState('');
  const [arquivo, setArquivo] = useState<File | null>(null);
  const arquivos = useArquivosDosPedidos(titulos);
  const [escolhas, setEscolhas] = useState<Record<string, string>>({});
  // o que já subiu é reaproveitado se o banco recusar e a pessoa tentar de novo
  const enviados = useRef(new Map<string, string>());
  const [erro, setErro] = useState('');
  const [reler, setReler] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const lista = titulos.filter(t => !fora.includes(t.id));
  const empresas = [...new Set(lista.map(t => t.empresa))].sort();
  const muda = (id: string, p: Partial<LinhaJaPaga>) => setLinhas(x => ({ ...x, [id]: { ...x[id], ...p } }));
  const doCartao = (t: Titulo) => comprovanteEscolhido(arquivos.comprovantesDe(t), escolhas[t.id]);
  const pedeArquivo = !arquivos.lendo && lista.some(t => !doCartao(t));
  const totalC = lista.reduce((s, t) => s + (valorDaLinhaJaPaga(t, linhas[t.id] ?? { juros: '', desconto: '' }) ?? 0), 0);
  const gravar = async () => {
    if (ocupado || arquivos.lendo) return;
    const doLote = pedeArquivo ? arquivo : null;
    const e = erroDoRegistro({ titulos: lista, linhas, contaPorEmpresa, motivo, arquivo: doLote }, contas?.contas ?? [], eu, hoje);
    if (e) { setErro(e); return; }
    if (!(await confirmar(`Registrar ${lista.length} título(s) como já pagos (${formatarReais(totalC)})? Eles vão direto para Pago, sem aprovação. Dá para estornar depois, um por um.`))) return;
    setErro(''); setReler(false); setOcupado(true);
    const lote = await comprovanteParaGravar(enviados.current, null, null, doLote);
    if (lote.erro) { setOcupado(false); setErro(lote.erro); return; }
    const itens: ItemJaPago[] = [];
    for (const t of lista) {
      const proprio = await comprovanteParaGravar(enviados.current, null, doCartao(t), null);
      if (proprio.erro) { setOcupado(false); setErro(`${t.numero}: ${proprio.erro} Nenhum título foi registrado.`); return; }
      itens.push({
        titulo: t, conta_id: contaPorEmpresa[t.empresa], pago_em: linhas[t.id].pago_em, juros: linhas[t.id].juros, desconto: linhas[t.id].desconto,
        valor_pago: ((valorDaLinhaJaPaga(t, linhas[t.id]) ?? 0) / 100).toFixed(2), comprovante: proprio.enviado,
      });
    }
    const r = await registrarJaPagos(itens, motivo.trim(), lote.enviado, currentUser);
    setOcupado(false);
    if (!r.ok) { setErro(`Nenhum título foi registrado: ${r.erro}`); setReler(r.reler); return; }
    onGravou(`${r.registrados} título(s) registrado(s) como já pago(s) (${formatarReais(totalC)}).${r.comprasPagas.length ? ` O pagamento da compra ${r.comprasPagas.join(', ')} passou a pago.` : ''}`);
  };
  return (
    <Janela titulo="Registrar como já pago" onClose={onClose} larga
      rodape={<><Botao onClick={onClose}>Voltar</Botao><Botao variante="primario" icone={mdiCheckAll} onClick={gravar} disabled={ocupado || arquivos.lendo || !lista.length}>{ocupado ? 'Gravando…' : arquivos.lendo ? 'Lendo os arquivos…' : `Registrar ${lista.length} como pago(s)`}</Botao></>}>
      <div className="acn-ajuda">Só para o que <strong>já foi pago fora do sistema</strong>. Os títulos vão direto para Pago, sem programar nem aprovar, marcados como <strong>pago fora do sistema</strong>. Vale até {dataBR(eu?.pagos_fora_ate)}. O que ainda vai ser pago segue o caminho normal.</div>
      {erro && <Faixa tom="erro" acao={reler ? <Botao pequeno onClick={onReler}>Fechar e ler de novo</Botao> : undefined}>{erro}</Faixa>}
      <FaixaDosArquivosNaoLidos arquivos={arquivos} />
      {empresas.map(emp => <CampoConta key={emp} id={`cap-ja-conta-${emp}`} t={{ empresa: emp }} contas={contas} valor={contaPorEmpresa[emp] ?? ''} onChange={v => setContaPorEmpresa(x => ({ ...x, [emp]: v }))} />)}
      <ul className="acn-cap-japagos" data-lista-dos-ja-pagos="1">
        {lista.map(t => {
          const l = linhas[t.id];
          const v = valorDaLinhaJaPaga(t, l);
          const opcoes = arquivos.comprovantesDe(t);
          return (
            <li key={t.id} data-ja-pago={t.numero}>
              <div className="acn-cap-japago-cab">
                <span><strong>{t.numero}</strong> · {t.credor_nome}<span className="acn-fraco"> · {t.vencimento < hoje ? 'venceu' : 'vence'} em {dataBR(t.vencimento)} · {dinheiro(t.valor)}</span></span>
                {titulos.length > 1 && <Botao pequeno variante="discreto" icone={mdiClose} aria-label={`Tirar ${t.numero} da lista`} onClick={() => setFora(f => [...f, t.id])} />}
              </div>
              <div className="acn-cap-japago-campos">
                <div className="acn-fcad-campo"><label className="acn-label" htmlFor={`cap-ja-dia-${t.id}`}>Pago em</label><input id={`cap-ja-dia-${t.id}`} className="acn-input" type="date" max={hoje} value={l.pago_em} onChange={e => muda(t.id, { pago_em: e.target.value })} /></div>
                <div className="acn-fcad-campo"><label className="acn-label" htmlFor={`cap-ja-juros-${t.id}`}>Juros e multa</label><CampoMoeda id={`cap-ja-juros-${t.id}`} className="acn-input acn-cap-valor" value={l.juros} onChange={(x: string) => muda(t.id, { juros: x })} /></div>
                <div className="acn-fcad-campo"><label className="acn-label" htmlFor={`cap-ja-desc-${t.id}`}>Desconto</label><CampoMoeda id={`cap-ja-desc-${t.id}`} className="acn-input acn-cap-valor" value={l.desconto} onChange={(x: string) => muda(t.id, { desconto: x })} /></div>
                <div className="acn-fcad-campo"><span className="acn-label">Valor pago</span><strong className={v == null || v <= 0 ? 'acn-txt-erro' : undefined}>{v == null ? 'confira' : formatarReais(v)}</strong></div>
              </div>
              {opcoes.length > 0 && <EscolhaDoComprovante id={`cap-ja-comp-${t.id}`} opcoes={opcoes} escolhido={doCartao(t)} onChange={x => setEscolhas(m => ({ ...m, [t.id]: x }))} rotuloDoOutro="O arquivo escolhido abaixo (ou nenhum)" />}
            </li>
          );
        })}
      </ul>
      <div className="acn-cap-valor-pago" data-total-dos-ja-pagos="1">{lista.length} título(s) · total pago <strong>{formatarReais(totalC)}</strong></div>
      <div className="acn-fcad-campo"><label className="acn-label" htmlFor="cap-ja-motivo">Observação (opcional, vale para todos)</label>
        <input id="cap-ja-motivo" className="acn-input" type="text" value={motivo} onChange={e => setMotivo(e.target.value)} placeholder="Só se houver alguma ressalva" /></div>
      {pedeArquivo && <div className="acn-fcad-campo"><label className="acn-label" htmlFor="cap-ja-comp">Comprovante (opcional, um para todos)</label>
        <input id="cap-ja-comp" className="acn-input" type="file" accept="application/pdf,image/png,image/jpeg,image/webp" onChange={e => setArquivo(e.target.files?.[0] ?? null)} /></div>}
    </Janela>
  );
}

// ═══ A alçada da aprovação (todos leem; só o Admin muda, com motivo) ═══════════════════════
function JanelaDaAlcada({ currentUser, onClose, onMudou }: { currentUser: UsuarioLogado; onClose: () => void; onMudou: (texto: string) => void }) {
  const [lida, setLida] = useState<{ alcada: AlcadaLida | null; erro: string } | null>(null);
  const [form, setForm] = useState<{ valor: string; perfis: string; motivo: string } | null>(null);
  const [erro, setErro] = useState('');
  const [reler, setReler] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const ler = useCallback(async () => { setLida(null); setForm(null); setErro(''); setReler(false); setLida(await lerAlcadaDoBanco()); }, []);
  useEffect(() => { void ler(); }, [ler]);
  const atual = lida?.alcada?.historico[0] ?? null;
  useEffect(() => {
    if (lida?.alcada && !form) setForm({ valor: atual ? String(atual.valor_limite) : '', perfis: atual ? atual.perfis.join(', ') : '', motivo: '' });
  }, [lida, form, atual]);
  const gravar = async () => {
    if (ocupado || !form) return;
    const e = erroDaAlcada(form.valor, form.perfis, form.motivo);
    if (e) { setErro(e); return; }
    setErro(''); setReler(false); setOcupado(true);
    const r = await gravarAlcada({ valor_limite: form.valor, perfis: perfisDoTexto(form.perfis), motivo: form.motivo.trim(), ultimo_id: atual?.id ?? null }, currentUser);
    setOcupado(false);
    if (!r.ok) { setErro(r.erro); setReler(r.reler); return; }
    onMudou(`Alçada mudada: até ${formatarReais(centavos(Number(form.valor)))} aprova ${perfisDoTexto(form.perfis).join(', ')}.`);
  };
  const podeMudar = !!lida?.alcada?.pode_mudar;
  return (
    <Janela titulo="Alçada da aprovação dos pagamentos" onClose={onClose} larga
      rodape={<><Botao onClick={onClose}>Fechar</Botao>{podeMudar && <Botao variante="primario" icone={mdiScaleBalance} onClick={gravar} disabled={ocupado || !form}>{ocupado ? 'Gravando…' : 'Mudar a alçada'}</Botao>}</>}>
      <div className="acn-ajuda">Até o valor da alçada, por título, aprovam os perfis escolhidos (com a aba Financeiro e "Ver valores"); acima dele, só o Admin. O Admin aprova qualquer valor. Quem programou um título não aprova o próprio. Só o Admin muda a alçada, e cada mudança fica no histórico abaixo.</div>
      {!lida ? <div className="acn-ajuda">Lendo a alçada…</div>
        : lida.erro ? <Faixa tom="erro" acao={<Botao pequeno onClick={ler}>Tentar de novo</Botao>}>Não foi possível ler a alçada ({lida.erro}).</Faixa>
          : (
            <>
              {atual ? <div className="acn-cap-alcada-atual" data-alcada-atual="1">Hoje: até <strong>{formatarReais(centavos(atual.valor_limite))}</strong> aprova <strong>{atual.perfis.join(', ')}</strong>; acima, só o Admin.</div>
                : <Faixa tom="erro">Não há alçada definida: só o Admin aprova.</Faixa>}
              {erro && <Faixa tom="erro" acao={reler ? <Botao pequeno onClick={ler}>Ler de novo</Botao> : undefined}>{erro}</Faixa>}
              {podeMudar && form && (
                <div className="acn-fcad-grade">
                  <div className="acn-fcad-campo"><label className="acn-label" htmlFor="cap-alc-valor">Até (por título)</label><CampoMoeda id="cap-alc-valor" className="acn-input acn-cap-valor" value={form.valor} onChange={(v: string) => setForm(f => (f ? { ...f, valor: v } : f))} /></div>
                  <div className="acn-fcad-campo"><label className="acn-label" htmlFor="cap-alc-perfis">Perfis que aprovam (separados por vírgula, como no cadastro de usuários)</label><input id="cap-alc-perfis" className="acn-input" value={form.perfis} onChange={e => setForm(f => (f ? { ...f, perfis: e.target.value } : f))} /></div>
                  <div className="acn-fcad-campo"><label className="acn-label" htmlFor="cap-alc-motivo">Motivo da mudança ({MOTIVO_MINIMO_DE_LETRAS} letras ou mais)</label><input id="cap-alc-motivo" className="acn-input" value={form.motivo} onChange={e => setForm(f => (f ? { ...f, motivo: e.target.value } : f))} /></div>
                </div>
              )}
              <div className="acn-quadro">
                <div className="acn-quadro-titulo">Histórico da alçada</div>
                {!lida.alcada?.historico.length ? <div className="acn-ajuda">Sem registros.</div>
                  : <ul className="acn-cap-historico" data-historico-da-alcada="1">{lida.alcada.historico.map(h => (
                    <li key={h.id}><span className="acn-fraco">{quando(h.definida_em)} · {h.definida_por || '—'}</span><span>Até {formatarReais(centavos(h.valor_limite))} aprova {h.perfis.join(', ')}. Motivo: {h.motivo}</span></li>
                  ))}</ul>}
              </div>
            </>
          )}
    </Janela>
  );
}

// ═══ A janela do título ═══════════════════════════════════════════════════════════════════
type AcaoComMotivo = 'cancelar' | 'reabrir' | 'desprogramar' | 'desaprovar' | 'liberar' | 'estornar';
function JanelaDoTitulo({ titulo, repetidas, irmaos, noFechado, hoje, eu, contas, currentUser, onClose, onMudou, onCentroMarcado, onAbrir, baixarJuntos, registrarJuntos, onVarios }: {
  titulo: Titulo; noFechado: NoFechamento | null; onCentroMarcado: () => void; repetidas: Titulo[]; irmaos: Titulo[]; hoje: string; eu: PoderNasContas | null; contas: ContasLidas | null; currentUser: UsuarioLogado;
  onClose: () => void; onMudou: (texto: string, tom?: Tom) => void; onAbrir: (id: string) => void;
  /** Os marcados na lista, quando este é um deles (o botão da janela leva todos). */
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

  const ler = useCallback(async () => {
    setDetalhe(null);
    setDetalhe(await lerTitulosDoBanco([titulo.id]));
  }, [titulo.id]);
  useEffect(() => { void ler(); }, [ler]);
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
  return (
    <>
      <Janela titulo={`Título ${t.numero}`} onClose={onClose} larga rodape={<Botao onClick={onClose}>Fechar</Botao>}>
        {erro && <Faixa tom="erro" acao={reler ? <Botao pequeno onClick={() => onMudou('', 'info')}>Fechar e ler de novo</Botao> : undefined}>{erro}</Faixa>}
        {t.situacao === 'cancelado' && <Faixa tom="erro">{textoDoCancelamento(t)}</Faixa>}
        {noFechado && <Faixa tom={noFechado.chegouDepois && t.situacao !== 'cancelado' ? 'erro' : 'info'}>{fraseDoMesFechado(noFechado, 'pagar')}</Faixa>}
        {repetidas.length > 0 && <Faixa tom="erro">Há outra conta deste prestador ({repetidas.map(o => o.numero).join(', ')}). Confira antes de pagar, para não pagar duas vezes o mesmo serviço.</Faixa>}
        <dl className="acn-fcad-dados">
          <div><dt>{ROTULO_DO_CREDOR[familia]}</dt><dd><strong>{t.credor_nome}</strong>{t.credor_doc ? ` · ${formatarDoc(t.credor_doc)}` : ''}{t.entre_empresas ? ' · nota da outra empresa do grupo' : ''}</dd></div>
          <div><dt>Quem deve</dt><dd>{rotuloDaEmpresa(t.empresa)}</dd></div>
          <div><dt>Valor</dt><dd><strong>{dinheiro(t.valor)}</strong></dd></div>
          <div><dt>Vencimento</dt><dd>{dataBR(t.vencimento)} <SeloDoTitulo t={t} hoje={hoje} />{t.vencimento_original && t.vencimento_original !== t.vencimento ? <div className="acn-fraco">na nota: {dataBR(t.vencimento_original)}</div> : null}</dd></div>
          {daNota && <div><dt>Nota</dt><dd>{nomeDaNota(t)} · emitida em {dataBR(t.emissao_dia)}{nota?.valor_nf != null ? ` · ${dinheiro(nota.valor_nf)}` : ''}{nota?.so_pdf ? ' · registrada só pelo PDF' : ''}<div className="acn-fraco">{textoDaParcela(t)} · {rotuloDoTipoDaNota(t.tipo_nota)}</div></dd></div>}
          {familia === 'focco' && <div><dt>Do Focco</dt><dd>{nomeDoDocumento(t)} · {textoDaParcela(t)}<div className="acn-fraco">Veio pela carga do Focco. Quando o XML da nota chegar, a conta que nasce dele substitui esta.</div></dd></div>}
          {daNota && nota?.natureza && <div><dt>Natureza da operação</dt><dd>{nota.natureza}</dd></div>}
          {familia === 'servico' && <div><dt>Nota de serviço</dt><dd>{nomeDoDocumento(t)} · emitida em {dataBR(t.emissao_dia)}<div className="acn-fraco">{textoDaParcela(t)}</div></dd></div>}
          {familia === 'cte' && <div><dt>Conhecimento de frete</dt><dd>{nomeDoDocumento(t)} · emitido em {dataBR(t.emissao_dia)}{t.cte?.valor_prestacao != null ? ` · frete ${dinheiro(t.cte.valor_prestacao)}` : ''}{t.cte?.so_pdf ? ' · registrado só pelo PDF' : ''}<div className="acn-fraco">{textoDaParcela(t)}</div></dd></div>}
        </dl>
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
        {daNota && <EstaNoCartao titulo={t} irmaos={irmaos.length ? irmaos : [t]} currentUser={currentUser} onFeito={texto => onMudou(texto)} />}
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
            <div className="acn-fcad-barra"><Botao pequeno variante="discreto" onClick={() => abrirComoLink(montarEnderecoDaAba('financeiro', ['pagamentos']))}>Abrir o quadro de pagamentos de terceiros</Botao></div>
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
            {t.viagem && <div className="acn-fcad-barra"><Botao pequeno variante="discreto" onClick={() => abrirViagemPeloEndereco(t.viagem!.id)}>Abrir a viagem</Botao></div>}
            <div className="acn-fraco">O título acompanha a viagem: mudar a verba depois da liberação o cancela (o Financeiro libera de novo) e a viagem que sai do provisionamento também.</div>
          </div>
        )}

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
            <div className="acn-fcad-barra" data-acoes-do-pagamento="1">
              {podeProgramar(t) && <Botao pequeno variante={etapa === 'a_pagar' ? 'primario' : 'secundario'} icone={mdiCalendarClock} onClick={() => { setErro(''); setPasso('programar'); }}>{t.programado_para ? 'Mudar a programação' : 'Programar o pagamento'}</Botao>}
              {etapa === 'programado' && podeAprovar(t, eu) && <Botao pequeno variante="primario" icone={mdiCheckDecagram} onClick={aprovarEste} disabled={ocupado}>Aprovar o pagamento</Botao>}
              {podeLiberar(t, eu) && <Botao pequeno variante="primario" icone={mdiLockOpenVariantOutline} onClick={() => comMotivo('liberar')} disabled={ocupado}>Liberar a trava</Botao>}
              {/* com outros marcados na lista, o botão daqui leva todos (antes só ia este, e a pessoa baixava um por um) */}
              {podePagar(t) && baixarJuntos.length > 1 && <Botao pequeno variante="primario" icone={mdiCashCheck} onClick={() => onVarios('pagar', baixarJuntos)}>{`Dar baixa nos ${baixarJuntos.length} marcados`}</Botao>}
              {podePagar(t) && <Botao pequeno variante={baixarJuntos.length > 1 ? 'secundario' : 'primario'} icone={mdiCashCheck} onClick={() => { setErro(''); setPasso('pagar'); }}>{baixarJuntos.length > 1 ? 'Dar baixa só neste' : 'Dar baixa (pago)'}</Botao>}
              {podeRegistrarPago(t, eu, hoje) && registrarJuntos.length > 1 && <Botao pequeno icone={mdiCheckAll} onClick={() => onVarios('ja_pago', registrarJuntos)}>{`Registrar os ${registrarJuntos.length} marcados como já pagos`}</Botao>}
              {podeRegistrarPago(t, eu, hoje) && <Botao pequeno icone={mdiCheckAll} onClick={() => { setErro(''); setPasso('ja_pago'); }}>{registrarJuntos.length > 1 ? 'Registrar só este' : 'Registrar como já pago'}</Botao>}
              {podeDesaprovar(t, eu) && <Botao pequeno icone={mdiCloseCircleOutline} onClick={() => comMotivo('desaprovar')} disabled={ocupado}>Desfazer a aprovação</Botao>}
              {podeDesprogramar(t) && <Botao pequeno icone={mdiCalendarRemove} onClick={desprogramar} disabled={ocupado}>Tirar da programação</Botao>}
              {podeEstornar(t, eu) && <Botao pequeno variante="perigo-sec" icone={mdiCashRefund} onClick={() => comMotivo('estornar')} disabled={ocupado}>Estornar a baixa</Botao>}
            </div>
            {motivoProgramar && <div className="acn-fraco" data-por-que-nao-programa="1">{motivoProgramar}</div>}
            {etapa === 'programado' && motivoAprovar && <div className="acn-fraco" data-por-que-nao-aprova="1">{ehGerenteOuAdmin(eu) ? motivoAprovar : 'A aprovação é do Admin ou do gerente da alçada.'}</div>}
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

        <div className="acn-fcad-barra" data-acoes-do-titulo="1">
          {podeEditarConta(t) && <Botao pequeno variante={t.valor_a_confirmar ? 'primario' : 'secundario'} icone={mdiPencil} onClick={() => { setErro(''); setPasso('conta'); }}>{t.valor_a_confirmar ? 'Confirmar o valor' : 'Editar a conta'}</Botao>}
          {!avulsa && podeMexerNoVencimento(t) && <Botao pequeno variante={t.vencimento_a_confirmar ? 'primario' : 'secundario'} icone={mdiCalendarCheck} onClick={() => { setErro(''); setPasso('vencimento'); }}>{t.vencimento_a_confirmar ? 'Confirmar o vencimento' : 'Mudar o vencimento'}</Botao>}
          {podeDividir(t) && <Botao pequeno icone={mdiCallSplit} onClick={() => { setErro(''); setPasso('dividir'); }}>Dividir em parcelas</Botao>}
          {podeCancelar(t) && <Botao pequeno icone={mdiCancel} onClick={() => comMotivo('cancelar')} disabled={ocupado}>Cancelar o título</Botao>}
          {podeReabrir(t) && <Botao pequeno icone={mdiUndo} onClick={() => comMotivo('reabrir')} disabled={ocupado}>Reabrir</Botao>}
        </div>
        {t.situacao === 'aberto' && t.programado_para && <div className="acn-fraco">Programado: para {avulsa ? 'editar' : 'dividir'} ou cancelar, tire da programação antes.</div>}
        {t.situacao === 'aberto' && motivoQueNaoCancela(t) && <div className="acn-fraco" data-por-que-nao-cancela="1">{motivoQueNaoCancela(t)}</div>}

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
      </Janela>
      {passo === 'vencimento' && <JanelaDoVencimento t={t} hoje={hoje} currentUser={currentUser} onClose={() => setPasso(null)} onReler={() => { setPasso(null); onMudou('', 'info'); }} onGravou={texto => { setPasso(null); onMudou(texto); }} />}
      {passo === 'dividir' && <JanelaDaDivisao t={t} hoje={hoje} currentUser={currentUser} onClose={() => setPasso(null)} onReler={() => { setPasso(null); onMudou('', 'info'); }} onGravou={texto => { setPasso(null); onMudou(texto); }} />}
      {passo === 'programar' && <JanelaDaProgramacao t={t} hoje={hoje} contas={contas} currentUser={currentUser} onClose={() => setPasso(null)} onReler={() => { setPasso(null); onMudou('', 'info'); }} onGravou={texto => { setPasso(null); onMudou(texto); }} />}
      {passo === 'ja_pago' && <JanelaDosJaPagos titulos={[t]} hoje={hoje} eu={eu} contas={contas} currentUser={currentUser} onClose={() => setPasso(null)} onReler={() => { setPasso(null); onMudou('', 'info'); }} onGravou={texto => { setPasso(null); onMudou(texto); }} />}
      {passo === 'conta' && <JanelaDaConta original={t} hoje={hoje} currentUser={currentUser} onClose={() => setPasso(null)} onReler={() => { setPasso(null); onMudou('', 'info'); }} onGravado={texto => { setPasso(null); onMudou(texto); }} />}
      {passo === 'pagar' && <JanelaDaBaixa t={t} hoje={hoje} contas={contas} currentUser={currentUser} onClose={() => setPasso(null)} onReler={() => { setPasso(null); onMudou('', 'info'); }} onGravou={texto => { setPasso(null); onMudou(texto); }} />}
    </>
  );
}

// ═══ A aba ═════════════════════════════════════════════════════════════════════════════════
/** P4: o selo da origem na lista (a nota e a conta sem nota já se mostram pelo documento). */
const SELO_DA_ORIGEM: Partial<Record<FamiliaDaOrigem, string>> = { terceiro: 'Terceiro', cte: 'Frete', viagem: 'Viagem', cartao: 'Cartão', focco: 'Focco', servico: 'Serviço' };
const ROTULO_DO_MOSTRAR: Record<Mostrar, string> = {
  abertos: 'Em aberto', vencidos: 'Vencidos', hoje: 'Vencem hoje', semana: 'Próximos 7 dias', mes: 'Próximos 30 dias', confirmar: 'A confirmar',
  a_aprovar: 'A aprovar', aprovados: 'Aprovados', travados: 'Travados', pagos: 'Pagos', antes: 'Antes do início', cancelados: 'Cancelados', todos: 'Todos',
};

export default function ContasAPagarTela({ currentUser }: { currentUser: UsuarioLogado }) {
  const [lida, setLida] = useState<LeituraDosTitulos | null>(null);
  const [contas, setContas] = useState<ContasLidas | null>(null);
  const [previsoes, setPrevisoes] = useState<LeituraDasPrevisoes | null>(null);
  const [fila, setFila] = useState<LeituraDaFila | null>(null);
  const [visaoTxt, setVisao] = useFiltroNoEndereco({ tela: 'financeiro', aba: 'contas_a_pagar', chave: 'visao', padrao: 'titulos', validar: v => v === 'titulos' || v === 'previsao' || v === 'servicos' });
  const [carregando, setCarregando] = useState(true);
  const [mostrarTxt, setMostrar] = useFiltroNoEndereco({ tela: 'financeiro', aba: 'contas_a_pagar', chave: 'mostrar', padrao: 'abertos', validar: v => (MOSTRAR as string[]).includes(v) });
  const [empresaTxt, setEmpresa] = useFiltroNoEndereco({ tela: 'financeiro', aba: 'contas_a_pagar', chave: 'empresa', padrao: TODAS_AS_EMPRESAS, validar: v => filtroDeEmpresaValido(v) });
  const [origemTxt, setOrigem] = useFiltroNoEndereco({ tela: 'financeiro', aba: 'contas_a_pagar', chave: 'origem', padrao: 'todas', validar: v => filtroDaOrigemValido(v) });
  // P4: o título que o endereço pede (o quadro de terceiros e o aviso levam até ele): abre a janela quando a lista chega
  const [tituloNoEndereco, setTituloNoEndereco] = useFiltroNoEndereco({ tela: 'financeiro', aba: 'contas_a_pagar', chave: 'titulo', padrao: 'nenhum', validar: v => v === 'nenhum' || /^TP-\d{5,}$/.test(v) });
  const [maisFiltros, setMaisFiltros] = useState(false);
  const [busca, setBusca] = useState('');
  const [de, setDe] = useState('');
  const [ate, setAte] = useState('');
  const [aberto, setAberto] = useState<string | null>(null);
  const [aviso, setAviso] = useState<{ tom: Tom; texto: string } | null>(null);
  const [conferindo, setConferindo] = useState(false);
  const [marcados, setMarcados] = useState<string[]>([]);
  const [aprovando, setAprovando] = useState(false);
  const [vendoAlcada, setVendoAlcada] = useState(false);
  const [lancando, setLancando] = useState(false);
  const [vendoFixas, setVendoFixas] = useState(false);
  const [vendoCentros, setVendoCentros] = useState(false);
  const [carregandoFocco, setCarregandoFocco] = useState(false);
  const [registrando, setRegistrando] = useState<string[] | null>(null);
  const [fechamentos, setFechamentos] = useState<{ lista: Fechamento[]; erro: boolean }>({ lista: [], erro: false });
  const [baixando, setBaixando] = useState<string[] | null>(null);
  const mostrar = mostrarTxt as Mostrar;
  const empresa = empresaTxt as FiltroDeEmpresa;
  const origem = origemTxt as FiltroDaOrigem;

  const carregar = useCallback(async () => {
    setCarregando(true);
    const [l, c, pv, fl, fc] = await Promise.all([lerTitulosDoBanco(), lerContasParaPagar(), lerPrevisoesDoBanco(), lerFilaDeServicos(),
      lerFechamentos().then(lista => ({ lista, erro: false }), () => ({ lista: [] as Fechamento[], erro: true }))]);
    setLida(l); setContas(c); setPrevisoes(pv); setFila(fl); setFechamentos(fc); setCarregando(false);
  }, []);
  useEffect(() => { void carregar(); }, [carregar]);

  const hoje = lida?.lidos?.hoje || hojeISO();
  const eu = lida?.lidos?.eu ?? null;
  const aprovaAlgo = ehGerenteOuAdmin(eu);
  const todos = useMemo(() => lida?.lidos?.titulos ?? [], [lida]);
  const daEmpresa = useMemo(() => todos.filter(t => passaNoFiltroDeEmpresa(t.empresa, empresa)), [todos, empresa]);
  const resumo = useMemo(() => resumoDosTitulos(daEmpresa, hoje, empresa === TODAS_AS_EMPRESAS), [daEmpresa, hoje, empresa]);
  const filtro: FiltroDosTitulos = { mostrar, busca, de, ate, origem };
  const filtrados = useMemo(() => ordenarTitulos(filtrarTitulos(daEmpresa, { mostrar, busca, de, ate, origem }, hoje)), [daEmpresa, mostrar, busca, de, ate, origem, hoje]);
  useEffect(() => {
    if (tituloNoEndereco === 'nenhum' || !lida?.lidos) return;
    const achado = todos.find(x => x.numero === tituloNoEndereco);
    if (achado) setAberto(achado.id);
    else setAviso({ tom: 'atencao', texto: `Não encontrei o título ${tituloNoEndereco} (ou você não tem acesso a ele).` });
  }, [tituloNoEndereco, lida, todos]);
  const fecharTitulo = () => { setAberto(null); if (tituloNoEndereco !== 'nenhum') setTituloNoEndereco('nenhum'); };
  const somaFiltrados = filtrados.reduce((s, t) => s + centavos(t.valor), 0);
  const semLeitura = !lida?.lidos;
  const abertoTitulo = aberto ? todos.find(t => t.id === aberto) || null : null;
  const totalPorEmpresa = Object.entries(resumo.porEmpresa).sort(([a], [b]) => a.localeCompare(b));
  const naTela = filtrados.slice(0, LIMITE_NA_TELA);
  // só valem os marcados que a pessoa ainda pode aprovar (depois de reler, o que mudou sai sozinho)
  const marcadosValidos = useMemo(() => todos.filter(t => marcados.includes(t.id) && podeAprovar(t, eu)), [todos, marcados, eu]);
  const somaMarcados = somaDosTitulos(marcadosValidos);
  // o que se marca para registrar como já pago é o aberto que não está programado: nunca o mesmo que se aprova
  const paraRegistrar = useMemo(() => todos.filter(t => marcados.includes(t.id) && podeRegistrarPago(t, eu, hoje)), [todos, marcados, eu, hoje]);
  const paraBaixar = useMemo(() => todos.filter(t => marcados.includes(t.id) && podePagar(t)), [todos, marcados]);
  const somaDaSelecao = somaDosTitulos([...marcadosValidos, ...paraRegistrar, ...paraBaixar]);
  const atalhoValendo = atalhoDoJaPagoValendo(eu, hoje);
  const marcavel = (t: Titulo) => podeAprovar(t, eu) || podePagar(t) || podeRegistrarPago(t, eu, hoje);
  // a coluna das caixinhas aparece para quem aprova e, para quem não aprova, quando há o que dar baixa
  const temCaixas = aprovaAlgo || todos.some(podePagar);
  const marcaveisNaTela = naTela.filter(marcavel);
  const todosNaTelaMarcados = marcaveisNaTela.length > 0 && marcaveisNaTela.every(t => marcados.includes(t.id));
  const colunas = temCaixas ? 9 : 8;
  // o banco sem a novidade (antes de aplicar): a visão nem aparece
  const temFila = !!fila && !fila.ausente;
  const visao = visaoTxt === 'previsao' ? 'previsao' : visaoTxt === 'servicos' && !fila?.ausente ? 'servicos' : 'titulos';
  const esperando = fila?.lida ? resumoDaFila(fila.lida.notas).esperando : 0;
  const periodoAberto = maisFiltros || !!de || !!ate;
  // 24/12/2026 (identidade visual, etapa 2): o número é também o filtro; clicar de novo volta ao que está em aberto. O "previsto" leva à visão dos pedidos.
  const numero = (chave: string, filtroDele: Mostrar | null, rotulo: string, familia: string | null, valor: React.ReactNode, detalhe: string, alerta = false) => {
    const ligado = !!filtroDele && mostrar === filtroDele;
    return (
      <button type="button" className={`acn-kpi clicavel${ligado ? ' acn-cap-ligado' : ''}${alerta && !semLeitura ? ' acn-cap-alerta' : ''}`} data-kpi={chave} aria-pressed={filtroDele ? ligado : undefined}
        onClick={() => (filtroDele ? setMostrar(ligado ? 'abertos' : filtroDele) : setVisao('previsao'))}>
        <span className="rot">{familia && <i data-acn-familia={familia} />}{rotulo}</span><span className="val acn-num">{valor}</span><span className="sub">{detalhe}</span>
      </button>
    );
  };
  const resumoPrev = useMemo(() => (previsoes?.lidas ? resumoDaPrevisao(previsoes.lidas.previsoes, previsoes.lidas.hoje || hoje) : null), [previsoes, hoje]);

  const alternar = (id: string) => setMarcados(m => (m.includes(id) ? m.filter(x => x !== id) : [...m, id]));
  const alternarTodos = () => setMarcados(m => (todosNaTelaMarcados ? m.filter(id => !marcaveisNaTela.some(t => t.id === id)) : [...new Set([...m, ...marcaveisNaTela.map(t => t.id)])]));

  const aprovarMarcados = async () => {
    if (aprovando || !marcadosValidos.length) return;
    if (marcadosValidos.length > MAXIMO_POR_APROVACAO) { setAviso({ tom: 'erro', texto: `Aprove até ${MAXIMO_POR_APROVACAO} títulos de uma vez. Nada foi gravado.` }); return; }
    if (!(await confirmar(`Aprovar o pagamento de ${marcadosValidos.length} título(s), ${formatarReais(somaMarcados.centavos)}? O banco aprova todos ou nenhum.`))) return;
    setAprovando(true); setAviso(null);
    const r = await aprovarTitulos(marcadosValidos, currentUser);
    setAprovando(false);
    if (!r.ok) {
      setAviso({ tom: 'erro', texto: `Nenhum título foi aprovado: ${r.erro}` });
      if (r.reler) void carregar();
      return;
    }
    setMarcados([]);
    setAviso({ tom: 'ok', texto: `${r.aprovados} título(s) aprovado(s) (${formatarReais(somaMarcados.centavos)}).` });
    await carregar();
  };

  const conferir = async () => {
    if (conferindo) return;
    if (!(await confirmar('Conferir os títulos com todas as notas de entrada, os conhecimentos de frete guardados e as verbas de viagem que já têm título? O sistema cria o que faltou, cancela o que o documento não justifica mais (cancelado, remessa, verba mudada) e reabre o que voltou a valer. O que uma pessoa mudou não é desfeito, e título pago nunca é cancelado.'))) return;
    setConferindo(true); setAviso(null);
    const r = await conferirComAsNotas();
    setConferindo(false);
    if (!r.ok) { setAviso({ tom: 'erro', texto: `Não foi possível conferir com as notas: ${r.erro}` }); return; }
    setAviso({ tom: 'ok', texto: r.criados || r.cancelados || r.reabertos
      ? `${r.notas} nota(s), ${r.servicos ? `${r.servicos} nota(s) de serviço, ` : ''}${r.ctes} conhecimento(s) de frete e ${r.viagens} verba(s) de viagem conferidos: ${r.criados} título(s) criado(s), ${r.cancelados} cancelado(s) e ${r.reabertos} reaberto(s).`
      : `${r.notas} nota(s), ${r.servicos ? `${r.servicos} nota(s) de serviço, ` : ''}${r.ctes} conhecimento(s) de frete e ${r.viagens} verba(s) de viagem conferidos: os títulos já estavam de acordo.` });
    await carregar();
  };

  const exportar = async () => {
    await baixarPlanilha('Contas_a_pagar', [{
      nome: 'Títulos', colunas: [{ rotulo: 'Título' }, { rotulo: 'Empresa' }, { rotulo: 'Origem', largura: 20 }, { rotulo: 'Credor', largura: 34 }, { rotulo: 'CNPJ/CPF', largura: 20 }, { rotulo: 'Documento', largura: 28 },
        { rotulo: 'Parcela', largura: 24 }, { rotulo: 'Tipo da nota ou categoria', largura: 20 }, { rotulo: 'Emissão', largura: 12 }, { rotulo: 'Vencimento', largura: 12 },
        { rotulo: 'Situação', largura: 26 }, { rotulo: 'Etapa', largura: 22 }, { rotulo: 'Programado para', largura: 14 }, { rotulo: 'Conta', largura: 20 }, { rotulo: 'Aprovado por', largura: 22 },
        { rotulo: 'Travado', largura: 10 }, { rotulo: 'Valor', formato: 'moeda' as const }, { rotulo: 'Pago em', largura: 12 }, { rotulo: 'Valor pago', formato: 'moeda' as const }, { rotulo: 'Pedido(s)', largura: 18 }, { rotulo: 'Pago fora do sistema', largura: 20 }],
      linhas: filtrados.map(t => [t.numero, rotuloDaEmpresa(t.empresa), FILTROS_DA_ORIGEM.find(o => o.id === familiaDaOrigem(t.origem))?.rotulo || '', t.credor_nome, formatarDoc(t.credor_doc), nomeDoDocumento(t), textoDaParcela(t), tipoDoDocumento(t),
        dataBR(t.emissao_dia), dataBR(t.vencimento), seloDoVencimento(t, hoje).texto, ROTULO_DA_ETAPA[etapaDoTitulo(t)], t.programado_para ? dataBR(t.programado_para) : '',
        t.situacao === 'pago' ? t.pago_conta || '' : t.programado_conta || '', t.aprovado_por || '', t.travado ? 'Sim' : '', t.valor,
        t.pago_em ? dataBR(t.pago_em) : '', t.valor_pago ?? '', t.pedidos.map(p => p.numero || '').join(', '), t.pago_fora ? 'Sim' : '']),
    }]);
  };

  return (
    <div className="acn-cap" data-contas-a-pagar="1">
      <div className="acn-fcad-barra acn-cap-topo" data-visao-das-contas="1">
        <Chips rotulo="Visão" ativo={visao} onChange={v => { setAviso(null); setVisao(v); }} itens={[
          { id: 'titulos', rotulo: 'Títulos a pagar' },
          { id: 'previsao', rotulo: 'Previsão dos pedidos', contagem: resumoPrev ? resumoPrev.pedidos || null : null },
          ...(temFila ? [{ id: 'servicos', rotulo: 'Notas de serviço', contagem: esperando || null }] : []),
        ]} />
        <Botao pequeno icone={mdiRefresh} onClick={carregar} disabled={carregando}>Atualizar</Botao>
        {visao === 'titulos' && (
          <div className="acn-cap-acoes" data-contas-sem-nota="1">
            <Botao pequeno icone={mdiFileDocumentCheckOutline} onClick={conferir} disabled={conferindo || carregando} title="Refaz os títulos a partir de todas as notas de entrada guardadas">{conferindo ? 'Conferindo…' : 'Conferir com as notas'}</Botao>
            <Botao pequeno icone={mdiDownload} onClick={exportar} disabled={carregando || !filtrados.length}>Baixar planilha</Botao>
            <Botao pequeno icone={mdiCalendarSync} onClick={() => { setAviso(null); setVendoFixas(true); }} disabled={semLeitura}>Contas fixas</Botao>
            <Botao pequeno icone={mdiSitemapOutline} onClick={() => { setAviso(null); setVendoCentros(true); }} disabled={semLeitura}>Centros por fornecedor</Botao>
            <Botao pequeno icone={mdiUpload} onClick={() => { setAviso(null); setCarregandoFocco(true); }} disabled={semLeitura}>Carregar do Focco</Botao>
            <Botao pequeno variante="primario" icone={mdiPlus} onClick={() => { setAviso(null); setLancando(true); }} disabled={semLeitura}>Lançar conta a pagar</Botao>
          </div>
        )}
      </div>
      {visao === 'previsao' ? (
        <>
          {aviso && aviso.texto && <Faixa tom={aviso.tom}>{aviso.texto}</Faixa>}
          <PrevisaoDosPedidos lida={previsoes} carregando={carregando} empresa={empresa} setEmpresa={setEmpresa} currentUser={currentUser}
            onMudou={(texto, tom = 'ok') => { setAviso(texto ? { tom, texto } : null); void carregar(); }} onReler={() => { void carregar(); }} />
        </>
      ) : visao === 'servicos' ? (
        <>
          {aviso && aviso.texto && <Faixa tom={aviso.tom}>{aviso.texto}</Faixa>}
          <NotasDeServicoAPagarTela lida={fila} carregando={carregando} empresa={empresa} setEmpresa={setEmpresa} currentUser={currentUser}
            onMudou={(texto, tom = 'ok') => { setAviso(texto ? { tom, texto } : null); void carregar(); }} onReler={() => { void carregar(); }} onAbrirTitulo={id => setAberto(id)} />
        </>
      ) : (<>
      {temFila && esperando > 0 && <Faixa tom="atencao" acao={<Botao pequeno onClick={() => { setAviso(null); setVisao('servicos'); }}>Ver</Botao>}>{esperando} nota(s) de serviço esperando você: são de prestador já pago por outro caminho.</Faixa>}
      <details className="acn-cap-como">
        <summary>Como funciona</summary>
        <div className="acn-ajuda">Os títulos nascem sozinhos das <strong>notas de entrada</strong>: cada parcela escrita no XML vira um título; a nota sem parcela gera um título com o vencimento <strong>a confirmar</strong> (o dia da emissão, até alguém confirmar ou dividir). Remessa de cliente e nota cancelada não geram título. A <strong>nota de serviço</strong> recebida vira título pelo valor líquido (a de prestador já pago por outro caminho espera na visão <strong>Notas de serviço</strong>). Também nascem sozinhos o título do <strong>pedido de pagamento de terceiro</strong> que o Financeiro aceita no quadro, o do <strong>conhecimento de frete</strong> pago por nós e o da <strong>verba de viagem</strong> liberada. O que vence antes de {dataBR(INICIO_DAS_CONTAS)} fica em <strong>Antes do início</strong>, fora dos totais (quem pagava era o Focco). Para pagar: <strong>programe</strong> o dia e a conta, a <strong>aprovação</strong> (pela alçada) libera e a <strong>baixa</strong> registra o pagamento com o comprovante. Para dar baixa em vários de uma vez, marque-os na lista. A nota que foge do pedido mais que a tolerância <strong>trava</strong> o pagamento até ser liberada. O que ainda vamos pagar pelos pedidos sem nota fica na visão <strong>Previsão dos pedidos</strong>, fora destes números. A conta <strong>sem nota</strong> (aluguel, imposto, tarifa) se lança à mão, com o centro de custo, e o que se repete todo mês vai em <strong>Contas fixas</strong>: paga, ela vira sozinha a despesa do centro.{atalhoValendo && <> O que <strong>já foi pago fora do sistema</strong> se marca na lista e se registra em <strong>Registrar como já pago</strong>, sem programar nem aprovar (vale até {dataBR(eu?.pagos_fora_ate)}).</>}</div>
      </details>
      {lida?.erro && <Faixa tom="erro" acao={<Botao pequeno onClick={carregar}>Tentar de novo</Botao>}>Não foi possível ler as contas a pagar ({lida.erro}).</Faixa>}
      {aviso && aviso.texto && <Faixa tom={aviso.tom}>{aviso.texto}</Faixa>}
      {fechamentos.erro && <Faixa tom="erro" acao={<Botao pequeno onClick={carregar}>Tentar de novo</Botao>}>Não foi possível conferir os meses fechados: a marca de mês fechado não aparece (a trava continua valendo ao gravar).</Faixa>}

      <div className="acn-cap-numeros">
        {numero('vencidos', 'vencidos', 'Vencidos', 'erro', semLeitura ? '—' : formatarReais(resumo.vencidos.centavos), semLeitura ? 'sem leitura' : `${resumo.vencidos.qtd} título(s)`, resumo.vencidos.qtd > 0)}
        {numero('hoje', 'hoje', 'Vencem hoje', 'erro', semLeitura ? '—' : formatarReais(resumo.hoje.centavos), semLeitura ? 'sem leitura' : `${resumo.hoje.qtd} título(s)`, resumo.hoje.qtd > 0)}
        {numero('semana', 'semana', 'Próximos 7 dias', 'atencao', semLeitura ? '—' : formatarReais(resumo.semana.centavos), semLeitura ? 'sem leitura' : `${resumo.semana.qtd} título(s)`)}
        {numero('a_aprovar', 'a_aprovar', 'A aprovar', 'atencao', semLeitura ? '—' : formatarReais(resumo.aAprovar.centavos), semLeitura ? 'sem leitura' : `${resumo.aAprovar.qtd} programado(s)`)}
        {numero('travados', 'travados', 'Travados', resumo.travados ? 'erro' : 'ok', semLeitura ? '—' : resumo.travados, semLeitura ? 'sem leitura' : 'nota × pedido fora da tolerância', resumo.travados > 0)}
      </div>
      <div className="acn-cap-menores">
        {numero('mes', 'mes', 'Próximos 30 dias', null, semLeitura ? '—' : formatarReais(resumo.mes.centavos), semLeitura ? 'sem leitura' : `${resumo.mes.qtd} título(s), contando os 7 dias`)}
        {numero('confirmar', 'confirmar', 'A confirmar', resumo.confirmar ? 'erro' : 'ok', semLeitura ? '—' : resumo.confirmar, semLeitura ? 'sem leitura' : 'vencimento provisório', resumo.confirmar > 0)}
        {numero('aprovados', 'aprovados', 'Aprovados', 'ok', semLeitura ? '—' : formatarReais(resumo.aprovados.centavos), semLeitura ? 'sem leitura' : `${resumo.aprovados.qtd} pronto(s) para pagar`)}
        {numero('previsto', null, 'Previsto (pedidos sem nota)', 'info', resumoPrev ? formatarReais(resumoPrev.mes.centavos) : '—', resumoPrev ? `próximos 30 dias · ${resumoPrev.pedidos} pedido(s) · fora dos totais` : previsoes?.erro ? 'previsão não lida' : 'lendo…')}
      </div>

      <div className="acn-fcad-barra acn-cap-filtros">
        <div className="acn-cmp-busca-geral"><Icone path={mdiMagnify} size={14} /><input className="acn-input" type="search" value={busca} onChange={e => setBusca(e.target.value)} aria-label="Buscar título" placeholder="Fornecedor, CNPJ, nota, título, pedido…" /></div>
        <select className="acn-input" aria-label="Mostrar" value={mostrar} onChange={e => setMostrar(e.target.value)}>
          {MOSTRAR.map(m => {
            const n = semLeitura ? null : m === 'vencidos' ? resumo.vencidos.qtd : m === 'hoje' ? resumo.hoje.qtd : m === 'confirmar' ? resumo.confirmar
              : m === 'a_aprovar' ? resumo.aAprovar.qtd : m === 'aprovados' ? resumo.aprovados.qtd : m === 'travados' ? resumo.travados : null;
            return <option key={m} value={m}>{ROTULO_DO_MOSTRAR[m]}{n ? ` (${n})` : ''}</option>;
          })}
        </select>
        <select className="acn-input" aria-label="Quem deve" value={empresa} onChange={e => setEmpresa(e.target.value)}>
          {OPCOES_DO_FILTRO_DE_EMPRESA.map(o => <option key={o.id} value={o.id}>{o.id === TODAS_AS_EMPRESAS ? 'Todas as empresas' : o.rotulo}</option>)}
        </select>
        <select className="acn-input" aria-label="Origem" value={origem} onChange={e => setOrigem(e.target.value)}>
          {FILTROS_DA_ORIGEM.map(o => <option key={o.id} value={o.id}>{o.id === 'todas' ? 'Todas as origens' : o.rotulo}</option>)}
        </select>
        <Botao pequeno variante="discreto" aria-expanded={periodoAberto} onClick={() => setMaisFiltros(v => !v)}>Mais filtros</Botao>
        {periodoAberto && (<>
          <label className="acn-cap-periodo"><span>Vence de</span><input className="acn-input" type="date" value={de} onChange={e => setDe(e.target.value)} aria-label="Vencimento a partir de" /></label>
          <label className="acn-cap-periodo"><span>até</span><input className="acn-input" type="date" value={ate} onChange={e => setAte(e.target.value)} aria-label="Vencimento até" /></label>
        </>)}
      </div>
      {!semLeitura && (
        <div className="acn-cap-rodape">
          <div className="acn-cap-empresas" data-total-por-empresa="1">
            <span className="acn-fraco">Em aberto (do início em diante):</span>
            {totalPorEmpresa.length ? totalPorEmpresa.map(([emp, s]) => <span key={emp}><strong>{rotuloDaEmpresa(emp)}</strong> {somaEmTexto(s)}</span>) : <span>nada em aberto</span>}
            {empresa === TODAS_AS_EMPRESAS && totalPorEmpresa.length > 1 && <span><strong>Somado</strong> {somaEmTexto(resumo.somado)}</span>}
            {resumo.entreEmpresas.qtd > 0 && <span className="acn-fraco">{resumo.entreEmpresas.qtd} título(s) entre as empresas do grupo ({formatarReais(resumo.entreEmpresas.centavos)}) fora do somado</span>}
            {resumo.antes > 0 && <span className="acn-fraco">{resumo.antes} antes do início</span>}
            {resumo.pagos > 0 && <span className="acn-fraco">{resumo.pagos} pago(s)</span>}
          </div>
          <div className="acn-cap-alcada" data-alcada="1">
            <Icone path={mdiScaleBalance} size={14} /><span>{textoDaAlcada(eu)}</span>
            <Botao pequeno variante="discreto" onClick={() => setVendoAlcada(true)}>{eu?.admin ? 'Ver ou mudar a alçada…' : 'Ver a alçada…'}</Botao>
          </div>
        </div>
      )}
      {temCaixas && somaDaSelecao.qtd > 0 && (
        <div className="acn-cap-selecao" data-barra-de-aprovacao="1">
          <span><strong>{somaDaSelecao.qtd}</strong> título(s) marcado(s) · <strong>{formatarReais(somaDaSelecao.centavos)}</strong></span>
          {marcadosValidos.length > 0 && <Botao pequeno variante="primario" icone={mdiCheckDecagram} onClick={aprovarMarcados} disabled={aprovando}>{aprovando ? 'Aprovando…' : `Aprovar ${marcadosValidos.length} título(s)`}</Botao>}
          {paraBaixar.length > 0 && <Botao pequeno variante={marcadosValidos.length ? 'secundario' : 'primario'} icone={mdiCashCheck} disabled={aprovando} onClick={() => {
            if (paraBaixar.length > MAXIMO_POR_BAIXA) { setAviso({ tom: 'erro', texto: `Dê baixa em até ${MAXIMO_POR_BAIXA} títulos de uma vez.` }); return; }
            setAviso(null); setBaixando(paraBaixar.map(t => t.id));
          }}>{`Dar baixa em ${paraBaixar.length} título(s)`}</Botao>}
          {paraRegistrar.length > 0 && <Botao pequeno variante={marcadosValidos.length || paraBaixar.length ? 'secundario' : 'primario'} icone={mdiCheckAll} onClick={() => { setAviso(null); setRegistrando(paraRegistrar.map(t => t.id)); }} disabled={aprovando}>{`Registrar ${paraRegistrar.length} como já pago(s)`}</Botao>}
          <Botao pequeno variante="discreto" onClick={() => setMarcados([])} disabled={aprovando}>Desmarcar</Botao>
        </div>
      )}
      {filtrados.length > LIMITE_NA_TELA && <Faixa tom="atencao">Mostrando os {LIMITE_NA_TELA} primeiros de {filtrados.length}. Use a busca ou o período; a planilha leva todos.</Faixa>}

      <div className="acn-rolagem">
        <table className="acn-tabela acn-densa acn-cap-tabela">
          <thead><tr>
            {temCaixas && <th className="acn-cap-marca"><input type="checkbox" aria-label="Marcar todos desta lista" checked={todosNaTelaMarcados} disabled={!marcaveisNaTela.length} onChange={alternarTodos} title={!marcaveisNaTela.length ? 'Nada nesta lista para aprovar, dar baixa ou registrar' : atalhoValendo ? 'Marca os títulos desta lista que você pode aprovar, dar baixa ou registrar como já pagos' : 'Marca os títulos desta lista que você pode aprovar ou dar baixa'} /></th>}
            <th>Título</th><th>Fornecedor</th><th>Documento</th><th>Empresa</th><th>Vencimento</th><th>Situação</th><th className="acn-dir">Valor</th><th>Ações</th>
          </tr></thead>
          <tbody>
            {naTela.map(t => {
              const aprova = aprovaAlgo && podeAprovar(t, eu);
              return (
                <tr key={t.id} data-titulo={t.numero} className={t.situacao === 'cancelado' ? 'acn-cap-cancelado' : prazoDoTitulo(t, hoje) === 'vencido' ? 'acn-cap-vencido' : undefined}>
                  {temCaixas && <td className="acn-cap-marca">{marcavel(t) ? <input type="checkbox" aria-label={aprova ? `Marcar ${t.numero} para aprovar` : podePagar(t) ? `Marcar ${t.numero} para dar baixa` : `Marcar ${t.numero} como já pago`} checked={marcados.includes(t.id)} onChange={() => alternar(t.id)} /> : null}</td>}
                  <td className="acn-nowrap"><strong>{t.numero}</strong>{t.pedidos.length ? <div className="acn-fraco">{t.pedidos.map(p => p.numero || '—').join(', ')}</div> : null}</td>
                  <td className="acn-fpro-desc">{t.credor_nome}<div className="acn-fraco">{formatarDoc(t.credor_doc)}{t.entre_empresas ? ' · entre as empresas do grupo' : ''}</div></td>
                  <td className="acn-fpro-desc">{nomeDoDocumento(t)}{ehContaAvulsa(t) && <> <Selo familia="neutro" ponto={false}>{t.origem === 'conta_fixa' ? 'Conta fixa' : 'Sem nota'}</Selo></>}{SELO_DA_ORIGEM[familiaDaOrigem(t.origem)] && <> <Selo familia="neutro" ponto={false}>{SELO_DA_ORIGEM[familiaDaOrigem(t.origem)]}</Selo></>}<div className="acn-fraco">{textoDaParcela(t)} · {tipoDoDocumento(t)}</div></td>
                  <td>{rotuloDaEmpresa(t.empresa)}</td>
                  <td className="acn-nowrap">{dataBR(t.vencimento)}</td>
                  <td><div><SeloDoTitulo t={t} hoje={hoje} /></div><div><SeloDaEtapa t={t} /></div>
                    {t.situacao !== 'cancelado' && noMesFechado(mesDoTituloAPagar(t), t.criado_em, fechamentos.lista)?.chegouDepois && <div><Selo familia="erro" ponto={false}>{SELO_CHEGOU_DEPOIS}</Selo></div>}</td>
                  <td className="acn-dir acn-num acn-nowrap">{dinheiro(t.valor)}{t.situacao === 'pago' && t.valor_pago != null && centavos(t.valor_pago) !== centavos(t.valor) ? <div className="acn-fraco">pago {dinheiro(t.valor_pago)}</div> : null}</td>
                  <td><div className="acn-fcad-acoes"><Botao pequeno variante={t.vencimento_a_confirmar && t.situacao === 'aberto' && !t.antes_do_inicio ? 'primario' : 'secundario'} onClick={() => { setAviso(null); setAberto(t.id); }}>{t.vencimento_a_confirmar && t.situacao === 'aberto' ? 'Confirmar…' : 'Abrir…'}</Botao></div></td>
                </tr>
              );
            })}
            {!filtrados.length && <tr><td colSpan={colunas} className="acn-centro acn-fraco">{carregando ? 'Lendo as contas a pagar…' : semLeitura ? 'As contas a pagar não foram lidas.' : !todos.length ? 'Nenhum título ainda: eles nascem das notas de entrada guardadas.' : 'Nenhum título com esse filtro.'}</td></tr>}
          </tbody>
          {filtrados.length > 0 && <tfoot><tr className="acn-linha-total"><td colSpan={colunas - 2}>{filtrados.length} título(s) {ROTULO_DO_MOSTRAR[filtro.mostrar].toLowerCase()}{empresa !== TODAS_AS_EMPRESAS ? ` · ${rotuloDaEmpresa(empresa)}` : ''}</td><td className="acn-dir acn-num acn-nowrap">{formatarReais(somaFiltrados)}</td><td /></tr></tfoot>}
        </table>
      </div>

      </>)}
      {abertoTitulo && <JanelaDoTitulo key={abertoTitulo.id + abertoTitulo.atualizado_em} titulo={abertoTitulo} hoje={hoje} eu={eu} contas={contas} currentUser={currentUser}
        irmaos={ordenarTitulos(todos.filter(o => o.chave === abertoTitulo.chave))} repetidas={outrasContasDoServico(abertoTitulo, todos)}
        noFechado={noMesFechado(mesDoTituloAPagar(abertoTitulo), abertoTitulo.criado_em, fechamentos.lista)}
        onCentroMarcado={() => void carregar()}
        onClose={fecharTitulo} onAbrir={id => setAberto(id)}
        baixarJuntos={paraBaixar.some(x => x.id === abertoTitulo.id) ? paraBaixar.map(x => x.id) : []}
        registrarJuntos={paraRegistrar.some(x => x.id === abertoTitulo.id) ? paraRegistrar.map(x => x.id) : []}
        onVarios={(modo, ids) => { fecharTitulo(); setAviso(null); if (modo === 'pagar') setBaixando(ids.slice(0, MAXIMO_POR_BAIXA)); else setRegistrando(ids); }}
        onMudou={(texto, tom = 'ok') => { fecharTitulo(); setAviso(texto ? { tom, texto } : null); void carregar(); }} />}
      {lancando && <JanelaDaConta original={null} hoje={hoje} currentUser={currentUser} onClose={() => setLancando(false)} onReler={() => { setLancando(false); void carregar(); }}
        onGravado={texto => { setLancando(false); setAviso({ tom: 'ok', texto }); void carregar(); }} />}
      {carregandoFocco && <JanelaDaCargaDoFocco tipo="pagar" currentUser={currentUser} onClose={() => setCarregandoFocco(false)} onFeito={() => { void carregar(); }} />}
      {vendoCentros && <JanelaDosCentrosPorFornecedor currentUser={currentUser} onClose={() => { setVendoCentros(false); void carregar(); }} onMudou={() => { /* a lista relê ao fechar */ }} />}
      {vendoFixas && <JanelaDasContasFixas hoje={hoje} currentUser={currentUser} onClose={() => { setVendoFixas(false); void carregar(); }} onMudou={() => { /* a lista relê ao fechar */ }} />}
      {registrando && <JanelaDosJaPagos titulos={ordenarTitulos(todos.filter(t => registrando.includes(t.id) && podeRegistrarPago(t, eu, hoje)))} hoje={hoje} eu={eu} contas={contas} currentUser={currentUser}
        onClose={() => setRegistrando(null)} onReler={() => { setRegistrando(null); void carregar(); }}
        onGravou={texto => { setRegistrando(null); setMarcados([]); setAviso({ tom: 'ok', texto }); void carregar(); }} />}
      {baixando && <JanelaDaBaixaEmLote titulos={ordenarTitulos(todos.filter(t => baixando.includes(t.id) && podePagar(t)))} hoje={hoje} contas={contas} currentUser={currentUser}
        onClose={() => setBaixando(null)} onReler={() => { setBaixando(null); void carregar(); }}
        onGravou={texto => { setBaixando(null); setMarcados([]); setAviso({ tom: 'ok', texto }); void carregar(); }} />}
      {vendoAlcada && <JanelaDaAlcada currentUser={currentUser} onClose={() => setVendoAlcada(false)} onMudou={texto => { setVendoAlcada(false); setAviso({ tom: 'ok', texto }); void carregar(); }} />}
    </div>
  );
}
