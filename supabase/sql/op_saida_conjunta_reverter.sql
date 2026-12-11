-- Desfaz a saída conjunta de OPs de envio (op_saida_conjunta.sql, 11/12/2026).
-- Só rode ANTES de haver grupo em uso: as OPs ligadas a um grupo perdem a ligação e um frete "Pronto para Sair" fica sem caminho
-- (confira antes: select count(*) from public.op_saidas_conjuntas; select count(*) from public.pcp_fretes where status = 'Pronto para Sair').
-- A função de pausa volta a ser a de antes (sem "Pronto para Sair" e sem a OP embalada esperando o grupo).

drop trigger if exists oples_segurar_saida_conjunta on public.oples;
drop trigger if exists frete_segurar_saida_conjunta on public.pcp_fretes;
drop trigger if exists remessa_segurar_saida_conjunta on public.op_remessas;

drop function if exists public.op_saida_conjunta_registrar(uuid);
drop function if exists public.op_saida_conjunta_embalada(uuid);
drop function if exists public.op_saida_conjunta_desfazer(uuid, text);
drop function if exists public.op_saida_conjunta_tirar(uuid, uuid, text);
drop function if exists public.op_saida_conjunta_incluir(uuid, uuid[]);
drop function if exists public.op_saida_conjunta_criar(uuid[], text);
drop function if exists public.op_saida_conjunta_candidatas();
drop function if exists public.op_saidas_conjuntas_ler(uuid[], uuid);
drop function if exists public.op_saida_conjunta_soltar(public.oples, text, text, text);
drop function if exists public.op_saida_conjunta_registrar_na_op(public.oples, text, text, text);
drop function if exists public.oples_segurar_saida_conjunta();
drop function if exists public.frete_segurar_saida_conjunta();
drop function if exists public.remessa_segurar_saida_conjunta();
drop function if exists public.op_saida_conjunta_destino(public.oples);
drop function if exists public.op_saida_conjunta_estado(public.oples);
drop function if exists public.op_saida_conjunta_motivo(public.oples);
drop function if exists public.op_saida_conjunta_fluxo(public.oples);
drop function if exists public.op_saida_conjunta_autor();
drop function if exists public.op_saida_conjunta_pode_registrar();
drop function if exists public.op_saida_conjunta_pode_pedir();

create or replace function public.op_motivo_nao_pausa(p_op public.oples)
 returns text language sql stable security definer set search_path to 'public', 'pg_temp' as $function$
  select case
    when p_op.excluida_em is not null then 'a OP foi excluída'
    when p_op.pausa_comercial_em is not null then 'a OP já está pausada'
    when p_op.data_inicio_producao is not null
      or exists (select 1 from jsonb_each(coalesce(p_op.partes_adaptacao -> 'instalacao', '{}'::jsonb)) x where x.value ->> 'data_inicio_producao' is not null)
      then 'a Adaptação já iniciou o serviço'
    when coalesce(p_op.status_geral, '') not in ('Em Espera Engenharia', 'Em Analise Engenharia', 'Devolvida para Engenharia', 'Em Espera PCP', 'Devolvida PCP', 'Devolvida Comercial',
           'Aguardando Servico de Terceiro', 'Aguardando Almox', 'Kit OK - Aguardando PCP', 'Aguardando Inicio Producao', 'Aguardando Agendamento Manutenção', 'Manutenção Agendada',
           'Aguardando Embalagem', 'Aguardando Cotacao Frete')
      then 'a OP já passou do ponto em que se pausa (' || coalesce(p_op.status_geral, 'sem etapa') || ')'
    when exists (select 1 from public.pcp_fretes f where f.vinculo_id = p_op.id and f.vinculo_tipo in ('op_os', 'opl') and f.status in ('Aguardando Aprovação', 'Em Trânsito', 'Entregue'))
      then 'o frete já foi cotado'
  end;
$function$;

-- as colunas de pessoa do grupo saem com a tabela; o registro delas também
delete from public.pessoa_colunas where tabela = 'op_saidas_conjuntas';
drop function if exists public.pessoa_trg_op_saidas_conjuntas() cascade;

drop index if exists public.oples_saida_conjunta_idx;
alter table public.oples drop column if exists saida_conjunta_pronta_em;
alter table public.oples drop column if exists saida_conjunta_id;
drop table if exists public.op_saidas_conjuntas;
drop sequence if exists public.op_saida_conjunta_seq;
