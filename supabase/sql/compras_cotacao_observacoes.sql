-- Observações em cada cotação de fornecedor da Mesa de Cotações (pedido do Compras, levado pelo usuário em 30/11/2026).
--
-- Decidido com o usuário: o campo é de CADA cotação (validade da proposta, frete por conta do fornecedor, marca
-- ofertada…), preenchido no formulário "Nova Cotação de Fornecedor" e na correção, e mostrado no cartão da cotação.
-- Não substitui a Área Livre (`area_livre`, editor com imagem e tabela), que continua igual.
--
-- Coluna nova, vazia em todas as cotações que já existem (nenhuma linha é regravada: acrescentar coluna sem valor
-- padrão só muda o cadastro da tabela). A política `etapa17_abas` da tabela (onda 3a) vale para a coluna nova sem
-- mudança. Texto livre, sem limite no banco; a tela limita a 1.000 letras.
--
-- A trava curta faz a migração desistir, em vez de enfileirar as telas, se a tabela estiver ocupada.
set local lock_timeout = '3s';

alter table public.pcp_cotacoes_fornecedores add column if not exists observacoes text;

comment on column public.pcp_cotacoes_fornecedores.observacoes is
  'Observações da cotação, digitadas pelo comprador na Mesa de Cotações (30/11/2026). Nula = ninguém escreveu.';

-- Para desfazer: supabase/sql/compras_cotacao_observacoes_reverter.sql
