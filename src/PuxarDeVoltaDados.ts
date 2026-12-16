// A gravação do "puxar de volta" (4.1): a função do banco faz tudo ou nada; o aviso a quem separava vai depois e, se não sair, a tela diz (nunca silêncio).
import { bancoPcp, bancoLogistica } from './banco';
import { explicarErroDoBanco } from './ErroDoBanco';
import { mencionarNaOp } from './MencaoDaOp';
import { setoresDaSeparacao } from './SeparacaoEnvio';
import { quemRecebeNoSetor, textoDoAvisoDePuxada, textoDoPedido } from './PuxarDeVolta';
import type { UsuarioLogado } from './UsuarioLogado';
import type { Opl } from './OpTipo';

export type ResultadoDaPuxada = { puxadas: Opl[]; comecaram: { opl: string; porque: string; op: Opl }[]; erros: string[] };

export async function puxarDeVolta(ops: readonly Opl[], motivo: string): Promise<ResultadoDaPuxada> {
  const r: ResultadoDaPuxada = { puxadas: [], comecaram: [], erros: [] };
  for (const op of ops) {
    const { data, error } = await bancoPcp.rpc('op_puxar_para_o_pcp', { p_opl: String(op.id), p_motivo: motivo.trim() });
    if (error) { r.erros.push(`${op.opl}: ${explicarErroDoBanco(error)}`); continue; }
    const volta = data as { resultado?: string; porque?: string } | null;
    if (volta?.resultado === 'comecou') r.comecaram.push({ opl: String(op.opl), porque: String(volta.porque || 'o setor já mexeu no kit'), op });
    else if (volta?.resultado === 'puxada') r.puxadas.push(op);
    else r.erros.push(`${op.opl}: o banco não disse o que aconteceu; confira a lista`);
  }
  return r;
}

/** Avisa quem está separando (Menções e andamento da OP). Devolve as frases do que não saiu. */
export async function avisarSetorDaSeparacao(itens: readonly { op: Opl; porque?: string }[], motivo: string, usuario: UsuarioLogado): Promise<string[]> {
  if (!itens.length) return [];
  const [u, resp] = await Promise.all([
    bancoLogistica.from('auth_usuarios').select('id,nome,ativo,perfil,abas_permitidas').eq('ativo', true),
    bancoLogistica.from('notificacoes_responsaveis').select('perfil, usuario_id').in('perfil', ['Almoxarifado', 'Telecom']),
  ]);
  if (u.error || resp.error) return [`Não consegui ler quem recebe o aviso (${explicarErroDoBanco(u.error || resp.error)}). Avise o setor por fora.`];
  const usuarios = (u.data || []).map((x) => ({ id: String(x.id), nome: String(x.nome), ativo: x.ativo, perfil: x.perfil, abas_permitidas: x.abas_permitidas }));
  const responsaveis = (resp.data || []).map((x) => ({ perfil: String(x.perfil), usuario_id: String(x.usuario_id) }));
  const falhas: string[] = [];
  for (const { op, porque } of itens) {
    const setores = setoresDaSeparacao(op);
    const alvos = new Map<string, { id: string; nome: string; aba: string }>();
    for (const setor of setores) for (const a of quemRecebeNoSetor(setor, usuarios, responsaveis, usuario?.id ? String(usuario.id) : null)) alvos.set(a.id, { ...a, aba: setor === 'Telecom' ? 'telecom' : 'almoxarifado' });
    const texto = porque ? textoDoPedido(String(op.opl), motivo, porque) : textoDoAvisoDePuxada(String(op.opl), motivo);
    const r = await mencionarNaOp({ op, alvos: [...alvos.values()], texto, usuario, setorOrigem: 'PCP' });
    if (r.erro) falhas.push(`OP ${op.opl}: o aviso ao ${setores.join(' e ')} não saiu (${r.erro})`);
    else if (r.semHistorico) falhas.push(`OP ${op.opl}: o aviso saiu, mas o andamento da OP não foi gravado (${r.semHistorico})`);
  }
  return falhas;
}
