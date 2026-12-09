// Leitura e gravação das notas de serviço (08/12/2026; regras puras em FiscalNfse.ts, tabelas e funções em supabase/sql/fiscal_servicos.sql).
// Leitura recusada devolve `erro` (nunca "sem notas") e as únicas portas de gravação são `fiscal_servico_guardar` e `fiscal_servico_pdf_anexar`.
import { bancoFiscal as supabase } from './banco';
import { lerPaginado } from './LerPaginado';
import { explicarErroDoBanco } from './ErroDoBanco';
import { explicarErroDeEnvio } from './ErroDeArquivo';
import { nomeSeguroDeArquivo } from './FormatosArquivo';
import { enviarArquivoPrivado } from './ArquivoPrivado';
import { valorParaGravar } from './ArquivoPrivadoRegras';
import { logChange } from './AuditSystem';
import { conferirServico, registroDoServico, type EmpresaDoServico, type ServicoDoLote, type ValoresDoServico } from './FiscalNfse';
import type { UsuarioLogado } from './UsuarioLogado';
import type { Livre } from './LivreTipos';

const NOTAS_POR_CHAMADA = 30;
const EVENTOS_POR_CHAMADA = 40;
const LIGACOES_POR_CHAMADA = 50;

export type TotaisDosServicos = {
  novas: number; completadas: number; canceladas: number; repetidas: number; eventos_aplicados: number; eventos_repetidos: number; eventos_sem_nota: number;
  recusadas: { chave: string; motivo: string }[]; barradas: number;
};

/** Guarda as notas SEM bloqueio e os cancelamentos. Cada chamada é tudo ou nada; repetir é seguro. */
export async function guardarServicos(servicos: ServicoDoLote[], eventos: { chave: string; arquivo: string; xml: string }[], empresas: EmpresaDoServico[], hoje: string, usuario: UsuarioLogado) {
  const totais: TotaisDosServicos = { novas: 0, completadas: 0, canceladas: 0, repetidas: 0, eventos_aplicados: 0, eventos_repetidos: 0, eventos_sem_nota: 0, recusadas: [], barradas: 0 };
  const notas: Livre[] = [];
  for (const s of servicos) {
    const r = registroDoServico(s, empresas, conferirServico(s, empresas, hoje));
    if (r) notas.push(r); else totais.barradas++;
  }
  const chamadas: [Livre[], Livre[]][] = [];
  for (let i = 0; i < notas.length; i += NOTAS_POR_CHAMADA) chamadas.push([notas.slice(i, i + NOTAS_POR_CHAMADA), []]);
  // os cancelamentos vão DEPOIS: o banco ignora o de uma nota que ainda não está guardada
  for (let i = 0; i < eventos.length; i += EVENTOS_POR_CHAMADA) chamadas.push([[], eventos.slice(i, i + EVENTOS_POR_CHAMADA).map(e => ({ chave: e.chave, arquivo: e.arquivo, xml: e.xml }))]);
  let feitas = 0;
  for (const [pn, pe] of chamadas) {
    const { data, error } = await supabase.rpc('fiscal_servico_guardar', { p_notas: pn, p_eventos: pe });
    if (error || !data) return { ok: false, erro: error ? explicarErroDoBanco(error) : 'O banco não confirmou a gravação.', totais, parcial: feitas > 0 };
    const d = data as Livre;
    for (const k of ['novas', 'completadas', 'canceladas', 'repetidas', 'eventos_aplicados', 'eventos_repetidos', 'eventos_sem_nota'] as const) totais[k] += Number(d[k]) || 0;
    if (Array.isArray(d.recusadas)) totais.recusadas.push(...d.recusadas);
    feitas++;
  }
  if (totais.novas || totais.completadas || totais.canceladas || totais.eventos_aplicados) {
    logChange({ module: 'fiscal', entityType: 'fiscal_servicos', entityId: 'importacao', changeType: 'CREATE', newRow: { novas: totais.novas, completadas: totais.completadas, canceladas: totais.canceladas + totais.eventos_aplicados }, user: usuario });
  }
  return { ok: true, erro: '', totais, parcial: false };
}

/** Sobe cada PDF UMA vez para a pasta privada das notas de serviço e o liga à nota. O que falhar é dito; repetir é seguro. */
export async function anexarPdfsDeServico(ligacoes: { chave: string; hash: string }[], arquivos: Map<string, File>, usuario: UsuarioLogado) {
  const r = { anexados: 0, repetidos: 0, semDocumento: 0, erros: [] as string[] };
  const itens: Livre[] = [];
  for (const l of ligacoes) {
    const arquivo = arquivos.get(l.hash);
    if (!arquivo) continue;
    const caminho = `notas-servico/${l.chave}/${l.hash.slice(0, 20)}_${nomeSeguroDeArquivo(arquivo.name)}`;
    const envio = await enviarArquivoPrivado(caminho, arquivo, 'application/pdf');
    // "já existe" = o mesmo conteúdo subiu numa tentativa anterior: serve
    const valor = envio.valor || (/already exists|duplicate/i.test(String((envio.erro as { message?: string } | null)?.message || '')) ? valorParaGravar(caminho) : '');
    if (!valor) { r.erros.push(`${arquivo.name}: ${explicarErroDeEnvio(envio.erro, arquivo)}`); continue; }
    itens.push({ chave: l.chave, hash: l.hash, arquivo: valor, nome: arquivo.name, tamanho: arquivo.size });
  }
  for (let i = 0; i < itens.length; i += LIGACOES_POR_CHAMADA) {
    const { data, error } = await supabase.rpc('fiscal_servico_pdf_anexar', { p: itens.slice(i, i + LIGACOES_POR_CHAMADA) });
    if (error || !data) { r.erros.push(error ? explicarErroDoBanco(error) : 'O banco não confirmou os PDFs.'); break; }
    const d = data as Livre;
    r.anexados += Number(d.anexados) || 0; r.repetidos += Number(d.repetidos) || 0; r.semDocumento += Array.isArray(d.sem_documento) ? d.sem_documento.length : 0;
  }
  if (r.anexados) logChange({ module: 'fiscal', entityType: 'fiscal_servicos_arquivos', entityId: 'anexo', changeType: 'CREATE', newRow: { anexados: r.anexados }, user: usuario });
  return r;
}

export type ArquivoDoServico = { chave: string; tipo: string; hash: string; nome: string | null; arquivo: string | null; anexado_em: string };
export type ValoresGuardados = ValoresDoServico & { descricao: string | null; informacoes: string | null };

/** Tudo o que a lista lê (sem o texto dos XMLs). Cada leitura que falha volta no seu campo de erro. */
export async function lerServicosGuardados(comValores: boolean) {
  const r: { notas: Livre[]; valores: Map<string, ValoresGuardados>; arquivos: ArquivoDoServico[]; erros: Record<string, string> } = { notas: [], valores: new Map(), arquivos: [], erros: {} };
  const tenta = async (chave: string, fn: () => Promise<Livre[]>) => { try { return await fn(); } catch (e: unknown) { r.erros[chave] = explicarErroDoBanco(e as Error); return null; } };
  const [notas, valores, arquivos] = await Promise.all([
    tenta('notas', () => lerPaginado(() => supabase.from('fiscal_servicos').select('*').order('emissao_dia', { ascending: false }).order('chave'))),
    comValores ? tenta('valores', () => lerPaginado(() => supabase.from('fiscal_servicos_valores').select('*').order('chave'))) : Promise.resolve([]),
    comValores ? tenta('arquivos', () => lerPaginado(() => supabase.from('fiscal_servicos_arquivos').select('chave, tipo, hash, nome, arquivo, anexado_em').order('anexado_em').order('id'))) : Promise.resolve([]),
  ]);
  r.notas = notas || []; r.arquivos = (arquivos || []) as ArquivoDoServico[];
  for (const v of valores || []) {
    const n = (x: unknown) => (x == null ? null : Number(x));
    r.valores.set(v.chave, { valor_servico: n(v.valor_servico), total_retencoes: n(v.total_retencoes), ret_iss: n(v.ret_iss), ret_irrf: n(v.ret_irrf), ret_inss: n(v.ret_inss), ret_sociais: n(v.ret_sociais), valor_liquido: n(v.valor_liquido), descricao: v.descricao, informacoes: v.informacoes });
  }
  return r;
}
export type ServicosGuardados = Awaited<ReturnType<typeof lerServicosGuardados>>;

export async function lerXmlDoServico(chave: string): Promise<{ xml: string; erro: string }> {
  const { data, error } = await supabase.from('fiscal_servicos_arquivos').select('xml').eq('chave', chave).eq('tipo', 'xml').order('anexado_em', { ascending: false }).limit(1);
  if (error) return { xml: '', erro: explicarErroDoBanco(error) };
  const xml = data?.[0]?.xml;
  return xml ? { xml, erro: '' } : { xml: '', erro: 'Esta nota não tem o XML guardado.' };
}
