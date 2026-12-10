-- Desfaz financeiro_titulos_p1.sql (Contas a pagar, P1, 10/12/2026). ATENÇÃO: apaga a tabela dos títulos, com o histórico de quem confirmou vencimento, dividiu ou cancelou.
-- Só antes de o Financeiro usar a tela; depois disso, guarde uma cópia da tabela antes (create table … as select …). As notas de entrada não são tocadas.
drop trigger if exists financeiro_titulos_nota on public.fiscal_entradas;
drop trigger if exists financeiro_titulos_parcela on public.fiscal_entradas_parcelas;
drop trigger if exists financeiro_titulos_valor on public.fiscal_entradas_valores;
drop trigger if exists financeiro_titulos_tipo on public.fiscal_entradas_tipos;
drop trigger if exists financeiro_titulos_evento on public.fiscal_entradas_eventos;
drop function if exists public.financeiro_titulos_da_nota();
drop function if exists public.financeiro_titulos_refazer();
drop function if exists public.financeiro_titulo_gravar(jsonb);
drop function if exists public.financeiro_titulos_ler(uuid[]);
drop function if exists public.financeiro_titulos_sincronizar(text);
drop function if exists public.financeiro_titulos_motivo_da_nota(text);
drop table if exists public.financeiro_titulos;
drop sequence if exists public.financeiro_titulos_seq;
-- A ligação nota × pedido volta a ser conferida na hora (como a E7 a criou). Com uma nota só-PDF ligada a um pedido, o XML dela volta a não poder ser guardado.
alter table public.compras_entregas_notas drop constraint if exists compras_entregas_notas_chave_fkey;
alter table public.compras_entregas_notas add constraint compras_entregas_notas_chave_fkey foreign key (chave) references public.fiscal_entradas(chave) on delete restrict;
