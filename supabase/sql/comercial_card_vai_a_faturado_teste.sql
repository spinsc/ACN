-- Ensaio do card que vai sozinho a "Faturado" (comercial_card_vai_a_faturado.sql): cria cards e OPs ZZT de mentira, confere e desfaz TUDO
-- (termina com erro de propósito, com o relatório na mensagem). Rodar com o gatilho já aplicado, ou junto do SQL dele numa só execução.
do $t$
declare
  e_ganho uuid; e_fat uuid; e_env uuid; lic uuid; rel text := ''; total int := 0; falhas int := 0;
  c1 uuid; c2 uuid; c3 uuid; c4 uuid; c5 uuid; c6 uuid; c7 uuid;
  a uuid; b uuid; d uuid;
  h int;
begin
  select id into strict e_ganho from public.crm_estagios_funil where funil = 'venda_direta' and tipo = 'ganho' order by ordem limit 1;
  select id into strict e_fat from public.crm_estagios_funil where funil = 'venda_direta' and tipo = 'faturado' order by ordem limit 1;
  select id into strict e_env from public.crm_estagios_funil where funil = 'venda_direta' and tipo = 'enviado' order by ordem limit 1;
  select l.id into lic from public.licitacoes l
   where not exists (select 1 from public.oples o where o.licitacao_id = l.id)
     and not exists (select 1 from public.crm_oportunidades c where c.licitacao_processo_id = l.id) limit 1;

  insert into public.crm_oportunidades (titulo, funil, estagio_id) values ('ZZT card 1', 'venda_direta', e_ganho) returning id into c1;
  insert into public.crm_oportunidades (titulo, funil, estagio_id) values ('ZZT card 2', 'venda_direta', e_ganho) returning id into c2;
  insert into public.crm_oportunidades (titulo, funil, estagio_id) values ('ZZT card 3', 'venda_direta', e_env) returning id into c3;
  insert into public.crm_oportunidades (titulo, funil, estagio_id) values ('ZZT card 4', 'venda_direta', e_ganho) returning id into c4;
  insert into public.crm_oportunidades (titulo, funil, estagio_id) values ('ZZT card 5', 'venda_direta', e_ganho) returning id into c5;
  insert into public.crm_oportunidades (titulo, funil, estagio_id, licitacao_processo_id) values ('ZZT card 6', 'venda_direta', e_ganho, lic) returning id into c6;
  insert into public.crm_oportunidades (titulo, funil, estagio_id) values ('ZZT card 7', 'venda_direta', e_ganho) returning id into c7;

  -- 1) duas OPs: a primeira entregue não move; a segunda move, com uma linha de histórico
  insert into public.oples (opl, status_geral, crm_oportunidade_id) values ('ZZT9301.2612', 'Faturado e Disponivel para Entrega', c1) returning id into a;
  insert into public.oples (opl, status_geral, crm_oportunidade_id) values ('ZZT9302.2612', 'Faturado e Disponivel para Entrega', c1) returning id into b;
  update public.oples set status_geral = 'Faturado' where id = a;
  total := total + 1; if (select estagio_id from public.crm_oportunidades where id = c1) <> e_ganho then falhas := falhas + 1; rel := rel || ' [1a moveu cedo]'; end if;
  select count(*) into h from public.crm_historico where oportunidade_id = c1;
  update public.oples set status_geral = 'Faturado' where id = b;
  total := total + 1; if (select estagio_id from public.crm_oportunidades where id = c1) <> e_fat then falhas := falhas + 1; rel := rel || ' [1b não moveu]'; end if;
  total := total + 1; if (select count(*) from public.crm_historico where oportunidade_id = c1) <> h + 1 then falhas := falhas + 1; rel := rel || ' [1c histórico]'; end if;

  -- 2) uma entregue e outra cancelada: a cancelada não segura
  insert into public.oples (opl, status_geral, crm_oportunidade_id) values ('ZZT9303.2612', 'Faturado e Disponivel para Entrega', c2) returning id into a;
  insert into public.oples (opl, status_geral, crm_oportunidade_id) values ('ZZT9304.2612', 'Aguardando Almox', c2) returning id into b;
  update public.oples set status_geral = 'Faturado' where id = a;
  total := total + 1; if (select estagio_id from public.crm_oportunidades where id = c2) <> e_ganho then falhas := falhas + 1; rel := rel || ' [2a moveu com OP na fábrica]'; end if;
  update public.oples set status_geral = 'Cancelado' where id = b;
  total := total + 1; if (select estagio_id from public.crm_oportunidades where id = c2) <> e_fat then falhas := falhas + 1; rel := rel || ' [2b cancelada segurou]'; end if;

  -- 3) card fora de Empenhado não se move
  insert into public.oples (opl, status_geral, crm_oportunidade_id) values ('ZZT9305.2612', 'Faturado e Disponivel para Entrega', c3) returning id into a;
  update public.oples set status_geral = 'Faturado' where id = a;
  total := total + 1; if (select estagio_id from public.crm_oportunidades where id = c3) <> e_env then falhas := falhas + 1; rel := rel || ' [3 moveu de Enviado]'; end if;

  -- 4) com a nota emitida e a entrega por confirmar, fica
  insert into public.oples (opl, status_geral, crm_oportunidade_id) values ('ZZT9306.2612', 'Aguarda Emissao NF', c4) returning id into a;
  update public.oples set status_geral = 'Faturado e Disponivel para Entrega' where id = a;
  total := total + 1; if (select estagio_id from public.crm_oportunidades where id = c4) <> e_ganho then falhas := falhas + 1; rel := rel || ' [4 moveu sem entrega]'; end if;

  -- 5) ligar uma OP já entregue a um card em Empenhado move
  insert into public.oples (opl, status_geral) values ('ZZT9307.2612', 'Faturado') returning id into a;
  update public.oples set crm_oportunidade_id = c5 where id = a;
  total := total + 1; if (select estagio_id from public.crm_oportunidades where id = c5) <> e_fat then falhas := falhas + 1; rel := rel || ' [5 ligar não moveu]'; end if;

  -- 6) card de licitação espera as OPs da licitação
  insert into public.oples (opl, status_geral, crm_oportunidade_id, licitacao_id) values ('ZZT9308.2612', 'Faturado e Disponivel para Entrega', c6, lic) returning id into a;
  insert into public.oples (opl, status_geral, licitacao_id) values ('ZZT9309.2612', 'Faturado e Disponivel para Entrega', lic) returning id into b;
  update public.oples set status_geral = 'Faturado' where id = a;
  total := total + 1; if (select estagio_id from public.crm_oportunidades where id = c6) <> e_ganho then falhas := falhas + 1; rel := rel || ' [6a não esperou a licitação]'; end if;
  update public.oples set status_geral = 'Faturado' where id = b;
  total := total + 1; if (select estagio_id from public.crm_oportunidades where id = c6) <> e_fat then falhas := falhas + 1; rel := rel || ' [6b não moveu pela licitação]'; end if;

  -- 7) OP excluída não conta, nem para segurar nem para mover
  insert into public.oples (opl, status_geral, crm_oportunidade_id, excluida_em) values ('ZZT9310.2612', 'Aguardando Almox', c7, now()) returning id into d;
  insert into public.oples (opl, status_geral, crm_oportunidade_id) values ('ZZT9311.2612', 'Faturado e Disponivel para Entrega', c7) returning id into a;
  update public.oples set status_geral = 'Faturado' where id = a;
  total := total + 1; if (select estagio_id from public.crm_oportunidades where id = c7) <> e_fat then falhas := falhas + 1; rel := rel || ' [7 excluída segurou]'; end if;

  -- 8) card já em Faturado não volta quando nasce outra OP
  insert into public.oples (opl, status_geral, crm_oportunidade_id) values ('ZZT9312.2612', 'Em Espera PCP', c1) returning id into a;
  total := total + 1; if (select estagio_id from public.crm_oportunidades where id = c1) <> e_fat then falhas := falhas + 1; rel := rel || ' [8 voltou]'; end if;

  -- 9) quem entrou não chama a função à mão
  total := total + 1; if has_function_privilege('authenticated', 'public.oples_card_vai_a_faturado()', 'execute') then falhas := falhas + 1; rel := rel || ' [9 executável]'; end if;

  raise exception 'ENSAIO DO CARD A FATURADO: % conferências, % falha(s)% (licitação de teste: %)', total, falhas, rel, case when lic is null then 'nenhuma livre' else 'ok' end;
end $t$;
