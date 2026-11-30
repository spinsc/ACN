// ─────────────────────────────────────────────────────────────────────────────
// AuditSystem — infraestrutura global de auditoria/colaboração, reutilizável
// por qualquer módulo (não recriar isso por módulo — ver plano em
// C:\Users\fisca\.claude\plans\eager-whistling-tome.md).
//
// Peças:
//   logChange()        — grava o diff de uma alteração em audit_log
//   useAuditHistory()  — histórico paginado de um registro
//   useUnreadChanges() — o que mudou desde a última vez que ESTE usuário viu
//                        este registro (watermark em entity_views + Realtime)
//   useMarkAsRead()    — marca como visto (chamar ao FECHAR a tela, nunca no mount)
//   <ChangeHighlight>  — destaque visual sutil em torno de um valor não-lido
//   <AuditHistory>     — painel de histórico formatado, pronto pra usar
//
// Modelo de segurança: mesma convenção de confiança já usada no resto do
// sistema (RLS desligado, permissão só no frontend via abas_permitidas) — o
// sistema usa auth própria (auth_usuarios + localStorage), não Supabase Auth,
// então o Postgres nunca vê "qual usuário" está por trás de uma query.
// ─────────────────────────────────────────────────────────────────────────────
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { bancoGeral as supabase } from './banco';
import type { UsuarioLogado, UsuarioParcial } from './UsuarioLogado';

// Campos técnicos que nunca fazem sentido auditar (timestamps de "atualizado
// em", geridos pelo próprio salvamento, não são "uma alteração" em si).
const CAMPOS_IGNORADOS = new Set(['atualizado_em', 'updated_at', 'criado_em', 'created_at', 'id']);

const fmtValor = (v: any) => {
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
  entityId: any;
  changeType: string; // 'CREATE' | 'UPDATE' | 'DELETE'
  oldRow?: any;
  newRow?: any;
  user: UsuarioParcial;
  formatters?: Record<string, (valorCru: any) => string>;
  metadata?: any;
  field?: string;
};

export async function logChange({ module, entityType, entityId, changeType, oldRow, newRow, user, formatters, metadata }: MudancaParaAuditar) {
  if (!entityId || !user) return;
  const userNome = user.nome || user.email || 'Sistema';
  const base = { user_id: user.id || null, user_nome: userNome, module, entity_type: entityType, entity_id: String(entityId) };

  if (changeType === 'CREATE') {
    await supabase.from('audit_log').insert([{ ...base, change_type: 'CREATE', metadata: metadata || newRow || null }]);
    return;
  }
  if (changeType === 'DELETE') {
    await supabase.from('audit_log').insert([{ ...base, change_type: 'DELETE', metadata: metadata || oldRow || null }]);
    return;
  }

  // UPDATE — um registro por campo que realmente mudou
  const linhas = [];
  const campos = new Set([...Object.keys(oldRow || {}), ...Object.keys(newRow || {})]);
  for (const campo of campos) {
    if (CAMPOS_IGNORADOS.has(campo)) continue;
    if (!Object.prototype.hasOwnProperty.call(newRow || {}, campo)) continue; // só campos que o form realmente gerencia
    const antes = oldRow ? oldRow[campo] : undefined;
    const depois = newRow[campo];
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
  if (linhas.length === 0) return;
  await supabase.from('audit_log').insert(linhas);
}

// ─────────────────────────────────────────────────────────────────────────────
// useAuditHistory — histórico paginado de um registro específico.
// ─────────────────────────────────────────────────────────────────────────────
export function useAuditHistory(entityType: any, entityId: any, { pageSize = 20 } = {}) {
  const [itens, setItens] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [temMais, setTemMais] = useState(false);
  const paginaRef = useRef(0);

  const carregar = useCallback(async (reset = false) => {
    if (!entityType || !entityId) return;
    setLoading(true);
    const pagina = reset ? 0 : paginaRef.current;
    const { data } = await supabase.from('audit_log').select('*')
      .eq('entity_type', entityType).eq('entity_id', String(entityId))
      .order('created_at', { ascending: false })
      .range(pagina * pageSize, pagina * pageSize + pageSize - 1);
    const novos = data || [];
    setItens(prev => reset ? novos : [...prev, ...novos]);
    setTemMais(novos.length === pageSize);
    paginaRef.current = pagina + 1;
    setLoading(false);
  }, [entityType, entityId, pageSize]);

  useEffect(() => { paginaRef.current = 0; carregar(true); }, [entityType, entityId]); // eslint-disable-line

  return { itens, loading, temMais, carregarMais: () => carregar(false), recarregar: () => carregar(true) };
}

// ─────────────────────────────────────────────────────────────────────────────
// useUnreadChanges — o que mudou desde a última vez que este usuário viu este
// registro. Sem watermark ainda (nunca visitou) = tudo é considerado não-lido,
// pra sinalizar "existe histórico pendente" mesmo no primeiro acesso.
// 26/11/2026 (alívio de CPU do Supabase, F0.4 do plano de migração): não escuta mais o audit_log ao vivo (a auditoria saiu do
// tempo real do banco, que era o maior gasto de CPU). Relê ao voltar para a aba do
// navegador, no máximo uma vez por minuto; nenhuma consulta periódica nova.
// ─────────────────────────────────────────────────────────────────────────────
export function useUnreadChanges(entityType: any, entityId: any, currentUser: UsuarioLogado) {
  const [naoLidos, setNaoLidos] = useState<any[]>([]); // linhas de audit_log não vistas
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
export function useUnreadMap(entityType: any, entityIds: any, currentUser: UsuarioLogado) {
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
        const row = payload.new as Record<string, any>; // o tipo do realtime é genérico; as colunas de entity_views são conhecidas
        if (!row || row.entity_type !== entityType) return;
        setNaoLidoSet(prev => { const next = new Set(prev); next.delete(String(row.entity_id)); return next; });
      })
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [entityType, currentUser?.id]);

  // Atualização otimista: chamar depois de marcarComoLido() (useMarkAsRead) pra
  // sumir com o destaque do card/linha na hora, sem esperar o Realtime/reload.
  const marcarLidoLocal = useCallback((entityId: any) => {
    setNaoLidoSet(prev => { const next = new Set(prev); next.delete(String(entityId)); return next; });
  }, []);

  return { naoLidoSet, marcarLidoLocal };
}

// ─────────────────────────────────────────────────────────────────────────────
// useMarkAsRead — expõe marcarComoLido(), pra chamar explicitamente ao SAIR da
// tela (fechar modal) — nunca automaticamente só porque os dados carregaram.
// ─────────────────────────────────────────────────────────────────────────────
export function useMarkAsRead(entityType: any, entityId: any, currentUser: UsuarioLogado) {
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
export function useFieldHighlight(entityType: any, entityId: any, currentUser: UsuarioLogado) {
  const { camposNaoLidos, naoLidos, temNaoLidos, limparLocal } = useUnreadChanges(entityType, entityId, currentUser);
  const marcarComoLidoBase = useMarkAsRead(entityType, entityId, currentUser);
  // Marca no banco E limpa o destaque local na hora — importante pra telas
  // que não desmontam ao "fechar" (ex: card que só recolhe), onde só marcar
  // no banco deixaria o destaque preso até o próximo fetch/Realtime.
  const marcarComoLido = useCallback(() => { marcarComoLidoBase(); limparLocal(); }, [marcarComoLidoBase, limparLocal]);

  const campoDestaque = useCallback((field: any) => ({
    borderRadius: 5, padding: '4px 6px', margin: '0 -6px 7px -6px',
    background: camposNaoLidos.has(field) ? '#fefce8' : 'transparent',
    border: `1px solid ${camposNaoLidos.has(field) ? '#fde047' : 'transparent'}`,
  }), [camposNaoLidos]);

  const itemNaoLido = useCallback((itemId: any) => naoLidos.some((n) => n.metadata?.ref_id === itemId), [naoLidos]);
  const itemDestaque = useCallback((itemId: any) => itemNaoLido(itemId)
    ? { background: '#fefce8', border: '1px solid #fde047' }
    : {}, [itemNaoLido]);

  return { camposNaoLidos, naoLidos, temNaoLidos, campoDestaque, itemNaoLido, itemDestaque, marcarComoLido };
}

// ─────────────────────────────────────────────────────────────────────────────
// <ChangeHighlight> — destaque sutil (sem popup) em torno de um valor que
// mudou e ainda não foi visto por este usuário.
// ─────────────────────────────────────────────────────────────────────────────
export function ChangeHighlight({ field, camposNaoLidos, children, title }: { field?: any; camposNaoLidos?: any; children?: any; title?: any }) {
  const unread = camposNaoLidos?.has?.(field);
  if (!unread) return children;
  return (
    <span title={title || 'Alterado — ainda não visualizado'} style={{
      background: '#fef9c3', borderLeft: '2px solid #eab308', borderRadius: 3,
      padding: '1px 4px', boxDecorationBreak: 'clone', WebkitBoxDecorationBreak: 'clone',
    }}>
      {children}
    </span>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// <AuditHistory> — painel de histórico formatado, paginado.
// fieldLabels (opcional): { campo: 'Rótulo amigável' } — sem isso usa o nome
// bruto da coluna.
// ─────────────────────────────────────────────────────────────────────────────
export function AuditHistory({ entityType, entityId, fieldLabels = {} }: { entityType?: any; entityId?: any; fieldLabels?: any }) {
  const { itens, loading, temMais, carregarMais } = useAuditHistory(entityType, entityId);
  const fmtDt = (d: any) => d ? new Date(d).toLocaleString('pt-BR') : '—';

  if (itens.length === 0 && !loading) {
    return <div style={{ fontSize: 10, color: '#94a3b8', padding: '8px 0' }}>Nenhuma alteração registrada ainda.</div>;
  }
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      {itens.map(item => (
        <div key={item.id} style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 5, padding: '7px 10px', fontSize: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748b', fontSize: 9, marginBottom: 3 }}>
            <span>{fmtDt(item.created_at)}</span>
            <span style={{ fontWeight: 700 }}>{item.user_nome}</span>
          </div>
          {item.change_type === 'CREATE' && <div style={{ color: '#16a34a', fontWeight: 600 }}>✚ Registro criado</div>}
          {item.change_type === 'DELETE' && <div style={{ color: '#dc2626', fontWeight: 600 }}>🗑 Registro excluído</div>}
          {item.change_type === 'UPDATE' && (
            <div>
              <strong>{fieldLabels[item.field_name] || item.field_name}</strong>
              <div style={{ color: '#475569', marginTop: 2 }}>
                <span style={{ textDecoration: 'line-through', color: '#94a3b8' }}>{item.old_value || '—'}</span>
                {' → '}
                <span style={{ fontWeight: 600 }}>{item.new_value || '—'}</span>
              </div>
            </div>
          )}
        </div>
      ))}
      {temMais && (
        <button onClick={carregarMais} disabled={loading}
          style={{ background: '#f1f5f9', border: '1px solid #d1d5db', borderRadius: 4, padding: '5px', fontSize: 9, color: '#64748b', cursor: 'pointer' }}>
          {loading ? 'Carregando...' : 'Ver mais'}
        </button>
      )}
    </div>
  );
}
