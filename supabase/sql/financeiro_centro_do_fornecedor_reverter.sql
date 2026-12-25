-- Desfaz financeiro_centro_do_fornecedor.sql. As marcas ficam guardadas na tabela; o centro sai das contas de nota e o painel volta a somar só as contas sem nota.
update public.financeiro_titulos set rateio = null where origem in ('nota_parcela', 'nota_sem_parcela', 'nota_dividida') and rateio is not null;
drop trigger if exists financeiro_titulos_centro_do_fornecedor on public.financeiro_titulos;
drop function if exists public.financeiro_titulos_centro_do_fornecedor();
drop function if exists public.financeiro_centro_do_fornecedor_gravar(jsonb);
drop function if exists public.financeiro_fornecedores_das_notas();
drop function if exists public.financeiro_rateio_do_fornecedor(text);

create or replace function public.centro_custo_contas_a_pagar()
returns jsonb language plpgsql stable security definer set search_path to 'public', 'pg_temp'
as $$
declare v_valores boolean := (select public.pode_ver_valores());
begin
  if not (select public.tem_alguma_aba(array['financeiro', 'relatorios', 'compras'])) then
    raise exception 'Sem permissão para ver os centros de custo.' using errcode = 'CP001';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object('titulo_id', t.id, 'numero', t.numero, 'descricao', t.descricao, 'credor', t.credor_nome, 'empresa', t.empresa,
             'centro_custo_id', pt.centro_custo_id, 'percentual', pt.percentual, 'competencia', t.competencia, 'vencimento', t.vencimento,
             'valor', case when v_valores then pt.valor end, 'valor_a_confirmar', t.valor_a_confirmar, 'origem', t.origem, 'categoria_id', t.categoria_id) order by t.vencimento, t.numero)
      from public.financeiro_titulos t
     cross join lateral public.financeiro_rateio_partes(t.rateio, t.valor) pt
     where t.origem in ('avulso', 'conta_fixa') and t.situacao = 'aberto'), '[]'::jsonb);
end;
$$;

-- o aviso de saldo volta a contar só as contas sem nota em aberto
do $remendo$
declare v_def text := pg_get_functiondef('public.centro_aviso_saldo(uuid,integer,integer)'::regprocedure);
begin
  if position('compras_entregas_notas' in v_def) = 0 then return; end if;
  v_def := replace(v_def, 'select extract(month from coalesce(t.competencia, t.emissao_dia, t.vencimento))::int, 0, pt.valor', 'select extract(month from t.competencia)::int, 0, pt.valor');
  v_def := replace(v_def, 'cross join lateral public.financeiro_rateio_partes(t.rateio, case when t.situacao = ''pago'' then coalesce(t.valor_pago, t.valor) else t.valor end) pt', 'cross join lateral public.financeiro_rateio_partes(t.rateio, t.valor) pt');
  v_def := regexp_replace(v_def, 'where \(\(t\.origem in \(''avulso'', ''conta_fixa''\) and t\.situacao = ''aberto''\).*?l\.desligada_em is null\)\)\)', 'where t.origem in (''avulso'', ''conta_fixa'') and t.situacao = ''aberto''', 'n');
  v_def := replace(v_def, 'and extract(year from coalesce(t.competencia, t.emissao_dia, t.vencimento)) = v_ano', 'and extract(year from t.competencia) = v_ano');
  execute v_def;
end $remendo$;
