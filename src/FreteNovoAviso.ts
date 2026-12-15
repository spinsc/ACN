// Aviso à Logística quando nasce um pedido de frete (Onda 4 do Almoxarifado, item 4.5, 15/12/2026). Regras puras: quem recebe e o texto. A leitura e o envio estão em FreteNovoAvisoDados.ts.
//
// Por quê: o Almoxarifado fecha a embalagem e o pedido de frete aparece na aba Fretes, mas ninguém da Logística era avisado: em 15/12/2026 havia 7 fretes em cotação e o mais antigo estava aberto
// havia 54 dias. Quem recebe: os RESPONSÁVEIS cadastrados para o perfil Logística (Admin › Responsáveis por perfil) e, sem nenhum cadastrado, quem cotou frete nos últimos 90 dias (a mesma regra do aviso
// de pausa da OP, PausaDaOp.ts: a aba Logística é de quase todos — 26 dos 30 usuários ativos —, então avisar "quem tem a aba" seria avisar a fábrica inteira).

export type UsuarioParaOFrete = { id: string; nome: string; ativo?: boolean | null };
export type ResponsavelDoPerfil = { perfil: string; usuario_id: string };
export type DestinatarioDoFrete = { id: string; nome: string; origem: 'responsavel' | 'cotou' };

export const PERFIL_DA_LOGISTICA = 'Logística';
export const DIAS_DE_QUEM_COTOU = 90;

const ehContaDeTeste = (u: UsuarioParaOFrete): boolean => /^ZZTESTE/i.test(String(u?.nome || ''));
const norm = (t: unknown): string => String(t ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();

/** Quem vale avisar: ativo, que não seja a conta de teste nem quem abriu o frete. */
const quemVale = (usuarios: readonly UsuarioParaOFrete[], autorId: string | null): UsuarioParaOFrete[] =>
  (usuarios || []).filter(u => u && u.ativo !== false && !ehContaDeTeste(u) && !(autorId && String(u.id) === String(autorId)));

/** Os responsáveis do perfil Logística; sem nenhum cadastrado (ou todos desativados), as pessoas que cotaram frete nos últimos 90 dias (`cotadores` = os nomes em `pcp_cotacoes_fretes.criado_por_nome`,
 *  comparados sem acento nem maiúscula). Cada pessoa entra uma vez só. */
export function destinatariosDaLogistica({ usuarios, responsaveis, cotadores, autorId = null }: { usuarios: readonly UsuarioParaOFrete[]; responsaveis: readonly ResponsavelDoPerfil[]; cotadores: readonly string[]; autorId?: string | null }): DestinatarioDoFrete[] {
  const valem = quemVale(usuarios, autorId);
  const resp = valem.filter(u => (responsaveis || []).some(r => String(r.perfil) === PERFIL_DA_LOGISTICA && String(r.usuario_id) === String(u.id)));
  const saida = new Map<string, DestinatarioDoFrete>();
  for (const u of resp) saida.set(String(u.id), { id: String(u.id), nome: u.nome, origem: 'responsavel' });
  if (saida.size) return [...saida.values()];
  const nomes = new Set((cotadores || []).map(norm).filter(Boolean));
  for (const u of valem) if (nomes.has(norm(u.nome)) && !saida.has(String(u.id))) saida.set(String(u.id), { id: String(u.id), nome: u.nome, origem: 'cotou' });
  return [...saida.values()];
}

const diaBR = (t: unknown): string => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(t ?? '')); return m ? `${m[3]}/${m[2]}/${m[1]}` : ''; };
const numero = (v: unknown): number | null => { if (v == null || v === '') return null; const n = Number(v); return Number.isFinite(n) ? n : null; };

/** "OP A1234.2612 — pedido de frete aberto para cotar (remessa 2): 3 volumes, 25,5 kg, destino Joinville / SC, entrega desejada até 20/12/2026." Só leva o que o pedido tem. */
export function textoDoAvisoDeFrete({ opl, volumes, pesoKg, destino, dataPrevista, remessa }: { opl: string; volumes?: unknown; pesoKg?: unknown; destino?: unknown; dataPrevista?: unknown; remessa?: unknown }): string {
  const v = numero(volumes), p = numero(pesoKg);
  const partes = [
    v != null && v > 0 ? `${v} volume${v === 1 ? '' : 's'}` : '',
    p != null && p > 0 ? `${p.toLocaleString('pt-BR', { maximumFractionDigits: 2 })} kg` : '',
    String(destino ?? '').trim() ? `destino ${String(destino).trim()}` : '',
    diaBR(dataPrevista) ? `entrega desejada até ${diaBR(dataPrevista)}` : '',
  ].filter(Boolean);
  const rem = String(remessa ?? '').trim() ? ` (remessa ${String(remessa).trim()})` : '';
  return `OP ${opl} — pedido de frete aberto para cotar${rem}${partes.length ? ': ' + partes.join(', ') : ''}.`;
}
