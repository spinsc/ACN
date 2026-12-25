// ─────────────────────────────────────────────────────────────────────────────
// AuditSystem — infraestrutura global de auditoria/colaboração, reutilizável
// por qualquer módulo (não recriar isso por módulo — ver plano em
// C:\Users\fisca\.claude\plans\eager-whistling-tome.md).
//
// Peças:
//   logChange()        — grava o diff de uma alteração em audit_log
//   useUnreadChanges() — o que mudou desde a última vez que ESTE usuário viu
//                        este registro (watermark em entity_views + Realtime)
//   useMarkAsRead()    — marca como visto (chamar ao FECHAR a tela, nunca no mount)
//   useUnreadMap()     — o mesmo, em lote, para listas e quadros
//   useFieldHighlight()— pacote pronto para telas de detalhe (destaque de campo e de item)
// (30/11/2026, 12e98: saíram <ChangeHighlight>, <AuditHistory> e useAuditHistory, que nenhuma tela chamava.)
//
// Modelo de segurança: mesma convenção de confiança já usada no resto do
// sistema (RLS desligado, permissão só no frontend via abas_permitidas) — o
// sistema usa auth própria (auth_usuarios + localStorage), não Supabase Auth,
// então o Postgres nunca vê "qual usuário" está por trás de uma query.
// ─────────────────────────────────────────────────────────────────────────────
import { useState, useEffect, useCallback } from 'react';
import { bancoGeral as supabase } from './banco';
import { mostrarAviso } from './Feedback';
import type { UsuarioLogado, UsuarioParcial } from './UsuarioLogado';
import type { Livre } from './LivreTipos';

// Campos técnicos que nunca fazem sentido auditar (timestamps de "atualizado
// em", geridos pelo próprio salvamento, não são "uma alteração" em si).
const CAMPOS_IGNORADOS = new Set(['atualizado_em', 'updated_at', 'criado_em', 'created_at', 'id']);

const fmtValor = (v: unknown) => {
  if (v === null || v === undefined || v === '') return '—';
  if (typeof v === 'boolean') return v ? 'Sim' : 'Não';
  if (v instanceof Date) return v.toLocaleString('pt-BR');
  if (typeof v === 'object') return JSON.stringify(v);
  return String(v);
};

// ─────────────────────────────────────────────────────────────────────────────
// logChange — grava em audit_log o diff entre oldRow/newRow.
// changeType: 'CREATE' | 'UPDATE' | 'DELETE'.
// formatters (opcional): { campo: (valorCru) => 'texto legível' } — usar
// sempre que o valor bruto (ex: um uuid de estagio_id) não for legível por si
// só; o histórico grava o texto já resolvido, não o valor bruto.
// metadata (opcional): objeto livre extra (ex: snapshot completo em CREATE).
// ─────────────────────────────────────────────────────────────────────────────
// Nome de canal único por instância: com o mesmo nome, duas telas (ou dois detalhes
// da mesma OP) abertas juntas recebiam o MESMO canal já assinado, e o
// supabase-js derrubava a página ("cannot add postgres_changes ... after subscribe()").
let contadorCanal = 0;
const idCanal = () => `${Date.now().toString(36)}${(++contadorCanal).toString(36)}`;

// Tipo da chamada de logChange (decisão de 09/11/2026). Sem ele o TypeScript deduz a forma pela
// própria desestruturação e trata os 9 campos como OBRIGATÓRIOS: os arquivos .ts que ele confere
// (os que não têm @ts-nocheck) tinham de mandar `formatters` e `metadata` sem precisar deles, e o
// `npm run typecheck` falhava com 8 erros. Aqui só é obrigatório o que a função exige para gravar:
// de onde vem a mudança (module, entityType, entityId), o tipo dela e quem a fez — sem `user` a
// função NÃO grava nada, então esquecer dele não pode passar calado. oldRow e newRow são opcionais
// porque CREATE só traz o novo e DELETE só o antigo. `changeType` fica string de propósito: algumas
// chamadas mandam 'INSERT', que a função não conhece e trata como UPDATE (uma linha por campo);
// apertar o tipo agora mudaria o que essas telas gravam no histórico, e esta correção não é isso.
// `field` é aceito porque algumas chamadas das Viagens o mandam, mas a função NÃO o usa: o campo
// de cada linha sai da comparação entre oldRow e newRow.
export type MudancaParaAuditar = {
  module: string;
  entityType: string;
  entityId: unknown;
  changeType: string; // 'CREATE' | 'UPDATE' | 'DELETE'
  oldRow?: Livre | null;
  newRow?: Livre | null;
  user: UsuarioParcial;
  formatters?: Record<string, (valorCru: string) => string>;
  metadata?: unknown;
  field?: string;
};

// Devolve `true` se o histórico foi gravado (ou se não havia nada a gravar) e `false` se o banco recusou: antes o erro do banco era jogado fora e
// a alteração ficava SEM histórico sem ninguém saber (30/11/2026, 12e98). 24/12/2026: a pessoa também fica sabendo, por um aviso só, daqui mesmo (`avisarHistoricoNaoGravado`):
// nenhuma das chamadas precisa olhar o retorno.
export async function logChange({ module, entityType, entityId, changeType, oldRow, newRow, user, formatters, metadata }: MudancaParaAuditar): Promise<boolean> {
  if (!entityId || !user) return true;   // sem registro ou sem autor não há o que gravar (como sempre foi)
  const userNome = user.nome || user.email || 'Sistema';
  const base = { user_id: user.id || null, user_nome: userNome, module, entity_type: entityType, entity_id: String(entityId) };

  if (changeType === 'CREATE') {
    return gravarHistorico([{ ...base, change_type: 'CREATE', metadata: metadata || newRow || null }]);
  }
  if (changeType === 'DELETE') {
    return gravarHistorico([{ ...base, change_type: 'DELETE', metadata: metadata || oldRow || null }]);
  }

  // UPDATE — um registro por campo que realmente mudou
  const linhas = [];
  const campos = new Set([...Object.keys(oldRow || {}), ...Object.keys(newRow || {})]);
  for (const campo of campos) {
    if (CAMPOS_IGNORADOS.has(campo)) continue;
    if (!Object.prototype.hasOwnProperty.call(newRow || {}, campo)) continue; // só campos que o form realmente gerencia
    const antes = oldRow ? oldRow[campo] : undefined;
    const depois = newRow![campo];
    const antesNorm = antes === undefined ? null : antes;
    const depoisNorm = depois === undefined ? null : depois;
    if (JSON.stringify(antesNorm) === JSON.stringify(depoisNorm)) continue;
    const format = formatters?.[campo];
    linhas.push({
      ...base, change_type: 'UPDATE', field_name: campo,
      old_value: format ? format(antesNorm) : fmtValor(antesNorm),
      new_value: format ? format(depoisNorm) : fmtValor(depoisNorm),
      metadata: metadata || null,
    });
  }
  if (linhas.length === 0) return true;
  return gravarHistorico(linhas);
}

/** Várias trocas de um campo numa gravação só (a passagem de cards e OPs muda dezenas de registros de uma vez). */
export async function logTrocasEmLote(trocas: readonly { module: string; entityType: string; entityId: string; campo: string; antes: string; depois: string }[], user: UsuarioParcial): Promise<boolean> {
  if (!user || !trocas.length) return true;
  const userNome = user.nome || user.email || 'Sistema';
  return gravarHistorico(trocas.map(t => ({ user_id: user.id || null, user_nome: userNome, module: t.module, entity_type: t.entityType, entity_id: t.entityId, change_type: 'UPDATE', field_name: t.campo, old_value: t.antes, new_value: t.depois })));
}

// grava as linhas em audit_log; recusa do banco vira `false` + aviso no console, nunca erro lançado (quem chama não pode ser derrubado por isso)
// a linha de audit_log como o banco a aceita (os campos de pessoa e de valor são opcionais: CREATE e DELETE só trazem o tipo e os metadados)
type LinhaDeHistorico = { user_id: string | null; user_nome: string; module: string; entity_type: string; entity_id: string; change_type: string; field_name?: string; old_value?: string; new_value?: string; metadata?: unknown };   // metadata é livre, como a coluna
async function gravarHistorico(linhas: LinhaDeHistorico[]): Promise<boolean> {
  const { error } = await supabase.from('audit_log').insert(linhas);
  if (error) { console.error('Histórico de alterações NÃO gravado:', error.message); avisarHistoricoNaoGravado(); return false; }
  return true;
}

// 24/12/2026 (encerramento do plano de UX): o aviso sai UMA vez por minuto, porque uma ação em lote grava dezenas de históricos seguidos. Âmbar e não vermelho: a alteração em si foi gravada,
// e um aviso vermelho faria a pessoa achar que não salvou e repetir. No "Salvar e fechar" do clique fora a janela pode ficar aberta com este aviso; ele já diz que não é preciso salvar de novo.
let avisouHistoricoEm = 0;
function avisarHistoricoNaoGravado(): void {
  if (Date.now() - avisouHistoricoEm < 60000) return;
  avisouHistoricoEm = Date.now();
  mostrarAviso('A alteração foi salva, mas o registro dela no histórico não. Não precisa salvar de novo. Se este aviso continuar aparecendo, avise a TI.', 'atencao');
}

// ─────────────────────────────────────────────────────────────────────────────
// useUnreadChanges — o que mudou desde a última vez que este usuário viu este
// registro. Sem watermark ainda (nunca visitou) = tudo é considerado não-lido,
// pra sinalizar "existe histórico pendente" mesmo no primeiro acesso.
// 26/11/2026 (alívio de CPU do Supabase, F0.4 do plano de migração): não escuta mais o audit_log ao vivo (a auditoria saiu do
// tempo real do banco, que era o maior gasto de CPU). Relê ao voltar para a aba do
// navegador, no máximo uma vez por minuto; nenhuma consulta periódica nova.
// ─────────────────────────────────────────────────────────────────────────────
export function useUnreadChanges(entityType: string, entityId: unknown, currentUser: UsuarioLogado) {
  const [naoLidos, setNaoLidos] = useState<Livre[]>([]); // linhas de audit_log não vistas
  const [loading, setLoading] = useState(true);

  const buscar = useCallback(async () => {
    if (!entityType || !entityId || !currentUser?.id) { setLoading(false); return; }
    setLoading(true);
    const { data: watermark } = await supabase.from('entity_views').select('last_seen_at')
      .eq('user_id', currentUser.id).eq('entity_type', entityType).eq('entity_id', String(entityId)).maybeSingle();
    let q = supabase.from('audit_log').select('*')
      .eq('entity_type', entityType).eq('entity_id', String(entityId))
      .neq('user_id', currentUser.id)
      .order('created_at', { ascending: false });
    if (watermark?.last_seen_at) q = q.gt('created_at', watermark.last_seen_at);
    const { data } = await q;
    setNaoLidos(data || []);
    setLoading(false);
  }, [entityType, entityId, currentUser?.id]);

  useEffect(() => { buscar(); }, [buscar]);

  useEffect(() => {
    if (!entityType || !entityId) return;
    let ultima = Date.now();
    const aoVoltar = () => {
      if (document.visibilityState !== 'visible' || Date.now() - ultima < 60000) return;
      ultima = Date.now();
      buscar();
    };
    document.addEventListener('visibilitychange', aoVoltar);
    return () => document.removeEventListener('visibilitychange', aoVoltar);
  }, [entityType, entityId, buscar]);

  const camposNaoLidos = new Set(naoLidos.filter(n => n.change_type === 'UPDATE').map(n => n.field_name));
  // Limpeza otimista local — necessária pra qualquer tela que NÃO desmonta ao
  // marcar como lido (ex: card expansível que só recolhe, ao contrário de um
  // modal que fecha). Nos casos que desmontam (CRM/Licitações/RH) isso não
  // muda nada visualmente, já que o componente some de qualquer forma.
  const limparLocal = useCallback(() => setNaoLidos([]), []);
  return { naoLidos, camposNaoLidos, temNaoLidos: naoLidos.length > 0, loading, recarregar: buscar, limparLocal };
}

// ─────────────────────────────────────────────────────────────────────────────
// useUnreadMap — versão em lote de useUnreadChanges, pra listas/quadros
// (Kanban, tabelas) onde N cards precisam saber se têm pendência sem fazer N
// consultas — 1 chamada ao banco, independente de quantos itens existem.
// Retorna um Set<entityId> com os registros que têm alteração não vista pelo
// usuário atual. 26/11/2026 (alívio de CPU do Supabase, F0.4 do plano de migração): não escuta mais o audit_log ao vivo; recalcula
// quando a lista muda ou quando a pessoa volta para a aba (no máximo uma vez por minuto).
// ─────────────────────────────────────────────────────────────────────────────
export function useUnreadMap(entityType: string, entityIds: Livre, currentUser: UsuarioLogado) {
  const [naoLidoSet, setNaoLidoSet] = useState(() => new Set());
  const [releitura, setReleitura] = useState(0);
  const idsKey = (entityIds || []).filter(Boolean).map(String).sort().join(',');

  useEffect(() => {
    let cancelado = false;
    (async () => {
      if (!entityType || !currentUser?.id || !idsKey) { setNaoLidoSet(new Set()); return; }
      const ids = idsKey.split(',');
      // A conta é feita NO BANCO (Etapa 5.6 do PLANO_UX_FLUXO_TRABALHO.md, 29/09/2026).
      // Antes o navegador lia todas as linhas de audit_log das entidades da lista e decidia
      // aqui — mas o servidor devolve no máximo 1.000 linhas, e a auditoria já tinha 2.762 de
      // licitações e 1.582 de OPs: o corte escondia 33% dos "não vistos" nas licitações e
      // 25% nas OPs, para quase todos os usuários. A função devolve só os ids, na mesma regra.
      const { data: naoLidos, error: erroFuncao } = await supabase.rpc('entidades_com_alteracao_nao_vista',
        { p_tipo: entityType, p_ids: ids, p_user: currentUser.id });
      if (!erroFuncao && Array.isArray(naoLidos)) {
        if (!cancelado) setNaoLidoSet(new Set(naoLidos.map(String)));
        return;
      }
      // Reserva: se a função falhar, cai no caminho antigo (que pode cortar em 1.000, mas
      // é melhor que perder todos os destaques). O erro fica no console, sem silêncio.
      console.error('Destaque de não lido: a função do banco falhou, usando o caminho antigo:', erroFuncao?.message);
      const { data: watermarks } = await supabase.from('entity_views').select('entity_id,last_seen_at')
        .eq('user_id', currentUser.id).eq('entity_type', entityType).in('entity_id', ids);
      const watermarkMap = new Map((watermarks || []).map(w => [w.entity_id, w.last_seen_at]));
      const { data: mudancas } = await supabase.from('audit_log').select('entity_id,created_at')
        .eq('entity_type', entityType).in('entity_id', ids).neq('user_id', currentUser.id)
        .order('created_at', { ascending: false });
      const resultado = new Set();
      for (const m of mudancas || []) {
        if (resultado.has(m.entity_id)) continue;
        const marca = watermarkMap.get(m.entity_id);
        if (!marca || m.created_at > marca) resultado.add(m.entity_id);
      }
      if (!cancelado) setNaoLidoSet(resultado);
    })();
    return () => { cancelado = true; };
  }, [entityType, idsKey, currentUser?.id, releitura]);

  useEffect(() => {
    if (!entityType || !currentUser?.id) return;
    let ultima = Date.now();
    const aoVoltar = () => {
      if (document.visibilityState !== 'visible' || Date.now() - ultima < 60000) return;
      ultima = Date.now();
      setReleitura(n => n + 1);
    };
    document.addEventListener('visibilitychange', aoVoltar);
    return () => document.removeEventListener('visibilitychange', aoVoltar);
  }, [entityType, currentUser?.id]);

  // Some com o destaque assim que ESTE usuário marca como lido em QUALQUER
  // tela (o modal de detalhe genérico, outra aba, outro componente) — sem
  // isso, uma lista/quadro só percebia via reload (marcarComoLido grava em
  // entity_views, mas esse Set em memória não sabia disso sozinho).
  useEffect(() => {
    if (!entityType || !currentUser?.id) return;
    const ch = supabase.channel(`views-map-${entityType}-${currentUser.id}-${idCanal()}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'entity_views', filter: `user_id=eq.${currentUser.id}` }, (payload) => {
        const row = payload.new as Record<string, unknown>; // o tipo do realtime é genérico; as colunas de entity_views são conhecidas
        if (!row || row.entity_type !== entityType) return;
        setNaoLidoSet(prev => { const next = new Set(prev); next.delete(String(row.entity_id)); return next; });
      })
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [entityType, currentUser?.id]);

  // Atualização otimista: chamar depois de marcarComoLido() (useMarkAsRead) pra
  // sumir com o destaque do card/linha na hora, sem esperar o Realtime/reload.
  const marcarLidoLocal = useCallback((entityId: unknown) => {
    setNaoLidoSet(prev => { const next = new Set(prev); next.delete(String(entityId)); return next; });
  }, []);

  return { naoLidoSet, marcarLidoLocal };
}

// ─────────────────────────────────────────────────────────────────────────────
// useMarkAsRead — expõe marcarComoLido(), pra chamar explicitamente ao SAIR da
// tela (fechar modal) — nunca automaticamente só porque os dados carregaram.
// ─────────────────────────────────────────────────────────────────────────────
export function useMarkAsRead(entityType: string, entityId: unknown, currentUser: UsuarioLogado) {
  const marcarComoLido = useCallback(async () => {
    if (!entityType || !entityId || !currentUser?.id) return;
    await supabase.from('entity_views').upsert({
      user_id: currentUser.id, entity_type: entityType, entity_id: String(entityId), last_seen_at: new Date().toISOString(),
    }, { onConflict: 'user_id,entity_type,entity_id' });
  }, [entityType, entityId, currentUser?.id]);
  return marcarComoLido;
}

// ─────────────────────────────────────────────────────────────────────────────
// useFieldHighlight — pacote pronto pra qualquer tela de detalhe/edição:
// junta useUnreadChanges + useMarkAsRead + os dois helpers de estilo já usados
// no CRM (campoDestaque pra caixas de campo de formulário, itemNaoLido pra
// itens de lista tipo comentário/documento). Reduz a instrumentação de um
// novo módulo a ~3 linhas — ver CrmTab.tsx pra um exemplo completo de uso
// (campos de formulário, itens de lista, aba com 🟡, fechar marca como lido).
//
// Uso típico:
//   const { camposNaoLidos, campoDestaque, itemNaoLido, marcarComoLido } =
//     useFieldHighlight('pcp_pedidos_compra', pedido?.id, currentUser);
//   <div style={campoDestaque('fornecedor')}>...</div>
//   <div style={itemNaoLido(item.id) ? {background:'#fefce8', border:'1px solid #fde047'} : {}}>...</div>
//   const fechar = () => { marcarComoLido(); setModal(null); };
// ─────────────────────────────────────────────────────────────────────────────
export function useFieldHighlight(entityType: string, entityId: unknown, currentUser: UsuarioLogado) {
  const { camposNaoLidos, naoLidos, temNaoLidos, limparLocal } = useUnreadChanges(entityType, entityId, currentUser);
  const marcarComoLidoBase = useMarkAsRead(entityType, entityId, currentUser);
  // Marca no banco E limpa o destaque local na hora — importante pra telas
  // que não desmontam ao "fechar" (ex: card que só recolhe), onde só marcar
  // no banco deixaria o destaque preso até o próximo fetch/Realtime.
  const marcarComoLido = useCallback(() => { marcarComoLidoBase(); limparLocal(); }, [marcarComoLidoBase, limparLocal]);

  const campoDestaque = useCallback((field: unknown) => ({
    borderRadius: 5, padding: '4px 6px', margin: '0 -6px 7px -6px',
    background: camposNaoLidos.has(field) ? '#fefce8' : 'transparent',
    border: `1px solid ${camposNaoLidos.has(field) ? '#fde047' : 'transparent'}`,
  }), [camposNaoLidos]);

  const itemNaoLido = useCallback((itemId: unknown) => naoLidos.some((n) => n.metadata?.ref_id === itemId), [naoLidos]);
  const itemDestaque = useCallback((itemId: unknown) => itemNaoLido(itemId)
    ? { background: '#fefce8', border: '1px solid #fde047' }
    : {}, [itemNaoLido]);

  return { camposNaoLidos, naoLidos, temNaoLidos, campoDestaque, itemNaoLido, itemDestaque, marcarComoLido };
}
