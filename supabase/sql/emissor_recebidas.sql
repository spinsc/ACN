-- Recepção das notas pelo emissor de notas (fatia F1, 23/12/2026; plano local em MODULO_FISCAL/PLANO_INTEGRACAO_EMISSOR.md, que NÃO vai ao repositório). O emissor de notas entrega ao
-- sistema as notas que os fornecedores emitiram contra a ACN e a DETECH; esta migração cria só a ESPERA delas e a configuração de cada empresa. Quem grava a nota de entrada de
-- verdade continua sendo a tela, pela mesma porta de quem solta o XML (`fiscal_entrada_guardar`): nenhuma regra de nota de entrada nasce aqui.
--
-- O que NÃO está aqui, de propósito: token do emissor e certificado digital (segredos do servidor, nunca em tabela, no navegador ou no repositório) e o agendamento da rotina
-- (emissor_recebidas_rotina.sql, que só se aplica no dia em que a conta existir). NADA fica ligado: toda empresa nasce com `receber = false`.
--
-- Desenho:
--  * emissor_empresas          a configuração de cada empresa (chave = fiscal_emitentes.codigo): ambiente (teste ou produção), se recebe, se dá ciência sozinha e a maior versão já lida.
--  * emissor_documentos        a espera: o resumo de cada nota que o emissor entregou (SEM valor em reais), a situação da ciência e do XML. Única por empresa, ambiente e chave.
--  * emissor_documentos_xml    o XML completo (traz valores: só quem vê valores).
--  * emissor_rodadas           uma linha por rodada da rotina, para o painel de saúde.
--  * funções emissor_*         só o servidor (service_role) chama: gravar a espera, andar a versão, registrar ciência e XML. As duas que a tela chama (configurar e marcar como trazida)
--                            conferem a permissão por dentro.
-- Regra dos dois CNPJ: toda linha leva a empresa (referência a fiscal_emitentes, nunca nula, nunca ACN por padrão); a rotina só aceita nota cujo destinatário é a empresa lida.
-- Custo do banco: só tabelas novas e funções; nenhuma política, gatilho ou índice de tabela existente foi tocado. Para desfazer: emissor_recebidas_reverter.sql.

set local lock_timeout = '3s';

-- ── 1. A configuração por empresa ────────────────────────────────────────────────────────────────────────────────────────────────
create table if not exists public.emissor_empresas (
  empresa text primary key references public.fiscal_emitentes(codigo) on update cascade,
  ambiente text not null default 'homologacao' check (ambiente in ('homologacao', 'producao')),
  receber boolean not null default false,              -- ligado = a rotina lê as notas desta empresa
  ciencia_automatica boolean not null default false,   -- dar ciência sozinha às notas autorizadas (sem ela o emissor só entrega o resumo, sem o XML)
  versao_lida bigint not null default 0,               -- a maior versão já lida NESTE ambiente (volta a 0 se o ambiente mudar)
  ultima_leitura_em timestamptz,
  ultima_leitura_ok boolean,
  ultima_leitura_erro text,
  ultima_leitura_resumo text,
  rodando_desde timestamptz,                           -- a rodada em andamento: trava contra duas ao mesmo tempo (vale 10 minutos, para uma rodada que caiu não prender a empresa)
  certificado_valido_ate date,                         -- fatia F2: o aviso de vencimento do certificado guardado no emissor
  atualizado_em timestamptz not null default now(),
  atualizado_por_id uuid                               -- auth_usuarios.id (pessoa é o ID)
);
insert into public.emissor_empresas (empresa) select codigo from public.fiscal_emitentes on conflict (empresa) do nothing;

-- ── 2. A espera das notas ────────────────────────────────────────────────────────────────────────────────────────────────────────
create table if not exists public.emissor_documentos (
  id uuid primary key default gen_random_uuid(),
  empresa text not null references public.fiscal_emitentes(codigo) on update cascade,
  ambiente text not null check (ambiente in ('homologacao', 'producao')),
  tipo text not null default 'nfe' check (tipo in ('nfe')),
  chave text not null,
  versao bigint not null,
  situacao text,                                       -- autorizada, cancelada ou denegada, como o emissor diz
  manifestacao text not null default 'nenhuma',        -- nenhuma, ciencia, confirmacao, desconhecimento, nao_realizada
  emitente_nome text,
  emitente_documento text,                             -- só dígitos
  data_emissao timestamptz,
  cancelada_em timestamptz,
  cancelamento_motivo text,
  carta_correcao_em timestamptz,
  estado text not null default 'recebida' check (estado in ('recebida', 'ignorada', 'ilegivel')),
  motivo_estado text,                                  -- por que ficou de lado (outro destinatário) ou por que não deu para ler
  bruto jsonb not null default '{}'::jsonb,            -- o resumo como o emissor mandou, SEM o valor da nota
  ciencia_em timestamptz,
  ciencia_tentativas integer not null default 0,
  ciencia_definitiva boolean not null default false,   -- o emissor recusou de vez: repetir não adianta
  ciencia_erro text,
  xml_em timestamptz,                                  -- quando o XML completo chegou (o texto está em emissor_documentos_xml)
  xml_tentativas integer not null default 0,
  xml_erro text,
  trazida_em timestamptz,                              -- quando a tela levou a nota para as notas de entrada
  trazida_por_id uuid,
  recebida_em timestamptz not null default now(),
  atualizada_em timestamptz not null default now(),
  -- a chave de 44 dígitos vale para toda nota legível; o item ilegível leva uma chave de "ilegivel-…" que o servidor monta
  constraint emissor_documentos_chave_ck check (estado = 'ilegivel' or chave ~ '^[0-9]{44}$'),
  constraint emissor_documentos_unica unique (empresa, ambiente, chave)
);
create index if not exists emissor_documentos_para_trazer_idx on public.emissor_documentos (empresa, ambiente) where estado = 'recebida' and trazida_em is null;

create table if not exists public.emissor_documentos_xml (
  documento_id uuid primary key references public.emissor_documentos(id) on delete cascade,
  xml text not null,
  tamanho integer not null,
  guardado_em timestamptz not null default now()
);

create table if not exists public.emissor_rodadas (
  id bigint generated always as identity primary key,
  empresa text not null references public.fiscal_emitentes(codigo) on update cascade,
  ambiente text not null,
  em timestamptz not null default now(),
  ok boolean not null,
  erro text,
  resumo text,
  chamadas integer,
  versao bigint
);
create index if not exists emissor_rodadas_em_idx on public.emissor_rodadas (em desc);

-- ── 3. Quem lê ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────
-- Fiscal, Financeiro e Compras leem a configuração, a espera e as rodadas (nada ali é dinheiro). O XML traz valores: também exige "Ver valores".
-- Ninguém grava por política: as tabelas só mudam pelas funções abaixo (o servidor usa o poder de service_role).
alter table public.emissor_empresas enable row level security;
alter table public.emissor_documentos enable row level security;
alter table public.emissor_documentos_xml enable row level security;
alter table public.emissor_rodadas enable row level security;
revoke all on public.emissor_empresas, public.emissor_documentos, public.emissor_documentos_xml, public.emissor_rodadas from anon, public, authenticated;
grant select on public.emissor_empresas, public.emissor_documentos, public.emissor_documentos_xml, public.emissor_rodadas to authenticated;
drop policy if exists etapa17_le on public.emissor_empresas;
drop policy if exists etapa17_le on public.emissor_documentos;
drop policy if exists etapa17_le on public.emissor_documentos_xml;
drop policy if exists etapa17_le on public.emissor_rodadas;
create policy etapa17_le on public.emissor_empresas for select to authenticated using ((select public.tem_alguma_aba(array['fiscal', 'financeiro', 'compras'])));
create policy etapa17_le on public.emissor_documentos for select to authenticated using ((select public.tem_alguma_aba(array['fiscal', 'financeiro', 'compras'])));
create policy etapa17_le on public.emissor_documentos_xml for select to authenticated using ((select public.tem_alguma_aba(array['fiscal', 'financeiro', 'compras'])) and (select public.pode_ver_valores()));
create policy etapa17_le on public.emissor_rodadas for select to authenticated using ((select public.tem_alguma_aba(array['fiscal', 'financeiro', 'compras'])));

-- ── 4. As funções do servidor (só service_role) ──────────────────────────────────────────────────────────────────────────────────
create or replace function public.emissor_data_segura(p text) returns timestamptz
language plpgsql stable set search_path = public, pg_temp as $$
begin
  if p is null or btrim(p) = '' then return null; end if;
  return p::timestamptz;
exception when others then return null;   -- data que o emissor escreveu torta não derruba a página inteira
end $$;

-- Guarda (ou atualiza) as notas de uma página. A versão só sobe: nota que chega com versão menor que a guardada é ignorada; ciência, XML e "trazida" nunca são mexidos aqui.
-- Cada item de p_docs traz: empresa, chave, versao, situacao, manifestacao, emitente_nome, emitente_documento, data_emissao, cancelada_em, cancelamento_motivo,
-- carta_correcao_em, estado, motivo_estado e bruto. A mesma chave repetida na página vale uma vez (a de maior versão).
create or replace function public.emissor_documentos_gravar(p_ambiente text, p_docs jsonb) returns integer
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_n integer;
begin
  if p_ambiente is null or p_ambiente not in ('homologacao', 'producao') then raise exception 'FO001: Ambiente inválido.'; end if;
  if p_docs is null or jsonb_typeof(p_docs) <> 'array' then raise exception 'FO002: A lista de notas veio em formato inválido.'; end if;
  insert into public.emissor_documentos as d (empresa, ambiente, tipo, chave, versao, situacao, manifestacao, emitente_nome, emitente_documento, data_emissao,
                                            cancelada_em, cancelamento_motivo, carta_correcao_em, estado, motivo_estado, bruto)
  select distinct on (x.empresa, x.chave) x.empresa, p_ambiente, 'nfe', x.chave, x.versao, x.situacao, coalesce(nullif(x.manifestacao, ''), 'nenhuma'),
         x.emitente_nome, x.emitente_documento, public.emissor_data_segura(x.data_emissao), public.emissor_data_segura(x.cancelada_em), x.cancelamento_motivo,
         public.emissor_data_segura(x.carta_correcao_em), coalesce(nullif(x.estado, ''), 'recebida'), x.motivo_estado, coalesce(x.bruto, '{}'::jsonb)
    from jsonb_to_recordset(p_docs) as x(empresa text, chave text, versao bigint, situacao text, manifestacao text, emitente_nome text, emitente_documento text,
                                         data_emissao text, cancelada_em text, cancelamento_motivo text, carta_correcao_em text, estado text, motivo_estado text, bruto jsonb)
   order by x.empresa, x.chave, x.versao desc
  on conflict (empresa, ambiente, chave) do update set
    versao = excluded.versao,
    situacao = excluded.situacao,
    -- se já demos ciência aqui e o emissor ainda mostra "nenhuma" (a versão dela ainda não subiu), vale o que sabemos
    manifestacao = case when d.ciencia_em is not null and excluded.manifestacao = 'nenhuma' then d.manifestacao else excluded.manifestacao end,
    emitente_nome = excluded.emitente_nome, emitente_documento = excluded.emitente_documento, data_emissao = excluded.data_emissao,
    cancelada_em = excluded.cancelada_em, cancelamento_motivo = excluded.cancelamento_motivo, carta_correcao_em = excluded.carta_correcao_em,
    estado = excluded.estado, motivo_estado = excluded.motivo_estado, bruto = excluded.bruto, atualizada_em = now()
  where excluded.versao >= d.versao;
  get diagnostics v_n = row_count;
  return v_n;
end $$;

-- A maior versão lida só sobe. Falha se a configuração mudou no meio da rodada (outro ambiente): é melhor parar do que anotar a versão errada.
create or replace function public.emissor_versao_avancar(p_empresa text, p_ambiente text, p_versao bigint) returns bigint
language plpgsql security definer set search_path = public, pg_temp as $$
declare v bigint;
begin
  update public.emissor_empresas set versao_lida = greatest(versao_lida, coalesce(p_versao, 0))
   where empresa = p_empresa and ambiente = p_ambiente returning versao_lida into v;
  if not found then raise exception 'FO010: A configuração da empresa mudou durante a rodada.'; end if;
  return v;
end $$;

-- As notas que precisam de ciência: autorizadas, legíveis, da empresa, sem manifestação, sem recusa definitiva e com tentativas (3, como no núcleo da função de servidor).
create or replace function public.emissor_sem_ciencia(p_empresa text, p_ambiente text, p_limite integer) returns setof text
language sql stable security definer set search_path = public, pg_temp as $$
  select d.chave from public.emissor_documentos d
   where d.empresa = p_empresa and d.ambiente = p_ambiente and d.estado = 'recebida' and d.situacao = 'autorizada' and d.manifestacao = 'nenhuma'
     and d.ciencia_em is null and not d.ciencia_definitiva and d.ciencia_tentativas < 3
   order by d.data_emissao nulls last, d.chave limit greatest(coalesce(p_limite, 0), 0)
$$;

create or replace function public.emissor_registrar_ciencia(p_empresa text, p_ambiente text, p_chave text, p_ok boolean, p_erro text, p_definitivo boolean) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if coalesce(p_ok, false) then
    update public.emissor_documentos set ciencia_em = now(), ciencia_erro = null, atualizada_em = now(),
           manifestacao = case when manifestacao = 'nenhuma' then 'ciencia' else manifestacao end
     where empresa = p_empresa and ambiente = p_ambiente and chave = p_chave;
  else
    update public.emissor_documentos set ciencia_tentativas = ciencia_tentativas + 1, ciencia_erro = left(coalesce(p_erro, ''), 500),
           ciencia_definitiva = ciencia_definitiva or coalesce(p_definitivo, false), atualizada_em = now()
     where empresa = p_empresa and ambiente = p_ambiente and chave = p_chave;
  end if;
  if not found then raise exception 'FO020: Nota não encontrada para registrar a ciência.'; end if;
end $$;

-- As notas que já têm manifestação e ainda não têm o XML (24 tentativas, como no núcleo da função de servidor: uma por rodada, cerca de um dia).
create or replace function public.emissor_sem_xml(p_empresa text, p_ambiente text, p_limite integer) returns setof text
language sql stable security definer set search_path = public, pg_temp as $$
  select d.chave from public.emissor_documentos d
   where d.empresa = p_empresa and d.ambiente = p_ambiente and d.estado = 'recebida' and d.situacao = 'autorizada' and d.manifestacao <> 'nenhuma'
     and d.xml_em is null and d.xml_tentativas < 24
   order by d.data_emissao nulls last, d.chave limit greatest(coalesce(p_limite, 0), 0)
$$;

create or replace function public.emissor_gravar_xml(p_empresa text, p_ambiente text, p_chave text, p_xml text) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_id uuid;
begin
  if p_xml is null or length(p_xml) < 100 or length(p_xml) > 5000000 then raise exception 'FO030: O XML veio vazio ou grande demais.'; end if;
  select id into v_id from public.emissor_documentos where empresa = p_empresa and ambiente = p_ambiente and chave = p_chave;
  if not found then raise exception 'FO031: Nota não encontrada para guardar o XML.'; end if;
  insert into public.emissor_documentos_xml (documento_id, xml, tamanho) values (v_id, p_xml, octet_length(p_xml))
  on conflict (documento_id) do update set xml = excluded.xml, tamanho = excluded.tamanho, guardado_em = now();
  update public.emissor_documentos set xml_em = now(), xml_erro = null, atualizada_em = now() where id = v_id;
end $$;

create or replace function public.emissor_registrar_tentativa_xml(p_empresa text, p_ambiente text, p_chave text, p_erro text) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  update public.emissor_documentos set xml_tentativas = xml_tentativas + 1, xml_erro = left(p_erro, 500), atualizada_em = now()
   where empresa = p_empresa and ambiente = p_ambiente and chave = p_chave;
  if not found then raise exception 'FO032: Nota não encontrada para registrar a tentativa do XML.'; end if;
end $$;

-- O que ficou da rodada: o painel de saúde lê daqui. As linhas de emissor_rodadas não são apagadas (são cerca de 14 por empresa por dia, na rotina de hora em hora das 7h às 20h).
create or replace function public.emissor_registrar_leitura(p_empresa text, p_ambiente text, p_ok boolean, p_erro text, p_versao bigint, p_resumo text, p_chamadas integer) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  update public.emissor_empresas set ultima_leitura_em = now(), ultima_leitura_ok = coalesce(p_ok, false), ultima_leitura_erro = left(p_erro, 500), ultima_leitura_resumo = left(p_resumo, 500),
         rodando_desde = null
   where empresa = p_empresa;
  if not found then raise exception 'FO040: Empresa não cadastrada na configuração do emissor.'; end if;
  insert into public.emissor_rodadas (empresa, ambiente, ok, erro, resumo, chamadas, versao)
  values (p_empresa, p_ambiente, coalesce(p_ok, false), left(p_erro, 500), left(p_resumo, 500), p_chamadas, p_versao);
end $$;

-- Trava contra duas rodadas ao mesmo tempo (a rotina da hora e o botão "Ler agora"): só entra empresa LIGADA que não tenha outra rodada nos últimos 10 minutos.
-- Toda rodada termina em emissor_registrar_leitura, que solta a trava; a que caiu no meio solta sozinha em 10 minutos.
create or replace function public.emissor_rodada_iniciar(p_empresa text) returns boolean
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_ok boolean;
begin
  update public.emissor_empresas set rodando_desde = now()
   where empresa = p_empresa and receber and (rodando_desde is null or rodando_desde < now() - interval '10 minutes')
  returning true into v_ok;
  return coalesce(v_ok, false);
end $$;

revoke all on function public.emissor_data_segura(text) from public, anon, authenticated;
revoke all on function public.emissor_documentos_gravar(text, jsonb) from public, anon, authenticated;
revoke all on function public.emissor_versao_avancar(text, text, bigint) from public, anon, authenticated;
revoke all on function public.emissor_sem_ciencia(text, text, integer) from public, anon, authenticated;
revoke all on function public.emissor_registrar_ciencia(text, text, text, boolean, text, boolean) from public, anon, authenticated;
revoke all on function public.emissor_sem_xml(text, text, integer) from public, anon, authenticated;
revoke all on function public.emissor_gravar_xml(text, text, text, text) from public, anon, authenticated;
revoke all on function public.emissor_registrar_tentativa_xml(text, text, text, text) from public, anon, authenticated;
revoke all on function public.emissor_registrar_leitura(text, text, boolean, text, bigint, text, integer) from public, anon, authenticated;
grant execute on function public.emissor_data_segura(text) to service_role;
revoke all on function public.emissor_rodada_iniciar(text) from public, anon, authenticated;
grant execute on function public.emissor_rodada_iniciar(text) to service_role;
grant execute on function public.emissor_documentos_gravar(text, jsonb) to service_role;
grant execute on function public.emissor_versao_avancar(text, text, bigint) to service_role;
grant execute on function public.emissor_sem_ciencia(text, text, integer) to service_role;
grant execute on function public.emissor_registrar_ciencia(text, text, text, boolean, text, boolean) to service_role;
grant execute on function public.emissor_sem_xml(text, text, integer) to service_role;
grant execute on function public.emissor_gravar_xml(text, text, text, text) to service_role;
grant execute on function public.emissor_registrar_tentativa_xml(text, text, text, text) to service_role;
grant execute on function public.emissor_registrar_leitura(text, text, boolean, text, bigint, text, integer) to service_role;

-- ── 5. As funções da tela ────────────────────────────────────────────────────────────────────────────────────────────────────────
-- Configurar uma empresa: SÓ o Admin. Trocar o ambiente zera a versão lida e DESLIGA o recebimento (a pessoa liga de novo, de propósito, no ambiente novo).
-- `atualizado_em` é o carimbo que a tela leu: se outra pessoa mexeu antes, a função recusa e a tela lê de novo.
create or replace function public.emissor_empresa_gravar(p jsonb) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_e public.emissor_empresas%rowtype;
  v_amb text;
begin
  if not (select public.eh_admin()) then raise exception 'FE001: Só o Admin muda a configuração do emissor.'; end if;
  select * into v_e from public.emissor_empresas where empresa = p->>'empresa' for update;
  if not found then raise exception 'FE002: Empresa não cadastrada na configuração do emissor.'; end if;
  if p ? 'atualizado_em' and (p->>'atualizado_em')::timestamptz is distinct from v_e.atualizado_em then
    raise exception 'FE003: Outra pessoa mudou esta configuração antes. Leia de novo.';
  end if;
  v_amb := coalesce(nullif(p->>'ambiente', ''), v_e.ambiente);
  if v_amb not in ('homologacao', 'producao') then raise exception 'FE004: Ambiente inválido.'; end if;
  update public.emissor_empresas set
    ambiente = v_amb,
    receber = case when v_amb <> v_e.ambiente then false when p ? 'receber' then coalesce((p->>'receber')::boolean, false) else v_e.receber end,
    ciencia_automatica = case when p ? 'ciencia_automatica' then coalesce((p->>'ciencia_automatica')::boolean, false) else v_e.ciencia_automatica end,
    versao_lida = case when v_amb <> v_e.ambiente then 0 else v_e.versao_lida end,
    atualizado_em = now(), atualizado_por_id = (select public.usuario_atual_id())
  where empresa = v_e.empresa returning * into v_e;
  return to_jsonb(v_e);
end $$;

-- Marcar notas como já levadas para as notas de entrada (a tela chama DEPOIS de guardá-las). Só produção: a nota de teste nunca entra no que vale. Quem tem a mesma permissão de lançar.
create or replace function public.emissor_marcar_trazidas(p_chaves text[]) returns integer
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_n integer;
begin
  if not ((select public.tem_alguma_aba(array['fiscal', 'financeiro', 'compras'])) and (select public.pode_ver_valores())) then
    raise exception 'FM001: Você não tem permissão para lançar notas de entrada.';
  end if;
  update public.emissor_documentos set trazida_em = now(), trazida_por_id = (select public.usuario_atual_id()), atualizada_em = now()
   where chave = any(coalesce(p_chaves, '{}'::text[])) and ambiente = 'producao' and estado = 'recebida' and trazida_em is null;
  get diagnostics v_n = row_count;
  return v_n;
end $$;

-- Quem pode apertar "Ler agora" (a função de servidor repete esta pergunta com o crachá de quem chamou: o gate de login sozinho aceita até a chave pública).
create or replace function public.emissor_pode_rodar() returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select (select public.eh_admin()) or (select public.tem_alguma_aba(array['fiscal']))
$$;

revoke all on function public.emissor_pode_rodar() from public, anon;
grant execute on function public.emissor_pode_rodar() to authenticated;
revoke all on function public.emissor_empresa_gravar(jsonb) from public, anon;
revoke all on function public.emissor_marcar_trazidas(text[]) from public, anon;
grant execute on function public.emissor_empresa_gravar(jsonb) to authenticated;
grant execute on function public.emissor_marcar_trazidas(text[]) to authenticated;
