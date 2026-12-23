-- Desfaz op_d0857_d0858_para_o_fiscal.sql (valores lidos em 17/12/2026, antes do ajuste). Só vale enquanto o Fiscal não emitiu a nota.
do $$
begin
  if exists (select 1 from public.oples where opl in ('D0857.2612', 'D0858.2612') and (data_emissao_nf is not null or status_geral <> 'Aguarda Emissao NF')) then
    raise exception 'Alguma das OPs já andou (nota emitida ou etapa mudada): não reverta por este script';
  end if;

  update public.oples set
    fluxo_entrega = 'somente_servico_terceiro', status_geral = 'Aguardando Servico de Terceiro',
    status_almox = null, status_bom = null, data_liberacao_comercial = null,
    servico_terceiro = true, tipo_servico_terceiro = 'Outro', tipos_servico_terceiro = '["Outro"]'::jsonb, obs_servico_terceiro = 'RADIO'
  where opl = 'D0857.2612';

  update public.oples set
    fluxo_entrega = 'envio_material', tipo_projeto = 'Venda para Envio', status_geral = 'Em Espera PCP',
    status_almox = null, status_bom = null, data_liberacao_comercial = null, frete_responsavel = 'FOB'
  where opl = 'D0858.2612';

  update public.terceiros_servicos set
    status = 'solicitado', status_desde = '2026-12-17T11:06:33.472349+00:00', cancelado_motivo = null, cancelado_em = null, cancelado_por = null
  where numero = 'TS-00334';
end $$;
