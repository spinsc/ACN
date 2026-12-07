-- O PDF da nota emitida dentro do sistema (07/12/2026, pedido do Comercial levado pelo Matheus: "onde conseguimos visualizar o arquivo da NF em PDF?").
-- Até aqui a OP guardava só o NÚMERO da NF-e e da NFS-e. Decisões do Matheus: o PDF é OBRIGATÓRIO para faturar a OP; só quem tem "Ver valores" o abre
-- (a nota traz o valor); as notas já emitidas ganham o PDF depois, por um botão no Fiscal.
--
-- Uma linha por OP + tipo + número: a mesma nota que cobre várias OPs aponta o MESMO arquivo em cada uma; a OP com uma NF-e por remessa tem uma linha por número.
-- A obrigatoriedade mora na tela do Fiscal (não há gatilho em oples: correções do Admin e o faturamento da OS do SAC não passam por ela).
-- O arquivo mora no bucket privado, pasta notas-emitidas/, e a pasta também é fechada no armazenamento: sem "Ver valores" não se lê, e só o Fiscal envia.

set local lock_timeout = '4s';

create table if not exists public.fiscal_nota_pdfs (
  id uuid primary key default gen_random_uuid(),
  opl_id uuid not null references public.oples(id) on delete cascade,
  tipo text not null check (tipo in ('nfe', 'nfse')),
  numero text not null check (btrim(numero) <> ''),
  empresa text not null references public.fiscal_emitentes(codigo) on update cascade,
  arquivo text not null check (arquivo like 'privado:notas-emitidas/%'),
  nome text not null,
  anexado_em timestamptz not null default now(),
  anexado_por_nome text,
  anexado_por_nome_pessoa_id uuid,
  constraint fiscal_nota_pdfs_uma_por_numero unique (opl_id, tipo, numero)
);
comment on table public.fiscal_nota_pdfs is 'PDF da NF-e e da NFS-e emitidas, por OP (07/12/2026). Anexar de novo o mesmo número troca o arquivo; o antigo fica guardado no armazenamento.';

alter table public.fiscal_nota_pdfs enable row level security;
drop policy if exists fiscal_nota_pdfs_le on public.fiscal_nota_pdfs;
create policy fiscal_nota_pdfs_le on public.fiscal_nota_pdfs for select to authenticated
  using ((select public.esta_logado()) and (select public.pode_ver_valores()));
drop policy if exists fiscal_nota_pdfs_grava_i on public.fiscal_nota_pdfs;
create policy fiscal_nota_pdfs_grava_i on public.fiscal_nota_pdfs for insert to authenticated
  with check ((select public.tem_alguma_aba(array['fiscal'])) and (select public.pode_ver_valores()));
drop policy if exists fiscal_nota_pdfs_grava_u on public.fiscal_nota_pdfs;
create policy fiscal_nota_pdfs_grava_u on public.fiscal_nota_pdfs for update to authenticated
  using ((select public.tem_alguma_aba(array['fiscal'])) and (select public.pode_ver_valores()))
  with check ((select public.tem_alguma_aba(array['fiscal'])) and (select public.pode_ver_valores()));
revoke all on public.fiscal_nota_pdfs from anon, public, authenticated;
grant select, insert, update on public.fiscal_nota_pdfs to authenticated;

-- a pasta das notas no bucket privado: restritiva, soma-se às políticas que já existem
drop policy if exists "acn-privado notas emitidas leitura" on storage.objects;
create policy "acn-privado notas emitidas leitura" on storage.objects as restrictive for select to authenticated
  using (bucket_id <> 'acn-privado' or name not like 'notas-emitidas/%' or (select public.pode_ver_valores()));
drop policy if exists "acn-privado notas emitidas envio" on storage.objects;
create policy "acn-privado notas emitidas envio" on storage.objects as restrictive for insert to authenticated
  with check (bucket_id <> 'acn-privado' or name not like 'notas-emitidas/%'
              or ((select public.tem_alguma_aba(array['fiscal'])) and (select public.pode_ver_valores())));

-- pessoa por ID (renomear o usuário leva o nome novo)
insert into public.pessoa_colunas (tabela, coluna, id_coluna, tipo)
select 'fiscal_nota_pdfs', 'anexado_por_nome', 'anexado_por_nome_pessoa_id', 'nome'
where not exists (select 1 from public.pessoa_colunas where tabela = 'fiscal_nota_pdfs' and coluna = 'anexado_por_nome');
select public.pessoa_aplicar_lote(array['fiscal_nota_pdfs']);
