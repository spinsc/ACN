// GERADO por ferramentas/tipagem/gerar_tipos_banco.cjs — NÃO editar à mão. Fatia "terceiros" do esquema do banco (só nomes e tipos de coluna).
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
      demandas_avulsas: {
        Row: {
          atualizado_em: string | null
          cancelada_em: string | null
          cancelada_por: string | null
          cancelada_por_pessoa_id: string | null
          centro_custo: string | null
          centro_custo_id: string | null
          criado_em: string | null
          criado_por: string | null
          criado_por_nome: string | null
          criado_por_nome_pessoa_id: string | null
          criado_por_pessoa_id: string | null
          data_fim: string | null
          data_inicio: string | null
          descricao: string | null
          etapas: Json | null
          grupo_id: string | null
          id: string
          informacoes: Json | null
          itens: Json
          membros: Json
          motivo_cancelamento: string | null
          observacoes: string | null
          origem: string | null
          pagamento_terceiro: Json | null
          pedido_compra_id: string | null
          pintura: boolean
          pintura_pedido_id: string | null
          pintura_servico_id: string | null
          pintura_tipo: string | null
          prazo: string | null
          prioridade: string
          responsavel_email: string | null
          responsavel_nome: string | null
          responsavel_nome_pessoa_id: string | null
          setor: string
          status: string
          titulo: string
          trechos: Json | null
          vinculo_descricao: string | null
          vinculo_id: string | null
          vinculo_tipo: string | null
          vinculos: Json
        }
        Insert: {
          atualizado_em?: string | null
          cancelada_em?: string | null
          cancelada_por?: string | null
          cancelada_por_pessoa_id?: string | null
          centro_custo?: string | null
          centro_custo_id?: string | null
          criado_em?: string | null
          criado_por?: string | null
          criado_por_nome?: string | null
          criado_por_nome_pessoa_id?: string | null
          criado_por_pessoa_id?: string | null
          data_fim?: string | null
          data_inicio?: string | null
          descricao?: string | null
          etapas?: Json | null
          grupo_id?: string | null
          id?: string
          informacoes?: Json | null
          itens?: Json
          membros?: Json
          motivo_cancelamento?: string | null
          observacoes?: string | null
          origem?: string | null
          pagamento_terceiro?: Json | null
          pedido_compra_id?: string | null
          pintura?: boolean
          pintura_pedido_id?: string | null
          pintura_servico_id?: string | null
          pintura_tipo?: string | null
          prazo?: string | null
          prioridade?: string
          responsavel_email?: string | null
          responsavel_nome?: string | null
          responsavel_nome_pessoa_id?: string | null
          setor?: string
          status?: string
          titulo: string
          trechos?: Json | null
          vinculo_descricao?: string | null
          vinculo_id?: string | null
          vinculo_tipo?: string | null
          vinculos?: Json
        }
        Update: {
          atualizado_em?: string | null
          cancelada_em?: string | null
          cancelada_por?: string | null
          cancelada_por_pessoa_id?: string | null
          centro_custo?: string | null
          centro_custo_id?: string | null
          criado_em?: string | null
          criado_por?: string | null
          criado_por_nome?: string | null
          criado_por_nome_pessoa_id?: string | null
          criado_por_pessoa_id?: string | null
          data_fim?: string | null
          data_inicio?: string | null
          descricao?: string | null
          etapas?: Json | null
          grupo_id?: string | null
          id?: string
          informacoes?: Json | null
          itens?: Json
          membros?: Json
          motivo_cancelamento?: string | null
          observacoes?: string | null
          origem?: string | null
          pagamento_terceiro?: Json | null
          pedido_compra_id?: string | null
          pintura?: boolean
          pintura_pedido_id?: string | null
          pintura_servico_id?: string | null
          pintura_tipo?: string | null
          prazo?: string | null
          prioridade?: string
          responsavel_email?: string | null
          responsavel_nome?: string | null
          responsavel_nome_pessoa_id?: string | null
          setor?: string
          status?: string
          titulo?: string
          trechos?: Json | null
          vinculo_descricao?: string | null
          vinculo_id?: string | null
          vinculo_tipo?: string | null
          vinculos?: Json
        }
        Relationships: [
          {
            foreignKeyName: "demandas_avulsas_centro_custo_id_fkey"
            columns: ["centro_custo_id"]
            isOneToOne: false
            referencedRelation: "centros_custo"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "demandas_avulsas_pedido_compra_id_fkey"
            columns: ["pedido_compra_id"]
            isOneToOne: false
            referencedRelation: "pcp_pedidos_compra"
            referencedColumns: ["id"]
          },
        ]
      }
      oples: {
        Row: {
          almox_falta_material: string | null
          almox_observacoes: string | null
          almox_tem_pendencia: boolean | null
          assinatura_cq_url: string | null
          atualizado_por: string | null
          bom: string | null
          bom_especificacao: string | null
          bom_itens: Json
          bom_liberado: boolean | null
          boxes: string[] | null
          boxes_historico: Json | null
          canal_venda: string | null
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
          composicao_comercial: Json | null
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
          devolucao_comercial: Json | null
          devolucao_pcp: Json | null
          edital: string | null
          envio_obs: string | null
          envio_partes: Json | null
          equipe_id: string | null
          equipe_nome: string | null
          especificacoes: string | null
          estagio_producao: string | null
          excluida_desligado: Json | null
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
          fiscal_nome: string | null
          fluxo_entrega: string | null
          fotos_veiculo: Json
          frete_responsavel: string | null
          frete_responsavel_pessoa_id: string | null
          id: string
          is_demanda_direta_engenharia: boolean | null
          item_envio: boolean | null
          itens_vendidos: Json
          kit_conferencia: Json | null
          kit_itens: Json | null
          kit_nome: string | null
          kit_produto_id: string | null
          kiting_eletrica: boolean | null
          kiting_estrutura: boolean | null
          kiting_fixadores: boolean | null
          kiting_hidraulica: boolean | null
          lead_time_total_horas: number | null
          liberacoes: Json | null
          liberado_com_pendencia: boolean | null
          liberado_divulgacao: boolean | null
          liberado_producao_por: string | null
          liberado_producao_por_pessoa_id: string | null
          licitacao_id: string | null
          local_instalacao: string | null
          logs_engenharia: Json | null
          logs_operacionais_tracking: Json | null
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
          pausado: boolean | null
          pendencia_almoxarifado: boolean | null
          pendencias_abertas: Json | null
          pendencias_kit: Json
          pendencias_setores: Json | null
          periodo_agendamento: string | null
          placa: string | null
          prazo_dias_apos_chegada: number | null
          prazo_entrega_comercial: string | null
          prazo_entrega_producao: string | null
          prazo_garantia: string | null
          prioridade_dia: number | null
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
          seriais_equipamentos: string | null
          seriais_itens: Json | null
          serralheria_status: string | null
          servico_terceiro: boolean | null
          setores_com_pendencia: string[] | null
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
          tecnicos_producao: Json | null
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
          tipos_servico_terceiro: Json | null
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
        }
        Insert: {
          almox_falta_material?: string | null
          almox_observacoes?: string | null
          almox_tem_pendencia?: boolean | null
          assinatura_cq_url?: string | null
          atualizado_por?: string | null
          bom?: string | null
          bom_especificacao?: string | null
          bom_itens?: Json
          bom_liberado?: boolean | null
          boxes?: string[] | null
          boxes_historico?: Json | null
          canal_venda?: string | null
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
          composicao_comercial?: Json | null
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
          devolucao_comercial?: Json | null
          devolucao_pcp?: Json | null
          edital?: string | null
          envio_obs?: string | null
          envio_partes?: Json | null
          equipe_id?: string | null
          equipe_nome?: string | null
          especificacoes?: string | null
          estagio_producao?: string | null
          excluida_desligado?: Json | null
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
          fiscal_nome?: string | null
          fluxo_entrega?: string | null
          fotos_veiculo?: Json
          frete_responsavel?: string | null
          frete_responsavel_pessoa_id?: string | null
          id?: string
          is_demanda_direta_engenharia?: boolean | null
          item_envio?: boolean | null
          itens_vendidos?: Json
          kit_conferencia?: Json | null
          kit_itens?: Json | null
          kit_nome?: string | null
          kit_produto_id?: string | null
          kiting_eletrica?: boolean | null
          kiting_estrutura?: boolean | null
          kiting_fixadores?: boolean | null
          kiting_hidraulica?: boolean | null
          lead_time_total_horas?: number | null
          liberacoes?: Json | null
          liberado_com_pendencia?: boolean | null
          liberado_divulgacao?: boolean | null
          liberado_producao_por?: string | null
          liberado_producao_por_pessoa_id?: string | null
          licitacao_id?: string | null
          local_instalacao?: string | null
          logs_engenharia?: Json | null
          logs_operacionais_tracking?: Json | null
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
          pausado?: boolean | null
          pendencia_almoxarifado?: boolean | null
          pendencias_abertas?: Json | null
          pendencias_kit?: Json
          pendencias_setores?: Json | null
          periodo_agendamento?: string | null
          placa?: string | null
          prazo_dias_apos_chegada?: number | null
          prazo_entrega_comercial?: string | null
          prazo_entrega_producao?: string | null
          prazo_garantia?: string | null
          prioridade_dia?: number | null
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
          seriais_equipamentos?: string | null
          seriais_itens?: Json | null
          serralheria_status?: string | null
          servico_terceiro?: boolean | null
          setores_com_pendencia?: string[] | null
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
          tecnicos_producao?: Json | null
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
          tipos_servico_terceiro?: Json | null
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
          almox_observacoes?: string | null
          almox_tem_pendencia?: boolean | null
          assinatura_cq_url?: string | null
          atualizado_por?: string | null
          bom?: string | null
          bom_especificacao?: string | null
          bom_itens?: Json
          bom_liberado?: boolean | null
          boxes?: string[] | null
          boxes_historico?: Json | null
          canal_venda?: string | null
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
          composicao_comercial?: Json | null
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
          devolucao_comercial?: Json | null
          devolucao_pcp?: Json | null
          edital?: string | null
          envio_obs?: string | null
          envio_partes?: Json | null
          equipe_id?: string | null
          equipe_nome?: string | null
          especificacoes?: string | null
          estagio_producao?: string | null
          excluida_desligado?: Json | null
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
          fiscal_nome?: string | null
          fluxo_entrega?: string | null
          fotos_veiculo?: Json
          frete_responsavel?: string | null
          frete_responsavel_pessoa_id?: string | null
          id?: string
          is_demanda_direta_engenharia?: boolean | null
          item_envio?: boolean | null
          itens_vendidos?: Json
          kit_conferencia?: Json | null
          kit_itens?: Json | null
          kit_nome?: string | null
          kit_produto_id?: string | null
          kiting_eletrica?: boolean | null
          kiting_estrutura?: boolean | null
          kiting_fixadores?: boolean | null
          kiting_hidraulica?: boolean | null
          lead_time_total_horas?: number | null
          liberacoes?: Json | null
          liberado_com_pendencia?: boolean | null
          liberado_divulgacao?: boolean | null
          liberado_producao_por?: string | null
          liberado_producao_por_pessoa_id?: string | null
          licitacao_id?: string | null
          local_instalacao?: string | null
          logs_engenharia?: Json | null
          logs_operacionais_tracking?: Json | null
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
          pausado?: boolean | null
          pendencia_almoxarifado?: boolean | null
          pendencias_abertas?: Json | null
          pendencias_kit?: Json
          pendencias_setores?: Json | null
          periodo_agendamento?: string | null
          placa?: string | null
          prazo_dias_apos_chegada?: number | null
          prazo_entrega_comercial?: string | null
          prazo_entrega_producao?: string | null
          prazo_garantia?: string | null
          prioridade_dia?: number | null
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
          seriais_equipamentos?: string | null
          seriais_itens?: Json | null
          serralheria_status?: string | null
          servico_terceiro?: boolean | null
          setores_com_pendencia?: string[] | null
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
          tecnicos_producao?: Json | null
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
          tipos_servico_terceiro?: Json | null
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
            foreignKeyName: "oples_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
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
      sac_ordens_servico: {
        Row: {
          acessorios: Json | null
          acompanhamento_engenharia: boolean | null
          aprovado: boolean | null
          aprovador_nome: string | null
          aprovador_nome_pessoa_id: string | null
          arquivos_os: Json | null
          assinatura_aprovacao_url: string | null
          assinatura_saida_url: string | null
          atendimento_externo: Json | null
          atualizado_em: string | null
          cancelada_em: string | null
          cancelada_por: string | null
          cancelada_por_pessoa_id: string | null
          chassi: string | null
          cliente_nome: string
          cliente_nome_norm: string | null
          cnpj_faturamento: string | null
          cobranca: string | null
          condicoes_pagamento: string | null
          cpf_cnpj: string | null
          cq_auditor: string | null
          cq_auditor_pessoa_id: string | null
          criado_por_email: string | null
          criado_por_nome: string | null
          criado_por_nome_pessoa_id: string | null
          crm_oportunidade_id: string | null
          data_abertura: string | null
          data_aprovacao: string | null
          data_chegada_veiculo: string | null
          data_conclusao_manutencao: string | null
          data_cq: string | null
          data_emissao_nf: string | null
          data_envio_fiscal: string | null
          data_envio_orcamento: string | null
          data_faturamento: string | null
          data_finalizacao_execucao: string | null
          data_finalizacao_orcamento: string | null
          data_inicio_diagnostico: string | null
          data_inicio_execucao_lab: string | null
          data_inicio_manutencao: string | null
          data_prevista_entrega: string | null
          data_prevista_pos_aprovacao: string | null
          data_provisionamento: string | null
          data_retirada_reprovacao: string | null
          data_saida: string | null
          defeito_reclamado: string | null
          demanda_id: string | null
          despesa_alimentacao: number | null
          despesa_deslocamento: number | null
          despesa_hospedagem: number | null
          email: string | null
          empresa: string | null
          empresa_orgao: string | null
          endereco: string | null
          endereco_faturamento: string | null
          equipamento_nome: string | null
          equipamento_nome_norm: string | null
          equipamentos_lista: Json | null
          equipe_id: string | null
          equipe_nome: string | null
          fotos_entrada: Json | null
          fotos_saida: Json | null
          garantia_id: string | null
          horas_cobradas_cotacao: number | null
          id: string
          is_manutencao_veicular: boolean | null
          itens_cotacao: Json | null
          itens_revisados: Json | null
          kpi_execucao_horas: number | null
          kpi_orcamento_horas: number | null
          logs_acompanhamento_eng: Json | null
          lote_descricao: string | null
          lote_id: string | null
          marca: string | null
          materiais_utilizados: Json | null
          modelo: string | null
          modo_execucao: string | null
          motivo_cancelamento: string | null
          motivo_reprovacao: string | null
          nome_retirada_reprovacao: string | null
          nome_retirada_saida: string | null
          numero_nf: string | null
          numero_nf_servico: string | null
          numero_os: string
          numero_os_norm: string | null
          numero_pv: string | null
          numero_serie: string | null
          obs_reprovacao_cq: string | null
          observacoes: string | null
          observacoes_lab: string | null
          observacoes_manutencao: string | null
          periodo_provisionamento: string | null
          prazo_orcamento: string | null
          previsao_chegada_veiculo: string | null
          quantidade: number | null
          quem_executa: string | null
          razao_social_faturamento: string | null
          responsavel_fiscal: string | null
          responsavel_fiscal_pessoa_id: string | null
          responsavel_nome: string | null
          responsavel_nome_pessoa_id: string | null
          resultado_cq: string | null
          resumo_servicos: string | null
          revisao_pendente: boolean
          setor_execucao: string | null
          status: string | null
          status_desde: string | null
          tecnico_producao_2_id: string | null
          tecnico_producao_2_nome: string | null
          tecnico_producao_2_nome_pessoa_id: string | null
          tecnico_producao_id: string | null
          tecnico_responsavel: string | null
          tecnico_responsavel_pessoa_id: string | null
          telefone: string | null
          tempo_fiscal_horas: number | null
          tipo_avaliacao: string | null
          tipo_projeto: string | null
          tipo_servico: string
          total_despesas: number | null
          valor_mao_de_obra: number | null
          valor_orcamento: number | null
          valor_orcamento_revisado: number | null
          valor_total: number | null
          veiculo_modelo: string | null
          veiculo_modelo_norm: string | null
          viagem_id: string | null
        }
        Insert: {
          acessorios?: Json | null
          acompanhamento_engenharia?: boolean | null
          aprovado?: boolean | null
          aprovador_nome?: string | null
          aprovador_nome_pessoa_id?: string | null
          arquivos_os?: Json | null
          assinatura_aprovacao_url?: string | null
          assinatura_saida_url?: string | null
          atendimento_externo?: Json | null
          atualizado_em?: string | null
          cancelada_em?: string | null
          cancelada_por?: string | null
          cancelada_por_pessoa_id?: string | null
          chassi?: string | null
          cliente_nome: string
          cliente_nome_norm?: string | null
          cnpj_faturamento?: string | null
          cobranca?: string | null
          condicoes_pagamento?: string | null
          cpf_cnpj?: string | null
          cq_auditor?: string | null
          cq_auditor_pessoa_id?: string | null
          criado_por_email?: string | null
          criado_por_nome?: string | null
          criado_por_nome_pessoa_id?: string | null
          crm_oportunidade_id?: string | null
          data_abertura?: string | null
          data_aprovacao?: string | null
          data_chegada_veiculo?: string | null
          data_conclusao_manutencao?: string | null
          data_cq?: string | null
          data_emissao_nf?: string | null
          data_envio_fiscal?: string | null
          data_envio_orcamento?: string | null
          data_faturamento?: string | null
          data_finalizacao_execucao?: string | null
          data_finalizacao_orcamento?: string | null
          data_inicio_diagnostico?: string | null
          data_inicio_execucao_lab?: string | null
          data_inicio_manutencao?: string | null
          data_prevista_entrega?: string | null
          data_prevista_pos_aprovacao?: string | null
          data_provisionamento?: string | null
          data_retirada_reprovacao?: string | null
          data_saida?: string | null
          defeito_reclamado?: string | null
          demanda_id?: string | null
          despesa_alimentacao?: number | null
          despesa_deslocamento?: number | null
          despesa_hospedagem?: number | null
          email?: string | null
          empresa?: string | null
          empresa_orgao?: string | null
          endereco?: string | null
          endereco_faturamento?: string | null
          equipamento_nome?: string | null
          equipamento_nome_norm?: string | null
          equipamentos_lista?: Json | null
          equipe_id?: string | null
          equipe_nome?: string | null
          fotos_entrada?: Json | null
          fotos_saida?: Json | null
          garantia_id?: string | null
          horas_cobradas_cotacao?: number | null
          id?: string
          is_manutencao_veicular?: boolean | null
          itens_cotacao?: Json | null
          itens_revisados?: Json | null
          kpi_execucao_horas?: number | null
          kpi_orcamento_horas?: number | null
          logs_acompanhamento_eng?: Json | null
          lote_descricao?: string | null
          lote_id?: string | null
          marca?: string | null
          materiais_utilizados?: Json | null
          modelo?: string | null
          modo_execucao?: string | null
          motivo_cancelamento?: string | null
          motivo_reprovacao?: string | null
          nome_retirada_reprovacao?: string | null
          nome_retirada_saida?: string | null
          numero_nf?: string | null
          numero_nf_servico?: string | null
          numero_os: string
          numero_os_norm?: string | null
          numero_pv?: string | null
          numero_serie?: string | null
          obs_reprovacao_cq?: string | null
          observacoes?: string | null
          observacoes_lab?: string | null
          observacoes_manutencao?: string | null
          periodo_provisionamento?: string | null
          prazo_orcamento?: string | null
          previsao_chegada_veiculo?: string | null
          quantidade?: number | null
          quem_executa?: string | null
          razao_social_faturamento?: string | null
          responsavel_fiscal?: string | null
          responsavel_fiscal_pessoa_id?: string | null
          responsavel_nome?: string | null
          responsavel_nome_pessoa_id?: string | null
          resultado_cq?: string | null
          resumo_servicos?: string | null
          revisao_pendente?: boolean
          setor_execucao?: string | null
          status?: string | null
          status_desde?: string | null
          tecnico_producao_2_id?: string | null
          tecnico_producao_2_nome?: string | null
          tecnico_producao_2_nome_pessoa_id?: string | null
          tecnico_producao_id?: string | null
          tecnico_responsavel?: string | null
          tecnico_responsavel_pessoa_id?: string | null
          telefone?: string | null
          tempo_fiscal_horas?: number | null
          tipo_avaliacao?: string | null
          tipo_projeto?: string | null
          tipo_servico: string
          total_despesas?: number | null
          valor_mao_de_obra?: number | null
          valor_orcamento?: number | null
          valor_orcamento_revisado?: number | null
          valor_total?: number | null
          veiculo_modelo?: string | null
          veiculo_modelo_norm?: string | null
          viagem_id?: string | null
        }
        Update: {
          acessorios?: Json | null
          acompanhamento_engenharia?: boolean | null
          aprovado?: boolean | null
          aprovador_nome?: string | null
          aprovador_nome_pessoa_id?: string | null
          arquivos_os?: Json | null
          assinatura_aprovacao_url?: string | null
          assinatura_saida_url?: string | null
          atendimento_externo?: Json | null
          atualizado_em?: string | null
          cancelada_em?: string | null
          cancelada_por?: string | null
          cancelada_por_pessoa_id?: string | null
          chassi?: string | null
          cliente_nome?: string
          cliente_nome_norm?: string | null
          cnpj_faturamento?: string | null
          cobranca?: string | null
          condicoes_pagamento?: string | null
          cpf_cnpj?: string | null
          cq_auditor?: string | null
          cq_auditor_pessoa_id?: string | null
          criado_por_email?: string | null
          criado_por_nome?: string | null
          criado_por_nome_pessoa_id?: string | null
          crm_oportunidade_id?: string | null
          data_abertura?: string | null
          data_aprovacao?: string | null
          data_chegada_veiculo?: string | null
          data_conclusao_manutencao?: string | null
          data_cq?: string | null
          data_emissao_nf?: string | null
          data_envio_fiscal?: string | null
          data_envio_orcamento?: string | null
          data_faturamento?: string | null
          data_finalizacao_execucao?: string | null
          data_finalizacao_orcamento?: string | null
          data_inicio_diagnostico?: string | null
          data_inicio_execucao_lab?: string | null
          data_inicio_manutencao?: string | null
          data_prevista_entrega?: string | null
          data_prevista_pos_aprovacao?: string | null
          data_provisionamento?: string | null
          data_retirada_reprovacao?: string | null
          data_saida?: string | null
          defeito_reclamado?: string | null
          demanda_id?: string | null
          despesa_alimentacao?: number | null
          despesa_deslocamento?: number | null
          despesa_hospedagem?: number | null
          email?: string | null
          empresa?: string | null
          empresa_orgao?: string | null
          endereco?: string | null
          endereco_faturamento?: string | null
          equipamento_nome?: string | null
          equipamento_nome_norm?: string | null
          equipamentos_lista?: Json | null
          equipe_id?: string | null
          equipe_nome?: string | null
          fotos_entrada?: Json | null
          fotos_saida?: Json | null
          garantia_id?: string | null
          horas_cobradas_cotacao?: number | null
          id?: string
          is_manutencao_veicular?: boolean | null
          itens_cotacao?: Json | null
          itens_revisados?: Json | null
          kpi_execucao_horas?: number | null
          kpi_orcamento_horas?: number | null
          logs_acompanhamento_eng?: Json | null
          lote_descricao?: string | null
          lote_id?: string | null
          marca?: string | null
          materiais_utilizados?: Json | null
          modelo?: string | null
          modo_execucao?: string | null
          motivo_cancelamento?: string | null
          motivo_reprovacao?: string | null
          nome_retirada_reprovacao?: string | null
          nome_retirada_saida?: string | null
          numero_nf?: string | null
          numero_nf_servico?: string | null
          numero_os?: string
          numero_os_norm?: string | null
          numero_pv?: string | null
          numero_serie?: string | null
          obs_reprovacao_cq?: string | null
          observacoes?: string | null
          observacoes_lab?: string | null
          observacoes_manutencao?: string | null
          periodo_provisionamento?: string | null
          prazo_orcamento?: string | null
          previsao_chegada_veiculo?: string | null
          quantidade?: number | null
          quem_executa?: string | null
          razao_social_faturamento?: string | null
          responsavel_fiscal?: string | null
          responsavel_fiscal_pessoa_id?: string | null
          responsavel_nome?: string | null
          responsavel_nome_pessoa_id?: string | null
          resultado_cq?: string | null
          resumo_servicos?: string | null
          revisao_pendente?: boolean
          setor_execucao?: string | null
          status?: string | null
          status_desde?: string | null
          tecnico_producao_2_id?: string | null
          tecnico_producao_2_nome?: string | null
          tecnico_producao_2_nome_pessoa_id?: string | null
          tecnico_producao_id?: string | null
          tecnico_responsavel?: string | null
          tecnico_responsavel_pessoa_id?: string | null
          telefone?: string | null
          tempo_fiscal_horas?: number | null
          tipo_avaliacao?: string | null
          tipo_projeto?: string | null
          tipo_servico?: string
          total_despesas?: number | null
          valor_mao_de_obra?: number | null
          valor_orcamento?: number | null
          valor_orcamento_revisado?: number | null
          valor_total?: number | null
          veiculo_modelo?: string | null
          veiculo_modelo_norm?: string | null
          viagem_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sac_ordens_servico_equipe_id_fkey"
            columns: ["equipe_id"]
            isOneToOne: false
            referencedRelation: "producao_equipes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sac_ordens_servico_garantia_id_fkey"
            columns: ["garantia_id"]
            isOneToOne: false
            referencedRelation: "garantia_atendimentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sac_ordens_servico_tecnico_producao_2_id_fkey"
            columns: ["tecnico_producao_2_id"]
            isOneToOne: false
            referencedRelation: "rh_comissoes"
            referencedColumns: ["operador_id"]
          },
          {
            foreignKeyName: "sac_ordens_servico_tecnico_producao_2_id_fkey"
            columns: ["tecnico_producao_2_id"]
            isOneToOne: false
            referencedRelation: "rh_funcionarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sac_ordens_servico_tecnico_producao_2_id_fkey"
            columns: ["tecnico_producao_2_id"]
            isOneToOne: false
            referencedRelation: "rh_funcionarios_basico"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sac_ordens_servico_tecnico_producao_id_fkey"
            columns: ["tecnico_producao_id"]
            isOneToOne: false
            referencedRelation: "rh_comissoes"
            referencedColumns: ["operador_id"]
          },
          {
            foreignKeyName: "sac_ordens_servico_tecnico_producao_id_fkey"
            columns: ["tecnico_producao_id"]
            isOneToOne: false
            referencedRelation: "rh_funcionarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sac_ordens_servico_tecnico_producao_id_fkey"
            columns: ["tecnico_producao_id"]
            isOneToOne: false
            referencedRelation: "rh_funcionarios_basico"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sac_ordens_servico_viagem_id_fkey"
            columns: ["viagem_id"]
            isOneToOne: false
            referencedRelation: "viagens"
            referencedColumns: ["id"]
          },
        ]
      }
      terceiros_config: {
        Row: {
          aprovada: boolean
          aprovada_em: string | null
          aprovada_por: string | null
          aprovada_por_pessoa_id: string | null
          atualizado_em: string | null
          atualizado_por: string | null
          atualizado_por_pessoa_id: string | null
          clausulas: string
          empresas: Json
          id: number
        }
        Insert: {
          aprovada?: boolean
          aprovada_em?: string | null
          aprovada_por?: string | null
          aprovada_por_pessoa_id?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
          atualizado_por_pessoa_id?: string | null
          clausulas?: string
          empresas?: Json
          id?: number
        }
        Update: {
          aprovada?: boolean
          aprovada_em?: string | null
          aprovada_por?: string | null
          aprovada_por_pessoa_id?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
          atualizado_por_pessoa_id?: string | null
          clausulas?: string
          empresas?: Json
          id?: number
        }
        Relationships: []
      }
      terceiros_ordens: {
        Row: {
          atualizado_em: string
          atualizado_por: string | null
          atualizado_por_pessoa_id: string | null
          cancelado_em: string | null
          cancelado_motivo: string | null
          cancelado_por: string | null
          cancelado_por_pessoa_id: string | null
          copias: Json
          criado_em: string
          criado_por: string | null
          criado_por_pessoa_id: string | null
          data_envio_prevista: string
          data_envio_real: string | null
          data_retorno_real: string | null
          enviada_em: string | null
          enviada_por: string | null
          enviada_por_pessoa_id: string | null
          fechada_em: string | null
          fechada_por: string | null
          fechada_por_pessoa_id: string | null
          historico: Json
          id: string
          numero: string
          observacao: string | null
          prestador_id: string
          previsao_retorno: string
          status: string
          status_desde: string
        }
        Insert: {
          atualizado_em?: string
          atualizado_por?: string | null
          atualizado_por_pessoa_id?: string | null
          cancelado_em?: string | null
          cancelado_motivo?: string | null
          cancelado_por?: string | null
          cancelado_por_pessoa_id?: string | null
          copias?: Json
          criado_em?: string
          criado_por?: string | null
          criado_por_pessoa_id?: string | null
          data_envio_prevista: string
          data_envio_real?: string | null
          data_retorno_real?: string | null
          enviada_em?: string | null
          enviada_por?: string | null
          enviada_por_pessoa_id?: string | null
          fechada_em?: string | null
          fechada_por?: string | null
          fechada_por_pessoa_id?: string | null
          historico?: Json
          id?: string
          numero: string
          observacao?: string | null
          prestador_id: string
          previsao_retorno: string
          status?: string
          status_desde?: string
        }
        Update: {
          atualizado_em?: string
          atualizado_por?: string | null
          atualizado_por_pessoa_id?: string | null
          cancelado_em?: string | null
          cancelado_motivo?: string | null
          cancelado_por?: string | null
          cancelado_por_pessoa_id?: string | null
          copias?: Json
          criado_em?: string
          criado_por?: string | null
          criado_por_pessoa_id?: string | null
          data_envio_prevista?: string
          data_envio_real?: string | null
          data_retorno_real?: string | null
          enviada_em?: string | null
          enviada_por?: string | null
          enviada_por_pessoa_id?: string | null
          fechada_em?: string | null
          fechada_por?: string | null
          fechada_por_pessoa_id?: string | null
          historico?: Json
          id?: string
          numero?: string
          observacao?: string | null
          prestador_id?: string
          previsao_retorno?: string
          status?: string
          status_desde?: string
        }
        Relationships: [
          {
            foreignKeyName: "terceiros_ordens_prestador_id_fkey"
            columns: ["prestador_id"]
            isOneToOne: false
            referencedRelation: "terceiros_prestadores"
            referencedColumns: ["id"]
          },
        ]
      }
      terceiros_servicos: {
        Row: {
          anexos: Json
          atualizado_em: string
          atualizado_por: string | null
          atualizado_por_pessoa_id: string | null
          cancelado_em: string | null
          cancelado_motivo: string | null
          cancelado_por: string | null
          cancelado_por_pessoa_id: string | null
          conferido_em: string | null
          conferido_por: string | null
          conferido_por_pessoa_id: string | null
          criado_em: string
          criado_por: string | null
          criado_por_pessoa_id: string | null
          data_agendada: string | null
          data_desejada: string | null
          data_realizada: string | null
          descricao: string
          historico: Json
          id: string
          ligacao_id: string | null
          ligacao_rotulo: string | null
          ligacao_tipo: string | null
          numero: string
          observacao: string | null
          onde: string | null
          ordem_id: string | null
          pagamento_demanda_id: string | null
          pagamento_pedido_em: string | null
          pagamento_pedido_por: string | null
          pagamento_pedido_por_pessoa_id: string | null
          pecas: Json
          periodo: string | null
          prestador_id: string | null
          solicitante_id: string | null
          solicitante_nome: string
          solicitante_nome_pessoa_id: string | null
          solicitante_perfil: string | null
          status: string
          status_desde: string
          tipo_id: string
          valor_combinado: number | null
          valor_final: number | null
          venda_base: string | null
          vistoria_id: string | null
          vistoria_ligada_em: string | null
          vistoria_ligada_por: string | null
          vistoria_ligada_por_pessoa_id: string | null
        }
        Insert: {
          anexos?: Json
          atualizado_em?: string
          atualizado_por?: string | null
          atualizado_por_pessoa_id?: string | null
          cancelado_em?: string | null
          cancelado_motivo?: string | null
          cancelado_por?: string | null
          cancelado_por_pessoa_id?: string | null
          conferido_em?: string | null
          conferido_por?: string | null
          conferido_por_pessoa_id?: string | null
          criado_em?: string
          criado_por?: string | null
          criado_por_pessoa_id?: string | null
          data_agendada?: string | null
          data_desejada?: string | null
          data_realizada?: string | null
          descricao: string
          historico?: Json
          id?: string
          ligacao_id?: string | null
          ligacao_rotulo?: string | null
          ligacao_tipo?: string | null
          numero: string
          observacao?: string | null
          onde?: string | null
          ordem_id?: string | null
          pagamento_demanda_id?: string | null
          pagamento_pedido_em?: string | null
          pagamento_pedido_por?: string | null
          pagamento_pedido_por_pessoa_id?: string | null
          pecas?: Json
          periodo?: string | null
          prestador_id?: string | null
          solicitante_id?: string | null
          solicitante_nome: string
          solicitante_nome_pessoa_id?: string | null
          solicitante_perfil?: string | null
          status?: string
          status_desde?: string
          tipo_id: string
          valor_combinado?: number | null
          valor_final?: number | null
          venda_base?: string | null
          vistoria_id?: string | null
          vistoria_ligada_em?: string | null
          vistoria_ligada_por?: string | null
          vistoria_ligada_por_pessoa_id?: string | null
        }
        Update: {
          anexos?: Json
          atualizado_em?: string
          atualizado_por?: string | null
          atualizado_por_pessoa_id?: string | null
          cancelado_em?: string | null
          cancelado_motivo?: string | null
          cancelado_por?: string | null
          cancelado_por_pessoa_id?: string | null
          conferido_em?: string | null
          conferido_por?: string | null
          conferido_por_pessoa_id?: string | null
          criado_em?: string
          criado_por?: string | null
          criado_por_pessoa_id?: string | null
          data_agendada?: string | null
          data_desejada?: string | null
          data_realizada?: string | null
          descricao?: string
          historico?: Json
          id?: string
          ligacao_id?: string | null
          ligacao_rotulo?: string | null
          ligacao_tipo?: string | null
          numero?: string
          observacao?: string | null
          onde?: string | null
          ordem_id?: string | null
          pagamento_demanda_id?: string | null
          pagamento_pedido_em?: string | null
          pagamento_pedido_por?: string | null
          pagamento_pedido_por_pessoa_id?: string | null
          pecas?: Json
          periodo?: string | null
          prestador_id?: string | null
          solicitante_id?: string | null
          solicitante_nome?: string
          solicitante_nome_pessoa_id?: string | null
          solicitante_perfil?: string | null
          status?: string
          status_desde?: string
          tipo_id?: string
          valor_combinado?: number | null
          valor_final?: number | null
          venda_base?: string | null
          vistoria_id?: string | null
          vistoria_ligada_em?: string | null
          vistoria_ligada_por?: string | null
          vistoria_ligada_por_pessoa_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "terceiros_servicos_ordem_id_fkey"
            columns: ["ordem_id"]
            isOneToOne: false
            referencedRelation: "terceiros_ordens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "terceiros_servicos_prestador_id_fkey"
            columns: ["prestador_id"]
            isOneToOne: false
            referencedRelation: "terceiros_prestadores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "terceiros_servicos_tipo_id_fkey"
            columns: ["tipo_id"]
            isOneToOne: false
            referencedRelation: "terceiros_tipos"
            referencedColumns: ["id"]
          },
        ]
      }
      vistorias_patio: {
        Row: {
          assinatura_envio_url: string | null
          assinatura_recebimento_url: string | null
          assinatura_retorno_url: string | null
          chassi: string | null
          constatacoes: string | null
          criado_por: string | null
          criado_por_nome: string | null
          criado_por_nome_pessoa_id: string | null
          criado_por_pessoa_id: string | null
          data_atualizacao: string | null
          data_criacao: string | null
          data_retorno: string | null
          data_saida: string | null
          data_vistoria: string | null
          descricao_vistoria: string | null
          destino: string | null
          fotos: Json | null
          fotos_saida: Json | null
          id: string
          km_retorno: string | null
          km_saida: string | null
          numero_documento: string | null
          obs_retorno: string | null
          observacoes: string | null
          opl: string | null
          previsao_retorno: string | null
          responsavel_envio: string | null
          responsavel_envio_pessoa_id: string | null
          responsavel_recebimento: string | null
          responsavel_recebimento_pessoa_id: string | null
          responsavel_vistoria: string | null
          responsavel_vistoria_pessoa_id: string | null
          solicitante: string | null
          solicitante_pessoa_id: string | null
          status: string | null
          status_vistoria: string | null
          tipo_documento: string | null
          tipo_servico: string | null
          ts_vistoria: string | null
          veiculo_modelo: string | null
          veiculo_placa: string | null
        }
        Insert: {
          assinatura_envio_url?: string | null
          assinatura_recebimento_url?: string | null
          assinatura_retorno_url?: string | null
          chassi?: string | null
          constatacoes?: string | null
          criado_por?: string | null
          criado_por_nome?: string | null
          criado_por_nome_pessoa_id?: string | null
          criado_por_pessoa_id?: string | null
          data_atualizacao?: string | null
          data_criacao?: string | null
          data_retorno?: string | null
          data_saida?: string | null
          data_vistoria?: string | null
          descricao_vistoria?: string | null
          destino?: string | null
          fotos?: Json | null
          fotos_saida?: Json | null
          id?: string
          km_retorno?: string | null
          km_saida?: string | null
          numero_documento?: string | null
          obs_retorno?: string | null
          observacoes?: string | null
          opl?: string | null
          previsao_retorno?: string | null
          responsavel_envio?: string | null
          responsavel_envio_pessoa_id?: string | null
          responsavel_recebimento?: string | null
          responsavel_recebimento_pessoa_id?: string | null
          responsavel_vistoria?: string | null
          responsavel_vistoria_pessoa_id?: string | null
          solicitante?: string | null
          solicitante_pessoa_id?: string | null
          status?: string | null
          status_vistoria?: string | null
          tipo_documento?: string | null
          tipo_servico?: string | null
          ts_vistoria?: string | null
          veiculo_modelo?: string | null
          veiculo_placa?: string | null
        }
        Update: {
          assinatura_envio_url?: string | null
          assinatura_recebimento_url?: string | null
          assinatura_retorno_url?: string | null
          chassi?: string | null
          constatacoes?: string | null
          criado_por?: string | null
          criado_por_nome?: string | null
          criado_por_nome_pessoa_id?: string | null
          criado_por_pessoa_id?: string | null
          data_atualizacao?: string | null
          data_criacao?: string | null
          data_retorno?: string | null
          data_saida?: string | null
          data_vistoria?: string | null
          descricao_vistoria?: string | null
          destino?: string | null
          fotos?: Json | null
          fotos_saida?: Json | null
          id?: string
          km_retorno?: string | null
          km_saida?: string | null
          numero_documento?: string | null
          obs_retorno?: string | null
          observacoes?: string | null
          opl?: string | null
          previsao_retorno?: string | null
          responsavel_envio?: string | null
          responsavel_envio_pessoa_id?: string | null
          responsavel_recebimento?: string | null
          responsavel_recebimento_pessoa_id?: string | null
          responsavel_vistoria?: string | null
          responsavel_vistoria_pessoa_id?: string | null
          solicitante?: string | null
          solicitante_pessoa_id?: string | null
          status?: string | null
          status_vistoria?: string | null
          tipo_documento?: string | null
          tipo_servico?: string | null
          ts_vistoria?: string | null
          veiculo_modelo?: string | null
          veiculo_placa?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}
