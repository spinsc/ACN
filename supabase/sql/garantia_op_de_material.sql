-- OP de garantia: o material que a garantia manda ao cliente anda como uma OP de envio (pedido do Matheus em 11/12/2026, a partir da OS-0075/2026 e da ficha GAR-0002/2026).
--
-- Decisões do Matheus (11/12/2026): a ficha de garantia gera uma OP do tipo "Garantia", valor zero, número "<OP de origem>-G<nº da ficha>", que nasce direto na fila do
-- Almoxarifado (sem PCP), é separada e embalada, vai ao frete e, quando o frete sai, segue ao Fiscal para a nota de remessa em garantia (sem a liberação do Comercial);
-- a OS da ficha, quando quem executa é um terceiro, fica com o SAC (não entra na fila da Adaptação) até o SAC registrar o atendimento já realizado.
--
-- 1) oples.garantia_id: de qual ficha a OP de garantia nasceu (a ficha lista as OPs dela e só encerra com elas entregues ou canceladas). Nula em toda OP que já existia:
--    nenhuma OP é mexida. Sem índice de propósito: a leitura é por ficha, poucas vezes, e um índice em tabela de muitas telas pediria o ensaio de custo.
-- 2) sac_ordens_servico.quem_executa passa a aceitar 'terceiro' (a OS de garantia feita por um terceiro no cliente). Os valores de antes continuam valendo.
set local lock_timeout = '3s';

alter table public.oples
  add column if not exists garantia_id uuid references public.garantia_atendimentos(id) on delete set null;
comment on column public.oples.garantia_id is
  'Ficha de garantia (garantia_atendimentos) de onde nasceu esta OP de garantia (tipo_projeto = Garantia): o material enviado sem cobrança ao cliente. Nula nas OPs de venda. 11/12/2026.';

alter table public.sac_ordens_servico drop constraint if exists sac_os_quem_executa_valido;
alter table public.sac_ordens_servico add constraint sac_os_quem_executa_valido
  check (quem_executa is null or quem_executa = any (array['laboratorio'::text, 'sac'::text, 'terceiro'::text]));
comment on column public.sac_ordens_servico.quem_executa is
  'Quem executa a OS: laboratorio (demanda do Laboratório), sac (o SAC conclui) ou terceiro (garantia feita por um terceiro no cliente: a OS não entra na fila da Adaptação; o SAC registra o atendimento já realizado). 11/12/2026: terceiro.';
