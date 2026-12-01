-- Licitações L4c (01/12/2026, PLANO_LICITACOES_CONTRATOS.md): a aba DOCUMENTOS da ata ou do contrato (PDF assinado, nota de empenho, termo aditivo, garantia, ofício, comprovante de entrega...) e, no mesmo
-- trabalho, o PDF e o XML das notas fiscais da L4b passam para a tabela que só quem vê valores lê.
--
-- Decisões do usuário (01/12/2026): (1) o documento tem TIPO, de uma lista fixa de sete (ata ou contrato assinado, nota de empenho, termo aditivo, garantia contratual, ofício ou autorização,
-- comprovante de entrega ou recebimento e outro); (2) pode apontar, de forma opcional, para UM registro da própria ata: um empenho, uma entrega, um aditivo ou uma nota; (3) quem tem a aba Licitações
-- mas não a caixa "Ver valores" NÃO vê os documentos que mostram valores em reais (os quatro primeiros tipos sempre; "ofício", "comprovante" e "outro" quando quem anexa marca a caixa "mostra valores")
-- nem o PDF e o XML das notas: o banco não os entrega e a tela diz só "N documentos ocultos". Na data da decisão isso alcançava 1 das 14 pessoas com a aba.
-- Padrões do módulo mantidos: nada se apaga (o documento errado se cancela, com motivo de 5 letras ou mais); só as funções gravam; tudo ou nada; histórico na linha e na ata SEM número de dinheiro e,
-- nos documentos que mostram valores, SEM o título (a ata diz só "um documento (Ata ou contrato assinado)"); um arquivo por documento, no bucket PRIVADO (a pasta `licitacoes` já era privada desde a B4:
-- sem pasta nova nem cópia de arquivo antigo). O tipo e o tamanho do arquivo (PDF, imagem, Word ou Excel, até 20 MB) a tela confere; o banco confere que o caminho é da pasta DESTA ata.
-- Suposições minhas, a confirmar com a gerente: pode haver mais de um documento do tipo "ata ou contrato assinado" (o segundo só avisa: o substituto entra e o antigo se cancela); documento de ata
-- encerrada pode ser anexado; quem tem a aba cancela qualquer documento que vê (não só o que anexou); quem não vê valores só anexa ofício, comprovante e "outro" sem a marca "mostra valores".
--
-- O que muda no banco:
--  1) `licitacao_notas_valores` ganha pdf_arquivo, pdf_nome, xml_arquivo e xml_nome (saem de `licitacao_notas`, que todo o setor lê): o PDF e o XML da nota trazem o valor, então seguem a regra do
--     dinheiro. As duas tabelas estavam vazias; se alguma nota já tivesse arquivo, ele iria junto.
--  2) `licitacao_instrumento_documentos` (o documento: tipo, título, observação, "mostra valores", a ligação opcional, o arquivo no bucket privado, situação, histórico). Política de leitura que esconde
--     de quem não vê valores a linha marcada "mostra valores". Os quatro tipos que sempre trazem valor não podem ser desmarcados (check). Só as funções gravam.
--  3) Funções: `licitacao_documento_gravar` (anexar e editar: tipo, título, observação, marca, ligação; o arquivo não se troca: anexa-se o novo e cancela-se o antigo), `licitacao_documento_cancelar`
--     (motivo de 5 letras ou mais), `licitacao_documentos_ocultos` (só o NÚMERO de documentos que a pessoa não vê) e `licitacao_documento_tipo_rotulo` (interna). Códigos LD000 a LD051.
--  4) `licitacao_nota_gravar` passa a gravar o PDF e o XML na tabela de valores e a recusar (LN031) quem não vê valores e tenta mexer neles; o resto da função é o da L4b.
--  5) `licitacao_instrumento_detalhe` traz os documentos (o que a pessoa pode ver), `documentos_ocultos` e, nas notas, o PDF e o XML só para quem vê valores; o resto é o da L4b.
-- Reverter: licitacoes_instrumentos_l4c_reverter.sql (só antes de haver documento). Teste (tudo desfeito): licitacoes_instrumentos_l4c_teste.sql.
set local lock_timeout = '3s';

-- 1) o PDF e o XML da nota vão para a tabela do dinheiro ------------------------------------------------------------------------------------------------------------------------------------------
alter table public.licitacao_notas_valores
  add column if not exists pdf_arquivo text,
  add column if not exists pdf_nome text check (pdf_nome is null or length(pdf_nome) <= 200),
  add column if not exists xml_arquivo text,
  add column if not exists xml_nome text check (xml_nome is null or length(xml_nome) <= 200);
-- (se alguma nota já tivesse arquivo, ele vai junto: nada se perde)
insert into public.licitacao_notas_valores (nota_id, pdf_arquivo, pdf_nome, xml_arquivo, xml_nome)
  select n.id, n.pdf_arquivo, n.pdf_nome, n.xml_arquivo, n.xml_nome from public.licitacao_notas n where n.pdf_arquivo is not null or n.xml_arquivo is not null
  on conflict (nota_id) do update set pdf_arquivo = excluded.pdf_arquivo, pdf_nome = excluded.pdf_nome, xml_arquivo = excluded.xml_arquivo, xml_nome = excluded.xml_nome;
alter table public.licitacao_notas drop column if exists pdf_arquivo, drop column if exists pdf_nome, drop column if exists xml_arquivo, drop column if exists xml_nome;
comment on table public.licitacao_notas_valores is 'O que mostra o dinheiro da nota: valor da nota, valor recebido e o PDF e o XML (que trazem o valor). Só lê quem tem a aba Licitações E "Ver valores".';

-- 2) os documentos -----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
create table if not exists public.licitacao_instrumento_documentos (
  id uuid primary key default gen_random_uuid(),
  instrumento_id uuid not null references public.licitacao_instrumentos(id) on delete restrict,
  tipo text not null check (tipo in ('ata_contrato', 'nota_empenho', 'termo_aditivo', 'garantia', 'oficio', 'comprovante_entrega', 'outro')),
  titulo text not null check (length(btrim(titulo)) between 1 and 120),
  observacao text check (observacao is null or length(observacao) <= 2000),
  mostra_valores boolean not null default true,                                                -- "mostra valores em reais": escondido de quem não vê valores; o padrão é esconder
  empenho_id uuid references public.licitacao_empenhos(id) on delete restrict,                 -- a ligação opcional: no máximo UM destes quatro, sempre da mesma ata
  entrega_id uuid references public.licitacao_entregas(id) on delete restrict,
  aditivo_id uuid references public.licitacao_instrumento_aditivos(id) on delete restrict,
  nota_id uuid references public.licitacao_notas(id) on delete restrict,
  arquivo text not null,                                                                       -- "privado:licitacoes/<licitacao>/instrumentos/<ata>/documentos/<nome>"
  arquivo_nome text not null check (length(arquivo_nome) between 1 and 200),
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
  check (num_nonnulls(empenho_id, entrega_id, aditivo_id, nota_id) <= 1),
  check (situacao <> 'cancelado' or (motivo_cancelamento is not null and cancelado_em is not null)),
  check (tipo not in ('ata_contrato', 'nota_empenho', 'termo_aditivo', 'garantia') or mostra_valores)
);
create index if not exists licitacao_instrumento_documentos_instr_idx on public.licitacao_instrumento_documentos (instrumento_id);
comment on table public.licitacao_instrumento_documentos is 'Documentos da ata ou do contrato (L4c). Só as funções licitacao_documento_gravar e licitacao_documento_cancelar gravam; quem não vê valores não lê a linha marcada mostra_valores.';

alter table public.licitacao_instrumento_documentos enable row level security;
drop policy if exists etapa17_le on public.licitacao_instrumento_documentos;
create policy etapa17_le on public.licitacao_instrumento_documentos for select to authenticated
  using (((select public.tem_alguma_aba(array['licitacoes'])) and (not mostra_valores or (select public.pode_ver_valores()))));
-- o Supabase dá escrita por padrão: aqui só as funções gravam
revoke all on public.licitacao_instrumento_documentos from anon, public;
revoke insert, update, delete, truncate, references, trigger on public.licitacao_instrumento_documentos from authenticated;

-- as colunas de pessoa (criado_por, criado_por_nome, atualizado_por_nome, cancelado_por_nome) ganham o ID ao lado e o gatilho que acompanha o renome (PLANO_USUARIOS_POR_ID)
select public.pessoa_aplicar_lote(array['licitacao_instrumento_documentos']);

-- 3) o nome do tipo, para as frases do histórico (interna: só as funções do banco a chamam) ----------------------------------------------------------------------------------------------------------
create or replace function public.licitacao_documento_tipo_rotulo(p text) returns text language sql immutable set search_path to 'public', 'pg_temp' as $f$
  select case p when 'ata_contrato' then 'Ata ou contrato assinado' when 'nota_empenho' then 'Nota de empenho' when 'termo_aditivo' then 'Termo aditivo'
                when 'garantia' then 'Garantia contratual' when 'oficio' then 'Ofício ou autorização' when 'comprovante_entrega' then 'Comprovante de entrega ou recebimento'
                when 'outro' then 'Outro' else coalesce(p, '?') end
$f$;
revoke all on function public.licitacao_documento_tipo_rotulo(text) from public, anon, authenticated;

-- 4) anexar e editar um documento ---------------------------------------------------------------------------------------------------------------------------------------------------------------------
-- p_dados ao ANEXAR: {instrumento_id, tipo, titulo, observacao, mostra_valores, ligacao_tipo ('empenho', 'entrega', 'aditivo', 'nota' ou vazio), ligacao_id, arquivo ("privado:..." já enviado ao
-- bucket) e arquivo_nome}. Ao EDITAR (p_id) só se mexe no que vier na chave (tipo, titulo, observacao, mostra_valores, ligacao_tipo e ligacao_id juntos); o ARQUIVO nunca muda: anexa-se o novo e
-- cancela-se o antigo. Quem não vê valores não anexa nem altera documento que mostra valores (LD031) e o documento escondido "não existe" para ele (LD002).
-- Devolve `avisos` (outro documento ativo do tipo "ata ou contrato assinado"): avisam e não impedem.
create or replace function public.licitacao_documento_gravar(p_id uuid, p_dados jsonb, p_atualizado_em timestamptz default null)
returns jsonb language plpgsql security definer set search_path to 'public', 'pg_temp' as $f$
declare
  a jsonb := public.licitacao_contrato_ator();
  d jsonb := coalesce(p_dados, '{}'::jsonb);
  v_inserindo boolean := (p_id is null);
  v_ve boolean;
  v_instr uuid;
  v_ins public.licitacao_instrumentos%rowtype;
  v_antes public.licitacao_instrumento_documentos%rowtype; v_novo public.licitacao_instrumento_documentos%rowtype;
  v_agora timestamptz := now();
  v_autor text; v_mudou text[] := '{}'; v_avisos jsonb := '[]'::jsonb; v_texto text; v_pref text; v_ar text; v_nome text; v_rot text; v_outras int;
  v_lig_tipo text; v_lig_id uuid; v_lig_rot text;
  v_emp public.licitacao_empenhos%rowtype; v_ent record; v_adi public.licitacao_instrumento_aditivos%rowtype; v_nota public.licitacao_notas%rowtype;
begin
  if a is null then return jsonb_build_object('ok', false, 'codigo', 'LD000', 'erro', 'Você não tem acesso às Licitações para anexar documentos.'); end if;
  v_autor := a->>'autor'; v_ve := coalesce((a->>'ve_valores')::boolean, false);
  begin
    if v_inserindo then
      v_instr := nullif(btrim(d->>'instrumento_id'), '')::uuid;
    else
      select x.instrumento_id into v_instr from public.licitacao_instrumento_documentos x where x.id = p_id;
    end if;
    -- a ata é o que se trava (a mesma ordem das outras funções da ata: primeiro a ata, depois o que está dentro dela)
    select * into v_ins from public.licitacao_instrumentos where id = v_instr for update;
    if v_ins.id is null then
      if v_inserindo then raise exception '%', 'LD001|Não achei esta ata ou contrato (talvez a lista esteja antiga). Releia e faça de novo.'; end if;
      raise exception '%', 'LD002|Não achei este documento (talvez a lista esteja antiga). Releia e faça de novo.';
    end if;
    v_pref := 'privado:licitacoes/' || v_ins.licitacao_id || '/instrumentos/' || v_ins.id || '/documentos/';

    if v_inserindo then
      v_novo.id := gen_random_uuid(); v_novo.instrumento_id := v_ins.id; v_novo.situacao := 'ativo';
    else
      select * into v_antes from public.licitacao_instrumento_documentos where id = p_id for update;
      -- o documento que o banco esconde de quem não vê valores "não existe" para essa pessoa
      if v_antes.id is null or (v_antes.mostra_valores and not v_ve) then raise exception '%', 'LD002|Não achei este documento (talvez a lista esteja antiga). Releia e faça de novo.'; end if;
      if v_antes.situacao = 'cancelado' then raise exception '%', 'LD004|Este documento está cancelado e não se edita.'; end if;
      if p_atualizado_em is not null and v_antes.atualizado_em <> p_atualizado_em then
        raise exception '%', 'LD003|Outra pessoa mexeu neste documento depois que você abriu. Releia e faça de novo.';
      end if;
      v_novo := v_antes;
    end if;

    -- o que veio na chave vale; o resto fica como estava (no documento novo, vazio)
    if v_inserindo or d ? 'tipo' then v_novo.tipo := lower(btrim(coalesce(d->>'tipo', ''))); end if;
    if v_novo.tipo is null or v_novo.tipo not in ('ata_contrato', 'nota_empenho', 'termo_aditivo', 'garantia', 'oficio', 'comprovante_entrega', 'outro') then
      raise exception '%', 'LD012|Escolha o tipo do documento.';
    end if;
    if v_inserindo or d ? 'titulo' then v_novo.titulo := btrim(coalesce(d->>'titulo', '')); end if;
    if v_inserindo or d ? 'observacao' then v_novo.observacao := nullif(btrim(d->>'observacao'), ''); end if;
    -- se a tela não disser, o documento é escondido (o erro para o lado seguro)
    if v_inserindo or d ? 'mostra_valores' then v_novo.mostra_valores := coalesce((d->>'mostra_valores')::boolean, true); end if;
    if v_novo.tipo in ('ata_contrato', 'nota_empenho', 'termo_aditivo', 'garantia') then v_novo.mostra_valores := true; end if;
    if v_novo.mostra_valores and not v_ve then
      raise exception '%', 'LD031|Este documento mostra valores em reais: só quem tem a caixa "Ver valores" o anexa ou o altera.';
    end if;
    if v_novo.titulo is null or v_novo.titulo = '' then raise exception '%', 'LD010|Dê um título ao documento.'; end if;
    if length(v_novo.titulo) > 120 then raise exception '%', 'LD011|O título do documento aceita até 120 letras.'; end if;
    if length(coalesce(v_novo.observacao, '')) > 2000 then raise exception '%', 'LD013|A observação aceita até 2.000 letras.'; end if;

    -- o arquivo: só vale na pasta DESTA ata (o banco não confia no caminho que a tela mandou) e nunca se troca
    if v_inserindo then
      v_ar := nullif(btrim(d->>'arquivo'), '');
      if v_ar is null then raise exception '%', 'LD024|Anexe o arquivo do documento.'; end if;
      if not public.licitacao_nota_arquivo_ok(v_ar, v_pref) then raise exception '%', 'LD023|O arquivo não está na pasta desta ata ou contrato. Envie o arquivo de novo.'; end if;
      v_nome := coalesce(nullif(btrim(d->>'arquivo_nome'), ''), regexp_replace(substr(v_ar, length(v_pref) + 1), '^[0-9]+_', ''));
      if length(v_nome) > 200 then raise exception '%', 'LD014|O nome do arquivo aceita até 200 letras.'; end if;
      v_novo.arquivo := v_ar; v_novo.arquivo_nome := v_nome;
    elsif d ? 'arquivo' or d ? 'arquivo_nome' then
      raise exception '%', 'LD026|O arquivo de um documento não se troca: anexe o novo e cancele este.';
    end if;

    -- a ligação opcional: UM registro da MESMA ata (empenho, entrega, aditivo ou nota); tirar a ligação é mandar os dois vazios
    if v_inserindo or d ? 'ligacao_tipo' or d ? 'ligacao_id' then
      v_lig_tipo := nullif(lower(btrim(coalesce(d->>'ligacao_tipo', ''))), '');
      v_lig_id := nullif(btrim(coalesce(d->>'ligacao_id', '')), '')::uuid;
      if (v_lig_tipo is null) <> (v_lig_id is null) or (v_lig_tipo is not null and v_lig_tipo not in ('empenho', 'entrega', 'aditivo', 'nota')) then
        raise exception '%', 'LD020|Escolha o registro a que o documento se liga (empenho, entrega, aditivo ou nota), ou deixe sem ligação.';
      end if;
      v_novo.empenho_id := null; v_novo.entrega_id := null; v_novo.aditivo_id := null; v_novo.nota_id := null;
      if v_lig_tipo = 'empenho' then
        select * into v_emp from public.licitacao_empenhos where id = v_lig_id and instrumento_id = v_ins.id;
        if v_emp.id is null then raise exception '%', 'LD021|Escolha um empenho desta ata ou contrato (talvez a lista de empenhos esteja antiga). Releia e faça de novo.'; end if;
        if v_emp.situacao <> 'ativo' and (v_inserindo or v_lig_id is distinct from v_antes.empenho_id) then
          raise exception '%', 'LD022|O empenho ' || v_emp.numero_ne || ' está cancelado: escolha outro ou deixe o documento sem ligação.';
        end if;
        v_novo.empenho_id := v_emp.id; v_lig_rot := 'ao empenho ' || v_emp.numero_ne;
      elsif v_lig_tipo = 'entrega' then
        select g.id as id, g.numero as numero, g.situacao as situacao, e.numero_ne as numero_ne into v_ent
          from public.licitacao_entregas g join public.licitacao_empenhos e on e.id = g.empenho_id where g.id = v_lig_id and e.instrumento_id = v_ins.id;
        if v_ent.id is null then raise exception '%', 'LD021|Escolha uma entrega desta ata ou contrato (talvez a lista de entregas esteja antiga). Releia e faça de novo.'; end if;
        if v_ent.situacao <> 'ativa' and (v_inserindo or v_lig_id is distinct from v_antes.entrega_id) then
          raise exception '%', 'LD022|A entrega ' || v_ent.numero || ' do empenho ' || v_ent.numero_ne || ' está cancelada: escolha outra ou deixe o documento sem ligação.';
        end if;
        v_novo.entrega_id := v_ent.id; v_lig_rot := 'à entrega ' || v_ent.numero || ' do empenho ' || v_ent.numero_ne;
      elsif v_lig_tipo = 'aditivo' then
        select * into v_adi from public.licitacao_instrumento_aditivos where id = v_lig_id and instrumento_id = v_ins.id;
        if v_adi.id is null then raise exception '%', 'LD021|Escolha um aditivo desta ata ou contrato (talvez a lista de aditivos esteja antiga). Releia e faça de novo.'; end if;
        if v_adi.situacao <> 'ativo' and (v_inserindo or v_lig_id is distinct from v_antes.aditivo_id) then
          raise exception '%', 'LD022|O aditivo ' || v_adi.numero || ' está cancelado: escolha outro ou deixe o documento sem ligação.';
        end if;
        v_novo.aditivo_id := v_adi.id; v_lig_rot := 'ao aditivo ' || v_adi.numero;
      elsif v_lig_tipo = 'nota' then
        select * into v_nota from public.licitacao_notas where id = v_lig_id and instrumento_id = v_ins.id;
        if v_nota.id is null then raise exception '%', 'LD021|Escolha uma nota fiscal desta ata ou contrato (talvez a lista de notas esteja antiga). Releia e faça de novo.'; end if;
        if v_nota.situacao <> 'ativa' and (v_inserindo or v_lig_id is distinct from v_antes.nota_id) then
          raise exception '%', 'LD022|A nota ' || v_nota.numero || ' está cancelada: escolha outra ou deixe o documento sem ligação.';
        end if;
        v_novo.nota_id := v_nota.id; v_lig_rot := 'à nota ' || v_nota.numero || coalesce(' (série ' || v_nota.serie || ')', '');
      end if;
    end if;

    -- o aviso: mais de uma ata ou contrato assinado ativo (o substituto entra e o antigo se cancela, com o motivo)
    if v_novo.tipo = 'ata_contrato' and (v_inserindo or v_antes.tipo is distinct from 'ata_contrato') then
      select count(*) into v_outras from public.licitacao_instrumento_documentos x where x.instrumento_id = v_ins.id and x.tipo = 'ata_contrato' and x.situacao = 'ativo' and x.id <> v_novo.id;
      if v_outras > 0 then
        v_avisos := v_avisos || jsonb_build_array(jsonb_build_object('codigo', 'outra_ata_ativa',
          'texto', 'Já existe outro documento ativo do tipo "Ata ou contrato assinado" nesta ata. Se este é o substituto, cancele o antigo (com o motivo). Foi registrado.'));
      end if;
    end if;

    v_rot := public.licitacao_documento_tipo_rotulo(v_novo.tipo);
    if v_inserindo then
      insert into public.licitacao_instrumento_documentos (id, instrumento_id, tipo, titulo, observacao, mostra_valores, empenho_id, entrega_id, aditivo_id, nota_id, arquivo, arquivo_nome, situacao,
                                                           historico, criado_por, criado_por_nome, criado_em, atualizado_por_nome, atualizado_em)
        values (v_novo.id, v_ins.id, v_novo.tipo, v_novo.titulo, v_novo.observacao, v_novo.mostra_valores, v_novo.empenho_id, v_novo.entrega_id, v_novo.aditivo_id, v_novo.nota_id, v_novo.arquivo, v_novo.arquivo_nome,
                'ativo', jsonb_build_array(jsonb_build_object('em', v_agora, 'por', v_autor, 'acao', 'anexado', 'texto', 'anexou o documento' || coalesce(', ligado ' || v_lig_rot, ''))),
                a->>'email', v_autor, v_agora, v_autor, v_agora);
      -- a ata nunca diz o título de um documento que mostra valores (quem lê o histórico pode não ver valores)
      v_texto := 'anexou ' || case when v_novo.mostra_valores then 'um documento (' || v_rot || ')' else 'o documento «' || v_novo.titulo || '» (' || v_rot || ')' end || coalesce(', ligado ' || v_lig_rot, '');
      perform public.licitacao_instrumento_anotar(v_ins.id, jsonb_build_object('em', v_agora, 'por', v_autor, 'acao', 'documento_anexado', 'texto', v_texto));
      return jsonb_build_object('ok', true, 'id', v_novo.id, 'atualizado_em', v_agora, 'avisos', v_avisos);
    end if;

    -- daqui para baixo é a edição: o que mudou, sem número de dinheiro
    if v_novo.tipo is distinct from v_antes.tipo then v_mudou := array_append(v_mudou, 'tipo'); end if;
    if v_novo.titulo is distinct from v_antes.titulo then v_mudou := array_append(v_mudou, 'título'); end if;
    if v_novo.observacao is distinct from v_antes.observacao then v_mudou := array_append(v_mudou, 'observação'); end if;
    if v_novo.mostra_valores is distinct from v_antes.mostra_valores then v_mudou := array_append(v_mudou, 'marca "mostra valores"'); end if;
    if (v_novo.empenho_id, v_novo.entrega_id, v_novo.aditivo_id, v_novo.nota_id) is distinct from (v_antes.empenho_id, v_antes.entrega_id, v_antes.aditivo_id, v_antes.nota_id) then
      v_mudou := array_append(v_mudou, case when v_lig_tipo is null then 'ligação retirada' else 'ligado ' || v_lig_rot end);
    end if;
    if array_length(v_mudou, 1) is null then
      return jsonb_build_object('ok', true, 'id', v_antes.id, 'atualizado_em', v_antes.atualizado_em, 'sem_mudanca', true, 'avisos', '[]'::jsonb);
    end if;
    update public.licitacao_instrumento_documentos t set tipo = v_novo.tipo, titulo = v_novo.titulo, observacao = v_novo.observacao, mostra_valores = v_novo.mostra_valores,
           empenho_id = v_novo.empenho_id, entrega_id = v_novo.entrega_id, aditivo_id = v_novo.aditivo_id, nota_id = v_novo.nota_id,
           historico = coalesce(t.historico, '[]'::jsonb) || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', v_autor, 'acao', 'editado', 'campos', to_jsonb(v_mudou),
                                                                                               'texto', 'editou o documento: ' || array_to_string(v_mudou, ', '))),
           atualizado_em = v_agora, atualizado_por_nome = v_autor
     where t.id = v_antes.id;
    v_texto := 'editou ' || case when v_antes.mostra_valores or v_novo.mostra_valores then 'um documento (' || public.licitacao_documento_tipo_rotulo(v_antes.tipo) || ')'
                                 else 'o documento «' || v_antes.titulo || '» (' || public.licitacao_documento_tipo_rotulo(v_antes.tipo) || ')' end || ': ' || array_to_string(v_mudou, ', ');
    perform public.licitacao_instrumento_anotar(v_ins.id, jsonb_build_object('em', v_agora, 'por', v_autor, 'acao', 'documento_editado', 'texto', v_texto));
    return jsonb_build_object('ok', true, 'id', v_antes.id, 'atualizado_em', v_agora, 'avisos', v_avisos);
  exception
    when raise_exception then
      if position('|' in sqlerrm) <> 6 then raise; end if;
      return jsonb_build_object('ok', false, 'codigo', left(sqlerrm, 5), 'erro', substr(sqlerrm, 7), 'reler', left(sqlerrm, 5) in ('LD001', 'LD002', 'LD003', 'LD004', 'LD021', 'LD022'));
    when invalid_text_representation or invalid_datetime_format or datetime_field_overflow or numeric_value_out_of_range then
      return jsonb_build_object('ok', false, 'codigo', 'LD050', 'erro', 'Algum campo veio num formato que não entendi (código ou marca). Confira e tente de novo.');
    when check_violation then
      return jsonb_build_object('ok', false, 'codigo', 'LD051', 'erro', 'Algum valor está fora do que o cadastro aceita (tipo ou tamanho do texto). Confira e tente de novo.');
  end;
end
$f$;
revoke all on function public.licitacao_documento_gravar(uuid, jsonb, timestamptz) from public, anon;
grant execute on function public.licitacao_documento_gravar(uuid, jsonb, timestamptz) to authenticated;

-- 5) cancelar um documento: nada se apaga (a linha e o arquivo ficam, com o motivo, quem e quando) ----------------------------------------------------------------------------------------------
create or replace function public.licitacao_documento_cancelar(p_id uuid, p_motivo text, p_atualizado_em timestamptz default null)
returns jsonb language plpgsql security definer set search_path to 'public', 'pg_temp' as $f$
declare
  a jsonb := public.licitacao_contrato_ator();
  v_ve boolean; v_instr uuid; v_ins public.licitacao_instrumentos%rowtype; v_antes public.licitacao_instrumento_documentos%rowtype;
  v_agora timestamptz := now(); v_autor text; v_motivo text := btrim(coalesce(p_motivo, '')); v_rot text;
begin
  if a is null then return jsonb_build_object('ok', false, 'codigo', 'LD000', 'erro', 'Você não tem acesso às Licitações para cancelar um documento.'); end if;
  v_autor := a->>'autor'; v_ve := coalesce((a->>'ve_valores')::boolean, false);
  begin
    select x.instrumento_id into v_instr from public.licitacao_instrumento_documentos x where x.id = p_id;
    if v_instr is null then raise exception '%', 'LD002|Não achei este documento (talvez a lista esteja antiga). Releia e faça de novo.'; end if;
    select * into v_ins from public.licitacao_instrumentos where id = v_instr for update;
    select * into v_antes from public.licitacao_instrumento_documentos where id = p_id for update;
    -- o documento escondido de quem não vê valores "não existe" para essa pessoa
    if v_antes.id is null or (v_antes.mostra_valores and not v_ve) then raise exception '%', 'LD002|Não achei este documento (talvez a lista esteja antiga). Releia e faça de novo.'; end if;
    if v_antes.situacao = 'cancelado' then raise exception '%', 'LD041|Este documento já está cancelado.'; end if;
    if p_atualizado_em is not null and v_antes.atualizado_em <> p_atualizado_em then
      raise exception '%', 'LD003|Outra pessoa mexeu neste documento depois que você abriu. Releia e faça de novo.';
    end if;
    if length(v_motivo) < 5 then raise exception '%', 'LD040|Diga o motivo do cancelamento (5 letras ou mais).'; end if;
    v_rot := public.licitacao_documento_tipo_rotulo(v_antes.tipo);
    update public.licitacao_instrumento_documentos t set situacao = 'cancelado', motivo_cancelamento = v_motivo, cancelado_em = v_agora, cancelado_por_nome = v_autor,
           historico = coalesce(t.historico, '[]'::jsonb) || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', v_autor, 'acao', 'cancelado', 'motivo', v_motivo, 'texto', 'cancelou o documento (' || v_motivo || ')')),
           atualizado_em = v_agora, atualizado_por_nome = v_autor
     where t.id = v_antes.id;
    perform public.licitacao_instrumento_anotar(v_ins.id, jsonb_build_object('em', v_agora, 'por', v_autor, 'acao', 'documento_cancelado',
      'texto', 'cancelou ' || case when v_antes.mostra_valores then 'um documento (' || v_rot || ')' else 'o documento «' || v_antes.titulo || '» (' || v_rot || ')' end || ' (' || v_motivo || ')'));
    return jsonb_build_object('ok', true, 'id', v_antes.id, 'atualizado_em', v_agora);
  exception
    when raise_exception then
      if position('|' in sqlerrm) <> 6 then raise; end if;
      return jsonb_build_object('ok', false, 'codigo', left(sqlerrm, 5), 'erro', substr(sqlerrm, 7), 'reler', left(sqlerrm, 5) in ('LD002', 'LD003'));
  end;
end
$f$;
revoke all on function public.licitacao_documento_cancelar(uuid, text, timestamptz) from public, anon;
grant execute on function public.licitacao_documento_cancelar(uuid, text, timestamptz) to authenticated;

-- 6) quantos documentos a pessoa NÃO vê (só o número: a tela diz "N documentos ocultos, só para quem vê valores") -------------------------------------------------------------------------------------
create or replace function public.licitacao_documentos_ocultos(p_instrumento_id uuid)
returns integer language sql stable security definer set search_path to 'public', 'pg_temp' as $f$
  select case when not (select public.tem_alguma_aba(array['licitacoes'])) or (select public.pode_ver_valores()) then 0
              else (select count(*)::int from public.licitacao_instrumento_documentos d where d.instrumento_id = p_instrumento_id and d.mostra_valores and d.situacao = 'ativo') end
$f$;
revoke all on function public.licitacao_documentos_ocultos(uuid) from public, anon;
grant execute on function public.licitacao_documentos_ocultos(uuid) to authenticated;

-- 7) a nota fiscal: o PDF e o XML moram na tabela do dinheiro (o resto da função é o da L4b) -------------------------------------------------------------------------------------------------------------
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
  v_pdf text; v_pdf_nome text; v_xml text; v_xml_nome text; v_pdf_antes text; v_pdf_nome_antes text; v_xml_antes text; v_xml_nome_antes text; v_arq_mudou boolean := false;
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
    -- o PDF e o XML da nota mostram o valor: moram na tabela-irmã do dinheiro e só quem vê valores os anexa, troca ou retira (L4c, 01/12/2026)
    if (d ? 'pdf_arquivo' or d ? 'pdf_nome' or d ? 'xml_arquivo' or d ? 'xml_nome') and not v_ve then
      raise exception '%', 'LN031|O PDF e o XML da nota mostram o valor: só quem tem a caixa "Ver valores" os anexa, troca ou retira.';
    end if;
    if v_ve then
      select v.pdf_arquivo, v.pdf_nome, v.xml_arquivo, v.xml_nome into v_pdf_antes, v_pdf_nome_antes, v_xml_antes, v_xml_nome_antes
        from public.licitacao_notas_valores v where v.nota_id = coalesce(p_id, v_novo.id);
      v_pdf := v_pdf_antes; v_pdf_nome := v_pdf_nome_antes; v_xml := v_xml_antes; v_xml_nome := v_xml_nome_antes;
      if d ? 'pdf_arquivo' then
        v_ar := nullif(btrim(d->>'pdf_arquivo'), '');
        if v_ar is null then
          v_pdf := null; v_pdf_nome := null;
        else
          if not public.licitacao_nota_arquivo_ok(v_ar, v_pref) then raise exception '%', 'LN024|O PDF não está na pasta desta ata ou contrato. Envie o arquivo de novo.'; end if;
          v_pdf := v_ar;
          v_pdf_nome := coalesce(nullif(btrim(d->>'pdf_nome'), ''), regexp_replace(substr(v_ar, length(v_pref) + 1), '^[0-9]+_(pdf|xml)_', ''));
        end if;
      end if;
      if d ? 'xml_arquivo' then
        v_ar := nullif(btrim(d->>'xml_arquivo'), '');
        if v_ar is null then
          v_xml := null; v_xml_nome := null;
        else
          if not public.licitacao_nota_arquivo_ok(v_ar, v_pref) then raise exception '%', 'LN024|O XML não está na pasta desta ata ou contrato. Envie o arquivo de novo.'; end if;
          v_xml := v_ar;
          v_xml_nome := coalesce(nullif(btrim(d->>'xml_nome'), ''), regexp_replace(substr(v_ar, length(v_pref) + 1), '^[0-9]+_(pdf|xml)_', ''));
        end if;
      end if;
      v_arq_mudou := (v_pdf, v_pdf_nome, v_xml, v_xml_nome) is distinct from (v_pdf_antes, v_pdf_nome_antes, v_xml_antes, v_xml_nome_antes);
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
    if length(coalesce(v_pdf_nome, '')) > 200 or length(coalesce(v_xml_nome, '')) > 200 then raise exception '%', 'LN028|O nome do arquivo aceita até 200 letras.'; end if;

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
                                          situacao, historico, criado_por, criado_por_nome, criado_em, atualizado_por_nome, atualizado_em)
        values (v_novo.id, v_ins.id, v_emp.id, v_novo.entrega_id, v_novo.empresa, v_novo.numero, v_novo.serie, v_novo.data_emissao, v_novo.pagamento_previsto_em, v_novo.pago_em, v_novo.observacao,
                'ativa',
                jsonb_build_array(jsonb_build_object('em', v_agora, 'por', v_autor, 'acao', 'criada', 'texto', v_texto)), a->>'email', v_autor, v_agora, v_autor, v_agora);
      if v_ve and (v_tot_novo is not null or v_pago_novo is not null or v_pdf is not null or v_xml is not null) then
        insert into public.licitacao_notas_valores (nota_id, valor_total, valor_pago, pdf_arquivo, pdf_nome, xml_arquivo, xml_nome, atualizado_em)
          values (v_novo.id, v_tot_novo, v_pago_novo, v_pdf, v_pdf_nome, v_xml, v_xml_nome, v_agora);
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
    if v_pdf is distinct from v_pdf_antes then v_mudou := array_append(v_mudou, case when v_pdf is null then 'PDF retirado' else 'PDF' end); end if;
    if v_xml is distinct from v_xml_antes then v_mudou := array_append(v_mudou, case when v_xml is null then 'XML retirado' else 'XML' end); end if;
    if array_length(v_mudou, 1) is null then
      return jsonb_build_object('ok', true, 'id', v_antes.id, 'atualizado_em', v_antes.atualizado_em, 'sem_mudanca', true, 'avisos', '[]'::jsonb);
    end if;
    v_texto := 'editou a nota ' || v_antes.numero || coalesce(' (série ' || v_antes.serie || ')', '') || ': ' || array_to_string(v_mudou, ', ');
    update public.licitacao_notas t set entrega_id = v_novo.entrega_id, empresa = v_novo.empresa, numero = v_novo.numero, serie = v_novo.serie, data_emissao = v_novo.data_emissao,
           pagamento_previsto_em = v_novo.pagamento_previsto_em, pago_em = v_novo.pago_em, observacao = v_novo.observacao,
           historico = coalesce(t.historico, '[]'::jsonb) || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', v_autor, 'acao', 'editada', 'campos', to_jsonb(v_mudou), 'texto', v_texto)),
           atualizado_em = v_agora, atualizado_por_nome = v_autor
     where t.id = v_antes.id;
    if v_ve and (v_tot_mudou or v_pago_mudou or v_arq_mudou) then
      insert into public.licitacao_notas_valores (nota_id, valor_total, valor_pago, pdf_arquivo, pdf_nome, xml_arquivo, xml_nome, atualizado_em)
        values (v_antes.id, v_tot_novo, v_pago_novo, v_pdf, v_pdf_nome, v_xml, v_xml_nome, v_agora)
        on conflict (nota_id) do update set valor_total = excluded.valor_total, valor_pago = excluded.valor_pago, pdf_arquivo = excluded.pdf_arquivo, pdf_nome = excluded.pdf_nome,
                                            xml_arquivo = excluded.xml_arquivo, xml_nome = excluded.xml_nome, atualizado_em = excluded.atualizado_em;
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

-- 8) a leitura da página da ata traz os documentos e, nas notas, o PDF e o XML só para quem vê valores (o resto da função é o da L4b) -----------------------------------------------------------------------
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
                                            then coalesce((select jsonb_build_object('valor_total', nv.valor_total, 'valor_pago', nv.valor_pago,
                                                                                 'pdf_arquivo', nv.pdf_arquivo, 'pdf_nome', nv.pdf_nome, 'xml_arquivo', nv.xml_arquivo, 'xml_nome', nv.xml_nome) from public.licitacao_notas_valores nv where nv.nota_id = nt.id), '{}'::jsonb)
                                            else '{}'::jsonb end
                       order by nt.data_emissao desc, nt.criado_em desc, nt.id)
        from public.licitacao_notas nt where nt.instrumento_id = p_id), '[]'::jsonb),
    -- os documentos que a pessoa pode ver (a política de leitura esconde de quem não vê valores os que mostram valores) e quantos ela não vê
    'documentos', coalesce((
      select jsonb_agg(to_jsonb(dc) order by dc.criado_em desc, dc.id) from public.licitacao_instrumento_documentos dc where dc.instrumento_id = p_id), '[]'::jsonb),
    'documentos_ocultos', (select public.licitacao_documentos_ocultos(p_id))
  )
$f$;
revoke all on function public.licitacao_instrumento_detalhe(uuid) from public, anon;
grant execute on function public.licitacao_instrumento_detalhe(uuid) to authenticated;
