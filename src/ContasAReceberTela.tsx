// A aba "Contas a receber" do Financeiro (R1, 24/12/2026; plano local MODULO_FISCAL/PLANO_CONTAS_A_RECEBER.md; decisões do Matheus Spinelli no mesmo dia).
// As contas nascem sozinhas do XML das notas emitidas guardadas (cada parcela, ou a nota inteira); o que o arquivo não guarda (nota de serviço) se lança à mão. O Financeiro define o
// prazo de cada cliente, confirma datas, diz onde a conta está (carteira, cobrança, antecipada) e registra o recebimento, inclusive em parte e com imposto retido.
// R2 (24/12/2026): o órgão público. Na conta dele o Financeiro anota o aceite e a liquidação (o vencimento passa a contar do aceite) e a tela mostra o prazo que cada cliente leva de fato.
// O comprovante do recebimento é opcional e mora na pasta privada contas-a-receber/.
// R3 (24/12/2026): o borderô de antecipação (BorderosTela.tsx). A conta reservada num borderô ainda não creditado não se recebe, cancela nem muda de valor ou de lugar.
// Só o Financeiro com "Ver valores" e o Admin veem (o banco confere tudo de novo). Regras em ContasAReceber.ts, leitura e gravação em ContasAReceberDados.ts.
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  mdiMagnify, mdiRefresh, mdiDownload, mdiPlus, mdiClose, mdiCashCheck, mdiCalendarCheck, mdiBankOutline, mdiCancel, mdiUndo, mdiFileDocumentCheckOutline, mdiClockOutline, mdiPencil,
  mdiClipboardCheckOutline, mdiStamper, mdiPaperclip, mdiBankTransfer, mdiUpload,
} from '@mdi/js';
import Icone from './Icone';
import { Botao, Chips, Faixa, Selo, hojeISO, type Tom } from './Interface';
import { lerFechamentos, type Fechamento } from './CentroCustoFechamento';
import { fraseDoMesFechado, mesDaContaAReceber, noMesFechado, SELO_CHEGOU_DEPOIS, type NoFechamento } from './FechamentoDoFinanceiro';
import { CampoMoeda } from './CampoMoeda';
import { confirmar, pedirTexto } from './Feedback';
import { LinkDeArquivo } from './ArquivoPrivadoTela';
import { baixarPlanilha } from './ExportarPlanilha';
import { useFiltroNoEndereco } from './FiltroNoEndereco';
import { abrirComoLink } from './EnderecoDoNavegador';
import { montarEnderecoDaAba } from './Rotas';
import { OPCOES_DE_EMPRESA, OPCOES_DO_FILTRO_DE_EMPRESA, filtroDeEmpresaValido, rotuloDaEmpresa, TODAS_AS_EMPRESAS, type FiltroDeEmpresa } from './Empresas';
import {
  DIAS_SEM_ACEITE, MOSTRAR, reservadaNoBordero, ROTULO_DO_MOSTRAR, erroDaLiquidacao, erroDoAceite, erroDoArquivoOpcional, etapasNoOrgao, linhasDePrazos, passoNoOrgao, textoDaMedia, vencimentoPeloAceite, aberta, centavos, contasDaEmpresa, dataBR, erroDaBaixa, erroDoManual, erroDoMotivo, erroDoOnde, erroDoPrazo, faltaDepois, filtrarContas, formatarDoc,
  formatarReais, ordenarContas, resumoDoReceber, saldoEmCentavos, seloDaConta, somaEmTexto, temParcial, textoDaNota, textoDoOnde, vencida,
  type Baixa, type BaixaDigitada, type ContaDoBanco, type ContaReceber, type LinhaDePrazo, type ManualDigitado, type MediaDoCliente, type Mostrar, type OndeDigitado, type PrazoDoCliente, type ReceberLido,
} from './ContasAReceber';
import { enviarComprovanteDoReceber, gravarReceber, lerContasDoReceber, lerReceberDoBanco, refazerReceber, type PedidoDoReceber } from './ContasAReceberDados';
import type { UsuarioLogado } from './UsuarioLogado';
import BorderosTela, { type PassoDoBordero } from './BorderosTela';
import { JanelaDaCargaDoFocco } from './CargaDoFoccoTela';
import { Janela, CampoContaDoBanco, type ContasDoReceber } from './JanelaDoReceber';
import './fiscal.css';
import './contasapagar.css';

const LIMITE_NA_TELA = 300;
const reais = (v: number) => formatarReais(centavos(v));
const quando = (iso: string) => { const d = new Date(iso); return Number.isNaN(d.getTime()) ? iso : d.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }); };

type Contas = ContasDoReceber;

/** O que toda janela que grava tem: chama o banco uma vez só, mostra a recusa e oferece ler de novo quando a conta mudou. */
function useGravacao(currentUser: UsuarioLogado) {
  const [erro, setErro] = useState('');
  const [reler, setReler] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const gravar = async (pedido: PedidoDoReceber, antes?: { id: string; numero: string }) => {
    if (ocupado) return null;
    setErro(''); setReler(false); setOcupado(true);
    const r = await gravarReceber(pedido, currentUser, antes);
    setOcupado(false);
    if (!r.ok) { setErro(r.erro); setReler(r.reler); return null; }
    return r;
  };
  return { erro, setErro, reler, ocupado, gravar };
}
const FaixaDoErro = ({ erro, reler, onReler }: { erro: string; reler: boolean; onReler: () => void }) =>
  erro ? <Faixa tom="erro" acao={reler ? <Botao pequeno onClick={onReler}>Fechar e ler de novo</Botao> : undefined}>{erro}</Faixa> : null;

const Cabecalho = ({ t }: { t: ContaReceber }) => (
  <div className="acn-ajuda">{t.cliente_nome} · {textoDaNota(t)} · <strong>{reais(t.valor)}</strong>{temParcial(t) ? <> · falta <strong>{formatarReais(saldoEmCentavos(t))}</strong></> : null}</div>
);

type PropsDaAcao = { t: ContaReceber; hoje: string; currentUser: UsuarioLogado; onClose: () => void; onGravou: (texto: string) => void; onReler: () => void };

// ═══ O comprovante (opcional) ═════════════════════════════════════════════════════════════
/** O arquivo sobe antes da gravação, uma vez só: se o banco recusar e a pessoa tentar de novo, o mesmo envio é aproveitado. Sem arquivo = valor vazio. */
function useComprovante(contaId: string) {
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [enviando, setEnviando] = useState(false);
  const enviado = useRef<{ arquivo: File; valor: string } | null>(null);
  const subir = async (): Promise<{ valor: string; erro: string }> => {
    if (!arquivo) return { valor: '', erro: '' };
    if (enviado.current?.arquivo === arquivo) return { valor: enviado.current.valor, erro: '' };
    setEnviando(true);
    const s = await enviarComprovanteDoReceber(contaId, arquivo);
    setEnviando(false);
    if (!s.valor) return { valor: '', erro: s.erro };
    enviado.current = { arquivo, valor: s.valor };
    return { valor: s.valor, erro: '' };
  };
  return { arquivo, setArquivo, enviando, subir };
}
const CampoComprovante = ({ id, rotulo, onChange }: { id: string; rotulo: string; onChange: (f: File | null) => void }) => (
  <div className="acn-fcad-campo"><label className="acn-label" htmlFor={id}>{rotulo}</label>
    <input id={id} className="acn-input" type="file" accept="application/pdf,image/png,image/jpeg,image/webp" onChange={e => onChange(e.target.files?.[0] ?? null)} /></div>
);

// ═══ Registrar o recebimento (total ou em parte) ══════════════════════════════════════════
function JanelaDoRecebimento({ t, hoje, contas, currentUser, onClose, onGravou, onReler }: PropsDaAcao & { contas: Contas }) {
  const [b, setB] = useState<BaixaDigitada>({ dia: hoje, conta_id: t.conta_id || '', recebido: (saldoEmCentavos(t) / 100).toFixed(2), retido: '', desconto: '', juros: '', observacao: '' });
  const g = useGravacao(currentUser);
  const c = useComprovante(t.id);
  const muda = (p: Partial<BaixaDigitada>) => setB(x => ({ ...x, ...p }));
  const depois = faltaDepois(t, b);
  const registrar = async () => {
    const e = erroDaBaixa(t, b, contas.contas, hoje) || erroDoArquivoOpcional(c.arquivo);
    if (e) { g.setErro(e); return; }
    const s = await c.subir();
    if (s.erro) { g.setErro(s.erro); return; }
    const r = await g.gravar({ acao: 'receber', id: t.id, atualizado_em: t.atualizado_em, dia: b.dia, conta_id: b.conta_id, recebido: b.recebido, retido: b.retido, desconto: b.desconto, juros: b.juros, observacao: b.observacao.trim(), comprovante: s.valor, comprovante_nome: c.arquivo?.name || '' }, t);
    if (r) onGravou(`${t.numero}: recebimento registrado${depois != null && depois > 0 ? `, falta ${formatarReais(depois)}` : ' (conta recebida)'}.`);
  };
  return (
    <Janela titulo={`Registrar recebimento — ${t.numero}`} onClose={onClose}
      rodape={<><Botao onClick={onClose}>Voltar</Botao><Botao variante="primario" icone={mdiCashCheck} onClick={registrar} disabled={g.ocupado || c.enviando}>{c.enviando ? 'Enviando o arquivo…' : g.ocupado ? 'Gravando…' : 'Registrar'}</Botao></>}>
      <Cabecalho t={t} />
      <div className="acn-ajuda">Anote o que entrou no banco. Se o cliente <strong>reteve imposto</strong>, informe em "Imposto retido": retido conta como recebido. Se ainda faltar, a conta segue aberta com o resto.</div>
      <FaixaDoErro erro={g.erro} reler={g.reler} onReler={onReler} />
      <div className="acn-fcad-grade">
        <div className="acn-fcad-campo"><label className="acn-label" htmlFor="crc-dia">Entrou em</label><input id="crc-dia" className="acn-input" type="date" max={hoje} value={b.dia} onChange={e => muda({ dia: e.target.value })} /></div>
        <CampoContaDoBanco id="crc-conta" empresa={t.empresa} contas={contas} valor={b.conta_id} onChange={v => muda({ conta_id: v })} />
        <div className="acn-fcad-campo"><label className="acn-label" htmlFor="crc-recebido">Valor que entrou</label><CampoMoeda id="crc-recebido" className="acn-input acn-cap-valor" value={b.recebido} onChange={(v: string) => muda({ recebido: v })} /></div>
        <div className="acn-fcad-campo"><label className="acn-label" htmlFor="crc-retido">Imposto retido (opcional)</label><CampoMoeda id="crc-retido" className="acn-input acn-cap-valor" value={b.retido} onChange={(v: string) => muda({ retido: v })} /></div>
        <div className="acn-fcad-campo"><label className="acn-label" htmlFor="crc-desconto">Desconto (opcional)</label><CampoMoeda id="crc-desconto" className="acn-input acn-cap-valor" value={b.desconto} onChange={(v: string) => muda({ desconto: v })} /></div>
        <div className="acn-fcad-campo"><label className="acn-label" htmlFor="crc-juros">Juros (opcional)</label><CampoMoeda id="crc-juros" className="acn-input acn-cap-valor" value={b.juros} onChange={(v: string) => muda({ juros: v })} /></div>
        <div className="acn-fcad-campo"><label className="acn-label" htmlFor="crc-obs">Observação (opcional)</label><input id="crc-obs" className="acn-input" value={b.observacao} onChange={e => muda({ observacao: e.target.value })} /></div>
        <CampoComprovante id="crc-comp" rotulo="Comprovante (opcional)" onChange={c.setArquivo} />
      </div>
      <div className="acn-cap-valor-pago" data-falta-depois="1">Depois deste recebimento falta: <strong className={depois == null || depois < 0 ? 'acn-txt-erro' : undefined}>{depois == null ? 'confira os valores' : formatarReais(Math.max(0, depois))}</strong></div>
    </Janela>
  );
}

// ═══ Vencimento ═══════════════════════════════════════════════════════════════════════════
function JanelaDoVencimento({ t, currentUser, onClose, onGravou, onReler }: PropsDaAcao) {
  const [venc, setVenc] = useState(t.vencimento || '');
  const [motivo, setMotivo] = useState('');
  const g = useGravacao(currentUser);
  const pede = !t.vencimento_a_confirmar;
  const gravar = async () => {
    if (!venc) { g.setErro('Informe o vencimento.'); return; }
    if (pede && erroDoMotivo(motivo)) { g.setErro(erroDoMotivo(motivo)!); return; }
    const r = await g.gravar({ acao: 'vencimento', id: t.id, atualizado_em: t.atualizado_em, vencimento: venc, motivo: motivo.trim() }, t);
    if (r) onGravou(`${t.numero}: vencimento ${dataBR(venc)}.`);
  };
  return (
    <Janela titulo={`${t.vencimento_a_confirmar ? 'Confirmar' : 'Mudar'} o vencimento — ${t.numero}`} onClose={onClose}
      rodape={<><Botao onClick={onClose}>Voltar</Botao><Botao variante="primario" icone={mdiCalendarCheck} onClick={gravar} disabled={g.ocupado}>{g.ocupado ? 'Gravando…' : t.vencimento_a_confirmar ? 'Confirmar o vencimento' : 'Mudar o vencimento'}</Botao></>}>
      <Cabecalho t={t} />
      <FaixaDoErro erro={g.erro} reler={g.reler} onReler={onReler} />
      <div className="acn-fcad-grade">
        <div className="acn-fcad-campo"><label className="acn-label" htmlFor="crc-venc">Vencimento</label><input id="crc-venc" className="acn-input" type="date" value={venc} onChange={e => setVenc(e.target.value)} /></div>
        <div className="acn-fcad-campo"><label className="acn-label" htmlFor="crc-motivo">{pede ? 'Motivo (obrigatório)' : 'Observação (opcional)'}</label><input id="crc-motivo" className="acn-input" value={motivo} onChange={e => setMotivo(e.target.value)} /></div>
      </div>
    </Janela>
  );
}

// ═══ Valor ════════════════════════════════════════════════════════════════════════════════
function JanelaDoValor({ t, currentUser, onClose, onGravou, onReler }: PropsDaAcao) {
  const [valor, setValor] = useState(t.valor.toFixed(2));
  const [motivo, setMotivo] = useState('');
  const g = useGravacao(currentUser);
  const pede = !t.valor_a_confirmar;
  const gravar = async () => {
    if (pede && erroDoMotivo(motivo)) { g.setErro(erroDoMotivo(motivo)!); return; }
    const r = await g.gravar({ acao: 'valor', id: t.id, atualizado_em: t.atualizado_em, valor, motivo: motivo.trim() }, t);
    if (r) onGravou(`${t.numero}: valor ${formatarReais(centavos(Number(valor)))}.`);
  };
  return (
    <Janela titulo={`${t.valor_a_confirmar ? 'Confirmar' : 'Corrigir'} o valor — ${t.numero}`} onClose={onClose}
      rodape={<><Botao onClick={onClose}>Voltar</Botao><Botao variante="primario" icone={mdiPencil} onClick={gravar} disabled={g.ocupado}>{g.ocupado ? 'Gravando…' : 'Gravar o valor'}</Botao></>}>
      <Cabecalho t={t} />
      {t.valor_a_confirmar && <div className="acn-ajuda">A nota mistura venda com remessa ou retorno: o valor é só o dos itens de venda. Confira com a nota antes de confirmar.</div>}
      <FaixaDoErro erro={g.erro} reler={g.reler} onReler={onReler} />
      <div className="acn-fcad-grade">
        <div className="acn-fcad-campo"><label className="acn-label" htmlFor="crc-valor">Valor a receber</label><CampoMoeda id="crc-valor" className="acn-input acn-cap-valor" value={valor} onChange={(v: string) => setValor(v)} /></div>
        <div className="acn-fcad-campo"><label className="acn-label" htmlFor="crc-vmotivo">{pede ? 'Motivo (obrigatório)' : 'Observação (opcional)'}</label><input id="crc-vmotivo" className="acn-input" value={motivo} onChange={e => setMotivo(e.target.value)} /></div>
      </div>
    </Janela>
  );
}

// ═══ Onde a conta está ════════════════════════════════════════════════════════════════════
function JanelaDoOnde({ t, hoje, contas, currentUser, onClose, onGravou, onReler }: PropsDaAcao & { contas: Contas }) {
  const [o, setO] = useState<OndeDigitado>({ onde: t.onde, conta_id: t.conta_id || '', antecipado_em: t.antecipado_em || hoje, liquido: t.antecipacao_liquido != null ? t.antecipacao_liquido.toFixed(2) : '', taxa: t.antecipacao_taxa != null ? t.antecipacao_taxa.toFixed(2) : '' });
  const [motivo, setMotivo] = useState('');
  const g = useGravacao(currentUser);
  const muda = (p: Partial<OndeDigitado>) => setO(x => ({ ...x, ...p }));
  const saindoDaAntecipacao = t.onde === 'antecipado' && o.onde !== 'antecipado';
  const liquido = Number(o.liquido);
  const gravar = async () => {
    const e = erroDoOnde(t, o, motivo, contas.contas, hoje);
    if (e) { g.setErro(e); return; }
    const r = await g.gravar({ acao: 'onde', id: t.id, atualizado_em: t.atualizado_em, onde: o.onde, conta_id: o.onde === 'carteira' ? '' : o.conta_id, antecipado_em: o.antecipado_em, liquido: o.liquido, taxa: o.taxa, motivo: motivo.trim() }, t);
    if (r) onGravou(`${t.numero}: ${o.onde === 'carteira' ? 'voltou para a carteira' : o.onde === 'cobranca' ? 'em cobrança no banco' : 'antecipada'}.`);
  };
  return (
    <Janela titulo={`Onde está — ${t.numero}`} onClose={onClose}
      rodape={<><Botao onClick={onClose}>Voltar</Botao><Botao variante="primario" icone={mdiBankOutline} onClick={gravar} disabled={g.ocupado}>{g.ocupado ? 'Gravando…' : 'Gravar'}</Botao></>}>
      <Cabecalho t={t} />
      <FaixaDoErro erro={g.erro} reler={g.reler} onReler={onReler} />
      <Chips rotulo="Onde a conta está" ativo={o.onde} onChange={v => muda({ onde: v as OndeDigitado['onde'] })} itens={[{ id: 'carteira', rotulo: 'Em carteira' }, { id: 'cobranca', rotulo: 'Em cobrança no banco' }, { id: 'antecipado', rotulo: 'Antecipada' }]} />
      <div className="acn-fcad-grade">
        {o.onde !== 'carteira' && <CampoContaDoBanco id="crc-onde-conta" empresa={t.empresa} contas={contas} valor={o.conta_id} onChange={v => muda({ conta_id: v })} />}
        {o.onde === 'antecipado' && <>
          <div className="acn-fcad-campo"><label className="acn-label" htmlFor="crc-ant-dia">Antecipada em</label><input id="crc-ant-dia" className="acn-input" type="date" max={hoje} value={o.antecipado_em} onChange={e => muda({ antecipado_em: e.target.value })} /></div>
          <div className="acn-fcad-campo"><label className="acn-label" htmlFor="crc-ant-liq">Valor que caiu na conta</label><CampoMoeda id="crc-ant-liq" className="acn-input acn-cap-valor" value={o.liquido} onChange={(v: string) => muda({ liquido: v })} /></div>
          <div className="acn-fcad-campo"><label className="acn-label" htmlFor="crc-ant-taxa">Taxa (vazio = a diferença)</label><CampoMoeda id="crc-ant-taxa" className="acn-input acn-cap-valor" value={o.taxa} onChange={(v: string) => muda({ taxa: v })} /></div>
        </>}
        {saindoDaAntecipacao && <div className="acn-fcad-campo"><label className="acn-label" htmlFor="crc-onde-motivo">O que aconteceu (obrigatório)</label><input id="crc-onde-motivo" className="acn-input" value={motivo} onChange={e => setMotivo(e.target.value)} placeholder="Ex.: o banco cobrou de volta" /></div>}
      </div>
      {o.onde === 'antecipado' && liquido > 0 && <div className="acn-fraco">Diferença entre o que falta e o que caiu: {formatarReais(Math.max(0, saldoEmCentavos(t) - centavos(liquido)))}</div>}
    </Janela>
  );
}

// ═══ Aceite e liquidação (órgão público) ══════════════════════════════════════════════════
function JanelaDaEtapa({ tipo, prazo, t, hoje, currentUser, onClose, onGravou, onReler }: PropsDaAcao & { tipo: 'aceite' | 'liquidacao'; prazo: PrazoDoCliente | null }) {
  const atual = tipo === 'aceite' ? t.aceite_dia : t.liquidacao_dia;
  const [dia, setDia] = useState(atual || hoje);
  const [motivo, setMotivo] = useState('');
  const g = useGravacao(currentUser);
  const nome = tipo === 'aceite' ? 'aceite' : 'liquidação';
  const novoVencimento = tipo === 'aceite' ? vencimentoPeloAceite(t, dia, prazo) : null;
  const gravar = async () => {
    const e = tipo === 'aceite' ? erroDoAceite(t, dia, motivo, hoje) : erroDaLiquidacao(t, dia, motivo, hoje);
    if (e) { g.setErro(e); return; }
    const r = await g.gravar({ acao: tipo, id: t.id, atualizado_em: t.atualizado_em, dia, motivo: motivo.trim() }, t);
    if (r) onGravou(`${t.numero}: ${nome} em ${dataBR(dia)}.${novoVencimento ? ` Vencimento ${dataBR(novoVencimento)}.` : ''}`);
  };
  return (
    <Janela titulo={`${atual ? 'Mudar' : 'Anotar'} ${tipo === 'aceite' ? 'o aceite' : 'a liquidação'} — ${t.numero}`} onClose={onClose}
      rodape={<><Botao onClick={onClose}>Voltar</Botao><Botao variante="primario" icone={tipo === 'aceite' ? mdiClipboardCheckOutline : mdiStamper} onClick={gravar} disabled={g.ocupado}>{g.ocupado ? 'Gravando…' : `Gravar ${tipo === 'aceite' ? 'o aceite' : 'a liquidação'}`}</Botao></>}>
      <Cabecalho t={t} />
      <div className="acn-ajuda">{tipo === 'aceite' ? 'O dia em que o órgão deu o aceite da entrega.' : 'O dia em que o órgão liquidou a despesa (reconheceu a dívida).'}</div>
      {tipo === 'aceite' && <div className="acn-ajuda" data-vencimento-pelo-aceite="1">
        {t.situacao !== 'aberto' ? 'A conta já não está aberta: o vencimento não muda.'
          : !prazo ? 'Este cliente ainda não tem prazo: o vencimento não muda. Defina em "Prazo do cliente".'
            : novoVencimento ? <>O vencimento passa a ser <strong>{dataBR(novoVencimento)}</strong> ({prazo.prazo_dias} dias do aceite).</> : null}
      </div>}
      <FaixaDoErro erro={g.erro} reler={g.reler} onReler={onReler} />
      <div className="acn-fcad-grade">
        <div className="acn-fcad-campo"><label className="acn-label" htmlFor="crc-etapa-dia">Dia {tipo === 'aceite' ? 'do aceite' : 'da liquidação'}</label><input id="crc-etapa-dia" className="acn-input" type="date" max={hoje} min={tipo === 'aceite' ? (t.origem === 'manual' ? undefined : t.emissao_dia || undefined) : t.aceite_dia || undefined} value={dia} onChange={e => { setDia(e.target.value); g.setErro(''); }} /></div>
        {atual && <div className="acn-fcad-campo"><label className="acn-label" htmlFor="crc-etapa-motivo">Motivo da mudança (obrigatório)</label><input id="crc-etapa-motivo" className="acn-input" value={motivo} onChange={e => setMotivo(e.target.value)} /></div>}
      </div>
    </Janela>
  );
}

// ═══ Anexar o comprovante depois ══════════════════════════════════════════════════════════
function JanelaDoComprovante({ baixa, t, currentUser, onClose, onGravou, onReler }: PropsDaAcao & { baixa: Baixa }) {
  const g = useGravacao(currentUser);
  const c = useComprovante(t.id);
  const anexar = async () => {
    const e = !c.arquivo ? 'Escolha o arquivo do comprovante.' : erroDoArquivoOpcional(c.arquivo);
    if (e) { g.setErro(e); return; }
    const s = await c.subir();
    if (s.erro) { g.setErro(s.erro); return; }
    const r = await g.gravar({ acao: 'anexar', id: t.id, atualizado_em: t.atualizado_em, baixa_id: baixa.id, comprovante: s.valor, comprovante_nome: c.arquivo!.name }, t);
    if (r) onGravou(`${t.numero}: comprovante anexado.`);
  };
  return (
    <Janela titulo={`Anexar comprovante — ${t.numero}`} onClose={onClose}
      rodape={<><Botao onClick={onClose}>Voltar</Botao><Botao variante="primario" icone={mdiPaperclip} onClick={anexar} disabled={g.ocupado || c.enviando}>{c.enviando ? 'Enviando o arquivo…' : g.ocupado ? 'Gravando…' : 'Anexar'}</Botao></>}>
      <div className="acn-ajuda">Recebimento de <strong>{dataBR(baixa.dia)}</strong>: entrou {reais(baixa.recebido)}. PDF ou imagem de até 20 MB. Depois de anexado não se troca.</div>
      <FaixaDoErro erro={g.erro} reler={g.reler} onReler={onReler} />
      <div className="acn-fcad-grade"><CampoComprovante id="crc-anexo" rotulo="Comprovante" onChange={c.setArquivo} /></div>
    </Janela>
  );
}

// ═══ O prazo de um cliente ════════════════════════════════════════════════════════════════
type PrazoEmEdicao = { documento: string; cliente_nome: string; prazo: PrazoDoCliente | null; orgao?: boolean };
function JanelaDoPrazo({ inicial, currentUser, onClose, onGravou }: { inicial: PrazoEmEdicao; currentUser: UsuarioLogado; onClose: () => void; onGravou: (texto: string) => void }) {
  const [documento, setDocumento] = useState(inicial.documento);
  const [nome, setNome] = useState(inicial.cliente_nome);
  const [prazo, setPrazo] = useState(inicial.prazo ? String(inicial.prazo.prazo_dias) : '30');
  const [sobre, setSobre] = useState(inicial.prazo?.sobrepoe_nota ?? false);
  const [orgao, setOrgao] = useState(inicial.prazo?.orgao_publico ?? inicial.orgao ?? false);
  const g = useGravacao(currentUser);
  const gravar = async () => {
    const e = erroDoPrazo(documento, prazo);
    if (e) { g.setErro(e); return; }
    const r = await g.gravar({ acao: 'prazo', documento: documento.replace(/\D/g, ''), cliente_nome: nome.trim(), prazo_dias: prazo.trim(), sobrepoe_nota: sobre || orgao, orgao_publico: orgao });
    if (r) onGravou(`Prazo de ${nome.trim() || formatarDoc(documento)}: ${prazo} dias.${r.recalculadas ? ` ${r.recalculadas} conta(s) recalculada(s).` : ''}`);
  };
  return (
    <Janela titulo="Prazo do cliente" onClose={onClose}
      rodape={<><Botao onClick={onClose}>Voltar</Botao><Botao variante="primario" icone={mdiClockOutline} onClick={gravar} disabled={g.ocupado}>{g.ocupado ? 'Gravando…' : 'Gravar o prazo'}</Botao></>}>
      <div className="acn-ajuda">O prazo vale para as contas abertas deste cliente que não têm data na nota e para as próximas notas. A data calculada fica <strong>a confirmar</strong>. O que uma pessoa já confirmou não muda. No <strong>órgão público</strong> o prazo conta do aceite: antes dele é só previsão pela emissão.</div>
      {g.erro && <Faixa tom="erro">{g.erro}</Faixa>}
      <div className="acn-fcad-grade">
        <div className="acn-fcad-campo"><label className="acn-label" htmlFor="crc-doc">CNPJ ou CPF</label><input id="crc-doc" className="acn-input" value={documento} onChange={e => setDocumento(e.target.value)} readOnly={!!inicial.documento} /></div>
        <div className="acn-fcad-campo"><label className="acn-label" htmlFor="crc-nome">Cliente</label><input id="crc-nome" className="acn-input" value={nome} onChange={e => setNome(e.target.value)} /></div>
        <div className="acn-fcad-campo"><label className="acn-label" htmlFor="crc-prazo">Prazo em dias, a contar {orgao ? 'do aceite' : 'da emissão'}</label><input id="crc-prazo" className="acn-input" inputMode="numeric" value={prazo} onChange={e => setPrazo(e.target.value.replace(/\D/g, '').slice(0, 3))} /></div>
      </div>
      <label className="acn-check"><input id="crc-orgao" type="checkbox" checked={orgao} onChange={e => setOrgao(e.target.checked)} /> <span>Órgão público (paga depois do aceite)</span></label>
      <label className="acn-check"><input type="checkbox" checked={sobre || orgao} disabled={orgao} onChange={e => setSobre(e.target.checked)} /> <span>Vale mesmo quando a nota traz uma data</span></label>
    </Janela>
  );
}

function JanelaDosPrazos({ prazos, medias, onClose, onEditar }: { prazos: PrazoDoCliente[]; medias: MediaDoCliente[]; onClose: () => void; onEditar: (l: LinhaDePrazo | null) => void }) {
  const linhas = linhasDePrazos(prazos, medias);
  return (
    <Janela titulo="Prazos dos clientes" onClose={onClose} larga rodape={<><Botao onClick={onClose}>Fechar</Botao><Botao variante="primario" icone={mdiPlus} onClick={() => onEditar(null)}>Novo prazo</Botao></>}>
      <div className="acn-ajuda">"Pago em média" é o que o cliente levou de fato nas contas já recebidas: da emissão da nota e, no órgão público, do aceite.</div>
      {!linhas.length ? <div className="acn-ajuda">Nenhum prazo definido e nenhuma conta recebida ainda. Defina pelo botão "Novo prazo" ou pela janela de uma conta.</div> : (
        <div className="acn-rolagem"><table className="acn-tabela acn-densa">
          <thead><tr><th>Cliente</th><th>CNPJ/CPF</th><th className="acn-dir">Prazo</th><th>Pago em média</th><th>Ações</th></tr></thead>
          <tbody>{linhas.map(l => (
            <tr key={l.documento} data-prazo={l.documento}>
              <td>{l.cliente_nome || '—'}{l.prazo?.orgao_publico ? <> <Selo familia="info" ponto={false}>Órgão público</Selo></> : null}</td>
              <td className="acn-nowrap">{formatarDoc(l.documento)}</td>
              <td className="acn-dir acn-num">{l.prazo ? <>{l.prazo.prazo_dias} dias{l.prazo.orgao_publico ? ' do aceite' : l.prazo.sobrepoe_nota ? <div className="acn-fraco">vale sobre a nota</div> : null}</> : '—'}</td>
              <td className={l.media ? undefined : 'acn-fraco'}>{textoDaMedia(l.media)}</td>
              <td><Botao pequeno onClick={() => onEditar(l)}>{l.prazo ? 'Mudar…' : 'Definir…'}</Botao></td>
            </tr>
          ))}</tbody>
        </table></div>
      )}
    </Janela>
  );
}

// ═══ Lançar à mão ═════════════════════════════════════════════════════════════════════════
function JanelaDeLancar({ currentUser, onClose, onGravou }: { currentUser: UsuarioLogado; onClose: () => void; onGravou: (texto: string) => void }) {
  const [m, setM] = useState<ManualDigitado>({ empresa: '', cliente_nome: '', cliente_doc: '', valor: '', vencimento: '', nota_numero: '', servico: true, descricao: '' });
  const g = useGravacao(currentUser);
  const muda = (p: Partial<ManualDigitado>) => setM(x => ({ ...x, ...p }));
  const gravar = async () => {
    const e = erroDoManual(m);
    if (e) { g.setErro(e); return; }
    const r = await g.gravar({ acao: 'manual', ...m, cliente_nome: m.cliente_nome.trim(), cliente_doc: m.cliente_doc.replace(/\D/g, ''), nota_numero: m.nota_numero.trim(), descricao: m.descricao.trim() });
    if (r) onGravou(`${r.numero} lançada.`);
  };
  return (
    <Janela titulo="Lançar conta a receber" onClose={onClose}
      rodape={<><Botao onClick={onClose}>Voltar</Botao><Botao variante="primario" icone={mdiPlus} onClick={gravar} disabled={g.ocupado}>{g.ocupado ? 'Gravando…' : 'Lançar'}</Botao></>}>
      <div className="acn-ajuda">Para o que o arquivo de notas não guarda (nota de serviço, por exemplo) ou outro recebimento. A nota de mercadoria nasce sozinha quando o XML é guardado; se você a lançar aqui antes, o sistema não cria outra.</div>
      {g.erro && <Faixa tom="erro">{g.erro}</Faixa>}
      <Chips rotulo="Quem recebe" ativo={m.empresa} onChange={v => muda({ empresa: v })} itens={OPCOES_DE_EMPRESA.map(o => ({ id: o.valor, rotulo: o.rotulo }))} />
      <div className="acn-fcad-grade">
        <div className="acn-fcad-campo"><label className="acn-label" htmlFor="crc-m-cli">Cliente</label><input id="crc-m-cli" className="acn-input" value={m.cliente_nome} onChange={e => muda({ cliente_nome: e.target.value })} /></div>
        <div className="acn-fcad-campo"><label className="acn-label" htmlFor="crc-m-doc">CNPJ ou CPF (opcional)</label><input id="crc-m-doc" className="acn-input" value={m.cliente_doc} onChange={e => muda({ cliente_doc: e.target.value })} /></div>
        <div className="acn-fcad-campo"><label className="acn-label" htmlFor="crc-m-valor">Valor</label><CampoMoeda id="crc-m-valor" className="acn-input acn-cap-valor" value={m.valor} onChange={(v: string) => muda({ valor: v })} /></div>
        <div className="acn-fcad-campo"><label className="acn-label" htmlFor="crc-m-venc">Vencimento</label><input id="crc-m-venc" className="acn-input" type="date" value={m.vencimento} onChange={e => muda({ vencimento: e.target.value })} /></div>
        <div className="acn-fcad-campo"><label className="acn-label" htmlFor="crc-m-nota">Número da nota (opcional)</label><input id="crc-m-nota" className="acn-input" inputMode="numeric" value={m.nota_numero} onChange={e => muda({ nota_numero: e.target.value.replace(/\D/g, '') })} /></div>
        <div className="acn-fcad-campo"><label className="acn-label" htmlFor="crc-m-desc">Descrição (opcional)</label><input id="crc-m-desc" className="acn-input" value={m.descricao} onChange={e => muda({ descricao: e.target.value })} /></div>
      </div>
      <label className="acn-check"><input type="checkbox" checked={m.servico} onChange={e => muda({ servico: e.target.checked })} /> <span>É nota de serviço</span></label>
    </Janela>
  );
}

// ═══ Notas informadas nas OPs sem XML ═════════════════════════════════════════════════════
function JanelaSemXml({ lido, onClose }: { lido: ReceberLido; onClose: () => void }) {
  return (
    <Janela titulo="Notas sem XML guardado" onClose={onClose} larga
      rodape={<><Botao onClick={onClose}>Fechar</Botao><Botao variante="primario" icone={mdiFileDocumentCheckOutline} onClick={() => abrirComoLink(montarEnderecoDaAba('fiscal', ['conferidor']))}>Soltar XML no Conferidor (Fiscal)</Botao></>}>
      <div className="acn-ajuda">São as notas que o Fiscal informou nas OPs desde {dataBR(lido.inicio)} e que ainda não têm o XML guardado. Sem XML não há conta a receber; a nota de serviço se lança à mão.</div>
      <div className="acn-rolagem"><table className="acn-tabela acn-densa">
        <thead><tr><th>Nota</th><th>Empresa</th><th>Informada em</th><th>OPs</th></tr></thead>
        <tbody>{lido.sem_xml.linhas.map(n => (
          <tr key={`${n.empresa}-${n.servico}-${n.numero}`}>
            <td className="acn-nowrap"><strong>{n.servico ? 'NFS-e' : 'NF'} {n.numero}</strong></td><td>{n.empresa ? rotuloDaEmpresa(n.empresa) : '—'}</td><td className="acn-nowrap">{dataBR(n.dia)}</td><td className="acn-fpro-desc">{n.ops}</td>
          </tr>
        ))}</tbody>
      </table></div>
      {lido.sem_xml.total > lido.sem_xml.linhas.length && <div className="acn-fraco">Mostrando as {lido.sem_xml.linhas.length} mais novas de {lido.sem_xml.total}.</div>}
    </Janela>
  );
}

// ═══ A conta aberta ═══════════════════════════════════════════════════════════════════════
type Passo = 'receber' | 'vencimento' | 'valor' | 'onde' | 'prazo' | 'aceite' | 'liquidacao' | null;

function JanelaDaConta({ t, noFechado, hoje, contas, prazos, medias, apelidos, currentUser, onClose, onMudou, onAbrirBordero }: {
  onAbrirBordero: (id: string) => void; t: ContaReceber; noFechado: NoFechamento | null; hoje: string; contas: Contas; prazos: PrazoDoCliente[]; medias: MediaDoCliente[]; apelidos: Record<string, string>; currentUser: UsuarioLogado; onClose: () => void; onMudou: (texto: string, tom?: Tom) => void;
}) {
  const [detalhe, setDetalhe] = useState<{ t: ContaReceber | null; erro: string } | null>(null);
  const [passo, setPasso] = useState<Passo>(null);
  const [anexarEm, setAnexarEm] = useState<Baixa | null>(null);
  const [erro, setErro] = useState('');
  const g = useGravacao(currentUser);
  const ler = useCallback(async () => {
    const r = await lerReceberDoBanco([t.id]);
    const achada = r.lido?.titulos[0] ?? null;
    setDetalhe({ t: achada, erro: r.erro || (r.lido && !achada ? 'a conta não foi encontrada' : '') });
  }, [t.id]);
  useEffect(() => { void ler(); }, [ler]);
  const baixas = detalhe?.t?.baixas ?? [];
  const historico = detalhe?.t?.historico ?? [];
  const acao: PropsDaAcao = { t, hoje, currentUser, onClose: () => setPasso(null), onReler: () => { setPasso(null); onMudou('', 'info'); }, onGravou: texto => { setPasso(null); onMudou(texto); } };
  const comMotivo = async (pedido: PedidoDoReceber, pergunta: string, feito: string) => {
    const motivo = await pedirTexto(pergunta);
    if (motivo == null) return;
    const e = erroDoMotivo(String(motivo));
    if (e) { setErro(e); return; }
    setErro('');
    const r = await g.gravar({ ...pedido, id: t.id, atualizado_em: t.atualizado_em, motivo: String(motivo).trim() }, t);
    if (r) onMudou(feito);
  };
  const temDinheiro = t.recebido > 0 || t.retido > 0 || t.desconto > 0 || t.onde === 'antecipado';
  const reservada = reservadaNoBordero(t);
  const prazoDoCliente = prazos.find(p => p.documento === t.cliente_doc) ?? null;
  const media = medias.find(m => m.documento === t.cliente_doc) ?? null;
  const abrirPasso = (p: Passo) => { setErro(''); setPasso(p); };
  return (
    <>
      <Janela titulo={`${t.numero} — ${t.cliente_nome}`} onClose={onClose} larga rodape={<Botao onClick={onClose}>Fechar</Botao>}>
        {t.nota_cancelada_com_recebimento && <Faixa tom="erro">A nota desta conta foi cancelada na Fazenda, mas há dinheiro recebido ou antecipado. Confira e resolva.</Faixa>}
        {noFechado && <Faixa tom={noFechado.chegouDepois && t.situacao !== 'cancelado' ? 'erro' : 'info'}>{fraseDoMesFechado(noFechado, 'receber')}</Faixa>}
        {t.xml_guardado && aberta(t) && <Faixa tom="atencao">O XML desta nota já está guardado e o sistema não criou outra conta. Se o valor ou as parcelas forem outros, cancele esta conta e use <strong>Conferir com as notas</strong>.</Faixa>}
        {reservada && <Faixa tom="atencao" acao={<Botao pequeno onClick={() => onAbrirBordero(t.bordero_id!)}>Abrir o {t.bordero}</Botao>}>Esta conta está no borderô <strong>{t.bordero}</strong>, ainda não creditado: para receber, cancelar, mudar o valor ou o lugar, tire-a do borderô antes.</Faixa>}
        {(erro || g.erro) && <Faixa tom="erro" acao={g.reler ? <Botao pequeno onClick={() => onMudou('', 'info')}>Ler de novo</Botao> : undefined}>{erro || g.erro}</Faixa>}
        <dl className="acn-fcad-dados">
          <div><dt>Empresa</dt><dd>{rotuloDaEmpresa(t.empresa)}</dd></div>
          <div><dt>Cliente</dt><dd>{t.cliente_nome}{t.cliente_doc ? ` · ${formatarDoc(t.cliente_doc)}` : ''}{t.entre_empresas ? ' · entre as empresas do grupo' : ''}{t.orgao ? <> <Selo familia="info" ponto={false}>Órgão público</Selo></> : null}</dd></div>
          <div><dt>Nota</dt><dd>{textoDaNota(t)}{t.emissao_dia ? ` · emitida em ${dataBR(t.emissao_dia)}` : ''}</dd></div>
          <div><dt>Vencimento</dt><dd>{t.vencimento ? dataBR(t.vencimento) : 'sem data'} <Selo familia={seloDaConta(t, hoje).familia} ponto={false}>{seloDaConta(t, hoje).texto}</Selo></dd></div>
          <div><dt>Valor</dt><dd>{reais(t.valor)}{t.valor_a_confirmar ? <> <Selo familia="atencao" ponto={false}>Valor a confirmar</Selo></> : null}</dd></div>
          <div><dt>Falta receber</dt><dd><strong>{formatarReais(saldoEmCentavos(t))}</strong></dd></div>
          {t.bordero && !reservada && t.onde === 'antecipado' && <div><dt>Borderô</dt><dd><Botao pequeno variante="discreto" onClick={() => onAbrirBordero(t.bordero_id!)}>{t.bordero}</Botao></dd></div>}
          <div><dt>Onde está</dt><dd>{textoDoOnde(t, apelidos)}{t.onde === 'antecipado' ? ` · ${dataBR(t.antecipado_em)}: caiu ${reais(t.antecipacao_liquido || 0)}, taxa ${reais(t.antecipacao_taxa || 0)}` : ''}</dd></div>
          {t.descricao && <div><dt>Descrição</dt><dd>{t.descricao}</dd></div>}
          {t.cancelado_motivo && <div><dt>Cancelada</dt><dd>{t.cancelado_motivo}</dd></div>}
        </dl>

        {aberta(t) && <div className="acn-fcad-barra" data-acoes-da-conta="1">
          <Botao pequeno variante="primario" icone={mdiCashCheck} disabled={reservada} onClick={() => { setErro(''); setPasso('receber'); }}>Registrar recebimento</Botao>
          <Botao pequeno variante={t.vencimento_a_confirmar ? 'primario' : 'secundario'} icone={mdiCalendarCheck} onClick={() => { setErro(''); setPasso('vencimento'); }}>{t.vencimento_a_confirmar ? 'Confirmar o vencimento' : 'Mudar o vencimento'}</Botao>
          {(t.valor_a_confirmar || t.origem === 'manual') && <Botao pequeno variante={t.valor_a_confirmar ? 'primario' : 'secundario'} icone={mdiPencil} disabled={reservada} onClick={() => { setErro(''); setPasso('valor'); }}>{t.valor_a_confirmar ? 'Confirmar o valor' : 'Corrigir o valor'}</Botao>}
          <Botao pequeno icone={mdiBankOutline} disabled={reservada} onClick={() => { setErro(''); setPasso('onde'); }}>Onde está…</Botao>
          {t.cliente_doc && <Botao pequeno icone={mdiClockOutline} onClick={() => abrirPasso('prazo')}>Prazo do cliente…</Botao>}
          <Botao pequeno icone={mdiCancel} disabled={g.ocupado || temDinheiro || reservada} title={temDinheiro ? 'Com dinheiro recebido ou antecipado não se cancela' : undefined}
            onClick={() => comMotivo({ acao: 'cancelar' }, 'Por que cancelar esta conta?', `${t.numero} cancelada.`)}>Cancelar a conta</Botao>
        </div>}
        {t.situacao === 'cancelado' && t.cancelado_origem === 'pessoa' && <div className="acn-fcad-barra"><Botao pequeno icone={mdiUndo} disabled={g.ocupado} onClick={() => comMotivo({ acao: 'reabrir' }, 'Por que reabrir esta conta?', `${t.numero} reaberta.`)}>Reabrir</Botao></div>}

        {(t.orgao || t.aceite_dia) && (
          <div className="acn-quadro" data-no-orgao="1">
            <div className="acn-quadro-titulo">No órgão</div>
            <ol className="acn-crc-etapas">
              {etapasNoOrgao(t, baixas).map(e => (
                <li key={e.rotulo} className={e.dia ? 'feita' : undefined} data-etapa={e.rotulo}><span>{e.rotulo}</span><strong>{e.dia ? dataBR(e.dia) : '—'}</strong>{e.dias != null && <span className="acn-fraco">{e.dias} dia(s) depois</span>}</li>
              ))}
            </ol>
            {media && <div className="acn-fraco">Este cliente, em média: {textoDaMedia(media)}.</div>}
            {t.situacao !== 'cancelado' && <div className="acn-fcad-barra">
              <Botao pequeno variante={t.aceite_dia ? 'secundario' : 'primario'} icone={mdiClipboardCheckOutline} onClick={() => abrirPasso('aceite')}>{t.aceite_dia ? 'Mudar o aceite' : 'Anotar o aceite'}</Botao>
              {t.aceite_dia && <Botao pequeno icone={mdiStamper} onClick={() => abrirPasso('liquidacao')}>{t.liquidacao_dia ? 'Mudar a liquidação' : 'Anotar a liquidação'}</Botao>}
              {t.liquidacao_dia
                ? <Botao pequeno variante="discreto" icone={mdiUndo} disabled={g.ocupado} onClick={() => comMotivo({ acao: 'liquidacao', dia: '' }, 'Por que desfazer a liquidação?', `${t.numero}: liquidação desfeita.`)}>Desfazer a liquidação</Botao>
                : t.aceite_dia && <Botao pequeno variante="discreto" icone={mdiUndo} disabled={g.ocupado} onClick={() => comMotivo({ acao: 'aceite', dia: '' }, 'Por que desfazer o aceite?', `${t.numero}: aceite desfeito.`)}>Desfazer o aceite</Botao>}
            </div>}
          </div>
        )}

        <div className="acn-quadro">
          <div className="acn-quadro-titulo">Recebimentos</div>
          {!detalhe ? <div className="acn-ajuda">Lendo…</div>
            : detalhe.erro ? <Faixa tom="atencao" acao={<Botao pequeno onClick={ler}>Tentar de novo</Botao>}>Não foi possível ler os recebimentos ({detalhe.erro}).</Faixa>
              : !baixas.length ? <div className="acn-ajuda">Nenhum recebimento.</div>
                : <ul className="acn-cap-historico">{baixas.map(b => (
                  <li key={b.id} data-baixa="1">
                    <span className={b.estornada_em ? 'acn-fraco' : undefined}><strong>{dataBR(b.dia)}</strong> · entrou {reais(b.recebido)}{b.retido ? ` · retido ${reais(b.retido)}` : ''}{b.desconto ? ` · desconto ${reais(b.desconto)}` : ''}{b.juros ? ` · juros ${reais(b.juros)}` : ''} · {apelidos[b.conta_id] || 'banco'} · {b.por || '—'}{b.observacao ? ` · ${b.observacao}` : ''}</span>
                    {b.comprovante ? <span><LinkDeArquivo valor={b.comprovante} nome={b.comprovante_nome || 'comprovante'}>{b.comprovante_nome || 'comprovante'}</LinkDeArquivo></span>
                      : !b.estornada_em && t.situacao !== 'cancelado' && <span><Botao pequeno variante="discreto" icone={mdiPaperclip} onClick={() => { setErro(''); setAnexarEm(b); }}>Anexar comprovante</Botao></span>}
                    {b.estornada_em ? <span className="acn-fraco">Estornado: {b.estorno_motivo}</span>
                      : t.situacao !== 'cancelado' && <span><Botao pequeno variante="discreto" icone={mdiUndo} disabled={g.ocupado} onClick={() => comMotivo({ acao: 'estornar', baixa_id: b.id }, 'Por que estornar este recebimento?', `${t.numero}: recebimento estornado.`)}>Estornar</Botao></span>}
                  </li>
                ))}</ul>}
        </div>

        <div className="acn-quadro">
          <div className="acn-quadro-titulo">Histórico</div>
          {!detalhe ? <div className="acn-ajuda">Lendo o histórico…</div> : !historico.length ? <div className="acn-ajuda">Sem registros.</div>
            : <ul className="acn-cap-historico">{[...historico].reverse().map((h, i) => <li key={i}><span className="acn-fraco">{quando(h.em)} · {h.por}</span><span>{h.texto}</span></li>)}</ul>}
        </div>
      </Janela>
      {passo === 'receber' && <JanelaDoRecebimento {...acao} contas={contas} />}
      {passo === 'vencimento' && <JanelaDoVencimento {...acao} />}
      {passo === 'valor' && <JanelaDoValor {...acao} />}
      {passo === 'onde' && <JanelaDoOnde {...acao} contas={contas} />}
      {passo === 'prazo' && <JanelaDoPrazo inicial={{ documento: t.cliente_doc || '', cliente_nome: t.cliente_nome, prazo: prazoDoCliente, orgao: t.orgao }} currentUser={currentUser}
        onClose={() => setPasso(null)} onGravou={texto => { setPasso(null); onMudou(texto); }} />}
      {(passo === 'aceite' || passo === 'liquidacao') && <JanelaDaEtapa {...acao} tipo={passo} prazo={prazoDoCliente} />}
      {anexarEm && <JanelaDoComprovante {...acao} baixa={anexarEm} onClose={() => setAnexarEm(null)} onReler={() => { setAnexarEm(null); onMudou('', 'info'); }} onGravou={texto => { setAnexarEm(null); onMudou(texto); }} />}
    </>
  );
}

// ═══ A aba ═════════════════════════════════════════════════════════════════════════════════
export default function ContasAReceberTela({ currentUser }: { currentUser: UsuarioLogado }) {
  const [lida, setLida] = useState<{ lido: ReceberLido | null; erro: string } | null>(null);
  const [contas, setContas] = useState<Contas>({ contas: [], erro: '' });
  const [carregando, setCarregando] = useState(true);
  const [mostrarTxt, setMostrar] = useFiltroNoEndereco({ tela: 'financeiro', aba: 'contas_a_receber', chave: 'mostrar', padrao: 'abertas', validar: v => (MOSTRAR as string[]).includes(v) });
  const [empresaTxt, setEmpresa] = useFiltroNoEndereco({ tela: 'financeiro', aba: 'contas_a_receber', chave: 'empresa', padrao: TODAS_AS_EMPRESAS, validar: v => filtroDeEmpresaValido(v) });
  const mostrar = mostrarTxt as Mostrar;
  const empresa = empresaTxt as FiltroDeEmpresa;
  const [busca, setBusca] = useState('');
  const [aberto, setAberto] = useState<string | null>(null);
  const [aviso, setAviso] = useState<{ tom: Tom; texto: string } | null>(null);
  const [janela, setJanela] = useState<'lancar' | 'prazos' | 'semxml' | 'focco' | null>(null);
  const [bordero, setBordero] = useState<PassoDoBordero | null>(null);
  const [prazoEmEdicao, setPrazoEmEdicao] = useState<PrazoEmEdicao | null>(null);
  const [conferindo, setConferindo] = useState(false);
  const [fechamentos, setFechamentos] = useState<{ lista: Fechamento[]; erro: boolean }>({ lista: [], erro: false });

  const carregar = useCallback(async () => {
    setCarregando(true);
    const [l, c, fc] = await Promise.all([lerReceberDoBanco(), lerContasDoReceber(),
      lerFechamentos().then(lista => ({ lista, erro: false }), () => ({ lista: [] as Fechamento[], erro: true }))]);
    setLida(l); setContas(c); setFechamentos(fc); setCarregando(false);
  }, []);
  useEffect(() => { void carregar(); }, [carregar]);

  const lido = lida?.lido ?? null;
  const hoje = lido?.hoje || hojeISO();
  const todos = useMemo(() => lido?.titulos ?? [], [lido]);
  const apelidos = useMemo(() => Object.fromEntries(contas.contas.map(c => [c.id, c.apelido])), [contas]);
  const resumo = useMemo(() => resumoDoReceber(todos, hoje, empresa), [todos, hoje, empresa]);
  const filtradas = useMemo(() => ordenarContas(filtrarContas(todos, { mostrar, empresa, busca, hoje })), [todos, mostrar, empresa, busca, hoje]);
  const semLeitura = !lido;
  const contaAberta = aberto ? todos.find(t => t.id === aberto) ?? null : null;
  // o pé da lista: com "Todas" as empresas não soma o que é entre ACN e DETECH (regra dos dois CNPJ) e diz quando há antecipada dentro, que o cartão "A receber" deixa de fora
  const entreAsDuas = empresa === TODAS_AS_EMPRESAS ? filtradas.filter(t => t.entre_empresas).length : 0;
  const antecipadasNaLista = filtradas.filter(t => aberta(t) && t.onde === 'antecipado').length;
  const somaDaLista = filtradas.reduce((s, t) => s + (entreAsDuas && t.entre_empresas ? 0 : saldoEmCentavos(t)), 0);
  const mudou = (texto: string, tom: Tom = 'ok') => { setAberto(null); setJanela(null); setPrazoEmEdicao(null); setAviso(texto ? { tom, texto } : null); void carregar(); };
  // no borderô as janelas ficam abertas: só a lista de contas por trás é relida
  const mudouNoBordero = (texto: string, tom: Tom = 'ok') => { setAviso(texto ? { tom, texto } : null); void carregar(); };

  const conferir = async () => {
    if (conferindo || !(await confirmar('Conferir com todas as notas emitidas guardadas? O sistema cria o que faltou e cancela o que a nota não justifica mais. O que já tem dinheiro recebido não é cancelado.'))) return;
    setConferindo(true); setAviso(null);
    const r = await refazerReceber();
    setConferindo(false);
    if (!r.ok) { setAviso({ tom: 'erro', texto: `Não foi possível conferir com as notas: ${r.erro}` }); return; }
    setAviso({ tom: r.naoLidas ? 'atencao' : 'ok', texto: `${r.notas} nota(s) conferida(s): ${r.criados} conta(s) criada(s) e ${r.cancelados} cancelada(s).${r.naoLidas ? ` ${r.naoLidas} XML não se deixou ler.` : ''}` });
    await carregar();
  };

  const exportar = () => baixarPlanilha('Contas_a_receber', [{
    nome: 'Contas', colunas: [{ rotulo: 'Conta' }, { rotulo: 'Empresa' }, { rotulo: 'Cliente', largura: 34 }, { rotulo: 'CNPJ/CPF', largura: 20 }, { rotulo: 'Nota', largura: 24 }, { rotulo: 'Emissão', largura: 12 },
      { rotulo: 'Vencimento', largura: 12 }, { rotulo: 'Situação', largura: 26 }, { rotulo: 'Onde está', largura: 26 }, { rotulo: 'Valor', formato: 'moeda' as const }, { rotulo: 'Falta receber', formato: 'moeda' as const }, { rotulo: 'Retido', formato: 'moeda' as const }, { rotulo: 'Órgão público' }, { rotulo: 'Aceite', largura: 12 }, { rotulo: 'Liquidação', largura: 12 }, { rotulo: 'Borderô' }],
    linhas: filtradas.map(t => [t.numero, rotuloDaEmpresa(t.empresa), t.cliente_nome, formatarDoc(t.cliente_doc), textoDaNota(t), dataBR(t.emissao_dia), dataBR(t.vencimento), seloDaConta(t, hoje).texto, textoDoOnde(t, apelidos),
      t.valor, saldoEmCentavos(t) / 100, t.retido, t.orgao ? 'Sim' : '', t.aceite_dia ? dataBR(t.aceite_dia) : '', t.liquidacao_dia ? dataBR(t.liquidacao_dia) : '', t.bordero || '']),
  }]);

  // o número é também o filtro (identidade visual, etapa 2, como nas Contas a pagar): clicar de novo volta ao que está em aberto
  const numero = (chave: string, filtro: Mostrar, rotulo: string, familia: 'erro' | 'atencao' | 'info' | 'ok' | null, valor: string, detalhe: string, alerta = false) => {
    const ligado = mostrar === filtro;
    return (
      <button type="button" className={`acn-kpi clicavel${ligado ? ' acn-cap-ligado' : ''}${alerta && !semLeitura ? ' acn-cap-alerta' : ''}`} data-kpi={chave} aria-pressed={ligado} onClick={() => setMostrar(ligado ? 'abertas' : filtro)}>
        <span className="rot">{familia && <i data-acn-familia={familia} />}{rotulo}</span><span className="val acn-num">{semLeitura ? '—' : valor}</span><span className="sub">{semLeitura ? 'sem leitura' : detalhe}</span>
      </button>
    );
  };

  return (
    <div className="acn-cap" data-contas-a-receber="1">
      <div className="acn-fcad-barra acn-cap-topo">
        <Botao pequeno icone={mdiRefresh} onClick={carregar} disabled={carregando}>Atualizar</Botao>
        <div className="acn-cap-acoes">
          <Botao pequeno icone={mdiFileDocumentCheckOutline} onClick={conferir} disabled={conferindo || carregando} title="Refaz as contas a partir de todas as notas emitidas guardadas">{conferindo ? 'Conferindo…' : 'Conferir com as notas'}</Botao>
          <Botao pequeno icone={mdiDownload} onClick={exportar} disabled={carregando || !filtradas.length}>Baixar planilha</Botao>
          <Botao pequeno icone={mdiClockOutline} onClick={() => { setAviso(null); setJanela('prazos'); }} disabled={semLeitura}>Prazos dos clientes</Botao>
          <Botao pequeno icone={mdiBankTransfer} onClick={() => { setAviso(null); setBordero({ modo: 'lista' }); }} disabled={semLeitura} title="Antecipação: as contas que vão juntas ao banco">Borderôs</Botao>
          <Botao pequeno variante="primario" icone={mdiPlus} onClick={() => { setAviso(null); setJanela('lancar'); }} disabled={semLeitura}>Lançar conta a receber</Botao>
          <Botao pequeno icone={mdiUpload} onClick={() => { setAviso(null); setJanela('focco'); }} disabled={semLeitura}>Carregar do Focco</Botao>
        </div>
      </div>
      <details className="acn-cap-como">
        <summary>Como funciona</summary>
        <div className="acn-ajuda">As contas nascem sozinhas do <strong>XML das notas emitidas</strong> guardado no Conferidor do Fiscal (cada parcela; a nota sem parcela vira uma conta). Sem data na nota, vale o <strong>prazo do cliente</strong>. A nota de serviço se lança à mão. No <strong>órgão público</strong> (marcado no prazo do cliente ou no cadastro fiscal), anote o <strong>aceite</strong> e a <strong>liquidação</strong>: o vencimento passa a contar do aceite. O que venceu antes de {dataBR(lido?.inicio || '2026-12-01')} fica em <strong>Antes do início</strong>, fora dos totais.</div>
      </details>
      {lida?.erro && <Faixa tom="erro" acao={<Botao pequeno onClick={carregar}>Tentar de novo</Botao>}>Não foi possível ler as contas a receber ({lida.erro}).</Faixa>}
      {aviso && aviso.texto && <Faixa tom={aviso.tom}>{aviso.texto}</Faixa>}
      {!semLeitura && resumo.semAceite > 0 && (
        <Faixa tom="erro" acao={<Botao pequeno onClick={() => setMostrar('semaceite')}>Ver as sem aceite</Botao>}>{resumo.semAceite} conta(s) de órgão público sem aceite há mais de {DIAS_SEM_ACEITE} dias. Cobre o aceite e anote o dia na conta.</Faixa>
      )}
      {lido && lido.sem_xml.total > 0 && (
        <Faixa tom="atencao" acao={<Botao pequeno onClick={() => setJanela('semxml')}>Ver quais</Botao>}>{lido.sem_xml.total} nota(s) informada(s) nas OPs ainda não têm o XML guardado: enquanto isso não há conta a receber delas.</Faixa>
      )}

      <div className="acn-cap-numeros">
        {numero('areceber', 'abertas', 'A receber', null, formatarReais(resumo.aReceber.centavos), `${resumo.aReceber.qtd} conta(s)`)}
        {numero('vencidas', 'vencidas', 'Vencidas', 'erro', formatarReais(resumo.vencidas.centavos), `${resumo.vencidas.qtd} conta(s)`, resumo.vencidas.qtd > 0)}
        {numero('sete', 'sete', 'Próximos 7 dias', 'atencao', formatarReais(resumo.sete.centavos), `${resumo.sete.qtd} conta(s)`)}
        {numero('antecipadas', 'antecipadas', 'Antecipadas', 'info', formatarReais(resumo.antecipadas.centavos), `${resumo.antecipadas.qtd} conta(s), fora do "a receber"`)}
        {numero('confirmar', 'confirmar', 'A confirmar', resumo.confirmar ? 'erro' : 'ok', String(resumo.confirmar), 'sem data, data ou valor', resumo.confirmar > 0)}
      </div>

      <div className="acn-fcad-barra acn-cap-filtros">
        <div className="acn-cmp-busca-geral"><Icone path={mdiMagnify} size={14} /><input className="acn-input" type="search" value={busca} onChange={e => setBusca(e.target.value)} aria-label="Buscar conta" placeholder="Cliente, CNPJ, nota, conta…" /></div>
        <select className="acn-input" aria-label="Mostrar" value={mostrar} onChange={e => setMostrar(e.target.value)}>
          {MOSTRAR.map(m => {
            const n = semLeitura ? null : m === 'vencidas' ? resumo.vencidas.qtd : m === 'confirmar' ? resumo.confirmar : null;
            return <option key={m} value={m}>{ROTULO_DO_MOSTRAR[m]}{n ? ` (${n})` : ''}</option>;
          })}
        </select>
        <select className="acn-input" aria-label="Quem recebe" value={empresa} onChange={e => setEmpresa(e.target.value)}>
          {OPCOES_DO_FILTRO_DE_EMPRESA.map(o => <option key={o.id} value={o.id}>{o.id === TODAS_AS_EMPRESAS ? 'Todas as empresas' : o.rotulo}</option>)}
        </select>
      </div>
      {!semLeitura && (
        <div className="acn-cap-rodape">
          <div className="acn-cap-empresas" data-total-por-empresa="1">
            <span className="acn-fraco">A receber por empresa:</span>
            {resumo.porEmpresa.length ? resumo.porEmpresa.map(e => <span key={e.empresa}><strong>{rotuloDaEmpresa(e.empresa)}</strong> {somaEmTexto(e.aReceber)}</span>) : <span>nada em aberto</span>}
            {empresa === TODAS_AS_EMPRESAS && todos.some(t => t.entre_empresas && aberta(t)) && <span className="acn-fraco">o que é entre ACN e DETECH fica fora do somado</span>}
          </div>
        </div>
      )}
      {filtradas.length > LIMITE_NA_TELA && <Faixa tom="atencao">Mostrando as {LIMITE_NA_TELA} primeiras de {filtradas.length}. Use a busca; a planilha leva todas.</Faixa>}

      {fechamentos.erro && <Faixa tom="erro" acao={<Botao pequeno onClick={carregar}>Tentar de novo</Botao>}>Não foi possível conferir os meses fechados: a marca de mês fechado não aparece (a trava continua valendo ao gravar).</Faixa>}
      <div className="acn-rolagem">
        <table className="acn-tabela acn-densa acn-cap-tabela">
          <thead><tr><th>Conta</th><th>Cliente</th><th>Nota</th><th>Empresa</th><th>Vencimento</th><th>Situação</th><th className="acn-dir">Falta receber</th><th>Ações</th></tr></thead>
          <tbody>
            {filtradas.slice(0, LIMITE_NA_TELA).map(t => (
              <tr key={t.id} data-conta={t.numero} className={t.situacao === 'cancelado' ? 'acn-cap-cancelado' : vencida(t, hoje) ? 'acn-cap-vencido' : undefined}>
                <td className="acn-nowrap"><strong>{t.numero}</strong></td>
                <td className="acn-fpro-desc">{t.cliente_nome}<div className="acn-fraco">{formatarDoc(t.cliente_doc)}{t.entre_empresas ? ' · entre as empresas do grupo' : ''}</div></td>
                <td className="acn-nowrap">{textoDaNota(t)}{t.xml_guardado && aberta(t) ? <div><Selo familia="atencao" ponto={false}>XML guardado</Selo></div> : null}</td>
                <td>{rotuloDaEmpresa(t.empresa)}</td>
                <td className="acn-nowrap">{t.vencimento ? dataBR(t.vencimento) : '—'}</td>
                <td><Selo familia={seloDaConta(t, hoje).familia} ponto={false}>{seloDaConta(t, hoje).texto}</Selo>{passoNoOrgao(t) ? <div className="acn-fraco">{passoNoOrgao(t)}</div> : null}{t.situacao !== 'cancelado' && noMesFechado(mesDaContaAReceber(t), t.criado_em, fechamentos.lista)?.chegouDepois && <div><Selo familia="erro" ponto={false}>{SELO_CHEGOU_DEPOIS}</Selo></div>}{reservadaNoBordero(t) ? <div className="acn-fraco">No borderô {t.bordero}</div> : null}{t.onde !== 'carteira' ? <div className="acn-fraco">{t.onde === 'antecipado' ? apelidos[t.conta_id || ''] || 'banco' : textoDoOnde(t, apelidos)}</div> : null}</td>
                <td className="acn-dir acn-num acn-nowrap">{formatarReais(saldoEmCentavos(t))}{temParcial(t) ? <div className="acn-fraco">de {reais(t.valor)}</div> : null}</td>
                <td><div className="acn-fcad-acoes"><Botao pequeno variante={t.vencimento_a_confirmar && aberta(t) && !t.antes_do_inicio ? 'primario' : 'secundario'} onClick={() => { setAviso(null); setAberto(t.id); }}>Abrir…</Botao></div></td>
              </tr>
            ))}
            {!filtradas.length && <tr><td colSpan={8} className="acn-centro acn-fraco">{carregando ? 'Lendo as contas a receber…' : semLeitura ? 'As contas a receber não foram lidas.' : !todos.length ? 'Nenhuma conta ainda: elas nascem do XML das notas emitidas guardadas.' : 'Nenhuma conta com esse filtro.'}</td></tr>}
          </tbody>
          {filtradas.length > 0 && <tfoot><tr className="acn-linha-total"><td colSpan={6}>{filtradas.length} conta(s) · {ROTULO_DO_MOSTRAR[mostrar].toLowerCase()}{empresa !== TODAS_AS_EMPRESAS ? ` · ${rotuloDaEmpresa(empresa)}` : ''}{antecipadasNaLista ? ` · inclui ${antecipadasNaLista} antecipada(s)` : ''}{entreAsDuas ? ` · sem somar ${entreAsDuas} entre ACN e DETECH` : ''}</td><td className="acn-dir acn-num acn-nowrap">{formatarReais(somaDaLista)}</td><td /></tr></tfoot>}
        </table>
      </div>

      {contaAberta && <JanelaDaConta key={contaAberta.id + contaAberta.atualizado_em} t={contaAberta} noFechado={noMesFechado(mesDaContaAReceber(contaAberta), contaAberta.criado_em, fechamentos.lista)} hoje={hoje} contas={contas} prazos={lido?.prazos ?? []} medias={lido?.medias ?? []} apelidos={apelidos} currentUser={currentUser} onClose={() => setAberto(null)} onMudou={mudou} onAbrirBordero={id => { setAberto(null); setBordero({ modo: 'ver', id }); }} />}
      {bordero && <BorderosTela passo={bordero} titulos={todos} contas={contas} apelidos={apelidos} hoje={hoje} currentUser={currentUser} onPasso={setBordero} onMudou={mudouNoBordero} />}
      {janela === 'lancar' && <JanelaDeLancar currentUser={currentUser} onClose={() => setJanela(null)} onGravou={mudou} />}
      {janela === 'prazos' && !prazoEmEdicao && <JanelaDosPrazos prazos={lido?.prazos ?? []} medias={lido?.medias ?? []} onClose={() => setJanela(null)} onEditar={l => setPrazoEmEdicao({ documento: l?.documento ?? '', cliente_nome: l?.cliente_nome ?? '', prazo: l?.prazo ?? null })} />}
      {prazoEmEdicao && <JanelaDoPrazo inicial={prazoEmEdicao} currentUser={currentUser} onClose={() => setPrazoEmEdicao(null)} onGravou={mudou} />}
      {janela === 'semxml' && lido && <JanelaSemXml lido={lido} onClose={() => setJanela(null)} />}
      {janela === 'focco' && <JanelaDaCargaDoFocco tipo="receber" currentUser={currentUser} onClose={() => setJanela(null)} onFeito={() => { void carregar(); }} />}
    </div>
  );
}
