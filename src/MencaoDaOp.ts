// Menção a várias pessoas sobre uma OP + a linha no andamento dela (Onda 2 do Almoxarifado, 15/12/2026). Juntou o que o aviso da devolução (DevolucaoAviso.ts) e o aviso da falta de material
// (FaltaDeMaterialAviso.ts) faziam igual: as menções vão para a caixa de cada pessoa (contexto `op`, campo `acompanhamento`, abre a OP) e o andamento da OP guarda o mesmo texto.
// Falha nunca é silenciosa: quem chama mostra o erro; e o andamento que não gravou não desfaz as menções que já saíram.
import { bancoLogistica as supabase } from './banco';
import { quemRecebeNoPcp } from './Devolucao';
import type { UsuarioLogado } from './UsuarioLogado';
import type { Opl } from './OpTipo';

export type AlvoDaMencao = { id: string; nome: string; aba: string };
export type ResultadoDaMencao = { avisados: string[]; erro?: string; semHistorico?: string };

/** `semAndamento`: só a caixa de Menções recebe a linha; o andamento da OP não ganha o mesmo texto (o aviso da Logística, que vem junto de um recado que o Almoxarifado já gravou no andamento). */
export async function mencionarNaOp({ op, alvos, texto, usuario, setorOrigem, semAndamento = false }: { op: Opl; alvos: readonly AlvoDaMencao[]; texto: string; usuario: UsuarioLogado; setorOrigem: string; semAndamento?: boolean }): Promise<ResultadoDaMencao> {
  if (!alvos.length) return { avisados: [], erro: 'Não achei ninguém para avisar.' };
  const quem = usuario?.nome || setorOrigem;
  const quando = new Date().toISOString();
  const opNumero = String(op?.opl || '');
  const linhas = alvos.map(a => ({
    mencionado_id: a.id, mencionado_nome: a.nome,
    mencionante_id: String(usuario?.id || ''), mencionante_nome: quem,
    contexto: 'op', contexto_id: opNumero, contexto_descricao: `OP ${opNumero}${op?.cliente_nome ? ' — ' + op.cliente_nome : ''}`,
    campo: 'acompanhamento', texto_trecho: texto, aba_destino: a.aba, lida: false, criado_em: quando,
  }));
  const { error: erroMenc } = await supabase.from('mencoes').insert(linhas);
  if (erroMenc) return { avisados: [], erro: `Não foi possível avisar (${erroMenc.message}).` };
  const r: ResultadoDaMencao = { avisados: alvos.map(a => a.nome) };
  if (semAndamento) return r;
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

// ── quem recebe no PCP ──
/** Os responsáveis do perfil PCP e quem tem a aba PCP (a regra de `quemRecebeNoPcp`, Devolucao.ts), lidos do banco. Leitura recusada devolve `erro`, nunca "ninguém para avisar". */
export async function alvosDoPcp(usuario: UsuarioLogado): Promise<{ alvos: AlvoDaMencao[]; erro?: string }> {
  try {
    const { data: usuarios, error } = await supabase.from('auth_usuarios').select('id,nome,ativo,perfil,abas_permitidas').eq('ativo', true);
    if (error) return { alvos: [], erro: `Não consegui ler quem recebe o aviso (${error.message}).` };
    const { data: responsaveis, error: erroResp } = await supabase.from('notificacoes_responsaveis').select('perfil, usuario_id').eq('perfil', 'PCP');
    if (erroResp) return { alvos: [], erro: `Não consegui ler os responsáveis do PCP (${erroResp.message}).` };
    const alvos = quemRecebeNoPcp({
      usuarios: (usuarios || []).map(u => ({ id: String(u.id), nome: String(u.nome), ativo: u.ativo, perfil: u.perfil, abas_permitidas: u.abas_permitidas })),
      responsaveis: (responsaveis || []).map(r => ({ perfil: String(r.perfil), usuario_id: String(r.usuario_id) })),
      autorId: usuario?.id ? String(usuario.id) : null,
    });
    return alvos.length ? { alvos: alvos.map(a => ({ id: a.id, nome: a.nome, aba: 'pcp' })) } : { alvos: [], erro: 'Não achei quem avisar no PCP (nenhum responsável cadastrado nem usuário com a aba PCP).' };
  // any-ok: erro capturado no catch, sem forma fixa (lido por .message)
  } catch (e: any) {
    return { alvos: [], erro: `Não consegui ler quem recebe o aviso (${String(e?.message || e)}).` };
  }
}
