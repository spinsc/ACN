-- Teste de emissor_recebidas.sql (23/12/2026): TUDO DESFEITO no fim (o relatório volta na mensagem de erro "TESTE EMISSOR"). Roda como o dono do banco para as funções do servidor e como a
-- conta de teste ZZTESTE (com notas, empresas e chaves INVENTADAS) para o que a tela faz. Qualquer linha com "<< FALHA" é defeito.
-- Pode rodar SEM aplicar antes: cole `emissor_recebidas.sql` na frente deste arquivo, no mesmo envio (a mensagem de erro do fim desfaz as tabelas também).
do $teste$
declare
  r text := ''; j jsonb; n int; m text; v bigint; c text[];
  zz constant uuid := 'c399c9dc-db94-47c4-8943-5ef20aa2125d';
  k1 constant text := '42261100000000000191550010000000011123456781';
  k2 constant text := '42261100000000000191550010000000021123456782';
  k4 constant text := '42261100000000000191550010000000041123456784';
  k5 constant text := '42261100000000000191550010000000051123456785';
  k6 constant text := '42261100000000000191550010000000061123456786';
  k7 constant text := '42261100000000000191550010000000071123456787';
  xml_ok constant text := '<nfeProc><NFe><infNFe Id="NFe42261100000000000191550010000000011123456781">' || repeat('x', 150) || '</infNFe></NFe></nfeProc>';
  base jsonb;
begin
  -- ── o ponto de partida ──
  select count(*) into n from public.emissor_empresas e join public.fiscal_emitentes f on f.codigo = e.empresa;
  r := r || (case when n >= 1 and n = (select count(*) from public.fiscal_emitentes) then 'OK    uma linha de configuração para cada empresa do perfil (' || n || ')' else '<< FALHA configuração semeada: ' || n end) || E'\n';
  select count(*) into n from public.emissor_empresas where receber or ciencia_automatica or versao_lida <> 0 or ambiente <> 'homologacao';
  r := r || (case when n = 0 then 'OK    toda empresa nasce desligada, em teste, com a versão em zero' else '<< FALHA empresa já nasceu ligada: ' || n end) || E'\n';
  r := r || (case when public.emissor_data_segura('não é data') is null and public.emissor_data_segura('') is null and public.emissor_data_segura('2026-12-10T10:00:00-03:00') is not null
                  then 'OK    data torta vira nula e data boa passa' else '<< FALHA data segura' end) || E'\n';

  base := jsonb_build_object('empresa', 'ACN', 'versao', 5, 'situacao', 'autorizada', 'manifestacao', 'nenhuma', 'emitente_nome', 'FORNECEDOR INVENTADO',
    'emitente_documento', '99888777000166', 'data_emissao', '2026-12-10T10:00:00-03:00', 'estado', 'recebida', 'bruto', jsonb_build_object('cnpj_destinatario', '00000000000191'));

  -- ── gravar a página ──
  n := public.emissor_documentos_gravar('homologacao', jsonb_build_array(
    base || jsonb_build_object('chave', k1),
    base || jsonb_build_object('chave', k1, 'versao', 7),
    base || jsonb_build_object('chave', k2, 'versao', 6, 'situacao', 'cancelada', 'cancelada_em', '2026-12-11T09:00:00-03:00', 'cancelamento_motivo', 'Erro de digitação'),
    base || jsonb_build_object('chave', 'ilegivel-abc', 'versao', 0, 'estado', 'ilegivel', 'situacao', null, 'motivo_estado', 'chave fora do formato')));
  r := r || (case when n = 3 then 'OK    página com a mesma chave repetida grava 3 linhas (a repetida vale uma vez)' else '<< FALHA contagem da página: ' || n end) || E'\n';
  select versao into v from public.emissor_documentos where empresa = 'ACN' and ambiente = 'homologacao' and chave = k1;
  r := r || (case when v = 7 then 'OK    a repetida ficou com a maior versão (7)' else '<< FALHA versão da repetida: ' || coalesce(v::text, 'nula') end) || E'\n';

  n := public.emissor_documentos_gravar('homologacao', jsonb_build_array(base || jsonb_build_object('chave', k1, 'versao', 3, 'situacao', 'cancelada', 'manifestacao', 'confirmacao')));
  select count(*) into n from public.emissor_documentos where empresa = 'ACN' and ambiente = 'homologacao' and chave = k1 and versao = 7 and situacao = 'autorizada' and manifestacao = 'nenhuma';
  r := r || (case when n = 1 then 'OK    versão MENOR nunca sobrescreve a maior' else '<< FALHA versão menor sobrescreveu: ' || n end) || E'\n';

  n := public.emissor_documentos_gravar('homologacao', jsonb_build_array(base || jsonb_build_object('chave', k7, 'situacao', 'denegada', 'data_emissao', 'não é data', 'cancelada_em', 'também não')));
  select count(*) into n from public.emissor_documentos where chave = k7 and data_emissao is null and cancelada_em is null;
  r := r || (case when n = 1 then 'OK    data torta do emissor não derruba a página (fica nula)' else '<< FALHA data torta: ' || n end) || E'\n';

  n := public.emissor_documentos_gravar('producao', jsonb_build_array(base || jsonb_build_object('chave', k1)));
  select count(*) into n from public.emissor_documentos where chave = k1;
  r := r || (case when n = 2 then 'OK    a mesma chave em ambiente diferente é outra linha (teste e produção não se misturam)' else '<< FALHA ambientes misturados: ' || n end) || E'\n';

  -- ── o que o banco recusa ──
  begin perform public.emissor_documentos_gravar('homologacao', jsonb_build_array(base || jsonb_build_object('chave', k5, 'empresa', 'NAOEXISTE'))); r := r || '<< FALHA aceitou empresa que não existe' || E'\n';
  exception when sqlstate '23503' then r := r || 'OK    empresa fora do perfil recusada' || E'\n'; end;
  begin perform public.emissor_documentos_gravar('homologacao', jsonb_build_array(base || jsonb_build_object('chave', '123'))); r := r || '<< FALHA aceitou chave curta numa nota legível' || E'\n';
  exception when sqlstate '23514' then r := r || 'OK    chave curta numa nota legível recusada' || E'\n'; end;
  begin perform public.emissor_documentos_gravar('homologacao', jsonb_build_array(base || jsonb_build_object('chave', k5, 'estado', 'qualquer'))); r := r || '<< FALHA aceitou estado inventado' || E'\n';
  exception when sqlstate '23514' then r := r || 'OK    estado inventado recusado' || E'\n'; end;
  begin perform public.emissor_documentos_gravar('teste', '[]'::jsonb); r := r || '<< FALHA aceitou ambiente inventado' || E'\n';
  exception when others then get stacked diagnostics m = message_text; r := r || (case when m like 'FO001%' then 'OK    ambiente inventado recusado (FO001)' else '<< FALHA ambiente: ' || m end) || E'\n'; end;
  begin perform public.emissor_documentos_gravar('homologacao', '{"a":1}'::jsonb); r := r || '<< FALHA aceitou lista que não é lista' || E'\n';
  exception when others then get stacked diagnostics m = message_text; r := r || (case when m like 'FO002%' then 'OK    lista que não é lista recusada (FO002)' else '<< FALHA lista: ' || m end) || E'\n'; end;
  select count(*) into n from public.emissor_documentos where chave = k5;
  r := r || (case when n = 0 then 'OK    nenhuma recusa deixou nota gravada pela metade' else '<< FALHA sobrou nota: ' || n end) || E'\n';

  -- ── a ciência ──
  select array_agg(x) into c from public.emissor_sem_ciencia('ACN', 'homologacao', 10) x;
  r := r || (case when c = array[k1] then 'OK    só a nota autorizada e legível precisa de ciência (a cancelada e a ilegível não)' else '<< FALHA quem precisa de ciência: ' || coalesce(c::text, 'ninguém') end) || E'\n';
  perform public.emissor_registrar_ciencia('ACN', 'homologacao', k1, true, null, false);
  select count(*) into n from public.emissor_documentos where chave = k1 and ambiente = 'homologacao' and ciencia_em is not null and manifestacao = 'ciencia';
  r := r || (case when n = 1 then 'OK    ciência registrada: data e manifestação' else '<< FALHA ciência registrada: ' || n end) || E'\n';
  select count(*) into n from public.emissor_sem_ciencia('ACN', 'homologacao', 10);
  r := r || (case when n = 0 then 'OK    quem já deu ciência sai da fila' else '<< FALHA fila de ciência: ' || n end) || E'\n';
  n := public.emissor_documentos_gravar('homologacao', jsonb_build_array(base || jsonb_build_object('chave', k1, 'versao', 7)));
  select count(*) into n from public.emissor_documentos where chave = k1 and ambiente = 'homologacao' and manifestacao = 'ciencia';
  r := r || (case when n = 1 then 'OK    o emissor ainda dizendo "nenhuma" não desfaz a ciência que já demos' else '<< FALHA ciência desfeita: ' || n end) || E'\n';
  n := public.emissor_documentos_gravar('homologacao', jsonb_build_array(base || jsonb_build_object('chave', k1, 'versao', 9, 'manifestacao', 'confirmacao')));
  select count(*) into n from public.emissor_documentos where chave = k1 and ambiente = 'homologacao' and manifestacao = 'confirmacao' and versao = 9;
  r := r || (case when n = 1 then 'OK    manifestação nova do emissor (outra versão) vale' else '<< FALHA manifestação nova: ' || n end) || E'\n';

  n := public.emissor_documentos_gravar('homologacao', jsonb_build_array(base || jsonb_build_object('chave', k4, 'versao', 8), base || jsonb_build_object('chave', k5, 'versao', 8)));
  for n in 1..3 loop perform public.emissor_registrar_ciencia('ACN', 'homologacao', k4, false, 'erro passageiro', false); end loop;
  perform public.emissor_registrar_ciencia('ACN', 'homologacao', k5, false, 'o emissor recusou', true);
  select array_agg(x) into c from public.emissor_sem_ciencia('ACN', 'homologacao', 10) x;
  r := r || (case when c is null then 'OK    3 tentativas e a recusa definitiva tiram a nota da fila de ciência' else '<< FALHA tentativas: ' || c::text end) || E'\n';
  select count(*) into n from public.emissor_documentos where chave = k4 and ciencia_tentativas = 3 and ciencia_em is null and ciencia_erro = 'erro passageiro';
  r := r || (case when n = 1 then 'OK    o erro e as tentativas ficam registrados' else '<< FALHA tentativas registradas: ' || n end) || E'\n';
  begin perform public.emissor_registrar_ciencia('ACN', 'homologacao', '99999999999999999999999999999999999999999999', true, null, false); r := r || '<< FALHA registrou ciência de nota que não existe' || E'\n';
  exception when others then get stacked diagnostics m = message_text; r := r || (case when m like 'FO020%' then 'OK    ciência de nota que não existe recusada (FO020)' else '<< FALHA FO020: ' || m end) || E'\n'; end;

  -- ── o XML ──
  select array_agg(x) into c from public.emissor_sem_xml('ACN', 'homologacao', 10) x;
  r := r || (case when c = array[k1] then 'OK    só a nota com manifestação e sem XML espera o XML (a cancelada e a sem ciência não)' else '<< FALHA quem espera XML: ' || coalesce(c::text, 'ninguém') end) || E'\n';
  perform public.emissor_gravar_xml('ACN', 'homologacao', k1, xml_ok);
  select count(*) into n from public.emissor_documentos d join public.emissor_documentos_xml x on x.documento_id = d.id where d.chave = k1 and d.ambiente = 'homologacao' and d.xml_em is not null and x.tamanho = octet_length(xml_ok);
  r := r || (case when n = 1 then 'OK    XML guardado, com o tamanho e a data' else '<< FALHA XML guardado: ' || n end) || E'\n';
  select count(*) into n from public.emissor_sem_xml('ACN', 'homologacao', 10);
  r := r || (case when n = 0 then 'OK    quem já tem XML sai da fila' else '<< FALHA fila do XML: ' || n end) || E'\n';
  perform public.emissor_gravar_xml('ACN', 'homologacao', k1, xml_ok || '<!-- de novo -->');
  select count(*) into n from public.emissor_documentos_xml;
  r := r || (case when n = 1 then 'OK    guardar o XML de novo troca o texto e não duplica' else '<< FALHA XML duplicado: ' || n end) || E'\n';
  begin perform public.emissor_gravar_xml('ACN', 'homologacao', k1, '<x/>'); r := r || '<< FALHA aceitou XML curto' || E'\n';
  exception when others then get stacked diagnostics m = message_text; r := r || (case when m like 'FO030%' then 'OK    XML vazio ou curto demais recusado (FO030)' else '<< FALHA FO030: ' || m end) || E'\n'; end;
  begin perform public.emissor_gravar_xml('ACN', 'homologacao', k5 || '0', xml_ok); r := r || '<< FALHA guardou XML de nota que não existe' || E'\n';
  exception when others then get stacked diagnostics m = message_text; r := r || (case when m like 'FO031%' then 'OK    XML de nota que não existe recusado (FO031)' else '<< FALHA FO031: ' || m end) || E'\n'; end;

  n := public.emissor_documentos_gravar('homologacao', jsonb_build_array(base || jsonb_build_object('chave', k6, 'versao', 10, 'manifestacao', 'confirmacao')));
  for n in 1..23 loop perform public.emissor_registrar_tentativa_xml('ACN', 'homologacao', k6, 'ainda não'); end loop;
  select count(*) into n from public.emissor_sem_xml('ACN', 'homologacao', 10) x where x = k6;
  r := r || (case when n = 1 then 'OK    com 23 tentativas a nota ainda espera o XML' else '<< FALHA 23 tentativas: ' || n end) || E'\n';
  perform public.emissor_registrar_tentativa_xml('ACN', 'homologacao', k6, 'ainda não');
  select count(*) into n from public.emissor_sem_xml('ACN', 'homologacao', 10) x where x = k6;
  r := r || (case when n = 0 then 'OK    com 24 tentativas a nota sai da fila do XML' else '<< FALHA 24 tentativas: ' || n end) || E'\n';

  -- ── a versão e a leitura ──
  v := public.emissor_versao_avancar('ACN', 'homologacao', 7);
  r := r || (case when v = 7 then 'OK    a versão lida subiu para 7' else '<< FALHA versão: ' || coalesce(v::text, 'nula') end) || E'\n';
  v := public.emissor_versao_avancar('ACN', 'homologacao', 3);
  r := r || (case when v = 7 then 'OK    a versão lida nunca volta para trás' else '<< FALHA versão voltou: ' || coalesce(v::text, 'nula') end) || E'\n';
  begin perform public.emissor_versao_avancar('ACN', 'producao', 9); r := r || '<< FALHA avançou a versão do ambiente errado' || E'\n';
  exception when others then get stacked diagnostics m = message_text; r := r || (case when m like 'FO010%' then 'OK    versão de outro ambiente recusada (FO010)' else '<< FALHA FO010: ' || m end) || E'\n'; end;
  perform public.emissor_registrar_leitura('ACN', 'homologacao', true, null, 7, 'ACN: 3 nota(s) lida(s).', 4);
  select count(*) into n from public.emissor_empresas where empresa = 'ACN' and ultima_leitura_ok and ultima_leitura_em is not null and ultima_leitura_resumo = 'ACN: 3 nota(s) lida(s).';
  r := r || (case when n = 1 then 'OK    a última leitura fica na configuração da empresa' else '<< FALHA última leitura: ' || n end) || E'\n';
  select count(*) into n from public.emissor_rodadas where empresa = 'ACN' and chamadas = 4 and versao = 7;
  r := r || (case when n = 1 then 'OK    a rodada entra no histórico' else '<< FALHA histórico: ' || n end) || E'\n';
  begin perform public.emissor_registrar_leitura('NAOEXISTE', 'homologacao', true, null, 0, '', 0); r := r || '<< FALHA registrou leitura de empresa que não existe' || E'\n';
  exception when others then get stacked diagnostics m = message_text; r := r || (case when m like 'FO040%' then 'OK    leitura de empresa que não existe recusada (FO040)' else '<< FALHA FO040: ' || m end) || E'\n'; end;

  -- ── a trava contra duas rodadas ao mesmo tempo ──
  r := r || (case when not public.emissor_rodada_iniciar('ACN') then 'OK    empresa DESLIGADA não entra em rodada' else '<< FALHA rodada com a empresa desligada' end) || E'\n';
  update public.emissor_empresas set receber = true where empresa = 'ACN';
  r := r || (case when public.emissor_rodada_iniciar('ACN') then 'OK    empresa ligada entra em rodada' else '<< FALHA rodada recusada' end) || E'\n';
  r := r || (case when not public.emissor_rodada_iniciar('ACN') then 'OK    segunda rodada ao mesmo tempo é recusada' else '<< FALHA duas rodadas juntas' end) || E'\n';
  perform public.emissor_registrar_leitura('ACN', 'homologacao', false, 'sem token', 7, 'ACN: sem token', 0);
  select count(*) into n from public.emissor_empresas where empresa = 'ACN' and rodando_desde is null and not ultima_leitura_ok and ultima_leitura_erro = 'sem token';
  r := r || (case when n = 1 then 'OK    terminar a rodada (mesmo com erro) solta a trava e mostra o motivo' else '<< FALHA trava não soltou: ' || n end) || E'\n';
  r := r || (case when public.emissor_rodada_iniciar('ACN') then 'OK    depois de soltar, entra de novo' else '<< FALHA não entrou de novo' end) || E'\n';
  update public.emissor_empresas set rodando_desde = now() - interval '11 minutes' where empresa = 'ACN';
  r := r || (case when public.emissor_rodada_iniciar('ACN') then 'OK    rodada que caiu há mais de 10 minutos não prende a empresa' else '<< FALHA trava eterna' end) || E'\n';
  update public.emissor_empresas set receber = false, rodando_desde = null where empresa = 'ACN';

  -- ── quem lê, quem grava (a conta de teste, com a aba Financeiro e "Ver valores") ──
  perform set_config('request.jwt.claims', '{"sub":"cf31bc23-b910-4ea5-9056-a6cb2427fad7","role":"authenticated"}', true);
  perform set_config('request.jwt.claim.sub', 'cf31bc23-b910-4ea5-9056-a6cb2427fad7', true);
  update public.auth_usuarios set ver_valores = true, abas_permitidas = '["financeiro"]'::jsonb, perfil = 'Almoxarifado' where id = zz;
  -- desde a revisão de 23/12/2026 só se marca como trazida a nota JÁ guardada nas notas de entrada e com o XML de produção
  perform public.emissor_gravar_xml('ACN', 'producao', k1, xml_ok);
  insert into public.fiscal_entradas (chave, emitente_cnpj, numero, destinatario_doc, empresa) values (k1, '99888777000166', 1, '00000000000191', 'ACN');
  execute 'set local role authenticated';

  select count(*) into n from public.emissor_documentos;
  r := r || (case when n >= 5 then 'OK    o Financeiro lê a espera (' || n || ' linhas)' else '<< FALHA leitura da espera: ' || n end) || E'\n';
  select count(*) into n from public.emissor_documentos_xml;
  r := r || (case when n >= 1 then 'OK    com "Ver valores" lê o XML' else '<< FALHA leitura do XML: ' || n end) || E'\n';
  select count(*) into n from public.emissor_empresas; select count(*) into v from public.emissor_rodadas;
  r := r || (case when n >= 1 and v = 1 then 'OK    lê a configuração e as rodadas' else '<< FALHA configuração e rodadas: ' || n || ' / ' || v end) || E'\n';
  begin insert into public.emissor_documentos (empresa, ambiente, chave, versao) values ('ACN', 'producao', k5, 1); r := r || '<< FALHA gravou direto na espera' || E'\n';
  exception when sqlstate '42501' then r := r || 'OK    ninguém grava direto na espera' || E'\n'; end;
  begin update public.emissor_empresas set receber = true; r := r || '<< FALHA mudou a configuração direto' || E'\n';
  exception when sqlstate '42501' then r := r || 'OK    ninguém muda a configuração direto' || E'\n'; end;
  begin perform public.emissor_documentos_gravar('homologacao', '[]'::jsonb); r := r || '<< FALHA quem entrou executou a gravação do servidor' || E'\n';
  exception when sqlstate '42501' then r := r || 'OK    a gravação do servidor não é de quem entrou' || E'\n'; end;
  begin perform public.emissor_rodada_iniciar('ACN'); r := r || '<< FALHA quem entrou executou a trava de rodada' || E'\n';
  exception when sqlstate '42501' then r := r || 'OK    a trava de rodada não é de quem entrou' || E'\n'; end;
  r := r || (case when not public.emissor_pode_rodar() then 'OK    o Financeiro (sem a aba Fiscal) não aperta "Ler agora"' else '<< FALHA o Financeiro pode rodar' end) || E'\n';
  begin perform public.emissor_sem_ciencia('ACN', 'homologacao', 5); r := r || '<< FALHA quem entrou executou a fila de ciência' || E'\n';
  exception when sqlstate '42501' then r := r || 'OK    a fila de ciência não é de quem entrou' || E'\n'; end;
  begin perform public.emissor_empresa_gravar(jsonb_build_object('empresa', 'ACN', 'receber', true)); r := r || '<< FALHA quem não é Admin mudou a configuração' || E'\n';
  exception when others then get stacked diagnostics m = message_text; r := r || (case when m like 'FE001%' then 'OK    quem não é Admin não muda a configuração (FE001)' else '<< FALHA FE001: ' || m end) || E'\n'; end;

  n := public.emissor_marcar_trazidas(array[k1, k4]);
  r := r || (case when n = 1 then 'OK    marcar como trazida vale só para a nota de PRODUÇÃO (a de teste fica)' else '<< FALHA marcar trazidas: ' || n end) || E'\n';
  n := public.emissor_marcar_trazidas(array[k1]);
  r := r || (case when n = 0 then 'OK    marcar de novo não muda nada' else '<< FALHA marcar de novo: ' || n end) || E'\n';
  execute 'reset role';
  select count(*) into n from public.emissor_documentos where chave = k1 and ambiente = 'producao' and trazida_em is not null and trazida_por_id = zz;
  r := r || (case when n = 1 then 'OK    a nota trazida guarda quando e por quem' else '<< FALHA quem trouxe: ' || n end) || E'\n';
  select count(*) into n from public.emissor_documentos where ambiente = 'homologacao' and trazida_em is not null;
  r := r || (case when n = 0 then 'OK    nenhuma nota de teste foi marcada como trazida' else '<< FALHA nota de teste trazida: ' || n end) || E'\n';

  update public.auth_usuarios set ver_valores = false where id = zz;
  execute 'set local role authenticated';
  select count(*) into n from public.emissor_documentos_xml;
  r := r || (case when n = 0 then 'OK    sem "Ver valores" o XML não aparece' else '<< FALHA XML sem Ver valores: ' || n end) || E'\n';
  select count(*) into n from public.emissor_documentos;
  r := r || (case when n >= 5 then 'OK    sem "Ver valores" a espera (sem dinheiro) segue aparecendo' else '<< FALHA espera sem Ver valores: ' || n end) || E'\n';
  begin perform public.emissor_marcar_trazidas(array[k1]); r := r || '<< FALHA marcou trazida sem Ver valores' || E'\n';
  exception when others then get stacked diagnostics m = message_text; r := r || (case when m like 'FM001%' then 'OK    sem "Ver valores" não marca nota como trazida (FM001)' else '<< FALHA FM001: ' || m end) || E'\n'; end;

  execute 'reset role';
  update public.auth_usuarios set abas_permitidas = '["rh"]'::jsonb where id = zz;
  execute 'set local role authenticated';
  select count(*) into n from public.emissor_documentos; select count(*) into v from public.emissor_empresas;
  r := r || (case when n = 0 and v = 0 then 'OK    quem só tem a aba RH não vê o emissor' else '<< FALHA RH viu: ' || n || ' / ' || v end) || E'\n';

  -- ── o Admin configura ──
  execute 'reset role';
  update public.auth_usuarios set perfil = 'Admin', abas_permitidas = '[]'::jsonb, ver_valores = true where id = zz;
  execute 'set local role authenticated';
  r := r || (case when public.emissor_pode_rodar() then 'OK    o Admin aperta "Ler agora"' else '<< FALHA o Admin não pode rodar' end) || E'\n';
  j := public.emissor_empresa_gravar(jsonb_build_object('empresa', 'ACN', 'receber', true, 'ciencia_automatica', true));
  r := r || (case when (j->>'receber')::boolean and (j->>'ciencia_automatica')::boolean and j->>'ambiente' = 'homologacao' and (j->>'versao_lida')::bigint = 7 and j->>'atualizado_por_id' = zz::text
                  then 'OK    o Admin liga o recebimento e a ciência automática, e fica registrado quem' else '<< FALHA Admin ligar: ' || j::text end) || E'\n';
  begin perform public.emissor_empresa_gravar(jsonb_build_object('empresa', 'ACN', 'receber', false, 'atualizado_em', '2020-01-01T00:00:00Z')); r := r || '<< FALHA gravou com carimbo velho' || E'\n';
  exception when others then get stacked diagnostics m = message_text; r := r || (case when m like 'FE003%' then 'OK    carimbo velho recusado (FE003)' else '<< FALHA FE003: ' || m end) || E'\n'; end;
  j := public.emissor_empresa_gravar(jsonb_build_object('empresa', 'ACN', 'ambiente', 'producao', 'receber', true, 'atualizado_em', j->>'atualizado_em'));
  r := r || (case when j->>'ambiente' = 'producao' and not (j->>'receber')::boolean and (j->>'versao_lida')::bigint = 0 and (j->>'ciencia_automatica')::boolean
                  then 'OK    trocar o ambiente zera a versão e DESLIGA o recebimento (liga-se de novo, de propósito)' else '<< FALHA trocar ambiente: ' || j::text end) || E'\n';
  begin perform public.emissor_empresa_gravar(jsonb_build_object('empresa', 'ACN', 'ambiente', 'qualquer')); r := r || '<< FALHA aceitou ambiente inventado na configuração' || E'\n';
  exception when others then get stacked diagnostics m = message_text; r := r || (case when m like 'FE004%' then 'OK    ambiente inventado recusado na configuração (FE004)' else '<< FALHA FE004: ' || m end) || E'\n'; end;
  begin perform public.emissor_empresa_gravar(jsonb_build_object('empresa', 'NAOEXISTE', 'receber', true)); r := r || '<< FALHA configurou empresa que não existe' || E'\n';
  exception when others then get stacked diagnostics m = message_text; r := r || (case when m like 'FE002%' then 'OK    empresa que não existe recusada na configuração (FE002)' else '<< FALHA FE002: ' || m end) || E'\n'; end;

  -- ── a chave pública ──
  execute 'reset role';
  execute 'set local role anon';
  begin perform count(*) from public.emissor_empresas; r := r || '<< FALHA a chave pública leu a configuração' || E'\n';
  exception when insufficient_privilege then r := r || 'OK    a chave pública não lê a configuração' || E'\n'; end;
  begin perform count(*) from public.emissor_documentos_xml; r := r || '<< FALHA a chave pública leu o XML' || E'\n';
  exception when insufficient_privilege then r := r || 'OK    a chave pública não lê o XML' || E'\n'; end;
  begin perform public.emissor_pode_rodar(); r := r || '<< FALHA a chave pública executou a pergunta de quem roda' || E'\n';
  exception when insufficient_privilege then r := r || 'OK    a chave pública não executa a pergunta de quem roda' || E'\n'; end;
  begin perform public.emissor_empresa_gravar(jsonb_build_object('empresa', 'ACN', 'receber', true)); r := r || '<< FALHA a chave pública executou a configuração' || E'\n';
  exception when insufficient_privilege then r := r || 'OK    a chave pública não executa a configuração' || E'\n'; end;
  begin perform public.emissor_documentos_gravar('homologacao', '[]'::jsonb); r := r || '<< FALHA a chave pública executou a gravação do servidor' || E'\n';
  exception when insufficient_privilege then r := r || 'OK    a chave pública não executa a gravação do servidor' || E'\n'; end;

  raise exception 'TESTE EMISSOR (desfeito):%', E'\n' || r;
end
$teste$;
