// "Falta material" e "Liberar com pendência" com os ITENS (Onda 2 do Almoxarifado, itens 2.1 e 2.2, decisão D4 do Matheus em 11/12/2026): em vez de só texto livre, quem separa marca na lista da OP o que
// falta e quanto falta de cada item; o texto (o motivo, a previsão) continua obrigatório; o PCP e o Compras são AVISADOS na caixa de Menções. Regras puras (sem banco), testadas em
// teste_falta_de_material_regras.mjs. Primeira etapa da D4 (itens e aviso); o pedido de compra que nasce pronto, com OP, prazo e prioridade, é a segunda (item 2.3).
// Por quê: em 90 dias o botão "Falta material" teve zero uso — o almoxarife ia à sala do PCP ou mandava uma demanda ao Compras, e o texto livre não dizia quanto faltava de quê.

export type TipoDaFalta = 'falta' | 'pendencia';

/** O que uma linha da separação (`conferenciaPorItem`) traz e esta regra lê. */
export type LinhaDaSeparacao = { chave?: unknown; nome?: unknown; codigo?: unknown; unidade?: unknown; planejado?: unknown; separado?: unknown; item_id?: unknown };
export type ItemDaFalta = { chave: string; item_id: string | null; nome: string; codigo: string; unidade: string; planejado: number; separado: number; falta: number };
/** Um item que a pessoa marcou, com a quantidade que falta (já como número; vazio ou inválido = `null`). */
export type ItemEscolhido = { chave: string; nome: string; codigo?: string | null; unidade?: string | null; quantidade: number | null };

const num = (v: unknown): number => { const n = Number(String(v ?? '').replace(',', '.')); return Number.isFinite(n) ? n : 0; };
const arred = (n: number): number => Math.round(n * 1000) / 1000;
export const fmtQuantidade = (n: number): string => n.toLocaleString('pt-BR', { maximumFractionDigits: 3 });

/** Os itens da OP que ainda faltam separar (planejado maior que o separado), da lista que a separação já usa; o que já está completo não é oferecido. A quantidade que falta é a diferença. */
export function itensParaEscolher(linhas: readonly LinhaDaSeparacao[] | null | undefined): ItemDaFalta[] {
  const saida: ItemDaFalta[] = [];
  (linhas || []).forEach((l, i) => {
    const planejado = arred(num(l?.planejado));
    const separado = arred(Math.max(0, num(l?.separado)));
    const falta = arred(planejado - separado);
    if (planejado <= 0 || falta <= 0) return;
    saida.push({
      chave: String(l?.chave ?? `linha-${i}`), item_id: l?.item_id ? String(l.item_id) : null, nome: String(l?.nome ?? '').trim() || 'Item sem nome',
      codigo: String(l?.codigo ?? '').trim(), unidade: String(l?.unidade ?? '').trim(), planejado, separado, falta,
    });
  });
  return saida;
}

export const ROTULO_DA_FALTA: Record<TipoDaFalta, string> = { falta: 'Falta de material', pendencia: 'Pendência' };

/** O que impede de confirmar (vazio = pode). Com lista na OP, ao menos um item marcado com quantidade maior que zero; sem lista (OP sem BOM) só o texto. O texto é sempre exigido. */
export function erroDaFalta({ tipo, temLista, escolhidos, texto }: { tipo: TipoDaFalta; temLista: boolean; escolhidos: readonly ItemEscolhido[]; texto?: string | null }): string {
  if (temLista && !escolhidos.length) return tipo === 'falta' ? 'Marque o que está faltando na lista.' : 'Marque os itens que ficam pendentes na lista.';
  for (const e of escolhidos) {
    if (e.quantidade === null || !Number.isFinite(e.quantidade) || e.quantidade <= 0) return `Informe a quantidade que falta de ${e.nome}.`;
  }
  if (!String(texto || '').trim()) return tipo === 'falta' ? 'Descreva o motivo da falta (e, se souber, quando chega).' : 'Descreva o motivo da pendência.';
  return '';
}

/** O texto que vai a `obs_almox` e ao histórico da OP: "5 m CABO (cód 123); 2 un CONECTOR — motivo" (a etapa — Falta Mat. ou Com Pendência — já está ao lado, no selo). */
export function textoDaFalta({ escolhidos, texto }: { escolhidos: readonly ItemEscolhido[]; texto?: string | null }): string {
  const itens = escolhidos.map((e) => {
    const qtd = e.quantidade !== null && Number.isFinite(e.quantidade) ? `${fmtQuantidade(e.quantidade)}${e.unidade ? ' ' + e.unidade : ''} ` : '';
    return `${qtd}${e.nome}${e.codigo ? ` (cód ${e.codigo})` : ''}`;
  }).join('; ');
  const motivo = String(texto || '').trim();
  return [itens, motivo].filter(Boolean).join(' — ');
}

// ── quem é avisado ──
export type UsuarioDaFalta = { id: string; nome: string; ativo?: boolean | null; perfil?: string | null; abas_permitidas?: unknown };
export type ResponsavelDaFalta = { perfil: string; usuario_id: string };
export type DestinatarioDaFalta = { id: string; nome: string; papel: 'PCP' | 'Compras'; aba: 'pcp' | 'compras' };
const ehContaDeTeste = (u: UsuarioDaFalta) => /^ZZTESTE/i.test(String(u?.nome || ''));

/** O PCP: os responsáveis do perfil PCP e quem tem a aba PCP (o Admin só entra como responsável); o Compras (escolha do Matheus em 15/12/2026): o responsável cadastrado para o perfil Compras e, sem nenhum
 *  responsável cadastrado, as pessoas do perfil Compras — nunca todas as que só têm a aba. Fora quem registra a falta, usuário desativado e a conta de teste; quem cai nos dois entra uma vez só (como PCP). */
export function destinatariosDaFalta({ usuarios, responsaveis, autorId = null }: { usuarios: readonly UsuarioDaFalta[]; responsaveis: readonly ResponsavelDaFalta[]; autorId?: string | null }): DestinatarioDaFalta[] {
  const valem = usuarios.filter((u) => u && u.ativo !== false && !ehContaDeTeste(u) && !(autorId && String(u.id) === String(autorId)));
  const abasDe = (u: UsuarioDaFalta): string[] => (Array.isArray(u.abas_permitidas) ? (u.abas_permitidas as string[]) : []);
  const respDe = (perfil: string) => (u: UsuarioDaFalta) => responsaveis.some((r) => String(r.perfil) === perfil && String(r.usuario_id) === String(u.id));
  const pcp = valem.filter((u) => respDe('PCP')(u) || (u.perfil !== 'Admin' && abasDe(u).includes('pcp')));
  const comprasResp = valem.filter(respDe('Compras'));
  const compras = comprasResp.length ? comprasResp : valem.filter((u) => u.perfil === 'Compras');
  const saida = new Map<string, DestinatarioDaFalta>();
  for (const u of pcp) saida.set(String(u.id), { id: String(u.id), nome: u.nome, papel: 'PCP', aba: 'pcp' });
  for (const u of compras) if (!saida.has(String(u.id))) saida.set(String(u.id), { id: String(u.id), nome: u.nome, papel: 'Compras', aba: 'compras' });
  return [...saida.values()];
}

export const textoDoAvisoDeFalta = ({ opl, tipo, texto, origem }: { opl: string; tipo: TipoDaFalta; texto: string; origem: string }): string =>
  `OP ${opl} — ${tipo === 'falta' ? 'falta de material' : 'liberada com pendência'} (${origem}): ${texto}`;
