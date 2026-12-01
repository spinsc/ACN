-- Reverter a L4c (01/12/2026): devolve a função das notas e a leitura da página da ata ao que eram na L4b, leva o PDF e o XML das notas de volta para a tabela da nota e tira a tabela e as funções dos documentos.
-- SÓ vale enquanto NÃO há documento anexado: o reverter recusa e para (apagar documento seria apagar dado do usuário).
-- As duas funções voltam com o MESMO texto de antes (o da L4b, em licitacoes_instrumentos_l4b.sql).
set local lock_timeout = '3s';

do $$
begin
  if exists (select 1 from public.licitacao_instrumento_documentos) then
    raise exception 'Já existem documentos anexados: reverter a L4c apagaria dado do usuário. Não reverta; converse antes.';
  end if;
end $$;

-- o PDF e o XML das notas voltam para a tabela da nota (só quem tem a aba e vê valores os tinha: ninguém perde nada)
alter table public.licitacao_notas
  add column if not exists pdf_arquivo text,
  add column if not exists pdf_nome text check (pdf_nome is null or length(pdf_nome) <= 200),
  add column if not exists xml_arquivo text,
  add column if not exists xml_nome text check (xml_nome is null or length(xml_nome) <= 200);
update public.licitacao_notas n set pdf_arquivo = v.pdf_arquivo, pdf_nome = v.pdf_nome, xml_arquivo = v.xml_arquivo, xml_nome = v.xml_nome
  from public.licitacao_notas_valores v where v.nota_id = n.id and (v.pdf_arquivo is not null or v.xml_arquivo is not null);

create or replace function public.licitacao_nota_gravar(p_id uuid, p_dados jsonb, p_atualizado_em timestamptz default null)
returns jsonb language plpgsql security definer set search_path to 'public', 'pg_temp' as $f$
declare
  a jsonb := public.licitacao_contrato_ator();
  d jsonb := coalesce(p_dados, '{}'::jsonb);
  v_inserindo boolean := (p_id is null);
  v_ve boolean;
  v_instr uuid; v_emp_id uuid;
  v_ins public.licitacao_instrumentos%rowtype; v_emp public.licitacao_empenhos%rowtype; v_ent public.licitacao_entregas%rowtype;
  v_antes public.licitacao_notas%rowtype; v_novo public.licitacao_notas%rowtype;
  v_agora timestamptz := now(); v_hoje date := (now() at time zone 'America/Sao_Paulo')::date;
  v_autor text; v_mudou text[] := '{}'; v_avisos jsonb := '[]'::jsonb; v_rotulo text; v_texto text; v_dup record; v_pref text; v_ar text;
  v_tot_antes numeric; v_pago_antes numeric; v_tot_novo numeric; v_pago_novo numeric; v_tot_mudou boolean := false; v_pago_mudou boolean := false;
begin
  if a is null then return jsonb_build_object('ok', false, 'codigo', 'LN000', 'erro', 'Você não tem acesso às Licitações para lançar uma nota fiscal.'); end if;
  v_autor := a->>'autor'; v_ve := coalesce((a->>'ve_valores')::boolean, false);
  begin
    if v_inserindo then
      v_emp_id := nullif(btrim(d->>'empenho_id'), '')::uuid;
      select e.instrumento_id into v_instr from public.licitacao_empenhos e where e.id = v_emp_id;
      if v_instr is null then raise exception '%', 'LN001|Não achei este empenho (talvez a lista esteja antiga). Releia e faça de novo.'; end if;
    else
      select n.instrumento_id, n.empenho_id into v_instr, v_emp_id from public.licitacao_notas n where n.id = p_id;
      if v_instr is null then raise exception '%', 'LN002|Não achei esta nota (talvez a lista esteja antiga). Releia e faça de novo.'; end if;
    end if;
    -- a ata é o que se trava (a mesma ordem das funções dos empenhos, das entregas e dos aditivos: primeiro a ata, depois o que está dentro dela)
    select * into v_ins from public.licitacao_instrumentos where id = v_instr for update;
    select * into v_emp from public.licitacao_empenhos where id = v_emp_id;
    v_pref := 'privado:licitacoes/' || v_ins.licitacao_id || '/instrumentos/' || v_ins.id || '/notas/';

    if v_inserindo then
      if v_emp.situacao <> 'ativo' then raise exception '%', 'LN005|O empenho ' || v_emp.numero_ne || ' está cancelado: não se lança nota nele.'; end if;
      v_novo.id := gen_random_uuid(); v_novo.instrumento_id := v_ins.id; v_novo.empenho_id := v_emp.id; v_novo.situacao := 'ativa';
    else
      select * into v_antes from public.licitacao_notas where id = p_id for update;
      if v_antes.id is null then raise exception '%', 'LN002|Não achei esta nota (talvez a lista esteja antiga). Releia e faça de novo.'; end if;
      if v_antes.situacao = 'cancelada' then raise exception '%', 'LN004|Esta nota está cancelada e não se edita.'; end if;
      if p_atualizado_em is not null and v_antes.atualizado_em <> p_atualizado_em then
        raise exception '%', 'LN003|Outra pessoa mexeu nesta nota depois que você abriu. Releia e faça de novo.';
      end if;
      v_novo := v_antes;
    end if;

    -- o que veio na chave vale; o resto fica como estava (na nota nova, vazio)
    if v_inserindo or d ? 'empresa' then
      v_novo.empresa := case lower(btrim(coalesce(d->>'empresa', ''))) when 'acn' then 'ACN' when 'detech' then 'Detech'
                          when '' then (case when v_inserindo then v_ins.empresa else v_antes.empresa end) else null end;
    end if;
    if v_inserindo or d ? 'numero' then v_novo.numero := btrim(coalesce(d->>'numero', '')); end if;
    if v_inserindo or d ? 'serie' then v_novo.serie := nullif(btrim(d->>'serie'), ''); end if;
    if v_inserindo or d ? 'data_emissao' then v_novo.data_emissao := nullif(btrim(d->>'data_emissao'), '')::date; end if;
    if v_inserindo or d ? 'entrega_id' then v_novo.entrega_id := nullif(btrim(d->>'entrega_id'), '')::uuid; end if;
    if v_inserindo or d ? 'pagamento_previsto_em' then v_novo.pagamento_previsto_em := nullif(btrim(d->>'pagamento_previsto_em'), '')::date; end if;
    if v_inserindo or d ? 'pago_em' then v_novo.pago_em := nullif(btrim(d->>'pago_em'), '')::date; end if;
    if v_inserindo or d ? 'observacao' then v_novo.observacao := nullif(btrim(d->>'observacao'), ''); end if;
    if v_inserindo or d ? 'pdf_arquivo' then
      v_ar := nullif(btrim(d->>'pdf_arquivo'), '');
      if v_ar is null then
        v_novo.pdf_arquivo := null; v_novo.pdf_nome := null;
      else
        if not public.licitacao_nota_arquivo_ok(v_ar, v_pref) then raise exception '%', 'LN024|O PDF não está na pasta desta ata ou contrato. Envie o arquivo de novo.'; end if;
        v_novo.pdf_arquivo := v_ar;
        v_novo.pdf_nome := coalesce(nullif(btrim(d->>'pdf_nome'), ''), regexp_replace(substr(v_ar, length(v_pref) + 1), '^[0-9]+_(pdf|xml)_', ''));
      end if;
    end if;
    if v_inserindo or d ? 'xml_arquivo' then
      v_ar := nullif(btrim(d->>'xml_arquivo'), '');
      if v_ar is null then
        v_novo.xml_arquivo := null; v_novo.xml_nome := null;
      else
        if not public.licitacao_nota_arquivo_ok(v_ar, v_pref) then raise exception '%', 'LN024|O XML não está na pasta desta ata ou contrato. Envie o arquivo de novo.'; end if;
        v_novo.xml_arquivo := v_ar;
        v_novo.xml_nome := coalesce(nullif(btrim(d->>'xml_nome'), ''), regexp_replace(substr(v_ar, length(v_pref) + 1), '^[0-9]+_(pdf|xml)_', ''));
      end if;
    end if;

    -- as regras que a tela também confere (o banco não confia na tela)
    if v_novo.numero is null or v_novo.numero = '' then raise exception '%', 'LN010|O número da nota é obrigatório.'; end if;
    if length(v_novo.numero) > 20 then raise exception '%', 'LN011|O número da nota aceita até 20 letras ou números.'; end if;
    if length(coalesce(v_novo.serie, '')) > 10 then raise exception '%', 'LN012|A série da nota aceita até 10 letras ou números.'; end if;
    if v_novo.empresa is null then raise exception '%', 'LN017|Diga qual empresa emitiu a nota: ACN ou Detech.'; end if;
    if v_novo.data_emissao is null then raise exception '%', 'LN013|O dia da emissão da nota é obrigatório.'; end if;
    if v_novo.data_emissao > v_hoje or v_novo.data_emissao < date '2000-01-01' then
      raise exception '%', 'LN014|O dia da emissão (' || to_char(v_novo.data_emissao, 'DD/MM/YYYY') || ') não pode ser no futuro nem antes de 2000. Confira o dia.';
    end if;
    if v_novo.pagamento_previsto_em is not null then
      if v_novo.pagamento_previsto_em < v_novo.data_emissao then raise exception '%', 'LN015|O pagamento previsto não pode ser antes da emissão da nota.'; end if;
      if v_novo.pagamento_previsto_em > (v_novo.data_emissao + interval '3 years')::date then
        raise exception '%', 'LN016|O pagamento previsto (' || to_char(v_novo.pagamento_previsto_em, 'DD/MM/YYYY') || ') está a mais de 3 anos da emissão: confira o ano.';
      end if;
    end if;
    if v_novo.pago_em is not null then
      if v_novo.pago_em < v_novo.data_emissao then raise exception '%', 'LN018|O dia do pagamento não pode ser antes da emissão da nota.'; end if;
      if v_novo.pago_em > v_hoje then raise exception '%', 'LN019|O dia do pagamento está no futuro. Registre só o pagamento que já aconteceu.'; end if;
    end if;
    if length(coalesce(v_novo.observacao, '')) > 2000 then raise exception '%', 'LN025|A observação da nota aceita até 2.000 letras.'; end if;
    if length(coalesce(v_novo.pdf_nome, '')) > 200 or length(coalesce(v_novo.xml_nome, '')) > 200 then raise exception '%', 'LN028|O nome do arquivo aceita até 200 letras.'; end if;

    -- a entrega que a nota cobre: do MESMO empenho e ainda valendo
    if v_novo.entrega_id is not null then
      select * into v_ent from public.licitacao_entregas g where g.id = v_novo.entrega_id;
      if v_ent.id is null or v_ent.empenho_id <> v_novo.empenho_id then
        raise exception '%', 'LN022|Escolha uma entrega deste mesmo empenho (talvez a lista de entregas esteja antiga). Releia e faça de novo.';
      end if;
      if v_ent.situacao <> 'ativa' and (v_inserindo or v_novo.entrega_id is distinct from v_antes.entrega_id) then
        raise exception '%', 'LN023|A entrega ' || v_ent.numero || ' está cancelada: escolha outra ou deixe a nota sem entrega.';
      end if;
    end if;

    -- o dinheiro só se grava (e só se lê) com "Ver valores"; quem não vê não altera nem sabe que existe
    if v_ve then
      select v.valor_total, v.valor_pago into v_tot_antes, v_pago_antes from public.licitacao_notas_valores v where v.nota_id = coalesce(p_id, v_novo.id);
      v_tot_novo := v_tot_antes; v_pago_novo := v_pago_antes;
      if d ? 'valor_total' then v_tot_novo := nullif(btrim(d->>'valor_total'), '')::numeric; end if;
      if d ? 'valor_pago' then v_pago_novo := nullif(btrim(d->>'valor_pago'), '')::numeric; end if;
      -- quem vê valores não lança a nota sem o valor (a soma "faturado" ficaria errada); a nota antiga sem valor só pede quando ele é mexido
      if (v_inserindo or d ? 'valor_total') and v_tot_novo is null then raise exception '%', 'LN020|Diga o valor da nota.'; end if;
      if v_tot_novo is not null and v_tot_novo <= 0 then raise exception '%', 'LN026|O valor da nota tem de ser maior que zero.'; end if;
      if v_pago_novo is not null and v_pago_novo < 0 then raise exception '%', 'LN029|O valor recebido não pode ser negativo.'; end if;
      if (v_tot_novo is not null and v_tot_novo <> round(v_tot_novo, 2)) or (v_pago_novo is not null and v_pago_novo <> round(v_pago_novo, 2)) then
        raise exception '%', 'LN030|Os valores aceitam no máximo 2 casas decimais (centavos).';
      end if;
      if v_novo.pago_em is null then
        -- valor recebido sem o dia do pagamento não existe; tirar o pagamento tira o valor recebido junto
        if d ? 'valor_pago' and v_pago_novo is not null then raise exception '%', 'LN027|Diga o dia do pagamento para registrar o valor recebido.'; end if;
        v_pago_novo := null;
      end if;
      v_tot_mudou := v_tot_novo is distinct from v_tot_antes;
      v_pago_mudou := v_pago_novo is distinct from v_pago_antes;
    end if;

    -- a mesma nota (empresa + série + número) não pode estar ativa duas vezes: diz onde ela já está
    if v_inserindo or v_novo.empresa is distinct from v_antes.empresa
       or public.licitacao_nota_chave(v_novo.numero) is distinct from public.licitacao_nota_chave(v_antes.numero)
       or public.licitacao_nota_chave(v_novo.serie) is distinct from public.licitacao_nota_chave(v_antes.serie) then
      select n.numero as numero, n.serie as serie, i.numero as ata, e.numero_ne as ne into v_dup
        from public.licitacao_notas n join public.licitacao_instrumentos i on i.id = n.instrumento_id join public.licitacao_empenhos e on e.id = n.empenho_id
       where n.situacao = 'ativa' and n.empresa = v_novo.empresa and public.licitacao_nota_chave(n.serie) = public.licitacao_nota_chave(v_novo.serie)
         and public.licitacao_nota_chave(n.numero) = public.licitacao_nota_chave(v_novo.numero) and n.id <> coalesce(p_id, '00000000-0000-0000-0000-000000000000'::uuid)
       limit 1;
      if found then
        raise exception '%', 'LN021|A nota ' || v_dup.numero || coalesce(' (série ' || v_dup.serie || ')', '') || ' da ' || v_novo.empresa || ' já está lançada na ata ou contrato ' || v_dup.ata
          || ', empenho ' || v_dup.ne || '. Confira o número, a série ou a empresa.';
      end if;
    end if;

    -- os avisos: valem só quando o dado foi mexido agora, para a mesma observação não repetir o aviso a cada edição
    if (v_inserindo or d ? 'data_emissao') and v_emp.data_emissao is not null and v_novo.data_emissao < v_emp.data_emissao then
      v_avisos := v_avisos || jsonb_build_array(jsonb_build_object('codigo', 'emissao_antes_do_empenho', 'texto', 'A nota é de ' || to_char(v_novo.data_emissao, 'DD/MM/YYYY') || ' e o empenho '
        || v_emp.numero_ne || ' é de ' || to_char(v_emp.data_emissao, 'DD/MM/YYYY') || ': a nota veio antes do empenho. Confira os dias. Ela foi registrada.'));
    end if;
    if v_ve and (v_tot_mudou or v_pago_mudou) and v_pago_novo is not null and v_tot_novo is not null and v_pago_novo > v_tot_novo then
      v_avisos := v_avisos || jsonb_build_array(jsonb_build_object('codigo', 'recebido_acima_da_nota', 'texto', 'O valor recebido é maior que o valor da nota. Confira. Foi registrado.'));
    end if;

    if v_inserindo then
      v_rotulo := 'nota ' || v_novo.numero || coalesce(' (série ' || v_novo.serie || ')', '');
      v_texto := 'lançou a ' || v_rotulo || ' do empenho ' || v_emp.numero_ne || case when v_ent.id is not null then ', entrega ' || v_ent.numero else '' end;
      insert into public.licitacao_notas (id, instrumento_id, empenho_id, entrega_id, empresa, numero, serie, data_emissao, pagamento_previsto_em, pago_em, observacao,
                                          pdf_arquivo, pdf_nome, xml_arquivo, xml_nome, situacao, historico, criado_por, criado_por_nome, criado_em, atualizado_por_nome, atualizado_em)
        values (v_novo.id, v_ins.id, v_emp.id, v_novo.entrega_id, v_novo.empresa, v_novo.numero, v_novo.serie, v_novo.data_emissao, v_novo.pagamento_previsto_em, v_novo.pago_em, v_novo.observacao,
                v_novo.pdf_arquivo, v_novo.pdf_nome, v_novo.xml_arquivo, v_novo.xml_nome, 'ativa',
                jsonb_build_array(jsonb_build_object('em', v_agora, 'por', v_autor, 'acao', 'criada', 'texto', v_texto)), a->>'email', v_autor, v_agora, v_autor, v_agora);
      if v_ve and (v_tot_novo is not null or v_pago_novo is not null) then
        insert into public.licitacao_notas_valores (nota_id, valor_total, valor_pago, atualizado_em) values (v_novo.id, v_tot_novo, v_pago_novo, v_agora);
      end if;
      perform public.licitacao_instrumento_anotar(v_ins.id, jsonb_build_object('em', v_agora, 'por', v_autor, 'acao', 'nota_lancada', 'texto', v_texto));
      return jsonb_build_object('ok', true, 'id', v_novo.id, 'atualizado_em', v_agora, 'avisos', v_avisos);
    end if;

    -- daqui para baixo é a edição: o que mudou, sem número de dinheiro (quem lê o histórico pode não ver valores)
    if v_novo.empresa is distinct from v_antes.empresa then v_mudou := array_append(v_mudou, 'empresa'); end if;
    if v_novo.numero is distinct from v_antes.numero then v_mudou := array_append(v_mudou, 'número (' || v_antes.numero || ' → ' || v_novo.numero || ')'); end if;
    if v_novo.serie is distinct from v_antes.serie then v_mudou := array_append(v_mudou, 'série'); end if;
    if v_novo.data_emissao is distinct from v_antes.data_emissao then v_mudou := array_append(v_mudou, 'dia da emissão'); end if;
    if v_novo.entrega_id is distinct from v_antes.entrega_id then
      v_mudou := array_append(v_mudou, case when v_novo.entrega_id is null then 'ligação com a entrega retirada' else 'entrega ' || v_ent.numero || ' ligada' end);
    end if;
    if v_novo.pagamento_previsto_em is distinct from v_antes.pagamento_previsto_em then v_mudou := array_append(v_mudou, 'pagamento previsto'); end if;
    if v_novo.pago_em is distinct from v_antes.pago_em then
      v_mudou := array_append(v_mudou, case when v_novo.pago_em is null then 'pagamento retirado'
                                            when v_antes.pago_em is null then 'pagamento registrado em ' || to_char(v_novo.pago_em, 'DD/MM/YYYY')
                                            else 'dia do pagamento mudou para ' || to_char(v_novo.pago_em, 'DD/MM/YYYY') end);
    end if;
    if v_tot_mudou then v_mudou := array_append(v_mudou, 'valor da nota'); end if;
    if v_pago_mudou and v_novo.pago_em is not null then v_mudou := array_append(v_mudou, 'valor recebido'); end if;
    if v_novo.observacao is distinct from v_antes.observacao then v_mudou := array_append(v_mudou, 'observação'); end if;
    if v_novo.pdf_arquivo is distinct from v_antes.pdf_arquivo then v_mudou := array_append(v_mudou, case when v_novo.pdf_arquivo is null then 'PDF retirado' else 'PDF' end); end if;
    if v_novo.xml_arquivo is distinct from v_antes.xml_arquivo then v_mudou := array_append(v_mudou, case when v_novo.xml_arquivo is null then 'XML retirado' else 'XML' end); end if;
    if array_length(v_mudou, 1) is null then
      return jsonb_build_object('ok', true, 'id', v_antes.id, 'atualizado_em', v_antes.atualizado_em, 'sem_mudanca', true, 'avisos', '[]'::jsonb);
    end if;
    v_texto := 'editou a nota ' || v_antes.numero || coalesce(' (série ' || v_antes.serie || ')', '') || ': ' || array_to_string(v_mudou, ', ');
    update public.licitacao_notas t set entrega_id = v_novo.entrega_id, empresa = v_novo.empresa, numero = v_novo.numero, serie = v_novo.serie, data_emissao = v_novo.data_emissao,
           pagamento_previsto_em = v_novo.pagamento_previsto_em, pago_em = v_novo.pago_em, observacao = v_novo.observacao,
           pdf_arquivo = v_novo.pdf_arquivo, pdf_nome = v_novo.pdf_nome, xml_arquivo = v_novo.xml_arquivo, xml_nome = v_novo.xml_nome,
           historico = coalesce(t.historico, '[]'::jsonb) || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', v_autor, 'acao', 'editada', 'campos', to_jsonb(v_mudou), 'texto', v_texto)),
           atualizado_em = v_agora, atualizado_por_nome = v_autor
     where t.id = v_antes.id;
    if v_ve and (v_tot_mudou or v_pago_mudou) then
      insert into public.licitacao_notas_valores (nota_id, valor_total, valor_pago, atualizado_em) values (v_antes.id, v_tot_novo, v_pago_novo, v_agora)
        on conflict (nota_id) do update set valor_total = excluded.valor_total, valor_pago = excluded.valor_pago, atualizado_em = excluded.atualizado_em;
    elsif not v_ve and v_novo.pago_em is null and v_antes.pago_em is not null then
      -- quem não vê valores também pode tirar o pagamento: o valor recebido sai junto, para a nota nunca ficar com valor recebido sem dia de pagamento
      update public.licitacao_notas_valores set valor_pago = null, atualizado_em = v_agora where nota_id = v_antes.id and valor_pago is not null;
    end if;
    perform public.licitacao_instrumento_anotar(v_ins.id, jsonb_build_object('em', v_agora, 'por', v_autor, 'acao', 'nota_editada', 'texto', v_texto));
    return jsonb_build_object('ok', true, 'id', v_antes.id, 'atualizado_em', v_agora, 'avisos', v_avisos);
  exception
    when raise_exception then
      if position('|' in sqlerrm) <> 6 then raise; end if;
      return jsonb_build_object('ok', false, 'codigo', left(sqlerrm, 5), 'erro', substr(sqlerrm, 7), 'reler', left(sqlerrm, 5) in ('LN001', 'LN002', 'LN003', 'LN004', 'LN005', 'LN022', 'LN023'));
    when unique_violation then
      return jsonb_build_object('ok', false, 'codigo', 'LN052', 'erro', 'Outra pessoa lançou esta mesma nota ao mesmo tempo. Releia e faça de novo.', 'reler', true);
    when invalid_text_representation or invalid_datetime_format or datetime_field_overflow or numeric_value_out_of_range then
      return jsonb_build_object('ok', false, 'codigo', 'LN050', 'erro', 'Algum campo veio num formato que não entendi (data, valor ou código). Confira e tente de novo.');
    when check_violation then
      return jsonb_build_object('ok', false, 'codigo', 'LN051', 'erro', 'Algum valor está fora do que o cadastro aceita (dia, valor ou tamanho do texto). Confira e tente de novo.');
  end;
end
$f$;
revoke all on function public.licitacao_nota_gravar(uuid, jsonb, timestamptz) from public, anon;
grant execute on function public.licitacao_nota_gravar(uuid, jsonb, timestamptz) to authenticated;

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
        from public.licitacao_empenhos e where e.instrumento_id = p_id), '[]'::jsonb),
    'aditivos', coalesce((
      select jsonb_agg(to_jsonb(ad) || jsonb_build_object('linhas', coalesce((
                         select jsonb_agg(to_jsonb(l) order by l.criado_em, l.id) from public.licitacao_aditivo_itens l where l.aditivo_id = ad.id), '[]'::jsonb))
                       order by ad.numero)
        from public.licitacao_instrumento_aditivos ad where ad.instrumento_id = p_id), '[]'::jsonb),
    'notas', coalesce((
      select jsonb_agg(to_jsonb(nt) || case when (select v from ve)
                                            then coalesce((select jsonb_build_object('valor_total', nv.valor_total, 'valor_pago', nv.valor_pago) from public.licitacao_notas_valores nv where nv.nota_id = nt.id), '{}'::jsonb)
                                            else '{}'::jsonb end
                       order by nt.data_emissao desc, nt.criado_em desc, nt.id)
        from public.licitacao_notas nt where nt.instrumento_id = p_id), '[]'::jsonb)
  )
$f$;
revoke all on function public.licitacao_instrumento_detalhe(uuid) from public, anon;
grant execute on function public.licitacao_instrumento_detalhe(uuid) to authenticated;

alter table public.licitacao_notas_valores drop column if exists pdf_arquivo, drop column if exists pdf_nome, drop column if exists xml_arquivo, drop column if exists xml_nome;
comment on table public.licitacao_notas_valores is null;

drop function if exists public.licitacao_documento_gravar(uuid, jsonb, timestamptz);
drop function if exists public.licitacao_documento_cancelar(uuid, text, timestamptz);
drop function if exists public.licitacao_documentos_ocultos(uuid);
drop function if exists public.licitacao_documento_tipo_rotulo(text);
drop table if exists public.licitacao_instrumento_documentos;
-- as colunas de pessoa dessa tabela ficam registradas em `pessoa_colunas`; sem a tabela elas não fazem nada, mas dá para limpar:
delete from public.pessoa_colunas where tabela = 'licitacao_instrumento_documentos';
