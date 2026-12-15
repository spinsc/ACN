// Aviso da devolução da OP (Onda 2 do Almoxarifado, item 2.5, decisão D5): quem recebe a OP de volta é avisado na caixa de Menções e no andamento da OP, com a categoria e o motivo.
// Ao PCP vão os responsáveis do perfil PCP e quem tem a aba PCP; ao Comercial (OP direta que o Telecom devolve) o vendedor da OP. Falha nunca é silenciosa e nunca desfaz a devolução.
import { bancoLogistica as supabase } from './banco';
import { quemRecebeNoPcp, textoDoAvisoDeDevolucao } from './Devolucao';
import { quemCorrigeOEndereco } from './EnderecoDoComercial';
import type { UsuarioLogado } from './UsuarioLogado';
import type { Opl } from './OpTipo';

export type ResultadoDoAvisoDeDevolucao = { avisados: string[]; erro?: string; semHistorico?: string };

export async function avisarDaDevolucao({ op, destino, setorOrigem, categoria, motivo, usuario }: { op: Opl; destino: 'pcp' | 'comercial'; setorOrigem: string; categoria?: string | null; motivo: string; usuario: UsuarioLogado }): Promise<ResultadoDoAvisoDeDevolucao> {
  const quem = usuario?.nome || setorOrigem;
  const quando = new Date().toISOString();
  const opNumero = String(op?.opl || '');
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

  const texto = textoDoAvisoDeDevolucao({ opl: opNumero, origem: setorOrigem, destino, categoria, motivo });
  const linhas = alvos.map(a => ({
    mencionado_id: a.id, mencionado_nome: a.nome,
    mencionante_id: String(usuario?.id || ''), mencionante_nome: quem,
    contexto: 'op', contexto_id: opNumero, contexto_descricao: `OP ${opNumero}${op?.cliente_nome ? ' — ' + op.cliente_nome : ''}`,
    campo: 'acompanhamento', texto_trecho: texto, aba_destino: destino === 'pcp' ? 'pcp' : 'crm', lida: false, criado_em: quando,
  }));
  const { error: erroMenc } = await supabase.from('mencoes').insert(linhas);
  if (erroMenc) return { avisados: [], erro: `Não foi possível avisar (${erroMenc.message}).` };

  const r: ResultadoDoAvisoDeDevolucao = { avisados: alvos.map(a => a.nome) };
  try {
    const { error } = await supabase.from('op_acompanhamentos').insert({
      referencia_id: opNumero, referencia_tipo: 'op', referencia_desc: `OP ${opNumero}`, setor: setorOrigem, texto,
      usuario_id: String(usuario?.id || ''), usuario_nome: quem, criado_em: quando,
    });
    if (error) r.semHistorico = error.message;
  // any-ok: erro capturado no catch, sem forma fixa (lido por .message)
  } catch (e: any) { r.semHistorico = String(e?.message || e); }
  return r;
}
