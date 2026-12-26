// As janelas dos títulos das Contas a pagar: confirmar ou mudar o vencimento, dividir, programar, dar baixa (em um ou em vários), registrar como já pago e a alçada da aprovação.
// Saíram do ContasAPagarTela.tsx em 26/12/2026 (visual novo, etapa 20), sem mudar regra nem gravação. Regras em ContasAPagar.ts, leitura e gravação em ContasAPagarDados.ts.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { mdiCalendarCheck, mdiCallSplit, mdiClose, mdiCalendarClock, mdiCashCheck, mdiScaleBalance, mdiCheckAll } from '@mdi/js';
import { Botao, Faixa } from './Interface';
import { CampoMoeda } from './CampoMoeda';
import { confirmar } from './Feedback';
import { rotuloDaEmpresa } from './Empresas';
import {
  centavos, dataBR, erroDaDivisao, erroDoVencimento, formatarReais, MAXIMO_DE_PARCELAS, parcelasIguais, textoDaParcela, vencimentoPedeMotivo, MOTIVO_MINIMO_DE_LETRAS,
  contasDaEmpresa, diaSugeridoParaProgramar, erroDaAlcada, erroDaBaixa, erroDaProgramacao, perfisDoTexto, textoDaTrava, valorPagoEmCentavos, MAXIMO_DO_COMPROVANTE_MB, nomeDoDocumento,
  diaSugeridoDoJaPago, erroDoRegistro, valorDaLinhaJaPaga, type LinhaJaPaga,
  comprovanteEscolhido, contaDaBaixaEmLote, erroDaBaixaEmLote, LINHA_DA_BAIXA_VAZIA, type LinhaDaBaixa,
  type AlcadaLida, type BaixaDigitada, type ContaParaPagar, type ParcelaDigitada, type PoderNasContas, type Titulo,
} from './ContasAPagar';
import { gravarAlcada, gravarTitulo, lerAlcadaDoBanco, pagarEmLote, registrarJaPagos, type ItemDaBaixa, type ItemJaPago } from './ContasAPagarDados';
import { EscolhaDoComprovante, FaixaDosArquivosNaoLidos, comprovanteParaGravar, useArquivosDosPedidos } from './ContasAPagarComprovantes';
import { JanelaFis } from './FiscalPecasVn';
import type { UsuarioLogado } from './UsuarioLogado';
import './contasapagar.css';
import './visual-novo-financeiro.css';

export const dinheiro = (v: number | null | undefined) => (v == null ? '—' : v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }));
export const quando = (iso: string | null) => { if (!iso) return '—'; const d = new Date(iso); return Number.isNaN(d.getTime()) ? iso : d.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }); };
const ONDE_CADASTRAR_CONTA = 'Financeiro › Conciliação bancária › Contas bancárias';

export type ContasLidas = { contas: ContaParaPagar[]; erro: string };

/** A janela das contas a pagar no visual novo. */
function Janela({ larga = false, ...resto }: Omit<React.ComponentProps<typeof JanelaFis>, 'pequena'> & { larga?: boolean }) { return <JanelaFis {...resto} pequena={!larga} />; }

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
export function JanelaDoVencimento({ t, hoje, currentUser, onClose, onGravou, onReler }: { t: Titulo; hoje: string; currentUser: UsuarioLogado; onClose: () => void; onGravou: (texto: string) => void; onReler: () => void }) {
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
      rodape={<><Botao variante="primario" icone={mdiCalendarCheck} onClick={gravar} disabled={ocupado}>{ocupado ? 'Gravando…' : t.vencimento_a_confirmar ? 'Confirmar o vencimento' : 'Mudar o vencimento'}</Botao><Botao onClick={onClose}>Voltar</Botao></>}>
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
export function JanelaDaDivisao({ t, hoje, currentUser, onClose, onGravou, onReler }: { t: Titulo; hoje: string; currentUser: UsuarioLogado; onClose: () => void; onGravou: (texto: string) => void; onReler: () => void }) {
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
      rodape={<><Botao variante="primario" icone={mdiCallSplit} onClick={gravar} disabled={ocupado}>{ocupado ? 'Gravando…' : `Dividir em ${parcelas.length} parcelas`}</Botao><Botao onClick={onClose}>Voltar</Botao></>}>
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
export function JanelaDaProgramacao({ t, hoje, contas, currentUser, onClose, onGravou, onReler }: {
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
      rodape={<><Botao variante="primario" icone={mdiCalendarClock} onClick={gravar} disabled={ocupado}>{ocupado ? 'Gravando…' : 'Programar'}</Botao><Botao onClick={onClose}>Voltar</Botao></>}>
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
export function JanelaDaBaixa({ t, hoje, contas, currentUser, onClose, onGravou, onReler }: {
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
      rodape={<><Botao variante="primario" icone={mdiCashCheck} onClick={gravar} disabled={ocupado || arquivos.lendo}>{ocupado ? 'Gravando…' : arquivos.lendo ? 'Lendo os arquivos…' : 'Dar baixa'}</Botao><Botao onClick={onClose}>Voltar</Botao></>}>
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
export function JanelaDaBaixaEmLote({ titulos, hoje, contas, currentUser, onClose, onGravou, onReler }: {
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
      rodape={<><Botao variante="primario" icone={mdiCashCheck} onClick={gravar} disabled={ocupado || arquivos.lendo || !lista.length}>{ocupado ? 'Gravando…' : arquivos.lendo ? 'Lendo os arquivos…' : `Dar baixa em ${lista.length} título(s)`}</Botao><Botao onClick={onClose}>Voltar</Botao></>}>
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
export function JanelaDosJaPagos({ titulos, hoje, eu, contas, currentUser, onClose, onGravou, onReler }: {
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
      rodape={<><Botao variante="primario" icone={mdiCheckAll} onClick={gravar} disabled={ocupado || arquivos.lendo || !lista.length}>{ocupado ? 'Gravando…' : arquivos.lendo ? 'Lendo os arquivos…' : `Registrar ${lista.length} como pago(s)`}</Botao><Botao onClick={onClose}>Voltar</Botao></>}>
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
export function JanelaDaAlcada({ currentUser, onClose, onMudou }: { currentUser: UsuarioLogado; onClose: () => void; onMudou: (texto: string) => void }) {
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
      rodape={<>{podeMudar && <Botao variante="primario" icone={mdiScaleBalance} onClick={gravar} disabled={ocupado || !form}>{ocupado ? 'Gravando…' : 'Mudar a alçada'}</Botao>}<Botao onClick={onClose}>Fechar</Botao></>}>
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
