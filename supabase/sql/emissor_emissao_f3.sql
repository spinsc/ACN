-- Fiscal F3 (23/12/2026): o CANAL de emissão de nota em TESTE pelo emissor. Plano local MODULO_FISCAL/PLANO_INTEGRACAO_EMISSOR.md (fora do git).
-- O que isto é: a tubulação (pedir, enviar, consultar, receber o aviso do emissor e registrar) com o ambiente de TESTE do emissor. O corpo da nota, por ora, é um JSON que o Admin cola (para provar a
-- conexão, o token, a consulta e o aviso quando a conta do emissor existir); montar o corpo a partir de uma OP depende das regras fiscais confirmadas pela contabilidade e é a fatia seguinte.
-- O que isto NÃO é: emissão em produção. A tabela só aceita o ambiente de homologação (check), a função de servidor também recusa, e nenhuma tela liga a produção (F6, com decisão do Matheus).
--
--  1. emissor_empresas.emissao_teste (nasce falso): o Admin liga a emissão de teste por empresa. emissor_empresa_gravar passa a aceitar essa chave.
--  2. fiscal_emissoes (cabeçalho, sem dinheiro) e fiscal_emissoes_valores (o JSON enviado e a resposta, que trazem valores e dados de cliente: só quem vê valores).
--  3. fiscal_emissao_pedir (só o Admin) e as funções que SÓ o servidor chama: reservar envios e consultas (reserva com `for update skip locked`, duas rodadas não pegam a mesma nota),
--     buscar por referência (o aviso do emissor) e registrar (a única porta que muda a situação; o que já é final não volta atrás, só a autorizada pode virar cancelada).
-- Nenhum dado existente é mexido.

-- ── 1. A chave de liga e desliga por empresa ───────────────────────────────────────────────────
alter table public.emissor_empresas add column if not exists emissao_teste boolean not null default false;

create or replace function public.emissor_empresa_gravar(p jsonb) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_e public.emissor_empresas%rowtype;
  v_amb text;
  v_texto text;
  v_cert date;
begin
  if not (select public.eh_admin()) then raise exception 'FE001: Só o Admin muda a configuração do emissor.'; end if;
  select * into v_e from public.emissor_empresas where empresa = p->>'empresa' for update;
  if not found then raise exception 'FE002: Empresa não cadastrada na configuração do emissor.'; end if;
  if p ? 'atualizado_em' and (p->>'atualizado_em')::timestamptz is distinct from v_e.atualizado_em then
    raise exception 'FE003: Outra pessoa mudou esta configuração antes. Leia de novo.';
  end if;
  v_amb := coalesce(nullif(p->>'ambiente', ''), v_e.ambiente);
  if v_amb not in ('homologacao', 'producao') then raise exception 'FE004: Ambiente inválido.'; end if;
  v_cert := v_e.certificado_valido_ate;
  if p ? 'certificado_valido_ate' then
    v_texto := nullif(btrim(coalesce(p->>'certificado_valido_ate', '')), '');
    if v_texto is null then
      v_cert := null;
    else
      if v_texto !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' then
        raise exception 'FE005: A validade do certificado precisa ser uma data real (de 2020 até 5 anos à frente).';
      end if;
      begin v_cert := v_texto::date;
      exception when others then raise exception 'FE005: A validade do certificado precisa ser uma data real (de 2020 até 5 anos à frente).';
      end;
      if v_cert < date '2020-01-01' or v_cert > (now() at time zone 'America/Sao_Paulo')::date + 1830 then
        raise exception 'FE005: A validade do certificado precisa ser uma data real (de 2020 até 5 anos à frente).';
      end if;
    end if;
  end if;
  update public.emissor_empresas set
    ambiente = v_amb,
    receber = case when v_amb <> v_e.ambiente then false when p ? 'receber' then coalesce((p->>'receber')::boolean, false) else v_e.receber end,
    ciencia_automatica = case when p ? 'ciencia_automatica' then coalesce((p->>'ciencia_automatica')::boolean, false) else v_e.ciencia_automatica end,
    emissao_teste = case when p ? 'emissao_teste' then coalesce((p->>'emissao_teste')::boolean, false) else v_e.emissao_teste end,
    versao_lida = case when v_amb <> v_e.ambiente then 0 else v_e.versao_lida end,
    certificado_valido_ate = v_cert,
    atualizado_em = now(), atualizado_por_id = (select public.usuario_atual_id())
  where empresa = v_e.empresa returning * into v_e;
  return to_jsonb(v_e);
end $$;

-- ── 2. As tabelas ──────────────────────────────────────────────────────────────────────────────
create table if not exists public.fiscal_emissoes (
  id uuid primary key default gen_random_uuid(),
  empresa text not null references public.fiscal_emitentes(codigo) on update cascade,
  -- F3: SÓ homologação. Produção entra na F6, por migração própria e com a decisão do Matheus.
  ambiente text not null default 'homologacao' check (ambiente = 'homologacao'),
  tipo text not null default 'nfe' check (tipo in ('nfe')),
  origem text not null default 'json_de_teste' check (origem in ('json_de_teste')),
  ref text not null,                                   -- a referência nossa, única no emissor: EMPRESA-<32 letras e números>
  descricao text,                                      -- o que a pessoa escreveu para achar depois
  situacao text not null default 'pedida' check (situacao in ('pedida', 'processando', 'autorizada', 'rejeitada', 'denegada', 'cancelada', 'erro')),
  tentativas_envio integer not null default 0,
  tentativas_consulta integer not null default 0,
  enviando_desde timestamptz,                          -- a reserva do envio (vale 3 minutos: uma rodada que caiu não prende a nota)
  consultando_desde timestamptz,                       -- a reserva da consulta (vale 1 minuto)
  numero text, serie text, chave text, protocolo text,
  mensagem text,                                       -- o que o emissor ou a Fazenda disse (erro de validação, rejeição, observação)
  codigo_status text,
  xml_caminho text, danfe_caminho text,                -- onde o emissor guarda o XML e a DANFE (só o caminho; o arquivo é do emissor)
  pedida_em timestamptz not null default now(),
  pedida_por_id uuid,                                  -- auth_usuarios.id (pessoa é o ID)
  enviada_em timestamptz,
  concluida_em timestamptz,
  atualizada_em timestamptz not null default now(),
  constraint fiscal_emissoes_ref_ck check (ref ~ '^[A-Za-z0-9_-]{8,60}$'),
  constraint fiscal_emissoes_unica unique (empresa, ambiente, ref)
);
create index if not exists fiscal_emissoes_fila_idx on public.fiscal_emissoes (situacao, atualizada_em) where situacao in ('pedida', 'processando');

create table if not exists public.fiscal_emissoes_valores (
  emissao_id uuid primary key references public.fiscal_emissoes(id) on delete cascade,
  payload jsonb not null,                              -- o corpo enviado ao emissor (traz valores e dados do cliente)
  resposta jsonb                                       -- a última resposta do emissor
);

alter table public.fiscal_emissoes enable row level security;
alter table public.fiscal_emissoes_valores enable row level security;
revoke all on public.fiscal_emissoes, public.fiscal_emissoes_valores from anon, public, authenticated;
grant select on public.fiscal_emissoes, public.fiscal_emissoes_valores to authenticated;
create policy etapa17_le on public.fiscal_emissoes for select to authenticated using ((select public.tem_alguma_aba(array['fiscal'])));
create policy etapa17_le on public.fiscal_emissoes_valores for select to authenticated using ((select public.tem_alguma_aba(array['fiscal'])) and (select public.pode_ver_valores()));

-- ── 3. Quem pode emitir e o pedido ─────────────────────────────────────────────────────────────
-- Por ora só o Admin (a emissão de teste é para provar a tubulação). A função de servidor repete esta pergunta com o crachá de quem chamou.
create or replace function public.fiscal_emissao_pode_emitir() returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select (select public.eh_admin())
$$;

create or replace function public.fiscal_emissao_pedir(p jsonb) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_e public.emissor_empresas%rowtype;
  v_payload jsonb;
  v_desc text;
  v_ref text;
  v_id uuid;
  v_abertas integer;
  v_linha public.fiscal_emissoes%rowtype;
begin
  if not (select public.fiscal_emissao_pode_emitir()) then raise exception 'FX001: Só o Admin pede a emissão de teste.'; end if;
  select * into v_e from public.emissor_empresas where empresa = p->>'empresa' for update;
  if not found then raise exception 'FX002: Empresa não cadastrada na configuração do emissor.'; end if;
  if not v_e.emissao_teste then raise exception 'FX003: A emissão de teste desta empresa está desligada.'; end if;
  v_payload := p->'payload';
  if v_payload is null or jsonb_typeof(v_payload) <> 'object' or v_payload = '{}'::jsonb then raise exception 'FX004: O corpo da nota precisa ser um objeto JSON preenchido.'; end if;
  if length(v_payload::text) > 300000 then raise exception 'FX005: O corpo da nota passa de 300 mil caracteres.'; end if;
  select count(*) into v_abertas from public.fiscal_emissoes where empresa = v_e.empresa and situacao in ('pedida', 'processando');
  if v_abertas >= 20 then raise exception 'FX006: Já há 20 emissões desta empresa esperando o emissor. Espere terminarem.'; end if;
  v_desc := left(btrim(coalesce(p->>'descricao', '')), 200);
  v_id := gen_random_uuid();
  v_ref := v_e.empresa || '-' || replace(v_id::text, '-', '');
  insert into public.fiscal_emissoes (id, empresa, ref, descricao, pedida_por_id)
    values (v_id, v_e.empresa, v_ref, nullif(v_desc, ''), (select public.usuario_atual_id()))
    returning * into v_linha;
  insert into public.fiscal_emissoes_valores (emissao_id, payload) values (v_id, v_payload);
  return to_jsonb(v_linha);
end $$;

-- ── 4. O que SÓ o servidor chama ────────────────────────────────────────────────────────────────
-- Reserva os pedidos para enviar (uma reserva por pedido: duas rodadas ao mesmo tempo não pegam a mesma nota). Só empresa com a emissão de teste LIGADA.
create or replace function public.fiscal_emissao_reservar_envios(p_limite integer) returns table(id uuid, empresa text, ambiente text, ref text, tentativas_envio integer, payload text)
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  return query
  with alvo as (
    select e.id from public.fiscal_emissoes e join public.emissor_empresas c on c.empresa = e.empresa
     where e.situacao = 'pedida' and c.emissao_teste and (e.enviando_desde is null or e.enviando_desde < now() - interval '3 minutes')
     order by e.pedida_em
     limit greatest(1, least(coalesce(p_limite, 10), 50))
     for update of e skip locked
  ), u as (
    update public.fiscal_emissoes e set enviando_desde = now(), tentativas_envio = e.tentativas_envio + 1, atualizada_em = now()
      from alvo where e.id = alvo.id
    returning e.id, e.empresa, e.ambiente, e.ref, e.tentativas_envio
  )
  select u.id, u.empresa, u.ambiente, u.ref, u.tentativas_envio, v.payload::text
    from u join public.fiscal_emissoes_valores v on v.emissao_id = u.id;
end $$;

-- Reserva as emissões que o emissor ainda está processando, para perguntar a situação.
create or replace function public.fiscal_emissao_reservar_consultas(p_limite integer) returns table(id uuid, empresa text, ambiente text, ref text, tentativas_consulta integer)
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  return query
  with alvo as (
    select e.id from public.fiscal_emissoes e
     where e.situacao = 'processando' and (e.consultando_desde is null or e.consultando_desde < now() - interval '1 minute')
     order by e.atualizada_em
     limit greatest(1, least(coalesce(p_limite, 10), 50))
     for update of e skip locked
  ), u as (
    update public.fiscal_emissoes e set consultando_desde = now()
      from alvo where e.id = alvo.id
    returning e.id, e.empresa, e.ambiente, e.ref, e.tentativas_consulta
  )
  select u.id, u.empresa, u.ambiente, u.ref, u.tentativas_consulta from u;
end $$;

-- O aviso do emissor traz a referência: acha a emissão nossa (nunca confia no resto do corpo do aviso; quem muda a situação é a consulta).
create or replace function public.fiscal_emissao_por_ref(p_ref text) returns table(id uuid, empresa text, ambiente text, ref text, situacao text, tentativas_consulta integer)
language sql stable security definer set search_path = public, pg_temp as $$
  select e.id, e.empresa, e.ambiente, e.ref, e.situacao, e.tentativas_consulta from public.fiscal_emissoes e where e.ref = p_ref limit 1
$$;

-- A única porta que muda a situação. O que já é final não volta atrás; só a autorizada pode virar cancelada.
-- p: situacao (obrigatória), etapa ('envio' ou 'consulta'), enviada (o emissor recebeu o pedido), devolver_tentativa (devolve a tentativa de envio gasta na reserva), numero, serie, chave, protocolo, mensagem, codigo_status, xml_caminho, danfe_caminho, resposta (jsonb).
create or replace function public.fiscal_emissao_registrar(p_id uuid, p jsonb) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v public.fiscal_emissoes%rowtype;
  v_nova text;
  v_final boolean;
begin
  select * into v from public.fiscal_emissoes where id = p_id for update;
  if not found then raise exception 'FX020: Emissão não encontrada.'; end if;
  v_nova := p->>'situacao';
  if v_nova is null or v_nova not in ('pedida', 'processando', 'autorizada', 'rejeitada', 'denegada', 'cancelada', 'erro') then raise exception 'FX021: Situação inválida.'; end if;
  if v.situacao in ('autorizada', 'rejeitada', 'denegada', 'cancelada', 'erro') and not (v.situacao = 'autorizada' and v_nova = 'cancelada') then
    update public.fiscal_emissoes set enviando_desde = null, consultando_desde = null where id = p_id;
    return jsonb_build_object('mudou', false, 'situacao', v.situacao);
  end if;
  -- o aviso do emissor pode já ter gravado "processando" quando uma rodada atrasada grava "pedida" (falha ou tentativa devolvida): a situação não anda para trás
  if v.situacao = 'processando' and v_nova = 'pedida' then v_nova := 'processando'; end if;
  v_final := v_nova in ('autorizada', 'rejeitada', 'denegada', 'cancelada', 'erro');
  update public.fiscal_emissoes set
    situacao = v_nova,
    tentativas_consulta = case when p->>'etapa' = 'consulta' then tentativas_consulta + 1 else tentativas_consulta end,
    -- a falha que não foi culpa do pedido (token recusado, limite de pedidos, rodada cortada) devolve a tentativa de envio que a reserva gastou
    tentativas_envio = case when coalesce((p->>'devolver_tentativa')::boolean, false) then greatest(0, tentativas_envio - 1) else tentativas_envio end,
    numero = coalesce(nullif(p->>'numero', ''), numero),
    serie = coalesce(nullif(p->>'serie', ''), serie),
    chave = coalesce(nullif(p->>'chave', ''), chave),
    protocolo = coalesce(nullif(p->>'protocolo', ''), protocolo),
    codigo_status = coalesce(nullif(left(p->>'codigo_status', 100), ''), codigo_status),
    xml_caminho = coalesce(nullif(left(p->>'xml_caminho', 500), ''), xml_caminho),
    danfe_caminho = coalesce(nullif(left(p->>'danfe_caminho', 500), ''), danfe_caminho),
    mensagem = case when p ? 'mensagem' then left(p->>'mensagem', 2000) else mensagem end,
    enviada_em = case when enviada_em is null and coalesce((p->>'enviada')::boolean, false) then now() else enviada_em end,
    concluida_em = case when v_final then coalesce(concluida_em, now()) else concluida_em end,
    enviando_desde = null, consultando_desde = null, atualizada_em = now()
   where id = p_id;
  if p ? 'resposta' then update public.fiscal_emissoes_valores set resposta = p->'resposta' where emissao_id = p_id; end if;
  return jsonb_build_object('mudou', true, 'situacao', v_nova);
end $$;

-- ── 5. Direitos ────────────────────────────────────────────────────────────────────────────────
revoke all on function public.fiscal_emissao_pode_emitir() from public, anon;
revoke all on function public.fiscal_emissao_pedir(jsonb) from public, anon;
grant execute on function public.fiscal_emissao_pode_emitir() to authenticated;
grant execute on function public.fiscal_emissao_pedir(jsonb) to authenticated;
revoke all on function public.fiscal_emissao_reservar_envios(integer) from public, anon, authenticated;
revoke all on function public.fiscal_emissao_reservar_consultas(integer) from public, anon, authenticated;
revoke all on function public.fiscal_emissao_por_ref(text) from public, anon, authenticated;
revoke all on function public.fiscal_emissao_registrar(uuid, jsonb) from public, anon, authenticated;
grant execute on function public.fiscal_emissao_reservar_envios(integer) to service_role;
grant execute on function public.fiscal_emissao_reservar_consultas(integer) to service_role;
grant execute on function public.fiscal_emissao_por_ref(text) to service_role;
grant execute on function public.fiscal_emissao_registrar(uuid, jsonb) to service_role;

-- ── 6. Revisão independente (23/12/2026): achar por referência sem varrer a tabela, e o Admin encerrar o pedido que ficou preso ─────────────────────────────────────────────
create index if not exists fiscal_emissoes_ref_idx on public.fiscal_emissoes (ref);

-- O Admin encerra uma emissão que ainda espera (pedida ou processando) e que não vai andar: empresa sem token, aviso nunca chegou, nota que o emissor nunca respondeu. Sem isto o pedido preso
-- ocuparia para sempre uma das 20 vagas da empresa. A emissão vira "erro" com a frase de quem encerrou e por quê; nada é apagado. Se a nota JÁ tinha chegado ao emissor, ela continua lá:
-- por isso o motivo é obrigatório e fica escrito, e pedir de novo cria outra referência (em teste não faz mal; em produção seria o Fiscal conferindo no painel do emissor antes).
create or replace function public.fiscal_emissao_encerrar(p_id uuid, p_motivo text) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v public.fiscal_emissoes%rowtype;
  m text := btrim(coalesce(p_motivo, ''));
begin
  if not (select public.fiscal_emissao_pode_emitir()) then raise exception 'FX030: Só o Admin encerra uma emissão de teste.'; end if;
  if length(m) < 5 then raise exception 'FX031: Escreva o motivo (5 letras ou mais).'; end if;
  select * into v from public.fiscal_emissoes where id = p_id for update;
  if not found then raise exception 'FX032: Emissão não encontrada.'; end if;
  if v.situacao not in ('pedida', 'processando') then raise exception 'FX033: Só se encerra uma emissão que ainda espera; esta já está "%".', v.situacao; end if;
  update public.fiscal_emissoes set
    situacao = 'erro',
    mensagem = left('Encerrada à mão por ' || coalesce((select public.nome_do_usuario_atual()), 'Admin') || ': ' || m, 2000),
    concluida_em = coalesce(concluida_em, now()), enviando_desde = null, consultando_desde = null, atualizada_em = now()
   where id = p_id;
  return jsonb_build_object('mudou', true, 'situacao', 'erro');
end $$;
revoke all on function public.fiscal_emissao_encerrar(uuid, text) from public, anon;
grant execute on function public.fiscal_emissao_encerrar(uuid, text) to authenticated;
