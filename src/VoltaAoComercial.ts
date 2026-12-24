// Quem é avisado quando a OP volta ao Comercial: o Fiscal devolveu, ou a OP criada sozinha nasceu sem dados (Onda 0 do PLANO_COMERCIAL.md, 0.5). Decisão de 01/10/2026,
// confirmada em 24/12: quem abriu a OP, o responsável comercial e o vendedor, e o gerente de cada um. Ninguém avisa a si mesmo. O aviso por WhatsApp que fazia isso saiu com o WhatsApp
// e nada o substituiu. Só a caixa de Menções (nunca WhatsApp). Puro, sem banco: src/__tests__/regras/volta_ao_comercial.test.ts.
import { ehGerenteDoPerfil } from './utils/permissoes';

export type UsuarioDaVolta = { id: string; nome: string; email?: string | null; perfil?: string | null; ativo?: boolean | null };
export type OpDaVolta = { criado_por?: string | null; criado_por_nome?: string | null; responsavel_comercial?: string | null; vendedor?: string | null };

const semAcento = (v: unknown) => String(v ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/\s+/g, ' ').trim();
const ehContaDeTeste = (u: UsuarioDaVolta) => /^ZZTESTE/i.test(String(u.nome || ''));

export function quemAvisarDaVolta({ op, usuarios, autorId = null }: { op: OpDaVolta; usuarios: readonly UsuarioDaVolta[]; autorId?: string | null }): { id: string; nome: string }[] {
  const ativos = (usuarios || []).filter(u => u && u.ativo !== false && !ehContaDeTeste(u));
  const nomes = [op.responsavel_comercial, op.vendedor, op.criado_por_nome].map(semAcento).filter(Boolean);
  const email = String(op.criado_por || '').trim().toLowerCase();
  const donos = ativos.filter(u => (!!email && String(u.email || '').trim().toLowerCase() === email) || nomes.includes(semAcento(u.nome)));
  const gerentes = ativos.filter(g => donos.some(d => ehGerenteDoPerfil(String(g.perfil || ''), String(d.perfil || ''))));
  const vistos = new Set<string>();
  const saida: { id: string; nome: string }[] = [];
  for (const u of [...donos, ...gerentes]) {
    const id = String(u.id);
    if (vistos.has(id) || (autorId && id === String(autorId))) continue;
    vistos.add(id);
    saida.push({ id, nome: u.nome });
  }
  return saida;
}
