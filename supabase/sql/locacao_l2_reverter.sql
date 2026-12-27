-- Desfaz a fatia L2 da locação (troca, conserto, perda). Só enquanto nada foi registrado por ela.
-- ANTES de rodar o bloco abaixo, rode de novo as funções locacao_ler, locacao_radio_gravar e locacao_movimento_gravar de locacao_l1.sql
-- (as da L2 usam o que este arquivo apaga). As OS e demandas já abertas ficam como estão no SAC.
do $r$
begin
  if exists (select 1 from public.locacao_consertos)
     or exists (select 1 from public.locacao_radios where perdido_em is not null)
     or exists (select 1 from public.locacao_movimentos where perdido) then
    raise exception 'Há conserto ou perda registrada: não desfaça sem guardar esses registros.';
  end if;
end
$r$;
drop function if exists public.locacao_conserto_gravar(jsonb);
drop function if exists public.locacao_radio_historico(uuid);
drop function if exists public.locacao_abrir_conserto(jsonb, uuid, uuid, uuid, text, text, date);
drop table if exists public.locacao_consertos;
alter table public.locacao_radios drop column if exists perdido_em, drop column if exists perdido_motivo, drop column if exists eventos;
alter table public.locacao_movimentos drop column if exists perdido;
