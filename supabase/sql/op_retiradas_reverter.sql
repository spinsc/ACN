-- Desfaz op_retiradas.sql (coleta combinada e carga retirada, item 4.6 do plano do Almoxarifado, 15/12/2026).
-- SÓ ANTES de alguém usar: a tabela guarda o registro de quem retirou cada carga e nada se apaga no sistema; depois de haver registro, o caminho é cancelar a linha (com motivo), não apagar a tabela.
-- Nenhuma OP, frete ou remessa foi tocada pela migração (a tabela não tem chave estrangeira para elas), então não há nada a devolver nelas.
set local lock_timeout = '3s';

drop function if exists public.op_retirada_combinar(jsonb);
drop function if exists public.op_retirada_registrar(jsonb);
drop function if exists public.op_retirada_cancelar(uuid, text);
drop function if exists public.op_retirada_alvo(uuid, uuid, uuid);
drop function if exists public.op_retirada_autor();
drop function if exists public.op_retirada_pode();
-- as colunas de pessoa (criado_por_pessoa_id…) e o gatilho que as mantém saem junto com a tabela; a lista de colunas de pessoa perde as linhas dela
delete from public.pessoa_colunas where tabela = 'op_retiradas';
drop table if exists public.op_retiradas;
