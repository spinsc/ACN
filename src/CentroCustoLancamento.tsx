// ─────────────────────────────────────────────────────────────────────────────
// LANÇAMENTO DE DESPESA DO CENTRO DE CUSTO — mais completo (Etapa 15d do ux-fluxo, 05/10/2026)
//
// A despesa avulsa só tinha valor, descrição e data. O usuário pediu "o mais completo possível, mas simples de usar": agora ela
// pode ter CATEGORIA (lista configurável), FORNECEDOR, NÚMERO DA NF, DATA DE COMPETÊNCIA (o mês a que pertence, separado da data do
// pagamento), ANEXO do comprovante e ter RATEIO entre centros (ex.: 60% / 40%; a soma tem de dar 100% e o valor se divide sem sobrar nem faltar centavo).
// A despesa RECORRENTE daqui (com o botão "Lançar as recorrentes do mês") saiu em 11/12/2026 (P3b das contas a pagar, decisão de Matheus Spinelli): o que se repete
// todo mês é CONTA FIXA, em Financeiro › Contas a pagar; o título do mês nasce sozinho e, pago, vira a despesa do centro. Nenhuma recorrência estava cadastrada.
// Aqui fica só o que já foi pago fora das contas a pagar (cartão, caixa).
//
// Decisões da etapa (registradas no plano):
//  • o rateio vale só para DESPESA AVULSA À VISTA (a compra continua com um centro só; contrato parcelado não ratea — as medições
//    de um contrato teriam de seguir a divisão e isso é outro desenho);
//  • a competência é sempre o PRIMEIRO dia do mês; despesa sem competência (as de antes) vale pelo mês da data;
//  • a sobra de centavos do rateio vai para a parte de MAIOR percentual (a primeira, se empatar), para a soma fechar exata.
// ─────────────────────────────────────────────────────────────────────────────
import React, { useState, useEffect } from 'react';
import type { Database as BancoDespesas } from './banco/tipos.financeiro';
import { confirmarRemocao } from './Feedback';
import { bancoFinanceiro as supabase } from './banco';
import { logChange } from './AuditSystem';
import { mostrarAviso } from './Feedback';
import { Botao, Chips, Faixa, hojeISO } from './Interface';
import { centrosParaApontar, motivoBloqueio, lerValorBR, lerParcelas, MSG_PARCELAS, fetchCentrosCusto } from './CentroCustoShared';
import { EscolherAnexos } from './ComprasFluxo';
import { enviarAnexosDespesa } from './DespesaAnexos';
import { conferirMesesAbertos, mesDe } from './CentroCustoFechamento';
import { mdiPlus, mdiTrashCanOutline } from '@mdi/js';
import { CampoMoeda } from './CampoMoeda';
import type { Livre } from './LivreTipos';
import { codigoDaEmpresa, empresaParaGravar, erroDaEmpresaObrigatoria } from './Empresas';
import type { CodigoDeEmpresa } from './Empresas';
import { EscolhaDeEmpresa } from './EscolhaDeEmpresa';

const r2 = (v: number) => Math.round((Number(v) || 0) * 100) / 100;
const reais = (v: unknown) => (Number(v) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const paraCampo = (v: unknown) => String(v).replace('.', ',');
export const ultimoDiaDoMes = (ano: number, mes: number) => new Date(ano, mes, 0).getDate();

// ─── RATEIO ───────────────────────────────────────────────────────────────────
type LinhaDeDespesa = BancoDespesas['public']['Tables']['centro_custo_despesas']['Insert'];
export type ParteRateio = { centroId: string; percentual: number };

/** Divide `total` entre as partes, em centavos: cada uma leva o seu percentual (para baixo) e a SOBRA vai para a de maior percentual. A soma fecha exata. */
export function ratearValor(total: number, partes: ParteRateio[]) {
  const cent = Math.round((Number(total) || 0) * 100);
  const base = partes.map(p => Math.floor(cent * p.percentual / 100 + 1e-9));
  const resto = cent - base.reduce((a, b) => a + b, 0);
  let maior = 0;
  partes.forEach((p, i) => { if (p.percentual > partes[maior].percentual) maior = i; });
  base[maior] += resto;
  return partes.map((p, i) => ({ ...p, valor: base[i] / 100 }));
}

/** O que falta para o rateio valer (texto para a pessoa) ou null. Percentual vazio ou inválido chega como null/NaN. */
export function validarRateio(partes: Array<{ centroId: string; percentual: number | null }>): string | null {
  if (!partes || partes.length < 2) return 'Para ratear, escolha pelo menos dois centros.';
  if (partes.some(p => !p.centroId)) return 'Escolha o centro de cada parte do rateio.';
  if (new Set(partes.map(p => p.centroId)).size !== partes.length) return 'O mesmo centro aparece duas vezes no rateio.';
  if (partes.some(p => p.percentual == null || !Number.isFinite(p.percentual) || p.percentual <= 0)) return 'Informe o percentual de cada parte (maior que zero).';
  const soma = r2(partes.reduce((s, p) => s + (p.percentual as number), 0) * 1000) / 1000;
  if (Math.abs(soma - 100) > 0.0005) return `Os percentuais somam ${String(soma).replace('.', ',')}% — precisam somar 100%.`;
  return null;
}

/** Percentuais iguais para n partes (a sobra de milésimos vai para a última): 3 → 33,333 · 33,333 · 33,334. */
export function percentuaisIguais(n: number): string[] {
  const base = Math.floor(100 / n * 1000) / 1000;
  return Array.from({ length: n }, (_, i) => paraCampo(i === n - 1 ? r2((100 - base * (n - 1)) * 1000) / 1000 : base));
}

const novoUuid = () => (globalThis.crypto?.randomUUID ? globalThis.crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => { const r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16); }));

/** As linhas de despesa que um lançamento gera: uma, ou uma por parte do rateio (todas no mesmo grupo). `base` = os campos comuns. */
export function montarLinhasDespesa({ base, valor, centroId, partes }: { base: Livre; valor: number; centroId: string; partes?: ParteRateio[] | null }) {
  if (!partes || !partes.length) return [{ ...base, centro_custo_id: centroId, valor: r2(valor) }];
  const grupo = novoUuid();
  return ratearValor(valor, partes).map(p => ({ ...base, centro_custo_id: p.centroId, valor: p.valor, rateio_grupo_id: grupo, rateio_percentual: p.percentual }));
}

const opcoesCentro = (centros: Livre[], atual: string | null) => centrosParaApontar(centros, atual || null);
const rotuloOpcao = (c: Livre) => `${'　'.repeat(c.nivel)}${c.nivel > 0 ? '└ ' : ''}${c.codigo} — ${c.nome}${c.bloqueado ? ` (${motivoBloqueio(c)})` : ''}`;

// ─── A JANELA DE LANÇAR DESPESA ───────────────────────────────────────────────
export function ModalLancarDespesa({ centro, currentUser, onClose, onSalvo }: Livre) {
  const [forma, setForma] = useState<'vista' | 'parcelado'>('vista');
  const [valor, setValor] = useState('');
  const [descricao, setDescricao] = useState('');
  const [data, setData] = useState(() => hojeISO());
  const [competencia, setCompetencia] = useState(() => hojeISO().slice(0, 7));
  const [compManual, setCompManual] = useState(false);          // enquanto a pessoa não mexe, a competência acompanha o mês da data
  const [categoriaId, setCategoriaId] = useState('');
  const [fornecedor, setFornecedor] = useState('');
  const [numeroNf, setNumeroNf] = useState('');
  // 04/12/2026 ("Uma operação, dois CNPJ"): a despesa é de UM CNPJ. Vem do centro quando ele diz uma empresa só; centro das duas (ou sem empresa) pede a escolha. Nunca vira ACN por padrão.
  const [empresa, setEmpresa] = useState<CodigoDeEmpresa | null>(() => codigoDaEmpresa(centro?.empresa));
  const [parcelas, setParcelas] = useState('');
  const [anexos, setAnexos] = useState<File[]>([]);
  const [ratear, setRatear] = useState(false);
  const [partes, setPartes] = useState<Array<{ centroId: string; pct: string }>>([{ centroId: centro.id, pct: '60' }, { centroId: '', pct: '40' }]);
  const [categorias, setCategorias] = useState<Livre[]>([]);
  const [centros, setCentros] = useState<Livre[]>([]);
  const [erro, setErro] = useState('');
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    supabase.from('centro_custo_categorias').select('*').order('ordem').order('nome').then(({ data: d }) => setCategorias((d || []).filter((c) => c.ativo)));
    fetchCentrosCusto().then(setCentros);
  }, []);
  useEffect(() => { if (!compManual) setCompetencia(String(data || '').slice(0, 7)); }, [data, compManual]);

  const v = lerValorBR(valor);
  const vOk = v !== null && Number.isFinite(v) && v > 0;
  const ehParcelado = forma === 'parcelado';
  const parcelasLidas = lerParcelas(parcelas);
  const partesNum = partes.map(p => ({ centroId: p.centroId, percentual: lerValorBR(p.pct) }));
  const somaPct = r2(partesNum.reduce((s, p) => s + (Number.isFinite(p.percentual as number) ? (p.percentual as number) : 0), 0) * 1000) / 1000;
  const previa = ratear && vOk && !validarRateio(partesNum) ? ratearValor(v as number, partesNum as ParteRateio[]) : null;

  const trocarForma = (f: 'vista' | 'parcelado') => { setForma(f); if (f === 'parcelado') setRatear(false); };
  const setParte = (i: number, k: 'centroId' | 'pct', val: string) => setPartes(ps => ps.map((p, j) => (j === i ? { ...p, [k]: val } : p)));

  const salvar = async () => {
    setErro('');
    if (!vOk) { setErro(ehParcelado ? 'Informe o valor total negociado.' : 'Informe um valor válido (maior que zero).'); return; }
    if (!descricao.trim()) { setErro('Informe a descrição da despesa.'); return; }
    if (!data) { setErro('Informe a data.'); return; }
    const faltaEmpresa = erroDaEmpresaObrigatoria(empresa, 'que paga a despesa');
    if (faltaEmpresa) { setErro(faltaEmpresa); return; }
    if (!/^\d{4}-\d{2}$/.test(competencia)) { setErro('Informe o mês de competência.'); return; }
    if (ehParcelado && !parcelasLidas.ok) { setErro(MSG_PARCELAS); return; }
    if (ratear) { const f = validarRateio(partesNum); if (f) { setErro(f); return; } }

    setSalvando(true);
    // Etapa 15e-2 (05/10/2026): mês fechado não recebe despesa — conferido no banco AGORA, antes de criar qualquer coisa
    const trava = await conferirMesesAbertos([mesDe(competencia)]);
    if (!trava.ok) { setSalvando(false); setErro(trava.mensagem); return; }
    const quem = { criado_por: currentUser?.email, criado_por_nome: currentUser?.nome || 'Sistema' };
    // as linhas da despesa
    const base: Livre = {
      descricao: descricao.trim(), data, competencia: `${competencia}-01`,
      categoria_id: categoriaId || null, fornecedor: fornecedor.trim() || null, numero_nf: numeroNf.trim() || null,
      empresa: empresaParaGravar(empresa), ...quem,
    };
    let linhas: Livre[];
    if (ehParcelado) linhas = [{ ...base, centro_custo_id: centro.id, valor: 0, valor_total_negociado: v, parcelado: true, num_parcelas: parcelasLidas.n }];
    else linhas = montarLinhasDespesa({ base, valor: v as number, centroId: centro.id, partes: ratear ? partesNum as ParteRateio[] : null });
    const { data: criadas, error } = await supabase.from('centro_custo_despesas').insert(linhas as LinhaDeDespesa[]).select('id,centro_custo_id');
    if (error || !criadas?.length) {
      setSalvando(false); setErro('Erro ao lançar a despesa: ' + (error?.message || 'o banco não devolveu o registro')); return;
    }
    criadas.forEach((c, i: number) => logChange({ module: 'financeiro', entityType: 'centro_custo_despesas', entityId: c.id, changeType: 'CREATE', newRow: linhas[i], user: currentUser }));
    // o comprovante (sobe uma vez e vale para todas as partes do rateio)
    const errosAnexo = anexos.length ? await enviarAnexosDespesa(criadas.map((c) => c.id), anexos, currentUser) : [];
    setSalvando(false);
    const resumo = ehParcelado ? 'Contrato parcelado criado! Lance as medições (pagamentos) depois, na lista de despesas do centro.'
      : ratear ? `Despesa lançada e dividida entre ${linhas.length} centros.` : 'Despesa lançada!';
    mostrarAviso(resumo, 'ok');
    if (errosAnexo.length) mostrarAviso('A despesa foi lançada, mas o anexo não subiu: ' + errosAnexo.join(' · '), 'erro');   // 16/10/2026: agora traz o motivo; 'atencao' sumia em 7 s e a pessoa não conseguia ler
    onSalvo?.();
    onClose();
  };

  return (
    <div className="modal-overlay acn-cc-overlay">
      <div className="modal-box acn-modal-cadastro acn-cc-desp" role="dialog" aria-label={`Lançar despesa no centro ${centro.codigo}`}>
        <div className="acn-modal-cab"><span className="modal-title">Lançar despesa — {centro.codigo}</span></div>
        <div className="acn-modal-corpo acn-form-cheio">
          <div className="acn-ajuda">{centro.nome}</div>
          <Chips rotulo="Forma de pagamento" ativo={forma} onChange={f => trocarForma(f as 'vista' | 'parcelado')} itens={[{ id: 'vista', rotulo: 'À vista' }, { id: 'parcelado', rotulo: 'Parcelado' }]} />

          <div className="acn-cc-linha">
            <div className="form-group">
              <label className="acn-label" htmlFor="dp-valor">{ehParcelado ? 'Valor total negociado (R$) *' : 'Valor (R$) *'}</label>
              <CampoMoeda id="dp-valor" className="acn-input" placeholder="0,00" value={valor} onChange={reais => setValor(reais)} autoFocus />
            </div>
            <div className="form-group">
              <label className="acn-label" htmlFor="dp-data">Data do lançamento *</label>
              <input id="dp-data" className="acn-input" type="date" value={data} onChange={e => setData(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="acn-label" htmlFor="dp-comp">Competência (mês) *</label>
              <input id="dp-comp" className="acn-input" type="month" value={competencia} onChange={e => { setCompManual(true); setCompetencia(e.target.value); }} />
            </div>
          </div>
          {ehParcelado && <div className="acn-ajuda">Isso só registra o valor combinado. Os pagamentos parciais (medições) são lançados depois, um a um.</div>}
          <div className="acn-ajuda">A competência é o mês a que a despesa pertence (e em que ela conta no orçamento do centro); a data é quando foi lançada ou paga.</div>

          <div className="form-group">
            <label className="acn-label" htmlFor="dp-desc">Descrição *</label>
            <textarea id="dp-desc" className="acn-input" rows={2} placeholder="Ex: Manutenção do compressor, material extra..." value={descricao} onChange={e => setDescricao(e.target.value)} />
          </div>

          <div className="acn-cc-linha">
            <div className="form-group">
              <label className="acn-label" htmlFor="dp-cat">Categoria</label>
              <select id="dp-cat" className="acn-input" value={categoriaId} onChange={e => setCategoriaId(e.target.value)}>
                <option value="">— Sem categoria —</option>
                {categorias.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="acn-label" htmlFor="dp-forn">Fornecedor</label>
              <input id="dp-forn" className="acn-input" placeholder="Quem recebeu o pagamento" value={fornecedor} onChange={e => setFornecedor(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="acn-label" htmlFor="dp-nf">Nº da NF</label>
              <input id="dp-nf" className="acn-input" placeholder="Número da nota" value={numeroNf} onChange={e => setNumeroNf(e.target.value)} />
            </div>
          </div>

          <EscolhaDeEmpresa rotulo="Empresa que paga a despesa *" valor={empresa} onChange={setEmpresa} desabilitado={salvando}
            ajuda={codigoDaEmpresa(centro?.empresa) ? 'Veio do centro de custo. Troque se a nota desta despesa saiu no outro CNPJ.' : 'O CNPJ em que a nota desta despesa foi emitida.'} />

          {ehParcelado && (
            <div className="form-group">
              <label className="acn-label" htmlFor="dp-parc">Em quantas vezes?</label>
              <div className="acn-acoes-linha quebra">
                <input id="dp-parc" className="acn-input acn-cc-parc" inputMode="numeric" placeholder="ex: 6" aria-label="Número de parcelas" value={parcelas} onChange={e => setParcelas(e.target.value.replace(/\D/g, '').slice(0, 3))} />
                {[2, 3, 4, 6, 10, 12].map(q => <Botao key={q} pequeno variante={parcelasLidas.n === q ? 'primario' : 'secundario'} aria-pressed={parcelasLidas.n === q} onClick={() => setParcelas(String(q))}>{q}x</Botao>)}
              </div>
              {!parcelasLidas.ok && <div className="acn-txt-erro">{MSG_PARCELAS}</div>}
              {parcelasLidas.ok && parcelasLidas.n && vOk && <div className="acn-ajuda">Cada parcela: <strong>{reais((v as number) / parcelasLidas.n)}</strong> ({reais(v as number)} ÷ {parcelasLidas.n}). As parcelas entram depois, uma a uma, como medições.</div>}
              {parcelasLidas.ok && !parcelasLidas.n && <div className="acn-ajuda">Deixe em branco se ainda não foi combinado.</div>}
            </div>
          )}

          <div className="form-group">
            <label className="acn-label">Comprovante (opcional)</label>
            <EscolherAnexos arquivos={anexos} onChange={setAnexos} />
          </div>

          {!ehParcelado && (
            <div className="acn-quadro">
              <label className={'acn-sac-opcao' + (ratear ? ' on' : '')}>
                <input type="checkbox" checked={ratear} onChange={e => setRatear(e.target.checked)} />
                Ratear entre centros
              </label>
              {ratear && (<>
                <div className="acn-ajuda">O valor se divide entre os centros pelos percentuais (soma 100%); cada centro recebe a sua parte como uma despesa, ligadas entre si. A sobra de centavos vai para a maior parte.</div>
                {partes.map((p, i) => (
                  <div key={i} className="acn-cc-parte">
                    <select className="acn-input" value={p.centroId} onChange={e => setParte(i, 'centroId', e.target.value)} aria-label={`Centro da parte ${i + 1}`}>
                      <option value="">— escolher o centro —</option>
                      {opcoesCentro(centros, p.centroId).map(c => <option key={c.id} value={c.id} disabled={c.bloqueado}>{rotuloOpcao(c)}</option>)}
                    </select>
                    <input className="acn-input acn-cc-pct" inputMode="decimal" value={p.pct} onChange={e => setParte(i, 'pct', e.target.value)} aria-label={`Percentual da parte ${i + 1}`} />
                    <span className="acn-fraco">%</span>
                    <span className="acn-cc-parte-valor acn-nowrap">{previa ? reais(previa[i].valor) : ''}</span>
                    <Botao pequeno variante="discreto" icone={mdiTrashCanOutline} aria-label={`Remover a parte ${i + 1}`} title="Remover" disabled={partes.length <= 2} onClick={async () => { if (!await confirmarRemocao('a parte ' + (i + 1) + ' do rateio')) return; setPartes(ps => ps.filter((_, j) => j !== i)); }} />
                  </div>
                ))}
                <div className="acn-acoes-linha quebra">
                  <Botao pequeno icone={mdiPlus} onClick={() => setPartes(ps => [...ps, { centroId: '', pct: '' }])}>Outro centro</Botao>
                  <Botao pequeno onClick={() => { const q = percentuaisIguais(partes.length); setPartes(ps => ps.map((p, i) => ({ ...p, pct: q[i] }))); }}>Dividir igual</Botao>
                  <span className={Math.abs(somaPct - 100) < 0.0005 ? 'acn-txt-ok' : 'acn-txt-erro'}>Soma: {String(somaPct).replace('.', ',')}%{Math.abs(somaPct - 100) < 0.0005 ? ' ✓' : ''}</span>
                </div>
              </>)}
            </div>
          )}

          {!ehParcelado && <div className="acn-ajuda" data-conta-fixa-aponta="1">Conta que se repete todo mês (aluguel, internet)? Cadastre em <strong>Contas a pagar › Contas fixas</strong>: o título do mês nasce sozinho e, pago, vira a despesa do centro. Aqui se lança o que já foi pago fora das contas a pagar (cartão, caixa).</div>}

          {erro && <Faixa tom="erro">{erro}</Faixa>}
        </div>
        <div className="acn-modal-rodape acn-sac-rodape">
          <Botao data-acn-salvar variante="primario" onClick={salvar} disabled={salvando}>{salvando ? 'Salvando…' : ehParcelado ? 'Criar contrato' : 'Lançar despesa'}</Botao>
          <Botao onClick={onClose} disabled={salvando}>Cancelar</Botao>
        </div>
      </div>
    </div>
  );
}

