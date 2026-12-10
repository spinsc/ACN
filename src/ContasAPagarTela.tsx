// A aba "Contas a pagar" do Financeiro (P1, 10/12/2026, plano local MODULO_FISCAL/PLANO_CONTAS_A_PAGAR.md; decisões do Matheus Spinelli no mesmo dia).
// Os títulos nascem sozinhos das notas de entrada (cada parcela do XML; a nota sem parcela gera um título "a confirmar"). Aqui o Financeiro vê o que vence, confirma ou muda o vencimento,
// divide o título da nota sem parcela e cancela ou reabre com motivo. NÃO paga nada: pagar, aprovar e travar é a P2. Só o Financeiro com "Ver valores" e o Admin veem (o banco confere).
// Regras em ContasAPagar.ts, leitura e gravação em ContasAPagarDados.ts.
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { mdiMagnify, mdiRefresh, mdiDownload, mdiCalendarCheck, mdiCallSplit, mdiClose, mdiCancel, mdiUndo, mdiFileDocumentCheckOutline } from '@mdi/js';
import Icone from './Icone';
import { Botao, Chips, Faixa, Selo, hojeISO, type Tom } from './Interface';
import { CampoMoeda } from './CampoMoeda';
import { confirmar, pedirTexto } from './Feedback';
import { baixarPlanilha } from './ExportarPlanilha';
import { useFiltroNoEndereco } from './FiltroNoEndereco';
import { OPCOES_DO_FILTRO_DE_EMPRESA, filtroDeEmpresaValido, passaNoFiltroDeEmpresa, rotuloDaEmpresa, TODAS_AS_EMPRESAS, type FiltroDeEmpresa } from './Empresas';
import { lerConferenciaDosPedidos } from './ComprasConferenciaDados';
import { SeloDaConferencia } from './ComprasConferenciaTela';
import type { LinhaDaConferencia } from './ComprasConferencia';
import {
  centavos, dataBR, erroDaDivisao, erroDoMotivo, erroDoVencimento, filtrarTitulos, formatarReais, MAXIMO_DE_PARCELAS, MOSTRAR, nomeDaNota, ordenarTitulos,
  parcelasIguais, podeCancelar, podeDividir, podeMexerNoVencimento, podeReabrir, resumoDosTitulos, rotuloDoTipoDaNota, seloDoVencimento, textoDaParcela,
  textoDoCancelamento, vencimentoPedeMotivo, INICIO_DAS_CONTAS, MOTIVO_MINIMO_DE_LETRAS,
  type FiltroDosTitulos, type Mostrar, type ParcelaDigitada, type Soma, type Titulo,
} from './ContasAPagar';
import { conferirComAsNotas, gravarTitulo, lerTitulosDoBanco, type LeituraDosTitulos } from './ContasAPagarDados';
import type { UsuarioLogado } from './UsuarioLogado';
import './fiscal.css';
import './contasapagar.css';

const LIMITE_NA_TELA = 300;
const dinheiro = (v: number | null | undefined) => (v == null ? '—' : v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }));
const somaEmTexto = (s: Soma) => `${s.qtd} · ${formatarReais(s.centavos)}`;
const quando = (iso: string) => { const d = new Date(iso); return Number.isNaN(d.getTime()) ? iso : d.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }); };
const formatarDoc = (d: string | null) => { const s = String(d || '').replace(/\D/g, ''); return s.length === 14 ? s.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, '$1.$2.$3/$4-$5') : s.length === 11 ? s.replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, '$1.$2.$3-$4') : (d || ''); };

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
      <div className="acn-ajuda">{t.credor_nome} · {nomeDaNota(t)} · {textoDaParcela(t)} · {dinheiro(t.valor)}</div>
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
      <div className="acn-ajuda">{t.credor_nome} · {nomeDaNota(t)} · valor do título <strong>{dinheiro(t.valor)}</strong>. A nota não traz parcelas: informe como o fornecedor cobra. O título {t.numero} é cancelado e nascem os das parcelas (a soma tem de ser o valor dele).</div>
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

// ═══ A janela do título ═══════════════════════════════════════════════════════════════════
function JanelaDoTitulo({ titulo, irmaos, hoje, currentUser, onClose, onMudou, onAbrir }: {
  titulo: Titulo; irmaos: Titulo[]; hoje: string; currentUser: UsuarioLogado; onClose: () => void; onMudou: (texto: string, tom?: Tom) => void; onAbrir: (id: string) => void;
}) {
  const [detalhe, setDetalhe] = useState<LeituraDosTitulos | null>(null);
  const [conferencia, setConferencia] = useState<{ linhas: LinhaDaConferencia[]; erro: string } | null>(null);
  const [passo, setPasso] = useState<'vencimento' | 'dividir' | null>(null);
  const [erro, setErro] = useState('');
  const [reler, setReler] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const t = detalhe?.lidos?.titulos[0] ?? titulo;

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

  const comMotivo = async (acao: 'cancelar' | 'reabrir') => {
    if (ocupado) return;
    const oQue = acao === 'cancelar' ? 'cancelar este título' : 'reabrir este título';
    const motivo = await pedirTexto(acao === 'cancelar'
      ? `Por que cancelar o título ${t.numero} (${dinheiro(t.valor)})? (${MOTIVO_MINIMO_DE_LETRAS} letras ou mais; fica no histórico. O sistema não o recria sozinho.)`
      : `Por que reabrir o título ${t.numero}? (${MOTIVO_MINIMO_DE_LETRAS} letras ou mais; fica no histórico.)`);
    if (motivo == null) return;
    const e = erroDoMotivo(motivo, oQue);
    if (e) { setErro(e + ' Nada foi gravado.'); return; }
    setErro(''); setReler(false); setOcupado(true);
    const r = await gravarTitulo(t, { acao, motivo: motivo.trim() }, currentUser);
    setOcupado(false);
    if (!r.ok) { setErro(r.erro); setReler(r.reler); return; }
    onMudou(`${t.numero} ${acao === 'cancelar' ? 'cancelado' : 'reaberto'}.`);
  };

  const historico = detalhe?.lidos?.titulos[0]?.historico ?? null;
  const nota = detalhe?.lidos?.titulos[0]?.nota ?? null;
  return (
    <>
      <Janela titulo={`Título ${t.numero}`} onClose={onClose} larga rodape={<Botao onClick={onClose}>Fechar</Botao>}>
        {erro && <Faixa tom="erro" acao={reler ? <Botao pequeno onClick={() => onMudou('', 'info')}>Fechar e ler de novo</Botao> : undefined}>{erro}</Faixa>}
        {t.situacao === 'cancelado' && <Faixa tom="erro">{textoDoCancelamento(t)}</Faixa>}
        <dl className="acn-fcad-dados">
          <div><dt>Fornecedor</dt><dd><strong>{t.credor_nome}</strong>{t.credor_doc ? ` · ${formatarDoc(t.credor_doc)}` : ''}{t.entre_empresas ? ' · nota da outra empresa do grupo' : ''}</dd></div>
          <div><dt>Quem deve</dt><dd>{rotuloDaEmpresa(t.empresa)}</dd></div>
          <div><dt>Valor</dt><dd><strong>{dinheiro(t.valor)}</strong></dd></div>
          <div><dt>Vencimento</dt><dd>{dataBR(t.vencimento)} <SeloDoTitulo t={t} hoje={hoje} />{t.vencimento_original && t.vencimento_original !== t.vencimento ? <div className="acn-fraco">na nota: {dataBR(t.vencimento_original)}</div> : null}</dd></div>
          <div><dt>Nota</dt><dd>{nomeDaNota(t)} · emitida em {dataBR(t.emissao_dia)}{nota?.valor_nf != null ? ` · ${dinheiro(nota.valor_nf)}` : ''}{nota?.so_pdf ? ' · registrada só pelo PDF' : ''}<div className="acn-fraco">{textoDaParcela(t)} · {rotuloDoTipoDaNota(t.tipo_nota)}</div></dd></div>
          {nota?.natureza && <div><dt>Natureza da operação</dt><dd>{nota.natureza}</dd></div>}
        </dl>

        {irmaos.length > 1 && (
          <div className="acn-quadro" data-irmaos-do-titulo="1">
            <div className="acn-quadro-titulo">Os títulos desta nota</div>
            <ul className="acn-cap-irmaos">
              {irmaos.map(o => (
                <li key={o.id} className={o.id === t.id ? 'acn-cap-este' : undefined}>
                  <button type="button" className="acn-cap-link" onClick={() => onAbrir(o.id)} disabled={o.id === t.id}>{o.numero}</button>
                  <span>{textoDaParcela(o)} · {dataBR(o.vencimento)} · {dinheiro(o.valor)}</span><SeloDoTitulo t={o} hoje={hoje} />
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="acn-quadro" data-pedido-do-titulo="1">
          <div className="acn-quadro-titulo">Pedido de compra</div>
          {!t.pedidos.length
            ? <div className="acn-ajuda">Nenhum pedido ligado a esta nota. A ligação nota × pedido é feita na aba Notas de entrada › Pedidos (ou sozinha, quando a Logística digita o número da nota no recebimento).</div>
            : !conferencia ? <div className="acn-ajuda">Conferindo a nota com o pedido…</div>
              : conferencia.erro ? <Faixa tom="atencao">Não foi possível conferir a nota com o pedido ({conferencia.erro}). Pedido(s): {t.pedidos.map(p => p.numero || '—').join(', ')}.</Faixa>
                : conferencia.linhas.length
                  ? conferencia.linhas.map(l => <div key={`${l.pedido_id}-${l.cotacao_id || ''}`} className="acn-fcnf-linha"><div className="acn-fcnf-texto"><strong>{l.numero_pedido || '—'}</strong> · {l.fornecedor} <SeloDaConferencia l={l} /></div></div>)
                  : <div className="acn-ajuda">Pedido(s) {t.pedidos.map(p => p.numero || '—').join(', ')}: a conferência não trouxe a linha desta nota.</div>}
          <div className="acn-fraco">A conferência só avisa. A trava do pagamento pela nota vem com o pagamento (próxima fase).</div>
        </div>

        <div className="acn-fcad-barra" data-acoes-do-titulo="1">
          {podeMexerNoVencimento(t) && <Botao pequeno variante={t.vencimento_a_confirmar ? 'primario' : 'secundario'} icone={mdiCalendarCheck} onClick={() => { setErro(''); setPasso('vencimento'); }}>{t.vencimento_a_confirmar ? 'Confirmar o vencimento' : 'Mudar o vencimento'}</Botao>}
          {podeDividir(t) && <Botao pequeno icone={mdiCallSplit} onClick={() => { setErro(''); setPasso('dividir'); }}>Dividir em parcelas</Botao>}
          {podeCancelar(t) && <Botao pequeno icone={mdiCancel} onClick={() => comMotivo('cancelar')} disabled={ocupado}>Cancelar o título</Botao>}
          {podeReabrir(t) && <Botao pequeno icone={mdiUndo} onClick={() => comMotivo('reabrir')} disabled={ocupado}>Reabrir</Botao>}
        </div>

        <div className="acn-quadro">
          <div className="acn-quadro-titulo">Histórico</div>
          {!detalhe ? <div className="acn-ajuda">Lendo o histórico…</div>
            : detalhe.erro ? <Faixa tom="atencao" acao={<Botao pequeno onClick={ler}>Tentar de novo</Botao>}>Não foi possível ler o histórico ({detalhe.erro}).</Faixa>
              : !historico?.length ? <div className="acn-ajuda">Sem registros.</div>
                : <ul className="acn-cap-historico">{[...historico].reverse().map((h, i) => <li key={i}><span className="acn-fraco">{quando(h.em)} · {h.por}</span><span>{h.texto}</span></li>)}</ul>}
        </div>
      </Janela>
      {passo === 'vencimento' && <JanelaDoVencimento t={t} hoje={hoje} currentUser={currentUser} onClose={() => setPasso(null)} onReler={() => { setPasso(null); onMudou('', 'info'); }} onGravou={texto => { setPasso(null); onMudou(texto); }} />}
      {passo === 'dividir' && <JanelaDaDivisao t={t} hoje={hoje} currentUser={currentUser} onClose={() => setPasso(null)} onReler={() => { setPasso(null); onMudou('', 'info'); }} onGravou={texto => { setPasso(null); onMudou(texto); }} />}
    </>
  );
}

// ═══ A aba ═════════════════════════════════════════════════════════════════════════════════
const ROTULO_DO_MOSTRAR: Record<Mostrar, string> = {
  abertos: 'Em aberto', vencidos: 'Vencidos', hoje: 'Vencem hoje', semana: 'Próximos 7 dias', mes: 'Próximos 30 dias', confirmar: 'A confirmar',
  antes: 'Antes do início', cancelados: 'Cancelados', todos: 'Todos',
};

export default function ContasAPagarTela({ currentUser }: { currentUser: UsuarioLogado }) {
  const [lida, setLida] = useState<LeituraDosTitulos | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [mostrarTxt, setMostrar] = useFiltroNoEndereco({ tela: 'financeiro', aba: 'contas_a_pagar', chave: 'mostrar', padrao: 'abertos', validar: v => (MOSTRAR as string[]).includes(v) });
  const [empresaTxt, setEmpresa] = useFiltroNoEndereco({ tela: 'financeiro', aba: 'contas_a_pagar', chave: 'empresa', padrao: TODAS_AS_EMPRESAS, validar: v => filtroDeEmpresaValido(v) });
  const [busca, setBusca] = useState('');
  const [de, setDe] = useState('');
  const [ate, setAte] = useState('');
  const [aberto, setAberto] = useState<string | null>(null);
  const [aviso, setAviso] = useState<{ tom: Tom; texto: string } | null>(null);
  const [conferindo, setConferindo] = useState(false);
  const mostrar = mostrarTxt as Mostrar;
  const empresa = empresaTxt as FiltroDeEmpresa;

  const carregar = useCallback(async () => { setCarregando(true); setLida(await lerTitulosDoBanco()); setCarregando(false); }, []);
  useEffect(() => { void carregar(); }, [carregar]);

  const hoje = lida?.lidos?.hoje || hojeISO();
  const todos = useMemo(() => lida?.lidos?.titulos ?? [], [lida]);
  const daEmpresa = useMemo(() => todos.filter(t => passaNoFiltroDeEmpresa(t.empresa, empresa)), [todos, empresa]);
  const resumo = useMemo(() => resumoDosTitulos(daEmpresa, hoje, empresa === TODAS_AS_EMPRESAS), [daEmpresa, hoje, empresa]);
  const filtro: FiltroDosTitulos = { mostrar, busca, de, ate };
  const filtrados = useMemo(() => ordenarTitulos(filtrarTitulos(daEmpresa, { mostrar, busca, de, ate }, hoje)), [daEmpresa, mostrar, busca, de, ate, hoje]);
  const somaFiltrados = filtrados.reduce((s, t) => s + centavos(t.valor), 0);
  const semLeitura = !lida?.lidos;
  const abertoTitulo = aberto ? todos.find(t => t.id === aberto) || null : null;
  const totalPorEmpresa = Object.entries(resumo.porEmpresa).sort(([a], [b]) => a.localeCompare(b));

  const conferir = async () => {
    if (conferindo) return;
    if (!(await confirmar('Conferir os títulos com todas as notas de entrada guardadas? O sistema cria o que faltou, cancela o que a nota não justifica mais (cancelada, remessa) e reabre o que voltou a valer. O que uma pessoa mudou não é desfeito.'))) return;
    setConferindo(true); setAviso(null);
    const r = await conferirComAsNotas();
    setConferindo(false);
    if (!r.ok) { setAviso({ tom: 'erro', texto: `Não foi possível conferir com as notas: ${r.erro}` }); return; }
    setAviso({ tom: 'ok', texto: r.criados || r.cancelados || r.reabertos
      ? `${r.notas} nota(s) conferida(s): ${r.criados} título(s) criado(s), ${r.cancelados} cancelado(s) e ${r.reabertos} reaberto(s).`
      : `${r.notas} nota(s) conferida(s): os títulos já estavam de acordo com as notas.` });
    await carregar();
  };

  const exportar = async () => {
    await baixarPlanilha('Contas_a_pagar', [{
      nome: 'Títulos', colunas: [{ rotulo: 'Título' }, { rotulo: 'Empresa' }, { rotulo: 'Fornecedor', largura: 34 }, { rotulo: 'CNPJ/CPF', largura: 20 }, { rotulo: 'Nota', largura: 14 },
        { rotulo: 'Parcela', largura: 24 }, { rotulo: 'Tipo da nota', largura: 18 }, { rotulo: 'Emissão', largura: 12 }, { rotulo: 'Vencimento', largura: 12 },
        { rotulo: 'Situação', largura: 26 }, { rotulo: 'Valor', formato: 'moeda' as const }, { rotulo: 'Pedido(s)', largura: 18 }],
      linhas: filtrados.map(t => [t.numero, rotuloDaEmpresa(t.empresa), t.credor_nome, formatarDoc(t.credor_doc), nomeDaNota(t), textoDaParcela(t), rotuloDoTipoDaNota(t.tipo_nota),
        dataBR(t.emissao_dia), dataBR(t.vencimento), seloDoVencimento(t, hoje).texto, t.valor, t.pedidos.map(p => p.numero || '').join(', ')]),
    }]);
  };

  return (
    <div className="acn-cap" data-contas-a-pagar="1">
      <div className="acn-ajuda">Os títulos nascem sozinhos das <strong>notas de entrada</strong>: cada parcela escrita no XML vira um título; a nota sem parcela gera um título com o vencimento <strong>a confirmar</strong> (o dia da emissão, até alguém confirmar ou dividir). Remessa de cliente e nota cancelada não geram título. O que vence antes de {dataBR(INICIO_DAS_CONTAS)} fica em <strong>Antes do início</strong>, fora dos totais (quem pagava era o Focco). <strong>Pagar e aprovar vêm na próxima fase.</strong></div>
      {lida?.erro && <Faixa tom="erro" acao={<Botao pequeno onClick={carregar}>Tentar de novo</Botao>}>Não foi possível ler as contas a pagar ({lida.erro}).</Faixa>}
      {aviso && aviso.texto && <Faixa tom={aviso.tom}>{aviso.texto}</Faixa>}

      <div className="acn-kpis">
        <div className="acn-kpi" data-kpi="vencidos"><span className="rot"><i data-acn-familia="erro" />Vencidos</span><span className="val acn-num">{semLeitura ? '—' : formatarReais(resumo.vencidos.centavos)}</span><span className="sub">{semLeitura ? 'sem leitura' : `${resumo.vencidos.qtd} título(s)`}</span></div>
        <div className="acn-kpi" data-kpi="hoje"><span className="rot"><i data-acn-familia="erro" />Vencem hoje</span><span className="val acn-num">{semLeitura ? '—' : formatarReais(resumo.hoje.centavos)}</span><span className="sub">{semLeitura ? 'sem leitura' : `${resumo.hoje.qtd} título(s)`}</span></div>
        <div className="acn-kpi" data-kpi="semana"><span className="rot"><i data-acn-familia="atencao" />Próximos 7 dias</span><span className="val acn-num">{semLeitura ? '—' : formatarReais(resumo.semana.centavos)}</span><span className="sub">{semLeitura ? 'sem leitura' : `${resumo.semana.qtd} título(s)`}</span></div>
        <div className="acn-kpi" data-kpi="mes"><span className="rot">Próximos 30 dias</span><span className="val acn-num">{semLeitura ? '—' : formatarReais(resumo.mes.centavos)}</span><span className="sub">{semLeitura ? 'sem leitura' : `${resumo.mes.qtd} título(s), contando os 7 dias`}</span></div>
        <div className="acn-kpi" data-kpi="confirmar"><span className="rot"><i data-acn-familia={resumo.confirmar ? 'erro' : 'ok'} />A confirmar</span><span className="val acn-num">{semLeitura ? '—' : resumo.confirmar}</span><span className="sub">{semLeitura ? 'sem leitura' : 'vencimento provisório'}</span></div>
      </div>
      {!semLeitura && (
        <div className="acn-cap-empresas" data-total-por-empresa="1">
          <span className="acn-fraco">Em aberto (do início em diante):</span>
          {totalPorEmpresa.length ? totalPorEmpresa.map(([emp, s]) => <span key={emp}><strong>{rotuloDaEmpresa(emp)}</strong> {somaEmTexto(s)}</span>) : <span>nada em aberto</span>}
          {empresa === TODAS_AS_EMPRESAS && totalPorEmpresa.length > 1 && <span><strong>Somado</strong> {somaEmTexto(resumo.somado)}</span>}
          {resumo.entreEmpresas.qtd > 0 && <span className="acn-fraco">{resumo.entreEmpresas.qtd} título(s) entre as empresas do grupo ({formatarReais(resumo.entreEmpresas.centavos)}) fora do somado</span>}
          {resumo.antes > 0 && <span className="acn-fraco">{resumo.antes} antes do início</span>}
        </div>
      )}

      <div className="acn-fcad-barra">
        <div className="acn-cmp-busca-geral"><Icone path={mdiMagnify} size={14} /><input className="acn-input" type="search" value={busca} onChange={e => setBusca(e.target.value)} aria-label="Buscar título" placeholder="Fornecedor, CNPJ, nota, título, pedido…" /></div>
        <label className="acn-cap-periodo"><span>Vence de</span><input className="acn-input" type="date" value={de} onChange={e => setDe(e.target.value)} aria-label="Vencimento a partir de" /></label>
        <label className="acn-cap-periodo"><span>até</span><input className="acn-input" type="date" value={ate} onChange={e => setAte(e.target.value)} aria-label="Vencimento até" /></label>
        <Botao pequeno icone={mdiRefresh} onClick={carregar} disabled={carregando}>Atualizar</Botao>
        <Botao pequeno icone={mdiFileDocumentCheckOutline} onClick={conferir} disabled={conferindo || carregando} title="Refaz os títulos a partir de todas as notas de entrada guardadas">{conferindo ? 'Conferindo…' : 'Conferir com as notas'}</Botao>
        <Botao pequeno icone={mdiDownload} onClick={exportar} disabled={carregando || !filtrados.length}>Baixar planilha</Botao>
      </div>
      <div className="acn-fcad-barra">
        <Chips rotulo="Mostrar" ativo={mostrar} onChange={v => setMostrar(v)} itens={MOSTRAR.map(m => ({
          id: m, rotulo: ROTULO_DO_MOSTRAR[m],
          contagem: semLeitura ? null : m === 'vencidos' ? resumo.vencidos.qtd || null : m === 'hoje' ? resumo.hoje.qtd || null : m === 'confirmar' ? resumo.confirmar || null : null,
        }))} />
        <Chips rotulo="Quem deve" ativo={empresa} onChange={v => setEmpresa(v)} itens={OPCOES_DO_FILTRO_DE_EMPRESA.map(o => ({ id: o.id, rotulo: o.rotulo }))} />
      </div>
      {filtrados.length > LIMITE_NA_TELA && <Faixa tom="atencao">Mostrando os {LIMITE_NA_TELA} primeiros de {filtrados.length}. Use a busca ou o período; a planilha leva todos.</Faixa>}

      <div className="acn-rolagem">
        <table className="acn-tabela acn-densa acn-cap-tabela">
          <thead><tr><th>Título</th><th>Fornecedor</th><th>Nota</th><th>Vencimento</th><th className="acn-dir">Valor</th><th>Ações</th></tr></thead>
          <tbody>
            {filtrados.slice(0, LIMITE_NA_TELA).map(t => (
              <tr key={t.id} data-titulo={t.numero} className={t.situacao === 'cancelado' ? 'acn-cap-cancelado' : undefined}>
                <td className="acn-nowrap"><strong>{t.numero}</strong> <Selo familia="neutro" ponto={false}>{rotuloDaEmpresa(t.empresa)}</Selo>{t.pedidos.length ? <div className="acn-fraco">{t.pedidos.map(p => p.numero || '—').join(', ')}</div> : null}</td>
                <td className="acn-fpro-desc">{t.credor_nome}<div className="acn-fraco">{formatarDoc(t.credor_doc)}{t.entre_empresas ? ' · entre as empresas do grupo' : ''}</div></td>
                <td className="acn-fpro-desc">{nomeDaNota(t)}<div className="acn-fraco">{textoDaParcela(t)} · {rotuloDoTipoDaNota(t.tipo_nota)}</div></td>
                <td className="acn-nowrap">{dataBR(t.vencimento)}<div><SeloDoTitulo t={t} hoje={hoje} /></div></td>
                <td className="acn-dir acn-num acn-nowrap">{dinheiro(t.valor)}</td>
                <td><div className="acn-fcad-acoes"><Botao pequeno variante={t.vencimento_a_confirmar && t.situacao === 'aberto' && !t.antes_do_inicio ? 'primario' : 'secundario'} onClick={() => { setAviso(null); setAberto(t.id); }}>{t.vencimento_a_confirmar && t.situacao === 'aberto' ? 'Confirmar…' : 'Abrir…'}</Botao></div></td>
              </tr>
            ))}
            {!filtrados.length && <tr><td colSpan={6} className="acn-centro acn-fraco">{carregando ? 'Lendo as contas a pagar…' : semLeitura ? 'As contas a pagar não foram lidas.' : !todos.length ? 'Nenhum título ainda: eles nascem das notas de entrada guardadas.' : 'Nenhum título com esse filtro.'}</td></tr>}
          </tbody>
          {filtrados.length > 0 && <tfoot><tr className="acn-linha-total"><td colSpan={4}>{filtrados.length} título(s) {ROTULO_DO_MOSTRAR[filtro.mostrar].toLowerCase()}{empresa !== TODAS_AS_EMPRESAS ? ` · ${rotuloDaEmpresa(empresa)}` : ''}</td><td className="acn-dir acn-num acn-nowrap">{formatarReais(somaFiltrados)}</td><td /></tr></tfoot>}
        </table>
      </div>

      {abertoTitulo && <JanelaDoTitulo key={abertoTitulo.id + abertoTitulo.atualizado_em} titulo={abertoTitulo} hoje={hoje} currentUser={currentUser}
        irmaos={ordenarTitulos(todos.filter(o => o.chave === abertoTitulo.chave))}
        onClose={() => setAberto(null)} onAbrir={id => setAberto(id)}
        onMudou={(texto, tom = 'ok') => { setAberto(null); setAviso(texto ? { tom, texto } : null); void carregar(); }} />}
    </div>
  );
}

