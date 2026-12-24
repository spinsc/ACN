-- Desfaz financeiro_titulos_nfse.sql. Só antes de o Financeiro usar: recusa se já houver título de nota de serviço ou decisão tomada na fila.
do $guarda$
begin
  if exists (select 1 from public.financeiro_titulos where origem = 'nfse')
     or exists (select 1 from public.financeiro_notas_servico where situacao <> 'segurada') then
    raise exception 'Já há título de nota de serviço ou decisão na fila: não se desfaz sem perder registro.';
  end if;
end $guarda$;

drop trigger if exists financeiro_titulos_servico on public.fiscal_servicos;
drop trigger if exists financeiro_titulos_servico_valor on public.fiscal_servicos_valores;
drop trigger if exists financeiro_nfse_conta_cancelada on public.financeiro_titulos;

do $mig$
declare r record; v_def text;
begin
  for r in
    select * from (values
      ('public.financeiro_titulos_ler(uuid[])',
        $a$end,
        'servico', (select jsonb_build_object('chave', sv.chave, 'numero', sv.numero, 'emissao_dia', sv.emissao_dia, 'municipio', sv.prestador_municipio, 'cancelada', sv.cancelada,
                   'so_pdf', sv.so_pdf, 'valor_servico', vv.valor_servico, 'desconto', vv.desconto, 'total_retencoes', vv.total_retencoes, 'ret_iss', vv.ret_iss, 'ret_irrf', vv.ret_irrf,
                   'ret_inss', vv.ret_inss, 'ret_sociais', vv.ret_sociais, 'valor_liquido', vv.valor_liquido, 'descricao', case when p_ids is null then null else vv.descricao end)
            from public.fiscal_servicos sv left join public.fiscal_servicos_valores vv on vv.chave = sv.chave
           where sv.chave = case when t.origem = 'nfse' then t.chave else (select ns.chave from public.financeiro_notas_servico ns where ns.titulo_id = t.id) end)$a$,
        $b$end$b$),
      ('public.financeiro_titulo_gravar(jsonb)',
        $a$
    elsif t.origem = 'nfse' then
      perform public.financeiro_titulos_sincronizar_nfse(t.chave);$a$, $b$$b$),
      ('public.financeiro_titulo_gravar(jsonb)',
        $a$,
      (select 'A nota de serviço foi cancelada.' from public.fiscal_servicos sv where sv.chave = t.chave and sv.cancelada and t.origem = 'nfse'))$a$, $b$)$b$),
      ('public.financeiro_titulos_refazer()', $a$v_viagens int := 0; v_servicos int := 0;$a$, $b$v_viagens int := 0;$b$),
      ('public.financeiro_titulos_refazer()',
        $a$for k in select chave from public.fiscal_servicos order by emissao_dia, chave loop
    r := public.financeiro_titulos_sincronizar_nfse(k);
    v_servicos := v_servicos + 1;
    v_criados := v_criados + coalesce((r ->> 'criados')::int, 0);
    v_cancelados := v_cancelados + coalesce((r ->> 'cancelados')::int, 0);
    v_reabertos := v_reabertos + coalesce((r ->> 'reabertos')::int, 0);
  end loop;
  $a$, $b$$b$),
      ('public.financeiro_titulos_refazer()', $a$'ctes', v_ctes, 'servicos', v_servicos,$a$, $b$'ctes', v_ctes,$b$),
      ('public.financeiro_carga_nota_chegou_pagar()', $a$(new.origem in ('nota_sem_parcela', 'nfse')$a$, $b$(new.origem = 'nota_sem_parcela'$b$)
    ) as t(fn, antes, depois)
  loop
    v_def := replace(pg_get_functiondef(r.fn::regprocedure), E'\r\n', E'\n');
    if (length(v_def) - length(replace(v_def, r.antes, ''))) <> length(r.antes) then
      raise exception 'Trecho não encontrado (ou repetido) em %: %', r.fn, r.antes;
    end if;
    execute replace(v_def, r.antes, r.depois);
  end loop;
end $mig$;

drop trigger if exists financeiro_carga_nota_chegou on public.financeiro_titulos;
create trigger financeiro_carga_nota_chegou after insert on public.financeiro_titulos
  for each row when (new.origem in ('nota_parcela', 'nota_sem_parcela')) execute function public.financeiro_carga_nota_chegou_pagar();

drop function if exists public.financeiro_nota_servico_gravar(jsonb);
drop function if exists public.financeiro_notas_servico_ler();
drop function if exists public.financeiro_titulos_da_nota_de_servico();
drop function if exists public.financeiro_nfse_conta_cancelada();
drop function if exists public.financeiro_titulos_sincronizar_nfse(text);
drop function if exists public.financeiro_nfse_criar_titulo(text, text, uuid, text);
drop function if exists public.financeiro_nfse_motivo_para_segurar(text);
drop function if exists public.financeiro_nfse_retidos(text);
drop function if exists public.financeiro_nfse_valor(text);
drop table if exists public.financeiro_notas_servico;

do $chk$
declare v_def text;
begin
  select pg_get_constraintdef(oid) into v_def from pg_constraint where conname = 'financeiro_titulos_origem_check' and conrelid = 'public.financeiro_titulos'::regclass;
  if position(', ''nfse''::text' in v_def) > 0 then
    execute 'alter table public.financeiro_titulos drop constraint financeiro_titulos_origem_check';
    execute 'alter table public.financeiro_titulos add constraint financeiro_titulos_origem_check ' || replace(v_def, ', ''nfse''::text', '');
  end if;
end $chk$;
