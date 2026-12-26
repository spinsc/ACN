// A conta lançada à mão e as contas fixas na aba Contas a pagar (P3b, 11/12/2026; decisões de Matheus Spinelli, plano local MODULO_FISCAL/PLANO_CONTAS_A_PAGAR.md).
//  • JanelaDaConta: lança (em uma ou mais parcelas mensais) ou edita a conta sem nota (aluguel, imposto, tarifa); confirma o valor da conta fixa que muda (luz, água);
//  • JanelaDasContasFixas: o cadastro das contas fixas (o título do mês nasce sozinho; criar já gera o do mês, se couber);
//  • QuadroDaConta: o que a janela do título mostra da conta (descrição, competência, centro de custo, referente, boleto).
// O centro de custo é obrigatório (um, ou vários em %); paga, a conta vira sozinha a despesa do centro. Regras em ContasAPagarAvulso.ts, gravação em ContasAPagarAvulsoDados.ts.
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { mdiPlus, mdiTrashCanOutline, mdiContentSaveOutline, mdiPencil, mdiPowerPlugOffOutline, mdiPowerPlugOutline, mdiCalendarSync, mdiDivision } from '@mdi/js';
import { Botao, Faixa, Selo, Chips } from './Interface';
import { CampoMoeda } from './CampoMoeda';
import { confirmar, pedirTexto } from './Feedback';
import { JanelaFis as Janela } from './FiscalPecasVn';   // visual novo (etapa 20, 26/12/2026)
import { EscolhaDeEmpresa } from './EscolhaDeEmpresa';
import { VinculoPicker, abrirVinculo } from './VinculoPicker';
import { LinkDeArquivo } from './ArquivoPrivadoTela';
import { centrosParaApontar, motivoBloqueio } from './CentroCustoShared';
import { rotuloDaEmpresa, type CodigoDeEmpresa } from './Empresas';
import {
  FORM_FIXA_VAZIO, FORM_VAZIO, MAXIMO_DE_PARCELAS_DA_CONTA, MAXIMO_DO_ANEXO_MB, MOTIVO_MINIMO, ROTULO_DO_REFERENTE, TIPOS_DE_REFERENTE, centavosDoValor, erroDaConta,
  erroDaContaFixa, erroDoAnexo, formDaContaFixa, formDaContaGravada, lerPercentual, mesBR, parcelasDaConta, partesDoRateio, payloadDaConta, payloadDaContaFixa,
  pedeMotivoNaEdicao, percentuaisIguais, primeiroMesSugerido, rateioParaGravar, reaisDosCentavos, textoDoDia,
  FILTROS_DAS_CONTAS, ROTULO_DA_VIGENCIA, linhaDoMesFaltando, passaNoFiltroDaConta, resumoDasAssinaturas, textoDaCobranca, valorMensalDaConta, vigenciaDaConta,
  type ContaFixa, type ContaGravada, type FormDaConta, type FormDaContaFixa, type ParteDigitada, type Referente,
} from './ContasAPagarAvulso';
import {
  enviarAnexoDaConta, gravarConta, gravarContaFixa, lerApoioDaConta, lerContasFixasDoBanco, type ApoioDaConta, type CentroParaEscolher,
} from './ContasAPagarAvulsoDados';
import type { ContasFixasLidas } from './ContasAPagarAvulso';
import { lerCartoes } from './CartoesDados';
import { nomeDoCartao, type Cartao } from './CartoesRegras';
import type { Titulo } from './ContasAPagar';
import './contasapagar.css';
import './visual-novo-financeiro.css';
import type { UsuarioLogado } from './UsuarioLogado';

const dataBR = (d: string | null | undefined) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(d ?? '')); return m ? `${m[3]}/${m[2]}/${m[1]}` : '—'; };
const dinheiro = (v: number | null | undefined) => (v == null ? '—' : v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }));
const formatarDoc = (d: string | null | undefined) => { const s = String(d || '').replace(/\D/g, ''); return s.length === 14 ? s.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, '$1.$2.$3/$4-$5') : s.length === 11 ? s.replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, '$1.$2.$3-$4') : (d || ''); };
const textoDoCentro = (c: { codigo?: string | null; nome?: string | null }) => [c.codigo, c.nome].filter(Boolean).join(' — ') || 'centro';

// ═══ Os campos que a conta avulsa e a conta fixa repetem ═══════════════════════════════════
function CamposDoCredor({ apoio, nome, doc, onChange, prefixo }: {
  apoio: ApoioDaConta | null; nome: string; doc: string; prefixo: string; onChange: (p: { credor_nome?: string; credor_doc?: string; fornecedor_id?: string | null }) => void;
}) {
  const lista = apoio?.fornecedores ?? [];
  const escolher = (texto: string) => {
    const f = lista.find(x => x.nome === texto);
    onChange(f ? { credor_nome: texto, fornecedor_id: f.id, credor_doc: doc || f.cnpj_cpf || '' } : { credor_nome: texto, fornecedor_id: null });
  };
  return (
    <>
      <div className="acn-fcad-campo"><label className="acn-label" htmlFor={`${prefixo}-credor`}>A quem se paga *</label>
        <input id={`${prefixo}-credor`} className="acn-input" list={`${prefixo}-fornecedores`} value={nome} onChange={e => escolher(e.target.value)} placeholder="Imobiliária, prefeitura, banco…" />
        <datalist id={`${prefixo}-fornecedores`}>{lista.map(f => <option key={f.id} value={f.nome} />)}</datalist></div>
      <div className="acn-fcad-campo"><label className="acn-label" htmlFor={`${prefixo}-doc`}>CPF ou CNPJ (opcional)</label>
        <input id={`${prefixo}-doc`} className="acn-input" inputMode="numeric" value={doc} onChange={e => onChange({ credor_doc: e.target.value })} /></div>
    </>
  );
}

export function CamposDoRateio({ apoio, dividir, partes, centavos, onDividir, onPartes, prefixo }: {
  apoio: ApoioDaConta | null; dividir: boolean; partes: ParteDigitada[]; centavos: number | null; prefixo: string;
  onDividir: (v: boolean) => void; onPartes: (p: ParteDigitada[]) => void;
}) {
  const centros = useMemo(() => apoio?.centros ?? [], [apoio]);
  const atuais = partes.map(p => p.centro_custo_id).filter(Boolean);
  const opcoes = (atual: string) => centrosParaApontar(centros as unknown as Record<string, unknown>[], atual || null) as Array<CentroParaEscolher & { nivel: number; bloqueado: boolean }>;
  const muda = (i: number, p: Partial<ParteDigitada>) => onPartes(partes.map((x, j) => (j === i ? { ...x, ...p } : x)));
  const rateio = rateioParaGravar(partes, dividir);
  const previa = centavos != null && dividir && rateio.every(p => Number.isFinite(p.percentual)) ? partesDoRateio(centavos, rateio) : null;
  const seletor = (i: number, p: ParteDigitada) => (
    <select id={`${prefixo}-centro-${i}`} className="acn-input" value={p.centro_custo_id} aria-label={`Centro de custo ${i + 1}`} onChange={e => muda(i, { centro_custo_id: e.target.value })}>
      <option value="">{apoio ? 'Escolha o centro de custo' : 'Lendo os centros…'}</option>
      {opcoes(p.centro_custo_id).map(c => (
        <option key={c.id} value={c.id} disabled={c.bloqueado || (atuais.includes(c.id) && c.id !== p.centro_custo_id)}>
          {'  '.repeat(c.nivel)}{c.nivel > 0 ? '└ ' : ''}{c.codigo} — {c.nome}{c.bloqueado ? ` (${motivoBloqueio(c)})` : ''}
        </option>
      ))}
    </select>
  );
  return (
    <div className="acn-quadro" data-rateio-da-conta="1">
      <div className="acn-quadro-titulo">Centro de custo *</div>
      {!dividir ? (
        <div className="acn-fcad-grade">
          <div className="acn-fcad-campo">{seletor(0, partes[0] ?? { centro_custo_id: '', pct: '100' })}</div>
        </div>
      ) : (
        <ul className="acn-cap-rateio">
          {partes.map((p, i) => (
            <li key={i}>
              {seletor(i, p)}
              <input className="acn-input acn-cap-pct" inputMode="decimal" aria-label={`Percentual ${i + 1}`} value={p.pct} onChange={e => muda(i, { pct: e.target.value })} />
              <span className="acn-fraco">%</span>
              {previa && <span className="acn-num acn-fraco">{reaisDosCentavos(previa[i]?.centavos ?? 0)}</span>}
              {partes.length > 2 && <Botao pequeno variante="discreto" icone={mdiTrashCanOutline} aria-label={`Tirar a parte ${i + 1}`} onClick={() => onPartes(partes.filter((_, j) => j !== i))} />}
            </li>
          ))}
        </ul>
      )}
      <div className="acn-fcad-barra">
        {!dividir
          ? <Botao pequeno icone={mdiDivision} onClick={() => { onDividir(true); onPartes([{ centro_custo_id: partes[0]?.centro_custo_id || '', pct: '50' }, { centro_custo_id: '', pct: '50' }]); }}>Dividir entre centros</Botao>
          : <>
            {partes.length < 10 && <Botao pequeno icone={mdiPlus} onClick={() => { const n = partes.length + 1; const pcts = percentuaisIguais(n); onPartes([...partes, { centro_custo_id: '', pct: '' }].map((x, i) => ({ ...x, pct: pcts[i] }))); }}>Mais um centro</Botao>}
            <Botao pequeno onClick={() => { const pcts = percentuaisIguais(partes.length); onPartes(partes.map((x, i) => ({ ...x, pct: pcts[i] }))); }}>Dividir igual</Botao>
            <Botao pequeno variante="discreto" onClick={() => { onDividir(false); onPartes([{ centro_custo_id: partes[0]?.centro_custo_id || '', pct: '100' }]); }}>Um centro só</Botao>
          </>}
      </div>
      {dividir && <div className="acn-fraco">Os percentuais somam {String(Math.round(partes.reduce((s, p) => s + (lerPercentual(p.pct) ?? 0), 0) * 1000) / 1000).replace('.', ',')}% (precisam somar 100%). O centavo que sobra vai para a parte maior.</div>}
    </div>
  );
}

function CampoDoReferente({ valor, onChange }: { valor: Referente | null; onChange: (v: Referente | null) => void }) {
  return (
    <div className="acn-fcad-campo" data-referente-da-conta="1">
      <span className="acn-label">Referente a (opcional)</span>
      <VinculoPicker value={valor} onSelect={v => onChange({ tipo: v.tipo, id: v.id, descricao: v.descricao })} onClear={() => onChange(null)} tipos={[...TIPOS_DE_REFERENTE]} />
    </div>
  );
}

// ═══ Lançar e editar a conta ═══════════════════════════════════════════════════════════════
const gravadaDoTitulo = (t: Titulo): ContaGravada => ({
  id: t.id, atualizado_em: t.atualizado_em, empresa: t.empresa, credor_nome: t.credor_nome, credor_doc: t.credor_doc, fornecedor_id: t.fornecedor_id, descricao: t.descricao,
  categoria_id: t.categoria_id, valor: t.valor, vencimento: t.vencimento, competencia: t.competencia, valor_a_confirmar: t.valor_a_confirmar,
  rateio: (t.rateio || []).map(r => ({ centro_custo_id: r.centro_custo_id, percentual: r.percentual })), referente_tipo: t.referente_tipo, referente_id: t.referente_id,
  referente_descricao: t.referente_descricao, anexo: t.anexo, anexo_nome: t.anexo_nome,
});

export function JanelaDaConta({ original, hoje, currentUser, onClose, onGravado, onReler }: {
  original: Titulo | null; hoje: string; currentUser: UsuarioLogado; onClose: () => void; onGravado: (texto: string) => void; onReler: () => void;
}) {
  const gravada = useMemo(() => (original ? gravadaDoTitulo(original) : null), [original]);
  const [f, setF] = useState<FormDaConta>(() => (gravada ? formDaContaGravada(gravada) : { ...FORM_VAZIO, competencia: hoje.slice(0, 7) }));
  const [compManual, setCompManual] = useState(!!gravada);   // enquanto a pessoa não mexe, a competência acompanha o mês do vencimento
  const [apoio, setApoio] = useState<ApoioDaConta | null>(null);
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [manterAnexo, setManterAnexo] = useState(true);
  const [enviado, setEnviado] = useState<{ arquivo: File; valor: string } | null>(null);
  const [erro, setErro] = useState('');
  const [reler, setReler] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const ler = useCallback(async () => { setApoio(null); setApoio(await lerApoioDaConta()); }, []);
  useEffect(() => { void ler(); }, [ler]);
  const muda = (p: Partial<FormDaConta>) => setF(x => ({ ...x, ...p }));
  const centavos = centavosDoValor(f.valor);
  const parcelas = !gravada ? parcelasDaConta(f) : [];
  const pedeMotivo = pedeMotivoNaEdicao(gravada, f);
  const confirmando = !!original?.valor_a_confirmar;

  const gravar = async () => {
    if (ocupado) return;
    if (apoio?.erro || !apoio) { setErro(apoio?.erro || 'Espere ler os centros de custo.'); return; }
    const e = erroDaConta(f, hoje, gravada) || erroDoAnexo(arquivo);
    if (e) { setErro(e); setReler(false); return; }
    setErro(''); setReler(false); setOcupado(true);
    let anexo: { caminho: string; nome: string } | null = gravada?.anexo && manterAnexo && !arquivo ? { caminho: gravada.anexo, nome: gravada.anexo_nome || 'anexo' } : null;
    if (arquivo) {
      let valor = enviado && enviado.arquivo === arquivo ? enviado.valor : '';
      if (!valor) {
        const up = await enviarAnexoDaConta(arquivo);
        if (!up.valor) { setOcupado(false); setErro(up.erro); return; }
        valor = up.valor; setEnviado({ arquivo, valor });
      }
      anexo = { caminho: valor, nome: arquivo.name };
    }
    const r = await gravarConta(payloadDaConta(f, gravada, anexo), currentUser);
    setOcupado(false);
    if (!r.ok) { setErro(r.erro); setReler(r.reler); return; }
    if (!gravada) onGravado(r.numeros.length > 1 ? `Conta lançada em ${r.numeros.length} parcelas: ${r.numeros.join(', ')}.` : `Conta lançada: ${r.numeros[0] || ''}.`);
    else onGravado(confirmando ? `Valor de ${gravada && original?.numero} confirmado: ${centavos != null ? reaisDosCentavos(centavos) : ''}.` : `${original?.numero} atualizado.`);
  };

  const tituloDaJanela = !original ? 'Lançar conta a pagar' : confirmando ? `Confirmar o valor — ${original.numero}` : `Editar a conta — ${original.numero}`;
  return (
    <Janela titulo={tituloDaJanela} onClose={onClose}
      rodape={<><Botao variante="primario" icone={mdiContentSaveOutline} onClick={gravar} disabled={ocupado || !apoio}>{ocupado ? 'Gravando…' : !original ? (parcelas.length > 1 ? `Lançar ${parcelas.length} parcelas` : 'Lançar a conta') : confirmando ? 'Confirmar o valor' : 'Gravar'}</Botao><Botao onClick={onClose}>Voltar</Botao></>}>
      <div className="acn-ajuda">
        {!original
          ? <>Conta a pagar <strong>sem nota de entrada</strong>: aluguel, imposto, tarifa, contador. O que vem com nota nasce sozinho da nota; o que se repete todo mês vai em <strong>Contas fixas</strong>. Paga, a conta vira sozinha a despesa do centro de custo; em aberto, conta como comprometido no centro.</>
          : confirmando ? <>Esta conta fixa muda de valor todo mês e nasceu com o do último mês ({dinheiro(original.valor)}). Digite o valor da conta que chegou: só então se programa o pagamento.</>
            : <>Muda-se a conta enquanto ela não está programada. Mudar o valor ou o vencimento pede o motivo (fica no histórico).</>}
      </div>
      {apoio?.erro && <Faixa tom="erro" acao={<Botao pequeno onClick={ler}>Tentar de novo</Botao>}>{apoio.erro}</Faixa>}
      {erro && <Faixa tom="erro" acao={reler ? <Botao pequeno onClick={onReler}>Fechar e ler de novo</Botao> : undefined}>{erro}</Faixa>}
      <EscolhaDeEmpresa rotulo="Empresa que paga *" valor={(f.empresa as CodigoDeEmpresa | null)} onChange={v => muda({ empresa: v })} desabilitado={ocupado} />
      <div className="acn-fcad-grade">
        <CamposDoCredor apoio={apoio} nome={f.credor_nome} doc={f.credor_doc} prefixo="cav" onChange={p => muda(p)} />
        <div className="acn-fcad-campo"><label className="acn-label" htmlFor="cav-desc">Descrição *</label>
          <input id="cav-desc" className="acn-input" value={f.descricao} onChange={e => muda({ descricao: e.target.value })} placeholder="Aluguel de dezembro, DAS, tarifa…" /></div>
        <div className="acn-fcad-campo"><label className="acn-label" htmlFor="cav-cat">Categoria (opcional)</label>
          <select id="cav-cat" className="acn-input" value={f.categoria_id} onChange={e => muda({ categoria_id: e.target.value })}>
            <option value="">Sem categoria</option>
            {(apoio?.categorias ?? []).filter(c => c.ativo !== false || c.id === f.categoria_id).map(c => <option key={c.id} value={c.id}>{c.nome}</option>)}
          </select></div>
        <div className="acn-fcad-campo"><label className="acn-label" htmlFor="cav-valor">{confirmando ? 'Valor da conta que chegou *' : parcelas.length > 1 ? 'Valor total *' : 'Valor *'}</label>
          <CampoMoeda id="cav-valor" className="acn-input acn-cap-valor" value={f.valor} onChange={(v: string) => muda({ valor: v })} /></div>
        <div className="acn-fcad-campo"><label className="acn-label" htmlFor="cav-venc">{parcelas.length > 1 ? 'Vencimento da 1ª parcela *' : 'Vencimento *'}</label>
          <input id="cav-venc" className="acn-input" type="date" min="2026-12-01" value={f.vencimento}
            onChange={e => muda(compManual || !e.target.value ? { vencimento: e.target.value } : { vencimento: e.target.value, competencia: e.target.value.slice(0, 7) })} /></div>
        <div className="acn-fcad-campo"><label className="acn-label" htmlFor="cav-comp">Competência (mês) *</label>
          <input id="cav-comp" className="acn-input" type="month" value={f.competencia} onChange={e => { setCompManual(true); muda({ competencia: e.target.value }); }} /></div>
        {!original && (
          <div className="acn-fcad-campo"><label className="acn-label" htmlFor="cav-parc">Parcelas (mensais)</label>
            <input id="cav-parc" className="acn-input" type="number" min={1} max={MAXIMO_DE_PARCELAS_DA_CONTA} value={f.parcelas} onChange={e => muda({ parcelas: e.target.value })} /></div>
        )}
      </div>
      {parcelas.length > 1 && (
        <ul className="acn-cap-parcelas-previstas" data-parcelas-da-conta="1">
          {parcelas.map(p => <li key={p.n}>{p.n}/{p.de} · vence {dataBR(p.vencimento)} · competência {mesBR(p.competencia)} · <strong>{reaisDosCentavos(p.centavos)}</strong></li>)}
        </ul>
      )}
      <CamposDoRateio apoio={apoio} dividir={f.dividir} partes={f.partes} centavos={centavos} prefixo="cav" onDividir={v => muda({ dividir: v })} onPartes={p => muda({ partes: p })} />
      <div className="acn-fcad-grade">
        <CampoDoReferente valor={f.referente} onChange={v => muda({ referente: v })} />
        <div className="acn-fcad-campo"><label className="acn-label" htmlFor="cav-anexo">Boleto ou conta (opcional, PDF ou imagem até {MAXIMO_DO_ANEXO_MB} MB)</label>
          {gravada?.anexo && manterAnexo && !arquivo
            ? <div className="acn-cap-anexo"><LinkDeArquivo valor={gravada.anexo} nome={gravada.anexo_nome || 'anexo'}>{gravada.anexo_nome || 'anexo'}</LinkDeArquivo><Botao pequeno variante="discreto" onClick={() => setManterAnexo(false)}>Trocar</Botao></div>
            : <input id="cav-anexo" className="acn-input" type="file" accept="application/pdf,image/png,image/jpeg,image/webp" onChange={e => setArquivo(e.target.files?.[0] ?? null)} />}
        </div>
      </div>
      {pedeMotivo && (
        <div className="acn-fcad-campo"><label className="acn-label" htmlFor="cav-motivo">Motivo da mudança (obrigatório, {MOTIVO_MINIMO} letras ou mais)</label>
          <input id="cav-motivo" className="acn-input" value={f.motivo} onChange={e => muda({ motivo: e.target.value })} /></div>
      )}
    </Janela>
  );
}

// ═══ O que a janela do título mostra da conta ══════════════════════════════════════════════
export function QuadroDaConta({ t }: { t: Titulo }) {
  return (
    <dl className="acn-fcad-dados" data-quadro-da-conta="1">
      <div><dt>Conta</dt><dd><strong>{t.descricao || '—'}</strong>{t.categoria ? <div className="acn-fraco">{t.categoria}</div> : null}</dd></div>
      <div><dt>Competência</dt><dd>{mesBR(t.competencia)}</dd></div>
      <div><dt>Centro de custo</dt><dd>{(t.rateio || []).length
        ? <ul className="acn-cap-rateio-lido">{(t.rateio || []).map(r => <li key={r.centro_custo_id}>{textoDoCentro(r)}{(t.rateio || []).length > 1 ? ` · ${String(r.percentual).replace('.', ',')}%` : ''}</li>)}</ul>
        : '—'}</dd></div>
      {t.referente_tipo && t.referente_id && <div><dt>Referente a</dt><dd><button type="button" className="acn-cap-link" onClick={() => abrirVinculo({ tipo: t.referente_tipo as string, id: t.referente_id as string, descricao: t.referente_descricao || '' })}>{ROTULO_DO_REFERENTE[t.referente_tipo] || t.referente_tipo} {t.referente_descricao || t.referente_id}</button></dd></div>}
      {t.anexo && <div><dt>Boleto ou conta</dt><dd><LinkDeArquivo valor={t.anexo} nome={t.anexo_nome || 'anexo'}>{t.anexo_nome || 'anexo'}</LinkDeArquivo></dd></div>}
      <div><dt>Origem</dt><dd>{t.origem === 'conta_fixa' ? <>Conta fixa {t.conta_fixa_numero || ''} (gerada sozinha)</> : <>Lançada à mão{t.criado_por ? ` por ${t.criado_por}` : ''}</>}
        {t.valor_a_confirmar && <div><Selo familia="erro" ponto={false}>Valor a confirmar</Selo> <span className="acn-fraco">nasceu com o valor do último mês</span></div>}</dd></div>
    </dl>
  );
}

// ═══ As contas fixas ═══════════════════════════════════════════════════════════════════════
export function JanelaDasContasFixas({ hoje, currentUser, onClose, onMudou }: {
  hoje: string; currentUser: UsuarioLogado; onClose: () => void; onMudou: (texto: string) => void;
}) {
  const [lidas, setLidas] = useState<{ lidas: ContasFixasLidas | null; erro: string } | null>(null);
  const [editando, setEditando] = useState<ContaFixa | 'nova' | null>(null);
  const [filtro, setFiltro] = useState<string>('todas');
  const [aviso, setAviso] = useState('');
  const [erro, setErro] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const ler = useCallback(async () => { setLidas(null); setLidas(await lerContasFixasDoBanco()); }, []);
  useEffect(() => { void ler(); }, [ler]);
  const contas = lidas?.lidas?.contas ?? [];
  const visiveis = contas.filter(c => passaNoFiltroDaConta(filtro, c));
  const resumo = resumoDasAssinaturas(contas, hoje);

  const alternar = async (c: ContaFixa) => {
    if (ocupado) return;
    let motivo = '';
    if (c.ativo) {
      const m = await pedirTexto(`Desativar a conta fixa ${c.numero} (${c.descricao})? Os títulos já gerados continuam; nenhum novo nasce. Diga o motivo (${MOTIVO_MINIMO} letras ou mais).`);
      if (m == null) return;
      if (m.trim().length < MOTIVO_MINIMO) { setErro(`Diga o motivo de desativar (${MOTIVO_MINIMO} letras ou mais). Nada foi gravado.`); return; }
      motivo = m.trim();
    } else if (!(await confirmar(`Reativar a conta fixa ${c.numero} (${c.descricao})? Se o mês atual couber, o título dele nasce agora.`))) return;
    setErro(''); setOcupado(true);
    const r = await gravarContaFixa({ acao: c.ativo ? 'desativar' : 'reativar', id: c.id, atualizado_em: c.atualizado_em, motivo }, currentUser);
    setOcupado(false);
    if (!r.ok) { setErro(r.erro); if (r.reler) void ler(); return; }
    const texto = c.ativo ? `Conta fixa ${c.numero} desativada.` : `Conta fixa ${c.numero} reativada.${r.gerados ? (c.cartao_id ? ' A linha deste mês nasceu na fatura.' : ' O título deste mês nasceu.') : ''}`;
    setAviso(texto); onMudou(texto); void ler();
  };

  if (editando) {
    return <FormDaFixa original={editando === 'nova' ? null : editando} hoje={hoje} currentUser={currentUser} onVoltar={() => setEditando(null)}
      onGravado={texto => { setEditando(null); setAviso(texto); onMudou(texto); void ler(); }} />;
  }
  return (
    <Janela titulo="Contas fixas" onClose={onClose} rodape={<Botao onClick={onClose}>Fechar</Botao>}>
      <div className="acn-ajuda">Aluguel, internet, contador: o que se paga todo mês. <strong>O título do mês nasce sozinho</strong> (no dia 1, de manhã; a conta nova já gera o do mês, se couber), com o vencimento no dia combinado. A conta que <strong>muda de valor</strong> (luz, água) nasce com o último valor confirmado e a marca "valor a confirmar": confirme o valor da conta que chegou antes de programar o pagamento. Marque uma conta como <strong>assinatura ou contrato</strong> para vê-la na visão Assinaturas; se ela é paga <strong>no cartão</strong>, em vez do título nasce, no dia da cobrança, a linha da fatura aberta.</div>
      {aviso && <Faixa tom="ok">{aviso}</Faixa>}
      {erro && <Faixa tom="erro">{erro}</Faixa>}
      {lidas?.erro && <Faixa tom="erro" acao={<Botao pequeno onClick={ler}>Tentar de novo</Botao>}>Não foi possível ler as contas fixas ({lidas.erro}).</Faixa>}
      <div className="acn-fcad-barra">
        <Chips rotulo="Mostrar" ativo={filtro} onChange={setFiltro} itens={FILTROS_DAS_CONTAS.map(x => ({ id: x.id, rotulo: `${x.rotulo} (${contas.filter(c => passaNoFiltroDaConta(x.id, c)).length})` }))} />
        <Botao pequeno variante="primario" icone={mdiPlus} onClick={() => { setAviso(''); setErro(''); setEditando('nova'); }} disabled={!lidas || !!lidas.erro}>Nova conta fixa</Botao>
      </div>
      {filtro !== 'contas' && resumo.vigentes > 0 && (
        <div className="acn-ajuda" data-teste="resumo-das-assinaturas"><strong>{resumo.vigentes === 1 ? '1 assinatura vigente' : `${resumo.vigentes} assinaturas vigentes`}</strong>: {dinheiro(resumo.total)} por mês{resumo.porEmpresa.length > 1 ? ` (${resumo.porEmpresa.map(x => `${x.empresa} ${dinheiro(x.total)}`).join(' · ')})` : resumo.porEmpresa.length === 1 ? ` (${resumo.porEmpresa[0].empresa})` : ''}. O valor é o da última cobrança; a assinatura de valor que muda vale pelo mês anterior.</div>
      )}
      <div className="acn-rolagem">
        <table className="acn-tabela acn-densa acn-cap-fixas">
          <thead><tr><th>Conta</th><th>A quem</th><th>Vence</th><th className="acn-dir">Valor</th><th>Centro de custo</th><th>Ações</th></tr></thead>
          <tbody>
            {visiveis.map(c => (
              <tr key={c.id} data-conta-fixa={c.numero} className={c.ativo ? undefined : 'acn-cap-cancelado'}>
                <td><strong>{c.numero}</strong> · {c.descricao} <Selo familia="neutro" ponto={false}>{rotuloDaEmpresa(c.empresa)}</Selo>{c.assinatura && <> <Selo familia="info" ponto={false}>Assinatura</Selo> <Selo familia={vigenciaDaConta(c, hoje) === 'vigente' ? 'ok' : 'neutro'} ponto={false}>{ROTULO_DA_VIGENCIA[vigenciaDaConta(c, hoje)]}</Selo></>}{!c.ativo && <> <Selo familia="neutro" ponto={false}>Desativada</Selo></>}
                  {c.categoria && <div className="acn-fraco">{c.categoria}</div>}</td>
                <td>{c.credor_nome}<div className="acn-fraco">{formatarDoc(c.credor_doc)}</div>{c.cartao_id && <div className="acn-fraco">no cartão {c.cartao}{c.cartao_final4 ? ` (final ${c.cartao_final4})` : ''}{c.cartao_ativo ? '' : ' · cartão desativado: a linha não nasce'}</div>}</td>
                <td>{c.cartao_id ? textoDaCobranca(c.dia_vencimento) : textoDoDia(c.dia_vencimento)}<div className="acn-fraco">desde {mesBR(c.inicio)}{c.fim ? ` até ${mesBR(c.fim)}` : ''}</div>
                  <div className="acn-fraco" data-ultimo-mes="1">{c.cartao_id ? (c.ultimo_cartao ? <>{c.ultimo_cartao.tirada ? `linha de ${mesBR(c.ultimo_cartao.mes)} tirada da fatura` : `linha de ${mesBR(c.ultimo_cartao.mes)}: ${dinheiro(c.ultimo_cartao.valor)}`}</> : 'ainda nenhuma linha na fatura') : c.ultimo ? <>último: {mesBR(c.ultimo.competencia)} · {c.ultimo.numero} · {c.ultimo.situacao === 'pago' ? 'pago' : c.ultimo.situacao === 'cancelado' ? 'cancelado' : c.ultimo.valor_a_confirmar ? <span className="acn-txt-erro">valor a confirmar</span> : 'a pagar'}</> : 'ainda nenhum título'}</div>
                  {linhaDoMesFaltando(c, hoje) && <div data-teste="linha-faltando"><Selo familia="atencao" ponto={false}>A linha de {mesBR(hoje.slice(0, 7) + '-01')} não nasceu</Selo><div className="acn-fraco">Veja se a fatura já fechou ou se o cartão está ativo; se a cobrança veio, lance o gasto à mão.</div></div>}</td>
                <td className="acn-dir acn-num acn-nowrap">{dinheiro(valorMensalDaConta(c))}{c.valor_muda && <div className="acn-fraco">muda todo mês</div>}</td>
                <td>{c.rateio.map(r => <div key={r.centro_custo_id}>{textoDoCentro(r)}{c.rateio.length > 1 ? ` · ${String(r.percentual).replace('.', ',')}%` : ''}</div>)}</td>
                <td><div className="acn-fcad-acoes">
                  <Botao pequeno icone={mdiPencil} onClick={() => { setAviso(''); setErro(''); setEditando(c); }} disabled={ocupado}>Editar</Botao>
                  <Botao pequeno variante="discreto" icone={c.ativo ? mdiPowerPlugOffOutline : mdiPowerPlugOutline} onClick={() => alternar(c)} disabled={ocupado}>{c.ativo ? 'Desativar…' : 'Reativar'}</Botao>
                </div></td>
              </tr>
            ))}
            {!visiveis.length && <tr><td colSpan={6} className="acn-centro acn-fraco">{!lidas ? 'Lendo as contas fixas…' : lidas.erro ? 'As contas fixas não foram lidas.' : contas.length ? 'Nenhuma conta neste filtro.' : 'Nenhuma conta fixa cadastrada.'}</td></tr>}
          </tbody>
        </table>
      </div>
    </Janela>
  );
}

function FormDaFixa({ original, hoje, currentUser, onVoltar, onGravado }: {
  original: ContaFixa | null; hoje: string; currentUser: UsuarioLogado; onVoltar: () => void; onGravado: (texto: string) => void;
}) {
  const [f, setF] = useState<FormDaContaFixa>(() => (original ? formDaContaFixa(original) : { ...FORM_FIXA_VAZIO }));
  const [inicioManual, setInicioManual] = useState(!!original);
  const [apoio, setApoio] = useState<ApoioDaConta | null>(null);
  const [cartoes, setCartoes] = useState<Cartao[]>([]);
  const [erroCartoes, setErroCartoes] = useState('');
  const [erro, setErro] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const ler = useCallback(async () => { setApoio(null); const [a, k] = await Promise.all([lerApoioDaConta(), lerCartoes()]); setErroCartoes(k.erro); if (!k.erro) setCartoes(k.cartoes); setApoio(a); }, []);
  useEffect(() => { void ler(); }, [ler]);
  const muda = (p: Partial<FormDaContaFixa>) => setF(x => ({ ...x, ...p }));
  const escolherCartao = (id: string) => { const c = cartoes.find(x => x.id === id); muda(c ? { cartao_id: c.id, empresa: c.empresa } : { cartao_id: '' }); };
  const mudaDia = (dia: string) => muda(inicioManual || !/^\d{1,2}$/.test(dia) ? { dia } : { dia, inicio: primeiroMesSugerido(Number(dia), hoje) });
  const gravar = async () => {
    if (ocupado) return;
    if (apoio?.erro || !apoio) { setErro(apoio?.erro || 'Espere ler os centros de custo.'); return; }
    if (f.cartao_id && erroCartoes) { setErro(`Não foi possível ler os cartões (${erroCartoes}). Tente de novo.`); return; }
    const e = erroDaContaFixa(f, hoje, cartoes);
    if (e) { setErro(e); return; }
    setErro(''); setOcupado(true);
    const r = await gravarContaFixa(payloadDaContaFixa(f, original), currentUser);
    setOcupado(false);
    if (!r.ok) { setErro(r.erro); return; }
    onGravado(`${original ? `Conta fixa ${r.numero} atualizada (vale para os próximos meses).` : `Conta fixa ${r.numero} criada.`}${r.gerados ? (f.cartao_id ? ' A linha deste mês nasceu na fatura.' : ' O título deste mês nasceu.') : ''}`);
  };
  return (
    <Janela titulo={original ? `Editar a conta fixa ${original.numero}` : 'Nova conta fixa'} onClose={onVoltar}
      rodape={<><Botao variante="primario" icone={mdiCalendarSync} onClick={gravar} disabled={ocupado || !apoio}>{ocupado ? 'Gravando…' : original ? 'Gravar' : 'Criar a conta fixa'}</Botao><Botao onClick={onVoltar}>Voltar à lista</Botao></>}>
      {original && <div className="acn-ajuda">A mudança vale para os próximos meses; o título que já nasceu se corrige nele, nas Contas a pagar.</div>}
      {apoio?.erro && <Faixa tom="erro" acao={<Botao pequeno onClick={ler}>Tentar de novo</Botao>}>{apoio.erro}</Faixa>}
      {erro && <Faixa tom="erro">{erro}</Faixa>}
      {erroCartoes && <Faixa tom="erro" acao={<Botao pequeno onClick={ler}>Tentar de novo</Botao>}>Não foi possível ler os cartões: {erroCartoes}</Faixa>}
      <EscolhaDeEmpresa rotulo="Empresa que paga *" valor={(f.empresa as CodigoDeEmpresa | null)} onChange={v => muda({ empresa: v })} desabilitado={ocupado || !!f.cartao_id} />
      <div className="acn-fcad-grade">
        <div className="acn-fcad-campo"><label className="acn-label" htmlFor="cfx-desc">Descrição *</label>
          <input id="cfx-desc" className="acn-input" value={f.descricao} onChange={e => muda({ descricao: e.target.value })} placeholder="Aluguel do galpão, internet, contador…" /></div>
        <CamposDoCredor apoio={apoio} nome={f.credor_nome} doc={f.credor_doc} prefixo="cfx" onChange={p => muda(p)} />
        <div className="acn-fcad-campo"><label className="acn-label" htmlFor="cfx-cat">Categoria (opcional)</label>
          <select id="cfx-cat" className="acn-input" value={f.categoria_id} onChange={e => muda({ categoria_id: e.target.value })}>
            <option value="">Sem categoria</option>
            {(apoio?.categorias ?? []).filter(c => c.ativo !== false || c.id === f.categoria_id).map(c => <option key={c.id} value={c.id}>{c.nome}</option>)}
          </select></div>
        <div className="acn-fcad-campo"><label className="acn-label" htmlFor="cfx-valor">{f.valor_muda ? 'Valor de partida *' : 'Valor do mês *'}</label>
          <CampoMoeda id="cfx-valor" className="acn-input acn-cap-valor" value={f.valor} onChange={(v: string) => muda({ valor: v })} /></div>
        <div className="acn-fcad-campo"><label className="acn-label" htmlFor="cfx-dia">{f.cartao_id ? 'Dia da cobrança no cartão *' : 'Dia do vencimento *'}</label>
          <input id="cfx-dia" className="acn-input" inputMode="numeric" value={f.dia} onChange={e => mudaDia(e.target.value.replace(/\D/g, '').slice(0, 2))} placeholder="1 a 31" /></div>
        <div className="acn-fcad-campo"><label className="acn-label" htmlFor="cfx-ini">Primeiro mês *</label>
          <input id="cfx-ini" className="acn-input" type="month" min="2026-12" value={f.inicio} onChange={e => { setInicioManual(true); muda({ inicio: e.target.value }); }} /></div>
        <div className="acn-fcad-campo"><label className="acn-label" htmlFor="cfx-fim">Último mês (opcional)</label>
          <input id="cfx-fim" className="acn-input" type="month" value={f.fim} onChange={e => muda({ fim: e.target.value })} /></div>
      </div>
      <label className={'acn-sac-opcao' + (f.valor_muda ? ' on' : '')}><input type="checkbox" checked={f.valor_muda} onChange={e => muda({ valor_muda: e.target.checked })} />
        O valor muda todo mês (luz, água, telefone, assinatura em dólar): {f.cartao_id ? 'a linha da fatura nasce com o valor da linha do mês anterior' : 'o título nasce com o último valor confirmado e "valor a confirmar"'}</label>
      <label className={'acn-sac-opcao' + (f.assinatura ? ' on' : '')}><input type="checkbox" checked={f.assinatura} onChange={e => muda(e.target.checked ? { assinatura: true } : { assinatura: false, cartao_id: '' })} />
        É uma assinatura ou contrato (aparece na visão Assinaturas, com o valor mensal e se está vigente)</label>
      {f.assinatura && (
        <div className="acn-fcad-campo"><label className="acn-label" htmlFor="cfx-cartao">Como é paga</label>
          <select id="cfx-cartao" className="acn-input" value={f.cartao_id} onChange={e => escolherCartao(e.target.value)} disabled={ocupado}>
            <option value="">Boleto, Pix ou depósito (nasce o título do mês)</option>
            {cartoes.filter(c => c.ativo || c.id === f.cartao_id).map(c => <option key={c.id} value={c.id}>No cartão {nomeDoCartao(c)}</option>)}
          </select></div>
      )}
      {f.cartao_id && <div className="acn-ajuda" data-teste="ajuda-do-cartao">Todo mês, no <strong>dia da cobrança</strong>, nasce a linha na fatura aberta do cartão, com o valor combinado, e o Financeiro confere com o PDF do banco ao fechar a fatura (a aba Cartões tem <strong>Corrigir valor</strong>). Não nasce título: o título é o da fatura. A linha que você tirar da fatura não nasce de novo. A empresa que paga é a do cartão.</div>}
      <CamposDoRateio apoio={apoio} dividir={f.dividir} partes={f.partes} centavos={centavosDoValor(f.valor)} prefixo="cfx" onDividir={v => muda({ dividir: v })} onPartes={p => muda({ partes: p })} />
      <div className="acn-fcad-grade"><CampoDoReferente valor={f.referente} onChange={v => muda({ referente: v })} /></div>
    </Janela>
  );
}
