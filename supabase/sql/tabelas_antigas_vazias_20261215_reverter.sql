-- REVERSÃO de tabelas_antigas_vazias_20261215.sql (15/12/2026): recria as 6 tabelas vazias, as funções de gatilho, as linhas do registro pessoa_colunas e devolve
-- renomear_opl e op_excluir_conferir como eram. A estrutura foi lida do próprio banco antes da remoção (colunas, restrições, índices, gatilhos, RLS e concessões).
-- As tabelas estavam VAZIAS (contagem feita em 15/12/2026): não há dado a restaurar.
-- Rode fora do horário de uso (cria tabelas e troca duas funções; leva segundos).

-- ===== 1) funções de gatilho das tabelas (cada uma é usada só pelo gatilho da própria tabela) =====
CREATE OR REPLACE FUNCTION public.pessoa_trg_chicotes_fabricacao()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
      declare s record; o_txt text; o_id uuid;
      begin
        if TG_OP = 'UPDATE' then o_txt := OLD.criado_por; o_id := OLD.criado_por_pessoa_id; else o_txt := null; o_id := null; end if;
        select * into s from public.pessoa_sincronizar(TG_OP = 'INSERT', o_txt, NEW.criado_por, o_id, NEW.criado_por_pessoa_id, 'fixo');
        NEW.criado_por := s.txt; NEW.criado_por_pessoa_id := s.pid;

        if TG_OP = 'UPDATE' then o_txt := OLD.criado_por_nome; o_id := OLD.criado_por_nome_pessoa_id; else o_txt := null; o_id := null; end if;
        select * into s from public.pessoa_sincronizar(TG_OP = 'INSERT', o_txt, NEW.criado_por_nome, o_id, NEW.criado_por_nome_pessoa_id, 'nome');
        NEW.criado_por_nome := s.txt; NEW.criado_por_nome_pessoa_id := s.pid;
       return NEW; end $function$;

CREATE OR REPLACE FUNCTION public.pessoa_trg_expedicao_envios()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
      declare s record; o_txt text; o_id uuid;
      begin
        if TG_OP = 'UPDATE' then o_txt := OLD.criado_por; o_id := OLD.criado_por_pessoa_id; else o_txt := null; o_id := null; end if;
        select * into s from public.pessoa_sincronizar(TG_OP = 'INSERT', o_txt, NEW.criado_por, o_id, NEW.criado_por_pessoa_id, 'fixo');
        NEW.criado_por := s.txt; NEW.criado_por_pessoa_id := s.pid;

        if TG_OP = 'UPDATE' then o_txt := OLD.criado_por_nome; o_id := OLD.criado_por_nome_pessoa_id; else o_txt := null; o_id := null; end if;
        select * into s from public.pessoa_sincronizar(TG_OP = 'INSERT', o_txt, NEW.criado_por_nome, o_id, NEW.criado_por_nome_pessoa_id, 'nome');
        NEW.criado_por_nome := s.txt; NEW.criado_por_nome_pessoa_id := s.pid;
       return NEW; end $function$;

CREATE OR REPLACE FUNCTION public.pessoa_trg_pcp_pedidos_chicotes()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
      declare s record; o_txt text; o_id uuid;
      begin
        if TG_OP = 'UPDATE' then o_txt := OLD.criado_por; o_id := OLD.criado_por_pessoa_id; else o_txt := null; o_id := null; end if;
        select * into s from public.pessoa_sincronizar(TG_OP = 'INSERT', o_txt, NEW.criado_por, o_id, NEW.criado_por_pessoa_id, 'fixo');
        NEW.criado_por := s.txt; NEW.criado_por_pessoa_id := s.pid;

        if TG_OP = 'UPDATE' then o_txt := OLD.criado_por_nome; o_id := OLD.criado_por_nome_pessoa_id; else o_txt := null; o_id := null; end if;
        select * into s from public.pessoa_sincronizar(TG_OP = 'INSERT', o_txt, NEW.criado_por_nome, o_id, NEW.criado_por_nome_pessoa_id, 'nome');
        NEW.criado_por_nome := s.txt; NEW.criado_por_nome_pessoa_id := s.pid;
       return NEW; end $function$;

CREATE OR REPLACE FUNCTION public.pessoa_trg_serralheria_demandas()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
      declare s record; o_txt text; o_id uuid;
      begin
        if TG_OP = 'UPDATE' then o_txt := OLD.criado_por; o_id := OLD.criado_por_pessoa_id; else o_txt := null; o_id := null; end if;
        select * into s from public.pessoa_sincronizar(TG_OP = 'INSERT', o_txt, NEW.criado_por, o_id, NEW.criado_por_pessoa_id, 'fixo');
        NEW.criado_por := s.txt; NEW.criado_por_pessoa_id := s.pid;

        if TG_OP = 'UPDATE' then o_txt := OLD.criado_por_nome; o_id := OLD.criado_por_nome_pessoa_id; else o_txt := null; o_id := null; end if;
        select * into s from public.pessoa_sincronizar(TG_OP = 'INSERT', o_txt, NEW.criado_por_nome, o_id, NEW.criado_por_nome_pessoa_id, 'nome');
        NEW.criado_por_nome := s.txt; NEW.criado_por_nome_pessoa_id := s.pid;

        if TG_OP = 'UPDATE' then o_txt := OLD.responsavel_nome; o_id := OLD.responsavel_nome_pessoa_id; else o_txt := null; o_id := null; end if;
        select * into s from public.pessoa_sincronizar(TG_OP = 'INSERT', o_txt, NEW.responsavel_nome, o_id, NEW.responsavel_nome_pessoa_id, 'nome');
        NEW.responsavel_nome := s.txt; NEW.responsavel_nome_pessoa_id := s.pid;
       return NEW; end $function$;

CREATE OR REPLACE FUNCTION public.pessoa_trg_serralheria_trabalhos()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
      declare s record; o_txt text; o_id uuid;
      begin
        if TG_OP = 'UPDATE' then o_txt := OLD.criado_por; o_id := OLD.criado_por_pessoa_id; else o_txt := null; o_id := null; end if;
        select * into s from public.pessoa_sincronizar(TG_OP = 'INSERT', o_txt, NEW.criado_por, o_id, NEW.criado_por_pessoa_id, 'fixo');
        NEW.criado_por := s.txt; NEW.criado_por_pessoa_id := s.pid;

        if TG_OP = 'UPDATE' then o_txt := OLD.criado_por_nome; o_id := OLD.criado_por_nome_pessoa_id; else o_txt := null; o_id := null; end if;
        select * into s from public.pessoa_sincronizar(TG_OP = 'INSERT', o_txt, NEW.criado_por_nome, o_id, NEW.criado_por_nome_pessoa_id, 'nome');
        NEW.criado_por_nome := s.txt; NEW.criado_por_nome_pessoa_id := s.pid;
       return NEW; end $function$;

-- quem executa: só o dono e a chave de serviço (a concessão que existia)
revoke all on function public.pessoa_trg_chicotes_fabricacao(), public.pessoa_trg_expedicao_envios(), public.pessoa_trg_pcp_pedidos_chicotes(),
                       public.pessoa_trg_serralheria_demandas(), public.pessoa_trg_serralheria_trabalhos() from public, anon, authenticated;
grant execute on function public.pessoa_trg_chicotes_fabricacao(), public.pessoa_trg_expedicao_envios(), public.pessoa_trg_pcp_pedidos_chicotes(),
                          public.pessoa_trg_serralheria_demandas(), public.pessoa_trg_serralheria_trabalhos() to service_role;

-- ===== 2) as tabelas =====
create table public.chicotes_fabricacao (
  id uuid default gen_random_uuid() not null,
  numero_pedido character varying(255),
  opl character varying(255),
  descricao_chicote text,
  quantidade numeric,
  status_chicote character varying(255) default 'Pendente'::character varying,
  data_prevista_entrega timestamp with time zone,
  data_entrega_real timestamp with time zone,
  criado_por character varying(255),
  criado_por_nome character varying(255),
  observacoes text,
  data_criacao timestamp with time zone default now(),
  data_atualizacao timestamp with time zone,
  criado_por_pessoa_id uuid,
  criado_por_nome_pessoa_id uuid
);
alter table public.chicotes_fabricacao add constraint chicotes_fabricacao_pkey PRIMARY KEY (id);
CREATE UNIQUE INDEX idx_chicotes_numero ON public.chicotes_fabricacao USING btree (numero_pedido) WHERE (numero_pedido IS NOT NULL);
CREATE INDEX idx_chicotes_opl ON public.chicotes_fabricacao USING btree (opl);
CREATE INDEX idx_chicotes_status ON public.chicotes_fabricacao USING btree (status_chicote);
CREATE TRIGGER pessoa_sincronizar_ids BEFORE INSERT OR UPDATE ON public.chicotes_fabricacao FOR EACH ROW EXECUTE FUNCTION pessoa_trg_chicotes_fabricacao();
alter table public.chicotes_fabricacao enable row level security;
grant all on table public.chicotes_fabricacao to authenticated, service_role;

create table public.expedicao_envios (
  id uuid default gen_random_uuid() not null,
  opl character varying(255),
  chassi character varying(255),
  cliente_nome character varying(255),
  transportadora character varying(255),
  data_saida timestamp with time zone,
  data_prevista_entrega timestamp with time zone,
  data_entrega_real timestamp with time zone,
  status_envio character varying(255) default 'Em Trânsito'::character varying,
  nome_recebedor character varying(255),
  criado_por character varying(255),
  criado_por_nome character varying(255),
  observacoes text,
  data_criacao timestamp with time zone default now(),
  data_atualizacao timestamp with time zone,
  criado_por_pessoa_id uuid,
  criado_por_nome_pessoa_id uuid
);
alter table public.expedicao_envios add constraint expedicao_envios_pkey PRIMARY KEY (id);
CREATE INDEX idx_expedicao_chassi ON public.expedicao_envios USING btree (chassi);
CREATE INDEX idx_expedicao_opl ON public.expedicao_envios USING btree (opl);
CREATE INDEX idx_expedicao_status ON public.expedicao_envios USING btree (status_envio);
CREATE TRIGGER pessoa_sincronizar_ids BEFORE INSERT OR UPDATE ON public.expedicao_envios FOR EACH ROW EXECUTE FUNCTION pessoa_trg_expedicao_envios();
alter table public.expedicao_envios enable row level security;
grant all on table public.expedicao_envios to authenticated, service_role;

create table public.kpis_setores (
  id uuid default gen_random_uuid() not null,
  setor character varying(255),
  metrica character varying(255),
  valor numeric,
  percentual numeric,
  data_calculo timestamp with time zone default now(),
  mes_ano character varying(10)
);
alter table public.kpis_setores add constraint kpis_setores_pkey PRIMARY KEY (id);
CREATE INDEX idx_kpis_mes ON public.kpis_setores USING btree (mes_ano);
CREATE INDEX idx_kpis_setor ON public.kpis_setores USING btree (setor);
alter table public.kpis_setores enable row level security;
grant all on table public.kpis_setores to authenticated, service_role;

create table public.pcp_pedidos_chicotes (
  id uuid default gen_random_uuid() not null,
  numero_pedido character varying(255),
  opl character varying(255),
  descricao_chicote text,
  quantidade numeric,
  data_prevista_entrega timestamp with time zone,
  data_entrega_real timestamp with time zone,
  status_chicote character varying(255) default 'Pendente'::character varying,
  criado_por character varying(255),
  criado_por_nome character varying(255),
  criado_por_setor character varying(255),
  observacoes text,
  data_criacao timestamp with time zone default now(),
  data_atualizacao timestamp with time zone,
  data_solicitacao timestamp with time zone,
  data_conclusao timestamp with time zone,
  tempo_chicotes_horas numeric,
  status_execucao character varying(50) default 'Pendente'::character varying,
  criado_por_pessoa_id uuid,
  criado_por_nome_pessoa_id uuid
);
alter table public.pcp_pedidos_chicotes add constraint pcp_pedidos_chicotes_pkey PRIMARY KEY (id);
CREATE UNIQUE INDEX idx_pedido_chicotes_numero ON public.pcp_pedidos_chicotes USING btree (numero_pedido) WHERE (numero_pedido IS NOT NULL);
CREATE INDEX idx_pedido_chicotes_opl ON public.pcp_pedidos_chicotes USING btree (opl);
CREATE INDEX idx_pedido_chicotes_status ON public.pcp_pedidos_chicotes USING btree (status_chicote);
CREATE INDEX idx_tempo_chicotes ON public.pcp_pedidos_chicotes USING btree (tempo_chicotes_horas);
CREATE TRIGGER pessoa_sincronizar_ids BEFORE INSERT OR UPDATE ON public.pcp_pedidos_chicotes FOR EACH ROW EXECUTE FUNCTION pessoa_trg_pcp_pedidos_chicotes();
alter table public.pcp_pedidos_chicotes enable row level security;
grant all on table public.pcp_pedidos_chicotes to authenticated, service_role;

create table public.serralheria_demandas (
  id uuid default gen_random_uuid() not null,
  numero_demanda character varying,
  opl character varying,
  chassi character varying,
  descricao text not null,
  quantidade numeric default 1,
  prioridade character varying default 'Normal'::character varying,
  status character varying default 'Pendente'::character varying,
  data_abertura timestamp with time zone default now(),
  data_inicio timestamp with time zone,
  data_conclusao timestamp with time zone,
  tempo_execucao_horas numeric,
  responsavel_nome character varying,
  criado_por character varying,
  criado_por_nome character varying,
  observacoes_execucao text,
  logs_demanda jsonb default '[]'::jsonb,
  updated_at timestamp with time zone default now(),
  criado_por_pessoa_id uuid,
  criado_por_nome_pessoa_id uuid,
  responsavel_nome_pessoa_id uuid
);
alter table public.serralheria_demandas add constraint serralheria_demandas_numero_demanda_key UNIQUE (numero_demanda);
alter table public.serralheria_demandas add constraint serralheria_demandas_pkey PRIMARY KEY (id);
CREATE TRIGGER pessoa_sincronizar_ids BEFORE INSERT OR UPDATE ON public.serralheria_demandas FOR EACH ROW EXECUTE FUNCTION pessoa_trg_serralheria_demandas();
alter table public.serralheria_demandas enable row level security;
grant all on table public.serralheria_demandas to authenticated, service_role;

create table public.serralheria_trabalhos (
  id uuid default gen_random_uuid() not null,
  numero_pedido character varying(255),
  opl character varying(255),
  descricao_trabalho text,
  quantidade numeric,
  peso_kg numeric,
  status_serralheria character varying(255) default 'Fila de Espera'::character varying,
  data_prevista_entrega timestamp with time zone,
  data_entrega_real timestamp with time zone,
  criado_por character varying(255),
  criado_por_nome character varying(255),
  observacoes text,
  data_criacao timestamp with time zone default now(),
  data_atualizacao timestamp with time zone,
  criado_por_pessoa_id uuid,
  criado_por_nome_pessoa_id uuid
);
alter table public.serralheria_trabalhos add constraint serralheria_trabalhos_pkey PRIMARY KEY (id);
CREATE UNIQUE INDEX idx_serralheria_numero ON public.serralheria_trabalhos USING btree (numero_pedido) WHERE (numero_pedido IS NOT NULL);
CREATE INDEX idx_serralheria_opl ON public.serralheria_trabalhos USING btree (opl);
CREATE INDEX idx_serralheria_status ON public.serralheria_trabalhos USING btree (status_serralheria);
CREATE TRIGGER pessoa_sincronizar_ids BEFORE INSERT OR UPDATE ON public.serralheria_trabalhos FOR EACH ROW EXECUTE FUNCTION pessoa_trg_serralheria_trabalhos();
alter table public.serralheria_trabalhos enable row level security;
grant all on table public.serralheria_trabalhos to authenticated, service_role;

-- ===== 3) o registro de colunas de pessoa (11 linhas) =====
insert into public.pessoa_colunas (tabela, coluna, id_coluna, tipo) values
  ('chicotes_fabricacao', 'criado_por', 'criado_por_pessoa_id', 'fixo'),
  ('chicotes_fabricacao', 'criado_por_nome', 'criado_por_nome_pessoa_id', 'nome'),
  ('expedicao_envios', 'criado_por', 'criado_por_pessoa_id', 'fixo'),
  ('expedicao_envios', 'criado_por_nome', 'criado_por_nome_pessoa_id', 'nome'),
  ('pcp_pedidos_chicotes', 'criado_por', 'criado_por_pessoa_id', 'fixo'),
  ('pcp_pedidos_chicotes', 'criado_por_nome', 'criado_por_nome_pessoa_id', 'nome'),
  ('serralheria_demandas', 'criado_por', 'criado_por_pessoa_id', 'fixo'),
  ('serralheria_demandas', 'criado_por_nome', 'criado_por_nome_pessoa_id', 'nome'),
  ('serralheria_demandas', 'responsavel_nome', 'responsavel_nome_pessoa_id', 'nome'),
  ('serralheria_trabalhos', 'criado_por', 'criado_por_pessoa_id', 'fixo'),
  ('serralheria_trabalhos', 'criado_por_nome', 'criado_por_nome_pessoa_id', 'nome');

-- ===== 4) as duas funções como eram (definições lidas do banco antes da remoção) =====
CREATE OR REPLACE FUNCTION public.renomear_opl(p_opl_id uuid, p_novo text, p_email text, p_incluir_desmembradas boolean DEFAULT true)
 RETURNS jsonb
 LANGUAGE plpgsql
AS $function$
declare
  refs constant text[] := array[
    'agendamentos_manutencao.numero_opl', 'ajustes_trabalhos.opl', 'ajustes_trabalhos.opl_referencia',
    'chicotes_fabricacao.opl', 'compras_requisicoes.opl', 'cotacoes_precos.opl_numero',
    'cotacoes_propostas.opl_numero', 'cq_auditorias.numero_opl', 'cq_auditorias.opl',
    'crm_vendas.numero_op', 'demandas_setoriais.numero_opl', 'demandas_setoriais.opl',
    'engenharia_desenvolvimento.numero_opl', 'engenharia_horas_tarefas.numero_opl',
    'expedicao_envios.opl', 'kiting_checklist.opl', 'laboratorio_equipamentos.opl',
    'licitacao_pedidos.opl', 'logs_movimentacao_opl.numero_opl', 'mkt_intervencoes.numero_opl',
    'mkt_pedidos_registro.numero_opl', 'opl_anexos.opl_numero', 'pcp_pedidos_chicotes.opl',
    'pcp_pedidos_compra.opl', 'pcp_pedidos_serralheria.opl', 'qualidade_checklists.opl',
    'serralheria_demandas.opl', 'serralheria_trabalhos.opl', 'veiculos_nfc.opl_numero',
    'vistorias_patio.opl', 'vouchers_servico.numero_pvop'
  ];
  v_perfil text; v_nome text; v_flag boolean;
  v_antigo text;
  v_novo text := trim(coalesce(p_novo, ''));
  v_ref text; v_n int; v_refs int := 0; v_ops int := 0; v_colisao text;
  r record;
begin
  select perfil, nome, coalesce(pode_alterar_numero_op, false) into v_perfil, v_nome, v_flag
    from auth_usuarios where lower(email) = lower(trim(coalesce(p_email, ''))) and ativo;
  if v_perfil is null or not (v_perfil = 'Admin' or v_perfil ilike 'gerente%' or v_perfil in ('Comercial', 'CRM', 'Licitações') or v_flag) then
    raise exception 'Somente administradores, gerentes e as equipes de Comercial e Licitações e quem recebeu essa permissão podem alterar o número da OP.';
  end if;

  select opl into v_antigo from oples where id = p_opl_id for update;
  if v_antigo is null then raise exception 'OP não encontrada.'; end if;
  if v_novo = '' then raise exception 'Informe o novo número da OP.'; end if;
  if v_novo = trim(v_antigo) then raise exception 'O número novo é igual ao atual.'; end if;

  create temp table if not exists _renomear_opl (id uuid, antigo text, novo text) on commit drop;
  truncate _renomear_opl;
  insert into _renomear_opl values (p_opl_id, v_antigo, v_novo);
  if p_incluir_desmembradas and v_antigo !~ '/[0-9]+$' then
    insert into _renomear_opl
      select id, opl, v_novo || substring(opl from length(v_antigo) + 1)
        from oples
       where id <> p_opl_id
         and left(opl, length(v_antigo)) = v_antigo
         and substring(opl from length(v_antigo) + 1) ~ '^/[0-9]+$';
  end if;

  select x.novo into v_colisao
    from _renomear_opl x join oples o on trim(o.opl) = trim(x.novo)
   where o.id not in (select id from _renomear_opl) limit 1;
  if v_colisao is not null then
    raise exception 'Já existe uma OP com o número %.', v_colisao;
  end if;

  for r in select * from _renomear_opl loop
    update oples set opl = r.novo, data_atualizacao = now() where id = r.id;
    v_ops := v_ops + 1;
    foreach v_ref in array refs loop
      execute format('update public.%I set %I = $1 where trim(%I::text) = trim($2)',
                     split_part(v_ref, '.', 1), split_part(v_ref, '.', 2), split_part(v_ref, '.', 2))
        using r.novo, r.antigo;
      get diagnostics v_n = row_count;
      v_refs := v_refs + v_n;
    end loop;
    update pcp_fretes set vinculo_desc = replace(vinculo_desc, trim(r.antigo), r.novo)
     where vinculo_id = r.id and vinculo_desc like '%' || trim(r.antigo) || '%';
    get diagnostics v_n = row_count;
    v_refs := v_refs + v_n;

    insert into logs_movimentacao_opl (opl_id, numero_opl, setor, evento, status_anterior, status_novo,
                                       usuario_nome, usuario_email, usuario_setor, data_hora)
    select r.id, r.novo, v_perfil,
           'Número da OP alterado de ' || trim(r.antigo) || ' para ' || r.novo || ' por ' || coalesce(v_nome, p_email) || '.',
           o.status_geral, o.status_geral, coalesce(v_nome, p_email), p_email, v_perfil, now()
      from oples o where o.id = r.id;
  end loop;

  return jsonb_build_object('antigo', trim(v_antigo), 'novo', v_novo, 'ops', v_ops, 'referencias', v_refs);
end $function$;

CREATE OR REPLACE FUNCTION public.op_excluir_conferir(p_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  o record; bloq text[] := '{}'; desl text[] := '{}'; avis text[] := '{}'; n int; lista text;
begin
  select * into o from public.oples where id = p_id;
  if not found then return jsonb_build_object('erro', 'OP não encontrada (pode já ter sido excluída).'); end if;

  if o.data_emissao_nf is not null or o.status_geral in ('Faturado', 'Faturado e Disponivel para Entrega') then
    bloq := bloq || 'Nota fiscal emitida: a OP já foi faturada.'::text;
  end if;
  select count(*) into n from public.op_remessas where opl_id = p_id and not coalesce(cancelada, false);
  if n > 0 then bloq := bloq || format('%s remessa(s) registrada(s) (envio parcial). Cancele as remessas antes.', n); end if;
  select count(*), string_agg(coalesce(transportadora, 'frete'), ', ') into n, lista from public.pcp_fretes
   where vinculo_id = p_id and status in ('Em Trânsito', 'Entregue');
  if n > 0 then bloq := bloq || format('%s frete(s) já saiu/saíram (%s).', n, lista); end if;
  select count(*), string_agg(coalesce(numero_oc, numero_pedido), ', ') into n, lista from public.pcp_pedidos_compra
   where ((vinculo_tipo = 'op' and vinculo_id = p_id::text) or (vinculo_id is null and opl = o.opl))
     and (status_compra = 'Recebido' or coletado_em is not null);
  if n > 0 then bloq := bloq || format('%s compra(s) já recebida(s): %s.', n, lista); end if;

  select count(*) into n from public.estoque_reservas where opl_id = p_id and situacao = 'reservada';
  if n > 0 then desl := desl || format('%s reserva(s) de estoque liberada(s)', n); end if;
  select count(*) into n from public.demandas_setoriais
   where (opl_id = p_id or (opl_id is null and numero_opl = o.opl)) and status in ('Pendente', 'Em Andamento');
  if n > 0 then desl := desl || format('%s demanda(s) de setor em aberto cancelada(s)', n); end if;
  select count(*) into n from public.pcp_fretes where vinculo_id = p_id and status = 'Cotação';
  if n > 0 then desl := desl || format('%s frete(s) em cotação cancelado(s)', n); end if;
  select count(*) into n from public.viagens where p_id = any(op_ids) and status not in ('finalizada', 'nao_aprovada');
  if n > 0 then desl := desl || format('%s viagem(ns) ligada(s): quem aprova viagens é avisado e confere se ainda faz sentido', n); end if;

  select count(*), string_agg(coalesce(numero_oc, numero_pedido), ', ') into n, lista from public.pcp_pedidos_compra
   where ((vinculo_tipo = 'op' and vinculo_id = p_id::text) or (vinculo_id is null and opl = o.opl))
     and status_compra not in ('Recebido', 'Descartada') and coletado_em is null;
  if n > 0 then avis := avis || format('%s compra(s) em andamento continuam no Compras (%s): cancele lá se for o caso', n, lista); end if;
  select count(*) into n from public.estoque_movimentos where vinculo_tipo = 'op' and vinculo_id = p_id::text and tipo = 'saida';
  if n > 0 then avis := avis || format('material já baixado do estoque (%s movimento(s)): a baixa NÃO volta sozinha', n); end if;
  select count(*) into n from public.pcp_pedidos_serralheria where opl = o.opl and data_conclusao is null;
  if n > 0 then avis := avis || format('%s pedido(s) de serralheria em aberto continuam na fila', n); end if;
  select count(*) into n from public.pcp_pedidos_chicotes where opl = o.opl and data_conclusao is null;
  if n > 0 then avis := avis || format('%s pedido(s) de chicotes em aberto continuam na fila', n); end if;
  select count(*) into n from public.agendamentos_manutencao where opl_id = p_id;
  if n > 0 then avis := avis || format('%s agendamento(s) de manutenção continuam na agenda', n); end if;

  return jsonb_build_object('opl', o.opl, 'status', o.status_geral, 'bloqueios', to_jsonb(bloq), 'desligados', to_jsonb(desl), 'avisos', to_jsonb(avis));
end $function$;
