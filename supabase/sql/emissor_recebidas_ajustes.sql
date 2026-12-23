-- Ajustes da F1 do emissor apontados pela revisão independente de 23/12/2026. Roda DEPOIS de emissor_recebidas.sql. Nenhuma tabela nova e nenhum dado mexido.
--  1. emissor_marcar_trazidas só marca a nota que JÁ está guardada nas notas de entrada (e que tem o XML): quem tem a aba e "Ver valores" não consegue mais esconder da fila, chamando a função
--     direto, uma nota que ninguém guardou (I5).
--  2. emissor_reabrir (só o Admin): devolve a tentativa às notas que esgotaram a ciência (3) ou o XML (24) ou cuja ciência o emissor recusou, para a rodada tentar de novo (I1). A tela mostra
--     essas notas com o motivo e oferece o botão.
--  3. Índice parcial da leitura da tela (só o que ainda não foi trazido), para a leitura de todo minuto não varrer a tabela inteira conforme ela crescer (I6).

create or replace function public.emissor_marcar_trazidas(p_chaves text[]) returns integer
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_n integer;
begin
  if not ((select public.tem_alguma_aba(array['fiscal', 'financeiro', 'compras'])) and (select public.pode_ver_valores())) then
    raise exception 'FM001: Você não tem permissão para lançar notas de entrada.';
  end if;
  update public.emissor_documentos d set trazida_em = now(), trazida_por_id = (select public.usuario_atual_id()), atualizada_em = now()
   where d.chave = any(coalesce(p_chaves, '{}'::text[])) and d.ambiente = 'producao' and d.estado = 'recebida' and d.trazida_em is null
     and d.xml_em is not null
     and exists (select 1 from public.fiscal_entradas f where f.chave = d.chave);
  get diagnostics v_n = row_count;
  return v_n;
end $$;

create or replace function public.emissor_reabrir(p_empresa text) returns integer
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_a integer; v_b integer;
begin
  if not (select public.eh_admin()) then raise exception 'FO050: Só o Admin reabre as notas com tentativas esgotadas.'; end if;
  if not exists (select 1 from public.emissor_empresas where empresa = p_empresa) then raise exception 'FO051: Empresa não cadastrada na configuração do emissor.'; end if;
  update public.emissor_documentos set ciencia_tentativas = 0, ciencia_definitiva = false, ciencia_erro = null, atualizada_em = now()
   where empresa = p_empresa and estado = 'recebida' and trazida_em is null and situacao = 'autorizada' and manifestacao = 'nenhuma' and ciencia_em is null
     and (ciencia_definitiva or ciencia_tentativas >= 3);
  get diagnostics v_a = row_count;
  update public.emissor_documentos set xml_tentativas = 0, xml_erro = null, atualizada_em = now()
   where empresa = p_empresa and estado = 'recebida' and trazida_em is null and situacao = 'autorizada' and manifestacao <> 'nenhuma' and xml_em is null and xml_tentativas >= 24;
  get diagnostics v_b = row_count;
  return v_a + v_b;
end $$;
revoke all on function public.emissor_reabrir(text) from public, anon;
grant execute on function public.emissor_reabrir(text) to authenticated;

create index if not exists emissor_documentos_pendentes_idx on public.emissor_documentos (recebida_em) where trazida_em is null;
