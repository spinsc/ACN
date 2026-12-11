-- Teste da saída conjunta (op_saida_conjunta.sql, 11/12/2026). Roda com OPs e fretes ZZTESTE inventados, dentro de um bloco que termina
-- em erro de propósito: o banco desfaz TUDO. O resultado vem na mensagem ("TESTE SAÍDA CONJUNTA — N falha(s)").
-- Cada linha: ok ou << FALHA.
do $teste$
declare
  rel text := ''; falhas int := 0; admin_auth text; zz_auth text;
  a uuid; b uuid; c uuid; d uuid; e uuid; f2 uuid; h uuid; i uuid; j uuid; k uuid; fa uuid; l uuid; m2 uuid; g5 jsonb;
  g jsonb; g2 jsonb; g3 jsonb; g4 jsonb; r jsonb; s text; n int;
begin
  select auth_id::text into admin_auth from public.auth_usuarios where perfil = 'Admin' and coalesce(ativo, false) and auth_id is not null limit 1;
  select auth_id::text into zz_auth from public.auth_usuarios where email = 'zzteste@teste.acn.invalid';
  perform set_config('request.jwt.claims', json_build_object('sub', admin_auth, 'role', 'authenticated')::text, true);

  insert into public.oples (opl, cliente_nome, status_geral, fluxo_entrega, frete_responsavel, tipo_projeto) values
    ('ZZTESTE-SC-A', 'ZZTESTE', 'Aguardando Almox', 'envio_material', 'CIF', 'Adaptação') returning id into a;
  insert into public.oples (opl, cliente_nome, status_geral, fluxo_entrega, frete_responsavel, tipo_projeto) values
    ('ZZTESTE-SC-B', 'ZZTESTE', 'Aguardando Almox', 'envio_material', 'FOB', 'Adaptação') returning id into b;
  insert into public.oples (opl, cliente_nome, status_geral, fluxo_entrega, frete_responsavel, tipo_projeto) values
    ('ZZTESTE-SC-C', 'ZZTESTE', 'Aguardando Almox', 'adaptacao_matriz', 'CIF', 'Adaptação') returning id into c;
  insert into public.oples (opl, cliente_nome, status_geral, fluxo_entrega, frete_responsavel, tipo_projeto) values
    ('ZZTESTE-SC-D', 'ZZTESTE', 'Aguardando Almox', null, 'CIF', 'Venda para Envio') returning id into d;
  insert into public.op_remessas (opl_id, numero, unidades) values (d, 1, 1);

  -- 1) quem pode entrar
  s := public.op_saida_conjunta_motivo((select o from public.oples o where id = c));
  rel := rel || format(E'1a adaptação não entra: %s %s\n', s, case when s like '%não é de envio%' then 'ok' else '<< FALHA' end); if s is null or s not like '%não é de envio%' then falhas := falhas + 1; end if;
  s := public.op_saida_conjunta_motivo((select o from public.oples o where id = d));
  rel := rel || format(E'1b Venda para Envio com remessa não entra: %s %s\n', s, case when s like '%remessa%' then 'ok' else '<< FALHA' end); if s is null or s not like '%remessa%' then falhas := falhas + 1; end if;
  s := public.op_saida_conjunta_motivo((select o from public.oples o where id = a));
  rel := rel || format(E'1c OP de envio entra: %s %s\n', coalesce(s, 'pode'), case when s is null then 'ok' else '<< FALHA' end); if s is not null then falhas := falhas + 1; end if;

  -- 2) pedir
  begin perform public.op_saida_conjunta_criar(array[a], null); rel := rel || E'2a uma OP só << FALHA\n'; falhas := falhas + 1;
  exception when others then rel := rel || format(E'2a uma OP só recusada (%s) %s\n', sqlstate, case when sqlstate = 'SC001' then 'ok' else '<< FALHA' end); if sqlstate <> 'SC001' then falhas := falhas + 1; end if; end;
  begin perform public.op_saida_conjunta_criar(array[a, c], null); rel := rel || E'2b com adaptação << FALHA\n'; falhas := falhas + 1;
  exception when others then rel := rel || format(E'2b com OP de adaptação recusada (%s) %s\n', sqlstate, case when sqlstate = 'SC002' then 'ok' else '<< FALHA' end); if sqlstate <> 'SC002' then falhas := falhas + 1; end if; end;
  g := public.op_saida_conjunta_criar(array[a, b], 'teste');
  rel := rel || format(E'2c grupo criado: %s %s\n', g ->> 'numero', case when g ->> 'numero' like 'SC-%' then 'ok' else '<< FALHA' end);
  select count(*) into n from public.oples where saida_conjunta_id = (g ->> 'id')::uuid;
  rel := rel || format(E'2d OPs ligadas: %s %s\n', n, case when n = 2 then 'ok' else '<< FALHA' end); if n <> 2 then falhas := falhas + 1; end if;
  select count(*) into n from public.logs_movimentacao_opl where opl_id in (a, b) and evento like 'Saída conjunta%';
  rel := rel || format(E'2e histórico das OPs: %s %s\n', n, case when n = 2 then 'ok' else '<< FALHA' end); if n <> 2 then falhas := falhas + 1; end if;
  begin perform public.op_saida_conjunta_criar(array[a, c], null); rel := rel || E'2f OP já em grupo << FALHA\n'; falhas := falhas + 1;
  exception when others then rel := rel || format(E'2f OP que já está em grupo recusada (%s) ok\n', sqlstate); end;

  -- 3) travas
  begin update public.oples set saida_conjunta_id = null where id = a; rel := rel || E'3a tirar à mão << FALHA\n'; falhas := falhas + 1;
  exception when others then rel := rel || format(E'3a mudar a ligação à mão recusado (%s) %s\n', sqlstate, case when sqlstate = 'SC010' then 'ok' else '<< FALHA' end); if sqlstate <> 'SC010' then falhas := falhas + 1; end if; end;
  begin update public.oples set status_geral = 'Aguardando Liberacao Comercial' where id = b; rel := rel || E'3b liberar sozinha << FALHA\n'; falhas := falhas + 1;
  exception when others then rel := rel || format(E'3b OP do grupo não segue sozinha (%s) %s\n', sqlstate, case when sqlstate = 'SC011' then 'ok' else '<< FALHA' end); if sqlstate <> 'SC011' then falhas := falhas + 1; end if; end;
  begin insert into public.op_remessas (opl_id, numero, unidades) values (a, 1, 1); rel := rel || E'3c remessa << FALHA\n'; falhas := falhas + 1;
  exception when others then rel := rel || format(E'3c remessa recusada (%s) %s\n', sqlstate, case when sqlstate = 'SC013' then 'ok' else '<< FALHA' end); if sqlstate <> 'SC013' then falhas := falhas + 1; end if; end;
  update public.oples set status_geral = 'Devolvida PCP' where id = a;   -- voltar etapa vale
  update public.oples set status_geral = 'Aguardando Almox' where id = a;
  rel := rel || E'3d voltar etapa dentro do grupo: ok\n';

  -- 4) prontidão
  s := public.op_saida_conjunta_estado((select o from public.oples o where id = a));
  rel := rel || format(E'4a A sem embalar: %s %s\n', s, case when s = 'falta_embalar' then 'ok' else '<< FALHA' end); if s <> 'falta_embalar' then falhas := falhas + 1; end if;
  begin perform public.op_saida_conjunta_registrar((g ->> 'id')::uuid); rel := rel || E'4b registrar sem estar pronto << FALHA\n'; falhas := falhas + 1;
  exception when others then rel := rel || format(E'4b registrar com OP faltando recusado (%s) %s\n', sqlstate, case when sqlstate = 'SC020' then 'ok' else '<< FALHA' end); if sqlstate <> 'SC020' then falhas := falhas + 1; end if; end;
  -- A (CIF) embalada: o Almoxarifado abre o frete
  update public.oples set status_geral = 'Aguardando Cotacao Frete', status_almox = 'Kit OK' where id = a;
  insert into public.pcp_fretes (descricao, direcao, vinculo_tipo, vinculo_id, status) values ('ZZTESTE frete A', 'outbound', 'op_os', a, 'Cotação') returning id into fa;
  s := public.op_saida_conjunta_estado((select o from public.oples o where id = a));
  rel := rel || format(E'4c A com frete em cotação: %s %s\n', s, case when s = 'falta_frete' then 'ok' else '<< FALHA' end); if s <> 'falta_frete' then falhas := falhas + 1; end if;
  begin update public.pcp_fretes set status = 'Em Trânsito' where id = fa; rel := rel || E'4d frete sai sozinho << FALHA\n'; falhas := falhas + 1;
  exception when others then rel := rel || format(E'4d frete do grupo não sai sozinho (%s) %s\n', sqlstate, case when sqlstate = 'SC012' then 'ok' else '<< FALHA' end); if sqlstate <> 'SC012' then falhas := falhas + 1; end if; end;
  update public.pcp_fretes set status = 'Pronto para Sair', transportadora = 'ZZTESTE Transp' where id = fa;
  s := public.op_saida_conjunta_estado((select o from public.oples o where id = a));
  rel := rel || format(E'4e A com frete pronto: %s %s\n', s, case when s = 'pronta' then 'ok' else '<< FALHA' end); if s <> 'pronta' then falhas := falhas + 1; end if;
  s := public.op_motivo_nao_pausa((select o from public.oples o where id = a));
  rel := rel || format(E'4f pausa com frete pronto: %s %s\n', s, case when s = 'o frete já foi cotado' then 'ok' else '<< FALHA' end); if s is distinct from 'o frete já foi cotado' then falhas := falhas + 1; end if;
  -- B (FOB) embalada: espera, porque A tem frete
  update public.oples set status_almox = 'Kit OK' where id = b;
  r := public.op_saida_conjunta_embalada(b);
  rel := rel || format(E'4g B embalada não sai sozinha (o grupo tem frete): saiu=%s %s\n', r ->> 'saiu', case when (r ->> 'saiu')::boolean = false then 'ok' else '<< FALHA' end); if (r ->> 'saiu')::boolean then falhas := falhas + 1; end if;
  s := public.op_saida_conjunta_estado((select o from public.oples o where id = b));
  rel := rel || format(E'4h B pronta: %s %s\n', s, case when s = 'pronta' then 'ok' else '<< FALHA' end); if s <> 'pronta' then falhas := falhas + 1; end if;
  s := public.op_motivo_nao_pausa((select o from public.oples o where id = b));
  rel := rel || format(E'4i pausa da FOB embalada: %s %s\n', s, case when s like '%espera a saída conjunta%' then 'ok' else '<< FALHA' end); if s is null or s not like '%espera a saída conjunta%' then falhas := falhas + 1; end if;
  r := public.op_saidas_conjuntas_ler(null, null);
  rel := rel || format(E'4j leitura dos grupos abertos traz o grupo: %s\n', case when r::text like '%' || (g ->> 'numero') || '%' then 'ok' else '<< FALHA' end); if r::text not like '%' || (g ->> 'numero') || '%' then falhas := falhas + 1; end if;

  -- 5) quem não pode
  perform set_config('request.jwt.claims', json_build_object('sub', zz_auth, 'role', 'authenticated')::text, true);
  begin perform public.op_saida_conjunta_desfazer((g ->> 'id')::uuid, 'motivo de teste'); rel := rel || E'5a Almoxarifado desfaz << FALHA\n'; falhas := falhas + 1;
  exception when others then rel := rel || format(E'5a Almoxarifado não desfaz (%s) %s\n', sqlstate, case when sqlstate = 'SC000' then 'ok' else '<< FALHA' end); if sqlstate <> 'SC000' then falhas := falhas + 1; end if; end;
  perform set_config('request.jwt.claims', json_build_object('sub', admin_auth, 'role', 'authenticated')::text, true);

  -- 6) a Logística registra a saída
  r := public.op_saida_conjunta_registrar((g ->> 'id')::uuid);
  rel := rel || format(E'6a saída registrada: %s\n', r);
  select count(*) into n from public.oples where id in (a, b) and status_geral = 'Aguardando Liberacao Comercial' and saida_conjunta_id is null and saida_conjunta_pronta_em is null;
  rel := rel || format(E'6b as duas OPs seguiram juntas: %s %s\n', n, case when n = 2 then 'ok' else '<< FALHA' end); if n <> 2 then falhas := falhas + 1; end if;
  select count(*) into n from public.pcp_fretes where id = fa and status = 'Em Trânsito' and data_coleta is not null;
  rel := rel || format(E'6c frete em trânsito: %s %s\n', n, case when n = 1 then 'ok' else '<< FALHA' end); if n <> 1 then falhas := falhas + 1; end if;
  select situacao into s from public.op_saidas_conjuntas where id = (g ->> 'id')::uuid;
  rel := rel || format(E'6d grupo: %s %s\n', s, case when s = 'saiu' then 'ok' else '<< FALHA' end); if s <> 'saiu' then falhas := falhas + 1; end if;

  -- 7) grupo só de FOB sai sozinho quando a última é embalada
  insert into public.oples (opl, cliente_nome, status_geral, fluxo_entrega, frete_responsavel, tipo_projeto) values ('ZZTESTE-SC-E', 'ZZTESTE', 'Aguardando Almox', 'envio_material', 'FOB', 'Adaptação') returning id into e;
  insert into public.oples (opl, cliente_nome, status_geral, fluxo_entrega, frete_responsavel, tipo_projeto, fat_antecipado_em) values ('ZZTESTE-SC-F', 'ZZTESTE', 'Aguardando Almox', 'envio_material', 'FOB', 'Adaptação', now()) returning id into f2;
  g2 := public.op_saida_conjunta_criar(array[e, f2], null);
  r := public.op_saida_conjunta_embalada(e);
  rel := rel || format(E'7a primeira FOB embalada espera: saiu=%s %s\n', r ->> 'saiu', case when (r ->> 'saiu')::boolean = false then 'ok' else '<< FALHA' end); if (r ->> 'saiu')::boolean then falhas := falhas + 1; end if;
  r := public.op_saida_conjunta_embalada(f2);
  rel := rel || format(E'7b última FOB embalada: o grupo sai: saiu=%s %s\n', r ->> 'saiu', case when (r ->> 'saiu')::boolean then 'ok' else '<< FALHA' end); if not (r ->> 'saiu')::boolean then falhas := falhas + 1; end if;
  select status_geral into s from public.oples where id = f2;
  rel := rel || format(E'7c faturamento antecipado vai ao Fiscal: %s %s\n', s, case when s = 'Aguarda Emissao NF' then 'ok' else '<< FALHA' end); if s <> 'Aguarda Emissao NF' then falhas := falhas + 1; end if;

  -- 8) tirar uma de duas desfaz o grupo
  insert into public.oples (opl, cliente_nome, status_geral, fluxo_entrega, frete_responsavel, tipo_projeto) values ('ZZTESTE-SC-H', 'ZZTESTE', 'Em Espera PCP', 'envio_material', 'CIF', 'Adaptação') returning id into h;
  insert into public.oples (opl, cliente_nome, status_geral, fluxo_entrega, frete_responsavel, tipo_projeto) values ('ZZTESTE-SC-I', 'ZZTESTE', 'Em Espera PCP', 'envio_material', 'CIF', 'Adaptação') returning id into i;
  g3 := public.op_saida_conjunta_criar(array[h, i], null);
  begin perform public.op_saida_conjunta_tirar((g3 ->> 'id')::uuid, h, 'abc'); rel := rel || E'8a motivo curto << FALHA\n'; falhas := falhas + 1;
  exception when others then rel := rel || format(E'8a motivo curto recusado (%s) %s\n', sqlstate, case when sqlstate = 'SC004' then 'ok' else '<< FALHA' end); if sqlstate <> 'SC004' then falhas := falhas + 1; end if; end;
  r := public.op_saida_conjunta_tirar((g3 ->> 'id')::uuid, h, 'cliente pediu separado');
  select situacao into s from public.op_saidas_conjuntas where id = (g3 ->> 'id')::uuid;
  select count(*) into n from public.oples where saida_conjunta_id = (g3 ->> 'id')::uuid;
  rel := rel || format(E'8b sobrou uma: grupo %s, ligadas %s %s\n', s, n, case when s = 'desfeita' and n = 0 then 'ok' else '<< FALHA' end); if s <> 'desfeita' or n <> 0 then falhas := falhas + 1; end if;

  -- 9) desfazer com uma FOB já embalada: ela segue para a liberação
  insert into public.oples (opl, cliente_nome, status_geral, fluxo_entrega, frete_responsavel, tipo_projeto) values ('ZZTESTE-SC-J', 'ZZTESTE', 'Aguardando Almox', 'envio_material', 'FOB', 'Adaptação') returning id into j;
  insert into public.oples (opl, cliente_nome, status_geral, fluxo_entrega, frete_responsavel, tipo_projeto) values ('ZZTESTE-SC-K', 'ZZTESTE', 'Em Espera PCP', 'envio_material', 'CIF', 'Adaptação') returning id into k;
  g4 := public.op_saida_conjunta_criar(array[j, k], null);
  perform public.op_saida_conjunta_embalada(j);
  r := public.op_saida_conjunta_desfazer((g4 ->> 'id')::uuid, 'mudou o combinado');
  select status_geral into s from public.oples where id = j;
  rel := rel || format(E'9a FOB embalada segue ao desfazer: %s %s\n', s, case when s = 'Aguardando Liberacao Comercial' then 'ok' else '<< FALHA' end); if s <> 'Aguardando Liberacao Comercial' then falhas := falhas + 1; end if;
  select status_geral into s from public.oples where id = k;
  rel := rel || format(E'9b a outra fica onde estava: %s %s\n', s, case when s = 'Em Espera PCP' then 'ok' else '<< FALHA' end); if s <> 'Em Espera PCP' then falhas := falhas + 1; end if;
  begin perform public.op_saida_conjunta_registrar((g4 ->> 'id')::uuid); rel := rel || E'9c registrar grupo desfeito << FALHA\n'; falhas := falhas + 1;
  exception when others then rel := rel || format(E'9c grupo desfeito não sai (%s) %s\n', sqlstate, case when sqlstate = 'SC005' then 'ok' else '<< FALHA' end); if sqlstate <> 'SC005' then falhas := falhas + 1; end if; end;

  -- 11) Venda para Envio em lote: a OP passa por 'Aguardando Embalagem' antes de embalar
  insert into public.oples (opl, cliente_nome, status_geral, fluxo_entrega, frete_responsavel, tipo_projeto) values ('ZZTESTE-SC-L', 'ZZTESTE', 'Aguardando Embalagem', null, 'FOB', 'Venda para Envio') returning id into l;
  insert into public.oples (opl, cliente_nome, status_geral, fluxo_entrega, frete_responsavel, tipo_projeto) values ('ZZTESTE-SC-M', 'ZZTESTE', 'Aguardando Embalagem', null, 'FOB', 'Venda para Envio') returning id into m2;
  g5 := public.op_saida_conjunta_criar(array[l, m2], null);
  s := public.op_saida_conjunta_estado((select o from public.oples o where id = l));
  rel := rel || format(E'11a em Aguardando Embalagem falta embalar: %s %s\n', s, case when s = 'falta_embalar' then 'ok' else '<< FALHA' end); if s <> 'falta_embalar' then falhas := falhas + 1; end if;
  perform public.op_saida_conjunta_embalada(l);
  r := public.op_saida_conjunta_embalada(m2);
  select status_geral into s from public.oples where id = l;
  rel := rel || format(E'11b as duas seguiram juntas: saiu=%s, L em %s %s\n', r ->> 'saiu', s, case when (r ->> 'saiu')::boolean and s = 'Aguardando Liberacao Comercial' then 'ok' else '<< FALHA' end); if not (r ->> 'saiu')::boolean or s <> 'Aguardando Liberacao Comercial' then falhas := falhas + 1; end if;

  -- 10) a OP solta pode seguir sozinha de novo
  update public.oples set status_geral = 'Aguardando Liberacao Comercial' where id = k;
  rel := rel || E'10a OP fora do grupo segue sozinha: ok\n';

  raise exception E'TESTE SAÍDA CONJUNTA — % falha(s)\n%', falhas, rel;
end
$teste$;
