-- Desfaz fiscal_entrada_pdfs.sql. APAGA as ligações dos PDFs e os documentos registrados só pelo PDF (os arquivos ficam no armazenamento): só com o pedido do dono.
do $$
declare
  f record; d text;
begin
  for f in select * from (values
    ('public.fiscal_entrada_guardar(jsonb,jsonb)', 'public.fiscal_entradas'),
    ('public.fiscal_cte_guardar(jsonb,jsonb)', 'public.fiscal_ctes')
  ) as t(nome, tabela) loop
    d := pg_get_functiondef(f.nome::regprocedure);
    d := replace(d, format(E'delete from %s where chave = v_chave and so_pdf;\n    ', f.tabela), '');
    d := replace(d, 'where chave = e->>''chave'' and not so_pdf)', 'where chave = e->>''chave'')');
    execute d;
  end loop;
end $$;
drop function if exists public.fiscal_entrada_pdf_anexar(jsonb);
drop function if exists public.fiscal_entrada_so_pdf(jsonb);
drop table if exists public.fiscal_entradas_pdfs;
delete from public.fiscal_entradas where so_pdf;
delete from public.fiscal_ctes where so_pdf;
alter table public.fiscal_entradas drop column if exists so_pdf;
alter table public.fiscal_ctes drop column if exists so_pdf;
drop policy if exists "acn-privado notas entrada leitura" on storage.objects;
drop policy if exists "acn-privado notas entrada envio" on storage.objects;
