-- Licitações L3b (30/11/2026, PLANO_LICITACOES_CONTRATOS.md): as ENTREGAS de cada empenho, o alerta de prazo de entrega no Calendário e a recusa de cancelar o empenho que já tem entrega.
--
-- Decisões (30/11/2026): (1) a L3 saiu em duas partes e esta é a segunda; (2) o banco RECUSA a entrega que passa do que falta do empenho e diz quanto falta (o mesmo critério do empenho que
-- passa do saldo da ata); (3) o aviso de entrega nasce 15 dias antes do prazo (a data limite do empenho) e volta aos 5 dias (cada um tem a sua chave: quem marcou "Já cuidei" no primeiro
-- é avisado de novo nos 5 dias), segue até 15 dias depois do prazo e só vale enquanto faltar entregar; vai ao perfil Licitações e ao responsável da ata, como o aviso de vigência.
-- Os prazos de 15 e 5 dias são suposição minha: a pergunta 12 da gerente segue sem resposta.
--
-- O que muda no banco:
--  1) `licitacao_entregas` + `licitacao_entrega_itens`: cada entrega feita contra um empenho (o dia, quem recebeu no órgão, as quantidades por item). Sem dinheiro: o valor do que foi entregue
--     se calcula pela cópia do preço da linha do empenho, que já existe. Nada se apaga: a entrega errada se cancela, com motivo, e o que ela tinha entregue volta a faltar.
--  2) QUEM GRAVA SÃO AS FUNÇÕES `licitacao_entrega_gravar` e `licitacao_entrega_cancelar` (tudo ou nada; travam a ata como as dos empenhos, então entrega, empenho e item da mesma ata não se
--     atropelam; identidade pela `uid_efetivo()`; deixam histórico). Códigos LG000 a LG041. As tabelas só têm política de leitura: tela nova grava por elas, nunca por `insert` ou `update` direto.
--  3) `licitacao_empenho_cancelar` passa a recusar o empenho que tem entrega ativa (LE042) e `licitacao_empenho_gravar` a recusar baixar a quantidade de uma linha abaixo do que já foi entregue dela (LE043).
--  4) `licitacao_instrumento_detalhe` traz as entregas de cada empenho; `licitacao_instrumentos_saldos` ganha as colunas de entrega (em aberto, atrasadas e o próximo prazo).
--  5) Calendário: a fonte `contrato_entrega` (um evento por empenho ativo com data limite, "concluído" quando tudo foi entregue, sem alerta no próprio evento) e um ramo novo em `calendario_alvos`
--     (os dois avisos). Nenhuma tabela, política, gatilho ou índice das telas de todos é tocado: `calendario_eventos_contratos` e `calendario_alvos` só ganham um ramo.
-- Reverter: licitacoes_instrumentos_l3b_reverter.sql (só antes de haver entregas). Teste (tudo desfeito): licitacoes_instrumentos_l3b_teste.sql.
set local lock_timeout = '3s';

-- 1) as entregas ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
create table if not exists public.licitacao_entregas (
  id uuid primary key default gen_random_uuid(),
  instrumento_id uuid not null references public.licitacao_instrumentos(id) on delete restrict,
  empenho_id uuid not null references public.licitacao_empenhos(id) on delete restrict,
  numero integer not null check (numero > 0),             -- 1, 2, 3... dentro do empenho (só para a conversa: "a entrega 2 do empenho X"); nunca se reaproveita
  data_entrega date not null,                              -- o dia em que a entrega foi FEITA (o real); data de amanhã em diante o banco recusa
  quem_recebeu text,                                       -- quem, no órgão, recebeu (texto livre: é gente do órgão, não do sistema; o nome não termina em "_por" para o gatilho de pessoa não o tomar por usuário)
  observacao text,
  situacao text not null default 'ativa' check (situacao in ('ativa', 'cancelada')),
  motivo_cancelamento text,
  cancelado_em timestamptz,
  cancelado_por_nome text,
  historico jsonb not null default '[]'::jsonb,
  criado_por text,
  criado_por_nome text,
  criado_em timestamptz not null default now(),
  atualizado_por_nome text,
  atualizado_em timestamptz not null default now(),
  unique (empenho_id, numero)
);
create index if not exists licitacao_entregas_instr_idx on public.licitacao_entregas (instrumento_id);

create table if not exists public.licitacao_entrega_itens (
  id uuid primary key default gen_random_uuid(),
  entrega_id uuid not null references public.licitacao_entregas(id) on delete restrict,
  item_id uuid not null references public.licitacao_instrumento_itens(id) on delete restrict,
  quantidade numeric(14, 3) not null check (quantidade > 0),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (entrega_id, item_id)
);
create index if not exists licitacao_entrega_itens_item_idx on public.licitacao_entrega_itens (item_id);

alter table public.licitacao_entregas enable row level security;
alter table public.licitacao_entrega_itens enable row level security;
drop policy if exists etapa17_le on public.licitacao_entregas;
create policy etapa17_le on public.licitacao_entregas for select to authenticated using ((select public.tem_alguma_aba(array['licitacoes'])));
drop policy if exists etapa17_le on public.licitacao_entrega_itens;
create policy etapa17_le on public.licitacao_entrega_itens for select to authenticated using ((select public.tem_alguma_aba(array['licitacoes'])));
-- o Supabase dá escrita por padrão: aqui só as funções gravam
revoke all on public.licitacao_entregas, public.licitacao_entrega_itens from anon, public;
revoke insert, update, delete, truncate, references, trigger on public.licitacao_entregas, public.licitacao_entrega_itens from authenticated;

-- as colunas de pessoa (criado_por, criado_por_nome, atualizado_por_nome, cancelado_por_nome) ganham o ID ao lado e o gatilho que acompanha o renome (PLANO_USUARIOS_POR_ID)
select public.pessoa_aplicar_lote(array['licitacao_entregas']);

-- 2) o ajudante: quantos itens do empenho ainda têm o que entregar (a regra de "em aberto" mora aqui; só o Calendário, que roda com poder de dono, o chama) ---------------------------------
create or replace function public.licitacao_empenho_itens_a_entregar(p_empenho_id uuid)
returns integer language sql stable set search_path to 'public', 'pg_temp' as $f$
  select count(*)::integer from public.licitacao_empenho_itens ei
   where ei.empenho_id = p_empenho_id
     and ei.quantidade > coalesce((select sum(gi.quantidade) from public.licitacao_entrega_itens gi join public.licitacao_entregas g on g.id = gi.entrega_id
                                    where g.empenho_id = ei.empenho_id and g.situacao = 'ativa' and gi.item_id = ei.item_id), 0)
$f$;
revoke all on function public.licitacao_empenho_itens_a_entregar(uuid) from public, anon, authenticated;

-- 3) as entregas ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
-- p_dados: {empenho_id (só ao criar), data_entrega, quem_recebeu, observacao, itens: [{item_id, quantidade}]}. Ao ALTERAR, `itens` (se vier) é a lista inteira: as linhas que já existiam têm de
-- continuar (para tirar um item, cancele a entrega e registre de novo: nada se apaga); a quantidade pode subir (dentro do que falta) ou descer, e item novo pode entrar.
-- Devolve `avisos` (entrega antes de recebermos o empenho, entrega depois do prazo): avisam e não impedem; e `completa` (o empenho ficou todo entregue).
create or replace function public.licitacao_entrega_gravar(p_id uuid, p_dados jsonb, p_atualizado_em timestamptz default null)
returns jsonb language plpgsql security definer set search_path to 'public', 'pg_temp' as $f$
declare
  a jsonb := public.licitacao_contrato_ator();
  d jsonb := coalesce(p_dados, '{}'::jsonb);
  v_inserindo boolean := (p_id is null);
  v_emp_id uuid; v_emp public.licitacao_empenhos%rowtype; v_ins public.licitacao_instrumentos%rowtype;
  v_antes public.licitacao_entregas%rowtype; v_novo public.licitacao_entregas%rowtype;
  v_agora timestamptz := now(); v_hoje date := (now() at time zone 'America/Sao_Paulo')::date;
  v_autor text; v_mudou text[] := '{}'; v_linhas text[] := '{}';
  v_el jsonb; v_item public.licitacao_instrumento_itens%rowtype; v_linha public.licitacao_empenho_itens%rowtype; v_ja public.licitacao_entrega_itens%rowtype;
  v_item_id uuid; v_qtd numeric; v_n int; v_rot text; v_estouro text; v_entrada jsonb; v_avisos jsonb := '[]'::jsonb; v_nitens int; v_faltam int;
begin
  if a is null then return jsonb_build_object('ok', false, 'codigo', 'LG000', 'erro', 'Você não tem acesso às Licitações para registrar uma entrega.'); end if;
  v_autor := a->>'autor';
  begin
    if v_inserindo then
      v_emp_id := nullif(btrim(d->>'empenho_id'), '')::uuid;
    else
      select g.empenho_id into v_emp_id from public.licitacao_entregas g where g.id = p_id;
    end if;
    if v_emp_id is null then raise exception '%', 'LG002|Não achei ' || case when v_inserindo then 'o empenho desta entrega' else 'esta entrega' end || ' (talvez a lista esteja antiga). Releia e faça de novo.'; end if;
    select e.* into v_emp from public.licitacao_empenhos e where e.id = v_emp_id;
    if v_emp.id is null then raise exception '%', 'LG002|Não achei o empenho desta entrega (talvez a lista esteja antiga). Releia e faça de novo.'; end if;
    -- o instrumento é o que se trava (como nos itens e nos empenhos): o que falta entregar é conferido de verdade, mesmo que a tela mostrasse um número velho
    select * into v_ins from public.licitacao_instrumentos where id = v_emp.instrumento_id for update;
    if v_ins.id is null then raise exception '%', 'LG001|Não achei a ata ou o contrato desta entrega (talvez a lista esteja antiga).'; end if;
    select e.* into v_emp from public.licitacao_empenhos e where e.id = v_emp_id for update;   -- relido debaixo da trava: o empenho pode ter sido cancelado enquanto esperávamos
    if v_emp.situacao = 'cancelado' then raise exception '%', 'LG005|O empenho ' || v_emp.numero_ne || ' está cancelado e não recebe entrega.'; end if;

    if v_inserindo then
      v_novo := null;
      v_novo.id := gen_random_uuid(); v_novo.instrumento_id := v_ins.id; v_novo.empenho_id := v_emp.id; v_novo.situacao := 'ativa';
      v_novo.numero := coalesce((select max(g.numero) from public.licitacao_entregas g where g.empenho_id = v_emp.id), 0) + 1;
    else
      select * into v_antes from public.licitacao_entregas where id = p_id for update;
      if v_antes.id is null then raise exception '%', 'LG002|Não achei esta entrega (talvez a lista esteja antiga). Releia e faça de novo.'; end if;
      if v_antes.situacao = 'cancelada' then raise exception '%', 'LG004|Esta entrega está cancelada e não se altera. Se precisar dela, registre uma entrega nova.'; end if;
      if p_atualizado_em is not null and v_antes.atualizado_em <> p_atualizado_em then
        raise exception '%', 'LG003|Outra pessoa mexeu nesta entrega depois que você abriu. Releia e faça de novo.';
      end if;
      v_novo := v_antes;
    end if;

    if d ? 'data_entrega' then v_novo.data_entrega := nullif(btrim(d->>'data_entrega'), '')::date; end if;
    if d ? 'quem_recebeu' then v_novo.quem_recebeu := nullif(btrim(d->>'quem_recebeu'), ''); end if;
    if d ? 'observacao' then v_novo.observacao := nullif(btrim(d->>'observacao'), ''); end if;

    -- as regras que a tela também confere (o banco não confia na tela)
    if v_novo.data_entrega is null then raise exception '%', 'LG010|Diga o dia em que a entrega foi feita.'; end if;
    if v_novo.data_entrega < date '2000-01-01' then raise exception '%', 'LG012|A data da entrega (' || to_char(v_novo.data_entrega, 'DD/MM/YYYY') || ') não parece certa. Confira o ano.'; end if;
    if v_novo.data_entrega > v_hoje then
      raise exception '%', 'LG011|A data da entrega (' || to_char(v_novo.data_entrega, 'DD/MM/YYYY') || ') é depois de hoje. Registre a entrega no dia em que ela acontecer.';
    end if;

    if not v_inserindo then
      if v_novo.data_entrega is distinct from v_antes.data_entrega then v_mudou := array_append(v_mudou, 'data da entrega'); end if;
      if v_novo.quem_recebeu is distinct from v_antes.quem_recebeu then v_mudou := array_append(v_mudou, 'quem recebeu'); end if;
      if v_novo.observacao is distinct from v_antes.observacao then v_mudou := array_append(v_mudou, 'observação'); end if;
    end if;

    -- as linhas: o que a entrega levou de cada item do empenho
    if d ? 'itens' then
      if jsonb_typeof(d->'itens') <> 'array' or jsonb_array_length(d->'itens') = 0 then raise exception '%', 'LG013|Escolha ao menos um item para a entrega e diga a quantidade.'; end if;
      if jsonb_array_length(d->'itens') > 300 then raise exception '%', 'LG019|Itens demais numa entrega só: no máximo 300.'; end if;
      select count(*) into v_n from (select e.value->>'item_id' from jsonb_array_elements(d->'itens') e group by 1 having count(*) > 1) q;
      if v_n > 0 then raise exception '%', 'LG016|O mesmo item veio duas vezes na entrega.'; end if;
      if not v_inserindo then
        -- nada se apaga: quem quer tirar um item cancela a entrega e registra de novo
        select count(*) into v_n from public.licitacao_entrega_itens gi where gi.entrega_id = v_novo.id
           and not exists (select 1 from jsonb_array_elements(d->'itens') e where nullif(btrim(e.value->>'item_id'), '')::uuid = gi.item_id);
        if v_n > 0 then raise exception '%', 'LG017|Para tirar um item da entrega, cancele a entrega e registre de novo (nada se apaga).'; end if;
      end if;
    elsif v_inserindo then
      raise exception '%', 'LG013|Escolha ao menos um item para a entrega e diga a quantidade.';
    end if;

    if v_inserindo then
      insert into public.licitacao_entregas (id, instrumento_id, empenho_id, numero, data_entrega, quem_recebeu, observacao, situacao, historico, criado_por, criado_por_nome, criado_em, atualizado_por_nome, atualizado_em)
        values (v_novo.id, v_ins.id, v_emp.id, v_novo.numero, v_novo.data_entrega, v_novo.quem_recebeu, v_novo.observacao, 'ativa', '[]'::jsonb, a->>'email', v_autor, v_agora, v_autor, v_agora);
    end if;

    if d ? 'itens' then
      for v_el in select e.value from jsonb_array_elements(d->'itens') e loop
        v_item_id := nullif(btrim(v_el->>'item_id'), '')::uuid;
        v_qtd := nullif(btrim(v_el->>'quantidade'), '')::numeric;
        if v_item_id is null then raise exception '%', 'LG014|Falta dizer qual é o item de uma das linhas da entrega.'; end if;
        select * into v_linha from public.licitacao_empenho_itens ei where ei.empenho_id = v_emp.id and ei.item_id = v_item_id;
        if v_linha.id is null then raise exception '%', 'LG014|Um dos itens não faz parte do empenho ' || v_emp.numero_ne || ' (talvez a lista esteja antiga).'; end if;
        select * into v_item from public.licitacao_instrumento_itens i where i.id = v_item_id;
        v_rot := coalesce(nullif(v_item.numero, ''), v_item.ordem::text);
        if v_qtd is null or v_qtd <= 0 then raise exception '%', 'LG015|A quantidade do item ' || v_rot || ' (' || left(v_item.descricao, 50) || ') tem de ser maior que zero.'; end if;
        select * into v_ja from public.licitacao_entrega_itens gi where gi.entrega_id = v_novo.id and gi.item_id = v_item_id;
        if v_ja.id is null then
          insert into public.licitacao_entrega_itens (entrega_id, item_id, quantidade, criado_em, atualizado_em) values (v_novo.id, v_item_id, v_qtd, v_agora, v_agora);
          v_linhas := array_append(v_linhas, 'item ' || v_rot || ': ' || public.licitacao_qtd_texto(v_qtd) || ' ' || v_item.unidade);
        elsif v_ja.quantidade <> v_qtd then
          update public.licitacao_entrega_itens set quantidade = v_qtd, atualizado_em = v_agora where id = v_ja.id;
          v_linhas := array_append(v_linhas, 'item ' || v_rot || ': ' || public.licitacao_qtd_texto(v_ja.quantidade) || ' → ' || public.licitacao_qtd_texto(v_qtd) || ' ' || v_item.unidade);
        end if;
      end loop;
    end if;

    -- o que falta entregar: a entrega não passa do que o empenho pediu e as outras entregas ativas ainda não entregaram. Passou, o banco recusa e diz quanto falta
    -- (a tela mostrava um número que pode ter ficado velho).
    select string_agg('Item ' || coalesce(nullif(z.numero, ''), z.ordem::text) || ' (' || left(z.descricao, 50) || '): você entrega ' || public.licitacao_qtd_texto(z.entrega) || ' ' || z.unidade
                      || ' e faltam ' || public.licitacao_qtd_texto(z.falta) || ' ' || z.unidade || '.', ' ' order by z.ordem)
      into v_estouro
      from (select i.numero, i.ordem, i.descricao, i.unidade, gi.quantidade as entrega,
                   greatest(ei.quantidade - coalesce((select sum(x.quantidade) from public.licitacao_entrega_itens x join public.licitacao_entregas g2 on g2.id = x.entrega_id
                              where g2.empenho_id = v_emp.id and g2.situacao = 'ativa' and g2.id <> v_novo.id and x.item_id = gi.item_id), 0), 0) as falta
              from public.licitacao_entrega_itens gi
              join public.licitacao_instrumento_itens i on i.id = gi.item_id
              join public.licitacao_empenho_itens ei on ei.empenho_id = v_emp.id and ei.item_id = gi.item_id
             where gi.entrega_id = v_novo.id) z
     where z.entrega > z.falta;
    if v_estouro is not null then raise exception '%', 'LG030|Passou do que falta entregar do empenho ' || v_emp.numero_ne || '. ' || v_estouro; end if;

    if not v_inserindo and array_length(v_mudou, 1) is null and array_length(v_linhas, 1) is null then
      return jsonb_build_object('ok', true, 'id', v_antes.id, 'numero', v_antes.numero, 'atualizado_em', v_antes.atualizado_em, 'sem_mudanca', true, 'avisos', '[]'::jsonb);
    end if;

    select count(*) into v_nitens from public.licitacao_entrega_itens gi where gi.entrega_id = v_novo.id;
    v_entrada := jsonb_build_object('em', v_agora, 'por', v_autor, 'acao', case when v_inserindo then 'criada' else 'editada' end)
      || case when v_inserindo then '{}'::jsonb else jsonb_build_object('campos', to_jsonb(v_mudou)) end
      || case when array_length(v_linhas, 1) is null then '{}'::jsonb else jsonb_build_object('itens', to_jsonb(v_linhas)) end;
    if v_inserindo then
      update public.licitacao_entregas set historico = jsonb_build_array(v_entrada) where id = v_novo.id;
    else
      update public.licitacao_entregas t set data_entrega = v_novo.data_entrega, quem_recebeu = v_novo.quem_recebeu, observacao = v_novo.observacao,
             historico = coalesce(t.historico, '[]'::jsonb) || jsonb_build_array(v_entrada), atualizado_em = v_agora, atualizado_por_nome = v_autor
       where t.id = v_novo.id;
    end if;
    -- o histórico do instrumento diz o fato SEM número de dinheiro (quem lê o histórico pode não ver valores)
    perform public.licitacao_instrumento_anotar(v_ins.id, jsonb_build_object('em', v_agora, 'por', v_autor,
      'acao', case when v_inserindo then 'entrega_registrada' else 'entrega_alterada' end,
      'texto', case when v_inserindo then 'registrou a entrega ' || v_novo.numero || ' do empenho ' || v_emp.numero_ne || ' (' || v_nitens || case when v_nitens = 1 then ' item)' else ' itens)' end
                    else 'alterou a entrega ' || v_novo.numero || ' do empenho ' || v_emp.numero_ne || ': ' || array_to_string(v_mudou || coalesce(v_linhas, '{}'), '; ') end));

    -- avisos: só avisam (a entrega foi gravada)
    if v_emp.recebida_em is not null and v_novo.data_entrega < v_emp.recebida_em then
      v_avisos := v_avisos || jsonb_build_array(jsonb_build_object('codigo', 'antes_do_empenho', 'texto', 'A data da entrega (' || to_char(v_novo.data_entrega, 'DD/MM/YYYY')
        || ') é antes do dia em que recebemos o empenho (' || to_char(v_emp.recebida_em, 'DD/MM/YYYY') || '). Confira as datas.'));
    end if;
    if v_emp.data_limite is not null and v_novo.data_entrega > v_emp.data_limite then
      v_avisos := v_avisos || jsonb_build_array(jsonb_build_object('codigo', 'depois_do_prazo', 'texto', 'A entrega foi depois da data limite do empenho (' || to_char(v_emp.data_limite, 'DD/MM/YYYY')
        || '): ' || (v_novo.data_entrega - v_emp.data_limite) || case when v_novo.data_entrega - v_emp.data_limite = 1 then ' dia' else ' dias' end || ' de atraso.'));
    end if;
    v_faltam := public.licitacao_empenho_itens_a_entregar(v_emp.id);
    return jsonb_build_object('ok', true, 'id', v_novo.id, 'numero', v_novo.numero, 'atualizado_em', v_agora, 'avisos', v_avisos, 'completa', v_faltam = 0);
  exception
    when raise_exception then
      if position('|' in sqlerrm) <> 6 then raise; end if;
      return jsonb_build_object('ok', false, 'codigo', left(sqlerrm, 5), 'erro', substr(sqlerrm, 7), 'reler', left(sqlerrm, 5) in ('LG001', 'LG002', 'LG003'));
    when unique_violation then
      return jsonb_build_object('ok', false, 'codigo', 'LG020', 'erro', 'Outra pessoa registrou uma entrega neste empenho ao mesmo tempo. Releia e faça de novo.', 'reler', true);
    when invalid_text_representation or invalid_datetime_format or datetime_field_overflow or numeric_value_out_of_range then
      return jsonb_build_object('ok', false, 'codigo', 'LG021', 'erro', 'Algum campo veio num formato que não entendi (data, número ou código). Confira e tente de novo.');
    when check_violation then
      return jsonb_build_object('ok', false, 'codigo', 'LG022', 'erro', 'Algum valor está fora do que o cadastro aceita (data ou quantidade). Confira e tente de novo.');
  end;
end
$f$;
revoke all on function public.licitacao_entrega_gravar(uuid, jsonb, timestamptz) from public, anon;
grant execute on function public.licitacao_entrega_gravar(uuid, jsonb, timestamptz) to authenticated;

-- cancelar uma entrega: o que ela tinha entregue volta a faltar; nada se apaga (a linha fica, com o motivo, quem e quando)
create or replace function public.licitacao_entrega_cancelar(p_id uuid, p_motivo text, p_atualizado_em timestamptz default null)
returns jsonb language plpgsql security definer set search_path to 'public', 'pg_temp' as $f$
declare
  a jsonb := public.licitacao_contrato_ator();
  v_instr uuid; v_ins public.licitacao_instrumentos%rowtype; v_emp public.licitacao_empenhos%rowtype; v_antes public.licitacao_entregas%rowtype;
  v_agora timestamptz := now(); v_autor text; v_motivo text := btrim(coalesce(p_motivo, ''));
begin
  if a is null then return jsonb_build_object('ok', false, 'codigo', 'LG000', 'erro', 'Você não tem acesso às Licitações para cancelar uma entrega.'); end if;
  v_autor := a->>'autor';
  begin
    select g.instrumento_id into v_instr from public.licitacao_entregas g where g.id = p_id;
    if v_instr is null then raise exception '%', 'LG002|Não achei esta entrega (talvez a lista esteja antiga). Releia e faça de novo.'; end if;
    select * into v_ins from public.licitacao_instrumentos where id = v_instr for update;
    select * into v_antes from public.licitacao_entregas where id = p_id for update;
    if v_antes.id is null then raise exception '%', 'LG002|Não achei esta entrega (talvez a lista esteja antiga). Releia e faça de novo.'; end if;
    if v_antes.situacao = 'cancelada' then raise exception '%', 'LG041|Esta entrega já está cancelada.'; end if;
    if p_atualizado_em is not null and v_antes.atualizado_em <> p_atualizado_em then
      raise exception '%', 'LG003|Outra pessoa mexeu nesta entrega depois que você abriu. Releia e faça de novo.';
    end if;
    if length(v_motivo) < 5 then raise exception '%', 'LG040|Diga o motivo do cancelamento (5 letras ou mais).'; end if;
    select * into v_emp from public.licitacao_empenhos where id = v_antes.empenho_id;
    update public.licitacao_entregas t set situacao = 'cancelada', motivo_cancelamento = v_motivo, cancelado_em = v_agora, cancelado_por_nome = v_autor,
           historico = coalesce(t.historico, '[]'::jsonb) || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', v_autor, 'acao', 'cancelada', 'motivo', v_motivo)),
           atualizado_em = v_agora, atualizado_por_nome = v_autor
     where t.id = v_antes.id;
    perform public.licitacao_instrumento_anotar(v_ins.id, jsonb_build_object('em', v_agora, 'por', v_autor, 'acao', 'entrega_cancelada',
      'texto', 'cancelou a entrega ' || v_antes.numero || ' do empenho ' || coalesce(v_emp.numero_ne, '?') || ' (' || v_motivo || '); o que ela tinha entregue voltou a faltar'));
    return jsonb_build_object('ok', true, 'id', v_antes.id, 'atualizado_em', v_agora);
  exception
    when raise_exception then
      if position('|' in sqlerrm) <> 6 then raise; end if;
      return jsonb_build_object('ok', false, 'codigo', left(sqlerrm, 5), 'erro', substr(sqlerrm, 7), 'reler', left(sqlerrm, 5) in ('LG002', 'LG003'));
  end;
end
$f$;
revoke all on function public.licitacao_entrega_cancelar(uuid, text, timestamptz) from public, anon;
grant execute on function public.licitacao_entrega_cancelar(uuid, text, timestamptz) to authenticated;

-- 4) os empenhos passam a conhecer as entregas ----------------------------------------------------------------------------------------------------------------------------------------------
-- (a) LE043: a quantidade de uma linha do empenho não desce abaixo do que já foi entregue dela; (b) LE042: o empenho com entrega ativa não se cancela. O resto das duas funções é o da L3a.
create or replace function public.licitacao_empenho_gravar(p_id uuid, p_dados jsonb, p_atualizado_em timestamptz default null)
returns jsonb language plpgsql security definer set search_path to 'public', 'pg_temp' as $f$
declare
  a jsonb := public.licitacao_contrato_ator();
  d jsonb := coalesce(p_dados, '{}'::jsonb);
  v_inserindo boolean := (p_id is null);
  v_instr uuid; v_ins public.licitacao_instrumentos%rowtype;
  v_antes public.licitacao_empenhos%rowtype; v_novo public.licitacao_empenhos%rowtype;
  v_agora timestamptz := now(); v_autor text; v_mudou text[] := '{}'; v_linhas text[] := '{}';
  v_el jsonb; v_item public.licitacao_instrumento_itens%rowtype; v_ja public.licitacao_empenho_itens%rowtype;
  v_item_id uuid; v_qtd numeric; v_n int; v_linha_id uuid; v_estouro text; v_orgao_norm text;
  v_avisos jsonb := '[]'::jsonb; v_l record; v_entrada jsonb; v_rot text; v_nitens int; v_entregue numeric;
begin
  if a is null then return jsonb_build_object('ok', false, 'codigo', 'LE000', 'erro', 'Você não tem acesso às Licitações para gravar um empenho.'); end if;
  v_autor := a->>'autor';
  begin
    if v_inserindo then
      v_instr := nullif(btrim(d->>'instrumento_id'), '')::uuid;
    else
      select e.instrumento_id into v_instr from public.licitacao_empenhos e where e.id = p_id;
      if v_instr is null then raise exception '%', 'LE002|Não achei este empenho (talvez a lista esteja antiga). Releia e faça de novo.'; end if;
    end if;
    -- o instrumento é o que se trava: dois empenhos da mesma ata ao mesmo tempo esperam a vez e cada um confere o saldo de verdade
    select * into v_ins from public.licitacao_instrumentos where id = v_instr for update;
    if v_ins.id is null then raise exception '%', 'LE001|Não achei a ata ou o contrato deste empenho (talvez a lista esteja antiga).'; end if;

    if v_inserindo then
      v_novo := null;
      v_novo.id := gen_random_uuid(); v_novo.instrumento_id := v_ins.id; v_novo.situacao := 'ativo';
    else
      select * into v_antes from public.licitacao_empenhos where id = p_id for update;
      if v_antes.id is null then raise exception '%', 'LE002|Não achei este empenho (talvez a lista esteja antiga). Releia e faça de novo.'; end if;
      if v_antes.situacao = 'cancelado' then raise exception '%', 'LE004|Este empenho está cancelado e não se altera. Se precisar dele, lance um empenho novo.'; end if;
      if p_atualizado_em is not null and v_antes.atualizado_em <> p_atualizado_em then
        raise exception '%', 'LE003|Outra pessoa mexeu neste empenho depois que você abriu. Releia e faça de novo.';
      end if;
      v_novo := v_antes;
    end if;

    if d ? 'numero_ne' then v_novo.numero_ne := btrim(coalesce(d->>'numero_ne', '')); end if;
    if d ? 'forma' then v_novo.forma := nullif(btrim(d->>'forma'), ''); end if;
    if d ? 'orgao' then v_novo.orgao := nullif(btrim(d->>'orgao'), ''); end if;
    if d ? 'data_emissao' then v_novo.data_emissao := nullif(btrim(d->>'data_emissao'), '')::date; end if;
    if d ? 'recebida_em' then v_novo.recebida_em := nullif(btrim(d->>'recebida_em'), '')::date; end if;
    if d ? 'prazo_dias' then v_novo.prazo_dias := nullif(btrim(d->>'prazo_dias'), '')::integer; end if;
    if d ? 'prazo_unidade' then v_novo.prazo_unidade := nullif(btrim(d->>'prazo_unidade'), ''); end if;
    if d ? 'data_limite' then v_novo.data_limite := nullif(btrim(d->>'data_limite'), '')::date; end if;
    if d ? 'local_entrega' then v_novo.local_entrega := nullif(btrim(d->>'local_entrega'), ''); end if;
    if d ? 'observacao' then v_novo.observacao := nullif(btrim(d->>'observacao'), ''); end if;
    if v_novo.prazo_dias is not null and v_novo.prazo_unidade is null then v_novo.prazo_unidade := 'corridos'; end if;

    -- as regras que a tela também confere (o banco não confia na tela)
    if v_novo.numero_ne is null or v_novo.numero_ne = '' then raise exception '%', 'LE010|O número do empenho (NE) é obrigatório.'; end if;
    if v_ins.tipo = 'ata_srp' then
      if v_novo.forma is null then raise exception '%', 'LE011|Diga a forma do empenho: do órgão gerenciador, de órgão participante ou de adesão (carona).'; end if;
      if v_novo.forma in ('participante', 'adesao') and coalesce(v_novo.orgao, '') = '' then
        raise exception '%', 'LE012|Diga o órgão ' || case when v_novo.forma = 'adesao' then 'que aderiu à ata' else 'participante' end || ': a conta da adesão e do participante é por órgão.';
      end if;
    else
      v_novo.forma := null;   -- contrato não tem forma: todo empenho gasta o saldo do contrato
    end if;
    if v_novo.data_limite is not null and v_novo.recebida_em is not null and v_novo.data_limite < v_novo.recebida_em then
      raise exception '%', 'LE018|A data limite de entrega é antes do dia em que recebemos o empenho.';
    end if;

    if not v_inserindo then
      if v_novo.numero_ne is distinct from v_antes.numero_ne then v_mudou := array_append(v_mudou, 'número do empenho'); end if;
      if v_novo.forma is distinct from v_antes.forma then v_mudou := array_append(v_mudou, 'forma'); end if;
      if v_novo.orgao is distinct from v_antes.orgao then v_mudou := array_append(v_mudou, 'órgão'); end if;
      if v_novo.data_emissao is distinct from v_antes.data_emissao then v_mudou := array_append(v_mudou, 'data de emissão'); end if;
      if v_novo.recebida_em is distinct from v_antes.recebida_em then v_mudou := array_append(v_mudou, 'dia em que recebemos o empenho'); end if;
      if v_novo.prazo_dias is distinct from v_antes.prazo_dias or v_novo.prazo_unidade is distinct from v_antes.prazo_unidade then v_mudou := array_append(v_mudou, 'prazo de entrega'); end if;
      if v_novo.data_limite is distinct from v_antes.data_limite then v_mudou := array_append(v_mudou, 'data limite de entrega'); end if;
      if v_novo.local_entrega is distinct from v_antes.local_entrega then v_mudou := array_append(v_mudou, 'local de entrega'); end if;
      if v_novo.observacao is distinct from v_antes.observacao then v_mudou := array_append(v_mudou, 'observação'); end if;
    end if;

    -- as linhas: o que o empenho pede de cada item
    if d ? 'itens' then
      if jsonb_typeof(d->'itens') <> 'array' or jsonb_array_length(d->'itens') = 0 then raise exception '%', 'LE013|Escolha ao menos um item para o empenho.'; end if;
      if jsonb_array_length(d->'itens') > 300 then raise exception '%', 'LE019|Itens demais num empenho só: no máximo 300.'; end if;
      select count(*) into v_n from (select e.value->>'item_id' from jsonb_array_elements(d->'itens') e group by 1 having count(*) > 1) q;
      if v_n > 0 then raise exception '%', 'LE016|O mesmo item veio duas vezes no empenho.'; end if;
      if not v_inserindo then
        -- nada se apaga: quem quer tirar um item cancela o empenho e lança de novo
        select count(*) into v_n from public.licitacao_empenho_itens ei where ei.empenho_id = v_novo.id
           and not exists (select 1 from jsonb_array_elements(d->'itens') e where nullif(btrim(e.value->>'item_id'), '')::uuid = ei.item_id);
        if v_n > 0 then raise exception '%', 'LE017|Para tirar um item do empenho, cancele o empenho e lance de novo (nada se apaga).'; end if;
      end if;
    elsif v_inserindo then
      raise exception '%', 'LE013|Escolha ao menos um item para o empenho.';
    end if;

    if v_inserindo then
      insert into public.licitacao_empenhos (id, instrumento_id, numero_ne, forma, orgao, data_emissao, recebida_em, prazo_dias, prazo_unidade, data_limite, local_entrega, observacao,
                                             situacao, historico, criado_por, criado_por_nome, criado_em, atualizado_por_nome, atualizado_em)
        values (v_novo.id, v_ins.id, v_novo.numero_ne, v_novo.forma, v_novo.orgao, v_novo.data_emissao, v_novo.recebida_em, v_novo.prazo_dias, v_novo.prazo_unidade, v_novo.data_limite,
                v_novo.local_entrega, v_novo.observacao, 'ativo', '[]'::jsonb, a->>'email', v_autor, v_agora, v_autor, v_agora);
    end if;

    if d ? 'itens' then
      for v_el in select e.value from jsonb_array_elements(d->'itens') e loop
        v_item_id := nullif(btrim(v_el->>'item_id'), '')::uuid;
        v_qtd := nullif(btrim(v_el->>'quantidade'), '')::numeric;
        if v_item_id is null then raise exception '%', 'LE014|Falta dizer qual é o item de uma das linhas do empenho.'; end if;
        select * into v_item from public.licitacao_instrumento_itens i where i.id = v_item_id and i.instrumento_id = v_ins.id;
        if v_item.id is null then raise exception '%', 'LE014|Um dos itens não é desta ata ou deste contrato (talvez a lista esteja antiga).'; end if;
        v_rot := coalesce(nullif(v_item.numero, ''), v_item.ordem::text);
        if v_qtd is null or v_qtd <= 0 then raise exception '%', 'LE015|A quantidade do item ' || v_rot || ' (' || left(v_item.descricao, 50) || ') tem de ser maior que zero.'; end if;
        select * into v_ja from public.licitacao_empenho_itens ei where ei.empenho_id = v_novo.id and ei.item_id = v_item_id;
        if v_ja.id is null then
          if v_item.situacao <> 'ativo' then raise exception '%', 'LE014|O item ' || v_rot || ' (' || left(v_item.descricao, 50) || ') foi retirado da lista e não aceita empenho.'; end if;
          v_linha_id := gen_random_uuid();
          insert into public.licitacao_empenho_itens (id, empenho_id, item_id, quantidade, criado_em, atualizado_em) values (v_linha_id, v_novo.id, v_item_id, v_qtd, v_agora, v_agora);
          -- a cópia do preço do item NESTA hora (o reajuste da ata não muda o empenho já emitido); feita pelo servidor, então vale até para quem não vê valores
          insert into public.licitacao_empenho_itens_valores (empenho_item_id, valor_unitario, atualizado_em)
            select v_linha_id, iv.valor_unitario, v_agora from public.licitacao_instrumento_itens_valores iv where iv.item_id = v_item_id and iv.valor_unitario is not null;
          v_linhas := array_append(v_linhas, 'item ' || v_rot || ': ' || public.licitacao_qtd_texto(v_qtd) || ' ' || v_item.unidade);
        elsif v_ja.quantidade <> v_qtd then
          -- LE043 (L3b, 30/11/2026): o empenho não pede menos do que as entregas ativas já levaram deste item (a conta fica certa: o que falta nunca fica negativo)
          select coalesce(sum(gi.quantidade), 0) into v_entregue from public.licitacao_entrega_itens gi join public.licitacao_entregas g on g.id = gi.entrega_id
           where g.empenho_id = v_novo.id and g.situacao = 'ativa' and gi.item_id = v_item_id;
          if v_qtd < v_entregue then
            raise exception '%', 'LE043|O item ' || v_rot || ' (' || left(v_item.descricao, 50) || ') já teve ' || public.licitacao_qtd_texto(v_entregue) || ' ' || v_item.unidade
              || ' entregues: o empenho não pode pedir menos que isso. Se a entrega foi lançada por engano, cancele a entrega.';
          end if;
          update public.licitacao_empenho_itens set quantidade = v_qtd, atualizado_em = v_agora where id = v_ja.id;
          v_linhas := array_append(v_linhas, 'item ' || v_rot || ': ' || public.licitacao_qtd_texto(v_ja.quantidade) || ' → ' || public.licitacao_qtd_texto(v_qtd) || ' ' || v_item.unidade);
        end if;
      end loop;
    end if;

    -- o saldo: tudo, menos a adesão, gasta o saldo da ata (ou do contrato). Passou, o banco recusa e diz quanto falta (a tela mostrava um saldo que pode ter ficado velho).
    if coalesce(v_novo.forma, '') <> 'adesao' then
      select string_agg('Item ' || coalesce(nullif(z.numero, ''), z.ordem::text) || ' (' || left(z.descricao, 50) || '): você pede ' || public.licitacao_qtd_texto(z.pede) || ' ' || z.unidade
                        || ' e o saldo é ' || public.licitacao_qtd_texto(z.saldo) || ' ' || z.unidade || '.', ' ' order by z.ordem)
        into v_estouro
        from (select i.numero, i.ordem, i.descricao, i.unidade, ei.quantidade as pede,
                     greatest(i.quantidade_registrada - coalesce((select sum(x.quantidade) from public.licitacao_empenho_itens x join public.licitacao_empenhos e2 on e2.id = x.empenho_id
                                where x.item_id = ei.item_id and x.empenho_id <> ei.empenho_id and e2.situacao = 'ativo' and coalesce(e2.forma, '') <> 'adesao'), 0), 0) as saldo
                from public.licitacao_empenho_itens ei join public.licitacao_instrumento_itens i on i.id = ei.item_id
               where ei.empenho_id = v_novo.id) z
       where z.pede > z.saldo;
      if v_estouro is not null then raise exception '%', 'LE030|Passou do saldo ' || case when v_ins.tipo = 'ata_srp' then 'da ata' else 'do contrato' end || '. ' || v_estouro; end if;
    end if;

    if not v_inserindo and array_length(v_mudou, 1) is null and array_length(v_linhas, 1) is null then
      return jsonb_build_object('ok', true, 'id', v_antes.id, 'atualizado_em', v_antes.atualizado_em, 'sem_mudanca', true, 'avisos', '[]'::jsonb);
    end if;

    select count(*) into v_nitens from public.licitacao_empenho_itens ei where ei.empenho_id = v_novo.id;
    v_entrada := jsonb_build_object('em', v_agora, 'por', v_autor, 'acao', case when v_inserindo then 'criado' else 'editado' end)
      || case when v_inserindo then '{}'::jsonb else jsonb_build_object('campos', to_jsonb(v_mudou)) end
      || case when array_length(v_linhas, 1) is null then '{}'::jsonb else jsonb_build_object('itens', to_jsonb(v_linhas)) end;
    if v_inserindo then
      update public.licitacao_empenhos set historico = jsonb_build_array(v_entrada) where id = v_novo.id;
    else
      update public.licitacao_empenhos t set numero_ne = v_novo.numero_ne, forma = v_novo.forma, orgao = v_novo.orgao, data_emissao = v_novo.data_emissao, recebida_em = v_novo.recebida_em,
             prazo_dias = v_novo.prazo_dias, prazo_unidade = v_novo.prazo_unidade, data_limite = v_novo.data_limite, local_entrega = v_novo.local_entrega, observacao = v_novo.observacao,
             historico = coalesce(t.historico, '[]'::jsonb) || jsonb_build_array(v_entrada), atualizado_em = v_agora, atualizado_por_nome = v_autor
       where t.id = v_novo.id;
    end if;
    perform public.licitacao_instrumento_anotar(v_ins.id, jsonb_build_object('em', v_agora, 'por', v_autor,
      'acao', case when v_inserindo then 'empenho_registrado' else 'empenho_alterado' end,
      'texto', case when v_inserindo then 'registrou o empenho ' || v_novo.numero_ne || ' (' || v_nitens || case when v_nitens = 1 then ' item)' else ' itens)' end
                    else 'alterou o empenho ' || v_novo.numero_ne || ': ' || array_to_string(v_mudou || coalesce(v_linhas, '{}'), '; ') end));

    -- avisos: a ata parada, a emissão fora da vigência e a adesão acima dos limites (só avisam)
    if v_ins.situacao <> 'em_vigor' then
      v_avisos := v_avisos || jsonb_build_array(jsonb_build_object('codigo', 'instrumento_parado', 'texto',
        case when v_ins.tipo = 'ata_srp' then 'A ata está ' || case v_ins.situacao when 'suspenso' then 'suspensa' else 'encerrada' end
             else 'O contrato está ' || case v_ins.situacao when 'suspenso' then 'suspenso' else 'encerrado' end end || '; o empenho foi gravado mesmo assim.'));
    end if;
    if v_novo.data_emissao is not null and ((v_ins.vigencia_inicio is not null and v_novo.data_emissao < v_ins.vigencia_inicio) or v_novo.data_emissao > v_ins.vigencia_fim) then
      v_avisos := v_avisos || jsonb_build_array(jsonb_build_object('codigo', 'fora_da_vigencia', 'texto', 'A data de emissão (' || to_char(v_novo.data_emissao, 'DD/MM/YYYY')
        || ') está fora da vigência (' || coalesce(to_char(v_ins.vigencia_inicio, 'DD/MM/YYYY'), 'sem início') || ' a ' || to_char(v_ins.vigencia_fim, 'DD/MM/YYYY') || ').'));
    end if;
    if v_novo.forma = 'adesao' then
      if not v_ins.aceita_adesao then
        v_avisos := v_avisos || jsonb_build_array(jsonb_build_object('codigo', 'adesao_nao_aceita', 'texto', 'Esta ata está marcada como "não aceita adesão". Confira o cadastro da ata.'));
      end if;
      v_orgao_norm := regexp_replace(btrim(public.normalizar_busca(v_novo.orgao)), '\s+', ' ', 'g');
      for v_l in
        select i.ordem, i.numero, i.descricao, i.unidade, i.quantidade_registrada as reg,
               (select coalesce(sum(x.quantidade), 0) from public.licitacao_empenho_itens x join public.licitacao_empenhos e2 on e2.id = x.empenho_id
                 where x.item_id = i.id and e2.situacao = 'ativo' and e2.forma = 'adesao'
                   and regexp_replace(btrim(public.normalizar_busca(e2.orgao)), '\s+', ' ', 'g') = v_orgao_norm) as do_orgao,
               (select coalesce(sum(x.quantidade), 0) from public.licitacao_empenho_itens x join public.licitacao_empenhos e2 on e2.id = x.empenho_id
                 where x.item_id = i.id and e2.situacao = 'ativo' and e2.forma = 'adesao') as total
          from public.licitacao_empenho_itens ei join public.licitacao_instrumento_itens i on i.id = ei.item_id
         where ei.empenho_id = v_novo.id order by i.ordem
      loop
        if v_ins.limite_adesao_pct is not null and v_l.do_orgao > v_l.reg * v_ins.limite_adesao_pct / 100 then
          v_avisos := v_avisos || jsonb_build_array(jsonb_build_object('codigo', 'adesao_orgao', 'texto', 'Adesão acima do limite por órgão: o item ' || coalesce(nullif(v_l.numero, ''), v_l.ordem::text)
            || ' (' || left(v_l.descricao, 50) || ') soma ' || public.licitacao_qtd_texto(v_l.do_orgao) || ' ' || v_l.unidade || ' para "' || v_novo.orgao || '", e o limite é '
            || public.licitacao_qtd_texto(v_ins.limite_adesao_pct) || '% de ' || public.licitacao_qtd_texto(v_l.reg) || ' = ' || public.licitacao_qtd_texto(v_l.reg * v_ins.limite_adesao_pct / 100) || ' ' || v_l.unidade || '.'));
        end if;
        if v_ins.limite_adesoes_total_x is not null and v_l.total > v_l.reg * v_ins.limite_adesoes_total_x then
          v_avisos := v_avisos || jsonb_build_array(jsonb_build_object('codigo', 'adesao_total', 'texto', 'Adesões acima do limite total: o item ' || coalesce(nullif(v_l.numero, ''), v_l.ordem::text)
            || ' (' || left(v_l.descricao, 50) || ') soma ' || public.licitacao_qtd_texto(v_l.total) || ' ' || v_l.unidade || ', e o limite é ' || public.licitacao_qtd_texto(v_ins.limite_adesoes_total_x)
            || ' vezes ' || public.licitacao_qtd_texto(v_l.reg) || ' = ' || public.licitacao_qtd_texto(v_l.reg * v_ins.limite_adesoes_total_x) || ' ' || v_l.unidade || '.'));
        end if;
      end loop;
    end if;
    return jsonb_build_object('ok', true, 'id', v_novo.id, 'atualizado_em', v_agora, 'avisos', v_avisos);
  exception
    when raise_exception then
      if position('|' in sqlerrm) <> 6 then raise; end if;
      return jsonb_build_object('ok', false, 'codigo', left(sqlerrm, 5), 'erro', substr(sqlerrm, 7), 'reler', left(sqlerrm, 5) in ('LE001', 'LE002', 'LE003'));
    when unique_violation then
      return jsonb_build_object('ok', false, 'codigo', 'LE020', 'erro', 'Já existe um empenho ativo com este número nesta ata ou contrato.');
    when invalid_text_representation or invalid_datetime_format or datetime_field_overflow or numeric_value_out_of_range then
      return jsonb_build_object('ok', false, 'codigo', 'LE021', 'erro', 'Algum campo veio num formato que não entendi (data, número ou código). Confira e tente de novo.');
    when check_violation then
      return jsonb_build_object('ok', false, 'codigo', 'LE022', 'erro', 'Algum valor está fora do que o cadastro aceita (forma, prazo ou quantidade). Confira e tente de novo.');
  end;
end
$f$;
revoke all on function public.licitacao_empenho_gravar(uuid, jsonb, timestamptz) from public, anon;
grant execute on function public.licitacao_empenho_gravar(uuid, jsonb, timestamptz) to authenticated;

create or replace function public.licitacao_empenho_cancelar(p_id uuid, p_motivo text, p_atualizado_em timestamptz default null)
returns jsonb language plpgsql security definer set search_path to 'public', 'pg_temp' as $f$
declare
  a jsonb := public.licitacao_contrato_ator();
  v_instr uuid; v_ins public.licitacao_instrumentos%rowtype; v_antes public.licitacao_empenhos%rowtype;
  v_agora timestamptz := now(); v_autor text; v_motivo text := btrim(coalesce(p_motivo, ''));
begin
  if a is null then return jsonb_build_object('ok', false, 'codigo', 'LE000', 'erro', 'Você não tem acesso às Licitações para cancelar um empenho.'); end if;
  v_autor := a->>'autor';
  begin
    select e.instrumento_id into v_instr from public.licitacao_empenhos e where e.id = p_id;
    if v_instr is null then raise exception '%', 'LE002|Não achei este empenho (talvez a lista esteja antiga). Releia e faça de novo.'; end if;
    select * into v_ins from public.licitacao_instrumentos where id = v_instr for update;
    select * into v_antes from public.licitacao_empenhos where id = p_id for update;
    if v_antes.id is null then raise exception '%', 'LE002|Não achei este empenho (talvez a lista esteja antiga). Releia e faça de novo.'; end if;
    if v_antes.situacao = 'cancelado' then raise exception '%', 'LE041|Este empenho já está cancelado.'; end if;
    if p_atualizado_em is not null and v_antes.atualizado_em <> p_atualizado_em then
      raise exception '%', 'LE003|Outra pessoa mexeu neste empenho depois que você abriu. Releia e faça de novo.';
    end if;
    if length(v_motivo) < 5 then raise exception '%', 'LE040|Diga o motivo do cancelamento (5 letras ou mais).'; end if;
    -- LE042 (L3b, 30/11/2026): o empenho que já tem entrega ativa não se cancela; cancele as entregas antes (cada uma com o seu motivo), para o que foi entregue nunca ficar solto
    if exists (select 1 from public.licitacao_entregas g where g.empenho_id = v_antes.id and g.situacao = 'ativa') then
      raise exception '%', 'LE042|O empenho ' || v_antes.numero_ne || ' já tem entrega registrada. Cancele as entregas dele primeiro (cada uma com o motivo) e depois cancele o empenho.';
    end if;
    update public.licitacao_empenhos t set situacao = 'cancelado', motivo_cancelamento = v_motivo, cancelado_em = v_agora, cancelado_por_nome = v_autor,
           historico = coalesce(t.historico, '[]'::jsonb) || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', v_autor, 'acao', 'cancelado', 'motivo', v_motivo)),
           atualizado_em = v_agora, atualizado_por_nome = v_autor
     where t.id = v_antes.id;
    perform public.licitacao_instrumento_anotar(v_ins.id, jsonb_build_object('em', v_agora, 'por', v_autor, 'acao', 'empenho_cancelado',
      'texto', 'cancelou o empenho ' || v_antes.numero_ne || ' (' || v_motivo || '); o saldo voltou para a ata'));
    return jsonb_build_object('ok', true, 'id', v_antes.id, 'atualizado_em', v_agora);
  exception
    when raise_exception then
      if position('|' in sqlerrm) <> 6 then raise; end if;
      return jsonb_build_object('ok', false, 'codigo', left(sqlerrm, 5), 'erro', substr(sqlerrm, 7), 'reler', left(sqlerrm, 5) in ('LE002', 'LE003', 'LE042'));
  end;
end
$f$;
revoke all on function public.licitacao_empenho_cancelar(uuid, text, timestamptz) from public, anon;
grant execute on function public.licitacao_empenho_cancelar(uuid, text, timestamptz) to authenticated;

-- 5) a leitura da página do instrumento traz as entregas de cada empenho ---------------------------------------------------------------------------------------------------------------------
-- Roda com o direito de quem chama (as políticas valem). As entregas não têm dinheiro: vêm para quem tem a aba Licitações, com ou sem "Ver valores".
create or replace function public.licitacao_instrumento_detalhe(p_id uuid)
returns jsonb language sql stable set search_path to 'public', 'pg_temp' as $f$
  with ve as materialized (select (select public.pode_ver_valores()) as v)
  select jsonb_build_object(
    've_valores', (select v from ve),
    'itens', coalesce((
      select jsonb_agg(to_jsonb(i) || case when (select v from ve)
                                           then jsonb_build_object('valor_unitario', (select iv.valor_unitario from public.licitacao_instrumento_itens_valores iv where iv.item_id = i.id))
                                           else '{}'::jsonb end
                       order by i.ordem, i.id)
        from public.licitacao_instrumento_itens i where i.instrumento_id = p_id), '[]'::jsonb),
    'empenhos', coalesce((
      select jsonb_agg(to_jsonb(e) || jsonb_build_object('linhas', coalesce((
                         select jsonb_agg(to_jsonb(x) || case when (select v from ve)
                                                              then jsonb_build_object('valor_unitario', (select ev.valor_unitario from public.licitacao_empenho_itens_valores ev where ev.empenho_item_id = x.id))
                                                              else '{}'::jsonb end
                                          order by x.criado_em, x.id)
                           from public.licitacao_empenho_itens x where x.empenho_id = e.id), '[]'::jsonb),
                       'entregas', coalesce((
                         select jsonb_agg(to_jsonb(g) || jsonb_build_object('linhas', coalesce((
                                           select jsonb_agg(to_jsonb(y) order by y.criado_em, y.id) from public.licitacao_entrega_itens y where y.entrega_id = g.id), '[]'::jsonb))
                                          order by g.numero)
                           from public.licitacao_entregas g where g.empenho_id = e.id), '[]'::jsonb))
                       order by e.criado_em desc, e.id)
        from public.licitacao_empenhos e where e.instrumento_id = p_id), '[]'::jsonb)
  )
$f$;
revoke all on function public.licitacao_instrumento_detalhe(uuid) from public, anon;
grant execute on function public.licitacao_instrumento_detalhe(uuid) to authenticated;

-- 6) o resumo por instrumento ganha as colunas de entrega ---------------------------------------------------------------------------------------------------------------------------------
-- `create or replace` não deixa mudar as colunas de uma função: ela é recriada (a tela publicada lê as colunas pelo NOME, então as colunas novas no fim não a atrapalham).
-- entregas_abertas = empenhos ATIVOS que ainda têm item por entregar; entregas_atrasadas = destes, os que já passaram da data limite; proxima_entrega = a data limite mais antiga entre os abertos
-- (pode já ter passado: então é a mais atrasada). Adesão também conta: o órgão que aderiu também espera a entrega.
drop function if exists public.licitacao_instrumentos_saldos();
create function public.licitacao_instrumentos_saldos()
returns table(instrumento_id uuid, itens integer, esgotados integer, unidades integer, registrada numeric, empenhada numeric, adesao numeric, empenhos integer,
              entregas_abertas integer, entregas_atrasadas integer, proxima_entrega date)
language sql stable set search_path to 'public', 'pg_temp' as $f$
  with ie as (
    select i.instrumento_id, i.id as item_id, lower(btrim(i.unidade)) as unidade, i.quantidade_registrada,
           coalesce(sum(ei.quantidade) filter (where e.situacao = 'ativo' and coalesce(e.forma, '') <> 'adesao'), 0) as emp,
           coalesce(sum(ei.quantidade) filter (where e.situacao = 'ativo' and e.forma = 'adesao'), 0) as ade
      from public.licitacao_instrumento_itens i
      left join public.licitacao_empenho_itens ei on ei.item_id = i.id
      left join public.licitacao_empenhos e on e.id = ei.empenho_id
     where i.situacao = 'ativo'
     group by i.instrumento_id, i.id, lower(btrim(i.unidade)), i.quantidade_registrada
  ), em as (
    select e.instrumento_id, count(*)::integer as n from public.licitacao_empenhos e where e.situacao = 'ativo' group by e.instrumento_id
  ), ab as (
    select e.instrumento_id, e.data_limite
      from public.licitacao_empenhos e
     where e.situacao = 'ativo'
       and exists (select 1 from public.licitacao_empenho_itens ei where ei.empenho_id = e.id
                    and ei.quantidade > coalesce((select sum(gi.quantidade) from public.licitacao_entrega_itens gi join public.licitacao_entregas g on g.id = gi.entrega_id
                                                   where g.empenho_id = e.id and g.situacao = 'ativa' and gi.item_id = ei.item_id), 0))
  ), ab2 as (
    select ab.instrumento_id, count(*)::integer as n, (count(*) filter (where ab.data_limite < (now() at time zone 'America/Sao_Paulo')::date))::integer as atrasadas, min(ab.data_limite) as proxima
      from ab group by ab.instrumento_id
  )
  select ie.instrumento_id, count(*)::integer, (count(*) filter (where ie.emp >= ie.quantidade_registrada))::integer, count(distinct ie.unidade)::integer,
         sum(ie.quantidade_registrada), sum(ie.emp), sum(ie.ade), coalesce(max(em.n), 0)::integer,
         coalesce(max(ab2.n), 0)::integer, coalesce(max(ab2.atrasadas), 0)::integer, min(ab2.proxima)
    from ie left join em on em.instrumento_id = ie.instrumento_id left join ab2 on ab2.instrumento_id = ie.instrumento_id
   group by ie.instrumento_id
$f$;
revoke all on function public.licitacao_instrumentos_saldos() from public, anon;
grant execute on function public.licitacao_instrumentos_saldos() to authenticated;

-- 7) Calendário -----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
-- 7a) o evento: um por empenho ATIVO com data limite (a data aparece no calendário de quem é do perfil Licitações ou responsável pela ata); "concluído" quando tudo foi entregue;
--     sem alerta no próprio evento (quem avisa é o ramo de `calendario_alvos` abaixo). O código do evento é `<instrumento>#<empenho>`: a tela abre a página do instrumento pelo que vem antes do "#".
create or replace function public.calendario_eventos_contratos(p_inicio date, p_fim date)
returns table(fonte text, ref_id text, dia date, hora time without time zone, titulo text, detalhe text, responsavel text, emails text[], nomes text[], perfis text[], aba_destino text, concluido boolean, alerta boolean, extra jsonb)
language sql stable security definer set search_path to 'public', 'pg_temp' as $f$
  select 'contrato_vigencia'::text, i.id::text, i.vigencia_fim, null::time,
         (case i.tipo when 'ata_srp' then 'Fim da vigência da ata' else 'Fim da vigência do contrato' end) || ' — ' || i.numero,
         coalesce(nullif(i.orgao_gerenciador, ''), l.nome_projeto, '') || case when i.situacao = 'suspenso' then ' · suspenso' else '' end,
         i.responsavel_nome,
         array_remove(array[public.cal_nome(ru.email)], null),
         array_remove(array[public.cal_nome(i.responsavel_nome)], null),
         array['Licitações', 'Gerente de Licitações']::text[],
         'licitacoes'::text,
         i.situacao = 'encerrado',
         false,
         jsonb_build_object('tipo', i.tipo, 'situacao', i.situacao, 'licitacao_id', i.licitacao_id, 'numero', i.numero)
    from public.licitacao_instrumentos i
    join public.licitacoes l on l.id = i.licitacao_id
    left join public.auth_usuarios ru on ru.id = i.responsavel_nome_pessoa_id
   where i.vigencia_fim between p_inicio and p_fim
  union all
  select 'contrato_entrega'::text, i.id::text || '#' || e.id::text, e.data_limite, null::time,
         'Entrega do empenho ' || e.numero_ne || ' — ' || (case i.tipo when 'ata_srp' then 'ata ' else 'contrato ' end) || i.numero,
         coalesce(nullif(e.orgao, ''), nullif(i.orgao_gerenciador, ''), l.nome_projeto, '')
           || case when p.faltam > 0 then ' · falta entregar ' || p.faltam || case when p.faltam = 1 then ' item' else ' itens' end else ' · tudo entregue' end,
         i.responsavel_nome,
         array_remove(array[public.cal_nome(ru.email)], null),
         array_remove(array[public.cal_nome(i.responsavel_nome)], null),
         array['Licitações', 'Gerente de Licitações']::text[],
         'licitacoes'::text,
         p.faltam = 0,
         false,
         jsonb_build_object('tipo', i.tipo, 'situacao', i.situacao, 'licitacao_id', i.licitacao_id, 'numero', i.numero, 'empenho_id', e.id, 'numero_ne', e.numero_ne)
    from public.licitacao_empenhos e
    join public.licitacao_instrumentos i on i.id = e.instrumento_id
    join public.licitacoes l on l.id = i.licitacao_id
    left join public.auth_usuarios ru on ru.id = i.responsavel_nome_pessoa_id
    cross join lateral (select public.licitacao_empenho_itens_a_entregar(e.id) as faltam) p
   where e.situacao = 'ativo' and e.data_limite between p_inicio and p_fim;
$f$;

-- 7b) o aviso: um por empenho, enquanto faltar entregar, de 15 dias antes da data limite a 15 dias depois. Dois avisos com chaves diferentes (`#15` de 15 a 6 dias antes; `#5` de 5 dias antes em diante),
--     para quem marcou "Já cuidei" no primeiro ser avisado de novo faltando 5 dias; quando um passa para o outro, o primeiro se resolve sozinho (a rotina resolve o que sumiu). Vai ao perfil Licitações
--     e ao responsável da ata (qualquer perfil), nunca às contas de teste. Atrasado: o texto diz há quantos dias. O resto da função é o de antes (L2).
create or replace function public.calendario_alvos(p_hoje date)
returns table(usuario_id uuid, usuario_nome text, fonte text, ref_id text, dia date, titulo text, detalhe text, aba_destino text, dias_atraso integer, texto_pronto text)
language sql stable security definer set search_path to 'public', 'pg_temp' as $f$
  with x as (
    select u.id as uid, u.nome as unome, b.fonte, b.ref_id, b.dia, b.titulo, b.detalhe,
           case b.fonte
             when 'crm_retorno' then 'crm' when 'crm_limite' then 'crm' when 'op_entrega' then 'crm' when 'telecom_retorno' then 'telecom'
             when 'licitacao' then 'licitacoes' when 'demanda_avulsa' then 'ajustes' when 'demanda_etapa' then 'ajustes' when 'sac_prazo' then 'sac' when 'sac_chegada_veiculo' then 'sac'
             when 'desenvolvimento_etapa' then 'engenharia'
             when 'op_chegada_veiculo' then 'almoxarifado'
             when 'vistoria_retorno' then 'vistorias' when 'compra_entrega' then 'compras' when 'tarefa_financeiro' then 'financeiro' when 'agendamento' then 'producao'
             when 'terceiro_servico' then 'terceiros' when 'ponto_dia' then 'rh'
             else 'calendario' end as aba,
           (p_hoje - b.dia) as atraso,
           array_position(array['esclarecimentos', 'proposta', 'analise', 'disputa'], split_part(b.ref_id, '#', 2)) as ordem
      from public.calendario_eventos_base(p_hoje - 15, p_hoje) b
      join public.auth_usuarios u
        on coalesce(u.ativo, false) and lower(u.email) not like '%@teste.acn.invalid'
       and (lower(trim(u.email)) = any (b.emails) or lower(trim(u.nome)) = any (b.nomes) or u.perfil = any (b.perfis))
     where b.alerta and not b.concluido
  )
  select x.uid, x.unome, x.fonte, x.ref_id, x.dia, x.titulo, x.detalhe, x.aba, x.atraso, null::text
    from x where x.fonte <> 'licitacao'
  union all
  select x.uid, x.unome, 'licitacao', split_part(x.ref_id, '#', 1), max(x.dia),
         max(substr(x.titulo, strpos(x.titulo, ' — ') + 3)),
         null::text, 'licitacoes', (p_hoje - max(x.dia)),
         'Licitação ' || max(substr(x.titulo, strpos(x.titulo, ' — ') + 3))
         || case
              when count(*) filter (where x.dia < p_hoje) > 0 then
                ' em andamento com a data vencida ('
                || string_agg(lower(split_part(x.titulo, ' — ', 1)) || ' ' || to_char(x.dia, 'DD/MM'), ', ' order by x.dia, x.ordem) filter (where x.dia < p_hoje)
                || '). Manter atualizada.'
                || coalesce(' Hoje: ' || string_agg(lower(split_part(x.titulo, ' — ', 1)), ', ' order by x.ordem) filter (where x.dia = p_hoje) || '.', '')
              else
                ' tem data hoje: ' || string_agg(lower(split_part(x.titulo, ' — ', 1)), ', ' order by x.ordem) || '.'
            end
    from x where x.fonte = 'licitacao'
   group by x.uid, x.unome, split_part(x.ref_id, '#', 1)
  union all
  select u.id, u.nome, 'contrato_vigencia'::text, i.id::text, i.vigencia_fim,
         (case i.tipo when 'ata_srp' then 'Ata ' else 'Contrato ' end) || i.numero,
         null::text, 'licitacoes'::text, (p_hoje - i.vigencia_fim),
         (case i.tipo when 'ata_srp' then 'Ata ' else 'Contrato ' end) || i.numero
         || case
              when i.vigencia_fim < p_hoje then ' venceu em ' || to_char(i.vigencia_fim, 'DD/MM/YYYY') || ' (há ' || (p_hoje - i.vigencia_fim) || case when p_hoje - i.vigencia_fim = 1 then ' dia).' else ' dias).' end
              when i.vigencia_fim = p_hoje then ' vence hoje (' || to_char(i.vigencia_fim, 'DD/MM/YYYY') || ').'
              else ' vence em ' || (i.vigencia_fim - p_hoje) || case when i.vigencia_fim - p_hoje = 1 then ' dia (' else ' dias (' end || to_char(i.vigencia_fim, 'DD/MM/YYYY') || ').'
            end
         || ' Confira a vigência: prorrogue ou encerre.'
    from public.licitacao_instrumentos i
    join public.auth_usuarios u
      on coalesce(u.ativo, false) and lower(u.email) not like '%@teste.acn.invalid'
     and (u.perfil in ('Licitações', 'Gerente de Licitações') or u.id = i.responsavel_nome_pessoa_id)
   where i.situacao = 'em_vigor' and i.vigencia_fim between p_hoje - 15 and p_hoje + 60
  union all
  select u.id, u.nome, 'contrato_entrega'::text,
         i.id::text || '#' || e.id::text || case when e.data_limite - p_hoje >= 6 then '#15' else '#5' end,
         e.data_limite,
         'Entrega do empenho ' || e.numero_ne,
         null::text, 'licitacoes'::text, (p_hoje - e.data_limite),
         (case i.tipo when 'ata_srp' then 'Ata ' else 'Contrato ' end) || i.numero || ': o empenho ' || e.numero_ne
         || case
              when e.data_limite < p_hoje then ' está com a entrega atrasada (prazo ' || to_char(e.data_limite, 'DD/MM/YYYY') || ', há ' || (p_hoje - e.data_limite) || case when p_hoje - e.data_limite = 1 then ' dia).' else ' dias).' end
              when e.data_limite = p_hoje then ' tem a entrega marcada para hoje (' || to_char(e.data_limite, 'DD/MM/YYYY') || ').'
              else ' tem a entrega marcada para daqui a ' || (e.data_limite - p_hoje) || case when e.data_limite - p_hoje = 1 then ' dia (' else ' dias (' end || to_char(e.data_limite, 'DD/MM/YYYY') || ').'
            end
         || ' Falta entregar ' || p.faltam || case when p.faltam = 1 then ' item' else ' itens' end || ': registre a entrega ou corrija a data limite.'
    from public.licitacao_empenhos e
    join public.licitacao_instrumentos i on i.id = e.instrumento_id
    cross join lateral (select public.licitacao_empenho_itens_a_entregar(e.id) as faltam) p
    join public.auth_usuarios u
      on coalesce(u.ativo, false) and lower(u.email) not like '%@teste.acn.invalid'
     and (u.perfil in ('Licitações', 'Gerente de Licitações') or u.id = i.responsavel_nome_pessoa_id)
   where e.situacao = 'ativo' and e.data_limite between p_hoje - 15 and p_hoje + 15 and p.faltam > 0
$f$;
