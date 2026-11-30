-- Reverte licitacoes_instrumentos_l3a.sql (30/11/2026). SÓ USE ANTES DE HAVER DADOS: apagar estas tabelas apaga os itens, os empenhos e os preços copiados (regra 5 do projeto: nunca apagar dado do usuário).
-- Se já houver empenho lançado, guarde uma cópia antes (select * das cinco tabelas) e confirme com o usuário.
set local lock_timeout = '3s';
drop function if exists public.licitacao_instrumento_detalhe(uuid);   -- a leitura da página (licitacoes_instrumentos_l3a_leitura.sql)
drop function if exists public.licitacao_instrumentos_saldos();
drop function if exists public.licitacao_empenho_cancelar(uuid, text, timestamptz);
drop function if exists public.licitacao_empenho_gravar(uuid, jsonb, timestamptz);
drop function if exists public.licitacao_itens_gravar(uuid, jsonb);
drop function if exists public.licitacao_instrumento_anotar(uuid, jsonb);
drop function if exists public.licitacao_contrato_ator();
drop function if exists public.licitacao_qtd_texto(numeric);
drop table if exists public.licitacao_empenho_itens_valores;
drop table if exists public.licitacao_empenho_itens;
drop table if exists public.licitacao_empenhos;
drop table if exists public.licitacao_instrumento_itens_valores;
drop table if exists public.licitacao_instrumento_itens;
-- as colunas de pessoa dessas tabelas ficam registradas em `pessoa_colunas`; sem a tabela elas não fazem nada, mas dá para limpar:
delete from public.pessoa_colunas where tabela in ('licitacao_instrumento_itens', 'licitacao_empenhos');
-- as entradas "itens", "empenho_registrado", "empenho_alterado" e "empenho_cancelado" que as funções puseram no `historico` dos instrumentos NÃO são removidas (são fatos que aconteceram).
