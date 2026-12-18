-- D0857.2612 e D0858.2612 (Detech): pedido do Matheus em 17/12/2026.
-- A venda já foi executada e entregue e falta só emitir a nota: as duas passam a Adaptação na matriz, concluídas, direto para o Fiscal.
-- O serviço de terceiro da D0857 (TS-00334) nunca existiu (a OP nasceu como "Somente serviço de terceiro" por engano) e é cancelado, não apagado.
-- Desfazer: op_d0857_d0858_para_o_fiscal_reverter.sql.
do $$
declare
  v_quem uuid;
  v_n int;
begin
  select auth_id into v_quem from public.auth_usuarios where id = '7484361a-59db-493e-b670-160ec272a784';   -- MATHEUS SPINELLI (id interno de usuário, não é chave) gitleaks:allow
  perform set_config('request.jwt.claims', json_build_object('sub', v_quem, 'role', 'authenticated')::text, true);
  perform set_config('lock_timeout', '3s', true);

  perform 1 from public.oples where id in ('f1e850f9-027b-4ba3-af1e-e7f3ec0de4a4', '25d87bc0-c653-4d66-9222-18f262de1e99') for update;
  select count(*) into v_n from public.oples
   where excluida_em is null and data_emissao_nf is null and fat_antecipado_em is not null
     and ((opl = 'D0857.2612' and status_geral = 'Aguardando Servico de Terceiro' and fluxo_entrega = 'somente_servico_terceiro')
       or (opl = 'D0858.2612' and status_geral = 'Em Espera PCP' and fluxo_entrega = 'envio_material'));
  if v_n <> 2 then raise exception 'As OPs mudaram desde a leitura (% de 2): nada foi gravado', v_n; end if;

  perform public.terceiros_cancelar(array['8aa20097-3e2f-4446-84c4-996bd6bf641e']::uuid[],
    'O serviço de terceiro nunca existiu: a OP foi aberta como somente serviço de terceiro por engano', 'solicitado');

  -- a D0858 não passou pelo PCP: sem isto o indicador do PCP contaria um tempo que não houve
  update public.oples set pcp_entrou_em = null where opl = 'D0858.2612';

  insert into public.logs_movimentacao_opl (opl_id, numero_opl, setor, evento, status_anterior, status_novo, usuario_nome, data_hora)
  select id, opl, 'Admin',
    'Venda já executada e entregue, falta só a nota: OP ajustada para Adaptação na matriz'
    || case when opl = 'D0857.2612' then ', sem serviço de terceiro (TS-00334 cancelado)' else '' end
    || ', concluída e enviada ao Fiscal para emissão da nota.',
    status_geral, 'Aguarda Emissao NF', 'MATHEUS SPINELLI', now()
  from public.oples where opl in ('D0857.2612', 'D0858.2612');

  update public.oples set
    fluxo_entrega = 'adaptacao_matriz',
    tipo_projeto = 'Transformacao Veicular Ostensiva',
    status_geral = 'Aguarda Emissao NF',
    status_almox = 'Kit OK',
    status_bom = 'BOM Liberado',
    data_liberacao_comercial = fat_antecipado_em,
    servico_terceiro = false, tipo_servico_terceiro = null, tipos_servico_terceiro = '[]'::jsonb, obs_servico_terceiro = null,
    frete_responsavel = null,
    data_atualizacao = now()
  where opl in ('D0857.2612', 'D0858.2612');
end $$;
