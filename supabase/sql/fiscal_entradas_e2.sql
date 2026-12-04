-- Entrada de notas, fatia E2 (03/12/2026, MODULO_FISCAL/PLANO_ENTRADA_DE_NOTAS.md): ligar o fornecedor de cada nota ao cadastro de fornecedores do Compras.
-- Regra do plano (2.4): dos 66 fornecedores cadastrados só 1 tinha CNPJ; criar "pelo CNPJ" duplicaria quase todos. Por isso a pessoa CONFIRMA, fornecedor por fornecedor:
--   * liga ao cadastro que já existe (e o sistema grava o CNPJ da nota no cadastro dela, se ele ainda não tinha), ou
--   * cria um cadastro novo com os dados da nota (só quando nenhum serve).
-- NUNCA liga sozinho, nem por CNPJ igual nem por nome parecido: a tela sugere e a pessoa clica.
--
-- O que muda de dado EXISTENTE (e só com a confirmação de uma pessoa): `compras_fornecedores.cnpj_cpf`, e só quando estava vazio. Nunca se troca um CNPJ já gravado, nunca se grava um
-- CNPJ que outro cadastro já tem, nunca se liga a cadastro inativo. Nada mais do cadastro é tocado.
--
-- Desenho:
--  * fiscal_entradas ganha `fornecedor_id` (+ quando e por quem). Coluna nova e nula: nenhuma nota existente muda e nenhuma política, gatilho ou índice de tabela de muitas telas é tocado.
--  * fiscal_entrada_fornecedor_ligar(cnpj, fornecedor_id | novo)  liga TODAS as notas daquele CNPJ que ainda não tinham fornecedor (uma ligação vale para o fornecedor inteiro).
--    Roda com o poder de dono porque quem entra nota (Fiscal, Financeiro) não grava em `compras_fornecedores` pela política; a permissão é conferida aqui dentro.
--  * fiscal_entrada_fornecedor_desligar(cnpj)  desfaz a ligação das notas daquele CNPJ (o CNPJ já gravado no cadastro NÃO volta a ficar vazio: quem corrige é o Compras, na aba Fornecedores).
-- Quem liga: Fiscal, Financeiro e Compras (as mesmas abas que guardam a nota; SUPOSIÇÃO minha, a confirmar: o cadastro de fornecedor é do Compras, mas o CNPJ vem da nota e quem a lança o conhece).
-- Erros em português com código LF0xx (a tela mostra só a frase).
-- Para desfazer: fiscal_entradas_e2_reverter.sql.

set local lock_timeout = '3s';

alter table public.fiscal_entradas
  add column if not exists fornecedor_id uuid references public.compras_fornecedores(id) on delete set null,
  add column if not exists fornecedor_ligado_em timestamptz,
  add column if not exists fornecedor_ligado_por_id uuid;   -- auth_usuarios.id (pessoa é o ID)
create index if not exists fiscal_entradas_fornecedor_idx on public.fiscal_entradas (fornecedor_id) where fornecedor_id is not null;

create or replace function public.fiscal_entrada_fornecedor_ligar(p_cnpj text, p_fornecedor_id uuid default null, p_novo jsonb default null)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'extensions', 'pg_temp'
as $$
declare
  v_cnpj text; v_ator uuid; v_nome_ator text;
  f public.compras_fornecedores%rowtype;
  outro record;
  v_forn uuid; v_criado boolean := false; v_gravou_cnpj boolean := false;
  v_nome text; v_norm text; v_uf text;
  v_ligadas int := 0; v_ja int := 0;
begin
  if not (select public.tem_alguma_aba(array['fiscal', 'financeiro', 'compras'])) then
    raise exception 'LF000: Sem permissão: só quem tem a aba Fiscal, Financeiro ou Compras liga o fornecedor de uma nota.' using errcode = '42501';
  end if;
  v_cnpj := regexp_replace(coalesce(p_cnpj, ''), '\D', '', 'g');
  if length(v_cnpj) not in (11, 14) then
    raise exception 'LF001: O documento do fornecedor tem de ter 14 números (CNPJ) ou 11 (CPF).' using errcode = 'P0001';
  end if;
  if (p_fornecedor_id is null) = (p_novo is null) then
    raise exception 'LF003: Escolha um cadastro que já existe OU peça um cadastro novo, uma coisa só.' using errcode = 'P0001';
  end if;
  v_ator := public.usuario_atual_id();
  v_nome_ator := public.nome_do_usuario_atual();

  -- duas pessoas ligando o mesmo CNPJ ao mesmo tempo esperam uma pela outra
  perform pg_advisory_xact_lock(hashtext('fiscal_entrada_fornecedor:' || v_cnpj));

  if not exists (select 1 from public.fiscal_entradas where emitente_cnpj = v_cnpj) then
    raise exception 'LF002: Não há nota guardada deste fornecedor (talvez as notas tenham sido guardadas com outro CNPJ). Atualize a lista.' using errcode = 'P0001';
  end if;

  if p_fornecedor_id is not null then
    select * into f from public.compras_fornecedores where id = p_fornecedor_id for update;
    if not found then raise exception 'LF010: Esse cadastro de fornecedor não existe mais. Atualize a lista.' using errcode = 'P0001'; end if;
    if not f.ativo then raise exception 'LF011: O cadastro "%" está inativo. Reative-o na aba Fornecedores do Compras antes de ligar.', f.nome using errcode = 'P0001'; end if;
    if f.cnpj_cpf is not null and f.cnpj_cpf <> v_cnpj then
      raise exception 'LF012: O cadastro "%" já tem outro CNPJ/CPF gravado. O CNPJ de um cadastro não se troca por aqui: escolha outro cadastro ou crie um novo.', f.nome using errcode = 'P0001';
    end if;
    select id, nome into outro from public.compras_fornecedores where cnpj_cpf = v_cnpj and id <> f.id limit 1;
    if found then raise exception 'LF013: Esse CNPJ/CPF já está no cadastro "%". Ligue a ele em vez de a "%".', outro.nome, f.nome using errcode = 'P0001'; end if;
    if f.cnpj_cpf is null then
      update public.compras_fornecedores set cnpj_cpf = v_cnpj, atualizado_em = now(), atualizado_por = v_nome_ator where id = f.id;
      v_gravou_cnpj := true;
    end if;
    v_forn := f.id; v_nome := f.nome;
  else
    v_nome := regexp_replace(btrim(coalesce(p_novo->>'nome', '')), '\s+', ' ', 'g');
    if v_nome = '' then raise exception 'LF020: Informe o nome do fornecedor novo.' using errcode = 'P0001'; end if;
    if length(v_nome) > 200 then raise exception 'LF020: O nome do fornecedor tem mais de 200 letras.' using errcode = 'P0001'; end if;
    v_norm := lower(extensions.unaccent(v_nome));
    select id, nome into outro from public.compras_fornecedores where nome_norm = v_norm limit 1;
    if found then raise exception 'LF021: Já existe um fornecedor chamado "%". Ligue a esse cadastro (o CNPJ é gravado nele) em vez de criar outro.', outro.nome using errcode = 'P0001'; end if;
    select id, nome into outro from public.compras_fornecedores where cnpj_cpf = v_cnpj limit 1;
    if found then raise exception 'LF013: Esse CNPJ/CPF já está no cadastro "%". Ligue a ele em vez de criar outro.', outro.nome using errcode = 'P0001'; end if;
    v_uf := upper(btrim(coalesce(p_novo->>'uf', '')));
    if v_uf !~ '^[A-Z]{2}$' then v_uf := null; end if;
    insert into public.compras_fornecedores (nome, nome_norm, razao_social, cnpj_cpf, telefone, email, cep, logradouro, numero, complemento, bairro, cidade, uf, categorias, ativo, criado_por, observacao)
    values (v_nome, v_norm, nullif(left(btrim(coalesce(p_novo->>'razao_social', '')), 200), ''), v_cnpj, nullif(left(btrim(coalesce(p_novo->>'telefone', '')), 40), ''),
      nullif(left(lower(btrim(coalesce(p_novo->>'email', ''))), 200), ''), nullif(left(btrim(coalesce(p_novo->>'cep', '')), 20), ''), nullif(left(btrim(coalesce(p_novo->>'logradouro', '')), 200), ''),
      nullif(left(btrim(coalesce(p_novo->>'numero', '')), 30), ''), nullif(left(btrim(coalesce(p_novo->>'complemento', '')), 100), ''), nullif(left(btrim(coalesce(p_novo->>'bairro', '')), 100), ''),
      nullif(left(btrim(coalesce(p_novo->>'cidade', '')), 100), ''), v_uf, '{}', true, v_nome_ator, 'Cadastrado a partir de uma nota de entrada (dados do XML).')
    returning id into v_forn;
    v_criado := true; v_gravou_cnpj := true;
  end if;

  update public.fiscal_entradas set fornecedor_id = v_forn, fornecedor_ligado_em = now(), fornecedor_ligado_por_id = v_ator
    where emitente_cnpj = v_cnpj and fornecedor_id is null;
  get diagnostics v_ligadas = row_count;
  select count(*) into v_ja from public.fiscal_entradas where emitente_cnpj = v_cnpj and fornecedor_id is distinct from v_forn;

  return jsonb_build_object('fornecedor_id', v_forn, 'fornecedor_nome', v_nome, 'criado', v_criado, 'cnpj_gravado', v_gravou_cnpj, 'ligadas', v_ligadas, 'ja_ligadas_a_outro', v_ja);
end;
$$;
revoke all on function public.fiscal_entrada_fornecedor_ligar(text, uuid, jsonb) from public, anon;
grant execute on function public.fiscal_entrada_fornecedor_ligar(text, uuid, jsonb) to authenticated;

create or replace function public.fiscal_entrada_fornecedor_desligar(p_cnpj text)
returns jsonb
language plpgsql
security invoker
set search_path to 'public', 'pg_temp'
as $$
declare v_cnpj text; v_n int;
begin
  if not (select public.tem_alguma_aba(array['fiscal', 'financeiro', 'compras'])) then
    raise exception 'LF000: Sem permissão: só quem tem a aba Fiscal, Financeiro ou Compras desliga o fornecedor de uma nota.' using errcode = '42501';
  end if;
  v_cnpj := regexp_replace(coalesce(p_cnpj, ''), '\D', '', 'g');
  if length(v_cnpj) not in (11, 14) then raise exception 'LF001: O documento do fornecedor tem de ter 14 números (CNPJ) ou 11 (CPF).' using errcode = 'P0001'; end if;
  perform pg_advisory_xact_lock(hashtext('fiscal_entrada_fornecedor:' || v_cnpj));
  update public.fiscal_entradas set fornecedor_id = null, fornecedor_ligado_em = null, fornecedor_ligado_por_id = null
    where emitente_cnpj = v_cnpj and fornecedor_id is not null;
  get diagnostics v_n = row_count;
  return jsonb_build_object('desligadas', v_n);
end;
$$;
revoke all on function public.fiscal_entrada_fornecedor_desligar(text) from public, anon;
grant execute on function public.fiscal_entrada_fornecedor_desligar(text) to authenticated;

-- ── Notas novas de um CNPJ que uma pessoa já confirmou entram ligadas (decisão minha, a confirmar: sem isso cada mês de XMLs pediria a mesma confirmação de novo) ──
-- `fiscal_entrada_guardar` refeita: só muda o trecho marcado 'E2'; o resto é igual ao de fiscal_entradas.sql. `ligadas_auto` volta no resultado.
-- `fornecedor_ligado_por_id` fica NULO nessa ligação automática (quem confirmou foi outra pessoa, antes).
create or replace function public.fiscal_entrada_guardar(p_notas jsonb default '[]'::jsonb, p_eventos jsonb default '[]'::jsonb)
returns jsonb
language plpgsql
security invoker
set search_path to 'public', 'pg_temp'
as $$
declare
  e jsonb; it jsonb; pc jsonb; v jsonb;
  v_ator uuid; v_empresa text; v_aut boolean; v_achou boolean; v_n int; v_chave text;
  novas int := 0; atualizadas int := 0; repetidas int := 0; ligadas_auto int := 0; v_forn uuid; v_nforn int;
  ev_novos int := 0; ev_repetidos int := 0; ev_sem_nota int := 0;
  recusadas jsonb := '[]'::jsonb;
begin
  if not (select public.tem_alguma_aba(array['fiscal', 'financeiro', 'compras'])) then
    raise exception 'Sem permissão: só quem tem a aba Fiscal, Financeiro ou Compras guarda notas de entrada.' using errcode = '42501';
  end if;
  if not (select public.pode_ver_valores()) then
    raise exception 'Sem permissão: quem não vê valores não guarda notas (o XML traz os valores).' using errcode = '42501';
  end if;
  v_ator := public.usuario_atual_id();

  for e in select * from jsonb_array_elements(coalesce(p_notas, '[]'::jsonb)) loop
    v_chave := e->>'chave';
    if v_chave is null or v_chave !~ '^[0-9]{44}$' then
      recusadas := recusadas || jsonb_build_object('chave', coalesce(v_chave, ''), 'motivo', 'chave');
      continue;
    end if;
    select codigo into v_empresa from public.fiscal_emitentes
      where coalesce(ativo, true) and regexp_replace(coalesce(cnpj, ''), '\D', '', 'g') = regexp_replace(coalesce(e->>'destinatario_doc', ''), '\D', '', 'g') limit 1;
    if v_empresa is null then
      recusadas := recusadas || jsonb_build_object('chave', v_chave, 'motivo', 'destinatario');
      continue;
    end if;

    select autorizada, true into v_aut, v_achou from public.fiscal_entradas where chave = v_chave;
    if coalesce(v_achou, false) and not (v_aut is null and (e->>'autorizada') is not null) then repetidas := repetidas + 1; continue; end if;
    if coalesce(v_achou, false) then
      update public.fiscal_entradas set autorizada = nullif(e->>'autorizada', '')::boolean, cstat = e->>'cstat', bloqueios = coalesce((e->>'bloqueios')::int, 0), alertas = coalesce((e->>'alertas')::int, 0),
        regras = coalesce(array(select jsonb_array_elements_text(e->'regras')), '{}'), arquivo = e->>'arquivo', importada_em = now(), importada_por_id = v_ator
        where chave = v_chave;
      atualizadas := atualizadas + 1;
    else
      insert into public.fiscal_entradas (chave, emitente_cnpj, emitente_nome, emitente_uf, emitente_ie, modelo, serie, numero, emissao_dia, destinatario_doc, destinatario_nome, empresa,
        natureza, fin_nfe, autorizada, cstat, qtd_itens, qtd_parcelas, bloqueios, alertas, regras, arquivo, inf_adicional, importada_por_id)
      values (v_chave, regexp_replace(e->>'emitente_cnpj', '\D', '', 'g'), e->>'emitente_nome', e->>'emitente_uf', e->>'emitente_ie', e->>'modelo', nullif(e->>'serie', '')::int,
        (e->>'numero')::bigint, nullif(e->>'emissao_dia', '')::date, regexp_replace(e->>'destinatario_doc', '\D', '', 'g'), e->>'destinatario_nome', v_empresa,
        e->>'natureza', e->>'fin_nfe', nullif(e->>'autorizada', '')::boolean, e->>'cstat',
        coalesce(jsonb_array_length(coalesce(e->'itens', '[]'::jsonb)), 0), coalesce(jsonb_array_length(coalesce(e->'parcelas', '[]'::jsonb)), 0),
        coalesce((e->>'bloqueios')::int, 0), coalesce((e->>'alertas')::int, 0),
        coalesce(array(select jsonb_array_elements_text(e->'regras')), '{}'), e->>'arquivo', e->>'inf_adicional', v_ator);
      novas := novas + 1;
      -- E2 (03/12/2026): nota nova de um CNPJ que uma pessoa JÁ confirmou (outra nota dele tem fornecedor, e todas apontam para o mesmo) entra ligada. Sem confirmação anterior, fica sem ligação.
      select (array_agg(distinct fornecedor_id))[1], count(distinct fornecedor_id) into v_forn, v_nforn
        from public.fiscal_entradas where emitente_cnpj = regexp_replace(e->>'emitente_cnpj', '\D', '', 'g') and fornecedor_id is not null and chave <> v_chave;
      if v_nforn = 1 then
        update public.fiscal_entradas set fornecedor_id = v_forn, fornecedor_ligado_em = now() where chave = v_chave;
        ligadas_auto := ligadas_auto + 1;
      end if;

      v := coalesce(e->'valores', '{}'::jsonb);
      insert into public.fiscal_entradas_valores (chave, valor_nf, valor_produtos, valor_frete, valor_desconto, valor_outras, valor_ipi, valor_st)
      values (v_chave, nullif(v->>'valor_nf', '')::numeric, nullif(v->>'valor_produtos', '')::numeric, nullif(v->>'valor_frete', '')::numeric, nullif(v->>'valor_desconto', '')::numeric,
        nullif(v->>'valor_outras', '')::numeric, nullif(v->>'valor_ipi', '')::numeric, nullif(v->>'valor_st', '')::numeric);

      for it in select * from jsonb_array_elements(coalesce(e->'itens', '[]'::jsonb)) loop
        insert into public.fiscal_entradas_itens (chave, n, codigo, descricao, ncm, cest, cfop, unidade, quantidade, ean, origem, cst, x_ped)
        values (v_chave, (it->>'n')::int, it->>'codigo', it->>'descricao', it->>'ncm', it->>'cest', it->>'cfop', it->>'unidade', nullif(it->>'quantidade', '')::numeric,
          it->>'ean', it->>'origem', it->>'cst', it->>'x_ped');
        insert into public.fiscal_entradas_itens_valores (chave, n, valor_unitario, valor_total, valor_frete, valor_desconto, valor_outras, valor_ipi, valor_st)
        values (v_chave, (it->>'n')::int, nullif(it->>'valor_unitario', '')::numeric, nullif(it->>'valor_total', '')::numeric, nullif(it->>'valor_frete', '')::numeric,
          nullif(it->>'valor_desconto', '')::numeric, nullif(it->>'valor_outras', '')::numeric, nullif(it->>'valor_ipi', '')::numeric, nullif(it->>'valor_st', '')::numeric);
      end loop;

      for pc in select * from jsonb_array_elements(coalesce(e->'parcelas', '[]'::jsonb)) loop
        insert into public.fiscal_entradas_parcelas (chave, n, numero, vencimento, valor)
        values (v_chave, (pc->>'n')::int, pc->>'numero', nullif(pc->>'vencimento', '')::date, nullif(pc->>'valor', '')::numeric);
      end loop;
    end if;
    insert into public.fiscal_entradas_arquivos (ref, tipo, xml, tamanho) values (v_chave, 'nota', e->>'xml', length(e->>'xml'))
      on conflict (ref) do update set xml = excluded.xml, tamanho = excluded.tamanho, guardado_em = now();
  end loop;

  for e in select * from jsonb_array_elements(coalesce(p_eventos, '[]'::jsonb)) loop
    if not exists (select 1 from public.fiscal_entradas where chave = e->>'chave') then ev_sem_nota := ev_sem_nota + 1; continue; end if;
    insert into public.fiscal_entradas_eventos (chave, tp_evento, sequencia, data_dia, texto, cstat, arquivo, importado_por_id)
    values (e->>'chave', e->>'tp_evento', coalesce(nullif(e->>'sequencia', '')::int, 1), nullif(e->>'data_dia', '')::date, e->>'texto', e->>'cstat', e->>'arquivo', v_ator)
    on conflict (chave, tp_evento, sequencia) do nothing;
    get diagnostics v_n = row_count;
    if v_n = 0 then ev_repetidos := ev_repetidos + 1; continue; end if;
    ev_novos := ev_novos + 1;
    insert into public.fiscal_entradas_arquivos (ref, tipo, xml, tamanho)
    values ('ev:' || (e->>'chave') || ':' || (e->>'tp_evento') || ':' || coalesce(nullif(e->>'sequencia', ''), '1'), 'evento', e->>'xml', length(e->>'xml'))
    on conflict (ref) do nothing;
  end loop;

  return jsonb_build_object('novas', novas, 'atualizadas', atualizadas, 'repetidas', repetidas, 'recusadas', recusadas,
    'eventos_novos', ev_novos, 'eventos_repetidos', ev_repetidos, 'eventos_sem_nota', ev_sem_nota, 'ligadas_auto', ligadas_auto);
end;
$$;
revoke all on function public.fiscal_entrada_guardar(jsonb, jsonb) from public, anon;
grant execute on function public.fiscal_entrada_guardar(jsonb, jsonb) to authenticated;
