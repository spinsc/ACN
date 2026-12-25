-- Teste da ligação CT-e × frete. TUDO É DESFEITO: o relatório vem na mensagem de erro que começa com "ENSAIO".
-- Antes de aplicar: rode com o texto de fiscal_cte_frete.sql colado entre o `begin;` e o `do`.
begin;
set local lock_timeout = '3s';
-- >>> MIGRAÇÃO EM ENSAIO <<<
do $$
declare
  r text := ''; j jsonb; f record;
  v_admin uuid := (select auth_id from public.auth_usuarios where perfil = 'Admin' and ativo and auth_id is not null order by nome limit 1);
  v_sem uuid := (select auth_id from public.auth_usuarios where perfil <> 'Admin' and ativo and auth_id is not null and coalesce(abas_permitidas::text, '') !~ '(fiscal|financeiro|compras|logistica)' and length(coalesce(abas_permitidas::text, '')) > 4 order by nome limit 1);
  k1 text := '42261200000000000000570010000000011000000010'; k2 text := '42261200000000000000570010000000021000000020';
begin
  select id into f from public.pcp_fretes where status <> 'Cancelado' order by criado_em desc limit 1;
  insert into public.fiscal_ctes (chave, emitente_cnpj, numero, emissao_dia, empresa, pago_por_nos, autorizada) values (k1, '00000000000000', 1, '2026-12-20', 'ACN', true, true), (k2, '00000000000000', 2, '2026-12-20', 'ACN', false, true);
  perform set_config('request.jwt.claims', json_build_object('sub', coalesce(v_sem, gen_random_uuid()), 'role', 'authenticated')::text, true);
  begin perform public.fiscal_cte_frete_gravar(jsonb_build_object('acao', 'ligar', 'chave', k1, 'frete_id', f.id)); r := r || E'\nFALHA 1 sem aba ligou';
  exception when others then r := r || E'\n' || case when sqlstate = 'FT001' then 'OK 1 sem a aba não liga' else 'FALHA 1 ' || sqlstate || ' ' || sqlerrm end; end;
  perform set_config('request.jwt.claims', json_build_object('sub', v_admin, 'role', 'authenticated')::text, true);
  begin perform public.fiscal_cte_frete_gravar(jsonb_build_object('acao', 'ligar', 'chave', k2, 'frete_id', f.id)); r := r || E'\nFALHA 2 ligou o que não é pago por nós';
  exception when others then r := r || E'\n' || case when sqlstate = 'FT003' then 'OK 2 só o pago por nós' else 'FALHA 2 ' || sqlstate || ' ' || sqlerrm end; end;
  begin perform public.fiscal_cte_frete_gravar(jsonb_build_object('acao', 'ligar', 'chave', k1, 'frete_id', f.id)); r := r || E'\nOK 3 ligou';
  exception when others then r := r || E'\nFALHA 3 ' || sqlstate || ' ' || sqlerrm; end;
  begin perform public.fiscal_cte_frete_gravar(jsonb_build_object('acao', 'ligar', 'chave', k1, 'frete_id', f.id)); r := r || E'\nFALHA 4 ligou duas vezes';
  exception when others then r := r || E'\n' || case when sqlstate = 'FT006' then 'OK 4 um frete por conhecimento' else 'FALHA 4 ' || sqlstate || ' ' || sqlerrm end; end;
  begin perform public.fiscal_cte_frete_gravar(jsonb_build_object('acao', 'desligar', 'chave', k1, 'motivo', 'ab')); r := r || E'\nFALHA 5 desligou sem motivo';
  exception when others then r := r || E'\n' || case when sqlstate = 'FT008' then 'OK 5 desligar pede motivo' else 'FALHA 5 ' || sqlstate || ' ' || sqlerrm end; end;
  j := public.fiscal_cte_fretes_ler();
  r := r || E'\n' || case when jsonb_array_length(j->'ligacoes') = 1 and (j->>'tolerancia')::numeric = 2 then 'OK 6 a leitura traz ' || jsonb_array_length(j->'fretes') || ' fretes, 1 ligação e tolerância 2' else 'FALHA 6 ' || left(j::text, 200) end;
  perform public.fiscal_cte_frete_gravar(jsonb_build_object('acao', 'desligar', 'chave', k1, 'motivo', 'ligado errado'));
  perform public.fiscal_cte_frete_gravar(jsonb_build_object('acao', 'ligar', 'chave', k1, 'frete_id', f.id));
  r := r || E'\nOK 7 desligou e ligou de novo (' || (select count(*) from public.fiscal_cte_fretes where chave = k1) || ' linhas guardadas)';
  insert into public.fiscal_ctes_eventos (chave, tp_evento, cstat) values (k1, '110111', '135');
  perform public.fiscal_cte_frete_gravar(jsonb_build_object('acao', 'desligar', 'chave', k1, 'motivo', 'cancelado'));
  begin perform public.fiscal_cte_frete_gravar(jsonb_build_object('acao', 'ligar', 'chave', k1, 'frete_id', f.id)); r := r || E'\nFALHA 8 ligou cancelado';
  exception when others then r := r || E'\n' || case when sqlstate = 'FT004' then 'OK 8 cancelado não liga' else 'FALHA 8 ' || sqlstate || ' ' || sqlerrm end; end;
  raise exception 'ENSAIO (tudo desfeito):%', r;
end $$;
rollback;
