-- Etapa 17, onda 6e, parte 2 de 2 (25/12/2026, pedido do Matheus Spinelli): a TRAVA. Daqui em diante cada pessoa só vê a formação de preços que a regra permite, em todas as telas.
-- APLICADA em 25/12/2026, com o OK dele, com a parte 1 no banco e as telas já publicadas.
-- São regras RESTRITIVAS: somam-se às que já existem (quem entrou, a aba, a não excluída). Quem vê também altera. Apagar continua só do Admin.
-- Desfazer: etapa17_onda6e2_formacao_trava_reverter.sql (as telas novas continuam funcionando sem a trava).
set local lock_timeout = '3s';

drop policy if exists formacao_do_setor on public.cotacoes_precos;
create policy formacao_do_setor on public.cotacoes_precos as restrictive for all to authenticated
  using ((select public.formacao_ve_tudo()) or criado_por_pessoa_id = (select public.usuario_atual_id()) or coalesce(versao_raiz_id, id) = any((select public.formacao_familias_que_vejo())::uuid[]))
  -- Gravar: dentro de uma família que já vê, ou criando uma formação NOVA em nome próprio. Sem o "versao_raiz_id is null" qualquer pessoa criaria uma "versão" dentro da formação de
  -- outro setor e, por ter uma linha dela ali, passaria a ver a família inteira.
  with check ((select public.formacao_ve_tudo()) or coalesce(versao_raiz_id, id) = any((select public.formacao_familias_que_vejo())::uuid[])
    or (versao_raiz_id is null and criado_por_pessoa_id = (select public.usuario_atual_id())));

-- Quem criou e a marca do setor decidem quem vê: numa gravação vinda da tela (ou direto da API), só Admin e gerentes os mudam; para os outros o valor de antes fica, sem erro.
-- Roda com o direito de quem grava, de propósito: a troca de nome de um usuário e as outras funções do banco, que têm o poder do dono, continuam passando.
create or replace function public.formacao_autor_e_setor()
returns trigger language plpgsql set search_path to 'public', 'pg_temp' as $$
begin
  if current_user <> 'authenticated' or (select public.formacao_ve_tudo()) then return new; end if;
  if tg_op = 'INSERT' then new.setor := null; return new; end if;
  new.criado_por := old.criado_por; new.criado_por_pessoa_id := old.criado_por_pessoa_id; new.setor := old.setor;
  return new;
end $$;
revoke all on function public.formacao_autor_e_setor() from public, anon, authenticated;
drop trigger if exists setor_e_autor on public.cotacoes_precos;   -- o nome o põe depois de pessoa_sincronizar_ids, que acha a pessoa pelo nome
create trigger setor_e_autor before insert or update on public.cotacoes_precos for each row execute function public.formacao_autor_e_setor();

-- Propostas (valor e desconto), histórico e aprovações seguem a formação; ligar e desligar de um processo ou de uma OC, só de formação que a pessoa vê (senão ela se daria o acesso)
do $trava$
declare t text;
begin
  foreach t in array array['cotacoes_propostas', 'cotacoes_precos_log', 'cotacoes_aprovacoes'] loop
    execute format('drop policy if exists formacao_do_setor on public.%I', t);
    execute format('create policy formacao_do_setor on public.%I as restrictive for all to authenticated using ((select public.formacao_ve_tudo()) or cotacao_id = any((select public.formacao_ids_que_vejo())::uuid[]))
      with check ((select public.formacao_ve_tudo()) or cotacao_id = any((select public.formacao_ids_que_vejo())::uuid[]))', t);
  end loop;
end $trava$;
drop policy if exists formacao_do_setor_i on public.cotacoes_precos_vinculos;
drop policy if exists formacao_do_setor_u on public.cotacoes_precos_vinculos;
drop policy if exists formacao_do_setor_d on public.cotacoes_precos_vinculos;
create policy formacao_do_setor_i on public.cotacoes_precos_vinculos as restrictive for insert to authenticated
  with check ((select public.formacao_ve_tudo()) or cotacao_id = any((select public.formacao_ids_que_vejo())::uuid[]));
create policy formacao_do_setor_u on public.cotacoes_precos_vinculos as restrictive for update to authenticated
  using ((select public.formacao_ve_tudo()) or cotacao_id = any((select public.formacao_ids_que_vejo())::uuid[]))
  with check ((select public.formacao_ve_tudo()) or cotacao_id = any((select public.formacao_ids_que_vejo())::uuid[]));
create policy formacao_do_setor_d on public.cotacoes_precos_vinculos as restrictive for delete to authenticated
  using ((select public.formacao_ve_tudo()) or cotacao_id = any((select public.formacao_ids_que_vejo())::uuid[]));
drop policy if exists formacao_do_setor_i on public.cotacoes_precos_ordens_compra;
drop policy if exists formacao_do_setor_d on public.cotacoes_precos_ordens_compra;
create policy formacao_do_setor_i on public.cotacoes_precos_ordens_compra as restrictive for insert to authenticated
  with check ((select public.formacao_ve_tudo()) or raiz_id = any((select public.formacao_familias_que_vejo())::uuid[]));
create policy formacao_do_setor_d on public.cotacoes_precos_ordens_compra as restrictive for delete to authenticated
  using ((select public.formacao_ve_tudo()) or raiz_id = any((select public.formacao_familias_que_vejo())::uuid[]));
-- Ligar duas formações entre si: só quem vê as duas; desligar, quem vê uma delas
drop policy if exists formacao_do_setor_i on public.cotacoes_precos_relacionadas;
drop policy if exists formacao_do_setor_d on public.cotacoes_precos_relacionadas;
create policy formacao_do_setor_i on public.cotacoes_precos_relacionadas as restrictive for insert to authenticated
  with check ((select public.formacao_ve_tudo()) or (raiz_id = any((select public.formacao_familias_que_vejo())::uuid[]) and raiz_relacionada_id = any((select public.formacao_familias_que_vejo())::uuid[])));
create policy formacao_do_setor_d on public.cotacoes_precos_relacionadas as restrictive for delete to authenticated
  using ((select public.formacao_ve_tudo()) or raiz_id = any((select public.formacao_familias_que_vejo())::uuid[]) or raiz_relacionada_id = any((select public.formacao_familias_que_vejo())::uuid[]));
