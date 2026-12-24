// ─────────────────────────────────────────────────────────────────────────────
// A JANELA DO "LIBERAR FISCAL" (pedido do Matheus Spinelli em 09/12/2026): antes de liberar, o resumo do que o Fiscal precisa para emitir a nota, com o que se corrige ali
// mesmo, e o que compõe o valor final cobrado (venda + frete cobrado). Uma OP ou várias (o lote, ou as marcadas): uma janela só, uma linha por OP.
// Regras em LiberarFiscal.ts e FreteCobrado.ts; leitura e gravação em LiberarFiscalDados.ts. Quem não vê valores vê tudo menos o dinheiro e libera.
// ─────────────────────────────────────────────────────────────────────────────
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import './liberarfiscal.css';
import { mdiSendOutline, mdiChevronDown, mdiChevronUp } from '@mdi/js';
import Icone from './Icone';
import { Botao, Faixa, Selo } from './Interface';
import { SeriaisDaOp } from './SeriaisDaOp';
import { mostrarAviso, confirmar } from './Feedback';
import { CampoMoeda } from './CampoMoeda';
import { CampoCep } from './CampoCep';
import { EscolhaDeEmpresa } from './EscolhaDeEmpresa';
import { PerguntaSomarFrete } from './FreteCobradoTela';
import { usePercentualDoFrete } from './FreteCobradoDados';
import { useProntidaoDasOps, DetalheDaProntidao } from './FiscalProntidaoTela';
import { UFS, terminaEmEnvio, fluxoEfetivo, STATUS_AGUARDANDO_LIBERACAO_COMERCIAL } from './FluxoEntrega';
import { codigoDaEmpresa, OPCOES_DE_EMPRESA, rotuloDaEmpresa } from './Empresas';
import { formatarDocumento } from './ClienteDocumentoOp';
import { lerValorDigitado } from './LerValor';
import { podeVerValores } from './utils/permissoes';
import { composicaoDoValor, avisoDoFrete, erroDosValores, emCentavos, textoDoPercentual, valorCongelado } from './FreteCobrado';
import { formDaOp, faltasParaLiberar, erroDoDocumento, mudancasDaConferencia, type FormDaConferencia, type OpDaConferencia } from './LiberarFiscal';
import { lerConferencia, salvarCorrecoes, liberarAoFiscal, gravarClienteNaVenda, completarDocumentoNoCadastro, STATUS_DEVOLVIDA_AO_COMERCIAL, type LeituraDaConferencia, type CorrecaoDosValores } from './LiberarFiscalDados';
import { enviarEmailAoFiscal } from './EmailAoFiscal';
import { ClienteAutocomplete } from './ClienteUtils';
import { outrasDaVenda, clienteDaVenda, podeUsarNaVenda, listaCurta, type OpIrma } from './LiberarFiscalVenda';
import { documentoValido } from './FiscalRegras';
import type { UsuarioLogado } from './UsuarioLogado';
import type { Opl } from './OpTipo';
import type { Livre } from './LivreTipos';

const reais = (v: number | null | undefined) => (v == null ? '—' : Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }));
const lerNumero = (t: string): number | null => { const l = lerValorDigitado(t); return 'valor' in l && l.valor != null ? l.valor : null; };

type ValoresDigitados = { venda: string; frete: string };

export default function LiberarFiscalModal({ ids, currentUser, onClose, onLiberadas, reenvio = false }: {
  ids: string[]; currentUser: UsuarioLogado; onClose: () => void; onLiberadas?: () => void;
  /** A OP que o Fiscal devolveu e o Comercial corrigiu: passa pela mesma conferência e volta ao Fiscal (PLANO_COMERCIAL 0.5). */
  reenvio?: boolean;
}) {
  const statusDeOrigem = reenvio ? STATUS_DEVOLVIDA_AO_COMERCIAL : STATUS_AGUARDANDO_LIBERACAO_COMERCIAL;
  const verValores = podeVerValores(currentUser);
  const pct = usePercentualDoFrete();
  const [leitura, setLeitura] = useState<LeituraDaConferencia | null>(null);
  const [falhaLeitura, setFalhaLeitura] = useState('');
  const [forms, setForms] = useState<Record<string, FormDaConferencia>>({});
  const [digitados, setDigitados] = useState<Record<string, ValoresDigitados>>({});
  const [abertas, setAbertas] = useState<Set<string>>(new Set());
  const [salvando, setSalvando] = useState(false);
  const [tentativa, setTentativa] = useState(0);
  // "usar em todas as OPs desta venda": as OPs de origem marcadas (PLANO_COMERCIAL 2.1)
  const [usarNaVenda, setUsarNaVenda] = useState<Set<string>>(new Set());
  const [docDigitado, setDocDigitado] = useState<Set<string>>(new Set());   // só o que foi digitado aqui completa o cadastro
  const trava = useRef(false);

  const ler = useCallback(async () => {
    setFalhaLeitura('');
    try {
      const l = await lerConferencia(ids, verValores);
      setLeitura(l);
      // quem já está ligado ao cadastro e veio sem documento recebe o do cadastro (aparece como correção a salvar)
      setForms(Object.fromEntries(l.ops.map(o => {
        const f = formDaOp(o);
        const doCadastro = !f.cliente_documento && f.cliente_id && documentoValido(l.documentos.get(f.cliente_id) || '') ? l.documentos.get(f.cliente_id) : '';
        return [o.id, doCadastro ? { ...f, cliente_documento: doCadastro } : f];
      })));
      setUsarNaVenda(new Set());
      setDocDigitado(new Set());
      setDigitados(Object.fromEntries(l.ops.map(o => {
        const v = l.valores.get(o.id) || composicaoDoValor(null);
        return [o.id, { venda: v.venda == null ? '' : String(v.venda), frete: String(v.freteCobrado || 0) }];
      })));
      setAbertas(a => (a.size || l.ops.length !== 1 ? a : new Set([l.ops[0].id])));
    } catch (e: any) { // any-ok: erro qualquer, só se lê a mensagem
      setFalhaLeitura(e?.message || 'sem resposta');
    }
  }, [ids.join(','), verValores, tentativa]);
  useEffect(() => { ler(); }, [ler]);

  const ops = leitura?.ops || [];
  const prontidao = useProntidaoDasOps(ops as unknown as Opl[]);

  /** As outras OPs da venda desta (na janela e fora dela) que ainda não têm nota. */
  const irmasDe = (o: OpDaConferencia) => outrasDaVenda(o as unknown as OpIrma, leitura?.irmas || []);
  const setCampos = (id: string, campos: Partial<FormDaConferencia>) => setForms(f => ({ ...f, [id]: { ...f[id], ...campos } }));
  const setCampo = (id: string, campo: keyof FormDaConferencia, valor: string) => {
    if (campo === 'cliente_documento') setDocDigitado(d => new Set(d).add(id));
    setCampos(id, { [campo]: valor });
  };
  const marcarNaVenda = (o: OpDaConferencia, marcar: boolean) => {
    const irmas = irmasDe(o);
    setUsarNaVenda(u => { const n = new Set(u); for (const i of irmas) n.delete(i.id); if (marcar) n.add(o.id); else n.delete(o.id); return n; });   // uma origem por venda
  };
  /** id da OP → a OP marcada "usar em todas" de que ela recebe o cliente (só enquanto a origem tem o que levar). */
  const origemDe = useMemo(() => {
    const m = new Map<string, OpDaConferencia>();
    for (const o of ops) if (usarNaVenda.has(o.id) && podeUsarNaVenda(forms[o.id])) for (const i of irmasDe(o)) m.set(i.id, o);
    return m;
  }, [ops, usarNaVenda, forms, leitura]);
  /** O que vale para cada OP: o formulário dela com o cliente da origem por cima. Desmarcar ou mudar a origem refaz sozinho. */
  const efetivos = useMemo(() => Object.fromEntries(ops.filter(o => forms[o.id]).map(o => {
    const origem = origemDe.get(o.id);
    return [o.id, origem ? { ...forms[o.id], ...clienteDaVenda(forms[origem.id]) } : forms[o.id]];
  })) as Record<string, FormDaConferencia>, [ops, forms, origemDe]);
  /** As OPs de fora da janela que vão receber o cliente. */
  const foraDaJanela = [...new Set(ops.filter(o => usarNaVenda.has(o.id) && podeUsarNaVenda(forms[o.id])).flatMap(o => irmasDe(o).map(i => i.id)))].filter(id => !ids.includes(id)).length;
  const setDigitado = (id: string, campo: keyof ValoresDigitados, valor: string) => setDigitados(d => ({ ...d, [id]: { ...d[id], [campo]: valor } }));
  const alternar = (id: string) => setAbertas(a => { const n = new Set(a); if (n.has(id)) n.delete(id); else n.add(id); return n; });

  // a conta de cada OP: valores digitados, total previsto, o que falta, o que mudou
  const contas = useMemo(() => {
    const m = new Map<string, Livre>();
    for (const o of ops) {
      const f = efetivos[o.id]; if (!f) continue;
      const c = leitura?.valores.get(o.id) || composicaoDoValor(null);
      const d = digitados[o.id] || { venda: '', frete: '0' };
      const venda = lerNumero(d.venda);
      const somar = f.somar_frete === 'true';
      const frete = somar ? (lerNumero(d.frete) ?? 0) : 0;
      const total = venda == null ? null : emCentavos(venda + frete);
      const vendaMudou = verValores && (venda ?? null) !== (c.venda ?? null);
      // com "não somar" o frete vira 0 sozinho no banco (gatilho): só é correção o frete digitado quando a OP soma
      const freteMudou = verValores && somar && emCentavos(frete) !== emCentavos(c.freteCobrado);
      const correcaoDeValor = verValores && (vendaMudou || freteMudou);
      const erroValor = correcaoDeValor ? erroDosValores(venda, frete, somar) : '';
      const faltas = faltasParaLiberar(o, f, { verValores, valor: verValores ? (correcaoDeValor ? total : c.total) : null });
      const mudancas = mudancasDaConferencia(o, f);
      const errosDoc = [erroDoDocumento(f.cliente_documento, 'CPF/CNPJ do cliente'), erroDoDocumento(f.cnpj_faturamento, 'CPF/CNPJ da nota')].filter(Boolean);
      m.set(o.id, { c, venda, frete, total, somar, correcaoDeValor, erroValor, faltas, mudou: correcaoDeValor || Object.keys(mudancas).length > 0, errosDoc,
        congelado: valorCongelado(o), naLiberacao: o.status_geral === statusDeOrigem });
    }
    return m;
  }, [ops, efetivos, digitados, leitura, verValores, statusDeOrigem]);

  const algumaMudanca = foraDaJanela > 0 || [...contas.values()].some(x => x.mudou);
  const prontas = ops.filter(o => { const x = contas.get(o.id); return x && x.naLiberacao && !x.faltas.length && !x.erroValor && !x.errosDoc.length; });
  const totalGeral = verValores ? ops.reduce((s, o) => s + (contas.get(o.id)?.correcaoDeValor ? (contas.get(o.id)?.total ?? 0) : (contas.get(o.id)?.c.total ?? 0)), 0) : null;

  /** Grava as correções de todas as OPs que mudaram. Devolve as frases de erro. */
  const gravarTudo = async (): Promise<string[]> => {
    const erros: string[] = [];
    const falhas = new Set<string>();
    const emOrdem = [...ops].sort((a, b) => Number(origemDe.has(a.id)) - Number(origemDe.has(b.id)));
    for (const o of emOrdem) {
      const origem = origemDe.get(o.id);
      if (origem && falhas.has(origem.opl)) { erros.push(`OP ${o.opl}: não foi salva porque a OP ${origem.opl}, de onde vem o cliente, falhou.`); falhas.add(o.opl); continue; }
      const x = contas.get(o.id); if (!x?.mudou) continue;
      if (x.errosDoc.length) { erros.push(`OP ${o.opl}: ${x.errosDoc.join(' ')}`); continue; }
      if (x.erroValor) { erros.push(`OP ${o.opl}: ${x.erroValor}`); continue; }
      const corr: CorrecaoDosValores | null = x.correcaoDeValor ? { venda: x.venda as number, frete: x.frete, somar: x.somar, carimbo: x.c.carimbo } : null;
      const e = await salvarCorrecoes(o, efetivos[o.id], corr, currentUser);
      if (e) { erros.push(e); falhas.add(o.opl); }
    }
    // o CPF/CNPJ digitado completa o cadastro do cliente; e o cliente vai às OPs da venda fora desta janela
    const naJanela = new Set(ops.map(o => o.id));
    for (const o of ops) {
      const f = efetivos[o.id]; if (!f || falhas.has(o.opl)) continue;
      if (docDigitado.has(o.id) && !origemDe.has(o.id)) {
        const erroCad = await completarDocumentoNoCadastro(f.cliente_id, f.cliente_documento, currentUser);
        if (erroCad) erros.push(erroCad);
      }
      if (usarNaVenda.has(o.id)) {
        if (!podeUsarNaVenda(f)) { erros.push(`Venda da OP ${o.opl}: o cliente não foi levado às outras OPs (falta um CPF/CNPJ válido).`); continue; }
        const erroVenda = await gravarClienteNaVenda(o, f, leitura?.irmas || [], currentUser, naJanela);
        if (erroVenda) erros.push(erroVenda);
      }
    }
    return erros;
  };

  const salvarSo = async () => {
    if (trava.current) return;
    trava.current = true; setSalvando(true);
    try {
      const erros = await gravarTudo();
      if (erros.length) mostrarAviso(`Não foi possível salvar todas as correções\n${erros.join('\n')}`, 'erro');
      else mostrarAviso('Correções salvas. A OP continua aguardando a liberação.', 'ok');
      setTentativa(t => t + 1);
    } finally { trava.current = false; setSalvando(false); }
  };

  const liberar = async () => {
    if (trava.current || !prontas.length) return;
    const fora = ops.filter(o => !prontas.includes(o));
    const pergunta = (prontas.length === 1 && ops.length === 1)
      ? (reenvio ? `Reenviar a OP ${prontas[0].opl} ao Fiscal? Confirme só depois de corrigir o que foi apontado.` : `Liberar a OP ${prontas[0].opl} para o Fiscal emitir a nota?`)
      : `Liberar ${prontas.length} OP(s) para o Fiscal emitir a nota?` + (fora.length ? `\n\nFicam de fora (falta corrigir): ${fora.map(o => o.opl).join(', ')}.` : '');
    const tambem = foraDaJanela ? `\n\nO cliente e o CPF/CNPJ também vão a ${foraDaJanela} OP(s) da venda fora desta janela.` : '';
    if (!await confirmar(pergunta + tambem)) return;
    trava.current = true; setSalvando(true);
    try {
      const errosCorrecao = await gravarTudo();
      const falhou = new Set(errosCorrecao.map(e => /^OP ([^:]+):/.exec(e)?.[1]).filter(Boolean));
      const avisos: string[] = [...errosCorrecao];
      const liberadasIds: string[] = [];
      for (const o of prontas) {
        if (falhou.has(o.opl)) continue;   // a correção dela não gravou: não libera com o dado antigo
        const r = await liberarAoFiscal(o, currentUser, { reenvio });
        if (r.ok) liberadasIds.push(o.id);
        if (r.aviso) avisos.push(r.aviso);
      }
      const liberadas = liberadasIds.length;
      if (liberadas) mostrarAviso(reenvio ? `${liberadas} OP(s) reenviada(s) ao Fiscal.` : `${liberadas} OP(s) liberada(s) ao Fiscal.`, 'ok');
      // PLANO_COMERCIAL 0.6: o e-mail ao Fiscal sai em todo caminho (janela da OP, lista, lote e reenvio), um por liberação; a falha não desfaz nada, mas é dita
      const erroDoEmail = await enviarEmailAoFiscal({ ids: liberadasIds, quem: currentUser?.nome || '—', reenvio });
      if (erroDoEmail) avisos.push(`A liberação está feita, mas o e-mail automático ao Fiscal não foi enviado (${erroDoEmail}). Avise o Fiscal por outro meio.`);
      if (avisos.length) mostrarAviso(`Algumas OPs não foram liberadas ou corrigidas\n${avisos.join('\n')}`, 'erro');
      onLiberadas?.();
      if (!avisos.length && liberadas === ops.length) onClose();
      else setTentativa(t => t + 1);
    } finally { trava.current = false; setSalvando(false); }
  };

  const fechar = async () => {
    if (salvando) return;
    if (algumaMudanca && !await confirmar('Há correções não salvas nesta janela. Fechar mesmo assim?')) return;
    onClose();
  };

  const verbo = reenvio ? 'Reenviar ao Fiscal' : 'Liberar ao Fiscal';
  const titulo = ops.length === 1 ? `${verbo} — OP ${ops[0].opl}` : `${verbo} — ${ids.length} OPs`;
  return (
    <div className="modal-overlay" onClick={e => { if (e.target === e.currentTarget) void fechar(); }}>
      <div className="modal-box acn-modal-cadastro acn-lfi-jan" role="dialog" aria-label={titulo} data-teste="liberar-fiscal">
        <div className="acn-modal-cab">
          <span className="modal-title"><Icone path={mdiSendOutline} size={16} /> {titulo}</span>
        </div>
        <div className="acn-modal-corpo">
          <Faixa tom="info">Confira os dados que o Fiscal usa para emitir a nota. O que estiver errado se corrige aqui mesmo; a OP só vai ao Fiscal com o que é obrigatório preenchido.</Faixa>
          {reenvio && ops.filter(o => !!o.obs_devolucao).map(o => <Faixa key={o.id} tom="erro">O Fiscal apontou na OP {o.opl}: {String(o.obs_devolucao)}</Faixa>)}
          {falhaLeitura && <Faixa tom="erro" acao={<Botao pequeno onClick={() => setTentativa(t => t + 1)}>Tentar de novo</Botao>}>Não foi possível ler as OPs ({falhaLeitura}). Nada pode ser liberado daqui até a leitura dar certo.</Faixa>}
          {!leitura && !falhaLeitura && <div className="acn-ajuda">Lendo as OPs…</div>}
          {leitura && leitura.falhas.length > 0 && (
            <Faixa tom="erro" acao={<Botao pequeno onClick={() => setTentativa(t => t + 1)}>Tentar de novo</Botao>}>Não foi possível ler {leitura.falhas.join(' e ')}. O que depende disso aparece como "não lido", nunca como zero.</Faixa>
          )}
          {leitura && ops.length < ids.length && <Faixa tom="atencao">{ids.length - ops.length} OP(s) não foram encontradas (podem ter sido excluídas).</Faixa>}
          {!verValores && leitura && <Faixa tom="info">Os valores em reais só aparecem para quem tem a permissão "Ver valores". Você confere e libera o resto normalmente.</Faixa>}

          {ops.map(o => {
            const x = contas.get(o.id); const f = efetivos[o.id];
            const origem = origemDe.get(o.id);
            if (!x || !f) return null;
            const aberta = abertas.has(o.id);
            const comFrete = terminaEmEnvio(fluxoEfetivo(o.tipo_projeto, o.fluxo_entrega));
            const fretes = leitura?.fretes.get(o.id);
            const p = prontidao.mapa.get(o.id);
            const somarMudou = f.somar_frete !== formDaOp(o).somar_frete;
            const aviso = comFrete && !leitura?.falhas.length ? avisoDoFrete(f.somar_frete === 'true' ? true : f.somar_frete === 'false' ? false : null, x.c, fretes?.abertos || 0) : '';
            const ok = !x.faltas.length && !x.erroValor && !x.errosDoc.length;
            return (
              <div key={o.id} className={'acn-lfi-op' + (aberta ? ' aberta' : '')} data-teste="lfi-op" data-op={o.opl}>
                <div className="acn-lfi-linha">
                  <div className="acn-lfi-ident">
                    <strong className="acn-forte">{o.opl}</strong>
                    <span className="acn-lfi-cliente">{f.razao_social_faturamento || f.cliente_nome || '— sem cliente —'}</span>
                    <span className="acn-fraco">{formatarDocumento(f.cnpj_faturamento || f.cliente_documento) || 'sem CPF/CNPJ'} · {codigoDaEmpresa(f.faturamento_empresa) ? rotuloDaEmpresa(f.faturamento_empresa) : 'sem empresa'}</span>
                  </div>
                  {verValores && (
                    <div className="acn-lfi-total" data-teste="lfi-total">
                      <span className="acn-fraco">{x.somar && (x.frete || x.c.freteCobrado) ? `${reais(x.venda)} + frete ${reais(x.frete)}` : 'Valor total'}</span>
                      <strong>{reais(x.correcaoDeValor ? x.total : x.c.total)}</strong>
                    </div>
                  )}
                  <div className="acn-lfi-situacao">
                    {!x.naLiberacao ? <Selo familia="neutro" ponto={false}>{o.status_geral || 'sem etapa'}</Selo>
                      : ok ? <Selo familia="ok" ponto={false}>Pronta para liberar</Selo>
                        : <Selo familia="erro" ponto={false} title={[...x.faltas, x.erroValor, ...x.errosDoc].filter(Boolean).join('\n')}>Falta corrigir ({x.faltas.length + (x.erroValor ? 1 : 0) + x.errosDoc.length})</Selo>}
                    {x.mudou && <Selo familia="atencao" ponto={false}>Correção não salva</Selo>}
                  </div>
                  <Botao pequeno icone={aberta ? mdiChevronUp : mdiChevronDown} onClick={() => alternar(o.id)} aria-expanded={aberta}>{aberta ? 'Recolher' : 'Conferir'}</Botao>
                </div>

                {aberta && (
                  <div className="acn-lfi-corpo acn-form-cheio">
                    <SeriaisDaOp texto={o.seriais_equipamentos} />
                    {(x.faltas.length > 0 || x.erroValor || x.errosDoc.length > 0) && (
                      <Faixa tom="erro">Para liberar falta: {[...x.faltas, x.erroValor, ...x.errosDoc].filter(Boolean).join('; ')}.</Faixa>
                    )}
                    {!x.naLiberacao && <Faixa tom="atencao">{reenvio ? 'Esta OP não está mais devolvida ao Comercial' : 'Esta OP não está mais aguardando a liberação comercial'} ({o.status_geral}): ela não é liberada por aqui.</Faixa>}

                    <fieldset className="acn-lfi-grupo">
                      <legend>Cliente e nota</legend>
                      <div className="acn-lfi-grade">
                        <div className="acn-lfi-campo"><span className="acn-label">Cliente *</span>
                          <ClienteAutocomplete value={f.cliente_nome} placeholder="Nome ou CPF/CNPJ no cadastro…" disabled={!!origem}
                            onChange={v => setCampos(o.id, { cliente_nome: v, cliente_id: '' })}
                            onSelect={c => {
                              // outro cliente = o documento é o dele (vazio, se o cadastro não tem): nunca o do cliente anterior
                              const mesmo = String(c.id) === f.cliente_id;
                              setDocDigitado(d => { const n = new Set(d); n.delete(o.id); return n; });
                              setCampos(o.id, { cliente_id: String(c.id), cliente_nome: String(c.nome || ''), cliente_documento: String(c.documento || (mesmo ? f.cliente_documento : '')) });
                            }} />
                          <span className="acn-ajuda" data-teste="lfi-ligado">{origem ? `Vem da OP ${origem.opl} (usar em todas as OPs da venda).`
                            : f.cliente_id ? (f.cliente_documento ? 'Ligado ao cadastro de clientes.' : 'Ligado ao cadastro, que não tem CPF/CNPJ: digite ao lado.')
                              : 'Não ligado ao cadastro: escolha na lista para ligar e trazer o CPF/CNPJ.'}</span></div>
                        <label className="acn-lfi-campo"><span className="acn-label">CPF/CNPJ do cliente</span>
                          <input className="acn-input" inputMode="numeric" disabled={!!origem} value={formatarDocumento(f.cliente_documento)} onChange={e => setCampo(o.id, 'cliente_documento', e.target.value)} /></label>
                        <label className="acn-lfi-campo"><span className="acn-label">Razão social na nota</span>
                          <input className="acn-input" placeholder="se a nota sai para outro nome" disabled={!!origem && !!clienteDaVenda(forms[origem.id]).razao_social_faturamento} value={f.razao_social_faturamento} onChange={e => setCampo(o.id, 'razao_social_faturamento', e.target.value)} /></label>
                        <label className="acn-lfi-campo"><span className="acn-label">CPF/CNPJ na nota</span>
                          <input className="acn-input" inputMode="numeric" placeholder="vazio = o do cliente" disabled={!!origem && !!clienteDaVenda(forms[origem.id]).cnpj_faturamento} value={formatarDocumento(f.cnpj_faturamento)} onChange={e => setCampo(o.id, 'cnpj_faturamento', e.target.value)} /></label>
                      </div>
                      {!origem && irmasDe(o).length > 0 && (
                        <label className="acn-lfi-venda" data-teste="lfi-venda">
                          <input type="checkbox" checked={usarNaVenda.has(o.id)} disabled={!usarNaVenda.has(o.id) && !podeUsarNaVenda(f)} onChange={e => marcarNaVenda(o, e.target.checked)} />
                          <span>Usar este cliente e CPF/CNPJ em <b>todas as OPs desta venda</b> que ainda não têm nota
                            <span className="acn-fraco"> (+{irmasDe(o).length}: {listaCurta(irmasDe(o))}). A razão social e o CNPJ da nota vão junto quando preenchidos.</span>
                            {!podeUsarNaVenda(f) && <span className="acn-ajuda"> Preencha um CPF/CNPJ válido para usar em todas.</span>}</span>
                        </label>
                      )}
                    </fieldset>

                    <fieldset className="acn-lfi-grupo">
                      <legend>Empresa que fatura</legend>
                      <EscolhaDeEmpresa rotulo="Nota de material (NF-e) *" valor={codigoDaEmpresa(f.faturamento_empresa)} onChange={v => setCampo(o.id, 'faturamento_empresa', v)} />
                      <label className="acn-lfi-campo"><span className="acn-label">Nota de serviço (NFS-e)</span>
                        <select className="acn-input" value={codigoDaEmpresa(f.faturamento_empresa_servico) || ''} onChange={e => setCampo(o.id, 'faturamento_empresa_servico', e.target.value)}>
                          <option value="">A mesma da nota de material</option>
                          {OPCOES_DE_EMPRESA.map(op => <option key={op.valor} value={op.valor}>{op.rotulo}</option>)}
                        </select></label>
                    </fieldset>

                    {comFrete && (
                      <fieldset className="acn-lfi-grupo">
                        <legend>Frete</legend>
                        <PerguntaSomarFrete valor={f.somar_frete === '' ? null : f.somar_frete === 'true'} onChange={v => setCampo(o.id, 'somar_frete', v ? 'true' : 'false')} pct={x.c.percentual ?? pct} />
                        <div className="acn-ajuda" data-teste="lfi-fretes">
                          {leitura?.falhas.some(s => s.startsWith('os fretes')) ? 'Fretes: não lidos.'
                            : !fretes?.total ? `Nenhum frete de saída ligado a esta OP${o.frete_responsavel === 'FOB' ? ' (frete FOB: o cliente paga).' : '.'}`
                              : `${fretes.total} frete(s) de saída${fretes.transportadoras.length ? ` (${fretes.transportadoras.join(', ')})` : ''}${fretes.abertos ? `, ${fretes.abertos} ainda em cotação` : ''}.`}
                        </div>
                        {aviso && <Faixa tom="erro">{aviso}</Faixa>}
                        {somarMudou && <Faixa tom="atencao">Você trocou a resposta: ao salvar, o frete cobrado é recalculado pela cotação da Logística.</Faixa>}
                      </fieldset>
                    )}

                    {verValores && (
                      <fieldset className="acn-lfi-grupo" data-teste="lfi-valores">
                        <legend>O que compõe o valor cobrado</legend>
                        {x.congelado && <Faixa tom="atencao">A nota desta OP já foi emitida: os valores não mudam mais.</Faixa>}
                        <div className="acn-lfi-grade">
                          <label className="acn-lfi-campo"><span className="acn-label">Valor da venda</span>
                            <CampoMoeda className="acn-input" value={digitados[o.id]?.venda ?? ''} disabled={x.congelado} onChange={(r: string) => setDigitado(o.id, 'venda', r)} /></label>
                          <div className="acn-lfi-campo"><span className="acn-label">Frete cotado pela Logística</span>
                            <span className="acn-lfi-leitura">{x.c.freteCotado == null ? 'ainda não cotado' : `${reais(x.c.freteCotado)}${x.c.percentual != null ? ` + ${textoDoPercentual(x.c.percentual)}` : ''}`}</span></div>
                          <label className="acn-lfi-campo"><span className="acn-label">Frete cobrado do cliente</span>
                            <CampoMoeda className="acn-input" value={digitados[o.id]?.frete ?? '0'} disabled={x.congelado || f.somar_frete !== 'true'} onChange={(r: string) => setDigitado(o.id, 'frete', r)} /></label>
                          <div className="acn-lfi-campo"><span className="acn-label">Valor final a cobrar</span>
                            <strong className="acn-lfi-final" data-teste="lfi-final">{reais(x.correcaoDeValor ? x.total : x.c.total)}</strong></div>
                        </div>
                        <div className="acn-ajuda">O valor final é o valor total da OP (é ele que o Fiscal fatura): venda + frete cobrado, quando a OP soma o frete.</div>
                      </fieldset>
                    )}

                    {comFrete && (
                      <fieldset className="acn-lfi-grupo">
                        <legend>Endereço de entrega</legend>
                        <div className="acn-lfi-grade acn-lfi-grade-3">
                          <label className="acn-lfi-campo"><span className="acn-label">CEP</span>
                            <CampoCep valor={f.destino_cep} onChange={v => setCampo(o.id, 'destino_cep', v)} rotulo="CEP de entrega"
                              onResultado={(r: Livre) => { if (r.status === 'ok') { setCampo(o.id, 'destino_cidade', r.cidade); setCampo(o.id, 'destino_uf', r.uf); } }} /></label>
                          <label className="acn-lfi-campo"><span className="acn-label">Cidade</span>
                            <input className="acn-input" value={f.destino_cidade} onChange={e => setCampo(o.id, 'destino_cidade', e.target.value)} /></label>
                          <label className="acn-lfi-campo"><span className="acn-label">UF</span>
                            <select className="acn-input" value={f.destino_uf} onChange={e => setCampo(o.id, 'destino_uf', e.target.value)}>
                              <option value="">—</option>{UFS.map(u => <option key={u} value={u}>{u}</option>)}
                            </select></label>
                          <label className="acn-lfi-campo"><span className="acn-label">Rua</span>
                            <input className="acn-input" value={f.destino_logradouro} onChange={e => setCampo(o.id, 'destino_logradouro', e.target.value)} /></label>
                          <label className="acn-lfi-campo"><span className="acn-label">Número</span>
                            <input className="acn-input" value={f.destino_numero} onChange={e => setCampo(o.id, 'destino_numero', e.target.value)} /></label>
                          <label className="acn-lfi-campo"><span className="acn-label">Bairro</span>
                            <input className="acn-input" value={f.destino_bairro} onChange={e => setCampo(o.id, 'destino_bairro', e.target.value)} /></label>
                        </div>
                        <label className="acn-lfi-campo"><span className="acn-label">Complemento</span>
                          <input className="acn-input" value={f.destino_complemento} onChange={e => setCampo(o.id, 'destino_complemento', e.target.value)} /></label>
                      </fieldset>
                    )}

                    <fieldset className="acn-lfi-grupo">
                      <legend>Dados fiscais do cadastro</legend>
                      {prontidao.erro ? <Faixa tom="erro">Não foi possível conferir os dados fiscais ({prontidao.erro}).</Faixa>
                        : prontidao.carregando ? <span className="acn-ajuda">Conferindo…</span>
                          : p ? <DetalheDaProntidao p={p} /> : <span className="acn-ajuda">Sem conferência para esta OP.</span>}
                      <div className="acn-ajuda">Esta parte só avisa: quem completa NCM, CEST e os dados fiscais do cliente é o Fiscal, em Cadastros fiscais.</div>
                    </fieldset>

                    <fieldset className="acn-lfi-grupo">
                      <legend>Itens vendidos</legend>
                      {Array.isArray(o.itens_vendidos) && o.itens_vendidos.length
                        ? <ul className="acn-lfi-itens">{(o.itens_vendidos as Livre[]).map((it, i) => <li key={i}><span>{it.descricao || it.nome || it.item_nome || '—'}</span><span className="acn-fraco">× {it.quantidade ?? it.qtd ?? 1}</span></li>)}</ul>
                        : <span className="acn-ajuda">Nenhum item vendido lançado.</span>}
                    </fieldset>

                    <label className="acn-lfi-campo"><span className="acn-label">Recado ao Fiscal</span>
                      <textarea className="acn-input" rows={2} maxLength={1000} placeholder="Algo que o Fiscal precisa saber para emitir esta nota (opcional)"
                        value={f.obs_fiscal} onChange={e => setCampo(o.id, 'obs_fiscal', e.target.value)} /></label>
                  </div>
                )}
              </div>
            );
          })}

          {verValores && ops.length > 1 && (
            <div className="acn-lfi-geral" data-teste="lfi-total-geral"><span>Total das {ops.length} OPs</span><strong>{reais(totalGeral)}</strong></div>
          )}
        </div>
        <div className="acn-modal-rodape acn-lfi-rodape">
          <Botao onClick={() => void fechar()} disabled={salvando}>Cancelar</Botao>
          <Botao onClick={salvarSo} disabled={salvando || !algumaMudanca || !leitura}>{salvando ? 'Salvando…' : 'Salvar correções'}</Botao>
          <Botao variante="primario" icone={mdiSendOutline} disabled={salvando || !prontas.length || !leitura} onClick={liberar} data-teste="lfi-liberar">
            {salvando ? 'Liberando…' : ops.length === 1 ? verbo : `${reenvio ? 'Reenviar' : 'Liberar'} ${prontas.length} ao Fiscal`}
          </Botao>
        </div>
      </div>
    </div>
  );
}
