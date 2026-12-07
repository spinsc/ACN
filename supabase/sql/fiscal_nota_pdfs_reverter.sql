-- Desfaz fiscal_nota_pdfs.sql. SÓ antes de haver PDF anexado: com linhas na tabela, apagar perde a ligação das notas com os arquivos (os arquivos ficam no armazenamento).
set local lock_timeout = '4s';
drop policy if exists "acn-privado notas emitidas leitura" on storage.objects;
drop policy if exists "acn-privado notas emitidas envio" on storage.objects;
delete from public.pessoa_colunas where tabela = 'fiscal_nota_pdfs';
drop table if exists public.fiscal_nota_pdfs;
