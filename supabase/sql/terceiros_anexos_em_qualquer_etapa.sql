-- Serviços de terceiros: anexar e tirar arquivo do serviço em QUALQUER etapa (pedido do usuário em 01/12/2026).
-- Até hoje os anexos só mudavam por `terceiros_atualizar`, que só aceita serviço "A definir" ou "Agendado", de quem pode mexer nele, e fora de ordem em andamento: o serviço realizado
-- (onde chega a nota fiscal do prestador, o comprovante do pagamento) ou cancelado não aceitava arquivo nenhum, e quem não pediu o serviço também não.
-- Regras da função nova (decisão minha, a confirmar com o usuário):
--   • ANEXAR: qualquer pessoa que entrou, em qualquer situação do serviço (a pessoa que entra no sistema já vê todos os serviços; anexar só acrescenta e o nome de quem anexou fica no arquivo e no histórico);
--   • TIRAR da lista: só quem pode mexer no serviço (quem pediu, a Adaptação nos tipos dela, gerentes e Admin), quem pode mexer na ordem, ou quem anexou aquele arquivo;
--   • o serviço dentro de uma ordem montada ou enviada TAMBÉM aceita (anexar não muda o andamento da ordem);
--   • o arquivo tirado da lista continua no armazenamento (nada se apaga) e o histórico do serviço diz o que entrou e o que saiu.
-- Nenhuma tabela, política, gatilho ou índice foi tocado: só uma função nova. Reverter: terceiros_anexos_em_qualquer_etapa_reverter.sql.
create or replace function public.terceiros_anexos_alterar(p_id uuid, p_anexos jsonb)
returns jsonb language plpgsql security definer set search_path to 'public', 'pg_temp' as $function$
declare
  a jsonb := public.terceiros_ator();
  s public.terceiros_servicos; t public.terceiros_tipos;
  v_novos jsonb; v_entrou text; v_saiu text; v_pode_mexer boolean; o jsonb;
begin
  if a is null then raise exception 'Só quem entrou no sistema pode anexar arquivo a um serviço.' using errcode = '42501'; end if;
  select * into s from public.terceiros_servicos where id = p_id for update;
  if not found then raise exception 'Serviço não encontrado. Atualize a tela.'; end if;
  select * into t from public.terceiros_tipos where id = s.tipo_id;
  v_pode_mexer := public.terceiros_pode_mexer(a, t.quem_marca_data, s.solicitante_id) or public.terceiros_pode_ordem(a);

  v_novos := public.terceiros_limpar_anexos(p_anexos, s.anexos, a->>'autor');
  if v_novos is not distinct from s.anexos then return to_jsonb(s); end if;   -- nada mudou: não grava nem sujeita o histórico

  -- tirar da lista: quem pode mexer, ou quem anexou aquele arquivo
  for o in select value from jsonb_array_elements(s.anexos) loop
    if not exists (select 1 from jsonb_array_elements(v_novos) e where e->>'caminho' = o->>'caminho')
       and not v_pode_mexer and coalesce(o->>'por', '') not in (coalesce(a->>'autor', '#'), coalesce(a->>'nome', '#')) then
      raise exception 'Só quem pediu o serviço, a Adaptação (nos tipos dela), os gerentes, o Admin ou quem anexou o arquivo "%" pode tirá-lo da lista.', left(coalesce(o->>'nome', ''), 60) using errcode = '42501';
    end if;
  end loop;

  select string_agg(e->>'nome', ', ') into v_entrou from jsonb_array_elements(v_novos) e
   where not exists (select 1 from jsonb_array_elements(s.anexos) x where x->>'caminho' = e->>'caminho');
  select string_agg(x->>'nome', ', ') into v_saiu from jsonb_array_elements(s.anexos) x
   where not exists (select 1 from jsonb_array_elements(v_novos) e where e->>'caminho' = x->>'caminho');

  update public.terceiros_servicos z set anexos = v_novos, atualizado_em = now(), atualizado_por = a->>'autor',
         historico = z.historico || jsonb_build_array(jsonb_build_object('em', now(), 'por', a->>'autor', 'acao', 'alterado',
           'detalhe', 'anexos' || case when v_entrou is not null then ' (entrou: ' || v_entrou || ')' else '' end || case when v_saiu is not null then ' (saiu: ' || v_saiu || ')' else '' end))
   where z.id = p_id returning * into s;
  return to_jsonb(s);
end $function$;
revoke all on function public.terceiros_anexos_alterar(uuid, jsonb) from public, anon;
grant execute on function public.terceiros_anexos_alterar(uuid, jsonb) to authenticated;
