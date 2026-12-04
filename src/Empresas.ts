// As duas empresas do sistema, num lugar só (04/12/2026, pedido do Matheus: "o sistema é para uma empresa, mas a empresa tem 2 CNPJ com tributação diferente").
//
// REGRA (CLAUDE.md, "Uma operação, dois CNPJ"): a operação é uma só (OP, estoque, produção, cadastros, pessoas) e só o que é fiscal, financeiro e custo é tratado por CNPJ.
// O PERFIL de cada empresa (CNPJ, razão social, regime, série, endereço) mora no banco, em `fiscal_emitentes`, e a CHAVE é o código: 'ACN' ou 'DETECH'.
// Este arquivo é o único lugar do código que sabe QUAIS são as empresas e como ler o texto de empresa que já existe gravado ("ACN", "Detech", "DETECH", "ACN e Detech",
// "DETECH e ACN"): nenhum dado antigo foi regravado, a leitura é que entende todas as grafias. O banco tem as mesmas contas em `empresas_do_texto()`, `empresa_codigo()` e
// `empresa_do_cnpj()` (supabase/sql/empresas_perfil_unico.sql).
//
// Puro e sem import em tempo de execução, de propósito: o teste roda direto no Node (ferramentas/teste_fiscal/teste_empresas.mjs).
// Tela nova NÃO cria mais uma lista ['ACN', 'DETECH'] nem compara texto de empresa com `===`: usa `codigoDaEmpresa`, `mesmaEmpresa` e `OPCOES_DE_EMPRESA`.

export type CodigoDeEmpresa = 'ACN' | 'DETECH';

export type EmpresaDoSistema = {
  /** A chave: igual ao `codigo` de `fiscal_emitentes`. */
  codigo: CodigoDeEmpresa;
  /** Como a empresa é escrita na tela. */
  rotulo: string;
  /** A letra do número da OP (A1562.2610 é da ACN; D0793 é da DETECH). */
  letraDaOp: string;
  /** Outras formas de escrever que aparecem em texto antigo (o código sempre vale, com ou sem acento e caixa). */
  apelidos: readonly string[];
};

export const EMPRESAS: readonly EmpresaDoSistema[] = [
  { codigo: 'ACN', rotulo: 'ACN', letraDaOp: 'A', apelidos: ['ACN SINAL VERDE', 'SINAL VERDE'] },
  { codigo: 'DETECH', rotulo: 'DETECH', letraDaOp: 'D', apelidos: ['LEDFLEX'] },
];

export const CODIGOS_DE_EMPRESA: readonly CodigoDeEmpresa[] = EMPRESAS.map(e => e.codigo);

/** Opções para um campo de escolha de empresa (valor = o código, que é o que se grava em coluna nova). */
export const OPCOES_DE_EMPRESA: readonly { valor: CodigoDeEmpresa; rotulo: string }[] = EMPRESAS.map(e => ({ valor: e.codigo, rotulo: e.rotulo }));

/** Sem acento, em maiúscula, só letras e números, palavras separadas por um espaço ("  Détech " → "DETECH"). A mesma conta de `empresa_texto_norm` no banco. */
export function normalizarTextoDeEmpresa(texto: unknown): string {
  return String(texto ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/[^A-Z0-9]+/g, ' ').trim();
}

/** As empresas que o texto cita, pelo código ou por um apelido, como PALAVRA INTEIRA ("ACNE" não é ACN). "ACN e Detech" devolve as duas, sempre na ordem do cadastro. */
export function empresasDoTexto(texto: unknown): CodigoDeEmpresa[] {
  const alvo = ` ${normalizarTextoDeEmpresa(texto)} `;
  if (alvo.trim() === '') return [];
  return EMPRESAS.filter(e => [e.codigo, ...e.apelidos].some(nome => { const n = normalizarTextoDeEmpresa(nome); return n !== '' && alvo.includes(` ${n} `); })).map(e => e.codigo);
}

/** A empresa do texto, SÓ quando ele cita uma. Vazio, desconhecido ou "as duas" devolvem `null`: nunca se chuta (e nunca vira ACN por padrão). */
export function codigoDaEmpresa(texto: unknown): CodigoDeEmpresa | null {
  const lista = empresasDoTexto(texto);
  return lista.length === 1 ? lista[0] : null;
}

/** Os dois textos dizem a MESMA empresa (uma só, de cada lado)? "Detech" e "DETECH" sim; vazio com vazio não (ninguém respondeu não é "igual"). */
export function mesmaEmpresa(a: unknown, b: unknown): boolean {
  const x = codigoDaEmpresa(a);
  return x !== null && x === codigoDaEmpresa(b);
}

export function empresaDoCodigo(codigo: unknown): EmpresaDoSistema | null {
  return EMPRESAS.find(e => e.codigo === codigo) || null;
}

/** Como mostrar o texto de empresa: "DETECH" para qualquer grafia dela, "ACN e DETECH" para as duas, e o próprio texto quando ele não é de nenhuma (nunca esconde o que está gravado). */
export function rotuloDaEmpresa(texto: unknown): string {
  const lista = empresasDoTexto(texto);
  if (!lista.length) return String(texto ?? '').trim();
  return lista.map(c => empresaDoCodigo(c)!.rotulo).join(' e ');
}

/** A empresa que a LETRA do número da OP diz (A = ACN, D = DETECH). OP antiga sem letra ("1583.2608") devolve `null`. */
export function empresaDaLetraDaOp(numeroDaOp: unknown): CodigoDeEmpresa | null {
  const m = /^\s*([A-Za-z])\s*\d/.exec(String(numeroDaOp ?? ''));
  if (!m) return null;
  const letra = m[1].toUpperCase();
  return EMPRESAS.find(e => e.letraDaOp === letra)?.codigo ?? null;
}

const soDigitos = (v: unknown): string => String(v ?? '').replace(/\D/g, '');

/** A empresa dona do CNPJ, pelos perfis lidos do banco (`fiscal_emitentes`: código e CNPJ). Só CNPJ completo; o que não é de nenhuma devolve `null`. */
export function empresaDoCnpj(cnpj: unknown, perfis: readonly { codigo?: string | null; cnpj?: string | null }[]): CodigoDeEmpresa | null {
  const alvo = soDigitos(cnpj);
  if (alvo.length !== 14) return null;
  const achado = perfis.find(p => soDigitos(p.cnpj) === alvo);
  return achado ? codigoDaEmpresa(achado.codigo) : null;
}

// ── O filtro "Todas | ACN | DETECH" das telas de dinheiro, fiscal e custo ─────────────────────────────────────────────
export const TODAS_AS_EMPRESAS = 'todas';
export type FiltroDeEmpresa = typeof TODAS_AS_EMPRESAS | CodigoDeEmpresa;

export const OPCOES_DO_FILTRO_DE_EMPRESA: readonly { id: FiltroDeEmpresa; rotulo: string }[] = [
  { id: TODAS_AS_EMPRESAS, rotulo: 'Todas' }, ...EMPRESAS.map(e => ({ id: e.codigo as FiltroDeEmpresa, rotulo: e.rotulo })),
];

/** O valor do filtro que veio de fora (endereço, navegador) é um dos aceitos? */
export function filtroDeEmpresaValido(v: unknown): v is FiltroDeEmpresa {
  return v === TODAS_AS_EMPRESAS || CODIGOS_DE_EMPRESA.includes(v as CodigoDeEmpresa);
}

/** O registro (pelo texto de empresa dele) passa no filtro? "Todas" deixa passar tudo, até o que não diz empresa; o registro das duas ("ACN e Detech") passa em qualquer uma. */
export function passaNoFiltroDeEmpresa(textoDaEmpresa: unknown, filtro: FiltroDeEmpresa): boolean {
  if (filtro === TODAS_AS_EMPRESAS) return true;
  return empresasDoTexto(textoDaEmpresa).includes(filtro);
}

/**
 * Separa uma lista por empresa, para o total de cada uma e o somado. O que não diz empresa (ou diz as duas) fica em `semEmpresa`: num relatório de dinheiro isso é
 * pendência a mostrar, nunca valor a jogar na ACN.
 */
export function separarPorEmpresa<T>(lista: readonly T[], textoDaEmpresa: (item: T) => unknown): { porEmpresa: Record<CodigoDeEmpresa, T[]>; semEmpresa: T[] } {
  const porEmpresa = Object.fromEntries(CODIGOS_DE_EMPRESA.map(c => [c, [] as T[]])) as Record<CodigoDeEmpresa, T[]>;
  const semEmpresa: T[] = [];
  for (const item of lista) {
    const c = codigoDaEmpresa(textoDaEmpresa(item));
    if (c) porEmpresa[c].push(item); else semEmpresa.push(item);
  }
  return { porEmpresa, semEmpresa };
}
