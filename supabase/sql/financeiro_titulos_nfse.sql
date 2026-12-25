-- Contas a pagar: a NOTA DE SERVIÇO recebida vira título (24/12/2026; decisões do Matheus na janela).
--  1. Nasce SOZINHA quando a nota é guardada (PDF ou XML), pelo valor LÍQUIDO, com o vencimento "a confirmar" (a nota de serviço não traz vencimento). Os impostos retidos ficam
--     escritos no título; a guia se lança à parte.
--  2. Quando o prestador está nos Serviços de terceiros, tem conta fixa ou já tem conta lançada, a nota NÃO cria título: fica na fila para o Financeiro ligar a uma conta que
--     existe, dizer que é outra cobrança (criar) ou que não vira conta (dispensar, com motivo). Nada se apaga.
-- Roda depois de financeiro_titulos_p4.sql, cartoes_c2.sql e financeiro_carga_focco.sql. As funções que já existem são remendadas por cima do texto que está no banco:
-- se um trecho não for encontrado, nada é aplicado. Desfazer: financeiro_titulos_nfse_reverter.sql.

set local lock_timeout = '3s';

-- a origem nova entra por cima da lista que o banco tem hoje (outra frente pode ter acrescentado a sua)
do $chk$
declare v_def text;
begin
  select pg_get_constraintdef(oid) into v_def from pg_constraint where conname = 'financeiro_titulos_origem_check' and conrelid = 'public.financeiro_titulos'::regclass;
  if v_def is null then raise exception 'Não achei a regra das origens dos títulos.'; end if;
  if position('''nfse''' in v_def) = 0 then
    if position('''carga_focco''::text' in v_def) = 0 then raise exception 'A regra das origens mudou: %', v_def; end if;
    execute 'alter table public.financeiro_titulos drop constraint financeiro_titulos_origem_check';
    execute 'alter table public.financeiro_titulos add constraint financeiro_titulos_origem_check ' || replace(v_def, '''carga_focco''::text', '''carga_focco''::text, ''nfse''::text');
  end if;
end $chk$;

-- ═══ A fila e as decisões ═══════════════════════════════════════════════════════════════════
create table if not exists public.financeiro_notas_servico (
  chave text primary key,                       -- a nota de serviço (fiscal_servicos); sem chave estrangeira, como nos títulos
  situacao text not null check (situacao in ('segurada', 'ligada', 'dispensada', 'criada')),
  motivo_segurada text,
  titulo_id uuid references public.financeiro_titulos(id),
  motivo text,
  decidido_por text,
  decidido_por_id uuid references public.auth_usuarios(id) on delete set null,
  decidido_em timestamptz,
  historico jsonb not null default '[]'::jsonb,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  check ((situacao = 'ligada') = (titulo_id is not null))
);
create unique index if not exists financeiro_notas_servico_titulo_uk on public.financeiro_notas_servico (titulo_id) where titulo_id is not null;
alter table public.financeiro_notas_servico enable row level security;
drop policy if exists etapa17_valores on public.financeiro_notas_servico;
create policy etapa17_valores on public.financeiro_notas_servico for select to authenticated
  using ((select public.tem_alguma_aba(array['financeiro'])) and (select public.pode_ver_valores()));
revoke all on public.financeiro_notas_servico from anon;
revoke insert, update, delete, truncate, references, trigger on public.financeiro_notas_servico from authenticated;

-- ═══ As contas internas ═════════════════════════════════════════════════════════════════════
-- SEM security definer: quem chama de fora só recebe o número se as regras por linha deixarem ver os valores da nota
create or replace function public.financeiro_nfse_valor(p_chave text) returns numeric
language sql stable set search_path = public, pg_temp as $$
  select round(coalesce(nullif(v.valor_liquido, 0), coalesce(v.valor_servico, 0) - coalesce(v.desconto, 0) - coalesce(v.total_retencoes, 0)), 2)
    from public.fiscal_servicos_valores v where v.chave = p_chave
$$;

create or replace function public.financeiro_nfse_retidos(p_chave text) returns text
language sql stable security definer set search_path = public, pg_temp as $$
  select case when coalesce(v.total_retencoes, 0) <= 0 then '' else
    ' Imposto retido (a guia se lança à parte): ' || coalesce(nullif(concat_ws(', ',
      case when coalesce(v.ret_iss, 0) > 0 then 'ISS ' || public.financeiro_reais(v.ret_iss) end,
      case when coalesce(v.ret_irrf, 0) > 0 then 'IRRF ' || public.financeiro_reais(v.ret_irrf) end,
      case when coalesce(v.ret_inss, 0) > 0 then 'INSS ' || public.financeiro_reais(v.ret_inss) end,
      case when coalesce(v.ret_sociais, 0) > 0 then 'PIS, COFINS e CSLL ' || public.financeiro_reais(v.ret_sociais) end), ''), public.financeiro_reais(v.total_retencoes)) || '.' end
    from public.fiscal_servicos_valores v where v.chave = p_chave
$$;

-- Por que a nota espera alguém (nulo = vira título sozinha). O documento se compara só com os números.
create or replace function public.financeiro_nfse_motivo_para_segurar(p_chave text) returns text
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare s public.fiscal_servicos%rowtype; v_contas text; v_dia date;
begin
  select * into s from public.fiscal_servicos where chave = p_chave;
  if not found then return null; end if;
  if exists (select 1 from public.terceiros_prestadores p where regexp_replace(coalesce(p.cnpj_cpf, ''), '\D', '', 'g') = s.prestador_doc) then
    return 'O prestador está nos Serviços de terceiros: o pagamento dele nasce do pedido de pagamento.';
  end if;
  if exists (select 1 from public.financeiro_contas_fixas f where f.ativo and regexp_replace(coalesce(f.credor_doc, ''), '\D', '', 'g') = s.prestador_doc) then
    return 'Há uma conta fixa deste prestador.';
  end if;
  v_dia := coalesce(s.emissao_dia, (now() at time zone 'America/Sao_Paulo')::date);
  select string_agg(t.numero, ', ' order by t.numero) into v_contas from public.financeiro_titulos t
   where t.origem in ('avulso', 'conta_fixa', 'terceiro', 'carga_focco') and t.situacao in ('aberto', 'pago')
     and regexp_replace(coalesce(t.credor_doc, ''), '\D', '', 'g') = s.prestador_doc
     and coalesce(t.pago_em, t.vencimento) between v_dia - 60 and v_dia + 60
     -- a conta do Focco com o MESMO número da nota é trocada pela da nota (ela nasce normalmente)
     and (t.origem <> 'carga_focco' or t.nota_numero is distinct from s.numero)
     and not exists (select 1 from public.financeiro_notas_servico n where n.titulo_id = t.id);
  if v_contas is not null then return 'Já há conta deste prestador no sistema (' || v_contas || ').'; end if;
  return null;
end $$;

create or replace function public.financeiro_nfse_criar_titulo(p_chave text, p_por text, p_por_id uuid, p_texto text) returns text
language plpgsql security definer set search_path = public, pg_temp as $$
declare s public.fiscal_servicos%rowtype; v_valor numeric; v_entre boolean; v_dia date; v_num text; v_agora timestamptz := clock_timestamp();
begin
  select * into s from public.fiscal_servicos where chave = p_chave;
  v_valor := public.financeiro_nfse_valor(p_chave);
  v_dia := coalesce(s.emissao_dia, (now() at time zone 'America/Sao_Paulo')::date);
  v_entre := exists (select 1 from public.fiscal_emitentes m where regexp_replace(coalesce(m.cnpj, ''), '\D', '', 'g') = s.prestador_doc);
  insert into public.financeiro_titulos (empresa, origem, chave, parcela_n, parcelas_total, credor_nome, credor_doc, entre_empresas, nota_numero, emissao_dia,
    vencimento, vencimento_original, vencimento_a_confirmar, valor, historico)
  values (s.empresa, 'nfse', p_chave, 0, 1, coalesce(nullif(btrim(s.prestador_nome), ''), 'Prestador sem nome'), s.prestador_doc, v_entre, s.numero, s.emissao_dia,
    v_dia, v_dia, true, v_valor,
    jsonb_build_array(jsonb_build_object('em', v_agora, 'por', p_por, 'por_id', p_por_id, 'acao', 'criado',
      'texto', p_texto || ' A nota de serviço não traz vencimento: confirme o dia.' || coalesce(public.financeiro_nfse_retidos(p_chave), ''))))
  returning numero into v_num;
  return v_num;
end $$;

-- ═══ O acerto pela nota ═════════════════════════════════════════════════════════════════════
create or replace function public.financeiro_titulos_sincronizar_nfse(p_chave text) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  s public.fiscal_servicos%rowtype; v_valor numeric; v_entre boolean; v_motivo text; v_n int;
  v_criados int := 0; v_cancelados int := 0; v_reabertos int := 0; v_agora timestamptz := clock_timestamp();
begin
  select * into s from public.fiscal_servicos where chave = p_chave;
  if not found or s.empresa is null then return jsonb_build_object('criados', 0, 'cancelados', 0, 'reabertos', 0); end if;
  v_valor := public.financeiro_nfse_valor(p_chave);
  v_entre := exists (select 1 from public.fiscal_emitentes m where regexp_replace(coalesce(m.cnpj, ''), '\D', '', 'g') = s.prestador_doc);

  if s.cancelada then
    update public.financeiro_titulos t
       set situacao = 'cancelado', cancelado_em = v_agora, cancelado_por_id = null, cancelado_motivo = 'A nota de serviço foi cancelada.', cancelado_origem = 'nota', atualizado_em = v_agora,
           historico = t.historico || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', 'Sistema', 'acao', 'cancelado', 'texto', 'Cancelado sozinho: a nota de serviço foi cancelada.'))
     where t.chave = p_chave and t.origem = 'nfse' and t.situacao = 'aberto';
    get diagnostics v_cancelados = row_count;
    -- a nota ligada a uma conta de outra origem: a conta fica, com o aviso (uma vez)
    update public.financeiro_titulos t
       set atualizado_em = v_agora, historico = t.historico || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', 'Sistema', 'acao', 'nfse_cancelada',
             'texto', 'A nota de serviço ligada a esta conta (nº ' || coalesce(s.numero::text, '') || ') foi cancelada.'))
      from public.financeiro_notas_servico n
     where n.chave = p_chave and n.situacao = 'ligada' and t.id = n.titulo_id
       and not exists (select 1 from jsonb_array_elements(t.historico) h where h ->> 'acao' = 'nfse_cancelada');
    return jsonb_build_object('criados', 0, 'cancelados', v_cancelados, 'reabertos', 0);
  end if;

  update public.financeiro_titulos t
     set situacao = 'aberto', cancelado_em = null, cancelado_por_id = null, cancelado_motivo = null, cancelado_origem = null, atualizado_em = v_agora,
         historico = t.historico || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', 'Sistema', 'acao', 'reaberto', 'texto', 'Reaberto sozinho: a nota de serviço voltou a valer.'))
   where t.chave = p_chave and t.origem = 'nfse' and t.situacao = 'cancelado' and t.cancelado_origem = 'nota'
     and not exists (select 1 from public.financeiro_titulos o where o.chave = t.chave and o.origem = 'nfse' and o.situacao in ('aberto', 'pago'));
  get diagnostics v_reabertos = row_count;

  if exists (select 1 from public.financeiro_titulos t where t.chave = p_chave and t.origem = 'nfse') then
    update public.financeiro_titulos t
       set credor_nome = coalesce(nullif(btrim(s.prestador_nome), ''), t.credor_nome), credor_doc = s.prestador_doc, entre_empresas = v_entre, empresa = s.empresa,
           nota_numero = s.numero, emissao_dia = s.emissao_dia
     where t.chave = p_chave and t.origem = 'nfse' and t.situacao = 'aberto'
       and (t.credor_doc is distinct from s.prestador_doc or t.entre_empresas is distinct from v_entre or t.empresa is distinct from s.empresa
            or t.nota_numero is distinct from s.numero or t.emissao_dia is distinct from s.emissao_dia
            or t.credor_nome is distinct from coalesce(nullif(btrim(s.prestador_nome), ''), t.credor_nome));
    -- o XML que chega depois do PDF pode trazer outro líquido: o título acompanha, a não ser que uma pessoa já o tenha ajustado
    if coalesce(v_valor, 0) > 0 then
      update public.financeiro_titulos t
         set valor = v_valor, atualizado_em = v_agora, aprovado_em = null, aprovado_por_id = null, aprovado_limite = null,
             historico = t.historico || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', 'Sistema', 'acao', 'valor',
               'texto', 'O valor acompanhou o da nota de serviço.' || case when t.aprovado_em is not null then ' A aprovação era do valor anterior e foi desfeita: aprove de novo.' else '' end))
       where t.chave = p_chave and t.origem = 'nfse' and t.situacao = 'aberto' and t.ajustado_em is null and t.valor <> v_valor;
    end if;
  elsif not exists (select 1 from public.financeiro_notas_servico n where n.chave = p_chave) and coalesce(v_valor, 0) > 0 then
    v_motivo := public.financeiro_nfse_motivo_para_segurar(p_chave);
    if v_motivo is null then
      perform public.financeiro_nfse_criar_titulo(p_chave, 'Sistema', null, 'Nasceu da nota de serviço nº ' || coalesce(s.numero::text, '') || '.');
      v_criados := 1;
    else
      insert into public.financeiro_notas_servico (chave, situacao, motivo_segurada, historico)
      values (p_chave, 'segurada', v_motivo, jsonb_build_array(jsonb_build_object('em', v_agora, 'por', 'Sistema', 'acao', 'segurada', 'texto', v_motivo)))
      on conflict (chave) do nothing;
    end if;
  end if;
  return jsonb_build_object('criados', v_criados, 'cancelados', v_cancelados, 'reabertos', v_reabertos);
end $$;

create or replace function public.financeiro_titulos_da_nota_de_servico() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  begin
    perform public.financeiro_titulos_sincronizar_nfse(new.chave);
  exception when others then
    raise warning 'financeiro_titulos_sincronizar_nfse(%): %', new.chave, sqlerrm;   -- o título nunca derruba a gravação da nota
  end;
  return null;
end $$;

drop trigger if exists financeiro_titulos_servico on public.fiscal_servicos;
create constraint trigger financeiro_titulos_servico after insert or update of cancelada, empresa, prestador_doc, prestador_nome, numero, emissao_dia on public.fiscal_servicos
  deferrable initially deferred for each row execute function public.financeiro_titulos_da_nota_de_servico();
drop trigger if exists financeiro_titulos_servico_valor on public.fiscal_servicos_valores;
create constraint trigger financeiro_titulos_servico_valor after insert or update of valor_liquido, valor_servico, desconto, total_retencoes on public.fiscal_servicos_valores
  deferrable initially deferred for each row execute function public.financeiro_titulos_da_nota_de_servico();

-- a conta ligada que é cancelada (por quem for) devolve a nota para a fila
create or replace function public.financeiro_nfse_conta_cancelada() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  update public.financeiro_notas_servico n
     set situacao = 'segurada', titulo_id = null, motivo_segurada = 'A conta ligada (' || new.numero || ') foi cancelada.', atualizado_em = clock_timestamp(),
         historico = n.historico || jsonb_build_array(jsonb_build_object('em', clock_timestamp(), 'por', 'Sistema', 'acao', 'segurada', 'texto', 'A conta ligada (' || new.numero || ') foi cancelada.'))
   where n.titulo_id = new.id;
  return null;
end $$;
drop trigger if exists financeiro_nfse_conta_cancelada on public.financeiro_titulos;
create trigger financeiro_nfse_conta_cancelada after update of situacao on public.financeiro_titulos
  for each row when (new.situacao = 'cancelado' and old.situacao <> 'cancelado') execute function public.financeiro_nfse_conta_cancelada();

-- ═══ A porta das pessoas ════════════════════════════════════════════════════════════════════
create or replace function public.financeiro_nota_servico_gravar(p jsonb) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_acao text := btrim(coalesce(p ->> 'acao', '')); v_chave text := btrim(coalesce(p ->> 'chave', '')); v_motivo text := btrim(coalesce(p ->> 'motivo', ''));
  n public.financeiro_notas_servico%rowtype; s public.fiscal_servicos%rowtype; t public.financeiro_titulos%rowtype;
  v_ator uuid; v_nome text; v_tid uuid; v_valor numeric; v_num text; v_agora timestamptz := clock_timestamp();
begin
  if not ((select public.tem_alguma_aba(array['financeiro'])) and (select public.pode_ver_valores())) then
    raise exception 'Sem permissão: as contas a pagar são do Financeiro (com "Ver valores") e do Admin.' using errcode = 'NS001';
  end if;
  if v_acao not in ('ligar', 'criar', 'dispensar', 'voltar') or v_chave = '' then
    raise exception 'Faltam a nota ou o que fazer com ela. Atualize a tela e tente de novo.' using errcode = 'NS002';
  end if;
  select * into n from public.financeiro_notas_servico where chave = v_chave for update;
  if not found then raise exception 'Esta nota não está na fila. Atualize a tela.' using errcode = 'NS003'; end if;
  if n.situacao is distinct from nullif(p ->> 'situacao', '') then
    raise exception 'Outra pessoa (ou o sistema) já mexeu nesta nota. Leia de novo e confira.' using errcode = 'NS004';
  end if;
  select * into s from public.fiscal_servicos where chave = v_chave;
  if not found then raise exception 'Não encontrei a nota de serviço.' using errcode = 'NS003'; end if;
  select u.id, u.nome into v_ator, v_nome from public.auth_usuarios u where u.auth_id = auth.uid();
  v_nome := coalesce(v_nome, 'Usuário');
  v_valor := public.financeiro_nfse_valor(v_chave);

  if v_acao = 'voltar' then
    if n.situacao not in ('ligada', 'dispensada') then raise exception 'Só se desfaz o que foi ligado ou dispensado.' using errcode = 'NS030'; end if;
    if n.situacao = 'ligada' then
      update public.financeiro_titulos set atualizado_em = v_agora, historico = historico || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', v_nome, 'por_id', v_ator,
               'acao', 'nfse_desligada', 'texto', 'Desligada da nota de serviço nº ' || coalesce(s.numero::text, '') || '.' || case when v_motivo <> '' then ' Motivo: ' || v_motivo else '' end))
       where id = n.titulo_id;
    end if;
    update public.financeiro_notas_servico set situacao = 'segurada', titulo_id = null, motivo = null, decidido_por = v_nome, decidido_por_id = v_ator, decidido_em = v_agora, atualizado_em = v_agora,
           historico = historico || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', v_nome, 'por_id', v_ator, 'acao', 'voltou', 'texto', 'Voltou para a fila.' || case when v_motivo <> '' then ' Motivo: ' || v_motivo else '' end))
     where chave = v_chave;
    return jsonb_build_object('ok', true, 'situacao', 'segurada');
  end if;

  if n.situacao <> 'segurada' then raise exception 'Esta nota já foi resolvida.' using errcode = 'NS005'; end if;

  if v_acao = 'dispensar' then
    if length(v_motivo) < 5 then raise exception 'Diga por que esta nota não vira conta (5 letras ou mais).' using errcode = 'NS020'; end if;
    update public.financeiro_notas_servico set situacao = 'dispensada', motivo = v_motivo, decidido_por = v_nome, decidido_por_id = v_ator, decidido_em = v_agora, atualizado_em = v_agora,
           historico = historico || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', v_nome, 'por_id', v_ator, 'acao', 'dispensada', 'texto', 'Não vira conta. Motivo: ' || v_motivo))
     where chave = v_chave;
    return jsonb_build_object('ok', true, 'situacao', 'dispensada');
  end if;

  if s.cancelada then raise exception 'Esta nota de serviço foi cancelada: ela só pode ser dispensada.' using errcode = 'NS010'; end if;

  if v_acao = 'criar' then
    if coalesce(v_valor, 0) <= 0 then raise exception 'A nota não traz um valor a pagar.' using errcode = 'NS016'; end if;
    if exists (select 1 from public.financeiro_titulos o where o.chave = v_chave and o.origem = 'nfse' and o.situacao in ('aberto', 'pago')) then
      raise exception 'Esta nota já tem título.' using errcode = 'NS017';
    end if;
    v_num := public.financeiro_nfse_criar_titulo(v_chave, v_nome, v_ator, 'Criado por ' || v_nome || ': é outra cobrança, da nota de serviço nº ' || coalesce(s.numero::text, '') || '.');
    update public.financeiro_notas_servico set situacao = 'criada', decidido_por = v_nome, decidido_por_id = v_ator, decidido_em = v_agora, atualizado_em = v_agora,
           historico = historico || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', v_nome, 'por_id', v_ator, 'acao', 'criada', 'texto', 'Criado o título ' || v_num || '.'))
     where chave = v_chave;
    return jsonb_build_object('ok', true, 'situacao', 'criada', 'numero', v_num);
  end if;

  -- ligar
  begin v_tid := nullif(p ->> 'titulo_id', '')::uuid; exception when others then v_tid := null; end;
  select * into t from public.financeiro_titulos where id = v_tid for update;
  if not found or t.situacao not in ('aberto', 'pago') then raise exception 'Escolha uma conta aberta ou paga.' using errcode = 'NS011'; end if;
  if t.origem not in ('avulso', 'conta_fixa', 'terceiro', 'carga_focco') then
    raise exception 'Só se liga a uma conta lançada à mão, de conta fixa, de terceiros ou do Focco.' using errcode = 'NS012';
  end if;
  if t.empresa is distinct from s.empresa then raise exception 'A nota é da % e a conta % é da %.', s.empresa, t.numero, t.empresa using errcode = 'NS013'; end if;
  if regexp_replace(coalesce(t.credor_doc, ''), '\D', '', 'g') not in ('', s.prestador_doc) then
    raise exception 'A conta % é de outro fornecedor.', t.numero using errcode = 'NS014';
  end if;
  if exists (select 1 from public.financeiro_notas_servico o where o.titulo_id = t.id) then
    raise exception 'A conta % já está ligada a outra nota de serviço.', t.numero using errcode = 'NS015';
  end if;
  update public.financeiro_notas_servico set situacao = 'ligada', titulo_id = t.id, motivo = null, decidido_por = v_nome, decidido_por_id = v_ator, decidido_em = v_agora, atualizado_em = v_agora,
         historico = historico || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', v_nome, 'por_id', v_ator, 'acao', 'ligada', 'texto', 'Ligada à conta ' || t.numero || '.'))
   where chave = v_chave;
  update public.financeiro_titulos set atualizado_em = v_agora, historico = historico || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', v_nome, 'por_id', v_ator, 'acao', 'nfse_ligada',
           'texto', 'Ligada à nota de serviço nº ' || coalesce(s.numero::text, '') || ' (líquido ' || public.financeiro_reais(v_valor) || ').'
             || case when v_valor is distinct from t.valor then ' O valor desta conta é ' || public.financeiro_reais(t.valor) || '.' else '' end
             || coalesce(public.financeiro_nfse_retidos(v_chave), '')))
   where id = t.id;
  return jsonb_build_object('ok', true, 'situacao', 'ligada', 'numero', t.numero);
end $$;

-- ═══ A leitura da fila ══════════════════════════════════════════════════════════════════════
create or replace function public.financeiro_notas_servico_ler() returns jsonb
language sql stable set search_path = public, pg_temp as $$
  select jsonb_build_object(
    'hoje', (now() at time zone 'America/Sao_Paulo')::date,
    'notas', coalesce(jsonb_agg(jsonb_build_object(
      'chave', n.chave, 'situacao', n.situacao, 'motivo_segurada', n.motivo_segurada, 'motivo', n.motivo, 'decidido_por', n.decidido_por, 'decidido_em', n.decidido_em,
      'numero', s.numero, 'emissao_dia', s.emissao_dia, 'empresa', s.empresa, 'prestador_nome', s.prestador_nome, 'prestador_doc', s.prestador_doc, 'cancelada', s.cancelada,
      'valor_servico', v.valor_servico, 'total_retencoes', v.total_retencoes, 'valor_liquido', public.financeiro_nfse_valor(n.chave), 'descricao', v.descricao,
      'conta', (select jsonb_build_object('id', t.id, 'numero', t.numero, 'valor', t.valor, 'situacao', t.situacao) from public.financeiro_titulos t where t.id = n.titulo_id)
    ) || jsonb_build_object(
      'contas', case when n.situacao <> 'segurada' then '[]'::jsonb else coalesce((
        select jsonb_agg(c.x order by c.dist, c.numero) from (
          select jsonb_build_object('id', t.id, 'numero', t.numero, 'origem', t.origem, 'valor', t.valor, 'vencimento', t.vencimento, 'situacao', t.situacao, 'pago_em', t.pago_em,
                   'descricao', t.descricao, 'nota_numero', t.nota_numero) as x,
                 abs(coalesce(t.pago_em, t.vencimento) - coalesce(s.emissao_dia, current_date)) as dist, t.numero
            from public.financeiro_titulos t
           where t.origem in ('avulso', 'conta_fixa', 'terceiro', 'carga_focco') and t.situacao in ('aberto', 'pago') and t.empresa = s.empresa
             and regexp_replace(coalesce(t.credor_doc, ''), '\D', '', 'g') = s.prestador_doc
             and not exists (select 1 from public.financeiro_notas_servico o where o.titulo_id = t.id)
           order by dist, t.numero limit 12) c), '[]'::jsonb) end,
      'pedidos', case when n.situacao <> 'segurada' then '[]'::jsonb else coalesce((
        select jsonb_agg(jsonb_build_object('numero', g.numero, 'status', g.status, 'valor', g.valor) order by g.numero)
          from public.terceiros_pagamentos g join public.terceiros_prestadores pr on pr.id = g.prestador_id
         where g.titulo_id is null and g.status not in ('devolvido', 'cancelado', 'pago')
           and regexp_replace(coalesce(pr.cnpj_cpf, ''), '\D', '', 'g') = s.prestador_doc), '[]'::jsonb) end
    ) order by (n.situacao <> 'segurada'), s.emissao_dia desc nulls last, s.numero), '[]'::jsonb))
    from public.financeiro_notas_servico n
    join public.fiscal_servicos s on s.chave = n.chave
    left join public.fiscal_servicos_valores v on v.chave = n.chave
   where n.situacao in ('segurada', 'ligada', 'dispensada')
$$;

-- ═══ As funções que já existem ═════════════════════════════════════════════════════════════
do $mig$
declare r record; v_def text;
begin
  for r in
    select * from (values
      -- o título mostra a nota de serviço (a própria ou a ligada)
      ('public.financeiro_titulos_ler(uuid[])',
        $a$from public.viagens vg where vg.id::text = split_part(t.chave, ':', 2)) end$a$,
        $b$from public.viagens vg where vg.id::text = split_part(t.chave, ':', 2)) end,
        'servico', (select jsonb_build_object('chave', sv.chave, 'numero', sv.numero, 'emissao_dia', sv.emissao_dia, 'municipio', sv.prestador_municipio, 'cancelada', sv.cancelada,
                   'so_pdf', sv.so_pdf, 'valor_servico', vv.valor_servico, 'desconto', vv.desconto, 'total_retencoes', vv.total_retencoes, 'ret_iss', vv.ret_iss, 'ret_irrf', vv.ret_irrf,
                   'ret_inss', vv.ret_inss, 'ret_sociais', vv.ret_sociais, 'valor_liquido', vv.valor_liquido, 'descricao', case when p_ids is null then null else vv.descricao end)
            from public.fiscal_servicos sv left join public.fiscal_servicos_valores vv on vv.chave = sv.chave
           where sv.chave = case when t.origem = 'nfse' then t.chave else (select ns.chave from public.financeiro_notas_servico ns where ns.titulo_id = t.id) end)$b$),
      -- o estorno refaz o acerto pela nota de serviço
      ('public.financeiro_titulo_gravar(jsonb)',
        $a$perform public.financeiro_titulos_sincronizar_viagem(split_part(t.chave, ':', 2)::uuid, false);$a$,
        $b$perform public.financeiro_titulos_sincronizar_viagem(split_part(t.chave, ':', 2)::uuid, false);
    elsif t.origem = 'nfse' then
      perform public.financeiro_titulos_sincronizar_nfse(t.chave);$b$),
      -- não se reabre o título de uma nota de serviço cancelada
      ('public.financeiro_titulo_gravar(jsonb)',
        $a$coalesce(public.financeiro_titulos_motivo_da_nota(t.chave), public.financeiro_titulos_motivo_do_cte(t.chave))$a$,
        $b$coalesce(public.financeiro_titulos_motivo_da_nota(t.chave), public.financeiro_titulos_motivo_do_cte(t.chave),
      (select 'A nota de serviço foi cancelada.' from public.fiscal_servicos sv where sv.chave = t.chave and sv.cancelada and t.origem = 'nfse'))$b$),
      -- "Conferir com as notas" passa também pelas notas de serviço
      ('public.financeiro_titulos_refazer()', $a$v_viagens int := 0;$a$, $b$v_viagens int := 0; v_servicos int := 0;$b$),
      ('public.financeiro_titulos_refazer()',
        $a$for vid in select distinct split_part(chave, ':', 2)::uuid$a$,
        $b$for k in select chave from public.fiscal_servicos order by emissao_dia, chave loop
    r := public.financeiro_titulos_sincronizar_nfse(k);
    v_servicos := v_servicos + 1;
    v_criados := v_criados + coalesce((r ->> 'criados')::int, 0);
    v_cancelados := v_cancelados + coalesce((r ->> 'cancelados')::int, 0);
    v_reabertos := v_reabertos + coalesce((r ->> 'reabertos')::int, 0);
  end loop;
  for vid in select distinct split_part(chave, ':', 2)::uuid$b$),
      ('public.financeiro_titulos_refazer()', $a$'ctes', v_ctes,$a$, $b$'ctes', v_ctes, 'servicos', v_servicos,$b$),
      -- a conta do Focco com o mesmo número dá lugar à da nota de serviço, como na nota de produto
      ('public.financeiro_carga_nota_chegou_pagar()', $a$(new.origem = 'nota_sem_parcela'$a$, $b$(new.origem in ('nota_sem_parcela', 'nfse')$b$)
    ) as t(fn, antes, depois)
  loop
    v_def := replace(pg_get_functiondef(r.fn::regprocedure), E'\r\n', E'\n');
    if (length(v_def) - length(replace(v_def, r.antes, ''))) <> length(r.antes) then
      raise exception 'Trecho não encontrado (ou repetido) em %: %', r.fn, r.antes;
    end if;
    execute replace(v_def, r.antes, r.depois);
  end loop;
end $mig$;

drop trigger if exists financeiro_carga_nota_chegou on public.financeiro_titulos;
create trigger financeiro_carga_nota_chegou after insert on public.financeiro_titulos
  for each row when (new.origem in ('nota_parcela', 'nota_sem_parcela', 'nfse')) execute function public.financeiro_carga_nota_chegou_pagar();

-- ═══ Quem executa ═══════════════════════════════════════════════════════════════════════════
revoke all on function public.financeiro_nfse_valor(text) from public, anon, authenticated;
revoke all on function public.financeiro_nfse_retidos(text) from public, anon, authenticated;
revoke all on function public.financeiro_nfse_motivo_para_segurar(text) from public, anon, authenticated;
revoke all on function public.financeiro_nfse_criar_titulo(text, text, uuid, text) from public, anon, authenticated;
revoke all on function public.financeiro_titulos_sincronizar_nfse(text) from public, anon, authenticated;
revoke all on function public.financeiro_titulos_da_nota_de_servico() from public, anon, authenticated;
revoke all on function public.financeiro_nfse_conta_cancelada() from public, anon, authenticated;
revoke all on function public.financeiro_nota_servico_gravar(jsonb) from public, anon;
grant execute on function public.financeiro_nota_servico_gravar(jsonb) to authenticated;
revoke all on function public.financeiro_notas_servico_ler() from public, anon;
grant execute on function public.financeiro_notas_servico_ler() to authenticated;
-- a leitura roda com o poder de quem chama: ela precisa da conta do líquido
grant execute on function public.financeiro_nfse_valor(text) to authenticated;
