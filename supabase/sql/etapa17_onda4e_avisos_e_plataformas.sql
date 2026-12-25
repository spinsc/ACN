-- Etapa 17, onda 4e (24/12/2026, pedido do Matheus Spinelli): quem GRAVA nas plataformas de licitação e nos avisos do sistema passa a ser conferido também pelo banco.
-- Por que: a regra só existia na tela. LER continua como está (quem entrou); só inserir, alterar e apagar mudam.
--   plataformas_licitacao (desconto e retenção que entram no preço): só o Admin.
--   avisos_sistema: a MESMA conta de `podePublicarAviso` e `podeMexerNoAviso` (src/utils/permissoes.ts, decidida em 02/10/2026):
--     publicar = Admin, e só em nome próprio; editar, desativar e excluir = Admin que é o AUTOR do aviso ou que tem a marca DEV (auth_usuarios.eh_dev).
--     Mudou a regra na tela, mudar aqui também.
-- O autor é conferido pelo ID (criado_por_pessoa_id, preenchido pelo gatilho a partir do e-mail), não pelo texto. "Ver como" vale: as contas usam uid_efetivo().
-- Aviso gravado por SQL (dono do banco) não passa por estas regras, como sempre foi.
-- Custo (regra de 13/11/2026): a regra de ler não muda e as de gravar fazem uma conferência por consulta, com (select ...).
-- Ensaio: etapa17_ensaio_onda4e.sql. Desfazer: etapa17_onda4e_avisos_e_plataformas_reverter.sql.

set local lock_timeout = '3s';

create or replace function public.eh_dev() returns boolean
language sql stable security definer set search_path to 'public', 'pg_temp' as $f$
  select coalesce((select u.eh_dev from public.auth_usuarios u where u.auth_id = public.uid_efetivo() and coalesce(u.ativo, false) limit 1), false);
$f$;
revoke all on function public.eh_dev() from public, anon;
grant execute on function public.eh_dev() to authenticated;

drop policy if exists etapa17_logado on public.plataformas_licitacao;
create policy etapa17_le on public.plataformas_licitacao for select to authenticated using ((select public.esta_logado()));
create policy etapa17_admin_i on public.plataformas_licitacao for insert to authenticated with check ((select public.eh_admin()));
create policy etapa17_admin_u on public.plataformas_licitacao for update to authenticated using ((select public.eh_admin())) with check ((select public.eh_admin()));
create policy etapa17_admin_d on public.plataformas_licitacao for delete to authenticated using ((select public.eh_admin()));

drop policy if exists etapa17_logado on public.avisos_sistema;
create policy etapa17_le on public.avisos_sistema for select to authenticated using ((select public.esta_logado()));
create policy etapa17_autor_i on public.avisos_sistema for insert to authenticated
  with check ((select public.eh_admin()) and criado_por_pessoa_id = (select public.usuario_atual_id()));
create policy etapa17_autor_u on public.avisos_sistema for update to authenticated
  using ((select public.eh_admin()) and ((select public.eh_dev()) or criado_por_pessoa_id = (select public.usuario_atual_id())))
  with check ((select public.eh_admin()) and ((select public.eh_dev()) or criado_por_pessoa_id = (select public.usuario_atual_id())));
create policy etapa17_autor_d on public.avisos_sistema for delete to authenticated
  using ((select public.eh_admin()) and ((select public.eh_dev()) or criado_por_pessoa_id = (select public.usuario_atual_id())));
