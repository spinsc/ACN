-- Desfaz a onda 4e: devolve às duas tabelas a regra "quem entrou faz tudo" e tira a função eh_dev(). Nenhum dado é tocado.

set local lock_timeout = '3s';

drop policy if exists etapa17_le on public.plataformas_licitacao;
drop policy if exists etapa17_admin_i on public.plataformas_licitacao;
drop policy if exists etapa17_admin_u on public.plataformas_licitacao;
drop policy if exists etapa17_admin_d on public.plataformas_licitacao;
create policy etapa17_logado on public.plataformas_licitacao for all to authenticated using ((select public.esta_logado())) with check ((select public.esta_logado()));

drop policy if exists etapa17_le on public.avisos_sistema;
drop policy if exists etapa17_autor_i on public.avisos_sistema;
drop policy if exists etapa17_autor_u on public.avisos_sistema;
drop policy if exists etapa17_autor_d on public.avisos_sistema;
create policy etapa17_logado on public.avisos_sistema for all to authenticated using ((select public.esta_logado())) with check ((select public.esta_logado()));

drop function if exists public.eh_dev();
