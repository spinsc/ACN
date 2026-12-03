-- Telecom que separa e instala, OP MISTA (pedido do usuário em 03/12/2026): a venda que junta adaptação e rádio na mesma OP, em adaptação na matriz ou externa, é uma OP só com DUAS partes depois do PCP:
--   • fase 'kit' (a separação): o Almoxarifado separa as linhas de adaptação, o Telecom as de rádio; o kit só fecha quando os dois terminam (a OP segue para "Kit OK - Aguardando PCP");
--   • fase 'instalacao' (a produção): a Adaptação instala a parte dela, o Telecom a dele; a OP só vai para o CQ quando os dois terminam.
-- Coluna nova e opcional, vazia em toda OP existente (nenhuma linha muda). Formato: { "kit": { "Almoxarifado": { concluida_em, por, seriais }, "Telecom": { ... } }, "instalacao": { "Adaptação": { concluida_em, por }, "Telecom": { ... } } }.
alter table public.oples add column if not exists partes_adaptacao jsonb;

comment on column public.oples.partes_adaptacao is
  'OP mista em adaptação (adaptação + rádio, Telecom, 03/12/2026): a parte de cada setor, por fase (kit e instalacao) e por nome do setor. Vazio = OP que não é mista ou que ainda não teve nenhuma parte concluída.';

-- Grava (ou tira) a parte de UM setor numa fase sem pisar na do outro. Por que no banco: os dois setores podem concluir ao mesmo tempo; ler o JSON, mudar no navegador e gravar de volta perderia a parte de quem
-- gravou primeiro. Aqui a gravação é uma só, com a linha da OP travada, e devolve o JSON inteiro: é essa leitura ("o outro setor já terminou?") que decide quem fecha a fase. p_parte nulo = o setor refaz a parte dele.
-- Só mexe em OP que ainda está na fase: 'kit' em "Aguardando Almox"; 'instalacao' em "Aguardando Inicio Producao" ou "Em Producao". Executa quem entrou (authenticated); a chave pública (anon) não.
create or replace function public.oples_gravar_parte_adaptacao(p_id uuid, p_fase text, p_setor text, p_parte jsonb)
returns jsonb
language plpgsql
set search_path = public
as $$
declare
  v_status text;
  v_partes jsonb;
  v_fase jsonb;
begin
  if p_fase not in ('kit', 'instalacao') then
    raise exception 'Fase inválida para a parte da OP mista: %', p_fase;
  end if;
  if p_fase = 'kit' and p_setor not in ('Almoxarifado', 'Telecom') then
    raise exception 'Setor inválido para a separação da OP mista: %', p_setor;
  end if;
  if p_fase = 'instalacao' and p_setor not in ('Adaptação', 'Telecom') then
    raise exception 'Setor inválido para a instalação da OP mista: %', p_setor;
  end if;
  select status_geral into v_status from public.oples where id = p_id for update;
  if not found then
    raise exception 'OP não encontrada';
  end if;
  if p_fase = 'kit' and v_status <> 'Aguardando Almox' then
    raise exception 'A OP não está mais na separação (status atual: %)', v_status;
  end if;
  if p_fase = 'instalacao' and v_status not in ('Aguardando Inicio Producao', 'Em Producao') then
    raise exception 'A OP não está mais na instalação (status atual: %)', v_status;
  end if;
  select coalesce(partes_adaptacao, '{}'::jsonb) into v_partes from public.oples where id = p_id;
  v_fase := coalesce(v_partes -> p_fase, '{}'::jsonb);
  if p_parte is null then
    v_fase := v_fase - p_setor;
  else
    v_fase := v_fase || jsonb_build_object(p_setor, p_parte);
  end if;
  v_partes := case when v_fase = '{}'::jsonb then v_partes - p_fase else v_partes || jsonb_build_object(p_fase, v_fase) end;
  update public.oples set partes_adaptacao = nullif(v_partes, '{}'::jsonb) where id = p_id;
  return v_partes;
end;
$$;

revoke all on function public.oples_gravar_parte_adaptacao(uuid, text, text, jsonb) from public, anon;
grant execute on function public.oples_gravar_parte_adaptacao(uuid, text, text, jsonb) to authenticated, service_role;

comment on function public.oples_gravar_parte_adaptacao(uuid, text, text, jsonb) is
  'OP mista (Telecom, 03/12/2026): grava a parte de um setor numa fase (kit ou instalacao) em oples.partes_adaptacao (ou a tira, com p_parte nulo) sem pisar na parte do outro; devolve o JSON inteiro.';

-- Para desfazer (a coluna e a função são novas e só a OP mista as usa):
--   drop function if exists public.oples_gravar_parte_adaptacao(uuid, text, text, jsonb);
--   alter table public.oples drop column if exists partes_adaptacao;
