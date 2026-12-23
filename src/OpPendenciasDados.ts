// ─────────────────────────────────────────────────────────────────────────────
// PENDÊNCIAS DE FABRICAÇÃO E COMPRA — o que lê e grava no banco
//
// Saiu de OpPendencias.tsx em 23/12/2026 (PLANO_PCP 7.3). As regras (quem segura a OP, as três etapas, o que trava cada tela) estão em OpPendenciasRegras.ts; o desenho do checklist,
// em OpPendencias.tsx, que reexporta tudo daqui e das regras (nenhuma tela que importava de lá mudou).
// O que está ligado à OP quem responde é OpVinculos.ts. Aqui só se carrega a lista e se registra uma etapa.
// ─────────────────────────────────────────────────────────────────────────────
import { bancoOp as supabase } from './banco';
import { vinculosDaOp } from './OpVinculos';
import { explicarErroDoBanco } from './ErroDoBanco';
import { logChange } from './AuditSystem';
import { hojeISO } from './Interface';
import { lerEntregasDosPedidos, chegadaDoPedido, frasePorFornecedor } from './ComprasEntregas';
import { SETORES_QUE_SEGURAM, seguraAOp, pendenciasDaOp, linhaDoHistorico, type PendenciaLida } from './OpPendenciasRegras';
import type { UsuarioLogado } from './UsuarioLogado';
import type { Opl } from './OpTipo';

/** A pendência como o índice reverso a monta (uma por demanda, compra ou pedido de desenvolvimento ligado à OP). */
export type PendenciaDoIndice = PendenciaLida & {
  id: string; setor: string; titulo: string; aberto: boolean; statusBruto: unknown; concluidoEm?: string | null;
  tipo?: string; origem?: string; semRecebimento?: boolean; previsao?: string | null; detalhe?: string; numero?: string | null;
};

/** Carrega as pendências de uma OP (usado pelas telas que precisam travar).
 *  12e80 (25/11/2026): `falhas` diz o NOME do que o banco recusou ler. Antes a leitura recusada virava "nenhuma pendência" e a Produção concluía a OP
 *  com compra e fabricação ainda em aberto: quem trava (a conclusão da Produção) tem de olhar `falhas` e NÃO seguir quando ela não está vazia. */
export async function carregarPendencias(op: Opl) {
  const falhas: string[] = [];
  const vinculos = await vinculosDaOp(op, falhas);
  const todas = vinculos.filter(seguraAOp);
  return { todas, abertas: pendenciasDaOp(todas, op), falhas: [...new Set(falhas)] };
}

// ── Gravação das etapas 2 e 3 ────────────────────────────────────────────────
// PCP 0.6 (23/12/2026): antes a tela lia `pendencias_kit` inteiro, mudava a cópia e gravava a coluna toda; duas pessoas marcando pendências diferentes da mesma OP ao mesmo tempo faziam
// a segunda apagar a marca da primeira. Agora a função do banco `op_pendencia_marcar` trava a linha da OP, troca só a chave da pendência e devolve a coluna como ficou. A etapa que
// já estava marcada NÃO é regravada (continua valendo quem marcou primeiro) e a resposta diz isso (`jaMarcada`).
export type ResultadoDaMarcacao =
  | { ok: true; pendenciasKit: Record<string, unknown>; jaMarcada: boolean; por: string; semHistorico: boolean }
  | { ok: false; erro: string };

export async function marcarEtapa(op: Opl, vinculo: PendenciaLida, etapa: 'recebido' | 'liberado', currentUser: UsuarioLogado): Promise<ResultadoDaMarcacao> {
  const por = currentUser?.nome || currentUser?.email || '—';
  const { data, error } = await supabase.rpc('op_pendencia_marcar', { p_op: String(op.id), p_pendencia: String(vinculo.id), p_etapa: etapa, p_por: por });
  if (error) return { ok: false, erro: explicarErroDoBanco(error) };
  // a resposta tem de ser a do banco (a coluna inteira como ficou); qualquer outra coisa não vale como "registrado"
  const r = data as { ok?: unknown; ja_marcada?: unknown; marca?: { por?: unknown } | null; pendencias_kit?: unknown } | null;
  const kit = r?.pendencias_kit;
  if (!r || r.ok !== true || !kit || typeof kit !== 'object' || Array.isArray(kit)) return { ok: false, erro: 'O banco não respondeu o que era esperado. Nada foi registrado; atualize a tela e confira.' };
  const pendenciasKit = kit as Record<string, unknown>;
  if (r.ja_marcada === true) return { ok: true, pendenciasKit, jaMarcada: true, por: String(r.marca?.por || '—'), semHistorico: false };
  const agora = new Date().toISOString();
  const linha = linhaDoHistorico(etapa, vinculo.titulo, vinculo.setor);
  const { error: erroHist } = await supabase.from('logs_movimentacao_opl').insert([{
    opl_id: op.id, numero_opl: op.opl, setor: linha.setor,
    evento: linha.evento, status_anterior: op.status_geral, status_novo: op.status_geral,
    usuario_nome: currentUser?.nome, data_hora: agora,
  }]);
  logChange({ module: etapa === 'recebido' ? 'almoxarifado' : 'pcp', entityType: 'oples', entityId: op.id,
    changeType: 'UPDATE', oldRow: { pendencias_kit: op.pendencias_kit }, newRow: { pendencias_kit: pendenciasKit }, user: currentUser });
  return { ok: true, pendenciasKit, jaMarcada: false, por, semHistorico: !!erroHist };
}

// ─────────────────────────────────────────────────────────────────────────────
// ÍNDICE REVERSO — quais OPs têm pendência, numa consulta só
//
// O caminho normal (OpVinculos.vinculosDaOp) parte da OP e faz ~13 consultas.
// Para uma LISTA de OPs isso não serve, então aqui a busca é ao contrário:
// parte das demandas em aberto dos três setores e devolve as OPs que elas
// seguram. Duas consultas para a tela inteira.
// ─────────────────────────────────────────────────────────────────────────────
// 'Recebido'/'Recebida' é o encerramento da compra (a OC chegou): faltava aqui e o índice tratava a compra recebida como ainda aberta — a OP D0793
// ficou presa em "Aguardando Almox" com a OC recebida (27/10/2026): o kit 100% barrava e o painel "Recebimento de pendências" não mostrava o botão
// "Recebi", porque esse painel só lista o que o setor já concluiu. O dossiê da OP (OpVinculos.estaAberto) já lia "Recebido" como encerrado; os dois agora concordam.
const ENCERRADOS = ['Concluido', 'Concluído', 'Concluida', 'Concluída', 'Recebido', 'Recebida', 'Cancelada', 'Cancelado', 'Descartado'];
/** Cancelada/Descartado sai da lista de vez: não é pendência aguardando
 *  recebimento, é trabalho que não vai mais existir (ver foiCancelada acima). */
const CANCELADOS_RE = /cancelad|descartad/i;

export async function indicePendencias() {
  const mapa = new Map<string, PendenciaDoIndice[]>() as Map<string, PendenciaDoIndice[]> & { falhas: string[] };          // opId -> [{id, setor, titulo, aberto}]
  // 12e80 (25/11/2026): `mapa.falhas` = nomes do que o banco recusou ler. Antes a recusa virava "esta OP não tem pendência" (o Almoxarifado fechava o Kit 100% sem conferir):
  // quem trava com o índice tem de olhar `mapa.falhas` e não liberar enquanto ela não estiver vazia.
  mapa.falhas = [];
  const add = (opId: unknown, item: PendenciaDoIndice) => {
    if (!opId || CANCELADOS_RE.test(String(item.statusBruto || ''))) return;
    const k = String(opId);
    if (!mapa.has(k)) mapa.set(k, []);
    if (!mapa.get(k)!.some((x) => x.id === item.id)) mapa.get(k)!.push(item);
  };

  const [setoriais, avulsas, compras, desenvolvimentos] = await Promise.all([
    supabase.from('demandas_setoriais').select('id,opl_id,setor_destino,descricao,status,data_conclusao')
      .not('opl_id', 'is', null).in('setor_destino', SETORES_QUE_SEGURAM),
    supabase.from('demandas_avulsas').select('id,setor,titulo,status,vinculo_id,vinculos,data_fim,atualizado_em')
      .in('setor', SETORES_QUE_SEGURAM),
    supabase.from('pcp_pedidos_compra').select('id,vinculo_id,vinculo_tipo,numero_pedido,numero_oc,descricao_material,status_compra,data_prevista_recebimento,data_recebimento_real,data_conclusao,fornecedor,vencedoras,vencedora_id,tem_divergencia')
      .not('vinculo_id', 'is', null),
    // 18c: só os pedidos do PCP seguram a OP (o desenvolvimento aberto pela própria Engenharia segue sendo apoio)
    supabase.from('engenharia_desenvolvimento').select('id,opl_id,opl_ids,titulo,concluida,origem').eq('origem', 'pcp'),
  ]);

  [[setoriais, 'demandas dos setores'], [avulsas, 'demandas gerais'], [compras, 'compras'], [desenvolvimentos, 'pedidos de desenvolvimento']]
    .forEach(([r, nome]: any) => { if (r.error) mapa.falhas.push(nome); }); // any-ok: a lista mistura respostas de tabelas diferentes, só se lê o erro

  (setoriais.data || []).forEach(d => add(d.opl_id, {
    id: d.id, setor: d.setor_destino, titulo: d.descricao || `Demanda ${d.setor_destino}`,
    aberto: !ENCERRADOS.includes(String(d.status || '')), statusBruto: d.status, concluidoEm: d.data_conclusao || null,
  }));

  (avulsas.data || []).forEach(d => {
    const item = { id: d.id, setor: d.setor, titulo: d.titulo || `Demanda ${d.setor}`,
      aberto: !ENCERRADOS.includes(String(d.status || '')), statusBruto: d.status, concluidoEm: d.data_fim || d.atualizado_em || null };
    add(d.vinculo_id, item);
    (Array.isArray(d.vinculos) ? d.vinculos : []).forEach(v => { if (v?.tipo === 'op' || !v?.tipo) add(v?.id, item); });
  });

  (desenvolvimentos.data || []).forEach(d => {
    // um pedido vale para a OP ou para as unidades de um lote (opl_ids); `semRecebimento`: não há material para o Almoxarifado receber
    const ids = (Array.isArray(d.opl_ids) && d.opl_ids.length ? d.opl_ids : [d.opl_id]).filter(Boolean);
    ids.forEach(opId => add(opId, {
      id: d.id, setor: 'Engenharia', titulo: d.titulo || 'Desenvolvimento',
      aberto: !d.concluida, statusBruto: d.concluida ? 'Concluído' : 'Em desenvolvimento',
      tipo: 'engenharia_desenvolvimento', origem: 'pcp', semRecebimento: true,
    }));
  });

  // E4 (17/11/2026): pedido com mais de um fornecedor diz, por fornecedor, o que já chegou e quando chega o resto. A pendência continua sendo do PEDIDO
  // (o kit só fecha com tudo em mãos); a data de previsão é a da última entrega que falta, e a frase por fornecedor vai na dica. Leitura recusada só tira a frase: a trava não depende dela.
  const entregasDosPedidos = await lerEntregasDosPedidos((compras.data || []).filter(c => c.vinculo_tipo !== 'estoque'));
  const hoje = hojeISO();

  (compras.data || []).forEach(c => {
    // Reposição de estoque tem no `vinculo_id` o id do ITEM, não de uma OP
    // (ver Estoque.tsx). Sem esta guarda ela entrava no índice pendurada num
    // id que não é OP nenhuma — hoje só lixo, mas é o tipo de coisa que vira
    // pendência fantasma quando alguém mudar o vínculo (24/09/2026).
    if (c.vinculo_tipo === 'estoque') return;
    add(c.vinculo_id, {
      id: c.id, setor: 'Compras', titulo: c.descricao_material || c.numero_pedido || 'Pedido de compra',
      aberto: !ENCERRADOS.includes(String(c.status_compra || '')), statusBruto: c.status_compra,
      // previsão de chegada (mostrada na fila do Almoxarifado) e quando chegou (para o alerta de pendência sanada, 27/10/2026)
      ...(() => {
        const previsaoDoPedido = c.data_prevista_recebimento ? String(c.data_prevista_recebimento).slice(0, 10) : null;
        const ch = chegadaDoPedido(c, entregasDosPedidos.linhas, hoje);
        if (!ch.varias) return { previsao: previsaoDoPedido };
        if (entregasDosPedidos.erro) return { previsao: previsaoDoPedido, detalhe: 'não foi possível ler a data de cada fornecedor agora' };
        return { previsao: ch.distante || previsaoDoPedido, detalhe: frasePorFornecedor(ch.entregas, hoje) };
      })(),
      concluidoEm: c.data_recebimento_real || c.data_conclusao || null, numero: c.numero_oc || c.numero_pedido || null,
    });
  });

  return mapa;
}
