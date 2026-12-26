-- Desfaz só a trava da onda 6e (etapa17_onda6e2_formacao_trava.sql): todos que entram voltam a ver todas as formações. As funções e as telas novas seguem funcionando.
set local lock_timeout = '3s';
drop policy if exists formacao_do_setor on public.cotacoes_precos;
drop policy if exists formacao_do_setor on public.cotacoes_propostas;
drop policy if exists formacao_do_setor on public.cotacoes_precos_log;
drop policy if exists formacao_do_setor on public.cotacoes_aprovacoes;
drop policy if exists formacao_do_setor_i on public.cotacoes_precos_vinculos;
drop policy if exists formacao_do_setor_u on public.cotacoes_precos_vinculos;
drop policy if exists formacao_do_setor_d on public.cotacoes_precos_vinculos;
drop policy if exists formacao_do_setor_i on public.cotacoes_precos_ordens_compra;
drop policy if exists formacao_do_setor_d on public.cotacoes_precos_ordens_compra;
drop policy if exists formacao_do_setor_i on public.cotacoes_precos_relacionadas;
drop policy if exists formacao_do_setor_d on public.cotacoes_precos_relacionadas;
drop trigger if exists setor_e_autor on public.cotacoes_precos;
drop function if exists public.formacao_autor_e_setor();
