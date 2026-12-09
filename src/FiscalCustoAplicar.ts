// As regras PURAS de "aplicar ao cadastro o custo e o dado fiscal da última nota" (09/12/2026, fatia E6 de `MODULO_FISCAL/PLANO_ENTRADA_DE_NOTAS.md`). A janela só MOSTRA o antes e o depois
// e deixa a pessoa marcar o que quer; quem grava, e confere tudo de novo, é a função do banco `fiscal_custo_aplicar` (supabase/sql/fiscal_custo_aplicar.sql). Esta conta repete a do banco
// só para a tela avisar ao vivo: se as duas discordarem, vale a do banco.
// Decisões do Matheus (09/12/2026): (1) cada campo segue a regra que já existe: custo, IPI, ST e NCM são campos do item e só o Admin os altera; CEST e origem são dado fiscal (Admin, gerentes
// e Fiscal); (2) acima de 30% de diferença do custo do cadastro a janela pede o MOTIVO (5 letras ou mais) e deixa aplicar.
// Nada vem marcado: aplicar é sempre uma escolha da pessoa, campo a campo. O cadastro tem UM custo só e cada empresa tem a sua última nota (regra dos dois CNPJ): quem aplica escolhe de qual.
// Sem importar nada do projeto em tempo de execução (roda direto no Node nos testes).
import type { CustoDaEntrada } from './FiscalCusto';

/** O que o cadastro do item tem AGORA (lido do banco ao abrir a janela, nunca o que está digitado na ficha). */
export type CadastroAtual = {
  codigo: string; nome: string; ativo: boolean; moeda: string; compra_multiplo: number;
  custo_unit: number; ipi_pct: number; st_pct: number; ncm: string | null;
  cest: string | null; cest_nao_se_aplica: boolean; origem_fiscal: number | null;
};

export type CampoAplicavel = 'custo' | 'ncm' | 'cest' | 'origem';
export const CAMPOS_APLICAVEIS: readonly CampoAplicavel[] = ['custo', 'ncm', 'cest', 'origem'];

/** `aplicavel` = dá para marcar; `igual` = o cadastro já tem o que a nota traz; `sem_dado` = a nota não traz esse dado; `bloqueado` = o item não aceita por aqui; `sem_permissao` = a pessoa não pode. */
export type EstadoDoCampo = 'aplicavel' | 'igual' | 'sem_dado' | 'bloqueado' | 'sem_permissao';

export type PlanoDoCampo = {
  campo: CampoAplicavel; rotulo: string; estado: EstadoDoCampo;
  /** por que não dá (bloqueado, sem dado ou sem permissão); vazio quando dá ou é igual */
  motivo: string;
  antes: string; depois: string;
  /** só no custo: diferença do custo total da nota contra o do cadastro, e se passa do limite que pede motivo */
  diferencaPct: number | null; trava: boolean;
};

/** Acima disto o motivo é obrigatório. É a mesma `LIMITE_DA_DIFERENCA_PCT` de FiscalCusto.ts, repetida aqui para o arquivo não depender dele em tempo de execução (e no banco: 30). */
export const LIMITE_QUE_PEDE_MOTIVO_PCT = 30;
export const MOTIVO_MINIMO_DE_LETRAS = 5;

const numero = (v: unknown): number => (v == null || v === '' || !Number.isFinite(Number(v)) ? 0 : Number(v));
const so = (v: unknown): string => String(v ?? '').replace(/\D/g, '');
const arredonda = (v: number, casas: number): number => Math.round((v + Number.EPSILON) * 10 ** casas) / 10 ** casas;
const real4 = (v: number): string => 'R$ ' + v.toLocaleString('pt-BR', { minimumFractionDigits: 4, maximumFractionDigits: 4 });
const pct = (v: number): string => v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 4 }) + '%';

export const formatarNcmDoPlano = (v: unknown): string => { const d = so(v); return d.length === 8 ? `${d.slice(0, 4)}.${d.slice(4, 6)}.${d.slice(6)}` : d; };
export const formatarCestDoPlano = (v: unknown): string => { const d = so(v); return d.length === 7 ? `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5)}` : d; };

/** A origem da nota no formato do cadastro fiscal: 1 (importada, direta) entra como 2 (importada, comprada no mercado interno) e 6 como 7 — o que a ACN compra de fornecedor nacional
 *  nunca é "direta". A confirmar com a contabilidade (Audicon); o banco faz a mesma troca. `null` quando a nota não traz uma origem de 0 a 8. */
export function origemParaOCadastro(origemNota: unknown): number | null {
  const o = String(origemNota ?? '').trim();
  if (!/^[0-8]$/.test(o)) return null;
  return o === '1' ? 2 : o === '6' ? 7 : Number(o);
}

const ORIGENS = ['0 — Nacional', '1 — Estrangeira (importação direta)', '2 — Estrangeira (adquirida no mercado interno)', '3 — Nacional, mais de 40% de conteúdo importado', '4 — Nacional (processos produtivos básicos)',
  '5 — Nacional, até 40% de conteúdo importado', '6 — Estrangeira, importação direta, sem similar nacional', '7 — Estrangeira, mercado interno, sem similar nacional', '8 — Nacional, mais de 70% de conteúdo importado'];
const rotuloDaOrigem = (o: number | null): string => (o == null ? '(vazio)' : ORIGENS[o] ?? String(o));

/** Quem pode aplicar o quê. `admin` = perfil Admin (`podeCadastrarItens`); `fiscal` = Admin, gerentes e Fiscal (`podeEditarCadastroFiscal`). */
export type QuemAplica = { admin: boolean; fiscal: boolean };

/** O plano de cada campo: o que a nota traria, contra o que o cadastro tem agora. */
export function planejarAplicacao(cad: CadastroAtual, entrada: CustoDaEntrada, quem: QuemAplica): PlanoDoCampo[] {
  const planos: PlanoDoCampo[] = [];
  const marca = (p: Omit<PlanoDoCampo, 'diferencaPct' | 'trava'> & { diferencaPct?: number | null; trava?: boolean }, permitido: boolean, textoSemPermissao: string): PlanoDoCampo => {
    const base: PlanoDoCampo = { diferencaPct: null, trava: false, ...p };
    if (base.estado === 'aplicavel' && !permitido) return { ...base, estado: 'sem_permissao', motivo: textoSemPermissao };
    return base;
  };

  // ── custo, IPI e ST (um campo só: o custo da unidade só faz sentido com os dois percentuais que o acompanham)
  const custoDepois = arredonda(entrada.precoUnit, 4), ipiDepois = arredonda(entrada.ipiPct, 4), stDepois = arredonda(entrada.stPct, 4);
  const totalAntes = numero(cad.custo_unit) * (1 + numero(cad.ipi_pct) / 100) * (1 + numero(cad.st_pct) / 100);
  const diferencaPct = totalAntes > 0 ? ((entrada.totalUnit - totalAntes) / totalAntes) * 100 : null;
  const trava = diferencaPct != null && Math.abs(diferencaPct) - LIMITE_QUE_PEDE_MOTIVO_PCT > 1e-9;
  const antesCusto = `${real4(numero(cad.custo_unit))} + IPI ${pct(numero(cad.ipi_pct))} + ST ${pct(numero(cad.st_pct))}`;
  const depoisCusto = `${real4(custoDepois)} + IPI ${pct(ipiDepois)} + ST ${pct(stDepois)}`;
  let estadoCusto: EstadoDoCampo = 'aplicavel'; let motivoCusto = '';
  const moeda = String(cad.moeda || 'REAL').trim().toUpperCase();
  if (numero(cad.compra_multiplo) > 1) { estadoCusto = 'bloqueado'; motivoCusto = 'Este item é comprado em embalagem com mais de uma unidade: o custo se ajusta pela ficha do item.'; }
  else if (moeda !== 'REAL' && moeda !== 'BRL') { estadoCusto = 'bloqueado'; motivoCusto = 'Este item tem o custo em outra moeda que não o real: o custo se ajusta pela ficha do item.'; }
  else if (!(custoDepois > 0)) { estadoCusto = 'bloqueado'; motivoCusto = 'O custo por unidade ficou abaixo de R$ 0,0001: confira o fator da ligação do produto.'; }
  else if (Math.abs(custoDepois - numero(cad.custo_unit)) < 0.00005 && Math.abs(ipiDepois - numero(cad.ipi_pct)) < 0.00005 && Math.abs(stDepois - numero(cad.st_pct)) < 0.00005) estadoCusto = 'igual';
  planos.push(marca({ campo: 'custo', rotulo: 'Custo, IPI e ST', estado: estadoCusto, motivo: motivoCusto, antes: antesCusto, depois: depoisCusto, diferencaPct, trava: estadoCusto === 'aplicavel' && trava },
    quem.admin, 'Só o Admin altera o custo, o IPI e o ST do item.'));

  // ── NCM
  const ncmNota = so(entrada.ncm), ncmCad = so(cad.ncm);
  planos.push(marca({
    campo: 'ncm', rotulo: 'NCM', antes: ncmCad ? formatarNcmDoPlano(ncmCad) : '(vazio)', depois: ncmNota ? formatarNcmDoPlano(ncmNota) : '(a nota não traz)',
    ...(ncmNota.length !== 8 ? { estado: 'sem_dado' as const, motivo: 'A nota não traz um NCM de 8 dígitos para esta linha.' } : ncmNota === ncmCad ? { estado: 'igual' as const, motivo: '' } : { estado: 'aplicavel' as const, motivo: '' }),
  }, quem.admin, 'Só o Admin altera o NCM do item.'));

  // ── CEST
  const cestNota = so(entrada.cest), cestCad = so(cad.cest);
  planos.push(marca({
    campo: 'cest', rotulo: 'CEST', antes: cad.cest_nao_se_aplica ? '(não se aplica)' : cestCad ? formatarCestDoPlano(cestCad) : '(vazio)', depois: cestNota ? formatarCestDoPlano(cestNota) : '(a nota não traz)',
    ...(cestNota.length !== 7 ? { estado: 'sem_dado' as const, motivo: 'A nota não traz um CEST de 7 dígitos para esta linha.' }
      : cad.cest_nao_se_aplica ? { estado: 'bloqueado' as const, motivo: 'O cadastro fiscal diz que o CEST não se aplica a este item: desmarque isso antes.' }
      : cestNota === cestCad ? { estado: 'igual' as const, motivo: '' } : { estado: 'aplicavel' as const, motivo: '' }),
  }, quem.fiscal, 'Só o Admin, os gerentes e o Fiscal alteram o CEST do item.'));

  // ── origem da mercadoria
  const origemNota = origemParaOCadastro(entrada.origem);
  const origemNotaTexto = entrada.origem != null && String(entrada.origem).trim() !== '' ? String(entrada.origem).trim() : null;
  planos.push(marca({
    campo: 'origem', rotulo: 'Origem da mercadoria', antes: rotuloDaOrigem(cad.origem_fiscal),
    depois: origemNota == null ? '(a nota não traz)' : rotuloDaOrigem(origemNota) + (origemNotaTexto && Number(origemNotaTexto) !== origemNota ? ` (a nota diz ${origemNotaTexto})` : ''),
    ...(origemNota == null ? { estado: 'sem_dado' as const, motivo: 'A nota não traz a origem da mercadoria para esta linha.' } : origemNota === cad.origem_fiscal ? { estado: 'igual' as const, motivo: '' } : { estado: 'aplicavel' as const, motivo: '' }),
  }, quem.fiscal, 'Só o Admin, os gerentes e o Fiscal alteram a origem do item.'));

  return planos;
}

/** Os campos que a janela deixa marcar. */
export const camposMarcaveis = (planos: readonly PlanoDoCampo[]): CampoAplicavel[] => planos.filter(p => p.estado === 'aplicavel').map(p => p.campo);

/** O motivo é obrigatório quando o custo está marcado e a diferença passa do limite. */
export function pedeMotivo(planos: readonly PlanoDoCampo[], marcados: readonly CampoAplicavel[]): boolean {
  return marcados.includes('custo') && !!planos.find(p => p.campo === 'custo')?.trava;
}

/** O que impede de aplicar o que está marcado (vazio = pode). Repete o que o banco confere. */
export function erroDaAplicacao(planos: readonly PlanoDoCampo[], marcados: readonly CampoAplicavel[], motivo: string): string {
  if (!marcados.length) return 'Marque o que quer aplicar ao cadastro.';
  for (const c of marcados) {
    const p = planos.find(x => x.campo === c);
    if (!p || p.estado !== 'aplicavel') return `${p?.rotulo ?? c} não pode ser aplicado: ${p?.motivo || 'o cadastro já tem esse valor'}`;
  }
  if (pedeMotivo(planos, marcados)) {
    const dif = planos.find(p => p.campo === 'custo')?.diferencaPct ?? 0;
    if (String(motivo || '').trim().length < MOTIVO_MINIMO_DE_LETRAS) {
      return `O custo da nota difere ${dif > 0 ? '+' : ''}${dif.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}% do cadastro (mais de ${LIMITE_QUE_PEDE_MOTIVO_PCT}%). Escreva o motivo (${MOTIVO_MINIMO_DE_LETRAS} letras ou mais) para aplicar.`;
    }
  }
  return '';
}

/** O "antes" que a janela leu, nos campos marcados: o banco o compara com o que está no cadastro e recusa se outra pessoa mexeu no meio (ninguém sobrescreve o que não viu). */
export function antesParaOBanco(cad: CadastroAtual, marcados: readonly CampoAplicavel[]): Record<string, unknown> {
  const antes: Record<string, unknown> = {};
  if (marcados.includes('custo')) { antes.custo_unit = numero(cad.custo_unit); antes.ipi_pct = numero(cad.ipi_pct); antes.st_pct = numero(cad.st_pct); }
  if (marcados.includes('ncm')) antes.ncm = cad.ncm ?? '';
  if (marcados.includes('cest')) antes.cest = cad.cest ?? null;
  if (marcados.includes('origem')) antes.origem_fiscal = cad.origem_fiscal ?? null;
  return antes;
}

export type PedidoDeAplicacao = { item_id: string; chave: string; n: number; campos: CampoAplicavel[]; motivo?: string; antes: Record<string, unknown> };

/** O pedido que vai à função do banco. A ordem dos campos é a de sempre (custo, NCM, CEST, origem), qualquer que seja a ordem dos cliques. */
export function pedidoDeAplicacao(itemId: string, entrada: { chave: string; n: number }, cad: CadastroAtual, marcados: readonly CampoAplicavel[], motivo: string): PedidoDeAplicacao {
  const campos = CAMPOS_APLICAVEIS.filter(c => marcados.includes(c));
  const pedido: PedidoDeAplicacao = { item_id: itemId, chave: entrada.chave, n: entrada.n, campos, antes: antesParaOBanco(cad, campos) };
  const m = String(motivo || '').trim();
  if (m) pedido.motivo = m;
  return pedido;
}

/** Os erros do banco que dizem "alguém mudou antes de você" ou "a nota não vale mais": a janela oferece ler tudo de novo, em vez de deixar a pessoa tentar a mesma coisa. */
export const CODIGOS_QUE_PEDEM_RELER: readonly string[] = ['LC011', 'LC013', 'LC020'];

export function traduzirErroDaAplicacao(codigo: unknown, mensagem: unknown): { texto: string; reler: boolean } {
  const cod = String(codigo ?? '');
  const msg = String(mensagem ?? '').trim();
  if (cod === '42501') return { texto: msg && /Sem permiss/i.test(msg) ? msg : 'Você não tem permissão para aplicar isto ao cadastro.', reler: false };
  if (/^LC\d{3}$/.test(cod)) return { texto: msg || 'O banco recusou a aplicação.', reler: CODIGOS_QUE_PEDEM_RELER.includes(cod) };
  return { texto: msg || 'O banco não confirmou a aplicação.', reler: false };
}

/** A frase da janela sobre as OPs que já foram faturadas com este item: o dado novo só vale daqui para a frente (a nota emitida não muda). Vazia quando não há. */
export function avisoDasOpsComNota(opsComNota: number | null, marcados: readonly CampoAplicavel[]): string {
  if (!marcados.some(c => c === 'ncm' || c === 'cest' || c === 'origem')) return '';
  if (opsComNota == null) return 'Não foi possível conferir se há OPs já faturadas com este item. O dado fiscal novo vale só para as próximas notas.';
  if (opsComNota <= 0) return '';
  return `${opsComNota} ${opsComNota === 1 ? 'OP já tem' : 'OPs já têm'} nota emitida com este item: o dado fiscal novo vale só para as próximas notas; a nota que já saiu não muda.`;
}

/** Uma linha para o histórico "Já aplicado ao cadastro": o que mudou, de quê para quê. */
export function descreverAplicacao(a: { campos?: unknown; antes?: unknown; depois?: unknown }): string[] {
  const antes = (a.antes && typeof a.antes === 'object' ? a.antes : {}) as Record<string, unknown>;
  const depois = (a.depois && typeof a.depois === 'object' ? a.depois : {}) as Record<string, unknown>;
  const campos = Array.isArray(a.campos) ? a.campos.map(String) : [];
  const linhas: string[] = [];
  if (campos.includes('custo')) linhas.push(`Custo ${real4(numero(antes.custo_unit))} → ${real4(numero(depois.custo_unit))} · IPI ${pct(numero(antes.ipi_pct))} → ${pct(numero(depois.ipi_pct))} · ST ${pct(numero(antes.st_pct))} → ${pct(numero(depois.st_pct))}`);
  if (campos.includes('ncm')) linhas.push(`NCM ${antes.ncm ? formatarNcmDoPlano(antes.ncm) : '(vazio)'} → ${formatarNcmDoPlano(depois.ncm)}`);
  if (campos.includes('cest')) linhas.push(`CEST ${antes.cest ? formatarCestDoPlano(antes.cest) : '(vazio)'} → ${formatarCestDoPlano(depois.cest)}`);
  if (campos.includes('origem')) linhas.push(`Origem ${antes.origem_fiscal == null || antes.origem_fiscal === '' ? '(vazio)' : String(antes.origem_fiscal)} → ${String(depois.origem_fiscal ?? '')}`);
  return linhas;
}
