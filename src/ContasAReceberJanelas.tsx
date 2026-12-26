// As janelas das Contas a receber: registrar o recebimento, vencimento, valor, onde a conta está, aceite e liquidação, comprovante, prazos dos clientes, lançar à mão e as notas sem XML.
// Saíram do ContasAReceberTela.tsx em 26/12/2026 (visual novo, etapa 20), sem mudar regra nem gravação. Regras em ContasAReceber.ts, leitura e gravação em ContasAReceberDados.ts.
import { useRef, useState } from 'react';
import { mdiPlus, mdiCashCheck, mdiCalendarCheck, mdiBankOutline, mdiFileDocumentCheckOutline, mdiClockOutline, mdiPencil, mdiClipboardCheckOutline, mdiStamper, mdiPaperclip } from '@mdi/js';
import { Botao, Chips, Faixa, Selo } from './Interface';
import { CampoMoeda } from './CampoMoeda';
import { abrirComoLink } from './EnderecoDoNavegador';
import { montarEnderecoDaAba } from './Rotas';
import { OPCOES_DE_EMPRESA, rotuloDaEmpresa } from './Empresas';
import {
  erroDaLiquidacao, erroDoAceite, erroDoArquivoOpcional, linhasDePrazos, textoDaMedia, vencimentoPeloAceite, centavos, dataBR, erroDaBaixa, erroDoManual, erroDoMotivo, erroDoOnde, erroDoPrazo,
  faltaDepois, formatarDoc, formatarReais, saldoEmCentavos, temParcial, textoDaNota,
  type Baixa, type BaixaDigitada, type ContaReceber, type LinhaDePrazo, type ManualDigitado, type MediaDoCliente, type OndeDigitado, type PrazoDoCliente, type ReceberLido,
} from './ContasAReceber';
import { enviarComprovanteDoReceber, gravarReceber, type PedidoDoReceber } from './ContasAReceberDados';
import { Janela, CampoContaDoBanco, type ContasDoReceber } from './JanelaDoReceber';
import type { UsuarioLogado } from './UsuarioLogado';

export const reais = (v: number) => formatarReais(centavos(v));
export const quando = (iso: string) => { const d = new Date(iso); return Number.isNaN(d.getTime()) ? iso : d.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }); };

type Contas = ContasDoReceber;

/** O que toda janela que grava tem: chama o banco uma vez só, mostra a recusa e oferece ler de novo quando a conta mudou. */
export function useGravacao(currentUser: UsuarioLogado, aoRecusar?: (erro: string) => void) {
  const [erro, setErro] = useState('');
  const [reler, setReler] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const gravar = async (pedido: PedidoDoReceber, antes?: { id: string; numero: string }) => {
    if (ocupado) return null;
    setErro(''); setReler(false); setOcupado(true);
    const r = await gravarReceber(pedido, currentUser, antes);
    setOcupado(false);
    if (!r.ok) { setErro(r.erro); setReler(r.reler); aoRecusar?.(r.erro); return null; }
    return r;
  };
  return { erro, setErro, reler, ocupado, gravar };
}
const FaixaDoErro = ({ erro, reler, onReler }: { erro: string; reler: boolean; onReler: () => void }) =>
  erro ? <Faixa tom="erro" acao={reler ? <Botao pequeno onClick={onReler}>Fechar e ler de novo</Botao> : undefined}>{erro}</Faixa> : null;

const Cabecalho = ({ t }: { t: ContaReceber }) => (
  <div className="acn-ajuda">{t.cliente_nome} · {textoDaNota(t)} · <strong>{reais(t.valor)}</strong>{temParcial(t) ? <> · falta <strong>{formatarReais(saldoEmCentavos(t))}</strong></> : null}</div>
);

export type PropsDaAcao = { t: ContaReceber; hoje: string; currentUser: UsuarioLogado; onClose: () => void; onGravou: (texto: string) => void; onReler: () => void };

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
export function JanelaDoRecebimento({ t, hoje, contas, currentUser, onClose, onGravou, onReler }: PropsDaAcao & { contas: Contas }) {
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
      rodape={<><Botao variante="primario" icone={mdiCashCheck} onClick={registrar} disabled={g.ocupado || c.enviando}>{c.enviando ? 'Enviando o arquivo…' : g.ocupado ? 'Gravando…' : 'Registrar'}</Botao><Botao onClick={onClose}>Voltar</Botao></>}>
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
export function JanelaDoVencimento({ t, currentUser, onClose, onGravou, onReler }: PropsDaAcao) {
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
      rodape={<><Botao variante="primario" icone={mdiCalendarCheck} onClick={gravar} disabled={g.ocupado}>{g.ocupado ? 'Gravando…' : t.vencimento_a_confirmar ? 'Confirmar o vencimento' : 'Mudar o vencimento'}</Botao><Botao onClick={onClose}>Voltar</Botao></>}>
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
export function JanelaDoValor({ t, currentUser, onClose, onGravou, onReler }: PropsDaAcao) {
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
      rodape={<><Botao variante="primario" icone={mdiPencil} onClick={gravar} disabled={g.ocupado}>{g.ocupado ? 'Gravando…' : 'Gravar o valor'}</Botao><Botao onClick={onClose}>Voltar</Botao></>}>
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
export function JanelaDoOnde({ t, hoje, contas, currentUser, onClose, onGravou, onReler }: PropsDaAcao & { contas: Contas }) {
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
      rodape={<><Botao variante="primario" icone={mdiBankOutline} onClick={gravar} disabled={g.ocupado}>{g.ocupado ? 'Gravando…' : 'Gravar'}</Botao><Botao onClick={onClose}>Voltar</Botao></>}>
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
export function JanelaDaEtapa({ tipo, prazo, t, hoje, currentUser, onClose, onGravou, onReler }: PropsDaAcao & { tipo: 'aceite' | 'liquidacao'; prazo: PrazoDoCliente | null }) {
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
      rodape={<><Botao variante="primario" icone={tipo === 'aceite' ? mdiClipboardCheckOutline : mdiStamper} onClick={gravar} disabled={g.ocupado}>{g.ocupado ? 'Gravando…' : `Gravar ${tipo === 'aceite' ? 'o aceite' : 'a liquidação'}`}</Botao><Botao onClick={onClose}>Voltar</Botao></>}>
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
export function JanelaDoComprovante({ baixa, t, currentUser, onClose, onGravou, onReler }: PropsDaAcao & { baixa: Baixa }) {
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
      rodape={<><Botao variante="primario" icone={mdiPaperclip} onClick={anexar} disabled={g.ocupado || c.enviando}>{c.enviando ? 'Enviando o arquivo…' : g.ocupado ? 'Gravando…' : 'Anexar'}</Botao><Botao onClick={onClose}>Voltar</Botao></>}>
      <div className="acn-ajuda">Recebimento de <strong>{dataBR(baixa.dia)}</strong>: entrou {reais(baixa.recebido)}. PDF ou imagem de até 20 MB. Depois de anexado não se troca.</div>
      <FaixaDoErro erro={g.erro} reler={g.reler} onReler={onReler} />
      <div className="acn-fcad-grade"><CampoComprovante id="crc-anexo" rotulo="Comprovante" onChange={c.setArquivo} /></div>
    </Janela>
  );
}

// ═══ O prazo de um cliente ════════════════════════════════════════════════════════════════
export type PrazoEmEdicao = { documento: string; cliente_nome: string; prazo: PrazoDoCliente | null; orgao?: boolean };
export function JanelaDoPrazo({ inicial, currentUser, onClose, onGravou }: { inicial: PrazoEmEdicao; currentUser: UsuarioLogado; onClose: () => void; onGravou: (texto: string) => void }) {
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
      rodape={<><Botao variante="primario" icone={mdiClockOutline} onClick={gravar} disabled={g.ocupado}>{g.ocupado ? 'Gravando…' : 'Gravar o prazo'}</Botao><Botao onClick={onClose}>Voltar</Botao></>}>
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

export function JanelaDosPrazos({ prazos, medias, onClose, onEditar }: { prazos: PrazoDoCliente[]; medias: MediaDoCliente[]; onClose: () => void; onEditar: (l: LinhaDePrazo | null) => void }) {
  const linhas = linhasDePrazos(prazos, medias);
  return (
    <Janela titulo="Prazos dos clientes" onClose={onClose} larga rodape={<><Botao variante="primario" icone={mdiPlus} onClick={() => onEditar(null)}>Novo prazo</Botao><Botao onClick={onClose}>Fechar</Botao></>}>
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
export function JanelaDeLancar({ currentUser, onClose, onGravou }: { currentUser: UsuarioLogado; onClose: () => void; onGravou: (texto: string) => void }) {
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
      rodape={<><Botao variante="primario" icone={mdiPlus} onClick={gravar} disabled={g.ocupado}>{g.ocupado ? 'Gravando…' : 'Lançar'}</Botao><Botao onClick={onClose}>Voltar</Botao></>}>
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
export function JanelaSemXml({ lido, onClose }: { lido: ReceberLido; onClose: () => void }) {
  return (
    <Janela titulo="Notas sem XML guardado" onClose={onClose} larga
      rodape={<><Botao variante="primario" icone={mdiFileDocumentCheckOutline} onClick={() => abrirComoLink(montarEnderecoDaAba('fiscal', ['conferidor']))}>Soltar XML no Conferidor (Fiscal)</Botao><Botao onClick={onClose}>Fechar</Botao></>}>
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
