// Leitura e gravação do controle dos veículos (16/12/2026; regras puras em FiscalVeiculos.ts, tabelas e funções em supabase/sql/fiscal_veiculos_remessa.sql).
// Leitura recusada devolve `erro` (nunca "nenhum veículo") e a gravação só vale pelo que o banco confirma. As únicas portas são `fiscal_veiculo_registrar` e `fiscal_veiculo_cancelar`.
import { bancoFiscal as supabase, bancoOp } from './banco';
import { explicarErroDoBanco } from './ErroDoBanco';
import { explicarErroDeEnvio } from './ErroDeArquivo';
import { nomeSeguroDeArquivo } from './FormatosArquivo';
import { enviarArquivoPrivado } from './ArquivoPrivado';
import { logChange } from './AuditSystem';
import { lerPerfisDasEmpresas } from './EmpresasDados';
import { codigoDaEmpresa, empresaDoCnpj } from './Empresas';
import { lerArquivoFiscal, chaveValida } from './FiscalXml';
import {
  lerLeituraDosVeiculos, chassisNoXml, chassiValido, normalizarChassi, ehCfopDeRemessa, naturezaDaRemessa, FRASE_DO_ERRO, type LeituraDosVeiculos,
} from './FiscalVeiculos';
import type { UsuarioLogado } from './UsuarioLogado';
import type { Json } from './banco/tipos.fiscal';

/** `opId` nulo = o controle inteiro (só Fiscal e Financeiro); com a OP = só o veículo dela. */
export async function lerVeiculos(opId: string | null): Promise<{ dados: LeituraDosVeiculos; erro: '' } | { dados: null; erro: string }> {
  const { data, error } = await supabase.rpc('fiscal_veiculos_ler', opId ? { p_op_id: opId } : {});   // sem a OP, o parâmetro fica de fora (tem padrão nulo no banco)
  if (error) return { dados: null, erro: explicarErroDoBanco(error) };
  return lerLeituraDosVeiculos(data);
}

const fraseDoBanco = (e: { code?: string; message?: string }) => FRASE_DO_ERRO[e.code || ''] || explicarErroDoBanco(e as Error);

export async function registrarNoControle(p: Record<string, string | number | null>, usuario: UsuarioLogado): Promise<{ ok: boolean; erro: string; jaExistia: boolean }> {
  const { data, error } = await supabase.rpc('fiscal_veiculo_registrar', { p: p as Json });
  if (error) return { ok: false, erro: fraseDoBanco(error), jaExistia: false };
  const d = data as { id?: string; ja_existia?: boolean } | null;
  if (!d?.id) return { ok: false, erro: 'O banco não confirmou a gravação.', jaExistia: false };
  if (!d.ja_existia) logChange({ module: 'fiscal', entityType: 'fiscal_veiculo_registros', entityId: d.id, changeType: 'CREATE', newRow: p, user: usuario });
  return { ok: true, erro: '', jaExistia: !!d.ja_existia };
}

export async function cancelarRegistroDoVeiculo(id: string, motivo: string, usuario: UsuarioLogado): Promise<{ ok: boolean; erro: string }> {
  const { data, error } = await supabase.rpc('fiscal_veiculo_cancelar', { p_id: id, p_motivo: motivo });
  if (error) return { ok: false, erro: fraseDoBanco(error) };
  if (!(data as { ok?: boolean } | null)?.ok) return { ok: false, erro: 'O banco não confirmou o cancelamento.' };
  logChange({ module: 'fiscal', entityType: 'fiscal_veiculo_registros', entityId: id, changeType: 'DELETE', oldRow: { motivo }, user: usuario });
  return { ok: true, erro: '' };
}

/** Para ligar um carro à OP à mão: acha por número, cliente ou chassi, inclusive OP que ainda não tem chassi. */
export async function procurarOps(termo: string): Promise<{ ops: OpAchada[]; erro: string }> {
  const t = termo.replace(/[,()%*\\]/g, ' ').trim();
  if (t.length < 3) return { ops: [], erro: '' };
  const { data, error } = await bancoOp.from('oples').select('id, opl, cliente_nome, chassi, status_geral')
    .or(`opl.ilike.%${t}%,cliente_nome.ilike.%${t}%,chassi.ilike.%${t}%`).is('excluida_em', null).neq('status_geral', 'Cancelado').order('opl').limit(15);
  if (error) return { ops: [], erro: explicarErroDoBanco(error) };
  return { erro: '', ops: (data || []).map(o => ({ id: o.id, opl: o.opl || '', cliente: o.cliente_nome || '', chassi: o.chassi || '' })) };
}
export type OpAchada = { id: string; opl: string; cliente: string; chassi: string };

// ── Anexar a nota de remessa numa OP (o Comercial, quando a nota vem antes) ──
export type OpParaAnexar = { id: string; opl: string; chassi?: string | null; faturamento_empresa?: string | null };
export type NotaLida = {
  chaveDeAcesso: string; numero: string; serie: string; emitente: string; emitenteCnpj: string; destinatarioCnpj: string; dia: string; cfops: string[]; chassis: string[];
};

/** Lê o XML (ou o PDF, pela chave escrita nele) no navegador. Nada é enviado aqui. */
export async function lerNotaDeRemessa(arquivo: File): Promise<{ nota: NotaLida; erro: '' } | { nota: null; erro: string }> {
  const nome = arquivo.name.toLowerCase();
  try {
    if (nome.endsWith('.xml')) {
      const xml = await arquivo.text();
      const n = lerArquivoFiscal(arquivo.name, xml);
      if (n.tipo !== 'nota') return { nota: null, erro: 'Este XML não é de uma nota fiscal (NF-e).' };
      if (n.autorizada === false) return { nota: null, erro: 'Esta nota não foi autorizada na Fazenda (status ' + n.cStat + '). Peça a nota certa à concessionária.' };
      return {
        erro: '',
        nota: { chaveDeAcesso: chaveValida(n.chave) ? n.chave : '', numero: n.numero, serie: n.serie, emitente: n.emitNome, emitenteCnpj: n.emitCnpj, destinatarioCnpj: n.destDoc, dia: n.emissao.slice(0, 10), cfops: [...new Set(n.itens.map(i => i.cfop).filter(Boolean))], chassis: chassisNoXml(xml) },
      };
    }
    if (nome.endsWith('.pdf')) {
      const { lerPdf } = await import('./FiscalPdfDados');
      const lido = await lerPdf(arquivo);
      const chave = lido.tipo === 'nota' ? lido.chaves[0] || '' : '';
      if (!chave) return { nota: null, erro: 'Não achei a chave de acesso de uma nota neste PDF. Envie o XML da nota.' };
      // o PDF não diz o chassi de um jeito confiável: vale o da OP
      return {
        erro: '',
        nota: { chaveDeAcesso: chave, numero: String(Number(chave.slice(25, 34))), serie: String(Number(chave.slice(22, 25))), emitente: '', emitenteCnpj: chave.slice(6, 20), destinatarioCnpj: '', dia: '', cfops: [], chassis: [] },
      };
    }
    return { nota: null, erro: 'Envie o XML ou o PDF da nota.' };
  } catch (e: unknown) {
    return { nota: null, erro: 'Não consegui ler o arquivo: ' + ((e as Error)?.message || 'formato inesperado') };
  }
}

/** Os avisos que a pessoa precisa confirmar antes de anexar (não é remessa, chassi diferente). */
export function avisosDaRemessa(nota: NotaLida, op: OpParaAnexar): string[] {
  const avisos: string[] = [];
  if (nota.cfops.length && !ehCfopDeRemessa(nota.cfops)) avisos.push(`Esta nota não parece de remessa (CFOP ${nota.cfops.join(', ')}).`);
  const daOp = normalizarChassi(op.chassi);
  if (daOp && nota.chassis.length && !nota.chassis.includes(daOp)) avisos.push(`O chassi da nota (${nota.chassis.join(', ')}) é diferente do chassi da OP (${daOp}).`);
  return avisos;
}

/**
 * Guarda o arquivo nos anexos da OP e registra a remessa de cada carro da nota. O arquivo sobe primeiro; se o registro falhar, o arquivo continua na OP e a tela diz o que faltou.
 */
export async function anexarRemessaNaOp(arquivo: File, nota: NotaLida, op: OpParaAnexar, usuario: UsuarioLogado): Promise<{ ok: boolean; erro: string; carros: number }> {
  const daOp = normalizarChassi(op.chassi);
  const chassis = nota.chassis.length ? nota.chassis : (chassiValido(daOp) ? [daOp] : []);
  if (!chassis.length) return { ok: false, erro: 'A nota não traz o chassi e a OP ainda não tem um. Preencha o chassi na OP e anexe de novo.', carros: 0 };
  const { perfis, erro: erroPerfis } = await lerPerfisDasEmpresas();
  if (erroPerfis) return { ok: false, erro: 'Não consegui ler as empresas, então não anexei. Tente de novo.', carros: 0 };
  const destinatario = empresaDoCnpj(nota.destinatarioCnpj, perfis);
  if (nota.destinatarioCnpj && !destinatario && perfis.every(p => p.cnpj)) return { ok: false, erro: 'Esta nota não foi emitida contra a ACN nem a DETECH. Confira o arquivo.', carros: 0 };
  const empresa = destinatario || codigoDaEmpresa(op.faturamento_empresa);
  if (!empresa) return { ok: false, erro: 'Não sei de qual empresa é a nota: preencha a empresa que fatura na OP.', carros: 0 };

  const pasta = op.opl.replace(/[^a-zA-Z0-9-]/g, '_');
  const caminho = `opl-anexos/${pasta}/${Date.now()}_${nomeSeguroDeArquivo(arquivo.name)}`;
  const { valor, erro } = await enviarArquivoPrivado(caminho, arquivo, arquivo.type || undefined);
  if (erro || !valor) return { ok: false, erro: 'O arquivo não foi enviado: ' + explicarErroDeEnvio(erro, arquivo), carros: 0 };
  const registro = await bancoOp.from('opl_anexos').insert({ opl_id: op.id, opl_numero: op.opl, setor: 'Comercial', tipo: 'nota_remessa', nome: arquivo.name, url: valor, criado_por: usuario?.nome || null });
  if (registro.error) return { ok: false, erro: 'O arquivo foi enviado, mas não ficou registrado na OP: ' + explicarErroDoBanco(registro.error), carros: 0 };

  let carros = 0;
  for (const chassi of chassis) {
    // nota de um carro só, anexada nesta OP, é desta OP (mesmo com o chassi digitado diferente); nota de vários liga só o que bate
    const doCarroDaOp = chassis.length === 1 || chassi === daOp;
    const r = await registrarNoControle({
      tipo: 'remessa', chassi, remessa_chave: nota.chaveDeAcesso || null, op_id: doCarroDaOp ? op.id : null, empresa, numero: nota.numero || null, serie: nota.serie || null,
      emitente: nota.emitente || null, emitente_cnpj: nota.emitenteCnpj || null, dia: nota.dia || null, natureza: nota.cfops.length ? naturezaDaRemessa(nota.cfops) : null, arquivo: valor,
    }, usuario);
    if (!r.ok) return { ok: false, erro: `O arquivo está nos anexos da OP, mas o controle não gravou (${chassi}): ${r.erro}`, carros };
    carros++;
  }
  return { ok: true, erro: '', carros };
}
