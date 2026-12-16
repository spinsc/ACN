-- ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────
-- COLETA COMBINADA E CARGA RETIRADA (Onda 4 do Almoxarifado, item 4.6, decisão D9; Matheus Spinelli, 15/12/2026)
--
-- Por quê: "Em Trânsito" no frete significa "transportadora escolhida", não "a carga saiu" (a data de coleta é o instante em que a vencedora é confirmada), e o FOB (56% das OPs de envio em 120 dias) não deixa
-- registro nenhum de quem retira nem de quando. Decidido (D9): a OP CONTINUA andando quando o frete sai (nada muda no fluxo); aqui só se acrescenta a informação.
-- Decidido com o Matheus em 15/12/2026: tabela nova (op_retiradas), a visão "Retiradas" na aba Fretes da Logística e, no FOB, os campos opcionais "retirada combinada para" e "quem retira" na janela de embalar.
--
-- Como fica:
--   • op_retiradas: uma linha por retirada VIVA. CIF: ligada ao frete (frete_id); FOB: só à OP (frete_id nulo; remessa_id quando a OP FOB tem remessa). A linha nasce SEM data na embalagem do FOB (ela é o "aguardando
--     retirada") ou quando a Logística combina a coleta do frete; "carga retirada" preenche retirada_em, quem levou (retirou_nome) e os volumes conferidos. Nada se apaga: a linha errada se cancela com motivo.
--   • "Retirada sem NF" NÃO é gravada: a tela compara retirada_em com o número da NF que a OP tem AGORA (some sozinha quando o Fiscal lança a nota).
--   • Só as funções op_retirada_combinar, op_retirada_registrar e op_retirada_cancelar gravam (a tabela só tem política de leitura). Erros RT000 a RT015, em português.
--   • SEM chave estrangeira de propósito: a tabela nova não toca nas tabelas pesadas (oples, pcp_fretes, op_remessas): as funções conferem que a OP, o frete e a remessa existem e são da mesma OP.
-- Só acrescenta: nenhuma OP, frete ou remessa existente é mexido. Teste em op_retiradas_teste.sql (tudo desfeito).
-- ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────
set local lock_timeout = '3s';

create table if not exists public.op_retiradas (
  id uuid primary key default gen_random_uuid(),
  opl_id uuid not null,                       -- a OP (sem chave estrangeira de propósito; as funções conferem)
  opl text not null,                          -- o número da OP, copiado para a lista não precisar ler oples
  frete_id uuid,                              -- CIF: o frete da transportadora; FOB: nulo
  remessa_id uuid,                            -- FOB com remessa: de qual remessa é a retirada
  combinada_para timestamptz,                 -- dia e hora combinados para a coleta ou a retirada
  quem_retira text,                           -- FOB: quem vem buscar (o cliente, a transportadora dele); CIF: a transportadora ou o motorista, se a Logística souber
  volumes_embalados integer,                  -- quantos volumes foram embalados (o que se espera conferir na saída)
  retirada_em timestamptz,                    -- quando a carga saiu de fato (nulo = ainda aguardando)
  retirou_nome text,                          -- quem levou a carga (conferido no ato)
  volumes_conferidos integer,                 -- quantos volumes saíram na conferência
  observacao text,
  criado_em timestamptz not null default now(),
  criado_por text,
  atualizado_em timestamptz not null default now(),
  atualizado_por text,
  cancelada_em timestamptz,
  cancelada_por text,
  cancelada_motivo text,
  historico jsonb not null default '[]'::jsonb,
  constraint op_retiradas_retirada_completa check (retirada_em is null or length(btrim(coalesce(retirou_nome, ''))) >= 2),
  constraint op_retiradas_volumes check ((volumes_embalados is null or volumes_embalados between 1 and 999) and (volumes_conferidos is null or volumes_conferidos between 1 and 999)),
  constraint op_retiradas_cancelada_com_motivo check (cancelada_em is null or length(btrim(coalesce(cancelada_motivo, ''))) >= 5)
);
comment on table public.op_retiradas is 'Coleta combinada e carga retirada (item 4.6 do plano do Almoxarifado, 15/12/2026). CIF: ligada ao frete; FOB: só à OP. Só as funções op_retirada_* gravam. "Retirada sem NF" é derivada na tela.';

create unique index if not exists op_retiradas_frete_ativa on public.op_retiradas (frete_id) where frete_id is not null and cancelada_em is null;
create unique index if not exists op_retiradas_op_ativa on public.op_retiradas (opl_id, coalesce(remessa_id, '00000000-0000-0000-0000-000000000000'::uuid)) where frete_id is null and cancelada_em is null;
create index if not exists op_retiradas_abertas on public.op_retiradas (criado_em desc) where cancelada_em is null and retirada_em is null;
create index if not exists op_retiradas_por_op on public.op_retiradas (opl_id);

alter table public.op_retiradas enable row level security;
drop policy if exists etapa17_le on public.op_retiradas;
create policy etapa17_le on public.op_retiradas for select to authenticated using ((select public.esta_logado()));
revoke all on public.op_retiradas from anon, public;
revoke insert, update, delete, truncate, references, trigger on public.op_retiradas from authenticated;
grant select on public.op_retiradas to authenticated;

-- ── quem pode: Logística, Almoxarifado, Telecom e o Admin (a lista de abas vazia vale como todas, como em tem_alguma_aba) ──
create or replace function public.op_retirada_pode() returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select coalesce((select public.tem_alguma_aba(array['logistica', 'almoxarifado', 'telecom'])), false);
$$;

-- ── quem fez (com "(vendo como X)" quando o Admin está vendo como outra pessoa) ──
create or replace function public.op_retirada_autor() returns text
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare autor text; visto text;
begin
  select u.nome into autor from public.auth_usuarios u where u.auth_id = auth.uid() limit 1;
  select u.nome into visto from public.auth_usuarios u where u.auth_id = public.uid_efetivo() limit 1;
  if visto is distinct from autor then autor := coalesce(autor, '') || ' (vendo como ' || coalesce(visto, '') || ')'; end if;
  return coalesce(autor, 'Sistema');
end $$;

-- ── confere a OP, o frete e a remessa; devolve o número da OP ──
create or replace function public.op_retirada_alvo(p_opl uuid, p_frete uuid, p_remessa uuid) returns text
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare o record; f record; r record;
begin
  if p_opl is null then raise exception 'Faltou dizer de qual OP é a retirada.' using errcode = 'RT001'; end if;
  select opl, excluida_em into o from public.oples where id = p_opl;
  if not found or o.excluida_em is not null then raise exception 'A OP não existe mais ou foi excluída. Feche a janela e veja de novo.' using errcode = 'RT002'; end if;
  if p_frete is not null then
    select vinculo_id, status into f from public.pcp_fretes where id = p_frete;
    if not found or f.vinculo_id is distinct from p_opl or f.status = 'Cancelado' then
      raise exception 'Este frete não é desta OP ou foi cancelado. Feche a janela e veja de novo.' using errcode = 'RT003';
    end if;
  end if;
  if p_remessa is not null then
    select opl_id, cancelada into r from public.op_remessas where id = p_remessa;
    if not found or r.opl_id is distinct from p_opl or coalesce(r.cancelada, false) then
      raise exception 'Esta remessa não é desta OP ou foi cancelada. Feche a janela e veja de novo.' using errcode = 'RT004';
    end if;
  end if;
  return o.opl;
end $$;

-- ── combinar: cria a linha (ou muda o que foi combinado) sem dar a carga como retirada ──
create or replace function public.op_retirada_combinar(p jsonb) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_opl uuid; v_frete uuid; v_remessa uuid; numero text; comb timestamptz; quem text; vol integer; autor text;
  linha public.op_retiradas; tem_comb boolean; tem_quem boolean; tem_vol boolean; texto text; achou boolean;
begin
  if not public.op_retirada_pode() then raise exception 'Só a Logística, o Almoxarifado, o Telecom e o Admin mexem nas retiradas.' using errcode = 'RT000'; end if;
  begin
    v_opl := nullif(btrim(coalesce(p->>'opl_id', '')), '')::uuid;
    v_frete := nullif(btrim(coalesce(p->>'frete_id', '')), '')::uuid;
    v_remessa := nullif(btrim(coalesce(p->>'remessa_id', '')), '')::uuid;
  exception when others then raise exception 'Os dados da OP, do frete ou da remessa vieram errados.' using errcode = 'RT001';
  end;
  numero := public.op_retirada_alvo(v_opl, v_frete, v_remessa);
  tem_comb := jsonb_exists(p, 'combinada_para'); tem_quem := jsonb_exists(p, 'quem_retira'); tem_vol := jsonb_exists(p, 'volumes_embalados');
  if tem_comb then
    begin comb := nullif(btrim(coalesce(p->>'combinada_para', '')), '')::timestamptz;
    exception when others then raise exception 'O dia e a hora combinados não são válidos.' using errcode = 'RT005'; end;
    if comb is not null and (comb < now() - interval '7 days' or comb > now() + interval '365 days') then
      raise exception 'O dia combinado precisa estar entre os últimos 7 dias e o próximo ano.' using errcode = 'RT006';
    end if;
  end if;
  if tem_quem then
    quem := nullif(btrim(coalesce(p->>'quem_retira', '')), '');
    if length(quem) > 120 then raise exception 'O nome de quem retira é longo demais (até 120 letras).' using errcode = 'RT013'; end if;
  end if;
  if tem_vol then
    begin vol := nullif(btrim(coalesce(p->>'volumes_embalados', '')), '')::integer;
    exception when others then raise exception 'A quantidade de volumes não é válida.' using errcode = 'RT014'; end;
    if vol is not null and (vol < 1 or vol > 999) then raise exception 'A quantidade de volumes precisa ficar entre 1 e 999.' using errcode = 'RT014'; end if;
  end if;
  autor := public.op_retirada_autor();
  select * into linha from public.op_retiradas
   where cancelada_em is null
     and (case when v_frete is not null then frete_id = v_frete else (frete_id is null and opl_id = v_opl and remessa_id is not distinct from v_remessa) end)
   for update;
  achou := found;
  texto := 'combinou' || case when comb is not null then ' a retirada para ' || to_char(comb at time zone 'America/Sao_Paulo', 'DD/MM/YYYY HH24:MI') else '' end
        || case when quem is not null then ' (quem retira: ' || quem || ')' else '' end;
  if achou then
    if linha.retirada_em is not null then
      raise exception 'A carga já foi retirada em %. Para mudar, cancele o registro da retirada.', to_char(linha.retirada_em at time zone 'America/Sao_Paulo', 'DD/MM HH24:MI') using errcode = 'RT007';
    end if;
    update public.op_retiradas set
      combinada_para = case when tem_comb then comb else combinada_para end,
      quem_retira = case when tem_quem then quem else quem_retira end,
      volumes_embalados = case when tem_vol then vol else volumes_embalados end,
      atualizado_em = now(), atualizado_por = autor,
      historico = historico || jsonb_build_array(jsonb_build_object('em', now(), 'por', autor, 'evento', 'combinou', 'texto', texto))
     where id = linha.id returning * into linha;
  else
    insert into public.op_retiradas (opl_id, opl, frete_id, remessa_id, combinada_para, quem_retira, volumes_embalados, criado_por, atualizado_por, historico)
    values (v_opl, numero, v_frete, v_remessa, comb, quem, vol, autor, autor,
            jsonb_build_array(jsonb_build_object('em', now(), 'por', autor, 'evento', 'abriu', 'texto', case when comb is null and quem is null then 'abriu a retirada (aguardando)' else 'abriu a retirada e ' || texto end)))
    returning * into linha;
  end if;
  return to_jsonb(linha);
end $$;

-- ── registrar: a carga foi retirada (cria a linha se ela ainda não existia, como na coleta do frete CIF que ninguém combinou) ──
create or replace function public.op_retirada_registrar(p jsonb) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_id uuid; v_opl uuid; v_frete uuid; v_remessa uuid; numero text; quando timestamptz; nome text; vol integer; obs text; autor text;
  linha public.op_retiradas; achou boolean := false; avisos jsonb := '[]'::jsonb; nf text; texto text;
begin
  if not public.op_retirada_pode() then raise exception 'Só a Logística, o Almoxarifado, o Telecom e o Admin mexem nas retiradas.' using errcode = 'RT000'; end if;
  begin
    v_id := nullif(btrim(coalesce(p->>'id', '')), '')::uuid;
    v_opl := nullif(btrim(coalesce(p->>'opl_id', '')), '')::uuid;
    v_frete := nullif(btrim(coalesce(p->>'frete_id', '')), '')::uuid;
    v_remessa := nullif(btrim(coalesce(p->>'remessa_id', '')), '')::uuid;
  exception when others then raise exception 'Os dados da retirada vieram errados.' using errcode = 'RT001';
  end;
  if v_id is not null then
    select * into linha from public.op_retiradas where id = v_id for update;
    if not found or linha.cancelada_em is not null then raise exception 'Esta retirada não existe mais ou foi cancelada. Feche a janela e veja de novo.' using errcode = 'RT008'; end if;
    achou := true; v_opl := linha.opl_id; v_frete := linha.frete_id; v_remessa := linha.remessa_id; numero := linha.opl;
  else
    numero := public.op_retirada_alvo(v_opl, v_frete, v_remessa);
    select * into linha from public.op_retiradas
     where cancelada_em is null
       and (case when v_frete is not null then frete_id = v_frete else (frete_id is null and opl_id = v_opl and remessa_id is not distinct from v_remessa) end)
     for update;
    achou := found;
  end if;
  begin quando := coalesce(nullif(btrim(coalesce(p->>'retirada_em', '')), '')::timestamptz, now());
  exception when others then raise exception 'O dia e a hora da retirada não são válidos.' using errcode = 'RT005'; end;
  if quando > now() + interval '10 minutes' then raise exception 'A retirada não pode ser no futuro.' using errcode = 'RT009'; end if;
  if quando < now() - interval '60 days' then raise exception 'A retirada não pode ser de mais de 60 dias atrás.' using errcode = 'RT010'; end if;
  nome := btrim(coalesce(p->>'retirou_nome', ''));
  if length(nome) < 2 then raise exception 'Diga quem retirou a carga (pelo menos 2 letras).' using errcode = 'RT011'; end if;
  if length(nome) > 120 then raise exception 'O nome de quem retirou é longo demais (até 120 letras).' using errcode = 'RT013'; end if;
  begin vol := nullif(btrim(coalesce(p->>'volumes_conferidos', '')), '')::integer;
  exception when others then raise exception 'A quantidade de volumes não é válida.' using errcode = 'RT014'; end;
  if vol is not null and (vol < 1 or vol > 999) then raise exception 'A quantidade de volumes precisa ficar entre 1 e 999.' using errcode = 'RT014'; end if;
  obs := nullif(btrim(coalesce(p->>'observacao', '')), '');
  if length(obs) > 500 then raise exception 'A observação é longa demais (até 500 letras).' using errcode = 'RT015'; end if;
  if achou and linha.retirada_em is not null then
    raise exception 'A carga já foi registrada como retirada em %. Para corrigir, cancele o registro e faça de novo.', to_char(linha.retirada_em at time zone 'America/Sao_Paulo', 'DD/MM HH24:MI') using errcode = 'RT007';
  end if;
  autor := public.op_retirada_autor();
  texto := 'registrou a carga retirada por ' || nome || ' em ' || to_char(quando at time zone 'America/Sao_Paulo', 'DD/MM/YYYY HH24:MI') || case when vol is not null then ' (' || vol || ' volume(s) conferido(s))' else '' end;
  if achou then
    update public.op_retiradas set retirada_em = quando, retirou_nome = nome, volumes_conferidos = vol, observacao = obs, atualizado_em = now(), atualizado_por = autor,
      historico = historico || jsonb_build_array(jsonb_build_object('em', now(), 'por', autor, 'evento', 'retirou', 'texto', texto))
     where id = linha.id returning * into linha;
  else
    insert into public.op_retiradas (opl_id, opl, frete_id, remessa_id, retirada_em, retirou_nome, volumes_conferidos, observacao, criado_por, atualizado_por, historico)
    values (v_opl, numero, v_frete, v_remessa, quando, nome, vol, obs, autor, autor, jsonb_build_array(jsonb_build_object('em', now(), 'por', autor, 'evento', 'retirou', 'texto', texto)))
    returning * into linha;
  end if;
  -- avisos (a retirada vale mesmo assim: é só informação): a OP ainda sem nota e os volumes que não batem com o que foi embalado
  select numero_nf into nf from public.oples where id = v_opl;
  if length(btrim(coalesce(nf, ''))) = 0 then avisos := avisos || to_jsonb('sem_nf'::text); end if;
  if vol is not null and linha.volumes_embalados is not null and vol <> linha.volumes_embalados then avisos := avisos || to_jsonb('volumes_diferentes'::text); end if;
  return jsonb_build_object('retirada', to_jsonb(linha), 'avisos', avisos);
end $$;

-- ── cancelar: o registro errado sai da vista, com o motivo (nada se apaga) ──
create or replace function public.op_retirada_cancelar(p_id uuid, p_motivo text) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare linha public.op_retiradas; autor text; motivo text := btrim(coalesce(p_motivo, ''));
begin
  if not public.op_retirada_pode() then raise exception 'Só a Logística, o Almoxarifado, o Telecom e o Admin mexem nas retiradas.' using errcode = 'RT000'; end if;
  if length(motivo) < 5 then raise exception 'Escreva o motivo (pelo menos 5 letras).' using errcode = 'RT012'; end if;
  select * into linha from public.op_retiradas where id = p_id for update;
  if not found or linha.cancelada_em is not null then raise exception 'Esta retirada não existe mais ou já foi cancelada. Feche a janela e veja de novo.' using errcode = 'RT008'; end if;
  autor := public.op_retirada_autor();
  update public.op_retiradas set cancelada_em = now(), cancelada_por = autor, cancelada_motivo = motivo, atualizado_em = now(), atualizado_por = autor,
    historico = historico || jsonb_build_array(jsonb_build_object('em', now(), 'por', autor, 'evento', 'cancelou', 'texto', 'cancelou o registro: ' || motivo))
   where id = linha.id returning * into linha;
  return to_jsonb(linha);
end $$;

-- quem entrou executa as três; a chave pública não; as de apoio só rodam por dentro delas
revoke all on function public.op_retirada_combinar(jsonb) from public, anon;
revoke all on function public.op_retirada_registrar(jsonb) from public, anon;
revoke all on function public.op_retirada_cancelar(uuid, text) from public, anon;
grant execute on function public.op_retirada_combinar(jsonb) to authenticated;
grant execute on function public.op_retirada_registrar(jsonb) to authenticated;
grant execute on function public.op_retirada_cancelar(uuid, text) to authenticated;
revoke all on function public.op_retirada_pode() from public, anon;
revoke all on function public.op_retirada_autor() from public, anon, authenticated;
revoke all on function public.op_retirada_alvo(uuid, uuid, uuid) from public, anon, authenticated;

-- As pessoas da retirada (criado_por, atualizado_por, cancelada_por) ganham o ID ao lado, como o resto do sistema ("Pessoa é o ID do usuário").
select public.pessoa_aplicar_lote(array['op_retiradas']);
