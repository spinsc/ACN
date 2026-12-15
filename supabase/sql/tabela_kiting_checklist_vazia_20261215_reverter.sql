-- REVERSÃO de tabela_kiting_checklist_vazia_20261215.sql: recria a tabela vazia (com a chave estrangeira para oples), a função de gatilho, as 2 linhas do registro
-- pessoa_colunas e devolve a kiting_checklist à lista do renomear_opl. A tabela estava VAZIA (contagem de 15/12/2026): não há dado a restaurar.
-- A estrutura é a que o banco tinha antes (lida em 15/12/2026). Rode fora do horário (a chave estrangeira toma um bloqueio curto em `oples`).

CREATE OR REPLACE FUNCTION public.pessoa_trg_kiting_checklist()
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
revoke all on function public.pessoa_trg_kiting_checklist() from public, anon, authenticated;
grant execute on function public.pessoa_trg_kiting_checklist() to service_role;

create table public.kiting_checklist (
  id uuid default gen_random_uuid() not null,
  opl_id uuid,
  opl character varying(255),
  chassi character varying(255),
  estrutura boolean default false,
  eletrica boolean default false,
  hidraulica boolean default false,
  fixadores boolean default false,
  data_criacao timestamp with time zone default now(),
  data_atualizacao timestamp with time zone,
  criado_por character varying(255),
  criado_por_nome character varying(255),
  status character varying(255) default 'Em Espera'::character varying,
  criado_por_pessoa_id uuid,
  criado_por_nome_pessoa_id uuid
);
alter table public.kiting_checklist add constraint kiting_checklist_pkey PRIMARY KEY (id);
alter table public.kiting_checklist add constraint kiting_checklist_opl_id_fkey FOREIGN KEY (opl_id) REFERENCES oples(id) ON DELETE CASCADE;
CREATE INDEX idx_kiting_chassi ON public.kiting_checklist USING btree (chassi);
CREATE INDEX idx_kiting_opl ON public.kiting_checklist USING btree (opl);
CREATE TRIGGER pessoa_sincronizar_ids BEFORE INSERT OR UPDATE ON public.kiting_checklist FOR EACH ROW EXECUTE FUNCTION pessoa_trg_kiting_checklist();
alter table public.kiting_checklist enable row level security;
grant all on table public.kiting_checklist to authenticated, service_role;

insert into public.pessoa_colunas (tabela, coluna, id_coluna, tipo) values
  ('kiting_checklist', 'criado_por', 'criado_por_pessoa_id', 'fixo'),
  ('kiting_checklist', 'criado_por_nome', 'criado_por_nome_pessoa_id', 'nome');

-- a kiting_checklist volta à lista do renomear_opl (o trecho aparece uma vez só)
do $rev$
declare d text; antigo text := $q$'laboratorio_equipamentos.opl',$q$;
begin
  d := pg_get_functiondef('public.renomear_opl(uuid,text,text,boolean)'::regprocedure);
  if (length(d) - length(replace(d, antigo, ''))) <> length(antigo) then raise exception 'renomear_opl: o trecho % não aparece exatamente uma vez', antigo; end if;
  execute replace(d, antigo, $q$'kiting_checklist.opl', 'laboratorio_equipamentos.opl',$q$);
end
$rev$;
