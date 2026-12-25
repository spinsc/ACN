// Aviso da devolução da OP (Onda 2 do Almoxarifado, item 2.5, decisão D5): quem recebe a OP de volta é avisado na caixa de Menções e no andamento da OP, com a categoria e o motivo.
// Ao PCP vão os responsáveis do perfil PCP e quem tem a aba PCP; ao Comercial (OP direta que o Telecom devolve) o vendedor da OP. Falha nunca é silenciosa e nunca desfaz a devolução.
import { bancoLogistica as supabase } from './banco';
import { quemRecebeNoPcp, textoDoAvisoDeDevolucao, textoDaDevolucao } from './Devolucao';
import { textoDaDevolucaoDoLote } from './LoteDoPcp';
import { quemCorrigeOEndereco } from './EnderecoDoComercial';
import { alvosDoPcp, mencionarNaOp, type ResultadoDaMencao } from './MencaoDaOp';
import { quemAvisarDaVolta } from './VoltaAoComercial';
import { textoDoReenvioEmLote } from './FilaDeOps';
import type { UsuarioLogado } from './UsuarioLogado';
import type { Opl } from './OpTipo';

export type ResultadoDoAvisoDeDevolucao = ResultadoDaMencao;

export async function avisarDaDevolucao({ op, destino, setorOrigem, categoria, motivo, usuario }: { op: Opl; destino: 'pcp' | 'comercial'; setorOrigem: string; categoria?: string | null; motivo: string; usuario: UsuarioLogado }): Promise<ResultadoDoAvisoDeDevolucao> {
  let alvos: { id: string; nome: string }[] = [];
  try {
    const { data: usuarios, error } = await supabase.from('auth_usuarios').select('id,nome,email,ativo,perfil,abas_permitidas').eq('ativo', true);
    if (error) return { avisados: [], erro: `Não consegui ler quem recebe o aviso (${error.message}).` };
    if (destino === 'pcp') {
      const { data: responsaveis, error: erroResp } = await supabase.from('notificacoes_responsaveis').select('perfil, usuario_id').eq('perfil', 'PCP');
      if (erroResp) return { avisados: [], erro: `Não consegui ler os responsáveis do PCP (${erroResp.message}).` };
      alvos = quemRecebeNoPcp({
        usuarios: (usuarios || []).map(u => ({ id: String(u.id), nome: String(u.nome), ativo: u.ativo, perfil: u.perfil, abas_permitidas: u.abas_permitidas })),
        responsaveis: (responsaveis || []).map(r => ({ perfil: String(r.perfil), usuario_id: String(r.usuario_id) })),
        autorId: usuario?.id ? String(usuario.id) : null,
      });
    } else if (setorOrigem === 'Fiscal') {
      // PLANO_COMERCIAL 0.5: quem abriu, o responsável, o vendedor e o gerente de cada um (decisão de 01/10, confirmada em 24/12). Lê a OP: a tela do Fiscal pode não ter os campos
      const { data: lida, error: erroOp } = await supabase.from('oples').select('criado_por,criado_por_nome,responsavel_comercial,vendedor').eq('id', op.id).maybeSingle();
      if (erroOp || !lida) return { avisados: [], erro: `Não consegui ler quem cuida da OP (${erroOp?.message || 'não encontrada'}).` };
      alvos = quemAvisarDaVolta({ op: lida, usuarios: (usuarios || []).map(u => ({ id: String(u.id), nome: String(u.nome), email: u.email, perfil: u.perfil, ativo: u.ativo })), autorId: usuario?.id ? String(usuario.id) : null });
    } else {
      alvos = quemCorrigeOEndereco({ op, usuarios: usuarios || [], autorId: usuario?.id });
    }
  // any-ok: erro capturado no catch, sem forma fixa (lido por .message)
  } catch (e: any) {
    return { avisados: [], erro: `Não consegui ler quem recebe o aviso (${String(e?.message || e)}).` };
  }
  if (!alvos.length) return { avisados: [], erro: destino === 'pcp' ? 'Não achei quem avisar no PCP (nenhum responsável cadastrado nem usuário com a aba PCP).' : setorOrigem === 'Fiscal' ? 'Não achei quem avisar (quem abriu, o responsável, o vendedor e o gerente) entre os usuários ativos.' : 'Não achei o vendedor da OP entre os usuários ativos.' };
  const texto = textoDoAvisoDeDevolucao({ opl: String(op?.opl || ''), origem: setorOrigem, destino, categoria, motivo });
  return mencionarNaOp({ op, alvos: alvos.map(a => ({ id: a.id, nome: a.nome, aba: destino === 'pcp' ? 'pcp' : 'crm' })), texto, usuario, setorOrigem: setorOrigem === 'Produção' ? 'Producao' : setorOrigem });
}

/**
 * 2.6: o lote devolvido ao Comercial vira UMA menção por vendedor (na primeira OP dele), com os números das unidades. Devolve as frases do que não saiu.
 * O histórico e o motivo de cada OP já foram gravados por `devolverOp`.
 */
export async function avisarDevolucaoDoLote({ ops, categoria, motivo, usuario }: { ops: Opl[]; categoria?: string | null; motivo: string; usuario: UsuarioLogado }): Promise<string[]> {
  if (!ops.length) return [];
  const { data: usuarios, error } = await supabase.from('auth_usuarios').select('id,nome,email,ativo,perfil,abas_permitidas').eq('ativo', true);
  if (error) return [`As OPs foram devolvidas, mas não consegui ler quem avisar (${error.message}).`];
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
  if (semVendedor.length) falhas.push(`Não achei o vendedor entre os usuários ativos, ninguém foi avisado de: ${semVendedor.join(', ')}.`);
  for (const g of porVendedor.values()) {
    const texto = textoDaDevolucaoDoLote(g.ops.map(o => String(o.opl || '')), textoDaDevolucao(categoria, motivo));
    const r = await mencionarNaOp({ op: g.ops[0], alvos: g.alvos.map(a => ({ id: a.id, nome: a.nome, aba: 'crm' })), texto, usuario, setorOrigem: 'PCP' });
    if (r.erro) falhas.push(`As OPs foram devolvidas, mas o aviso ao Comercial não saiu: ${r.erro}`);
    else if (r.semHistorico) falhas.push(`O aviso saiu, mas o andamento da OP não foi gravado (${r.semHistorico}).`);
  }
  return falhas;
}

/** Onda 5 (5.2): o lote reenviado de uma vez avisa o PCP UMA vez só, na primeira OP. Devolve a frase do que não saiu, ou ''. */
export async function avisarPcpDoReenvioDoLote({ lista, usuario }: { lista: { op: Opl; motivo: string }[]; usuario: UsuarioLogado }): Promise<string> {
  if (!lista.length) return '';
  const { alvos, erro } = await alvosDoPcp(usuario);
  if (erro) return erro;
  const r = await mencionarNaOp({ op: lista[0].op, alvos, texto: textoDoReenvioEmLote(lista.map(x => ({ opl: String(x.op?.opl || ''), motivo: x.motivo }))), usuario, setorOrigem: 'Comercial' });
  if (r.erro) return r.erro;
  return r.semHistorico ? `O aviso saiu, mas o andamento da OP não foi gravado (${r.semHistorico}).` : '';
}

/** 4.3 (D8): o Comercial corrigiu e reenviou a OP que o PCP tinha devolvido. Devolve a frase do que não saiu, ou ''. */
export async function avisarPcpDoReenvio({ op, motivo, usuario }: { op: Opl; motivo: string; usuario: UsuarioLogado }): Promise<string> {
  const { alvos, erro } = await alvosDoPcp(usuario);
  if (erro) return erro;
  const r = await mencionarNaOp({ op, alvos, texto: `OP ${String(op?.opl || '')} reenviada ao PCP pelo Comercial, corrigida. O que o PCP tinha apontado: ${motivo}`, usuario, setorOrigem: 'Comercial' });
  if (r.erro) return r.erro;
  return r.semHistorico ? `O aviso saiu, mas o andamento da OP não foi gravado (${r.semHistorico}).` : '';
}
