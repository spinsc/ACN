-- Desfaz o locacao_l1.sql. SÓ enquanto não houver nada cadastrado (recusa se houver): o módulo nasce vazio.
do $t$
begin
  if exists (select 1 from public.locacao_radios) or exists (select 1 from public.locacao_contratos) then
    raise exception 'Há rádios ou contratos cadastrados: não se desfaz apagando.';
  end if;
end
$t$;
drop function if exists public.locacao_movimento_gravar(jsonb);
drop function if exists public.locacao_contrato_gravar(jsonb);
drop function if exists public.locacao_radio_gravar(jsonb);
drop function if exists public.locacao_ler(uuid);
drop function if exists public.locacao_anotar(uuid, jsonb, text);
drop function if exists public.locacao_data(text, text);
drop function if exists public.locacao_hoje();
drop function if exists public.locacao_ator();
drop table if exists public.locacao_acessorios;
drop table if exists public.locacao_movimentos;
drop table if exists public.locacao_precos_historico;
drop table if exists public.locacao_contratos_valores;
drop table if exists public.locacao_contratos;
drop table if exists public.locacao_radios;
drop sequence if exists public.locacao_contrato_seq;
