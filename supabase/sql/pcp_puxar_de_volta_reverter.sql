-- Desfaz pcp_puxar_de_volta.sql. Não apaga dado: a categoria "O PCP corrigiu" continua aceita enquanto houver linha com ela (senão a trava não volta).
drop function if exists public.op_puxar_para_o_pcp(uuid, text);
drop function if exists public.op_kit_comecou(uuid);
do $$
begin
  if not exists (select 1 from public.op_devolucoes where categoria = 'pcp_corrigiu') then
    alter table public.op_devolucoes drop constraint if exists op_devolucoes_categoria_check;
    alter table public.op_devolucoes add constraint op_devolucoes_categoria_check
      check (categoria in ('quantidade', 'item_faltando', 'item_a_mais', 'chicote', 'regra_veiculo', 'venda', 'radio_telecom', 'outro'));
  end if;
end
$$;
