// ─────────────────────────────────────────────────────────────────────────────
// EDIÇÃO QUE VALE PARA O LOTE INTEIRO (pedido do usuário em 16/10/2026)
//
// Lote (A1704.2610/01 a /20) continua sendo uma OP por carro. Mas há informação que vale para todos (prazo, destino, endereço, frete, itens vendidos, valor por carro,
// responsável…) e corrigir carro a carro é trabalho jogado fora — foi assim que o lote A1704 ficou com 80, 20 e 20 em cada carro e só dava para arrumar um por um.
// Na edição, a pessoa escolhe "só esta unidade" ou "o lote inteiro" (SeletorEscopo); no segundo caso, depois de gravar a OP aberta, a mesma mudança é aplicada nas
// outras unidades por aqui. Decisões do usuário: o Comercial também aplica no lote (antes só Admin/Gerente); valor digitado é POR CARRO e vale igual em todas.
//
// Regras de segurança, para o "lote inteiro" não estragar o que é de cada carro:
//   • só vai o que foi ALTERADO (campo que ninguém tocou não é regravado em nenhuma unidade);
//   • campos que são de cada unidade (chassi, placa, veículo, status, NF, seriais…) NUNCA vão para as outras — ver CAMPOS_SO_DA_UNIDADE;
//   • unidade já faturada ou cancelada não é mexida (e a tela diz quantas ficaram de fora);
//   • itens vendidos: o Comercial só mexe até a BOM da unidade ser liberada (a mesma trava da edição de uma OP só); Admin/Gerente sempre;
//   • cada unidade alterada ganha uma linha no histórico e na auditoria.
// ─────────────────────────────────────────────────────────────────────────────
import { bancoFiscal as supabase } from './banco';
import { baseOplDe } from './BaseDoLote';
import { anexarValoresDasOps, anexarValoresDaOp } from './OpValores';
import { logChange } from './AuditSystem';
import { camposQueChegamNaUnidade, fluxoDaOp, resumoDosFluxosDoLote } from './FluxoMisto';
import { kitFechado, camposTravados, rotuloDaMudanca, notaEmitida, camposDaNotaMudados } from './MudancaDeVenda';
import { depoisDaMudanca, motivoQueNaoTrocaOFluxo, type UnidadeMudada } from './MudancaDeVendaDados';
import type { UsuarioLogado } from './UsuarioLogado';
import type { Opl } from './OpTipo';
import type { Livre } from './LivreTipos';

/** "A1704.2610/05" → "A1704.2610" */
export const baseDoLoteDe = (opl: unknown) => baseOplDe(opl);
/** "A1704.2610/05" → "05" */
export const sufixoDoLoteDe = (opl: unknown) => (String(opl || '').match(/\/(\d+)$/) || [])[1] || '';
/** A OP é uma unidade de lote (tem o sufixo /NN)? */
export const ehUnidadeDeLote = (opl: unknown) => /\/\d+$/.test(String(opl || '').trim());

/** Campos que pertencem a cada carro: uma alteração "no lote inteiro" nunca os leva às outras unidades. */
export const CAMPOS_SO_DA_UNIDADE = new Set([
  'opl', 'chassi', 'placa', 'veiculo_id', 'modelo', 'veiculo', 'quantidade',
  'numero_nf', 'numero_nf_servico', 'seriais_equipamentos', 'seriais_itens', 'data_chegada_veiculo',
  'status_geral', 'status_bom', 'status_almox', 'kit_conferencia', 'bom_itens', 'data_entrega', 'data_emissao_nf',
  'data_atualizacao',
]);

/** Unidades nestes status não são mexidas pela edição do lote inteiro. */
export const STATUS_FECHADOS_PARA_LOTE = ['Faturado', 'Faturado e Disponivel para Entrega', 'Cancelado'];

const COLUNAS_DATA = new Set(['data_entrada', 'data_prevista_entrega', 'prazo_entrega_comercial', 'prazo_entrega_producao', 'data_aceite_cliente']);
const COLUNAS_NUM = new Set(['valor_total', 'valor_mao_de_obra', 'valor_mao_de_obra_serralheria']);
/** Compara dois valores do jeito que o banco os enxerga (texto vazio = null, número = número, lista/objeto = JSON). */
const normalizar = (k: string, v: unknown) => {
  if (v == null || v === '' || (Array.isArray(v) && v.length === 0)) return '';
  if (typeof v === 'object') return JSON.stringify(v);
  if (COLUNAS_DATA.has(k)) return String(v).slice(0, 10);
  if (COLUNAS_NUM.has(k)) return String(Number(v));
  return String(v).trim();
};

/** Dos campos alterados, os que podem valer para o lote inteiro. */
export const camposDoLote = (mudados: Record<string, unknown>) => Object.keys(mudados || {}).filter(k => !CAMPOS_SO_DA_UNIDADE.has(k));

export type ResultadoLote = {
  atualizadas: string[];          // números das unidades que mudaram
  iguais: number;                 // já estavam com o valor
  puladas: { opl: string; motivo: string }[];
  falhas: string[];
  // 22/10/2026: a unidade FOI alterada mas a linha do histórico não gravou. Antes entrava em `falhas` e na conta do total ao mesmo tempo ("13 de 26 alteradas" num lote de 13).
  semHistorico: { opl: string; motivo: string }[];
  // 27/10/2026 (fluxo misto, M2): lote com fluxos diferentes — frete, destino, M.O. e o próprio fluxo só vão para as unidades do mesmo fluxo; aqui, quem ficou sem e quais campos
  deOutroFluxo?: { opl: string; campos: string[] }[];
  unidades: UnidadeMudada[];      // as que mudaram, como estavam antes e o que mudou em cada (Onda 3 do Comercial: quem é avisado)
  avisos: string[];               // o que o kit fechado segurou e o que o aviso ao setor não conseguiu fazer
  erroLeitura?: string;
};
/** O resultado pede atenção da pessoa: houve unidade que falhou ou ficou sem registro no histórico. */
export const loteComProblema = (r: ResultadoLote) => !!r.erroLeitura || r.falhas.length > 0 || (r.semHistorico || []).length > 0;

/** Lê as OTHER unidades do lote (todas menos a aberta). Devolve o erro em vez de "lista vazia" quando a leitura falha. */
export async function lerOutrasUnidadesDoLote(op: Livre): Promise<{ lista: Livre[]; erro: string }> {
  const base = baseDoLoteDe(op?.opl);
  if (!base) return { lista: [], erro: '' };
  const { data: dadosSemValor, error } = await supabase.from('oples').select('*').like('opl', `${base}/%`).order('opl');
  if (error) return { lista: [], erro: error.message };
  // V2c (24/11/2026): o valor das unidades vem de `oples_valores`; sem ele a edição do lote confundiria "sem valor" com "valor igual"
  const comValor = await anexarValoresDasOps(dadosSemValor || []);
  if (comValor.erro) return { lista: [], erro: 'não foi possível ler os valores das unidades: ' + comValor.erro };
  const data = comValor.ops;
  return { lista: (data || []).filter((o) => o.id !== op.id), erro: '' };
}

/**
 * Aplica `mudados` (campo → novo valor, só o que foi alterado) nas outras unidades do lote de `op`.
 * `ehGerente`: Admin/Gerente mexem nos itens vendidos mesmo com a BOM liberada; o Comercial, não.
 * `origem`: texto do histórico, ex.: "Edição do Comercial (vale para o lote)".
 * `somenteFluxo` (fluxo misto, 27/10/2026): num lote com fluxos diferentes (parte adaptada, parte enviada), o que depende de COMO a unidade é entregue — o fluxo, o frete, o destino e a mão de obra —
 *   só vai para as unidades do mesmo fluxo. Por padrão é o fluxo da unidade aberta (`op`); a tela do lote, que não tem unidade aberta, escolhe (ou deixa `null`: aí esses campos não vão para ninguém).
 */
export async function aplicarNoLote({ op, mudados, usuario, ehGerente, origem, somenteFluxo, motivo = '', semAviso = false }: { op: Livre; mudados: Livre; usuario: UsuarioLogado; ehGerente: boolean; origem: string; motivo?: string; semAviso?: boolean; somenteFluxo?: string | null }): Promise<ResultadoLote> {
  const r: ResultadoLote = { atualizadas: [], iguais: 0, puladas: [], falhas: [], semHistorico: [], deOutroFluxo: [], unidades: [], avisos: [] };
  const campos = camposDoLote(mudados);
  if (!campos.length) return r;
  const { lista, erro } = await lerOutrasUnidadesDoLote(op);
  if (erro) { r.erroLeitura = erro; return r; }
  const agora = new Date().toISOString();
  // todas as unidades do lote (a aberta, quando há, mais as outras) e o fluxo que serve de alvo para os campos que dependem dele
  const todas = op?.id ? [op, ...lista] : lista;
  const alvoDoFluxo = somenteFluxo !== undefined ? somenteFluxo : (op?.id ? fluxoDaOp(op) : null);
  for (const u of lista) {
    if (STATUS_FECHADOS_PARA_LOTE.includes(u.status_geral)) { r.puladas.push({ opl: u.opl, motivo: u.status_geral }); continue; }
    const { aplicar, deixou } = camposQueChegamNaUnidade(campos, u, todas, alvoDoFluxo);
    if (deixou.length) r.deOutroFluxo!.push({ opl: u.opl, campos: deixou });
    if (!aplicar.length) continue;
    let doCampos = aplicar;
    if (!ehGerente && u.status_bom === 'BOM Liberado' && doCampos.includes('itens_vendidos')) {
      doCampos = doCampos.filter(k => k !== 'itens_vendidos');
      if (!doCampos.length) { r.puladas.push({ opl: u.opl, motivo: 'BOM já liberada (itens vendidos)' }); continue; }
    }
    // Onda 3 do Comercial (D21): depois do kit, o que refaz não chega à unidade (quem não é gerente)
    if (!ehGerente && kitFechado(u)) {
      const travados = camposTravados(Object.fromEntries(doCampos.map(k => [k, true])));
      doCampos = doCampos.filter(k => !travados.includes(k));
      if (!doCampos.length) { r.puladas.push({ opl: u.opl, motivo: 'kit já fechado' }); continue; }
      if (travados.length) r.avisos.push(`${u.opl}: ${travados.map(rotuloDaMudanca).join(', ')} não mudou (kit já fechado).`);
    }
    // D7 do Comercial (26/12/2026): a unidade com nota emitida não recebe valor novo (quem não é gerente)
    if (!ehGerente && notaEmitida(u)) {
      const daNota = camposDaNotaMudados(Object.fromEntries(doCampos.map(k => [k, true])));
      doCampos = doCampos.filter(k => !daNota.includes(k));
      if (!doCampos.length) { r.puladas.push({ opl: u.opl, motivo: 'nota já emitida' }); continue; }
      if (daNota.length) r.avisos.push(`${u.opl}: ${daNota.map(rotuloDaMudanca).join(', ')} não mudou (nota já emitida).`);
    }
    if (doCampos.includes('fluxo_entrega')) {
      const recusa = await motivoQueNaoTrocaOFluxo(u as Opl);
      if (recusa) { r.avisos.push(recusa); doCampos = doCampos.filter(k => k !== 'fluxo_entrega'); }
    }
    const alteracao: Record<string, Livre> = {};
    doCampos.forEach(k => { if (normalizar(k, mudados[k]) !== normalizar(k, u[k])) alteracao[k] = mudados[k]; });
    const ks = Object.keys(alteracao);
    if (!ks.length) { r.iguais++; continue; }
    // 0.7 (PLANO_COMERCIAL, 24/12/2026): só grava se a unidade ainda está na etapa que acabou de ser lida; "ok, 0 linhas" é falha
    let consulta = supabase.from('oples').update({ ...alteracao, data_atualizacao: agora }).eq('id', u.id);
    if (u.status_geral) consulta = consulta.eq('status_geral', u.status_geral);
    const { data: gravada, error: erroU } = await consulta.select('id');
    if (erroU) { r.falhas.push(`${u.opl}: ${erroU.message}`); continue; }
    if (!gravada?.length) { r.falhas.push(`${u.opl}: mudou de etapa ou foi excluída enquanto o lote era gravado`); continue; }
    logChange({ module: 'oples', entityType: 'oples', entityId: u.id, changeType: 'UPDATE',
      oldRow: Object.fromEntries(ks.map(k => [k, u[k]])), newRow: alteracao, user: usuario });
    const resumo = ks.map(k => k === 'itens_vendidos'
      ? `itens vendidos: ${(alteracao[k] || []).map((i: Livre) => `${i.quantidade}× ${i.nome}`).join('; ')}`
      : `${k}: ${u[k] ?? '—'} → ${alteracao[k] ?? '—'}`).join('; ');
    const { error: erroLog } = await supabase.from('logs_movimentacao_opl').insert([{
      opl_id: u.id, numero_opl: u.opl, setor: usuario?.perfil || 'Comercial',
      evento: `${origem} por ${usuario?.nome || '—'}, a partir da ${op.opl} — ${resumo}${motivo ? `. Motivo: ${motivo}` : ''}`,
      status_anterior: u.status_geral, status_novo: u.status_geral,
      usuario_nome: (usuario?.nome || null) as string, usuario_email: usuario?.email || null, data_hora: agora,
    }]);
    if (erroLog) r.semHistorico.push({ opl: u.opl, motivo: erroLog.message });
    r.atualizadas.push(u.opl);
    r.unidades.push({ antes: u as Opl, mudados: alteracao });
  }
  if (!semAviso && r.unidades.length) r.avisos.push(...await depoisDaMudanca({ antes: r.unidades[0].antes, mudados: r.unidades[0].mudados, outras: r.unidades.slice(1), usuario, motivo, historicoJaGravado: true }));
  return r;
}

/** Frase para a pessoa: o que aconteceu nas outras unidades. */
export function textoDoResultadoLote(r: ResultadoLote, totalOutras: number, todas = false): string {
  if (r.erroLeitura) return todas
    ? `Não consegui ler as unidades do lote (${r.erroLeitura}). Nada foi alterado.`
    : `A OP aberta foi salva, mas não consegui ler as outras unidades do lote (${r.erroLeitura}). Nada mudou nelas.`;
  // `todas`: a mudança veio da janela do lote (nenhuma unidade é "a aberta")
  const partes = [`Lote: ${r.atualizadas.length} de ${totalOutras} ${todas ? '' : 'outras '}unidades alteradas`];
  if (r.iguais) partes.push(`${r.iguais} já estavam assim`);
  if (r.puladas.length) partes.push(`${r.puladas.length} não mexidas (${[...new Set(r.puladas.map(p => p.motivo))].join('; ')})`);
  const outroFluxo = r.deOutroFluxo || [];
  if (outroFluxo.length) {
    const campos = [...new Set(outroFluxo.flatMap(x => x.campos))];
    partes.push(`${outroFluxo.length} de outro fluxo ficaram sem ${campos.join(', ')} (o fluxo, o frete, o destino e a mão de obra valem só para as unidades do mesmo fluxo: mude as outras separadamente)`);
  }
  if (r.falhas.length) partes.push(`FALHOU em ${r.falhas.length}: ${r.falhas.slice(0, 3).join(' | ')}`);
  const sem = r.semHistorico || [];
  if ((r.avisos || []).length) partes.push(r.avisos.join(' '));
  if (sem.length) partes.push(`${sem.length} alterada(s) mas SEM registro no histórico da OP (${[...new Set(sem.map(x => x.motivo))].slice(0, 2).join(' | ')}): ${sem.slice(0, 3).map(x => x.opl).join(', ')}${sem.length > 3 ? '…' : ''}`);
  return partes.join(' · ') + '.';
}
