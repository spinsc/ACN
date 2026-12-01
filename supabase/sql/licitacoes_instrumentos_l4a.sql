-- Licitações L4a (30/11/2026, PLANO_LICITACOES_CONTRATOS.md): os ADITIVOS da ata ou do contrato, de prazo (a prorrogação) e de quantidade (acréscimo ou supressão por item).
--
-- Decisões (30/11/2026): (1) a L4 saiu em duas partes por escolha do usuário: L4a = aditivos e prorrogação (esta); L4b = notas fiscais lançadas à mão (com pagamento) e anexos privados;
-- (2) os tipos de aditivo são só PRAZO e QUANTIDADE: o reajuste de preço fica para depois (a pergunta 8 da gerente só foi respondida em parte); (3) a prorrogação é um aditivo de prazo e NUNCA
-- passa o instrumento a "Finalizada" sozinha (resposta 7 da gerente); (4) o aditivo de quantidade MEXE na quantidade registrada do item: assim o saldo, o limite do empenho e as entregas da L3 seguem
-- valendo sem mudar uma linha, e o registro do aditivo guarda o antes e o depois de cada item; (5) o banco RECUSA a supressão que deixa o item abaixo do que já foi empenhado (a adesão tem conta
-- própria e não entra nessa conta, como na edição do item).
-- Suposições minhas, a confirmar com a gerente: o aditivo de prazo só PRORROGA (não encurta: errou, cancela e registra de novo); prazo novo a mais de 10 anos da vigência atual é recusado (é erro de
-- digitação do ano); em ata de registro de preços o acréscimo de quantidade só AVISA ("costuma ser vedado"), não impede; ata marcada como não prorrogável também só avisa.
--
-- O que muda no banco:
--  1) `licitacao_instrumento_aditivos` + `licitacao_aditivo_itens`: cada aditivo (número 1, 2, 3 dentro da ata, que nunca se reaproveita; identificação e data de assinatura opcionais; no de prazo, a
--     vigência de antes e a nova; no de quantidade, a variação de cada item com a quantidade de antes e de depois). Sem dinheiro. Nada se apaga: o aditivo errado se cancela, com motivo, e desfaz o efeito.
--  2) QUEM GRAVA SÃO AS FUNÇÕES `licitacao_aditivo_gravar` e `licitacao_aditivo_cancelar` (tudo ou nada; travam a ata como as dos empenhos e das entregas; identidade pela `uid_efetivo()`; deixam
--     histórico no aditivo e na ata, sem números de dinheiro). Códigos LA000 a LA052. As tabelas só têm política de leitura: tela nova grava por elas, nunca por `insert` ou `update` direto.
--     O aditivo de prazo troca o fim da vigência da ata e renova o carimbo de edição dela (uma tela de edição que estava aberta passa a ser recusada); o de quantidade renova o carimbo de cada item.
--     Só o ÚLTIMO aditivo de prazo ativo se cancela (cada um parte da vigência do anterior); cancelar um acréscimo é recusado se o item já tem empenho acima do que sobraria.
--  3) `licitacao_instrumento_gravar` ganha o LI023: com aditivo de prazo ativo o fim da vigência não se edita à mão (vem dos aditivos); o resto da função é o da L2.
--  4) `licitacao_instrumento_detalhe` traz os aditivos (com as linhas dos de quantidade).
-- O alerta de vigência do Calendário (`contrato_vigencia`) não muda: ele lê o fim da vigência, que o aditivo de prazo atualiza, e a chave do aviso leva a data, então o aviso se renova sozinho.
-- Reverter: licitacoes_instrumentos_l4a_reverter.sql (só antes de haver aditivos). Teste (tudo desfeito): licitacoes_instrumentos_l4a_teste.sql.
set local lock_timeout = '3s';

-- 1) os aditivos ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
create table if not exists public.licitacao_instrumento_aditivos (
  id uuid primary key default gen_random_uuid(),
  instrumento_id uuid not null references public.licitacao_instrumentos(id) on delete restrict,
  numero integer not null check (numero > 0),              -- 1, 2, 3... dentro da ata ou contrato (para a conversa: "o aditivo 2"); nunca se reaproveita, nem o do aditivo cancelado
  tipo text not null check (tipo in ('prazo', 'quantidade')),
  identificacao text check (identificacao is null or length(identificacao) <= 120),   -- como o papel se chama ("1º Termo Aditivo"); opcional
  data_assinatura date,                                    -- opcional; o banco recusa data de amanhã em diante
  observacao text check (observacao is null or length(observacao) <= 2000),
  vigencia_fim_anterior date,                              -- só no aditivo de prazo: o fim da vigência que valia antes
  vigencia_fim_nova date,                                  -- só no aditivo de prazo: o fim da vigência que passou a valer
  situacao text not null default 'ativo' check (situacao in ('ativo', 'cancelado')),
  motivo_cancelamento text,
  cancelado_em timestamptz,
  cancelado_por_nome text,
  historico jsonb not null default '[]'::jsonb,
  criado_por text,
  criado_por_nome text,
  criado_em timestamptz not null default now(),
  atualizado_por_nome text,
  atualizado_em timestamptz not null default now(),
  unique (instrumento_id, numero),
  check (tipo <> 'prazo' or (vigencia_fim_anterior is not null and vigencia_fim_nova is not null and vigencia_fim_nova > vigencia_fim_anterior))
);
create index if not exists licitacao_instrumento_aditivos_instr_idx on public.licitacao_instrumento_aditivos (instrumento_id);

create table if not exists public.licitacao_aditivo_itens (
  id uuid primary key default gen_random_uuid(),
  aditivo_id uuid not null references public.licitacao_instrumento_aditivos(id) on delete restrict,
  item_id uuid not null references public.licitacao_instrumento_itens(id) on delete restrict,
  variacao numeric(14, 3) not null check (variacao <> 0),  -- com sinal: positivo é acréscimo, negativo é supressão
  quantidade_antes numeric(14, 3) not null,                -- a quantidade registrada do item antes do aditivo
  quantidade_depois numeric(14, 3) not null check (quantidade_depois > 0),
  criado_em timestamptz not null default now(),
  unique (aditivo_id, item_id)
);
create index if not exists licitacao_aditivo_itens_item_idx on public.licitacao_aditivo_itens (item_id);

alter table public.licitacao_instrumento_aditivos enable row level security;
alter table public.licitacao_aditivo_itens enable row level security;
drop policy if exists etapa17_le on public.licitacao_instrumento_aditivos;
create policy etapa17_le on public.licitacao_instrumento_aditivos for select to authenticated using ((select public.tem_alguma_aba(array['licitacoes'])));
drop policy if exists etapa17_le on public.licitacao_aditivo_itens;
create policy etapa17_le on public.licitacao_aditivo_itens for select to authenticated using ((select public.tem_alguma_aba(array['licitacoes'])));
-- o Supabase dá escrita por padrão: aqui só as funções gravam
revoke all on public.licitacao_instrumento_aditivos, public.licitacao_aditivo_itens from anon, public;
revoke insert, update, delete, truncate, references, trigger on public.licitacao_instrumento_aditivos, public.licitacao_aditivo_itens from authenticated;

-- as colunas de pessoa (criado_por, criado_por_nome, atualizado_por_nome, cancelado_por_nome) ganham o ID ao lado e o gatilho que acompanha o renome (PLANO_USUARIOS_POR_ID)
select public.pessoa_aplicar_lote(array['licitacao_instrumento_aditivos']);

-- 2) registrar e editar um aditivo -------------------------------------------------------------------------------------------------------------------------------------------------------------
-- p_dados ao CRIAR: {instrumento_id, tipo ('prazo' ou 'quantidade'), identificacao, data_assinatura, observacao,
--                    vigencia_fim_nova (só no de prazo), itens: [{item_id, variacao (com sinal), item_atualizado_em (opcional: o carimbo que a tela leu)}] (só no de quantidade)}.
-- Ao EDITAR (p_id) só se mudam a identificação, a data de assinatura e a observação: o que o aditivo FEZ (a vigência nova, as quantidades) não se edita, cancela-se e registra-se de novo.
-- Devolve `avisos` (ata não prorrogável; acréscimo em ata de registro de preços): avisam e não impedem.
create or replace function public.licitacao_aditivo_gravar(p_id uuid, p_dados jsonb, p_atualizado_em timestamptz default null)
returns jsonb language plpgsql security definer set search_path to 'public', 'pg_temp' as $f$
declare
  a jsonb := public.licitacao_contrato_ator();
  d jsonb := coalesce(p_dados, '{}'::jsonb);
  v_inserindo boolean := (p_id is null);
  v_instr uuid; v_ins public.licitacao_instrumentos%rowtype;
  v_antes public.licitacao_instrumento_aditivos%rowtype; v_novo public.licitacao_instrumento_aditivos%rowtype;
  v_agora timestamptz := now(); v_hoje date := (now() at time zone 'America/Sao_Paulo')::date;
  v_autor text; v_mudou text[] := '{}'; v_textos text[] := '{}'; v_avisos jsonb := '[]'::jsonb; v_rotulo text;
  v_el jsonb; v_item public.licitacao_instrumento_itens%rowtype; v_item_id uuid; v_var numeric; v_nova numeric; v_empenhada numeric; v_n int; v_rot text; v_acrescimo boolean := false;
begin
  if a is null then return jsonb_build_object('ok', false, 'codigo', 'LA000', 'erro', 'Você não tem acesso às Licitações para registrar um aditivo.'); end if;
  v_autor := a->>'autor';
  begin
    if v_inserindo then
      v_instr := nullif(btrim(d->>'instrumento_id'), '')::uuid;
    else
      select x.instrumento_id into v_instr from public.licitacao_instrumento_aditivos x where x.id = p_id;
    end if;
    -- a ata é o que se trava (a mesma ordem das funções dos empenhos e das entregas: primeiro a ata, depois o que está dentro dela)
    select * into v_ins from public.licitacao_instrumentos where id = v_instr for update;
    if v_ins.id is null then
      if v_inserindo then raise exception '%', 'LA001|Não achei esta ata ou contrato (talvez a lista esteja antiga). Releia e faça de novo.'; end if;
      raise exception '%', 'LA002|Não achei este aditivo (talvez a lista esteja antiga). Releia e faça de novo.';
    end if;

    if v_inserindo then
      v_novo.id := gen_random_uuid(); v_novo.instrumento_id := v_ins.id; v_novo.situacao := 'ativo';
      v_novo.tipo := lower(nullif(btrim(d->>'tipo'), ''));
      if v_novo.tipo is null or v_novo.tipo not in ('prazo', 'quantidade') then raise exception '%', 'LA010|Diga se o aditivo é de prazo ou de quantidade.'; end if;
      if v_ins.situacao = 'encerrado' then raise exception '%', 'LA011|Esta ata ou contrato está encerrado. Mude a situação para "em vigor" antes de registrar um aditivo.'; end if;
      v_novo.identificacao := nullif(btrim(d->>'identificacao'), '');
      v_novo.observacao := nullif(btrim(d->>'observacao'), '');
      v_novo.data_assinatura := nullif(btrim(d->>'data_assinatura'), '')::date;
    else
      select * into v_antes from public.licitacao_instrumento_aditivos where id = p_id for update;
      if v_antes.id is null then raise exception '%', 'LA002|Não achei este aditivo (talvez a lista esteja antiga). Releia e faça de novo.'; end if;
      if v_antes.situacao = 'cancelado' then raise exception '%', 'LA041|Este aditivo está cancelado e não se edita.'; end if;
      if p_atualizado_em is not null and v_antes.atualizado_em <> p_atualizado_em then
        raise exception '%', 'LA003|Outra pessoa mexeu neste aditivo depois que você abriu. Releia e faça de novo.';
      end if;
      v_novo := v_antes;
      if d ? 'identificacao' then v_novo.identificacao := nullif(btrim(d->>'identificacao'), ''); end if;
      if d ? 'data_assinatura' then v_novo.data_assinatura := nullif(btrim(d->>'data_assinatura'), '')::date; end if;
      if d ? 'observacao' then v_novo.observacao := nullif(btrim(d->>'observacao'), ''); end if;
    end if;

    -- as regras que a tela também confere (o banco não confia na tela)
    if length(coalesce(v_novo.identificacao, '')) > 120 then raise exception '%', 'LA012|A identificação do aditivo aceita até 120 letras.'; end if;
    if length(coalesce(v_novo.observacao, '')) > 2000 then raise exception '%', 'LA013|A observação do aditivo aceita até 2.000 letras.'; end if;
    if v_novo.data_assinatura is not null and v_novo.data_assinatura > v_hoje then raise exception '%', 'LA014|A data de assinatura do aditivo é no futuro. Confira o dia.'; end if;

    if not v_inserindo then
      if v_novo.identificacao is distinct from v_antes.identificacao then v_mudou := array_append(v_mudou, 'identificação'); end if;
      if v_novo.data_assinatura is distinct from v_antes.data_assinatura then v_mudou := array_append(v_mudou, 'data de assinatura'); end if;
      if v_novo.observacao is distinct from v_antes.observacao then v_mudou := array_append(v_mudou, 'observação'); end if;
      if array_length(v_mudou, 1) is null then
        return jsonb_build_object('ok', true, 'id', v_antes.id, 'numero', v_antes.numero, 'atualizado_em', v_antes.atualizado_em, 'sem_mudanca', true);
      end if;
      update public.licitacao_instrumento_aditivos t set identificacao = v_novo.identificacao, data_assinatura = v_novo.data_assinatura, observacao = v_novo.observacao,
             historico = coalesce(t.historico, '[]'::jsonb) || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', v_autor, 'acao', 'editado', 'campos', to_jsonb(v_mudou))),
             atualizado_em = v_agora, atualizado_por_nome = v_autor
       where t.id = v_antes.id;
      perform public.licitacao_instrumento_anotar(v_ins.id, jsonb_build_object('em', v_agora, 'por', v_autor, 'acao', 'aditivo_editado',
        'texto', 'editou o aditivo ' || v_antes.numero || ': ' || array_to_string(v_mudou, ', ')));
      return jsonb_build_object('ok', true, 'id', v_antes.id, 'numero', v_antes.numero, 'atualizado_em', v_agora, 'avisos', v_avisos);
    end if;

    -- daqui para baixo é o aditivo NOVO
    if v_novo.tipo = 'prazo' then
      v_novo.vigencia_fim_nova := nullif(btrim(d->>'vigencia_fim_nova'), '')::date;
      if v_novo.vigencia_fim_nova is null then raise exception '%', 'LA015|Diga até quando vai a nova vigência.'; end if;
      v_novo.vigencia_fim_anterior := v_ins.vigencia_fim;
      if v_novo.vigencia_fim_nova <= v_ins.vigencia_fim then
        raise exception '%', 'LA020|A nova vigência (' || to_char(v_novo.vigencia_fim_nova, 'DD/MM/YYYY') || ') tem de ser depois da atual (' || to_char(v_ins.vigencia_fim, 'DD/MM/YYYY') || ').';
      end if;
      if v_novo.vigencia_fim_nova > (v_ins.vigencia_fim + interval '10 years')::date then
        raise exception '%', 'LA021|A nova vigência (' || to_char(v_novo.vigencia_fim_nova, 'DD/MM/YYYY') || ') está a mais de 10 anos da atual: confira o ano.';
      end if;
      if not v_ins.prorrogavel then
        v_avisos := v_avisos || jsonb_build_array(jsonb_build_object('codigo', 'nao_prorrogavel', 'texto', 'Esta ata ou contrato está marcado como NÃO prorrogável; o aditivo foi registrado mesmo assim.'));
      end if;
    else
      if d->'itens' is null or jsonb_typeof(d->'itens') <> 'array' or jsonb_array_length(d->'itens') = 0 then
        raise exception '%', 'LA037|Escolha ao menos um item e diga quanto acrescentar ou suprimir.';
      end if;
      if jsonb_array_length(d->'itens') > 200 then raise exception '%', 'LA038|Itens demais de uma vez: registre no máximo 200 por aditivo.'; end if;
      select count(*) into v_n from (select e.value->>'item_id' from jsonb_array_elements(d->'itens') e where nullif(btrim(e.value->>'item_id'), '') is not null group by 1 having count(*) > 1) q;
      if v_n > 0 then raise exception '%', 'LA033|O mesmo item veio duas vezes no aditivo.'; end if;
    end if;

    v_novo.numero := coalesce((select max(x.numero) from public.licitacao_instrumento_aditivos x where x.instrumento_id = v_ins.id), 0) + 1;
    v_rotulo := 'aditivo ' || v_novo.numero || coalesce(' "' || v_novo.identificacao || '"', '');
    insert into public.licitacao_instrumento_aditivos (id, instrumento_id, numero, tipo, identificacao, data_assinatura, observacao, vigencia_fim_anterior, vigencia_fim_nova, situacao,
                                                       historico, criado_por, criado_por_nome, criado_em, atualizado_por_nome, atualizado_em)
      values (v_novo.id, v_ins.id, v_novo.numero, v_novo.tipo, v_novo.identificacao, v_novo.data_assinatura, v_novo.observacao, v_novo.vigencia_fim_anterior, v_novo.vigencia_fim_nova, 'ativo',
              jsonb_build_array(jsonb_build_object('em', v_agora, 'por', v_autor, 'acao', 'criado')), a->>'email', v_autor, v_agora, v_autor, v_agora);

    if v_novo.tipo = 'prazo' then
      -- a vigência da ata passa a ser a do aditivo; o carimbo de edição da ata também muda (a tela de edição que estava aberta é recusada, com "Ler de novo")
      update public.licitacao_instrumentos t set vigencia_fim = v_novo.vigencia_fim_nova, atualizado_em = v_agora, atualizado_por_nome = v_autor,
             historico = coalesce(t.historico, '[]'::jsonb) || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', v_autor, 'acao', 'aditivo',
               'texto', 'registrou o ' || v_rotulo || ' (prazo): a vigência passou de ' || to_char(v_ins.vigencia_fim, 'DD/MM/YYYY') || ' para ' || to_char(v_novo.vigencia_fim_nova, 'DD/MM/YYYY')))
       where t.id = v_ins.id;
    else
      for v_el in select e.value from jsonb_array_elements(d->'itens') e loop
        v_item_id := nullif(btrim(v_el->>'item_id'), '')::uuid;
        select * into v_item from public.licitacao_instrumento_itens i where i.id = v_item_id and i.instrumento_id = v_ins.id for update;
        if v_item.id is null then raise exception '%', 'LA031|Um dos itens não é desta ata ou contrato (talvez a lista esteja antiga). Releia e faça de novo.'; end if;
        v_rot := coalesce(nullif(v_item.numero, ''), v_item.ordem::text);
        if nullif(btrim(v_el->>'item_atualizado_em'), '') is not null and v_item.atualizado_em <> (v_el->>'item_atualizado_em')::timestamptz then
          raise exception '%', 'LA036|Outra pessoa mexeu no item "' || left(v_item.descricao, 60) || '" depois que você abriu. Releia e faça de novo.';
        end if;
        if v_item.situacao <> 'ativo' then
          raise exception '%', 'LA032|O item "' || left(v_item.descricao, 60) || '" está fora da lista da ata. Ponha-o de volta na aba Itens e saldo antes de aditivar.';
        end if;
        v_var := nullif(btrim(v_el->>'variacao'), '')::numeric;
        if v_var is null or v_var = 0 then
          raise exception '%', 'LA030|Diga quanto acrescentar ou suprimir do item "' || left(v_item.descricao, 60) || '" (não pode ser zero).';
        end if;
        if v_var <> round(v_var, 3) then
          raise exception '%', 'LA039|A quantidade do item "' || left(v_item.descricao, 60) || '" aceita no máximo 3 casas decimais.';
        end if;
        v_nova := v_item.quantidade_registrada + v_var;
        if v_nova <= 0 then
          raise exception '%', 'LA034|O item "' || left(v_item.descricao, 60) || '" ficaria com quantidade zero ou negativa. Para tirar um item da ata, retire-o na aba Itens e saldo.';
        end if;
        if v_var < 0 then
          -- a supressão não deixa o item abaixo do que já foi empenhado (a adesão tem conta própria e não entra aqui, como na edição do item)
          select coalesce(sum(ei.quantidade), 0) into v_empenhada from public.licitacao_empenho_itens ei join public.licitacao_empenhos e on e.id = ei.empenho_id
           where ei.item_id = v_item.id and e.situacao = 'ativo' and coalesce(e.forma, '') <> 'adesao';
          if v_nova < v_empenhada then
            raise exception '%', 'LA035|O item "' || left(v_item.descricao, 60) || '" já tem ' || public.licitacao_qtd_texto(v_empenhada) || ' ' || v_item.unidade
              || ' empenhadas, então a supressão não pode deixar a quantidade registrada abaixo disso.';
          end if;
        else
          v_acrescimo := true;
        end if;
        update public.licitacao_instrumento_itens t set quantidade_registrada = v_nova, atualizado_em = v_agora, atualizado_por_nome = v_autor where t.id = v_item.id;
        insert into public.licitacao_aditivo_itens (aditivo_id, item_id, variacao, quantidade_antes, quantidade_depois) values (v_novo.id, v_item.id, v_var, v_item.quantidade_registrada, v_nova);
        v_textos := array_append(v_textos, 'item ' || v_rot || ': ' || case when v_var > 0 then '+' else '-' end || public.licitacao_qtd_texto(abs(v_var)) || ' ' || v_item.unidade
                                           || ' (' || public.licitacao_qtd_texto(v_item.quantidade_registrada) || ' → ' || public.licitacao_qtd_texto(v_nova) || ')');
      end loop;
      if v_acrescimo and v_ins.tipo = 'ata_srp' then
        v_avisos := v_avisos || jsonb_build_array(jsonb_build_object('codigo', 'acrescimo_em_ata', 'texto', 'Numa ata de registro de preços o acréscimo de quantidade costuma ser vedado: confira se este aditivo é cabível. Ele foi registrado.'));
      end if;
      -- o histórico da ata diz o que mudou SEM números de dinheiro (quem lê o histórico pode não ver valores)
      perform public.licitacao_instrumento_anotar(v_ins.id, jsonb_build_object('em', v_agora, 'por', v_autor, 'acao', 'aditivo',
        'texto', 'registrou o ' || v_rotulo || ' (quantidade): ' || array_to_string(v_textos[1:6], '; ') || case when array_length(v_textos, 1) > 6 then '; e mais ' || (array_length(v_textos, 1) - 6) else '' end));
    end if;
    return jsonb_build_object('ok', true, 'id', v_novo.id, 'numero', v_novo.numero, 'atualizado_em', v_agora, 'avisos', v_avisos);
  exception
    when raise_exception then
      if position('|' in sqlerrm) <> 6 then raise; end if;
      return jsonb_build_object('ok', false, 'codigo', left(sqlerrm, 5), 'erro', substr(sqlerrm, 7), 'reler', left(sqlerrm, 5) in ('LA001', 'LA002', 'LA003', 'LA036'));
    when unique_violation then
      return jsonb_build_object('ok', false, 'codigo', 'LA052', 'erro', 'Outra pessoa registrou um aditivo nesta ata ao mesmo tempo. Releia e faça de novo.', 'reler', true);
    when invalid_text_representation or invalid_datetime_format or datetime_field_overflow or numeric_value_out_of_range then
      return jsonb_build_object('ok', false, 'codigo', 'LA050', 'erro', 'Algum campo veio num formato que não entendi (data, número ou código). Confira e tente de novo.');
    when check_violation then
      return jsonb_build_object('ok', false, 'codigo', 'LA051', 'erro', 'Algum valor está fora do que o cadastro aceita (tipo, quantidade ou data). Confira e tente de novo.');
  end;
end
$f$;
revoke all on function public.licitacao_aditivo_gravar(uuid, jsonb, timestamptz) from public, anon;
grant execute on function public.licitacao_aditivo_gravar(uuid, jsonb, timestamptz) to authenticated;

-- 3) cancelar um aditivo: desfaz o efeito (a vigência volta, as quantidades voltam); nada se apaga (a linha fica, com o motivo, quem e quando) -----------------------------------------------
create or replace function public.licitacao_aditivo_cancelar(p_id uuid, p_motivo text, p_atualizado_em timestamptz default null)
returns jsonb language plpgsql security definer set search_path to 'public', 'pg_temp' as $f$
declare
  a jsonb := public.licitacao_contrato_ator();
  v_instr uuid; v_ins public.licitacao_instrumentos%rowtype; v_antes public.licitacao_instrumento_aditivos%rowtype;
  v_agora timestamptz := now(); v_autor text; v_motivo text := btrim(coalesce(p_motivo, ''));
  v_lin record; v_item public.licitacao_instrumento_itens%rowtype; v_nova numeric; v_empenhada numeric; v_textos text[] := '{}'; v_rot text; v_mais int; v_rotulo text;
begin
  if a is null then return jsonb_build_object('ok', false, 'codigo', 'LA000', 'erro', 'Você não tem acesso às Licitações para cancelar um aditivo.'); end if;
  v_autor := a->>'autor';
  begin
    select x.instrumento_id into v_instr from public.licitacao_instrumento_aditivos x where x.id = p_id;
    if v_instr is null then raise exception '%', 'LA002|Não achei este aditivo (talvez a lista esteja antiga). Releia e faça de novo.'; end if;
    select * into v_ins from public.licitacao_instrumentos where id = v_instr for update;
    select * into v_antes from public.licitacao_instrumento_aditivos where id = p_id for update;
    if v_antes.id is null then raise exception '%', 'LA002|Não achei este aditivo (talvez a lista esteja antiga). Releia e faça de novo.'; end if;
    if v_antes.situacao = 'cancelado' then raise exception '%', 'LA041|Este aditivo já está cancelado.'; end if;
    if p_atualizado_em is not null and v_antes.atualizado_em <> p_atualizado_em then
      raise exception '%', 'LA003|Outra pessoa mexeu neste aditivo depois que você abriu. Releia e faça de novo.';
    end if;
    if length(v_motivo) < 5 then raise exception '%', 'LA040|Diga o motivo do cancelamento (5 letras ou mais).'; end if;
    v_rotulo := 'aditivo ' || v_antes.numero || coalesce(' "' || v_antes.identificacao || '"', '');

    if v_antes.tipo = 'prazo' then
      -- cada aditivo de prazo parte da vigência do anterior: só o último ativo se cancela
      select x.numero into v_mais from public.licitacao_instrumento_aditivos x
       where x.instrumento_id = v_ins.id and x.tipo = 'prazo' and x.situacao = 'ativo' and x.numero > v_antes.numero order by x.numero limit 1;
      if v_mais is not null then
        raise exception '%', 'LA042|Há um aditivo de prazo mais novo (o aditivo ' || v_mais || ') que parte da vigência deste. Cancele primeiro o mais novo.';
      end if;
      if v_ins.vigencia_fim is distinct from v_antes.vigencia_fim_nova then
        raise exception '%', 'LA043|O fim da vigência da ata (' || to_char(v_ins.vigencia_fim, 'DD/MM/YYYY') || ') não é o que este aditivo gravou (' || to_char(v_antes.vigencia_fim_nova, 'DD/MM/YYYY')
          || '). Confira o fim da vigência antes de cancelar.';
      end if;
      update public.licitacao_instrumentos t set vigencia_fim = v_antes.vigencia_fim_anterior, atualizado_em = v_agora, atualizado_por_nome = v_autor,
             historico = coalesce(t.historico, '[]'::jsonb) || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', v_autor, 'acao', 'aditivo_cancelado',
               'texto', 'cancelou o ' || v_rotulo || ' (prazo; ' || v_motivo || '): a vigência voltou de ' || to_char(v_ins.vigencia_fim, 'DD/MM/YYYY') || ' para ' || to_char(v_antes.vigencia_fim_anterior, 'DD/MM/YYYY')))
       where t.id = v_ins.id;
    else
      for v_lin in select l.* from public.licitacao_aditivo_itens l where l.aditivo_id = v_antes.id order by l.criado_em, l.id loop
        select * into v_item from public.licitacao_instrumento_itens i where i.id = v_lin.item_id for update;
        v_rot := coalesce(nullif(v_item.numero, ''), v_item.ordem::text);
        v_nova := v_item.quantidade_registrada - v_lin.variacao;
        if v_nova <= 0 then
          raise exception '%', 'LA045|O item "' || left(v_item.descricao, 60) || '" ficaria com quantidade zero ou negativa se este aditivo fosse cancelado. Confira a quantidade registrada na aba Itens e saldo.';
        end if;
        if v_lin.variacao > 0 then
          -- cancelar um acréscimo tira quantidade: não pode deixar o item abaixo do que já foi empenhado
          select coalesce(sum(ei.quantidade), 0) into v_empenhada from public.licitacao_empenho_itens ei join public.licitacao_empenhos e on e.id = ei.empenho_id
           where ei.item_id = v_item.id and e.situacao = 'ativo' and coalesce(e.forma, '') <> 'adesao';
          if v_nova < v_empenhada then
            raise exception '%', 'LA044|O item "' || left(v_item.descricao, 60) || '" já tem ' || public.licitacao_qtd_texto(v_empenhada) || ' ' || v_item.unidade
              || ' empenhadas, então cancelar este acréscimo deixaria a quantidade registrada abaixo disso. Cancele antes o empenho que passa do que sobraria.';
          end if;
        end if;
        update public.licitacao_instrumento_itens t set quantidade_registrada = v_nova, atualizado_em = v_agora, atualizado_por_nome = v_autor where t.id = v_item.id;
        v_textos := array_append(v_textos, 'item ' || v_rot || ': ' || case when v_lin.variacao > 0 then '-' else '+' end || public.licitacao_qtd_texto(abs(v_lin.variacao)) || ' ' || v_item.unidade
                                           || ' (' || public.licitacao_qtd_texto(v_item.quantidade_registrada) || ' → ' || public.licitacao_qtd_texto(v_nova) || ')');
      end loop;
      perform public.licitacao_instrumento_anotar(v_ins.id, jsonb_build_object('em', v_agora, 'por', v_autor, 'acao', 'aditivo_cancelado',
        'texto', 'cancelou o ' || v_rotulo || ' (quantidade; ' || v_motivo || '): ' || array_to_string(v_textos[1:6], '; ') || case when array_length(v_textos, 1) > 6 then '; e mais ' || (array_length(v_textos, 1) - 6) else '' end));
    end if;

    update public.licitacao_instrumento_aditivos t set situacao = 'cancelado', motivo_cancelamento = v_motivo, cancelado_em = v_agora, cancelado_por_nome = v_autor,
           historico = coalesce(t.historico, '[]'::jsonb) || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', v_autor, 'acao', 'cancelado', 'motivo', v_motivo)),
           atualizado_em = v_agora, atualizado_por_nome = v_autor
     where t.id = v_antes.id;
    return jsonb_build_object('ok', true, 'id', v_antes.id, 'numero', v_antes.numero, 'atualizado_em', v_agora);
  exception
    when raise_exception then
      if position('|' in sqlerrm) <> 6 then raise; end if;
      return jsonb_build_object('ok', false, 'codigo', left(sqlerrm, 5), 'erro', substr(sqlerrm, 7), 'reler', left(sqlerrm, 5) in ('LA002', 'LA003'));
    when invalid_text_representation or invalid_datetime_format or datetime_field_overflow or numeric_value_out_of_range then
      return jsonb_build_object('ok', false, 'codigo', 'LA050', 'erro', 'Algum campo veio num formato que não entendi (data, número ou código). Confira e tente de novo.');
    when check_violation then
      return jsonb_build_object('ok', false, 'codigo', 'LA051', 'erro', 'Algum valor está fora do que o cadastro aceita (quantidade ou data). Confira e tente de novo.');
  end;
end
$f$;
revoke all on function public.licitacao_aditivo_cancelar(uuid, text, timestamptz) from public, anon;
grant execute on function public.licitacao_aditivo_cancelar(uuid, text, timestamptz) to authenticated;

-- 4) a ata passa a conhecer os aditivos ----------------------------------------------------------------------------------------------------------------------------------------------------
-- (a) LI023: com aditivo de prazo ativo o fim da vigência não se edita à mão (vem dos aditivos). O resto da função é o da L2, sem mudar uma linha.
create or replace function public.licitacao_instrumento_gravar(p_id uuid, p_dados jsonb, p_atualizado_em timestamptz default null)
returns jsonb language plpgsql security definer set search_path to 'public', 'pg_temp' as $f$
declare
  u record; antes public.licitacao_instrumentos%rowtype; novo public.licitacao_instrumentos%rowtype; lic record;
  d jsonb := coalesce(p_dados, '{}'::jsonb);
  autor text; mudou text[] := '{}'; agora timestamptz := now(); inserindo boolean := (p_id is null);
  ve_valores boolean; valor_antes numeric; valor_novo numeric; valor_mudou boolean := false; entrada jsonb;
begin
  select u2.id, u2.nome, u2.email, u2.perfil into u from public.auth_usuarios u2 where u2.auth_id = public.uid_efetivo() and coalesce(u2.ativo, false) limit 1;
  if u.id is null or not (select public.tem_alguma_aba(array['licitacoes'])) then
    return jsonb_build_object('ok', false, 'codigo', 'LI000', 'erro', 'Você não tem acesso às Licitações para gravar uma ata ou contrato.');
  end if;
  autor := case when auth.uid() is distinct from public.uid_efetivo()
                then coalesce((select r.nome from public.auth_usuarios r where r.auth_id = auth.uid() limit 1), 'Admin') || ' (vendo como ' || u.nome || ')'
                else u.nome end;
  ve_valores := (select public.pode_ver_valores());

  if inserindo then
    -- uma licitação nova de instrumento: só Vencida (ou Finalizada, o outro desfecho de quem ganhou) tem ata ou contrato
    select l.id, l.status, l.faturamento_empresa into lic from public.licitacoes l where l.id = nullif(d->>'licitacao_id', '')::uuid;
    if lic.id is null then return jsonb_build_object('ok', false, 'codigo', 'LI001', 'erro', 'Não achei a licitação deste instrumento.'); end if;
    if lic.status not in ('Vencida', 'Finalizada') then
      return jsonb_build_object('ok', false, 'codigo', 'LI003', 'erro', 'Só uma licitação Vencida (ou Finalizada) tem ata ou contrato; esta está "' || lic.status || '".');
    end if;
    novo.id := gen_random_uuid(); novo.licitacao_id := lic.id; novo.situacao := 'em_vigor'; novo.aceita_adesao := false; novo.prorrogavel := false;
    novo.historico := '[]'::jsonb; novo.criado_em := agora;
  else
    select * into antes from public.licitacao_instrumentos where id = p_id for update;
    if antes.id is null then return jsonb_build_object('ok', false, 'codigo', 'LI001', 'erro', 'Não achei esta ata ou contrato (talvez a lista esteja antiga).', 'reler', true); end if;
    if p_atualizado_em is not null and antes.atualizado_em <> p_atualizado_em then
      return jsonb_build_object('ok', false, 'codigo', 'LI002', 'erro', 'Outra pessoa mexeu nesta ata ou contrato depois que você abriu. Releia e faça de novo.', 'reler', true);
    end if;
    novo := antes;
  end if;

  begin
    if d ? 'tipo' then novo.tipo := nullif(btrim(d->>'tipo'), ''); end if;
    if d ? 'numero' then novo.numero := btrim(coalesce(d->>'numero', '')); end if;
    if d ? 'orgao_gerenciador' then novo.orgao_gerenciador := nullif(btrim(d->>'orgao_gerenciador'), ''); end if;
    if d ? 'esfera' then novo.esfera := nullif(btrim(d->>'esfera'), ''); end if;
    if d ? 'aceita_adesao' then novo.aceita_adesao := coalesce((d->>'aceita_adesao')::boolean, false); end if;
    if d ? 'empresa' then novo.empresa := case lower(btrim(coalesce(d->>'empresa', ''))) when 'acn' then 'ACN' when 'detech' then 'Detech' else null end; end if;
    if d ? 'data_assinatura' then novo.data_assinatura := nullif(btrim(d->>'data_assinatura'), '')::date; end if;
    if d ? 'vigencia_inicio' then novo.vigencia_inicio := nullif(btrim(d->>'vigencia_inicio'), '')::date; end if;
    if d ? 'vigencia_fim' then novo.vigencia_fim := nullif(btrim(d->>'vigencia_fim'), '')::date; end if;
    if d ? 'prorrogavel' then novo.prorrogavel := coalesce((d->>'prorrogavel')::boolean, false); end if;
    if d ? 'prazo_entrega_dias' then novo.prazo_entrega_dias := nullif(btrim(d->>'prazo_entrega_dias'), '')::integer; end if;
    if d ? 'prazo_entrega_unidade' then novo.prazo_entrega_unidade := nullif(btrim(d->>'prazo_entrega_unidade'), ''); end if;
    if d ? 'prazo_entrega_regra' then novo.prazo_entrega_regra := nullif(btrim(d->>'prazo_entrega_regra'), ''); end if;
    if d ? 'fluxo_entrega' then novo.fluxo_entrega := nullif(btrim(d->>'fluxo_entrega'), ''); end if;
    if d ? 'destino_cidade' then novo.destino_cidade := nullif(btrim(d->>'destino_cidade'), ''); end if;
    if d ? 'destino_uf' then novo.destino_uf := upper(nullif(btrim(d->>'destino_uf'), '')); end if;
    if d ? 'destino_cep' then novo.destino_cep := nullif(btrim(d->>'destino_cep'), ''); end if;
    if d ? 'limite_adesao_pct' then novo.limite_adesao_pct := nullif(btrim(d->>'limite_adesao_pct'), '')::numeric; end if;
    if d ? 'limite_adesoes_total_x' then novo.limite_adesoes_total_x := nullif(btrim(d->>'limite_adesoes_total_x'), '')::numeric; end if;
    if d ? 'situacao' then novo.situacao := nullif(btrim(d->>'situacao'), ''); end if;
    if d ? 'responsavel_nome' then novo.responsavel_nome := nullif(btrim(d->>'responsavel_nome'), ''); end if;
    if d ? 'observacao' then novo.observacao := nullif(btrim(d->>'observacao'), ''); end if;

    -- as regras que a tela também confere (o banco não confia na tela)
    if novo.tipo is null or novo.tipo not in ('ata_srp', 'contrato') then return jsonb_build_object('ok', false, 'codigo', 'LI010', 'erro', 'Diga se é ata de registro de preços ou contrato.'); end if;
    if novo.numero is null or novo.numero = '' then return jsonb_build_object('ok', false, 'codigo', 'LI011', 'erro', 'O número da ata ou do contrato é obrigatório.'); end if;
    if novo.empresa is null then return jsonb_build_object('ok', false, 'codigo', 'LI012', 'erro', 'Diga qual empresa fatura: ACN ou Detech.'); end if;
    if novo.vigencia_fim is null then return jsonb_build_object('ok', false, 'codigo', 'LI013', 'erro', 'O fim da vigência é obrigatório: é com ele que o sistema avisa o vencimento.'); end if;
    if novo.vigencia_inicio is not null and novo.vigencia_fim < novo.vigencia_inicio then return jsonb_build_object('ok', false, 'codigo', 'LI014', 'erro', 'O fim da vigência é antes do início.'); end if;
    if novo.destino_uf is not null and novo.destino_uf !~ '^[A-Z]{2}$' then return jsonb_build_object('ok', false, 'codigo', 'LI015', 'erro', 'A UF do destino tem duas letras.'); end if;
    if novo.prazo_entrega_dias is not null and novo.prazo_entrega_unidade is null then novo.prazo_entrega_unidade := 'corridos'; end if;

    -- o dinheiro só se grava (e só se lê) com "Ver valores"; quem não vê não altera nem ele sabe que existe
    if d ? 'valor_global' and ve_valores then
      valor_novo := nullif(btrim(d->>'valor_global'), '')::numeric;
      if valor_novo is not null and valor_novo < 0 then return jsonb_build_object('ok', false, 'codigo', 'LI016', 'erro', 'O valor global não pode ser negativo.'); end if;
      select v.valor_global into valor_antes from public.licitacao_instrumentos_valores v where v.instrumento_id = coalesce(p_id, novo.id);
      valor_mudou := valor_novo is distinct from valor_antes;
    end if;

    if not inserindo then
      -- L4a (30/11/2026): com aditivo de prazo ativo o fim da vigência é o do aditivo; para mexer nele, registre outro aditivo ou cancele o último
      if novo.vigencia_fim is distinct from antes.vigencia_fim
         and exists (select 1 from public.licitacao_instrumento_aditivos x where x.instrumento_id = antes.id and x.tipo = 'prazo' and x.situacao = 'ativo') then
        return jsonb_build_object('ok', false, 'codigo', 'LI023', 'erro', 'O fim da vigência vem dos aditivos de prazo (hoje vai até ' || to_char(antes.vigencia_fim, 'DD/MM/YYYY') || '). Para mudar, registre um novo aditivo ou cancele o último.');
      end if;
      if novo.tipo is distinct from antes.tipo then mudou := array_append(mudou, 'tipo'); end if;
      if novo.numero is distinct from antes.numero then mudou := array_append(mudou, 'número'); end if;
      if novo.orgao_gerenciador is distinct from antes.orgao_gerenciador then mudou := array_append(mudou, 'órgão gerenciador'); end if;
      if novo.esfera is distinct from antes.esfera then mudou := array_append(mudou, 'esfera'); end if;
      if novo.aceita_adesao is distinct from antes.aceita_adesao then mudou := array_append(mudou, 'aceita adesão'); end if;
      if novo.empresa is distinct from antes.empresa then mudou := array_append(mudou, 'empresa que fatura'); end if;
      if novo.data_assinatura is distinct from antes.data_assinatura then mudou := array_append(mudou, 'data de assinatura'); end if;
      if novo.vigencia_inicio is distinct from antes.vigencia_inicio then mudou := array_append(mudou, 'início da vigência'); end if;
      if novo.vigencia_fim is distinct from antes.vigencia_fim then mudou := array_append(mudou, 'fim da vigência'); end if;
      if novo.prorrogavel is distinct from antes.prorrogavel then mudou := array_append(mudou, 'prorrogável'); end if;
      if novo.prazo_entrega_dias is distinct from antes.prazo_entrega_dias or novo.prazo_entrega_unidade is distinct from antes.prazo_entrega_unidade
         or novo.prazo_entrega_regra is distinct from antes.prazo_entrega_regra then mudou := array_append(mudou, 'prazo de entrega'); end if;
      if novo.fluxo_entrega is distinct from antes.fluxo_entrega then mudou := array_append(mudou, 'fluxo de entrega'); end if;
      if novo.destino_cidade is distinct from antes.destino_cidade or novo.destino_uf is distinct from antes.destino_uf or novo.destino_cep is distinct from antes.destino_cep then mudou := array_append(mudou, 'destino'); end if;
      if novo.limite_adesao_pct is distinct from antes.limite_adesao_pct or novo.limite_adesoes_total_x is distinct from antes.limite_adesoes_total_x then mudou := array_append(mudou, 'limites de adesão'); end if;
      if novo.situacao is distinct from antes.situacao then mudou := array_append(mudou, 'situação'); end if;
      if novo.responsavel_nome is distinct from antes.responsavel_nome then mudou := array_append(mudou, 'responsável'); end if;
      if novo.observacao is distinct from antes.observacao then mudou := array_append(mudou, 'observação'); end if;
      if valor_mudou then mudou := array_append(mudou, 'valor global'); end if;
      if array_length(mudou, 1) is null then
        return jsonb_build_object('ok', true, 'id', antes.id, 'atualizado_em', antes.atualizado_em, 'sem_mudanca', true);
      end if;
    end if;

    entrada := jsonb_build_object('em', agora, 'por', autor, 'acao', case when inserindo then 'criado' else 'editado' end)
      || case when inserindo then '{}'::jsonb else jsonb_build_object('campos', to_jsonb(mudou)) end
      || case when not inserindo and novo.situacao is distinct from antes.situacao then jsonb_build_object('situacao_de', antes.situacao, 'situacao_para', novo.situacao) else '{}'::jsonb end;
    novo.historico := coalesce(novo.historico, '[]'::jsonb) || jsonb_build_array(entrada);
    novo.atualizado_em := agora;
    novo.atualizado_por_nome := autor;

    if inserindo then
      novo.criado_por := u.email; novo.criado_por_nome := autor;
      insert into public.licitacao_instrumentos select novo.*;
    else
      update public.licitacao_instrumentos t set
        tipo = novo.tipo, numero = novo.numero, orgao_gerenciador = novo.orgao_gerenciador, esfera = novo.esfera, aceita_adesao = novo.aceita_adesao, empresa = novo.empresa,
        data_assinatura = novo.data_assinatura, vigencia_inicio = novo.vigencia_inicio, vigencia_fim = novo.vigencia_fim, prorrogavel = novo.prorrogavel,
        prazo_entrega_dias = novo.prazo_entrega_dias, prazo_entrega_unidade = novo.prazo_entrega_unidade, prazo_entrega_regra = novo.prazo_entrega_regra,
        fluxo_entrega = novo.fluxo_entrega, destino_cidade = novo.destino_cidade, destino_uf = novo.destino_uf, destino_cep = novo.destino_cep,
        limite_adesao_pct = novo.limite_adesao_pct, limite_adesoes_total_x = novo.limite_adesoes_total_x, situacao = novo.situacao,
        responsavel_nome = novo.responsavel_nome, observacao = novo.observacao, historico = novo.historico, atualizado_em = novo.atualizado_em, atualizado_por_nome = novo.atualizado_por_nome
       where t.id = antes.id;
    end if;
    if d ? 'valor_global' and ve_valores and (inserindo or valor_mudou) then
      insert into public.licitacao_instrumentos_valores (instrumento_id, valor_global, atualizado_em) values (novo.id, valor_novo, agora)
        on conflict (instrumento_id) do update set valor_global = excluded.valor_global, atualizado_em = excluded.atualizado_em;
    end if;
    return jsonb_build_object('ok', true, 'id', novo.id, 'atualizado_em', agora);
  exception
    when unique_violation then return jsonb_build_object('ok', false, 'codigo', 'LI020', 'erro', 'Já existe uma ata ou contrato com este número nesta licitação.');
    when invalid_text_representation or invalid_datetime_format or datetime_field_overflow or numeric_value_out_of_range then
      return jsonb_build_object('ok', false, 'codigo', 'LI021', 'erro', 'Algum campo veio num formato que não entendi (data, número ou tipo). Confira e tente de novo.');
    when check_violation then return jsonb_build_object('ok', false, 'codigo', 'LI022', 'erro', 'Algum valor está fora do que o cadastro aceita (esfera, prazo, limite ou situação). Confira e tente de novo.');
  end;
end
$f$;
revoke all on function public.licitacao_instrumento_gravar(uuid, jsonb, timestamptz) from public, anon;
grant execute on function public.licitacao_instrumento_gravar(uuid, jsonb, timestamptz) to authenticated;

-- (b) a leitura da página da ata traz os aditivos (com as linhas dos de quantidade); o resto da função é o da L3b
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
        from public.licitacao_instrumento_aditivos ad where ad.instrumento_id = p_id), '[]'::jsonb)
  )
$f$;
revoke all on function public.licitacao_instrumento_detalhe(uuid) from public, anon;
grant execute on function public.licitacao_instrumento_detalhe(uuid) to authenticated;
