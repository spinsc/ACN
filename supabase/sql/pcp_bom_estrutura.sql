-- PCP 3.4 (PLANO_PCP.md), 18/12/2026, Matheus Spinelli.
-- Guarda o que a estrutura do carro pedia quando a lista de material (bom_itens) foi montada, para avisar "sai este, entra aquele"
-- se a estrutura mudar depois. Nula = ninguém guardou (listas de antes): não avisa. Nenhuma linha existente é mexida.
-- Aplicado em 18/12/2026 (migração pcp_bom_estrutura).
set local lock_timeout = '3s';
alter table public.oples add column if not exists bom_estrutura jsonb;
comment on column public.oples.bom_estrutura is 'PCP 3.4: { em, veiculo_id, linhas }: o material que a estrutura do carro pedia quando a lista (bom_itens) foi montada. Nula = não guardado.';
