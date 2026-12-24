-- Emissor: ler também os conhecimentos de frete (CT-e) e as notas de serviço nacionais (NFS-e) recebidos (24/12/2026, pedido do Matheus). Roda depois de emissor_recebidas*.sql,
-- emissor_certificado_f2.sql e emissor_emissao_f3.sql. A função de servidor `emissor-recebidas` precisa ser publicada DEPOIS deste arquivo (publicada antes, ela falha em vermelho).
-- O que muda: a espera aceita os três tipos (a chave da nota de serviço tem 50 dígitos); cada tipo tem o seu cursor de versão e a sua chave de ligar; frete e serviço não têm ciência;
-- a nota de serviço na espera só é vista por Fiscal e Financeiro (há nome de pessoa que presta serviço: o Compras não vê, como nas notas de serviço guardadas).
-- As funções que já existem são alteradas por cima do texto que está no banco: se um trecho não for encontrado, nada é aplicado.

set local lock_timeout = '3s';

alter table public.emissor_documentos drop constraint if exists emissor_documentos_tipo_check;
alter table public.emissor_documentos add constraint emissor_documentos_tipo_check check (tipo in ('nfe', 'cte', 'nfse'));
alter table public.emissor_documentos drop constraint if exists emissor_documentos_chave_ck;
alter table public.emissor_documentos add constraint emissor_documentos_chave_ck
  check (estado = 'ilegivel' or (tipo in ('nfe', 'cte') and chave ~ '^[0-9]{44}$') or (tipo = 'nfse' and chave ~ '^[0-9]{50}$'));

alter table public.emissor_empresas
  add column if not exists versao_cte bigint not null default 0,
  add column if not exists versao_nfse bigint not null default 0,
  add column if not exists receber_cte boolean not null default true,
  add column if not exists receber_nfse boolean not null default true;

-- ── As funções que já existem ────────────────────────────────────────────────────────────────────────────────────────────────────
do $mig$
declare
  -- troca UM trecho do texto de uma função; o trecho tem de aparecer exatamente uma vez
  r record;
  v_def text;
begin
  for r in
    select * from (values
      ('public.emissor_documentos_gravar(text, jsonb)', $a$p_ambiente, 'nfe', x.chave$a$, $b$p_ambiente, coalesce(nullif(x.tipo, ''), 'nfe'), x.chave$b$),
      ('public.emissor_documentos_gravar(text, jsonb)', $a$as x(empresa text, chave text,$a$, $b$as x(empresa text, tipo text, chave text,$b$),
      ('public.emissor_sem_ciencia(text, text, integer)', $a$and d.estado = 'recebida' and d.situacao = 'autorizada' and d.manifestacao = 'nenhuma'$a$, $b$and d.tipo = 'nfe' and d.estado = 'recebida' and d.situacao = 'autorizada' and d.manifestacao = 'nenhuma'$b$),
      ('public.emissor_sem_xml(text, text, integer)', $a$and d.estado = 'recebida' and d.situacao = 'autorizada' and d.manifestacao <> 'nenhuma'$a$, $b$and d.tipo = 'nfe' and d.estado = 'recebida' and d.situacao = 'autorizada' and d.manifestacao <> 'nenhuma'$b$),
      ('public.emissor_marcar_trazidas(text[])', $a$and exists (select 1 from public.fiscal_entradas f where f.chave = d.chave)$a$,
        $b$and case d.tipo
           when 'cte' then exists (select 1 from public.fiscal_ctes c where c.chave = d.chave)
           when 'nfse' then exists (select 1 from public.fiscal_servicos s where s.chave = d.chave)
           else exists (select 1 from public.fiscal_entradas f where f.chave = d.chave) end$b$),
      ('public.emissor_reabrir(text)', $a$and manifestacao = 'nenhuma' and ciencia_em is null$a$, $b$and tipo = 'nfe' and manifestacao = 'nenhuma' and ciencia_em is null$b$),
      ('public.emissor_reabrir(text)', $a$and manifestacao <> 'nenhuma' and xml_em is null$a$, $b$and (tipo <> 'nfe' or manifestacao <> 'nenhuma') and xml_em is null$b$),
      ('public.emissor_empresa_gravar(jsonb)', $a$versao_lida = case when v_amb <> v_e.ambiente then 0 else v_e.versao_lida end,$a$,
        $b$versao_lida = case when v_amb <> v_e.ambiente then 0 else v_e.versao_lida end,
    versao_cte = case when v_amb <> v_e.ambiente then 0 else v_e.versao_cte end,
    versao_nfse = case when v_amb <> v_e.ambiente then 0 else v_e.versao_nfse end,
    receber_cte = case when p ? 'receber_cte' then coalesce((p->>'receber_cte')::boolean, false) else v_e.receber_cte end,
    receber_nfse = case when p ? 'receber_nfse' then coalesce((p->>'receber_nfse')::boolean, false) else v_e.receber_nfse end,$b$)
    ) as t(fn, antes, depois)
  loop
    v_def := replace(pg_get_functiondef(r.fn::regprocedure), E'\r\n', E'\n');
    if (length(v_def) - length(replace(v_def, r.antes, ''))) <> length(r.antes) then
      raise exception 'Trecho não encontrado (ou repetido) em %: %', r.fn, r.antes;
    end if;
    execute replace(v_def, r.antes, r.depois);
  end loop;
end $mig$;

-- ── As funções novas (só o servidor) ─────────────────────────────────────────────────────────────────────────────────────────────
create or replace function public.emissor_versao_avancar_tipo(p_empresa text, p_ambiente text, p_tipo text, p_versao bigint) returns bigint
language plpgsql security definer set search_path = public, pg_temp as $$
declare v bigint;
begin
  if p_tipo is null or p_tipo not in ('cte', 'nfse') then raise exception 'FO011: Tipo de documento inválido.'; end if;
  update public.emissor_empresas set
    versao_cte = case when p_tipo = 'cte' then greatest(versao_cte, coalesce(p_versao, 0)) else versao_cte end,
    versao_nfse = case when p_tipo = 'nfse' then greatest(versao_nfse, coalesce(p_versao, 0)) else versao_nfse end
   where empresa = p_empresa and ambiente = p_ambiente
  returning case when p_tipo = 'cte' then versao_cte else versao_nfse end into v;
  if not found then raise exception 'FO010: A configuração da empresa mudou durante a rodada.'; end if;
  return v;
end $$;

-- Frete e serviço autorizados, ainda sem o XML, com tentativas (24, como na NF-e). Não dependem de ciência.
create or replace function public.emissor_sem_xml_tipo(p_empresa text, p_ambiente text, p_tipo text, p_limite integer) returns setof text
language sql stable security definer set search_path = public, pg_temp as $$
  select d.chave from public.emissor_documentos d
   where d.empresa = p_empresa and d.ambiente = p_ambiente and d.tipo = p_tipo and p_tipo in ('cte', 'nfse') and d.estado = 'recebida' and d.situacao = 'autorizada'
     and d.xml_em is null and d.xml_tentativas < 24
   order by d.data_emissao nulls last, d.chave limit greatest(coalesce(p_limite, 0), 0)
$$;

revoke all on function public.emissor_versao_avancar_tipo(text, text, text, bigint) from public, anon, authenticated;
revoke all on function public.emissor_sem_xml_tipo(text, text, text, integer) from public, anon, authenticated;
grant execute on function public.emissor_versao_avancar_tipo(text, text, text, bigint) to service_role;
grant execute on function public.emissor_sem_xml_tipo(text, text, text, integer) to service_role;

-- ── Quem lê a nota de serviço na espera ──────────────────────────────────────────────────────────────────────────────────────────
drop policy if exists etapa17_le on public.emissor_documentos;
create policy etapa17_le on public.emissor_documentos for select to authenticated using (
  (select public.tem_alguma_aba(array['fiscal', 'financeiro', 'compras']))
  and (tipo <> 'nfse' or (select public.tem_alguma_aba(array['fiscal', 'financeiro']))));
-- o XML só de quem vê o documento (a consulta abaixo passa pela regra de cima) e vê valores
drop policy if exists etapa17_le on public.emissor_documentos_xml;
create policy etapa17_le on public.emissor_documentos_xml for select to authenticated using (
  (select public.tem_alguma_aba(array['fiscal', 'financeiro', 'compras'])) and (select public.pode_ver_valores())
  and exists (select 1 from public.emissor_documentos d where d.id = documento_id));
