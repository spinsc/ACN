-- Desfaz compras_recebimentos_parciais.sql. SÓ antes de haver lote gravado: a tabela guarda o que já entrou no estoque e as NFs dos lotes.
do $$ begin
  if exists (select 1 from public.compras_recebimentos_parciais) then
    raise exception 'Há lotes parciais gravados: apagar a tabela perderia as NFs e as quantidades já recebidas. Nada foi alterado.';
  end if;
end $$;
delete from public.pessoa_colunas where tabela = 'compras_recebimentos_parciais';
drop table if exists public.compras_recebimentos_parciais;
