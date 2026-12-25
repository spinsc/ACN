// Onda 5 do PLANO_COMERCIAL (5.4): quando o Almoxarifado ou o Telecom marca que o kit espera o Comercial ou o cliente, o vendedor da OP é avisado na caixa de Menções (uma menção por
// vendedor, na primeira OP dele). Falha nunca é silenciosa e nunca desfaz o motivo gravado.
import { bancoLogistica as supabase } from './banco';
import { quemCorrigeOEndereco } from './EnderecoDoComercial';
import { mencionarNaOp } from './MencaoDaOp';
import { textoDaEsperaDoComercial } from './FilaDeOps';
import type { UsuarioLogado } from './UsuarioLogado';
import type { Opl } from './OpTipo';

/** Devolve as frases do que não saiu (vazio = tudo avisado). */
export async function avisarComercialQueEspera({ ops, detalhe, setor, usuario }: { ops: Opl[]; detalhe: string; setor: string; usuario: UsuarioLogado }): Promise<string[]> {
  if (!ops.length) return [];
  const { data: usuarios, error } = await supabase.from('auth_usuarios').select('id,nome,email,ativo,perfil').eq('ativo', true);
  if (error) return [`O motivo foi gravado, mas não consegui ler quem avisar no Comercial (${error.message}).`];
  const porVendedor = new Map<string, { alvos: { id: string; nome: string }[]; ops: Opl[] }>();
  const semVendedor: string[] = [];
  for (const op of ops) {
    const alvos = quemCorrigeOEndereco({ op, usuarios: usuarios || [], autorId: usuario?.id });
    if (!alvos.length) { semVendedor.push(String(op.opl || '')); continue; }
    const chave = alvos.map(a => a.id).sort().join(',');
    const g = porVendedor.get(chave) || { alvos, ops: [] };
    g.ops.push(op);
    porVendedor.set(chave, g);
  }
  const falhas: string[] = [];
  if (semVendedor.length) falhas.push(`O motivo foi gravado, mas não achei o vendedor entre os usuários ativos para avisar: ${semVendedor.join(', ')}.`);
  for (const g of porVendedor.values()) {
    const r = await mencionarNaOp({ op: g.ops[0], alvos: g.alvos.map(a => ({ id: a.id, nome: a.nome, aba: 'crm' })), texto: textoDaEsperaDoComercial(g.ops.map(o => String(o.opl || '')), detalhe, setor), usuario, setorOrigem: setor });
    if (r.erro) falhas.push(`O motivo foi gravado, mas o aviso ao Comercial não saiu: ${r.erro}`);
    else if (r.semHistorico) falhas.push(`O aviso saiu, mas o andamento da OP não foi gravado (${r.semHistorico}).`);
  }
  return falhas;
}
