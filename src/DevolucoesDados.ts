// Leitura das devoluções ao PCP, a mesma para o relatório "Devoluções por veículo" e para o "BOM certa de primeira" (PCP 3.5, 23/12/2026; antes morava dentro de DevolucoesPorVeiculoTela).
// Junta as devoluções registradas (op_devolucoes, com categoria e, desde 23/12/2026, os itens) às de antes da categoria, lidas do histórico da OP. Só leitura; leitura recusada devolve `erro`,
// nunca "nenhuma devolução". O que é só aviso (histórico antigo ou veículo que não veio, lista cortada) volta em `aviso`.
import { bancoOp as supabase } from './banco';
import { devolucaoDoHistorico, juntarDevolucoes, type LinhaDeDevolucao } from './Devolucao';
import { lerItens } from './DevolucaoItens';

export const LIMITE_DA_LEITURA = 2000;
export type DevolucoesLidas = { linhas: LinhaDeDevolucao[]; erro: string; aviso: string };

const desdeHaDias = (dias: number): string => new Date(Date.now() - dias * 86400000).toISOString();

export async function lerDevolucoesAoPcp(dias: number): Promise<DevolucoesLidas> {
  const desde = desdeHaDias(dias);
  const [reg, hist] = await Promise.all([
    supabase.from('op_devolucoes').select('opl_id,opl,origem,destino,categoria,motivo,veiculo_id,veiculo,criado_em,criado_por_nome,itens').eq('destino', 'pcp')
      .gte('criado_em', desde).order('criado_em', { ascending: false }).limit(LIMITE_DA_LEITURA),
    supabase.from('logs_movimentacao_opl').select('opl_id,numero_opl,evento,data_hora,usuario_nome,setor').like('evento', 'Devolvida %PCP%')
      .gte('data_hora', desde).order('data_hora', { ascending: false }).limit(LIMITE_DA_LEITURA),
  ]);
  if (reg.error) return { linhas: [], erro: reg.error.message, aviso: '' };
  const antigas = hist.error ? [] : (hist.data || []).map((l) => devolucaoDoHistorico({ ...l, opl_id: String(l.opl_id), data_hora: String(l.data_hora) })).filter((x): x is LinhaDeDevolucao => !!x);
  const registradas: LinhaDeDevolucao[] = (reg.data || []).map((r) => ({
    opl_id: String(r.opl_id), opl: r.opl, origem: r.origem, destino: r.destino, categoria: r.categoria, motivo: String(r.motivo ?? ''), criado_em: String(r.criado_em),
    criado_por_nome: r.criado_por_nome, veiculo_id: r.veiculo_id, veiculo: r.veiculo, itens: lerItens(r.itens),
  }));
  const linhas = juntarDevolucoes(registradas, antigas);
  // as do histórico não trazem o veículo: lê do cadastro da OP (modelo e veículo do catálogo), em blocos para a consulta não ficar longa
  const faltam = [...new Set(linhas.filter((l) => !l.veiculo && !l.veiculo_id).map((l) => l.opl_id))];
  let erroVeiculos = '';
  const porOp = new Map<string, { veiculo_id: string | null; modelo: string | null }>();
  for (let i = 0; i < faltam.length; i += 80) {
    const { data, error } = await supabase.from('oples').select('id,veiculo_id,modelo').in('id', faltam.slice(i, i + 80));
    if (error) { erroVeiculos = error.message; break; }
    for (const o of data || []) porOp.set(String(o.id), { veiculo_id: o.veiculo_id ? String(o.veiculo_id) : null, modelo: o.modelo ? String(o.modelo) : null });
  }
  const completas = linhas.map((l) => { const o = porOp.get(l.opl_id); return o && !l.veiculo && !l.veiculo_id ? { ...l, veiculo_id: o.veiculo_id, veiculo: o.modelo } : l; });
  const avisos = [
    hist.error ? `o histórico antigo não foi lido (${hist.error.message}): só aparecem as devoluções já com categoria` : '',
    erroVeiculos ? `o veículo de algumas OPs não foi lido (${erroVeiculos})` : '',
    (reg.data || []).length >= LIMITE_DA_LEITURA || (hist.data || []).length >= LIMITE_DA_LEITURA ? `a lista passou de ${LIMITE_DA_LEITURA} linhas e foi cortada nas mais antigas` : '',
  ].filter(Boolean);
  return { linhas: completas, erro: '', aviso: avisos.join('; ') };
}
