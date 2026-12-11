-- Recebimento parcial (decisão do Matheus em 11/12/2026: "Lote parcial: entra o que chegou").
-- Até aqui, quando chegava só parte de uma entrega, a janela marcava divergência, nada entrava no estoque e, quando o resto chegava,
-- o segundo recebimento APAGAVA a NF e a quantidade do primeiro na entrega (compras_entregas.numero_nf e quantidade_recebida).
--
-- Agora cada lote que chega antes do último é uma linha aqui: NF, dia, o que chegou de cada item (posição na lista do pedido) e a soma.
-- A entrega (compras_entregas) e o pedido NÃO mudam com o lote parcial: o fornecedor continua "aguardando" na fila, com o selo "Parcial",
-- e o próximo recebimento começa pelo que falta. No recebimento final a entrega leva as NFs e as quantidades somadas e os lotes são encerrados
-- (encerrado_em), para nunca contarem de novo. Nada se apaga: não há direito de apagar, e de atualizar só as duas colunas do encerramento.
-- O estoque (reposição) recebe cada lote na hora, e cada item do lote conta como "chegou" para a Engenharia (compras_chegadas_itens), pela tela.

set local lock_timeout = '4s';

create table if not exists public.compras_recebimentos_parciais (
  id uuid primary key default gen_random_uuid(),
  pedido_id uuid not null references public.pcp_pedidos_compra(id) on delete cascade,
  cotacao_id uuid,                                   -- a cotação do fornecedor (a mesma da entrega); nula no pedido de um fornecedor sem cotação ligada
  fornecedor text not null check (btrim(fornecedor) <> ''),
  numero_nf text not null check (btrim(numero_nf) <> ''),
  dia date not null,
  itens jsonb not null default '[]'::jsonb check (jsonb_typeof(itens) = 'array'),   -- [{ posicao, nome, recebido }]; vazio no pedido sem lista de itens
  quantidade numeric not null check (quantidade > 0),
  observacoes text,
  fotos jsonb not null default '[]'::jsonb check (jsonb_typeof(fotos) = 'array'),
  encerrado_em timestamptz,
  encerrado_por text,
  criado_em timestamptz not null default now(),
  criado_por text,
  criado_por_nome text,
  criado_por_nome_pessoa_id uuid
);
comment on table public.compras_recebimentos_parciais is 'Lotes de um recebimento parcial (11/12/2026): o que chegou antes do último lote de uma entrega. Encerrados no recebimento final; nunca apagados.';

create index if not exists compras_recebimentos_parciais_abertos on public.compras_recebimentos_parciais (pedido_id) where encerrado_em is null;

alter table public.compras_recebimentos_parciais enable row level security;
drop policy if exists etapa17_le on public.compras_recebimentos_parciais;
create policy etapa17_le on public.compras_recebimentos_parciais for select to authenticated using ((select public.esta_logado()));
drop policy if exists etapa17_grava_i on public.compras_recebimentos_parciais;
create policy etapa17_grava_i on public.compras_recebimentos_parciais for insert to authenticated with check ((select public.esta_logado()));
drop policy if exists etapa17_grava_u on public.compras_recebimentos_parciais;
create policy etapa17_grava_u on public.compras_recebimentos_parciais for update to authenticated
  using ((select public.esta_logado())) with check ((select public.esta_logado()));
revoke all on public.compras_recebimentos_parciais from anon, public, authenticated;
grant select, insert on public.compras_recebimentos_parciais to authenticated;
grant update (encerrado_em, encerrado_por) on public.compras_recebimentos_parciais to authenticated;

-- pessoa por ID (renomear o usuário leva o nome novo)
insert into public.pessoa_colunas (tabela, coluna, id_coluna, tipo)
select 'compras_recebimentos_parciais', 'criado_por_nome', 'criado_por_nome_pessoa_id', 'nome'
where not exists (select 1 from public.pessoa_colunas where tabela = 'compras_recebimentos_parciais' and coluna = 'criado_por_nome');
select public.pessoa_aplicar_lote(array['compras_recebimentos_parciais']);
