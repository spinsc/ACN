// GERADO por ferramentas/tipagem/gerar_tipos_banco.cjs — NÃO editar à mão. Fatia "formacao" do esquema do banco (só nomes e tipos de coluna).
// Para mudar o que entra aqui: ferramentas/tipagem/fatias_do_banco.json. Para atualizar depois de uma migração: ver o começo do gerador.
export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      oples: {
        Row: {
          almox_falta_material: string | null
          almox_horas_na_fila: number | null
          almox_motivo_espera: string | null
          almox_motivo_obs: string | null
          almox_observacoes: string | null
          almox_tem_pendencia: boolean | null
          assinatura_cq_url: string | null
          atualizado_por: string | null
          bom: string | null
          bom_especificacao: string | null
          bom_estrutura: any
          bom_itens: any
          bom_liberada_em: string | null
          bom_liberado: boolean | null
          boxes: string[] | null
          boxes_historico: any
          canal_venda: string | null
          cancel_pedido_em: string | null
          cancel_pedido_motivo: string | null
          cancel_pedido_por_id: string | null
          categoria_servico: string | null
          centro_custo: string | null
          chassi: string | null
          cliente_documento: string | null
          cliente_final: string | null
          cliente_id: string | null
          cliente_nome: string | null
          cliente_nome_norm: string | null
          cliente_recebeu_nome: string | null
          cnpj_faturamento: string | null
          composicao_comercial: any
          cq_auditor: string | null
          cq_auditor_pessoa_id: string | null
          criado_por: string | null
          criado_por_nome: string | null
          criado_por_nome_pessoa_id: string | null
          criado_por_pessoa_id: string | null
          criado_por_setor: string | null
          crm_oportunidade_id: string | null
          data_aceite_cliente: string | null
          data_agendamento_manutencao: string | null
          data_atualizacao: string | null
          data_chegada_pcp: string | null
          data_chegada_veiculo: string | null
          data_conclusao_producao: string | null
          data_cq: string | null
          data_criacao: string | null
          data_emissao_nf: string | null
          data_entrada: string
          data_entrada_cq: string | null
          data_entrega: string | null
          data_fim_lead_time: string | null
          data_fim_processo: string | null
          data_fim_producao: string | null
          data_inicio_engenharia: string | null
          data_inicio_lead_time: string | null
          data_inicio_processo: string | null
          data_inicio_producao: string | null
          data_inicio_retrabalho: string | null
          data_kiting: string | null
          data_liberacao_almox: string | null
          data_liberacao_bom: string | null
          data_liberacao_comercial: string | null
          data_liberacao_engenharia: string | null
          data_liberacao_entrega: string | null
          data_liberacao_pcp: string | null
          data_nf: string | null
          data_pausa: string | null
          data_prevista_entrega: string | null
          data_prometida: string | null
          data_qualidade: string | null
          data_recebimento_almox: string | null
          data_recebimento_engenharia: string | null
          data_recebimento_pcp: string | null
          destino_bairro: string | null
          destino_cep: string | null
          destino_cidade: string | null
          destino_complemento: string | null
          destino_destinatario: string | null
          destino_logradouro: string | null
          destino_numero: string | null
          destino_telefone: string | null
          destino_uf: string | null
          detalhes_pendencia: string | null
          devolucao_comercial: any
          devolucao_pcp: any
          edital: string | null
          envio_obs: string | null
          envio_partes: any
          equipe_id: string | null
          equipe_nome: string | null
          especificacoes: string | null
          estagio_producao: string | null
          excluida_desligado: any
          excluida_em: string | null
          excluida_motivo: string | null
          excluida_por: string | null
          excluida_por_pessoa_id: string | null
          excluida_status_anterior: string | null
          fat_antecipado_em: string | null
          fat_antecipado_motivo: string | null
          fat_antecipado_por: string | null
          fat_antecipado_por_pessoa_id: string | null
          faturamento_empresa: string | null
          faturamento_empresa_servico: string | null
          fiscal_nome: string | null
          fluxo_entrega: string | null
          fotos_veiculo: any
          frete_responsavel: string | null
          frete_responsavel_pessoa_id: string | null
          garantia_id: string | null
          id: string
          is_demanda_direta_engenharia: boolean | null
          item_envio: boolean | null
          itens_vendidos: any
          kit_conferencia: any
          kit_itens: any
          kit_nome: string | null
          kit_produto_id: string | null
          kiting_eletrica: boolean | null
          kiting_estrutura: boolean | null
          kiting_fixadores: boolean | null
          kiting_hidraulica: boolean | null
          lead_time_total_horas: number | null
          liberacoes: any
          liberado_com_pendencia: boolean | null
          liberado_divulgacao: boolean | null
          liberado_producao_por: string | null
          liberado_producao_por_pessoa_id: string | null
          licitacao_id: string | null
          local_instalacao: string | null
          logs_engenharia: any
          logs_operacionais_tracking: any
          modelo: string | null
          modelo_norm: string | null
          modo_execucao: string | null
          motivo_rejeicao: string | null
          nao_conformidades_cq: string | null
          nfe: string | null
          numero_nf: string | null
          numero_nf_servico: string | null
          obs_almox: string | null
          obs_devolucao: string | null
          obs_devolucao_pcp: string | null
          obs_devolucao_producao: string | null
          obs_fiscal: string | null
          obs_liberacao_bom: string | null
          obs_reprovacao_cq: string | null
          obs_servico_terceiro: string | null
          observacoes_atencao: string | null
          observacoes_comercial: string | null
          observacoes_cq: string | null
          observacoes_faturamento: string | null
          opl: string
          opl_norm: string | null
          origem_venda: string | null
          partes_adaptacao: any
          pausa_comercial_em: string | null
          pausa_comercial_motivo: string | null
          pausa_comercial_por: string | null
          pausa_comercial_por_pessoa_id: string | null
          pausado: boolean | null
          pcp_entrou_em: string | null
          pcp_horas_ate_kiting: number | null
          pcp_horas_ate_producao: number | null
          pcp_kiting_em: string | null
          pcp_motivo_espera: string | null
          pcp_motivo_obs: string | null
          pcp_pausa_horas: number | null
          pcp_producao_em: string | null
          pendencia_almoxarifado: boolean | null
          pendencias_abertas: any
          pendencias_kit: any
          pendencias_setores: any
          periodo_agendamento: string | null
          placa: string | null
          prazo_dias_apos_chegada: number | null
          prazo_entrega_comercial: string | null
          prazo_entrega_producao: string | null
          prazo_garantia: string | null
          prioridade_dia: number | null
          prometida_dias: number | null
          proposta: string | null
          quantidade: number | null
          quantidade_ajustes_abertos: number | null
          razao_social_faturamento: string | null
          responsavel_almox: string | null
          responsavel_almox_pessoa_id: string | null
          responsavel_comercial: string | null
          responsavel_comercial_pessoa_id: string | null
          responsavel_engenharia: string | null
          responsavel_engenharia_pessoa_id: string | null
          responsavel_entrega: string | null
          responsavel_entrega_pessoa_id: string | null
          responsavel_fiscal: string | null
          responsavel_fiscal_pessoa_id: string | null
          responsavel_producao: string | null
          responsavel_producao_pessoa_id: string | null
          responsavel_qualidade: string | null
          responsavel_qualidade_pessoa_id: string | null
          resultado_cq: string | null
          resumo_servicos: string | null
          retornado_da_producao: boolean | null
          retrabalho: boolean | null
          saida_conjunta_id: string | null
          saida_conjunta_pronta_em: string | null
          seriais_equipamentos: string | null
          seriais_itens: any
          serralheria_status: string | null
          servico_terceiro: boolean | null
          setores_com_pendencia: string[] | null
          somar_frete: boolean | null
          status_almox: string | null
          status_almoxarifado: string | null
          status_bom: string | null
          status_engenharia: string | null
          status_fiscal: string | null
          status_geral: string | null
          status_kiting: string | null
          status_logistica: string | null
          status_pcp: string | null
          status_producao: string | null
          status_qualidade: string | null
          tecnico: string | null
          tecnico_pessoa_id: string | null
          tecnico_producao_2_id: string | null
          tecnico_producao_2_nome: string | null
          tecnico_producao_2_nome_pessoa_id: string | null
          tecnico_producao_id: string | null
          tecnicos_producao: any
          tem_ajustes_abertos: boolean | null
          tem_mo_adaptacao: boolean
          tem_mo_serralheria: boolean
          tem_pendencia_almoxarifado: boolean | null
          tem_pendencia_chicotes: boolean | null
          tem_pendencia_compras: boolean | null
          tem_pendencia_laboratorio: boolean | null
          tem_pendencia_serralheria: boolean | null
          tempo_almox_horas: number | null
          tempo_almoxarifado_horas: number | null
          tempo_chicotes_horas: number | null
          tempo_compras_horas: number | null
          tempo_engenharia_horas: number | null
          tempo_fiscal_horas: number | null
          tempo_laboratorio_horas: number | null
          tempo_logistica_horas: number | null
          tempo_pausado_horas: number | null
          tempo_pcp_horas: number | null
          tempo_producao_horas: number | null
          tempo_qualidade_horas: number | null
          tempo_retrabalho_horas: number | null
          tempo_serralheria_horas: number | null
          tipo_op: string | null
          tipo_projeto: string | null
          tipo_servico_terceiro: string | null
          tipos_servico_terceiro: any
          ts_bom: string | null
          ts_entrada: string | null
          ts_faturamento_lib: string | null
          ts_fim_checklist: string | null
          ts_fim_prod: string | null
          ts_inicio_prod: string | null
          ts_kiting_fim: string | null
          ts_nf: string | null
          ts_sol_checklist: string | null
          ts_sol_kiting: string | null
          updated_at: string | null
          usuario_liberacao_almox: string | null
          usuario_liberacao_almox_pessoa_id: string | null
          usuario_liberacao_bom: string | null
          usuario_liberacao_bom_pessoa_id: string | null
          usuario_liberacao_engenharia: string | null
          usuario_liberacao_engenharia_pessoa_id: string | null
          usuario_liberacao_pcp: string | null
          usuario_liberacao_pcp_pessoa_id: string | null
          valor_mao_de_obra: number | null
          valor_mao_de_obra_serralheria: number | null
          valor_total: number | null
          veiculo: string | null
          veiculo_chegou_em: string | null
          veiculo_chegou_por: string | null
          veiculo_chegou_por_pessoa_id: string | null
          veiculo_id: string | null
          veiculo_norm: string | null
          veio_com_bypass: boolean | null
          vendedor: string | null
          vendedor_pessoa_id: string | null
          op_motivo_nao_pausa: string | null
          op_saida_conjunta_destino: string | null
          op_saida_conjunta_estado: string | null
          op_saida_conjunta_fluxo: string | null
          op_saida_conjunta_motivo: string | null
          op_valor_congelado: boolean | null
        }
        ComputedFields:
          | "op_motivo_nao_pausa"
          | "op_saida_conjunta_destino"
          | "op_saida_conjunta_estado"
          | "op_saida_conjunta_fluxo"
          | "op_saida_conjunta_motivo"
          | "op_valor_congelado"
        Insert: {
          almox_falta_material?: string | null
          almox_horas_na_fila?: number | null
          almox_motivo_espera?: string | null
          almox_motivo_obs?: string | null
          almox_observacoes?: string | null
          almox_tem_pendencia?: boolean | null
          assinatura_cq_url?: string | null
          atualizado_por?: string | null
          bom?: string | null
          bom_especificacao?: string | null
          bom_estrutura?: any
          bom_itens?: any
          bom_liberada_em?: string | null
          bom_liberado?: boolean | null
          boxes?: string[] | null
          boxes_historico?: any
          canal_venda?: string | null
          cancel_pedido_em?: string | null
          cancel_pedido_motivo?: string | null
          cancel_pedido_por_id?: string | null
          categoria_servico?: string | null
          centro_custo?: string | null
          chassi?: string | null
          cliente_documento?: string | null
          cliente_final?: string | null
          cliente_id?: string | null
          cliente_nome?: string | null
          cliente_nome_norm?: string | null
          cliente_recebeu_nome?: string | null
          cnpj_faturamento?: string | null
          composicao_comercial?: any
          cq_auditor?: string | null
          cq_auditor_pessoa_id?: string | null
          criado_por?: string | null
          criado_por_nome?: string | null
          criado_por_nome_pessoa_id?: string | null
          criado_por_pessoa_id?: string | null
          criado_por_setor?: string | null
          crm_oportunidade_id?: string | null
          data_aceite_cliente?: string | null
          data_agendamento_manutencao?: string | null
          data_atualizacao?: string | null
          data_chegada_pcp?: string | null
          data_chegada_veiculo?: string | null
          data_conclusao_producao?: string | null
          data_cq?: string | null
          data_criacao?: string | null
          data_emissao_nf?: string | null
          data_entrada?: string
          data_entrada_cq?: string | null
          data_entrega?: string | null
          data_fim_lead_time?: string | null
          data_fim_processo?: string | null
          data_fim_producao?: string | null
          data_inicio_engenharia?: string | null
          data_inicio_lead_time?: string | null
          data_inicio_processo?: string | null
          data_inicio_producao?: string | null
          data_inicio_retrabalho?: string | null
          data_kiting?: string | null
          data_liberacao_almox?: string | null
          data_liberacao_bom?: string | null
          data_liberacao_comercial?: string | null
          data_liberacao_engenharia?: string | null
          data_liberacao_entrega?: string | null
          data_liberacao_pcp?: string | null
          data_nf?: string | null
          data_pausa?: string | null
          data_prevista_entrega?: string | null
          data_prometida?: string | null
          data_qualidade?: string | null
          data_recebimento_almox?: string | null
          data_recebimento_engenharia?: string | null
          data_recebimento_pcp?: string | null
          destino_bairro?: string | null
          destino_cep?: string | null
          destino_cidade?: string | null
          destino_complemento?: string | null
          destino_destinatario?: string | null
          destino_logradouro?: string | null
          destino_numero?: string | null
          destino_telefone?: string | null
          destino_uf?: string | null
          detalhes_pendencia?: string | null
          devolucao_comercial?: any
          devolucao_pcp?: any
          edital?: string | null
          envio_obs?: string | null
          envio_partes?: any
          equipe_id?: string | null
          equipe_nome?: string | null
          especificacoes?: string | null
          estagio_producao?: string | null
          excluida_desligado?: any
          excluida_em?: string | null
          excluida_motivo?: string | null
          excluida_por?: string | null
          excluida_por_pessoa_id?: string | null
          excluida_status_anterior?: string | null
          fat_antecipado_em?: string | null
          fat_antecipado_motivo?: string | null
          fat_antecipado_por?: string | null
          fat_antecipado_por_pessoa_id?: string | null
          faturamento_empresa?: string | null
          faturamento_empresa_servico?: string | null
          fiscal_nome?: string | null
          fluxo_entrega?: string | null
          fotos_veiculo?: any
          frete_responsavel?: string | null
          frete_responsavel_pessoa_id?: string | null
          garantia_id?: string | null
          id?: string
          is_demanda_direta_engenharia?: boolean | null
          item_envio?: boolean | null
          itens_vendidos?: any
          kit_conferencia?: any
          kit_itens?: any
          kit_nome?: string | null
          kit_produto_id?: string | null
          kiting_eletrica?: boolean | null
          kiting_estrutura?: boolean | null
          kiting_fixadores?: boolean | null
          kiting_hidraulica?: boolean | null
          lead_time_total_horas?: number | null
          liberacoes?: any
          liberado_com_pendencia?: boolean | null
          liberado_divulgacao?: boolean | null
          liberado_producao_por?: string | null
          liberado_producao_por_pessoa_id?: string | null
          licitacao_id?: string | null
          local_instalacao?: string | null
          logs_engenharia?: any
          logs_operacionais_tracking?: any
          modelo?: string | null
          modelo_norm?: string | null
          modo_execucao?: string | null
          motivo_rejeicao?: string | null
          nao_conformidades_cq?: string | null
          nfe?: string | null
          numero_nf?: string | null
          numero_nf_servico?: string | null
          obs_almox?: string | null
          obs_devolucao?: string | null
          obs_devolucao_pcp?: string | null
          obs_devolucao_producao?: string | null
          obs_fiscal?: string | null
          obs_liberacao_bom?: string | null
          obs_reprovacao_cq?: string | null
          obs_servico_terceiro?: string | null
          observacoes_atencao?: string | null
          observacoes_comercial?: string | null
          observacoes_cq?: string | null
          observacoes_faturamento?: string | null
          opl: string
          opl_norm?: string | null
          origem_venda?: string | null
          partes_adaptacao?: any
          pausa_comercial_em?: string | null
          pausa_comercial_motivo?: string | null
          pausa_comercial_por?: string | null
          pausa_comercial_por_pessoa_id?: string | null
          pausado?: boolean | null
          pcp_entrou_em?: string | null
          pcp_horas_ate_kiting?: number | null
          pcp_horas_ate_producao?: number | null
          pcp_kiting_em?: string | null
          pcp_motivo_espera?: string | null
          pcp_motivo_obs?: string | null
          pcp_pausa_horas?: number | null
          pcp_producao_em?: string | null
          pendencia_almoxarifado?: boolean | null
          pendencias_abertas?: any
          pendencias_kit?: any
          pendencias_setores?: any
          periodo_agendamento?: string | null
          placa?: string | null
          prazo_dias_apos_chegada?: number | null
          prazo_entrega_comercial?: string | null
          prazo_entrega_producao?: string | null
          prazo_garantia?: string | null
          prioridade_dia?: number | null
          prometida_dias?: number | null
          proposta?: string | null
          quantidade?: number | null
          quantidade_ajustes_abertos?: number | null
          razao_social_faturamento?: string | null
          responsavel_almox?: string | null
          responsavel_almox_pessoa_id?: string | null
          responsavel_comercial?: string | null
          responsavel_comercial_pessoa_id?: string | null
          responsavel_engenharia?: string | null
          responsavel_engenharia_pessoa_id?: string | null
          responsavel_entrega?: string | null
          responsavel_entrega_pessoa_id?: string | null
          responsavel_fiscal?: string | null
          responsavel_fiscal_pessoa_id?: string | null
          responsavel_producao?: string | null
          responsavel_producao_pessoa_id?: string | null
          responsavel_qualidade?: string | null
          responsavel_qualidade_pessoa_id?: string | null
          resultado_cq?: string | null
          resumo_servicos?: string | null
          retornado_da_producao?: boolean | null
          retrabalho?: boolean | null
          saida_conjunta_id?: string | null
          saida_conjunta_pronta_em?: string | null
          seriais_equipamentos?: string | null
          seriais_itens?: any
          serralheria_status?: string | null
          servico_terceiro?: boolean | null
          setores_com_pendencia?: string[] | null
          somar_frete?: boolean | null
          status_almox?: string | null
          status_almoxarifado?: string | null
          status_bom?: string | null
          status_engenharia?: string | null
          status_fiscal?: string | null
          status_geral?: string | null
          status_kiting?: string | null
          status_logistica?: string | null
          status_pcp?: string | null
          status_producao?: string | null
          status_qualidade?: string | null
          tecnico?: string | null
          tecnico_pessoa_id?: string | null
          tecnico_producao_2_id?: string | null
          tecnico_producao_2_nome?: string | null
          tecnico_producao_2_nome_pessoa_id?: string | null
          tecnico_producao_id?: string | null
          tecnicos_producao?: any
          tem_ajustes_abertos?: boolean | null
          tem_mo_adaptacao?: boolean
          tem_mo_serralheria?: boolean
          tem_pendencia_almoxarifado?: boolean | null
          tem_pendencia_chicotes?: boolean | null
          tem_pendencia_compras?: boolean | null
          tem_pendencia_laboratorio?: boolean | null
          tem_pendencia_serralheria?: boolean | null
          tempo_almox_horas?: number | null
          tempo_almoxarifado_horas?: number | null
          tempo_chicotes_horas?: number | null
          tempo_compras_horas?: number | null
          tempo_engenharia_horas?: number | null
          tempo_fiscal_horas?: number | null
          tempo_laboratorio_horas?: number | null
          tempo_logistica_horas?: number | null
          tempo_pausado_horas?: number | null
          tempo_pcp_horas?: number | null
          tempo_producao_horas?: number | null
          tempo_qualidade_horas?: number | null
          tempo_retrabalho_horas?: number | null
          tempo_serralheria_horas?: number | null
          tipo_op?: string | null
          tipo_projeto?: string | null
          tipo_servico_terceiro?: string | null
          tipos_servico_terceiro?: any
          ts_bom?: string | null
          ts_entrada?: string | null
          ts_faturamento_lib?: string | null
          ts_fim_checklist?: string | null
          ts_fim_prod?: string | null
          ts_inicio_prod?: string | null
          ts_kiting_fim?: string | null
          ts_nf?: string | null
          ts_sol_checklist?: string | null
          ts_sol_kiting?: string | null
          updated_at?: string | null
          usuario_liberacao_almox?: string | null
          usuario_liberacao_almox_pessoa_id?: string | null
          usuario_liberacao_bom?: string | null
          usuario_liberacao_bom_pessoa_id?: string | null
          usuario_liberacao_engenharia?: string | null
          usuario_liberacao_engenharia_pessoa_id?: string | null
          usuario_liberacao_pcp?: string | null
          usuario_liberacao_pcp_pessoa_id?: string | null
          valor_mao_de_obra?: number | null
          valor_mao_de_obra_serralheria?: number | null
          valor_total?: number | null
          veiculo?: string | null
          veiculo_chegou_em?: string | null
          veiculo_chegou_por?: string | null
          veiculo_chegou_por_pessoa_id?: string | null
          veiculo_id?: string | null
          veiculo_norm?: string | null
          veio_com_bypass?: boolean | null
          vendedor?: string | null
          vendedor_pessoa_id?: string | null
        }
        Update: {
          almox_falta_material?: string | null
          almox_horas_na_fila?: number | null
          almox_motivo_espera?: string | null
          almox_motivo_obs?: string | null
          almox_observacoes?: string | null
          almox_tem_pendencia?: boolean | null
          assinatura_cq_url?: string | null
          atualizado_por?: string | null
          bom?: string | null
          bom_especificacao?: string | null
          bom_estrutura?: any
          bom_itens?: any
          bom_liberada_em?: string | null
          bom_liberado?: boolean | null
          boxes?: string[] | null
          boxes_historico?: any
          canal_venda?: string | null
          cancel_pedido_em?: string | null
          cancel_pedido_motivo?: string | null
          cancel_pedido_por_id?: string | null
          categoria_servico?: string | null
          centro_custo?: string | null
          chassi?: string | null
          cliente_documento?: string | null
          cliente_final?: string | null
          cliente_id?: string | null
          cliente_nome?: string | null
          cliente_nome_norm?: string | null
          cliente_recebeu_nome?: string | null
          cnpj_faturamento?: string | null
          composicao_comercial?: any
          cq_auditor?: string | null
          cq_auditor_pessoa_id?: string | null
          criado_por?: string | null
          criado_por_nome?: string | null
          criado_por_nome_pessoa_id?: string | null
          criado_por_pessoa_id?: string | null
          criado_por_setor?: string | null
          crm_oportunidade_id?: string | null
          data_aceite_cliente?: string | null
          data_agendamento_manutencao?: string | null
          data_atualizacao?: string | null
          data_chegada_pcp?: string | null
          data_chegada_veiculo?: string | null
          data_conclusao_producao?: string | null
          data_cq?: string | null
          data_criacao?: string | null
          data_emissao_nf?: string | null
          data_entrada?: string
          data_entrada_cq?: string | null
          data_entrega?: string | null
          data_fim_lead_time?: string | null
          data_fim_processo?: string | null
          data_fim_producao?: string | null
          data_inicio_engenharia?: string | null
          data_inicio_lead_time?: string | null
          data_inicio_processo?: string | null
          data_inicio_producao?: string | null
          data_inicio_retrabalho?: string | null
          data_kiting?: string | null
          data_liberacao_almox?: string | null
          data_liberacao_bom?: string | null
          data_liberacao_comercial?: string | null
          data_liberacao_engenharia?: string | null
          data_liberacao_entrega?: string | null
          data_liberacao_pcp?: string | null
          data_nf?: string | null
          data_pausa?: string | null
          data_prevista_entrega?: string | null
          data_prometida?: string | null
          data_qualidade?: string | null
          data_recebimento_almox?: string | null
          data_recebimento_engenharia?: string | null
          data_recebimento_pcp?: string | null
          destino_bairro?: string | null
          destino_cep?: string | null
          destino_cidade?: string | null
          destino_complemento?: string | null
          destino_destinatario?: string | null
          destino_logradouro?: string | null
          destino_numero?: string | null
          destino_telefone?: string | null
          destino_uf?: string | null
          detalhes_pendencia?: string | null
          devolucao_comercial?: any
          devolucao_pcp?: any
          edital?: string | null
          envio_obs?: string | null
          envio_partes?: any
          equipe_id?: string | null
          equipe_nome?: string | null
          especificacoes?: string | null
          estagio_producao?: string | null
          excluida_desligado?: any
          excluida_em?: string | null
          excluida_motivo?: string | null
          excluida_por?: string | null
          excluida_por_pessoa_id?: string | null
          excluida_status_anterior?: string | null
          fat_antecipado_em?: string | null
          fat_antecipado_motivo?: string | null
          fat_antecipado_por?: string | null
          fat_antecipado_por_pessoa_id?: string | null
          faturamento_empresa?: string | null
          faturamento_empresa_servico?: string | null
          fiscal_nome?: string | null
          fluxo_entrega?: string | null
          fotos_veiculo?: any
          frete_responsavel?: string | null
          frete_responsavel_pessoa_id?: string | null
          garantia_id?: string | null
          id?: string
          is_demanda_direta_engenharia?: boolean | null
          item_envio?: boolean | null
          itens_vendidos?: any
          kit_conferencia?: any
          kit_itens?: any
          kit_nome?: string | null
          kit_produto_id?: string | null
          kiting_eletrica?: boolean | null
          kiting_estrutura?: boolean | null
          kiting_fixadores?: boolean | null
          kiting_hidraulica?: boolean | null
          lead_time_total_horas?: number | null
          liberacoes?: any
          liberado_com_pendencia?: boolean | null
          liberado_divulgacao?: boolean | null
          liberado_producao_por?: string | null
          liberado_producao_por_pessoa_id?: string | null
          licitacao_id?: string | null
          local_instalacao?: string | null
          logs_engenharia?: any
          logs_operacionais_tracking?: any
          modelo?: string | null
          modelo_norm?: string | null
          modo_execucao?: string | null
          motivo_rejeicao?: string | null
          nao_conformidades_cq?: string | null
          nfe?: string | null
          numero_nf?: string | null
          numero_nf_servico?: string | null
          obs_almox?: string | null
          obs_devolucao?: string | null
          obs_devolucao_pcp?: string | null
          obs_devolucao_producao?: string | null
          obs_fiscal?: string | null
          obs_liberacao_bom?: string | null
          obs_reprovacao_cq?: string | null
          obs_servico_terceiro?: string | null
          observacoes_atencao?: string | null
          observacoes_comercial?: string | null
          observacoes_cq?: string | null
          observacoes_faturamento?: string | null
          opl?: string
          opl_norm?: string | null
          origem_venda?: string | null
          partes_adaptacao?: any
          pausa_comercial_em?: string | null
          pausa_comercial_motivo?: string | null
          pausa_comercial_por?: string | null
          pausa_comercial_por_pessoa_id?: string | null
          pausado?: boolean | null
          pcp_entrou_em?: string | null
          pcp_horas_ate_kiting?: number | null
          pcp_horas_ate_producao?: number | null
          pcp_kiting_em?: string | null
          pcp_motivo_espera?: string | null
          pcp_motivo_obs?: string | null
          pcp_pausa_horas?: number | null
          pcp_producao_em?: string | null
          pendencia_almoxarifado?: boolean | null
          pendencias_abertas?: any
          pendencias_kit?: any
          pendencias_setores?: any
          periodo_agendamento?: string | null
          placa?: string | null
          prazo_dias_apos_chegada?: number | null
          prazo_entrega_comercial?: string | null
          prazo_entrega_producao?: string | null
          prazo_garantia?: string | null
          prioridade_dia?: number | null
          prometida_dias?: number | null
          proposta?: string | null
          quantidade?: number | null
          quantidade_ajustes_abertos?: number | null
          razao_social_faturamento?: string | null
          responsavel_almox?: string | null
          responsavel_almox_pessoa_id?: string | null
          responsavel_comercial?: string | null
          responsavel_comercial_pessoa_id?: string | null
          responsavel_engenharia?: string | null
          responsavel_engenharia_pessoa_id?: string | null
          responsavel_entrega?: string | null
          responsavel_entrega_pessoa_id?: string | null
          responsavel_fiscal?: string | null
          responsavel_fiscal_pessoa_id?: string | null
          responsavel_producao?: string | null
          responsavel_producao_pessoa_id?: string | null
          responsavel_qualidade?: string | null
          responsavel_qualidade_pessoa_id?: string | null
          resultado_cq?: string | null
          resumo_servicos?: string | null
          retornado_da_producao?: boolean | null
          retrabalho?: boolean | null
          saida_conjunta_id?: string | null
          saida_conjunta_pronta_em?: string | null
          seriais_equipamentos?: string | null
          seriais_itens?: any
          serralheria_status?: string | null
          servico_terceiro?: boolean | null
          setores_com_pendencia?: string[] | null
          somar_frete?: boolean | null
          status_almox?: string | null
          status_almoxarifado?: string | null
          status_bom?: string | null
          status_engenharia?: string | null
          status_fiscal?: string | null
          status_geral?: string | null
          status_kiting?: string | null
          status_logistica?: string | null
          status_pcp?: string | null
          status_producao?: string | null
          status_qualidade?: string | null
          tecnico?: string | null
          tecnico_pessoa_id?: string | null
          tecnico_producao_2_id?: string | null
          tecnico_producao_2_nome?: string | null
          tecnico_producao_2_nome_pessoa_id?: string | null
          tecnico_producao_id?: string | null
          tecnicos_producao?: any
          tem_ajustes_abertos?: boolean | null
          tem_mo_adaptacao?: boolean
          tem_mo_serralheria?: boolean
          tem_pendencia_almoxarifado?: boolean | null
          tem_pendencia_chicotes?: boolean | null
          tem_pendencia_compras?: boolean | null
          tem_pendencia_laboratorio?: boolean | null
          tem_pendencia_serralheria?: boolean | null
          tempo_almox_horas?: number | null
          tempo_almoxarifado_horas?: number | null
          tempo_chicotes_horas?: number | null
          tempo_compras_horas?: number | null
          tempo_engenharia_horas?: number | null
          tempo_fiscal_horas?: number | null
          tempo_laboratorio_horas?: number | null
          tempo_logistica_horas?: number | null
          tempo_pausado_horas?: number | null
          tempo_pcp_horas?: number | null
          tempo_producao_horas?: number | null
          tempo_qualidade_horas?: number | null
          tempo_retrabalho_horas?: number | null
          tempo_serralheria_horas?: number | null
          tipo_op?: string | null
          tipo_projeto?: string | null
          tipo_servico_terceiro?: string | null
          tipos_servico_terceiro?: any
          ts_bom?: string | null
          ts_entrada?: string | null
          ts_faturamento_lib?: string | null
          ts_fim_checklist?: string | null
          ts_fim_prod?: string | null
          ts_inicio_prod?: string | null
          ts_kiting_fim?: string | null
          ts_nf?: string | null
          ts_sol_checklist?: string | null
          ts_sol_kiting?: string | null
          updated_at?: string | null
          usuario_liberacao_almox?: string | null
          usuario_liberacao_almox_pessoa_id?: string | null
          usuario_liberacao_bom?: string | null
          usuario_liberacao_bom_pessoa_id?: string | null
          usuario_liberacao_engenharia?: string | null
          usuario_liberacao_engenharia_pessoa_id?: string | null
          usuario_liberacao_pcp?: string | null
          usuario_liberacao_pcp_pessoa_id?: string | null
          valor_mao_de_obra?: number | null
          valor_mao_de_obra_serralheria?: number | null
          valor_total?: number | null
          veiculo?: string | null
          veiculo_chegou_em?: string | null
          veiculo_chegou_por?: string | null
          veiculo_chegou_por_pessoa_id?: string | null
          veiculo_id?: string | null
          veiculo_norm?: string | null
          veio_com_bypass?: boolean | null
          vendedor?: string | null
          vendedor_pessoa_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "oples_cancel_pedido_por_id_fkey"
            columns: ["cancel_pedido_por_id"]
            isOneToOne: false
            referencedRelation: "auth_usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "oples_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "oples_faturamento_empresa_servico_fkey"
            columns: ["faturamento_empresa_servico"]
            isOneToOne: false
            referencedRelation: "fiscal_emitentes"
            referencedColumns: ["codigo"]
          },
          {
            foreignKeyName: "oples_garantia_id_fkey"
            columns: ["garantia_id"]
            isOneToOne: false
            referencedRelation: "garantia_atendimentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "oples_kit_produto_id_fkey"
            columns: ["kit_produto_id"]
            isOneToOne: false
            referencedRelation: "cadastro_produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "oples_licitacao_id_fkey"
            columns: ["licitacao_id"]
            isOneToOne: false
            referencedRelation: "licitacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "oples_licitacao_id_fkey"
            columns: ["licitacao_id"]
            isOneToOne: false
            referencedRelation: "licitacoes_basico"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "oples_saida_conjunta_id_fkey"
            columns: ["saida_conjunta_id"]
            isOneToOne: false
            referencedRelation: "op_saidas_conjuntas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "oples_tecnico_producao_id_fkey"
            columns: ["tecnico_producao_id"]
            isOneToOne: false
            referencedRelation: "rh_comissoes"
            referencedColumns: ["operador_id"]
          },
          {
            foreignKeyName: "oples_tecnico_producao_id_fkey"
            columns: ["tecnico_producao_id"]
            isOneToOne: false
            referencedRelation: "rh_funcionarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "oples_tecnico_producao_id_fkey"
            columns: ["tecnico_producao_id"]
            isOneToOne: false
            referencedRelation: "rh_funcionarios_basico"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "oples_veiculo_id_fkey"
            columns: ["veiculo_id"]
            isOneToOne: false
            referencedRelation: "veiculos"
            referencedColumns: ["id"]
          },
        ]
      }
      formacao_precos_tipos: {
        Row: {
          ativo: boolean | null
          criado_em: string | null
          id: string
          nome: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean | null
          criado_em?: string | null
          id?: string
          nome: string
        }
        Update: {
          ativo?: boolean | null
          criado_em?: string | null
          id?: string
          nome?: string
        }
        Relationships: []
      }
      cotacoes_precos: {
        Row: {
          atualizado_em: string
          atualizado_por: string | null
          atualizado_por_pessoa_id: string | null
          criado_em: string | null
          criado_por: string | null
          criado_por_pessoa_id: string | null
          crm_oportunidade_id: string | null
          desconto_maximo_pct: number | null
          empresa: string | null
          excluida_desligado: any
          excluida_em: string | null
          excluida_escopo: string | null
          excluida_motivo: string | null
          excluida_por: string | null
          excluida_por_pessoa_id: string | null
          finalizada_em: string | null
          finalizada_por: string | null
          finalizada_por_nome: string | null
          finalizada_por_nome_pessoa_id: string | null
          finalizada_por_pessoa_id: string | null
          id: string
          itens: any
          licitacao_id: string | null
          nome: string
          numero_cotacao: string | null
          opl_id: string | null
          opl_numero: string | null
          orgao_cliente: string | null
          parametros_globais: any
          plataforma_id: string | null
          setor: string | null
          setor_origem: string | null
          status: string | null
          tipo: string | null
          vencedora: boolean | null
          versao: number | null
          versao_raiz_id: string | null
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          atualizado_por?: string | null
          atualizado_por_pessoa_id?: string | null
          criado_em?: string | null
          criado_por?: string | null
          criado_por_pessoa_id?: string | null
          crm_oportunidade_id?: string | null
          desconto_maximo_pct?: number | null
          empresa?: string | null
          excluida_desligado?: any
          excluida_em?: string | null
          excluida_escopo?: string | null
          excluida_motivo?: string | null
          excluida_por?: string | null
          excluida_por_pessoa_id?: string | null
          finalizada_em?: string | null
          finalizada_por?: string | null
          finalizada_por_nome?: string | null
          finalizada_por_nome_pessoa_id?: string | null
          finalizada_por_pessoa_id?: string | null
          id?: string
          itens?: any
          licitacao_id?: string | null
          nome: string
          numero_cotacao?: string | null
          opl_id?: string | null
          opl_numero?: string | null
          orgao_cliente?: string | null
          parametros_globais?: any
          plataforma_id?: string | null
          setor?: string | null
          setor_origem?: string | null
          status?: string | null
          tipo?: string | null
          vencedora?: boolean | null
          versao?: number | null
          versao_raiz_id?: string | null
        }
        Update: {
          atualizado_em?: string
          atualizado_por?: string | null
          atualizado_por_pessoa_id?: string | null
          criado_em?: string | null
          criado_por?: string | null
          criado_por_pessoa_id?: string | null
          crm_oportunidade_id?: string | null
          desconto_maximo_pct?: number | null
          empresa?: string | null
          excluida_desligado?: any
          excluida_em?: string | null
          excluida_escopo?: string | null
          excluida_motivo?: string | null
          excluida_por?: string | null
          excluida_por_pessoa_id?: string | null
          finalizada_em?: string | null
          finalizada_por?: string | null
          finalizada_por_nome?: string | null
          finalizada_por_nome_pessoa_id?: string | null
          finalizada_por_pessoa_id?: string | null
          id?: string
          itens?: any
          licitacao_id?: string | null
          nome?: string
          numero_cotacao?: string | null
          opl_id?: string | null
          opl_numero?: string | null
          orgao_cliente?: string | null
          parametros_globais?: any
          plataforma_id?: string | null
          setor?: string | null
          setor_origem?: string | null
          status?: string | null
          tipo?: string | null
          vencedora?: boolean | null
          versao?: number | null
          versao_raiz_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "cotacoes_precos_crm_oportunidade_id_fkey"
            columns: ["crm_oportunidade_id"]
            isOneToOne: false
            referencedRelation: "crm_oportunidades"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cotacoes_precos_crm_oportunidade_id_fkey"
            columns: ["crm_oportunidade_id"]
            isOneToOne: false
            referencedRelation: "crm_oportunidades_basico"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cotacoes_precos_licitacao_id_fkey"
            columns: ["licitacao_id"]
            isOneToOne: false
            referencedRelation: "licitacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cotacoes_precos_licitacao_id_fkey"
            columns: ["licitacao_id"]
            isOneToOne: false
            referencedRelation: "licitacoes_basico"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cotacoes_precos_versao_raiz_id_fkey"
            columns: ["versao_raiz_id"]
            isOneToOne: false
            referencedRelation: "cotacoes_precos"
            referencedColumns: ["id"]
          },
        ]
      }
      cadastro_itens: {
        Row: {
          ativo: boolean
          atualizado_em: string
          categoria: string | null
          categoria_estoque_id: string | null
          codigo: string | null
          codigo_norm: string | null
          compra_multiplo: number
          controla_estoque: boolean
          criado_em: string
          criado_por: string | null
          criado_por_pessoa_id: string | null
          custo_embalagem: number | null
          custo_fixo_pct: number
          custo_unit: number
          descricao: string | null
          difal_pct: number
          eh_conjunto_instalacao: boolean
          estoque_atual: number
          estoque_ideal: number | null
          estoque_inacabado: number
          estoque_minimo: number | null
          fornecedor: string | null
          id: string
          imposto_pct: number
          inacabado_ideal: number | null
          inacabado_minimo: number | null
          inclui_item_id: string | null
          ipi_pct: number
          local_estoque: string | null
          marca: string | null
          marca_norm: string | null
          markup_pct: number
          moeda: string
          ncm: string | null
          nome: string
          nome_norm: string | null
          origem_producao: string | null
          servico_acabamento: string | null
          servico_bruto: string | null
          setor_fabricante: string | null
          setor_separacao: string | null
          st_pct: number
          tem_inacabado: boolean
          tem_serial: boolean
          tipo_calculo: string | null
          unidade: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          atualizado_em?: string
          categoria?: string | null
          categoria_estoque_id?: string | null
          codigo?: string | null
          codigo_norm?: string | null
          compra_multiplo?: number
          controla_estoque?: boolean
          criado_em?: string
          criado_por?: string | null
          criado_por_pessoa_id?: string | null
          custo_embalagem?: number | null
          custo_fixo_pct?: number
          custo_unit?: number
          descricao?: string | null
          difal_pct?: number
          eh_conjunto_instalacao?: boolean
          estoque_atual?: number
          estoque_ideal?: number | null
          estoque_inacabado?: number
          estoque_minimo?: number | null
          fornecedor?: string | null
          id?: string
          imposto_pct?: number
          inacabado_ideal?: number | null
          inacabado_minimo?: number | null
          inclui_item_id?: string | null
          ipi_pct?: number
          local_estoque?: string | null
          marca?: string | null
          marca_norm?: string | null
          markup_pct?: number
          moeda?: string
          ncm?: string | null
          nome: string
          nome_norm?: string | null
          origem_producao?: string | null
          servico_acabamento?: string | null
          servico_bruto?: string | null
          setor_fabricante?: string | null
          setor_separacao?: string | null
          st_pct?: number
          tem_inacabado?: boolean
          tem_serial?: boolean
          tipo_calculo?: string | null
          unidade?: string
        }
        Update: {
          ativo?: boolean
          atualizado_em?: string
          categoria?: string | null
          categoria_estoque_id?: string | null
          codigo?: string | null
          codigo_norm?: string | null
          compra_multiplo?: number
          controla_estoque?: boolean
          criado_em?: string
          criado_por?: string | null
          criado_por_pessoa_id?: string | null
          custo_embalagem?: number | null
          custo_fixo_pct?: number
          custo_unit?: number
          descricao?: string | null
          difal_pct?: number
          eh_conjunto_instalacao?: boolean
          estoque_atual?: number
          estoque_ideal?: number | null
          estoque_inacabado?: number
          estoque_minimo?: number | null
          fornecedor?: string | null
          id?: string
          imposto_pct?: number
          inacabado_ideal?: number | null
          inacabado_minimo?: number | null
          inclui_item_id?: string | null
          ipi_pct?: number
          local_estoque?: string | null
          marca?: string | null
          marca_norm?: string | null
          markup_pct?: number
          moeda?: string
          ncm?: string | null
          nome?: string
          nome_norm?: string | null
          origem_producao?: string | null
          servico_acabamento?: string | null
          servico_bruto?: string | null
          setor_fabricante?: string | null
          setor_separacao?: string | null
          st_pct?: number
          tem_inacabado?: boolean
          tem_serial?: boolean
          tipo_calculo?: string | null
          unidade?: string
        }
        Relationships: [
          {
            foreignKeyName: "cadastro_itens_categoria_estoque_id_fkey"
            columns: ["categoria_estoque_id"]
            isOneToOne: false
            referencedRelation: "estoque_categorias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cadastro_itens_inclui_item_id_fkey"
            columns: ["inclui_item_id"]
            isOneToOne: false
            referencedRelation: "cadastro_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cadastro_itens_inclui_item_id_fkey"
            columns: ["inclui_item_id"]
            isOneToOne: false
            referencedRelation: "vw_estoque_disponivel"
            referencedColumns: ["item_id"]
          },
        ]
      }
      cadastro_produtos: {
        Row: {
          ativo: boolean
          atualizado_em: string
          catalogo_url: string | null
          categoria: string | null
          codigo: string | null
          codigo_norm: string | null
          criado_em: string
          criado_por: string | null
          criado_por_pessoa_id: string | null
          custo_fixo_pct: number
          descricao: string | null
          difal_pct: number
          fotos: any
          garantia_meses: number | null
          id: string
          imagem_url: string | null
          imposto_pct: number
          markup_pct: number
          ncm: string | null
          nome: string
          nome_norm: string | null
          observacoes: string | null
          preco_manual: boolean
          preco_venda: number | null
          unidade: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          atualizado_em?: string
          catalogo_url?: string | null
          categoria?: string | null
          codigo?: string | null
          codigo_norm?: string | null
          criado_em?: string
          criado_por?: string | null
          criado_por_pessoa_id?: string | null
          custo_fixo_pct?: number
          descricao?: string | null
          difal_pct?: number
          fotos?: any
          garantia_meses?: number | null
          id?: string
          imagem_url?: string | null
          imposto_pct?: number
          markup_pct?: number
          ncm?: string | null
          nome: string
          nome_norm?: string | null
          observacoes?: string | null
          preco_manual?: boolean
          preco_venda?: number | null
          unidade?: string
        }
        Update: {
          ativo?: boolean
          atualizado_em?: string
          catalogo_url?: string | null
          categoria?: string | null
          codigo?: string | null
          codigo_norm?: string | null
          criado_em?: string
          criado_por?: string | null
          criado_por_pessoa_id?: string | null
          custo_fixo_pct?: number
          descricao?: string | null
          difal_pct?: number
          fotos?: any
          garantia_meses?: number | null
          id?: string
          imagem_url?: string | null
          imposto_pct?: number
          markup_pct?: number
          ncm?: string | null
          nome?: string
          nome_norm?: string | null
          observacoes?: string | null
          preco_manual?: boolean
          preco_venda?: number | null
          unidade?: string
        }
        Relationships: []
      }
      cotacoes_propostas: {
        Row: {
          cotacao_id: string | null
          cotacao_nome: string | null
          criado_em: string | null
          criado_por: string | null
          criado_por_pessoa_id: string | null
          desconto_pct: number | null
          id: string
          observacoes: string | null
          opl_numero: string | null
          prazo_entrega: string | null
          valor_com_desconto: number | null
          valor_total: number | null
        }
        ComputedFields: never
        Insert: {
          cotacao_id?: string | null
          cotacao_nome?: string | null
          criado_em?: string | null
          criado_por?: string | null
          criado_por_pessoa_id?: string | null
          desconto_pct?: number | null
          id?: string
          observacoes?: string | null
          opl_numero?: string | null
          prazo_entrega?: string | null
          valor_com_desconto?: number | null
          valor_total?: number | null
        }
        Update: {
          cotacao_id?: string | null
          cotacao_nome?: string | null
          criado_em?: string | null
          criado_por?: string | null
          criado_por_pessoa_id?: string | null
          desconto_pct?: number | null
          id?: string
          observacoes?: string | null
          opl_numero?: string | null
          prazo_entrega?: string | null
          valor_com_desconto?: number | null
          valor_total?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "cotacoes_propostas_cotacao_id_fkey"
            columns: ["cotacao_id"]
            isOneToOne: false
            referencedRelation: "cotacoes_precos"
            referencedColumns: ["id"]
          },
        ]
      }
      cotacoes_precos_relacionadas: {
        Row: {
          criado_em: string
          criado_por_nome: string | null
          criado_por_nome_pessoa_id: string | null
          raiz_id: string
          raiz_relacionada_id: string
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          criado_por_nome?: string | null
          criado_por_nome_pessoa_id?: string | null
          raiz_id: string
          raiz_relacionada_id: string
        }
        Update: {
          criado_em?: string
          criado_por_nome?: string | null
          criado_por_nome_pessoa_id?: string | null
          raiz_id?: string
          raiz_relacionada_id?: string
        }
        Relationships: []
      }
      cotacoes_precos_vinculos: {
        Row: {
          cotacao_excluida: boolean
          cotacao_id: string
          criado_em: string | null
          id: string
          processo_id: string
          tipo: string
        }
        ComputedFields: never
        Insert: {
          cotacao_excluida?: boolean
          cotacao_id: string
          criado_em?: string | null
          id?: string
          processo_id: string
          tipo: string
        }
        Update: {
          cotacao_excluida?: boolean
          cotacao_id?: string
          criado_em?: string | null
          id?: string
          processo_id?: string
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "cotacoes_precos_vinculos_cotacao_id_fkey"
            columns: ["cotacao_id"]
            isOneToOne: false
            referencedRelation: "cotacoes_precos"
            referencedColumns: ["id"]
          },
        ]
      }
      cotacoes_precos_log: {
        Row: {
          cotacao_id: string | null
          criado_em: string | null
          descricao: string
          id: string
          tipo: string
          usuario_id: string | null
          usuario_nome: string
          usuario_nome_pessoa_id: string | null
        }
        ComputedFields: never
        Insert: {
          cotacao_id?: string | null
          criado_em?: string | null
          descricao: string
          id?: string
          tipo: string
          usuario_id?: string | null
          usuario_nome: string
          usuario_nome_pessoa_id?: string | null
        }
        Update: {
          cotacao_id?: string | null
          criado_em?: string | null
          descricao?: string
          id?: string
          tipo?: string
          usuario_id?: string | null
          usuario_nome?: string
          usuario_nome_pessoa_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "cotacoes_precos_log_cotacao_id_fkey"
            columns: ["cotacao_id"]
            isOneToOne: false
            referencedRelation: "cotacoes_precos"
            referencedColumns: ["id"]
          },
        ]
      }
      plataformas_licitacao: {
        Row: {
          ativo: boolean | null
          criado_em: string | null
          desconto_pct: number | null
          id: string
          nome: string
          retencao_pct: number | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean | null
          criado_em?: string | null
          desconto_pct?: number | null
          id?: string
          nome: string
          retencao_pct?: number | null
        }
        Update: {
          ativo?: boolean | null
          criado_em?: string | null
          desconto_pct?: number | null
          id?: string
          nome?: string
          retencao_pct?: number | null
        }
        Relationships: []
      }
      opl_anexos: {
        Row: {
          criado_em: string | null
          criado_por: string | null
          criado_por_pessoa_id: string | null
          id: string
          nome: string
          opl_id: string
          opl_numero: string
          setor: string
          tipo: string
          url: string
        }
        ComputedFields: never
        Insert: {
          criado_em?: string | null
          criado_por?: string | null
          criado_por_pessoa_id?: string | null
          id?: string
          nome: string
          opl_id: string
          opl_numero: string
          setor: string
          tipo?: string
          url: string
        }
        Update: {
          criado_em?: string | null
          criado_por?: string | null
          criado_por_pessoa_id?: string | null
          id?: string
          nome?: string
          opl_id?: string
          opl_numero?: string
          setor?: string
          tipo?: string
          url?: string
        }
        Relationships: []
      }
      cotacoes_precos_ordens_compra: {
        Row: {
          criado_em: string
          criado_por_nome: string | null
          criado_por_nome_pessoa_id: string | null
          pedido_id: string
          raiz_id: string
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          criado_por_nome?: string | null
          criado_por_nome_pessoa_id?: string | null
          pedido_id: string
          raiz_id: string
        }
        Update: {
          criado_em?: string
          criado_por_nome?: string | null
          criado_por_nome_pessoa_id?: string | null
          pedido_id?: string
          raiz_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "cotacoes_precos_ordens_compra_pedido_id_fkey"
            columns: ["pedido_id"]
            isOneToOne: false
            referencedRelation: "pcp_pedidos_compra"
            referencedColumns: ["id"]
          },
        ]
      }
      pcp_pedidos_compra: {
        Row: {
          alerta_entrega_mencionado_em: string | null
          centro_custo: string | null
          centro_custo_id: string | null
          codigo_antigo: string | null
          coletado_em: string | null
          coletado_por_nome: string | null
          coletado_por_nome_pessoa_id: string | null
          comprador_email: string | null
          comprador_nome: string | null
          comprador_nome_pessoa_id: string | null
          corrigida_em: string | null
          criado_por: string | null
          criado_por_nome: string | null
          criado_por_nome_pessoa_id: string | null
          criado_por_pessoa_id: string | null
          criado_por_setor: string | null
          data_atualizacao: string | null
          data_conclusao: string | null
          data_criacao: string | null
          data_prevista_recebimento: string | null
          data_recebimento_real: string | null
          data_solicitacao: string | null
          demanda_avulsa_id: string | null
          departamento_id: string | null
          descartado_em: string | null
          descartado_por_nome: string | null
          descartado_por_nome_pessoa_id: string | null
          descricao_material: string | null
          devolvida_em: string | null
          empresa: string | null
          forma_recebimento: string | null
          fornecedor: string | null
          id: string
          itens: any
          justificativa_vencedora: string | null
          link_url: string | null
          motivo_descarte: string | null
          motivo_devolucao: string | null
          numero_nf: string | null
          numero_oc: string | null
          numero_pedido: string | null
          observacoes: string | null
          observacoes_compra: string | null
          opl: string | null
          oportunidade_id: string | null
          prazo_entrega: string | null
          prazo_prometido_destino: string | null
          prazo_prometido_entrega: string | null
          quantidade: number | null
          quantidade_comprada: number | null
          quantidade_recebida: number | null
          reprocessos: number
          status_antes_descarte: string | null
          status_antes_devolucao: string | null
          status_compra: string | null
          status_execucao: string | null
          tem_divergencia: boolean | null
          tempo_compra_horas: number | null
          ultima_movimentacao_em: string | null
          valor_compra: number | null
          vencedora_id: string | null
          vencedoras: any
          vinculo_descricao: string | null
          vinculo_id: string | null
          vinculo_tipo: string | null
        }
        ComputedFields: never
        Insert: {
          alerta_entrega_mencionado_em?: string | null
          centro_custo?: string | null
          centro_custo_id?: string | null
          codigo_antigo?: string | null
          coletado_em?: string | null
          coletado_por_nome?: string | null
          coletado_por_nome_pessoa_id?: string | null
          comprador_email?: string | null
          comprador_nome?: string | null
          comprador_nome_pessoa_id?: string | null
          corrigida_em?: string | null
          criado_por?: string | null
          criado_por_nome?: string | null
          criado_por_nome_pessoa_id?: string | null
          criado_por_pessoa_id?: string | null
          criado_por_setor?: string | null
          data_atualizacao?: string | null
          data_conclusao?: string | null
          data_criacao?: string | null
          data_prevista_recebimento?: string | null
          data_recebimento_real?: string | null
          data_solicitacao?: string | null
          demanda_avulsa_id?: string | null
          departamento_id?: string | null
          descartado_em?: string | null
          descartado_por_nome?: string | null
          descartado_por_nome_pessoa_id?: string | null
          descricao_material?: string | null
          devolvida_em?: string | null
          empresa?: string | null
          forma_recebimento?: string | null
          fornecedor?: string | null
          id?: string
          itens?: any
          justificativa_vencedora?: string | null
          link_url?: string | null
          motivo_descarte?: string | null
          motivo_devolucao?: string | null
          numero_nf?: string | null
          numero_oc?: string | null
          numero_pedido?: string | null
          observacoes?: string | null
          observacoes_compra?: string | null
          opl?: string | null
          oportunidade_id?: string | null
          prazo_entrega?: string | null
          prazo_prometido_destino?: string | null
          prazo_prometido_entrega?: string | null
          quantidade?: number | null
          quantidade_comprada?: number | null
          quantidade_recebida?: number | null
          reprocessos?: number
          status_antes_descarte?: string | null
          status_antes_devolucao?: string | null
          status_compra?: string | null
          status_execucao?: string | null
          tem_divergencia?: boolean | null
          tempo_compra_horas?: number | null
          ultima_movimentacao_em?: string | null
          valor_compra?: number | null
          vencedora_id?: string | null
          vencedoras?: any
          vinculo_descricao?: string | null
          vinculo_id?: string | null
          vinculo_tipo?: string | null
        }
        Update: {
          alerta_entrega_mencionado_em?: string | null
          centro_custo?: string | null
          centro_custo_id?: string | null
          codigo_antigo?: string | null
          coletado_em?: string | null
          coletado_por_nome?: string | null
          coletado_por_nome_pessoa_id?: string | null
          comprador_email?: string | null
          comprador_nome?: string | null
          comprador_nome_pessoa_id?: string | null
          corrigida_em?: string | null
          criado_por?: string | null
          criado_por_nome?: string | null
          criado_por_nome_pessoa_id?: string | null
          criado_por_pessoa_id?: string | null
          criado_por_setor?: string | null
          data_atualizacao?: string | null
          data_conclusao?: string | null
          data_criacao?: string | null
          data_prevista_recebimento?: string | null
          data_recebimento_real?: string | null
          data_solicitacao?: string | null
          demanda_avulsa_id?: string | null
          departamento_id?: string | null
          descartado_em?: string | null
          descartado_por_nome?: string | null
          descartado_por_nome_pessoa_id?: string | null
          descricao_material?: string | null
          devolvida_em?: string | null
          empresa?: string | null
          forma_recebimento?: string | null
          fornecedor?: string | null
          id?: string
          itens?: any
          justificativa_vencedora?: string | null
          link_url?: string | null
          motivo_descarte?: string | null
          motivo_devolucao?: string | null
          numero_nf?: string | null
          numero_oc?: string | null
          numero_pedido?: string | null
          observacoes?: string | null
          observacoes_compra?: string | null
          opl?: string | null
          oportunidade_id?: string | null
          prazo_entrega?: string | null
          prazo_prometido_destino?: string | null
          prazo_prometido_entrega?: string | null
          quantidade?: number | null
          quantidade_comprada?: number | null
          quantidade_recebida?: number | null
          reprocessos?: number
          status_antes_descarte?: string | null
          status_antes_devolucao?: string | null
          status_compra?: string | null
          status_execucao?: string | null
          tem_divergencia?: boolean | null
          tempo_compra_horas?: number | null
          ultima_movimentacao_em?: string | null
          valor_compra?: number | null
          vencedora_id?: string | null
          vencedoras?: any
          vinculo_descricao?: string | null
          vinculo_id?: string | null
          vinculo_tipo?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pcp_pedidos_compra_centro_custo_id_fkey"
            columns: ["centro_custo_id"]
            isOneToOne: false
            referencedRelation: "centros_custo"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pcp_pedidos_compra_departamento_id_fkey"
            columns: ["departamento_id"]
            isOneToOne: false
            referencedRelation: "compras_departamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pcp_pedidos_compra_empresa_fkey"
            columns: ["empresa"]
            isOneToOne: false
            referencedRelation: "fiscal_emitentes"
            referencedColumns: ["codigo"]
          },
          {
            foreignKeyName: "pcp_pedidos_compra_vencedora_fk"
            columns: ["vencedora_id"]
            isOneToOne: false
            referencedRelation: "pcp_cotacoes_fornecedores"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      crm_oportunidades_basico: {
        Row: {
          atualizado_em: string | null
          cliente_final: string | null
          cliente_id: string | null
          contato: string | null
          criado_em: string | null
          data_sessao: string | null
          estagio_id: string | null
          funil: string | null
          hora_prox_contato: string | null
          hora_sessao: string | null
          id: string | null
          licitacao_processo_id: string | null
          nome_contato: string | null
          numero_edital: string | null
          numero_edital_norm: string | null
          numero_pv: string | null
          orgao: string | null
          orgao_norm: string | null
          participantes: Json | null
          prox_contato: string | null
          responsavel_id: string | null
          responsavel_nome: string | null
          responsavel_nome_norm: string | null
          setor_venda: string | null
          tipo_negocio: string | null
          titulo: string | null
          titulo_norm: string | null
          valor_registrado: number | null
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string | null
          cliente_final?: string | null
          cliente_id?: string | null
          contato?: never
          criado_em?: string | null
          data_sessao?: string | null
          estagio_id?: string | null
          funil?: string | null
          hora_prox_contato?: string | null
          hora_sessao?: string | null
          id?: string | null
          licitacao_processo_id?: string | null
          nome_contato?: never
          numero_edital?: string | null
          numero_edital_norm?: string | null
          numero_pv?: string | null
          orgao?: string | null
          orgao_norm?: string | null
          participantes?: Json | null
          prox_contato?: string | null
          responsavel_id?: string | null
          responsavel_nome?: string | null
          responsavel_nome_norm?: string | null
          setor_venda?: string | null
          tipo_negocio?: string | null
          titulo?: string | null
          titulo_norm?: string | null
          valor_registrado?: never
        }
        Update: {
          atualizado_em?: string | null
          cliente_final?: string | null
          cliente_id?: string | null
          contato?: never
          criado_em?: string | null
          data_sessao?: string | null
          estagio_id?: string | null
          funil?: string | null
          hora_prox_contato?: string | null
          hora_sessao?: string | null
          id?: string | null
          licitacao_processo_id?: string | null
          nome_contato?: never
          numero_edital?: string | null
          numero_edital_norm?: string | null
          numero_pv?: string | null
          orgao?: string | null
          orgao_norm?: string | null
          participantes?: Json | null
          prox_contato?: string | null
          responsavel_id?: string | null
          responsavel_nome?: string | null
          responsavel_nome_norm?: string | null
          setor_venda?: string | null
          tipo_negocio?: string | null
          titulo?: string | null
          titulo_norm?: string | null
          valor_registrado?: never
        }
        Relationships: [
          {
            foreignKeyName: "crm_oportunidades_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "crm_oportunidades_estagio_id_fkey"
            columns: ["estagio_id"]
            isOneToOne: false
            referencedRelation: "crm_estagios_funil"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "crm_oportunidades_licitacao_processo_id_fkey"
            columns: ["licitacao_processo_id"]
            isOneToOne: false
            referencedRelation: "licitacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "crm_oportunidades_licitacao_processo_id_fkey"
            columns: ["licitacao_processo_id"]
            isOneToOne: false
            referencedRelation: "licitacoes_basico"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "crm_oportunidades_responsavel_id_fkey"
            columns: ["responsavel_id"]
            isOneToOne: false
            referencedRelation: "rh_comissoes"
            referencedColumns: ["operador_id"]
          },
          {
            foreignKeyName: "crm_oportunidades_responsavel_id_fkey"
            columns: ["responsavel_id"]
            isOneToOne: false
            referencedRelation: "rh_funcionarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "crm_oportunidades_responsavel_id_fkey"
            columns: ["responsavel_id"]
            isOneToOne: false
            referencedRelation: "rh_funcionarios_basico"
            referencedColumns: ["id"]
          },
        ]
      }
      licitacoes_basico: {
        Row: {
          analista_nome: string | null
          atualizado_em: string | null
          criado_em: string | null
          data_disputa: string | null
          horario_sessao: string | null
          id: string | null
          nome_projeto: string | null
          nome_projeto_norm: string | null
          numero: string | null
          numero_norm: string | null
          objeto_principal: string | null
          operador: string | null
          orgao: string | null
          orgao_norm: string | null
          status: string | null
        }
        ComputedFields: never
        Insert: {
          analista_nome?: string | null
          atualizado_em?: string | null
          criado_em?: string | null
          data_disputa?: string | null
          horario_sessao?: string | null
          id?: string | null
          nome_projeto?: string | null
          nome_projeto_norm?: string | null
          numero?: string | null
          numero_norm?: string | null
          objeto_principal?: string | null
          operador?: string | null
          orgao?: string | null
          orgao_norm?: string | null
          status?: string | null
        }
        Update: {
          analista_nome?: string | null
          atualizado_em?: string | null
          criado_em?: string | null
          data_disputa?: string | null
          horario_sessao?: string | null
          id?: string | null
          nome_projeto?: string | null
          nome_projeto_norm?: string | null
          numero?: string | null
          numero_norm?: string | null
          objeto_principal?: string | null
          operador?: string | null
          orgao?: string | null
          orgao_norm?: string | null
          status?: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      auth_confirmar_senha: {
        Args: { p_senha: string; p_usuario_id: string }
        Returns: boolean
      }
      formacao_excluir_conferir: {
        Args: { p_escopo?: string; p_id: string }
        Returns: any
      }
      formacao_excluir: {
        Args: {
          p_atualizado_em?: string
          p_escopo: string
          p_id: string
          p_motivo: string
        }
        Returns: any
      }
      formacoes_excluidas: {
        Args: Record<PropertyKey, never>
        Returns: {
          criado_em: string
          criado_por: string
          empresa: string
          excluida_desligado: Json
          excluida_em: string
          excluida_escopo: string
          excluida_motivo: string
          excluida_por: string
          id: string
          n_itens: number
          nome: string
          numero_cotacao: string
          tipo: string
          versao: number
          versao_raiz_id: string
        }[]
      }
      formacao_fichas: {
        Args: { p_com_versoes?: boolean; p_ids: string[] }
        Returns: any
      }
      formacao_renomear_categoria: {
        Args: { p_de: string; p_para: string }
        Returns: number
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}
