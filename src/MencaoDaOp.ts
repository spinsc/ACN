// Menção a várias pessoas sobre uma OP + a linha no andamento dela (Onda 2 do Almoxarifado, 15/12/2026). Juntou o que o aviso da devolução (DevolucaoAviso.ts) e o aviso da falta de material
// (FaltaDeMaterialAviso.ts) faziam igual: as menções vão para a caixa de cada pessoa (contexto `op`, campo `acompanhamento`, abre a OP) e o andamento da OP guarda o mesmo texto.
// Falha nunca é silenciosa: quem chama mostra o erro; e o andamento que não gravou não desfaz as menções que já saíram.
import { bancoLogistica as supabase } from './banco';
import type { UsuarioLogado } from './UsuarioLogado';
import type { Opl } from './OpTipo';

export type AlvoDaMencao = { id: string; nome: string; aba: string };
export type ResultadoDaMencao = { avisados: string[]; erro?: string; semHistorico?: string };

export async function mencionarNaOp({ op, alvos, texto, usuario, setorOrigem }: { op: Opl; alvos: readonly AlvoDaMencao[]; texto: string; usuario: UsuarioLogado; setorOrigem: string }): Promise<ResultadoDaMencao> {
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
