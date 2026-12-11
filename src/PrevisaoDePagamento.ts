// A PREVISÃO do que vamos pagar pelos pedidos de compra que ainda não têm nota (P3a das contas a pagar, 10/12/2026; decisões do Matheus Spinelli na janela,
// plano local MODULO_FISCAL/PLANO_CONTAS_A_PAGAR.md, seção 10). Regras PURAS (sem import em tempo de execução, para o teste rodar direto no node).
//  • O banco (`financeiro_previsoes_ler`) devolve uma linha por fornecedor vencedor de cada pedido "Comprado" ou recebido de 01/12/2026 em diante sem nota válida ligada;
//    a linha sai sozinha quando a nota é ligada (E7) e o Financeiro pode dispensá-la com motivo.
//  • A DATA sai daqui: a condição de pagamento da cotação ("28 dd", "30/60/90", "à vista") contada do recebimento (o real ou, sem ele, o previsto daquele fornecedor).
//    "30/60/90" são três parcelas iguais (a última leva o resto dos centavos). Sem condição, ou com uma que não se lê, a previsão fica no dia do recebimento com o aviso.
//  • A previsão NÃO é dívida: fica à parte dos títulos (números próprios), e a dispensada sai das contas.
//  • A empresa é a que o pedido diz (quem compra, escolhida na compra); pedido sem empresa é pendência, NUNCA vira ACN (regra dos dois CNPJ).

export type Dispensa = { id: string; motivo: string; em: string; por: string | null };
export type Previsao = {
  pedido_id: string; numero_pedido: string | null; numero_oc: string | null; status_compra: string; empresa: string | null; descricao: string | null;
  cotacao_id: string | null; fornecedor: string; fornecedor_cadastro_id: string | null; cnpj: string | null; valor: number | null; condicao: string | null;
  situacao_entrega: string | null; data_recebimento: string | null; data_prevista: string | null; centro_custo: string | null; dispensa: Dispensa | null;
};
export type PrevisoesLidas = { pode: boolean; hoje: string | null; inicio: string | null; previsoes: Previsao[] };

type Bruto = Record<string, unknown>;
const ehObjeto = (v: unknown): v is Bruto => !!v && typeof v === 'object' && !Array.isArray(v);
const texto = (v: unknown): string | null => { const s = v == null ? '' : String(v).trim(); return s ? s : null; };
const numero = (v: unknown): number | null => { if (v == null || v === '') return null; const n = Number(v); return Number.isFinite(n) ? n : null; };
const dia = (v: unknown): string | null => { const m = /^(\d{4}-\d{2}-\d{2})/.exec(String(v ?? '')); return m ? m[1] : null; };

/** Uma linha da resposta. Nulo = sem o pedido ou sem o fornecedor (a leitura inteira é recusada). */
export function lerPrevisao(b: unknown): Previsao | null {
  if (!ehObjeto(b)) return null;
  const pedido = texto(b.pedido_id);
  if (!pedido) return null;
  const d = ehObjeto(b.dispensa) ? b.dispensa : null;
  const dispensa = d && texto(d.id) ? { id: String(d.id), motivo: String(d.motivo ?? ''), em: String(d.em ?? ''), por: texto(d.por) } : null;
  return {
    pedido_id: pedido, numero_pedido: texto(b.numero_pedido), numero_oc: texto(b.numero_oc), status_compra: String(b.status_compra ?? ''), empresa: texto(b.empresa),
    descricao: texto(b.descricao), cotacao_id: texto(b.cotacao_id), fornecedor: texto(b.fornecedor) || '—', fornecedor_cadastro_id: texto(b.fornecedor_cadastro_id),
    cnpj: texto(b.cnpj), valor: numero(b.valor), condicao: texto(b.condicao), situacao_entrega: texto(b.situacao_entrega),
    data_recebimento: dia(b.data_recebimento), data_prevista: dia(b.data_prevista), centro_custo: texto(b.centro_custo), dispensa,
  };
}

/** A resposta inteira. Nulo = fora do formato (nunca vale como "nenhuma previsão"). */
export function lerPrevisoes(bruto: unknown): PrevisoesLidas | null {
  if (!ehObjeto(bruto) || !Array.isArray(bruto.previsoes)) return null;
  const previsoes: Previsao[] = [];
  for (const b of bruto.previsoes) { const p = lerPrevisao(b); if (!p) return null; previsoes.push(p); }
  return { pode: bruto.pode === true, hoje: dia(bruto.hoje), inicio: dia(bruto.inicio), previsoes };
}

// ── Datas (texto AAAA-MM-DD, nunca o fuso do computador) ──
const MS_DIA = 86400000;
const emMs = (d: string): number => Date.UTC(Number(d.slice(0, 4)), Number(d.slice(5, 7)) - 1, Number(d.slice(8, 10)));
export const diasEntreDias = (de: string, ate: string): number => Math.round((emMs(ate) - emMs(de)) / MS_DIA);
export const somarDiasAoDia = (d: string, n: number): string => new Date(emMs(d) + n * MS_DIA).toISOString().slice(0, 10);
export const dataCurta = (d: string | null): string => (d ? `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}` : '—');

// ── A condição de pagamento ──
export type CondicaoLida =
  | { tipo: 'dias'; dias: number[] }
  | { tipo: 'a_vista' }
  | { tipo: 'cartao' }
  | { tipo: 'nao_lida' }
  | { tipo: 'sem' };
const MAXIMO_DE_DIAS = 365;
const MAXIMO_DE_PARCELAS_PREVISTAS = 24;
const semAcento = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** Lê a condição escrita na cotação. "28 dd" = [28]; "30/60/90" = [30, 60, 90]; "entrada + 30/60" = [0, 30, 60]; à vista e Pix = à vista; cartão = cartão;
 *  "3x" (sem os dias), número acima de 365 (uma data escrita, por exemplo) ou nenhum número = não lida. */
export function lerCondicao(t: string | null | undefined): CondicaoLida {
  const s = semAcento(String(t ?? '').trim());
  if (!s) return { tipo: 'sem' };
  if (/cart|carao|credito|debito/.test(s)) return { tipo: 'cartao' };
  if (/vista|antecipad|c\/\s*apres|contra\s*-?\s*apres|na entrega|\bpix\b/.test(s)) return { tipo: 'a_vista' };
  if (/\d+\s*x\b/.test(s)) return { tipo: 'nao_lida' };
  const nums = (s.match(/\d+/g) || []).map(Number);
  if (!nums.length || nums.length > MAXIMO_DE_PARCELAS_PREVISTAS || nums.some(n => n > MAXIMO_DE_DIAS)) return { tipo: 'nao_lida' };
  const dias = /entrada|sinal/.test(s) && nums[0] !== 0 ? [0, ...nums] : nums;
  return { tipo: 'dias', dias };
}
export function textoDaCondicao(c: CondicaoLida): string {
  if (c.tipo === 'dias') return c.dias.length === 1 ? (c.dias[0] === 0 ? 'no dia' : `${c.dias[0]} dias`) : `${c.dias.length} parcelas (${c.dias.join('/')} dias)`;
  if (c.tipo === 'a_vista') return 'à vista';
  if (c.tipo === 'cartao') return 'cartão';
  if (c.tipo === 'nao_lida') return 'condição não lida';
  return 'sem condição de pagamento';
}

// ── As parcelas previstas ──
export type ParcelaPrevista = { n: number; de: number; dia: string | null; centavos: number };
export type DesenhoDaPrevisao = {
  base: string | null; baseEh: 'recebimento' | 'previsto' | null; condicao: CondicaoLida; parcelas: ParcelaPrevista[]; centavos: number; semValor: boolean;
};
const centavosDe = (v: number | null): number => (v == null ? 0 : Math.round(v * 100));

/** Quando e quanto: a base é o recebimento real (ou o previsto); cada parcela leva os seus dias; o valor se divide igual, com o resto na última. */
export function desenhoDaPrevisao(p: Previsao): DesenhoDaPrevisao {
  const base = p.data_recebimento || p.data_prevista || null;
  const baseEh = p.data_recebimento ? 'recebimento' : p.data_prevista ? 'previsto' : null;
  const condicao = lerCondicao(p.condicao);
  const dias = condicao.tipo === 'dias' ? condicao.dias : [0];
  const total = centavosDe(p.valor);
  const cada = Math.floor(total / dias.length);
  const parcelas = dias.map((d, i) => ({
    n: i + 1, de: dias.length, dia: base ? somarDiasAoDia(base, d) : null,
    centavos: i === dias.length - 1 ? total - cada * (dias.length - 1) : cada,
  }));
  return { base, baseEh, condicao, parcelas, centavos: total, semValor: p.valor == null };
}

// ── Onde cada parcela cai ──
export type PrazoPrevisto = 'sem_data' | 'atrasada' | 'hoje' | 'semana' | 'mes' | 'depois';
export function prazoDaParcela(dia: string | null, hoje: string): PrazoPrevisto {
  if (!dia) return 'sem_data';
  const d = diasEntreDias(hoje, dia);
  if (d < 0) return 'atrasada';
  if (d === 0) return 'hoje';
  if (d <= 7) return 'semana';
  if (d <= 30) return 'mes';
  return 'depois';
}

export type FamiliaDoSelo = 'erro' | 'atencao' | 'ok' | 'neutro' | 'info';
/** Os selos da linha. Vermelho = pede ação (sem empresa, data que passou sem a nota chegar). */
export function selosDaPrevisao(p: Previsao, hoje: string): { texto: string; familia: FamiliaDoSelo }[] {
  const s: { texto: string; familia: FamiliaDoSelo }[] = [];
  const d = desenhoDaPrevisao(p);
  if (p.dispensa) { s.push({ texto: 'Dispensada', familia: 'neutro' }); return s; }
  if (!p.empresa) s.push({ texto: 'Sem empresa', familia: 'erro' });
  if (d.parcelas.some(x => prazoDaParcela(x.dia, hoje) === 'atrasada')) s.push({ texto: 'A data passou e a nota não chegou', familia: 'erro' });
  if (d.condicao.tipo === 'nao_lida') s.push({ texto: 'Condição não lida', familia: 'atencao' });
  if (d.condicao.tipo === 'sem') s.push({ texto: 'Sem condição de pagamento', familia: 'atencao' });
  if (d.condicao.tipo === 'cartao') s.push({ texto: 'Cartão: confira a fatura', familia: 'atencao' });
  if (!d.base) s.push({ texto: 'Sem data de recebimento', familia: 'atencao' });
  if (d.semValor) s.push({ texto: 'Sem valor', familia: 'atencao' });
  if (p.status_compra === 'Comprado' && !p.data_recebimento) s.push({ texto: 'Ainda não recebido', familia: 'neutro' });
  return s;
}

// ── Os números do alto ──
export type SomaPrevista = { qtd: number; centavos: number };
export type ResumoDaPrevisao = {
  total: SomaPrevista; atrasadas: SomaPrevista; hoje: SomaPrevista; semana: SomaPrevista; mes: SomaPrevista; semData: SomaPrevista;
  semEmpresa: number; naoLidas: number; dispensadas: number; pedidos: number; porEmpresa: Record<string, SomaPrevista>;
};
const zero = (): SomaPrevista => ({ qtd: 0, centavos: 0 });
const somar = (s: SomaPrevista, c: number) => { s.qtd += 1; s.centavos += c; };
/** Somas por PARCELA (cada parcela cai no seu dia); a dispensada fica fora das contas. "Mês" conta a semana e o hoje, como nos títulos. */
export function resumoDaPrevisao(ps: readonly Previsao[], hoje: string): ResumoDaPrevisao {
  const r: ResumoDaPrevisao = { total: zero(), atrasadas: zero(), hoje: zero(), semana: zero(), mes: zero(), semData: zero(), semEmpresa: 0, naoLidas: 0, dispensadas: 0, pedidos: 0, porEmpresa: {} };
  const pedidos = new Set<string>();
  for (const p of ps) {
    if (p.dispensa) { r.dispensadas += 1; continue; }
    pedidos.add(p.pedido_id);
    const d = desenhoDaPrevisao(p);
    if (!p.empresa) r.semEmpresa += 1;
    if (d.condicao.tipo === 'nao_lida' || d.condicao.tipo === 'sem') r.naoLidas += 1;
    const chave = p.empresa || '';
    for (const x of d.parcelas) {
      somar(r.total, x.centavos);
      if (chave) { r.porEmpresa[chave] = r.porEmpresa[chave] || zero(); somar(r.porEmpresa[chave], x.centavos); }
      const z = prazoDaParcela(x.dia, hoje);
      if (z === 'atrasada') somar(r.atrasadas, x.centavos);
      else if (z === 'hoje') { somar(r.hoje, x.centavos); somar(r.mes, x.centavos); }
      else if (z === 'semana') { somar(r.semana, x.centavos); somar(r.mes, x.centavos); }
      else if (z === 'mes') somar(r.mes, x.centavos);
      else if (z === 'sem_data') somar(r.semData, x.centavos);
    }
  }
  r.pedidos = pedidos.size;
  return r;
}

// ── Filtro e ordem ──
export type MostrarPrevisao = 'todas' | 'atrasadas' | 'semana' | 'mes' | 'sem_data' | 'nao_lida' | 'sem_empresa' | 'dispensadas';
export const MOSTRAR_PREVISAO: MostrarPrevisao[] = ['todas', 'atrasadas', 'semana', 'mes', 'sem_data', 'nao_lida', 'sem_empresa', 'dispensadas'];
export function passaNoMostrarPrevisao(p: Previsao, m: MostrarPrevisao, hoje: string): boolean {
  if (m === 'dispensadas') return !!p.dispensa;
  if (p.dispensa) return false;
  const d = desenhoDaPrevisao(p);
  const prazos = d.parcelas.map(x => prazoDaParcela(x.dia, hoje));
  switch (m) {
    case 'todas': return true;
    case 'atrasadas': return prazos.includes('atrasada');
    case 'semana': return prazos.some(z => z === 'hoje' || z === 'semana');
    case 'mes': return prazos.some(z => z === 'hoje' || z === 'semana' || z === 'mes');
    case 'sem_data': return prazos.includes('sem_data');
    case 'nao_lida': return d.condicao.tipo === 'nao_lida' || d.condicao.tipo === 'sem';
    case 'sem_empresa': return !p.empresa;
  }
  return true;
}
export function previsaoCombinaComABusca(p: Previsao, busca: string): boolean {
  const q = semAcento(busca.trim());
  if (!q) return true;
  const digitos = q.replace(/\D/g, '');
  const alvo = semAcento([p.numero_pedido, p.numero_oc, p.fornecedor, p.descricao, p.centro_custo, p.condicao].filter(Boolean).join(' '));
  return alvo.includes(q) || (digitos.length >= 4 && (p.cnpj || '').includes(digitos));
}
/** A primeira parcela primeiro (sem data por último); no mesmo dia, o pedido. */
export function ordenarPrevisoes(ps: readonly Previsao[]): Previsao[] {
  const chave = (p: Previsao) => desenhoDaPrevisao(p).parcelas[0]?.dia || '9999-12-31';
  return [...ps].sort((a, b) => chave(a).localeCompare(chave(b)) || String(a.numero_pedido).localeCompare(String(b.numero_pedido)) || a.fornecedor.localeCompare(b.fornecedor));
}

// ── Dispensar ──
export const MOTIVO_MINIMO_DA_DISPENSA = 5;
export const erroDoMotivoDaDispensa = (m: string | null | undefined): string =>
  String(m ?? '').trim().length >= MOTIVO_MINIMO_DA_DISPENSA ? '' : `Diga o motivo (${MOTIVO_MINIMO_DA_DISPENSA} letras ou mais): fica no histórico.`;
// Recusas que dizem que a lista está velha: o pedido sumiu (PV003), outra pessoa já dispensou (PV004) ou já desfez (PV005).
export const CODIGOS_DA_PREVISAO_QUE_PEDEM_RELER = ['PV003', 'PV004', 'PV005'];
export function traduzirErroDaPrevisao(code: string | null | undefined, message: string | null | undefined): { texto: string; reler: boolean } {
  const m = String(message || '').trim();
  return { texto: m || 'Não foi possível gravar. Tente de novo.', reler: CODIGOS_DA_PREVISAO_QUE_PEDEM_RELER.includes(String(code || '')) };
}
/** "PC-00123 · BRAVORTE": o nome da linha nas perguntas e nos avisos. */
export const nomeDaPrevisao = (p: Previsao): string => `${p.numero_pedido || 'pedido sem número'} · ${p.fornecedor}`;
