-- Desfaz fiscal_servicos.sql. SÓ antes de haver nota de serviço guardada: apaga as três tabelas com o que estiver nelas. Os PDFs já enviados ficam no armazenamento, sem ligação.
drop function if exists public.fiscal_servico_guardar(jsonb, jsonb);
drop function if exists public.fiscal_servico_pdf_anexar(jsonb);
drop table if exists public.fiscal_servicos_arquivos;
drop table if exists public.fiscal_servicos_valores;
drop table if exists public.fiscal_servicos;
drop policy if exists "acn-privado notas servico leitura" on storage.objects;
drop policy if exists "acn-privado notas servico envio" on storage.objects;
