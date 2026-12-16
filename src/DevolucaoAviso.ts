// Aviso da devolução da OP (Onda 2 do Almoxarifado, item 2.5, decisão D5): quem recebe a OP de volta é avisado na caixa de Menções e no andamento da OP, com a categoria e o motivo.
// Ao PCP vão os responsáveis do perfil PCP e quem tem a aba PCP; ao Comercial (OP direta que o Telecom devolve) o vendedor da OP. Falha nunca é silenciosa e nunca desfaz a devolução.
import { bancoLogistica as supabase } from './banco';
import { quemRecebeNoPcp, textoDoAvisoDeDevolucao } from './Devolucao';
import { quemCorrigeOEndereco } from './EnderecoDoComercial';
import { alvosDoPcp, mencionarNaOp, type ResultadoDaMencao } from './MencaoDaOp';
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
    } else {
      alvos = quemCorrigeOEndereco({ op, usuarios: usuarios || [], autorId: usuario?.id });
    }
  // any-ok: erro capturado no catch, sem forma fixa (lido por .message)
  } catch (e: any) {
    return { avisados: [], erro: `Não consegui ler quem recebe o aviso (${String(e?.message || e)}).` };
  }
  if (!alvos.length) return { avisados: [], erro: destino === 'pcp' ? 'Não achei quem avisar no PCP (nenhum responsável cadastrado nem usuário com a aba PCP).' : 'Não achei o vendedor da OP entre os usuários ativos.' };
  const texto = textoDoAvisoDeDevolucao({ opl: String(op?.opl || ''), origem: setorOrigem, destino, categoria, motivo });
  return mencionarNaOp({ op, alvos: alvos.map(a => ({ id: a.id, nome: a.nome, aba: destino === 'pcp' ? 'pcp' : 'crm' })), texto, usuario, setorOrigem: setorOrigem === 'Produção' ? 'Producao' : setorOrigem });
}

/** 4.3 (D8): o Comercial corrigiu e reenviou a OP que o PCP tinha devolvido. Devolve a frase do que não saiu, ou ''. */
export async function avisarPcpDoReenvio({ op, motivo, usuario }: { op: Opl; motivo: string; usuario: UsuarioLogado }): Promise<string> {
  const { alvos, erro } = await alvosDoPcp(usuario);
  if (erro) return erro;
  const r = await mencionarNaOp({ op, alvos, texto: `OP ${String(op?.opl || '')} reenviada ao PCP pelo Comercial, corrigida. O que o PCP tinha apontado: ${motivo}`, usuario, setorOrigem: 'Comercial' });
  if (r.erro) return r.erro;
  return r.semHistorico ? `O aviso saiu, mas o andamento da OP não foi gravado (${r.semHistorico}).` : '';
}
