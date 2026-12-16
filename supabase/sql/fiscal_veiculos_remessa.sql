-- Controle dos veículos: nota de remessa da concessionária x nota de retorno (16/12/2026, pedido do setor financeiro).
-- Decisões do Matheus no mesmo dia: só VEÍCULOS; a nota de remessa informa que o carro foi transportado e está conosco, e sempre tem de sair a nota de retorno; OP sem remessa só avisa;
-- a nota pode chegar antes da OP, depois ou nunca; quando chega antes o Comercial anexa na OP; o sistema liga sozinho o que puder (pelo chassi).
-- Aqui: DUAS TABELAS NOVAS, UM GATILHO no arquivo de notas emitidas (fiscal_arquivos, usado só pelo Conferidor de XML) e TRÊS FUNÇÕES. Nenhuma linha existente muda e nada toca em `oples`
-- (sem chave estrangeira para lá, de propósito: a OP nunca é apagada, e criar a ligação travaria a tabela mais usada).
-- A conta de quem já teve retorno mora na tela (FiscalVeiculos.ts); o banco só guarda e devolve. Nada tem valor em reais.
-- Para desfazer: fiscal_veiculos_remessa_reverter.sql (APAGA o que foi registrado à mão: só com o OK do usuário).

set local lock_timeout = '3s';

-- ── 1. O que cada nota EMITIDA por nós diz sobre veículos (derivado do XML guardado no arquivo) ──
create table if not exists public.fiscal_notas_retornos (
  chave text primary key references public.fiscal_notas(chave) on delete cascade,
  chassis text[] not null default '{}',
  refs text[] not null default '{}',      -- as chaves que a nota cita (refNFe): é o retorno apontando a remessa
  cfops text[] not null default '{}'
);
alter table public.fiscal_notas_retornos enable row level security;
revoke all on public.fiscal_notas_retornos from anon, public;
revoke insert, update, delete, truncate on public.fiscal_notas_retornos from authenticated;
drop policy if exists etapa17_le on public.fiscal_notas_retornos;
create policy etapa17_le on public.fiscal_notas_retornos for select to authenticated
  using ((select public.tem_alguma_aba(array['fiscal','financeiro'])));

create or replace function public.fiscal_nota_ler_retorno()
returns trigger
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
begin
  if new.tipo = 'nota' and exists (select 1 from public.fiscal_notas n where n.chave = new.ref) then
    insert into public.fiscal_notas_retornos (chave, chassis, refs, cfops)
    values (new.ref,
      array(select distinct m.g[1] from regexp_matches(upper(new.xml), 'CHASSI[^A-Z0-9<]{0,6}([A-HJ-NPR-Z0-9]{17})(?![A-Z0-9])', 'g') as m(g)),
      array(select distinct m.g[1] from regexp_matches(new.xml, '<refNFe>\s*([0-9]{44})\s*</refNFe>', 'g') as m(g)),
      array(select distinct m.g[1] from regexp_matches(new.xml, '<CFOP>\s*([0-9]{4})\s*</CFOP>', 'g') as m(g)))
    on conflict (chave) do update set chassis = excluded.chassis, refs = excluded.refs, cfops = excluded.cfops;
  end if;
  return new;
end;
$$;
revoke all on function public.fiscal_nota_ler_retorno() from public, anon, authenticated;

drop trigger if exists fiscal_nota_ler_retorno on public.fiscal_arquivos;
create trigger fiscal_nota_ler_retorno after insert or update of xml on public.fiscal_arquivos
  for each row execute function public.fiscal_nota_ler_retorno();

-- as notas emitidas que já estivessem guardadas (o gatilho faz a mesma conta: reescreve a própria linha)
update public.fiscal_arquivos set xml = xml where tipo = 'nota';

-- ── 2. O que as PESSOAS registram: remessa informada, retorno digitado, OP ligada à mão e "não veio nota" ──
create table if not exists public.fiscal_veiculo_registros (
  id uuid primary key default gen_random_uuid(),
  tipo text not null check (tipo in ('remessa', 'retorno', 'vinculo_op', 'sem_remessa')),
  chassi text check (chassi is null or chassi ~ '^[A-HJ-NPR-Z0-9]{17}$'),
  remessa_chave text check (remessa_chave is null or remessa_chave ~ '^[0-9]{44}$'),
  op_id uuid,
  empresa text references public.fiscal_emitentes(codigo) on update cascade,
  numero text,
  serie integer,
  emitente text,
  emitente_cnpj text,
  dia date,
  natureza text check (natureza is null or natureza in ('industrializacao', 'demonstracao', 'outra')),
  arquivo text check (arquivo is null or arquivo like 'privado:%'),
  motivo text,
  criado_por_id uuid,                                    -- auth_usuarios.id (pessoa é o ID)
  criado_em timestamptz not null default clock_timestamp(),
  cancelado_em timestamptz,                              -- nada se apaga
  cancelado_por_id uuid,
  cancelado_motivo text,
  constraint fvr_remessa check (tipo <> 'remessa' or (chassi is not null and empresa is not null and (remessa_chave is not null or numero is not null))),
  constraint fvr_retorno check (tipo <> 'retorno' or (chassi is not null and empresa is not null and numero is not null and dia is not null)),
  constraint fvr_vinculo check (tipo <> 'vinculo_op' or (chassi is not null and op_id is not null)),
  constraint fvr_sem_remessa check (tipo <> 'sem_remessa' or (op_id is not null and motivo is not null))
);
create unique index if not exists fvr_unico_remessa on public.fiscal_veiculo_registros (chassi, coalesce(remessa_chave, numero || '|' || coalesce(emitente_cnpj, ''))) where tipo = 'remessa' and cancelado_em is null;
create unique index if not exists fvr_unico_retorno on public.fiscal_veiculo_registros (chassi, coalesce(remessa_chave, '')) where tipo = 'retorno' and cancelado_em is null;
create unique index if not exists fvr_unico_vinculo on public.fiscal_veiculo_registros (chassi, coalesce(remessa_chave, '')) where tipo = 'vinculo_op' and cancelado_em is null;
create unique index if not exists fvr_unico_sem on public.fiscal_veiculo_registros (op_id) where tipo = 'sem_remessa' and cancelado_em is null;
create index if not exists fvr_op_idx on public.fiscal_veiculo_registros (op_id) where cancelado_em is null;

alter table public.fiscal_veiculo_registros enable row level security;
revoke all on public.fiscal_veiculo_registros from anon, public;
revoke insert, update, delete, truncate on public.fiscal_veiculo_registros from authenticated;
drop policy if exists etapa17_le on public.fiscal_veiculo_registros;
create policy etapa17_le on public.fiscal_veiculo_registros for select to authenticated
  using ((select public.tem_alguma_aba(array['fiscal','financeiro'])));

-- ── 3. As portas ──
-- Anexar a remessa é de quem entrou (o Comercial anexa na OP); retorno, ligação à OP e "não veio nota" são do Fiscal e do Financeiro.
create or replace function public.fiscal_veiculo_registrar(p jsonb)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  v_tipo text := p->>'tipo';
  v_chassi text := nullif(upper(regexp_replace(coalesce(p->>'chassi', ''), '[^A-Za-z0-9]', '', 'g')), '');
  v_chave text := nullif(p->>'remessa_chave', '');
  v_op uuid := nullif(p->>'op_id', '')::uuid;
  v_empresa text := nullif(p->>'empresa', '');
  v_numero text := nullif(btrim(coalesce(p->>'numero', '')), '');
  v_cnpj text := nullif(regexp_replace(coalesce(p->>'emitente_cnpj', ''), '[^0-9]', '', 'g'), '');
  v_dia date := nullif(p->>'dia', '')::date;
  v_motivo text := nullif(btrim(coalesce(p->>'motivo', '')), '');
  v_ator uuid;
  v_id uuid;
begin
  if not (select public.esta_logado()) then raise exception 'Entre no sistema.' using errcode = '42501'; end if;
  if v_tipo is null or v_tipo not in ('remessa', 'retorno', 'vinculo_op', 'sem_remessa') then
    raise exception using errcode = 'VR001', message = 'Tipo de registro desconhecido.';
  end if;
  if v_tipo <> 'remessa' and not (select public.tem_alguma_aba(array['fiscal','financeiro'])) then
    raise exception 'Sem permissão: só o Fiscal e o Financeiro fazem este registro.' using errcode = '42501';
  end if;
  if v_op is not null and not exists (select 1 from public.oples o where o.id = v_op and o.excluida_em is null) then
    raise exception using errcode = 'VR002', message = 'Essa OP não existe mais. Leia a tela de novo.';
  end if;
  if v_tipo in ('remessa', 'retorno', 'vinculo_op') and coalesce(v_chassi, '') !~ '^[A-HJ-NPR-Z0-9]{17}$' then
    raise exception using errcode = 'VR003', message = 'O chassi tem de ter os 17 caracteres.';
  end if;
  if v_tipo in ('remessa', 'retorno') and not exists (select 1 from public.fiscal_emitentes e where e.codigo = v_empresa) then
    raise exception using errcode = 'VR004', message = 'Diga a empresa da nota (ACN ou DETECH).';
  end if;
  if (v_tipo = 'retorno' and v_numero is null) or (v_tipo = 'remessa' and v_numero is null and v_chave is null) then
    raise exception using errcode = 'VR005', message = 'Diga o número da nota.';
  end if;
  if v_tipo = 'retorno' and (v_dia is null or v_dia < date '2020-01-01' or v_dia > (now() at time zone 'America/Sao_Paulo')::date) then
    raise exception using errcode = 'VR006', message = 'Diga o dia da nota de retorno (não pode ser no futuro).';
  end if;
  if v_tipo in ('vinculo_op', 'sem_remessa') and v_op is null then
    raise exception using errcode = 'VR002', message = 'Escolha a OP.';
  end if;
  if v_tipo = 'sem_remessa' and length(coalesce(v_motivo, '')) < 5 then
    raise exception using errcode = 'VR007', message = 'Escreva o motivo (5 letras ou mais).';
  end if;

  -- o autor é a pessoa real, mesmo no "Ver como"
  select u.id into v_ator from public.auth_usuarios u where u.auth_id = auth.uid() limit 1;

  begin
    insert into public.fiscal_veiculo_registros (tipo, chassi, remessa_chave, op_id, empresa, numero, serie, emitente, emitente_cnpj, dia, natureza, arquivo, motivo, criado_por_id)
    values (v_tipo, v_chassi, v_chave, v_op, v_empresa, v_numero, nullif(p->>'serie', '')::int, nullif(btrim(coalesce(p->>'emitente', '')), ''), v_cnpj, v_dia,
            nullif(p->>'natureza', ''), nullif(p->>'arquivo', ''), v_motivo, v_ator)
    returning id into v_id;
  exception when unique_violation then
    if v_tipo <> 'remessa' then
      raise exception using errcode = 'VR008', message = 'Já há um registro valendo para este veículo. Cancele o anterior antes de fazer outro.';
    end if;
    -- anexar de novo a mesma remessa não duplica: só completa a OP e o arquivo que faltavam
    update public.fiscal_veiculo_registros r set op_id = coalesce(r.op_id, v_op), arquivo = coalesce(r.arquivo, nullif(p->>'arquivo', ''))
     where r.tipo = 'remessa' and r.cancelado_em is null and r.chassi = v_chassi
       and coalesce(r.remessa_chave, r.numero || '|' || coalesce(r.emitente_cnpj, '')) = coalesce(v_chave, v_numero || '|' || coalesce(v_cnpj, ''))
    returning r.id into v_id;
    return jsonb_build_object('id', v_id, 'ja_existia', true);
  end;
  return jsonb_build_object('id', v_id, 'ja_existia', false);
end;
$$;
revoke all on function public.fiscal_veiculo_registrar(jsonb) from public, anon;
grant execute on function public.fiscal_veiculo_registrar(jsonb) to authenticated;

create or replace function public.fiscal_veiculo_cancelar(p_id uuid, p_motivo text)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  r public.fiscal_veiculo_registros;
  v_ator uuid;
begin
  if not (select public.esta_logado()) then raise exception 'Entre no sistema.' using errcode = '42501'; end if;
  select u.id into v_ator from public.auth_usuarios u where u.auth_id = auth.uid() limit 1;
  select * into r from public.fiscal_veiculo_registros x where x.id = p_id for update;
  if r.id is null or r.cancelado_em is not null then
    raise exception using errcode = 'VR010', message = 'Este registro já foi cancelado ou não existe. Leia a tela de novo.';
  end if;
  if not (select public.tem_alguma_aba(array['fiscal','financeiro'])) and not (r.tipo = 'remessa' and r.criado_por_id = v_ator) then
    raise exception 'Sem permissão: só o Fiscal, o Financeiro ou quem anexou tira este registro.' using errcode = '42501';
  end if;
  if length(btrim(coalesce(p_motivo, ''))) < 5 then
    raise exception using errcode = 'VR007', message = 'Escreva o motivo (5 letras ou mais).';
  end if;
  update public.fiscal_veiculo_registros set cancelado_em = clock_timestamp(), cancelado_por_id = v_ator, cancelado_motivo = btrim(p_motivo) where id = p_id;
  return jsonb_build_object('ok', true);
end;
$$;
revoke all on function public.fiscal_veiculo_cancelar(uuid, text) from public, anon;
grant execute on function public.fiscal_veiculo_cancelar(uuid, text) to authenticated;

-- Sem OP: tudo, para o Fiscal e o Financeiro. Com OP: só o que é daquele veículo, para quem entrou (a janela da OP). Nenhum valor em reais.
create or replace function public.fiscal_veiculos_ler(p_op_id uuid default null)
returns jsonb
language plpgsql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  v_chassis text[];
  v_chaves text[];
begin
  if p_op_id is null then
    if not (select public.tem_alguma_aba(array['fiscal','financeiro'])) then raise exception 'Sem permissão: o controle dos veículos é do Fiscal e do Financeiro.' using errcode = '42501'; end if;
  elsif not (select public.esta_logado()) then
    raise exception 'Entre no sistema.' using errcode = '42501';
  end if;

  if p_op_id is not null then
    select array(
      select upper(regexp_replace(o.chassi, '[^A-Za-z0-9]', '', 'g')) from public.oples o where o.id = p_op_id and o.excluida_em is null and coalesce(o.chassi, '') <> ''
      union
      select r.chassi from public.fiscal_veiculo_registros r where r.op_id = p_op_id and r.cancelado_em is null and r.chassi is not null
    ) into v_chassis;
  end if;

  select array(select distinct v.chave from public.fiscal_entradas_veiculos v where p_op_id is null or v.chassi = any(v_chassis)) into v_chaves;

  return jsonb_build_object(
    'entradas', coalesce((
      select jsonb_agg(jsonb_build_object(
        'chave', e.chave, 'chassi', v.chassi, 'numero', e.numero, 'serie', e.serie, 'dia', e.emissao_dia, 'emitente', e.emitente_nome, 'emitente_cnpj', e.emitente_cnpj,
        'empresa', e.empresa, 'autorizada', e.autorizada, 'tipo_classificado', t.tipo,
        'cfops', coalesce((select jsonb_agg(distinct i.cfop) from public.fiscal_entradas_itens i where i.chave = e.chave and i.cfop is not null), '[]'::jsonb),
        'cancelada', exists (select 1 from public.fiscal_entradas_eventos ev where ev.chave = e.chave and ev.tp_evento in ('110111', '110112'))))
      from public.fiscal_entradas_veiculos v
      join public.fiscal_entradas e on e.chave = v.chave
      left join public.fiscal_entradas_tipos t on t.chave = e.chave
      where p_op_id is null or v.chassi = any(v_chassis)), '[]'::jsonb),
    'emitidas', coalesce((
      select jsonb_agg(jsonb_build_object(
        'chave', n.chave, 'numero', n.numero, 'serie', n.serie, 'dia', n.emissao_dia, 'empresa', public.empresa_do_cnpj(n.emitente_cnpj), 'destinatario', n.destinatario_nome,
        'autorizada', n.autorizada, 'chassis', to_jsonb(x.chassis), 'refs', to_jsonb(x.refs), 'cfops', to_jsonb(x.cfops),
        'cancelada', exists (select 1 from public.fiscal_eventos ev where ev.chave = n.chave and ev.tp_evento in ('110111', '110112'))))
      from public.fiscal_notas_retornos x
      join public.fiscal_notas n on n.chave = x.chave
      where case when p_op_id is null then cardinality(x.chassis) > 0 or cardinality(x.refs) > 0 else x.chassis && v_chassis or x.refs && v_chaves end), '[]'::jsonb),
    'registros', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', r.id, 'tipo', r.tipo, 'chassi', r.chassi, 'remessa_chave', r.remessa_chave, 'op_id', r.op_id, 'empresa', r.empresa, 'numero', r.numero, 'serie', r.serie,
        'emitente', r.emitente, 'emitente_cnpj', r.emitente_cnpj, 'dia', r.dia, 'natureza', r.natureza, 'arquivo', r.arquivo, 'motivo', r.motivo,
        'por', u.nome, 'por_id', r.criado_por_id, 'em', r.criado_em) order by r.criado_em)
      from public.fiscal_veiculo_registros r
      left join public.auth_usuarios u on u.id = r.criado_por_id
      where r.cancelado_em is null and (p_op_id is null or r.op_id = p_op_id or r.chassi = any(v_chassis))), '[]'::jsonb),
    'ops', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', o.id, 'opl', o.opl, 'chassi', upper(regexp_replace(coalesce(o.chassi, ''), '[^A-Za-z0-9]', '', 'g')), 'status', o.status_geral, 'fluxo', o.fluxo_entrega,
        'cliente', o.cliente_nome, 'numero_nf', o.numero_nf, 'nf_em', o.data_emissao_nf, 'empresa', o.faturamento_empresa, 'chegou_em', o.veiculo_chegou_em, 'criada_em', o.data_criacao))
      from public.oples o
      where o.excluida_em is null and (
        case when p_op_id is null
          then coalesce(o.chassi, '') <> '' or o.id in (select r.op_id from public.fiscal_veiculo_registros r where r.cancelado_em is null and r.op_id is not null)
          else o.id = p_op_id end)), '[]'::jsonb)
  );
end;
$$;
revoke all on function public.fiscal_veiculos_ler(uuid) from public, anon;
grant execute on function public.fiscal_veiculos_ler(uuid) to authenticated;
