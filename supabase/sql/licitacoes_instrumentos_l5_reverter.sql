-- Reverter a L5 (01/12/2026): devolve a rotina dos avisos (`calendario_alvos`) ao texto da L3b (um aviso de vigência por ata, dois de entrega por empenho, 15 dias antes e 15 depois)
-- e tira a tabela de configuração e as funções de ler e ajustar os dias.
-- SÓ vale enquanto NINGUÉM ajustou os dias dos avisos: se alguém mexeu (a coluna `anterior` fica preenchida), o reverter recusa e para (apagar o ajuste seria apagar escolha do usuário).
-- Quem já recebeu avisos com a chave por etapa (`contrato_vigencia:<ata>#60:...`) os vê sumirem na próxima rodada das 8h (a rotina resolve sozinha o que deixou de existir) e, no lugar,
-- recebe o aviso único da L3b; o que foi dispensado com "Já cuidei" numa etapa não volta com a chave antiga.
-- A função de avisos volta com o MESMO texto de antes (o da L3b, em licitacoes_instrumentos_l3b.sql; o md5 do corpo conferido contra o banco em 01/12/2026).
set local lock_timeout = '3s';

do $$
begin
  if exists (select 1 from public.licitacao_alertas_config where anterior is not null) then
    raise exception 'Alguém já ajustou os dias dos avisos das atas e dos contratos: reverter a L5 apagaria o ajuste. Não reverta; converse antes.';
  end if;
end $$;

create or replace function public.calendario_alvos(p_hoje date)
returns table(usuario_id uuid, usuario_nome text, fonte text, ref_id text, dia date, titulo text, detalhe text, aba_destino text, dias_atraso integer, texto_pronto text)
language sql stable security definer set search_path to 'public', 'pg_temp' as $f$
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
  union all
  select u.id, u.nome, 'contrato_vigencia'::text, i.id::text, i.vigencia_fim,
         (case i.tipo when 'ata_srp' then 'Ata ' else 'Contrato ' end) || i.numero,
         null::text, 'licitacoes'::text, (p_hoje - i.vigencia_fim),
         (case i.tipo when 'ata_srp' then 'Ata ' else 'Contrato ' end) || i.numero
         || case
              when i.vigencia_fim < p_hoje then ' venceu em ' || to_char(i.vigencia_fim, 'DD/MM/YYYY') || ' (há ' || (p_hoje - i.vigencia_fim) || case when p_hoje - i.vigencia_fim = 1 then ' dia).' else ' dias).' end
              when i.vigencia_fim = p_hoje then ' vence hoje (' || to_char(i.vigencia_fim, 'DD/MM/YYYY') || ').'
              else ' vence em ' || (i.vigencia_fim - p_hoje) || case when i.vigencia_fim - p_hoje = 1 then ' dia (' else ' dias (' end || to_char(i.vigencia_fim, 'DD/MM/YYYY') || ').'
            end
         || ' Confira a vigência: prorrogue ou encerre.'
    from public.licitacao_instrumentos i
    join public.auth_usuarios u
      on coalesce(u.ativo, false) and lower(u.email) not like '%@teste.acn.invalid'
     and (u.perfil in ('Licitações', 'Gerente de Licitações') or u.id = i.responsavel_nome_pessoa_id)
   where i.situacao = 'em_vigor' and i.vigencia_fim between p_hoje - 15 and p_hoje + 60
  union all
  select u.id, u.nome, 'contrato_entrega'::text,
         i.id::text || '#' || e.id::text || case when e.data_limite - p_hoje >= 6 then '#15' else '#5' end,
         e.data_limite,
         'Entrega do empenho ' || e.numero_ne,
         null::text, 'licitacoes'::text, (p_hoje - e.data_limite),
         (case i.tipo when 'ata_srp' then 'Ata ' else 'Contrato ' end) || i.numero || ': o empenho ' || e.numero_ne
         || case
              when e.data_limite < p_hoje then ' está com a entrega atrasada (prazo ' || to_char(e.data_limite, 'DD/MM/YYYY') || ', há ' || (p_hoje - e.data_limite) || case when p_hoje - e.data_limite = 1 then ' dia).' else ' dias).' end
              when e.data_limite = p_hoje then ' tem a entrega marcada para hoje (' || to_char(e.data_limite, 'DD/MM/YYYY') || ').'
              else ' tem a entrega marcada para daqui a ' || (e.data_limite - p_hoje) || case when e.data_limite - p_hoje = 1 then ' dia (' else ' dias (' end || to_char(e.data_limite, 'DD/MM/YYYY') || ').'
            end
         || ' Falta entregar ' || p.faltam || case when p.faltam = 1 then ' item' else ' itens' end || ': registre a entrega ou corrija a data limite.'
    from public.licitacao_empenhos e
    join public.licitacao_instrumentos i on i.id = e.instrumento_id
    cross join lateral (select public.licitacao_empenho_itens_a_entregar(e.id) as faltam) p
    join public.auth_usuarios u
      on coalesce(u.ativo, false) and lower(u.email) not like '%@teste.acn.invalid'
     and (u.perfil in ('Licitações', 'Gerente de Licitações') or u.id = i.responsavel_nome_pessoa_id)
   where e.situacao = 'ativo' and e.data_limite between p_hoje - 15 and p_hoje + 15 and p.faltam > 0
$f$;

revoke all on function public.calendario_alvos(date) from public, anon, authenticated;

drop function if exists public.licitacao_alertas_config_gravar(jsonb, timestamptz);
drop function if exists public.licitacao_alertas_config_ler();
drop function if exists public.licitacao_alertas_config_json(public.licitacao_alertas_config);
drop function if exists public.licitacao_dias_do_json(jsonb, integer, text);
drop function if exists public.licitacao_inteiro_do_json(jsonb, integer, integer, text);
drop function if exists public.licitacao_marca_do_json(jsonb, text);
drop table if exists public.licitacao_alertas_config;
drop function if exists public.licitacao_alertas_config_nao_apaga();
drop function if exists public.licitacao_dias_validos(integer[], integer);
-- a coluna de pessoa dessa tabela fica registrada em `pessoa_colunas`; sem a tabela ela não faz nada, mas dá para limpar:
delete from public.pessoa_colunas where tabela = 'licitacao_alertas_config';
