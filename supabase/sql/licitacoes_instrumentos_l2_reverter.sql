-- Desfaz licitacoes_instrumentos_l2.sql (30/11/2026): devolve o Calendário integrado ao que era e apaga o instrumento.
-- ATENÇÃO: o último passo APAGA as atas e contratos cadastrados e o histórico deles (e os valores globais). Só rode depois de guardar uma cópia, se alguém já cadastrou de verdade.
-- A regra 5 do projeto (nunca apagar dado do usuário) vale: peça o OK antes.
set local lock_timeout = '3s';

-- 1) o Calendário como era (o corpo exato de antes da L2)
create or replace function public.calendario_eventos_base(p_inicio date, p_fim date)
returns table(fonte text, ref_id text, dia date, hora time without time zone, titulo text, detalhe text, responsavel text, emails text[], nomes text[], perfis text[], aba_destino text, concluido boolean, alerta boolean, extra jsonb)
language sql stable security definer set search_path to 'public', 'pg_temp' as $function$
  select * from public.calendario_eventos_base_1(p_inicio, p_fim)
  union all
  select * from public.calendario_eventos_mais(p_inicio, p_fim)
  union all
  select * from public.calendario_eventos_terceiros(p_inicio, p_fim)
  union all
  select * from public.calendario_eventos_ponto(p_inicio, p_fim)
$function$;

create or replace function public.calendario_alvos(p_hoje date)
returns table(usuario_id uuid, usuario_nome text, fonte text, ref_id text, dia date, titulo text, detalhe text, aba_destino text, dias_atraso integer, texto_pronto text)
language sql stable security definer set search_path to 'public', 'pg_temp' as $function$
  with x as (
    select u.id as uid, u.nome as unome, b.fonte, b.ref_id, b.dia, b.titulo, b.detalhe,
           case b.fonte
             when 'crm_retorno' then 'crm' when 'crm_limite' then 'crm' when 'op_entrega' then 'crm' when 'telecom_retorno' then 'telecom'
             when 'licitacao' then 'licitacoes' when 'demanda_avulsa' then 'ajustes' when 'demanda_etapa' then 'ajustes' when 'sac_prazo' then 'sac' when 'sac_chegada_veiculo' then 'sac'
             when 'desenvolvimento_etapa' then 'engenharia'
             when 'op_chegada_veiculo' then 'almoxarifado'
             when 'vistoria_retorno' then 'vistorias' when 'compra_entrega' then 'compras' when 'tarefa_financeiro' then 'financeiro' when 'agendamento' then 'producao'
             when 'terceiro_servico' then 'terceiros' when 'ponto_dia' then 'rh'
             else 'calendario' end as aba,
           (p_hoje - b.dia) as atraso,
           array_position(array['esclarecimentos', 'proposta', 'analise', 'disputa'], split_part(b.ref_id, '#', 2)) as ordem
      from public.calendario_eventos_base(p_hoje - 15, p_hoje) b
      join public.auth_usuarios u
        on coalesce(u.ativo, false) and lower(u.email) not like '%@teste.acn.invalid'
       and (lower(trim(u.email)) = any (b.emails) or lower(trim(u.nome)) = any (b.nomes) or u.perfil = any (b.perfis))
     where b.alerta and not b.concluido
  )
  select x.uid, x.unome, x.fonte, x.ref_id, x.dia, x.titulo, x.detalhe, x.aba, x.atraso, null::text
    from x where x.fonte <> 'licitacao'
  union all
  select x.uid, x.unome, 'licitacao', split_part(x.ref_id, '#', 1), max(x.dia),
         max(substr(x.titulo, strpos(x.titulo, ' — ') + 3)),
         null::text, 'licitacoes', (p_hoje - max(x.dia)),
         'Licitação ' || max(substr(x.titulo, strpos(x.titulo, ' — ') + 3))
         || case
              when count(*) filter (where x.dia < p_hoje) > 0 then
                ' em andamento com a data vencida ('
                || string_agg(lower(split_part(x.titulo, ' — ', 1)) || ' ' || to_char(x.dia, 'DD/MM'), ', ' order by x.dia, x.ordem) filter (where x.dia < p_hoje)
                || '). Manter atualizada.'
                || coalesce(' Hoje: ' || string_agg(lower(split_part(x.titulo, ' — ', 1)), ', ' order by x.ordem) filter (where x.dia = p_hoje) || '.', '')
              else
                ' tem data hoje: ' || string_agg(lower(split_part(x.titulo, ' — ', 1)), ', ' order by x.ordem) || '.'
            end
    from x where x.fonte = 'licitacao'
   group by x.uid, x.unome, split_part(x.ref_id, '#', 1)
$function$;

-- 2) o que é só da L2
drop function if exists public.calendario_eventos_contratos(date, date);
drop function if exists public.licitacao_instrumento_gravar(uuid, jsonb, timestamptz);
drop function if exists public.pessoa_trg_licitacao_instrumentos();
delete from public.pessoa_colunas where tabela = 'licitacao_instrumentos';
-- as avisos de vigência que a rotina já tenha posto no painel Avisos se resolvem sozinhos na próxima rodada de `calendario_avisar` (a chave deixa de existir)
drop table if exists public.licitacao_instrumentos_valores;
drop table if exists public.licitacao_instrumentos;
