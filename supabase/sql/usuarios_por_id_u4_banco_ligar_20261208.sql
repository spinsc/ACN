-- Liga de verdade a proteção do U4 (decidida em 24/11/2026; pedida de novo pelo Matheus Spinelli em 08/12/2026):
-- quem grava um nome ANTIGO ou CURTO de um usuário passa a ter gravado o nome ATUAL dele.
--
-- Por quê: usuarios_por_id_u4_banco.sql NUNCA mudou a função. A conferência de "já aplicado" procurava "pessoa_nome(c)"
-- depois de um certo ponto, e o último trecho da própria função já tinha esse texto: a troca era sempre pulada, sem erro.
--
-- Não regrava nada que já está no banco: só vale para o que for gravado daqui em diante (ou para o nome que for mudado).
-- Duas travas a mais que o desenho de 24/11:
--   * o texto que é o nome atual de OUTRO usuário fica como está (apelido velho não leva um nome para a pessoa errada);
--   * apelido que veio do campo de e-mail não reescreve (há um usuário desativado com a palavra "desativo" no e-mail).
-- E-mail, coluna "fixo" e pessoa sem usuário (só no RH) continuam como foram escritos.
-- Só troca uma função (nenhuma tabela é travada). Desfazer: usuarios_por_id_u4_banco_ligar_20261208_reverter.sql.
set local lock_timeout = '5s';

create or replace function public.pessoa_sincronizar(p_ins boolean, p_old_txt text, p_new_txt text, p_old_id uuid, p_new_id uuid, p_kind text)
 returns table(txt text, pid uuid)
 language plpgsql
 stable security definer
 set search_path to 'public'
as $function$
declare r uuid; c uuid;
begin
  txt := p_new_txt; pid := p_new_id;
  if not p_ins and p_new_txt is not distinct from p_old_txt and p_new_id is not distinct from p_old_id then return next; return; end if;
  if not p_ins and p_new_txt is not distinct from p_old_txt then
    c := public.pessoa_canonica(p_new_id);
    if c is not null then
      pid := c;
      if p_kind = 'nome' and p_new_txt is not null then txt := public.pessoa_nome(c); end if;
    else
      pid := public.pessoa_id_por_texto(p_new_txt);
    end if;
    return next; return;
  end if;
  if p_new_txt is not null and btrim(p_new_txt) <> '' then
    r := public.pessoa_id_por_texto(p_new_txt);
    if r is not null then
      pid := r;
      if p_kind = 'nome' and position('@' in p_new_txt) = 0
         and exists (select 1 from public.auth_usuarios au where au.id = r)
         and not exists (select 1 from public.auth_usuarios au where au.id <> r and public.pessoa_chave(au.nome) = public.pessoa_chave(p_new_txt))
         and not exists (select 1 from public.usuarios_nomes_antigos a where a.chave = public.pessoa_chave(p_new_txt) and a.origem = 'email')
      then
        txt := public.pessoa_nome(r);
      end if;
    elsif p_new_id is not null and (p_ins or p_new_id is distinct from p_old_id) and public.pessoa_canonica(p_new_id) is not null then pid := public.pessoa_canonica(p_new_id);
    else pid := null; end if;
  else
    c := public.pessoa_canonica(p_new_id);
    if c is not null then
      pid := c;
      if p_kind = 'nome' then txt := public.pessoa_nome(c); end if;
    else
      pid := null;
    end if;
  end if;
  return next;
end $function$;
