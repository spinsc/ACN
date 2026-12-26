-- Desfaz a parte 1 da onda 6e (etapa17_onda6e1_formacao_pecas.sql). Só com a parte 2 já desfeita e as telas de volta à versão anterior: elas chamam estas funções.
set local lock_timeout = '3s';
drop trigger if exists setor_de_origem on public.cotacoes_precos;
drop function if exists public.formacao_setor_de_origem();
drop function if exists public.formacao_ids_que_vejo();
drop function if exists public.formacao_familias_que_vejo();
drop function if exists public.formacao_ve_tudo();
drop function if exists public.formacao_itens_da_venda(uuid, uuid);
drop function if exists public.formacao_fichas(uuid[], boolean);
drop function if exists public.formacao_buscar(text);
drop function if exists public.formacao_que_usam_kit(text);
drop function if exists public.formacao_renomear_categoria(text, text);
drop function if exists public.formacao_setor_do_perfil(text);
-- A coluna `setor_origem` fica (guarda o setor do dia em que cada formação nasceu, que não se recalcula depois). Para tirar também, só com OK do Matheus:
-- alter table public.cotacoes_precos drop column if exists setor_origem;
