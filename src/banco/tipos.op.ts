// GERADO por ferramentas/tipagem/gerar_tipos_banco.cjs — NÃO editar à mão. Fatia "op" do esquema do banco (só nomes e tipos de coluna).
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
      op_devolucoes: {
        Row: {
          categoria: string | null
          criado_em: string
          criado_por_nome: string | null
          criado_por_nome_pessoa_id: string | null
          destino: string
          id: string
          itens: any
          motivo: string
          opl: string
          opl_id: string
          origem: string
          veiculo: string | null
          veiculo_id: string | null
        }
        ComputedFields: never
        Insert: {
          categoria?: string | null
          criado_em?: string
          criado_por_nome?: string | null
          criado_por_nome_pessoa_id?: string | null
          destino: string
          id?: string
          itens?: any
          motivo: string
          opl: string
          opl_id: string
          origem: string
          veiculo?: string | null
          veiculo_id?: string | null
        }
        Update: {
          categoria?: string | null
          criado_em?: string
          criado_por_nome?: string | null
          criado_por_nome_pessoa_id?: string | null
          destino?: string
          id?: string
          itens?: any
          motivo?: string
          opl?: string
          opl_id?: string
          origem?: string
          veiculo?: string | null
          veiculo_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "op_devolucoes_opl_id_fkey"
            columns: ["opl_id"]
            isOneToOne: false
            referencedRelation: "oples"
            referencedColumns: ["id"]
          },
        ]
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
      demandas_setoriais: {
        Row: {
          anexos: any
          centro_custo: string | null
          centro_custo_id: string | null
          chassi: string | null
          criado_por: string | null
          criado_por_nome: string | null
          criado_por_nome_pessoa_id: string | null
          criado_por_pessoa_id: string | null
          data_abertura: string | null
          data_conclusao: string | null
          data_inicio: string | null
          data_pausa: string | null
          data_prevista_recebimento: string | null
          descricao: string
          estoque_creditado_em: string | null
          estoque_creditado_por: string | null
          estoque_creditado_por_pessoa_id: string | null
          id: string
          item_id: string | null
          logs_demanda: any
          numero_demanda: string | null
          numero_opl: string | null
          observacoes_execucao: string | null
          opl: string | null
          opl_id: string | null
          pausado: boolean | null
          prioridade: string | null
          quantidade: number | null
          quantidade_produzida: number | null
          responsavel_nome: string | null
          responsavel_nome_pessoa_id: string | null
          sac_fase: string | null
          sac_os_id: string | null
          segundos_pausados: number | null
          setor_destino: string
          setor_origem: string | null
          status: string | null
          tempo_execucao_horas: number | null
          tempo_pausado_horas: number | null
          tipo_solicitacao: string | null
          unidade: string | null
          updated_at: string | null
          valor_compra: number | null
        }
        ComputedFields: never
        Insert: {
          anexos?: any
          centro_custo?: string | null
          centro_custo_id?: string | null
          chassi?: string | null
          criado_por?: string | null
          criado_por_nome?: string | null
          criado_por_nome_pessoa_id?: string | null
          criado_por_pessoa_id?: string | null
          data_abertura?: string | null
          data_conclusao?: string | null
          data_inicio?: string | null
          data_pausa?: string | null
          data_prevista_recebimento?: string | null
          descricao: string
          estoque_creditado_em?: string | null
          estoque_creditado_por?: string | null
          estoque_creditado_por_pessoa_id?: string | null
          id?: string
          item_id?: string | null
          logs_demanda?: any
          numero_demanda?: string | null
          numero_opl?: string | null
          observacoes_execucao?: string | null
          opl?: string | null
          opl_id?: string | null
          pausado?: boolean | null
          prioridade?: string | null
          quantidade?: number | null
          quantidade_produzida?: number | null
          responsavel_nome?: string | null
          responsavel_nome_pessoa_id?: string | null
          sac_fase?: string | null
          sac_os_id?: string | null
          segundos_pausados?: number | null
          setor_destino: string
          setor_origem?: string | null
          status?: string | null
          tempo_execucao_horas?: number | null
          tempo_pausado_horas?: number | null
          tipo_solicitacao?: string | null
          unidade?: string | null
          updated_at?: string | null
          valor_compra?: number | null
        }
        Update: {
          anexos?: any
          centro_custo?: string | null
          centro_custo_id?: string | null
          chassi?: string | null
          criado_por?: string | null
          criado_por_nome?: string | null
          criado_por_nome_pessoa_id?: string | null
          criado_por_pessoa_id?: string | null
          data_abertura?: string | null
          data_conclusao?: string | null
          data_inicio?: string | null
          data_pausa?: string | null
          data_prevista_recebimento?: string | null
          descricao?: string
          estoque_creditado_em?: string | null
          estoque_creditado_por?: string | null
          estoque_creditado_por_pessoa_id?: string | null
          id?: string
          item_id?: string | null
          logs_demanda?: any
          numero_demanda?: string | null
          numero_opl?: string | null
          observacoes_execucao?: string | null
          opl?: string | null
          opl_id?: string | null
          pausado?: boolean | null
          prioridade?: string | null
          quantidade?: number | null
          quantidade_produzida?: number | null
          responsavel_nome?: string | null
          responsavel_nome_pessoa_id?: string | null
          sac_fase?: string | null
          sac_os_id?: string | null
          segundos_pausados?: number | null
          setor_destino?: string
          setor_origem?: string | null
          status?: string | null
          tempo_execucao_horas?: number | null
          tempo_pausado_horas?: number | null
          tipo_solicitacao?: string | null
          unidade?: string | null
          updated_at?: string | null
          valor_compra?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "demandas_setoriais_centro_custo_id_fkey"
            columns: ["centro_custo_id"]
            isOneToOne: false
            referencedRelation: "centros_custo"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "demandas_setoriais_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "cadastro_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "demandas_setoriais_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_estoque_disponivel"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "demandas_setoriais_opl_id_fkey"
            columns: ["opl_id"]
            isOneToOne: false
            referencedRelation: "oples"
            referencedColumns: ["id"]
          },
        ]
      }
      logs_movimentacao_opl: {
        Row: {
          criado_em: string | null
          data_hora: string | null
          detalhes: any
          evento: string
          id: string
          numero_opl: string
          observacoes: string | null
          opl_id: string
          setor: string
          status_anterior: string | null
          status_novo: string | null
          tempo_decorrido_horas: number | null
          usuario_email: string | null
          usuario_nome: string
          usuario_nome_pessoa_id: string | null
          usuario_setor: string | null
        }
        ComputedFields: never
        Insert: {
          criado_em?: string | null
          data_hora?: string | null
          detalhes?: any
          evento: string
          id?: string
          numero_opl: string
          observacoes?: string | null
          opl_id: string
          setor: string
          status_anterior?: string | null
          status_novo?: string | null
          tempo_decorrido_horas?: number | null
          usuario_email?: string | null
          usuario_nome: string
          usuario_nome_pessoa_id?: string | null
          usuario_setor?: string | null
        }
        Update: {
          criado_em?: string | null
          data_hora?: string | null
          detalhes?: any
          evento?: string
          id?: string
          numero_opl?: string
          observacoes?: string | null
          opl_id?: string
          setor?: string
          status_anterior?: string | null
          status_novo?: string | null
          tempo_decorrido_horas?: number | null
          usuario_email?: string | null
          usuario_nome?: string
          usuario_nome_pessoa_id?: string | null
          usuario_setor?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "logs_movimentacao_opl_fk"
            columns: ["opl_id"]
            isOneToOne: false
            referencedRelation: "oples"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "logs_movimentacao_opl_opl_id_fkey"
            columns: ["opl_id"]
            isOneToOne: false
            referencedRelation: "oples"
            referencedColumns: ["id"]
          },
        ]
      }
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
      cq_auditorias: {
        Row: {
          assinatura_responsavel_url: string | null
          assinatura_url: string | null
          auditor_nome: string | null
          auditor_nome_pessoa_id: string | null
          categoria_servico: string | null
          chassi: string | null
          created_at: string | null
          criado_por: string | null
          criado_por_pessoa_id: string | null
          data_auditoria: string | null
          id: string
          itens_checklist: any
          nao_conformidades: string | null
          numero_opl: string | null
          numero_os: string | null
          observacoes: string | null
          opl: string | null
          opl_id: string | null
          os_id: string | null
          responsavel_nome: string | null
          responsavel_nome_pessoa_id: string | null
          resultado: string | null
          seriais_instalados: any
          tempo_qualidade_horas: number | null
        }
        ComputedFields: never
        Insert: {
          assinatura_responsavel_url?: string | null
          assinatura_url?: string | null
          auditor_nome?: string | null
          auditor_nome_pessoa_id?: string | null
          categoria_servico?: string | null
          chassi?: string | null
          created_at?: string | null
          criado_por?: string | null
          criado_por_pessoa_id?: string | null
          data_auditoria?: string | null
          id?: string
          itens_checklist?: any
          nao_conformidades?: string | null
          numero_opl?: string | null
          numero_os?: string | null
          observacoes?: string | null
          opl?: string | null
          opl_id?: string | null
          os_id?: string | null
          responsavel_nome?: string | null
          responsavel_nome_pessoa_id?: string | null
          resultado?: string | null
          seriais_instalados?: any
          tempo_qualidade_horas?: number | null
        }
        Update: {
          assinatura_responsavel_url?: string | null
          assinatura_url?: string | null
          auditor_nome?: string | null
          auditor_nome_pessoa_id?: string | null
          categoria_servico?: string | null
          chassi?: string | null
          created_at?: string | null
          criado_por?: string | null
          criado_por_pessoa_id?: string | null
          data_auditoria?: string | null
          id?: string
          itens_checklist?: any
          nao_conformidades?: string | null
          numero_opl?: string | null
          numero_os?: string | null
          observacoes?: string | null
          opl?: string | null
          opl_id?: string | null
          os_id?: string | null
          responsavel_nome?: string | null
          responsavel_nome_pessoa_id?: string | null
          resultado?: string | null
          seriais_instalados?: any
          tempo_qualidade_horas?: number | null
        }
        Relationships: []
      }
      veiculos: {
        Row: {
          ano_ate: number | null
          ano_de: number | null
          ativo: boolean
          criado_em: string
          criado_por_nome: string | null
          criado_por_nome_pessoa_id: string | null
          fipe_codigo: string | null
          fipe_modelo_id: string | null
          id: string
          marca: string
          modelo: string
          nome_exibicao: string
          nome_norm: string | null
          observacoes: string | null
          tipo: string
        }
        ComputedFields: never
        Insert: {
          ano_ate?: number | null
          ano_de?: number | null
          ativo?: boolean
          criado_em?: string
          criado_por_nome?: string | null
          criado_por_nome_pessoa_id?: string | null
          fipe_codigo?: string | null
          fipe_modelo_id?: string | null
          id?: string
          marca: string
          modelo: string
          nome_exibicao: string
          nome_norm?: string | null
          observacoes?: string | null
          tipo?: string
        }
        Update: {
          ano_ate?: number | null
          ano_de?: number | null
          ativo?: boolean
          criado_em?: string
          criado_por_nome?: string | null
          criado_por_nome_pessoa_id?: string | null
          fipe_codigo?: string | null
          fipe_modelo_id?: string | null
          id?: string
          marca?: string
          modelo?: string
          nome_exibicao?: string
          nome_norm?: string | null
          observacoes?: string | null
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "veiculos_fipe_modelo_id_fkey"
            columns: ["fipe_modelo_id"]
            isOneToOne: false
            referencedRelation: "veiculos_fipe_modelos"
            referencedColumns: ["id"]
          },
        ]
      }
      op_acompanhamentos: {
        Row: {
          criado_em: string | null
          editado_em: string | null
          id: string
          referencia_desc: string | null
          referencia_id: string
          referencia_tipo: string
          setor: string | null
          texto: string
          texto_original: string | null
          usuario_id: string | null
          usuario_nome: string | null
          usuario_nome_pessoa_id: string | null
        }
        ComputedFields: never
        Insert: {
          criado_em?: string | null
          editado_em?: string | null
          id?: string
          referencia_desc?: string | null
          referencia_id: string
          referencia_tipo: string
          setor?: string | null
          texto: string
          texto_original?: string | null
          usuario_id?: string | null
          usuario_nome?: string | null
          usuario_nome_pessoa_id?: string | null
        }
        Update: {
          criado_em?: string | null
          editado_em?: string | null
          id?: string
          referencia_desc?: string | null
          referencia_id?: string
          referencia_tipo?: string
          setor?: string | null
          texto?: string
          texto_original?: string | null
          usuario_id?: string | null
          usuario_nome?: string | null
          usuario_nome_pessoa_id?: string | null
        }
        Relationships: []
      }
      configuracoes_sistema: {
        Row: {
          agendas_setores: any
          atualizado_em: string
          atualizado_por: string | null
          atualizado_por_pessoa_id: string | null
          chave: string
          descricao: string | null
          valor: string
        }
        ComputedFields: never
        Insert: {
          agendas_setores?: any
          atualizado_em?: string
          atualizado_por?: string | null
          atualizado_por_pessoa_id?: string | null
          chave: string
          descricao?: string | null
          valor?: string
        }
        Update: {
          agendas_setores?: any
          atualizado_em?: string
          atualizado_por?: string | null
          atualizado_por_pessoa_id?: string | null
          chave?: string
          descricao?: string | null
          valor?: string
        }
        Relationships: []
      }
      sac_ordens_servico: {
        Row: {
          acessorios: any
          acompanhamento_engenharia: boolean | null
          aprovado: boolean | null
          aprovador_nome: string | null
          aprovador_nome_pessoa_id: string | null
          arquivos_os: any
          assinatura_aprovacao_url: string | null
          assinatura_saida_url: string | null
          atendimento_externo: any
          atendimento_setor: string | null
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
          equipamentos_lista: any
          equipe_id: string | null
          equipe_nome: string | null
          fotos_entrada: any
          fotos_saida: any
          garantia_id: string | null
          horas_cobradas_cotacao: number | null
          id: string
          is_manutencao_veicular: boolean | null
          itens_cotacao: any
          itens_revisados: any
          kpi_execucao_horas: number | null
          kpi_orcamento_horas: number | null
          logs_acompanhamento_eng: any
          lote_descricao: string | null
          lote_id: string | null
          marca: string | null
          materiais_utilizados: any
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
        ComputedFields: never
        Insert: {
          acessorios?: any
          acompanhamento_engenharia?: boolean | null
          aprovado?: boolean | null
          aprovador_nome?: string | null
          aprovador_nome_pessoa_id?: string | null
          arquivos_os?: any
          assinatura_aprovacao_url?: string | null
          assinatura_saida_url?: string | null
          atendimento_externo?: any
          atendimento_setor?: string | null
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
          equipamentos_lista?: any
          equipe_id?: string | null
          equipe_nome?: string | null
          fotos_entrada?: any
          fotos_saida?: any
          garantia_id?: string | null
          horas_cobradas_cotacao?: number | null
          id?: string
          is_manutencao_veicular?: boolean | null
          itens_cotacao?: any
          itens_revisados?: any
          kpi_execucao_horas?: number | null
          kpi_orcamento_horas?: number | null
          logs_acompanhamento_eng?: any
          lote_descricao?: string | null
          lote_id?: string | null
          marca?: string | null
          materiais_utilizados?: any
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
          acessorios?: any
          acompanhamento_engenharia?: boolean | null
          aprovado?: boolean | null
          aprovador_nome?: string | null
          aprovador_nome_pessoa_id?: string | null
          arquivos_os?: any
          assinatura_aprovacao_url?: string | null
          assinatura_saida_url?: string | null
          atendimento_externo?: any
          atendimento_setor?: string | null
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
          equipamentos_lista?: any
          equipe_id?: string | null
          equipe_nome?: string | null
          fotos_entrada?: any
          fotos_saida?: any
          garantia_id?: string | null
          horas_cobradas_cotacao?: number | null
          id?: string
          is_manutencao_veicular?: boolean | null
          itens_cotacao?: any
          itens_revisados?: any
          kpi_execucao_horas?: number | null
          kpi_orcamento_horas?: number | null
          logs_acompanhamento_eng?: any
          lote_descricao?: string | null
          lote_id?: string | null
          marca?: string | null
          materiais_utilizados?: any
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
      clientes: {
        Row: {
          atualizado_em: string | null
          bairro: string | null
          cargo_contato: string | null
          cep: string | null
          cidade: string | null
          cidade_norm: string | null
          complemento: string | null
          criado_em: string | null
          documento: string | null
          documento_norm: string | null
          emails: any
          empresa: string | null
          empresa_id: string | null
          empresa_norm: string | null
          endereco: string | null
          estado: string | null
          foco_id: string | null
          id: string
          nome: string
          nome_contato: string | null
          nome_norm: string | null
          numero: string | null
          observacoes: string | null
          telefones: any
          tipo: string | null
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string | null
          bairro?: string | null
          cargo_contato?: string | null
          cep?: string | null
          cidade?: string | null
          cidade_norm?: string | null
          complemento?: string | null
          criado_em?: string | null
          documento?: string | null
          documento_norm?: string | null
          emails?: any
          empresa?: string | null
          empresa_id?: string | null
          empresa_norm?: string | null
          endereco?: string | null
          estado?: string | null
          foco_id?: string | null
          id?: string
          nome: string
          nome_contato?: string | null
          nome_norm?: string | null
          numero?: string | null
          observacoes?: string | null
          telefones?: any
          tipo?: string | null
        }
        Update: {
          atualizado_em?: string | null
          bairro?: string | null
          cargo_contato?: string | null
          cep?: string | null
          cidade?: string | null
          cidade_norm?: string | null
          complemento?: string | null
          criado_em?: string | null
          documento?: string | null
          documento_norm?: string | null
          emails?: any
          empresa?: string | null
          empresa_id?: string | null
          empresa_norm?: string | null
          endereco?: string | null
          estado?: string | null
          foco_id?: string | null
          id?: string
          nome?: string
          nome_contato?: string | null
          nome_norm?: string | null
          numero?: string | null
          observacoes?: string | null
          telefones?: any
          tipo?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "clientes_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
        ]
      }
      oples_reboque_modelos: {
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
          etapas: any
          grupo_id: string | null
          id: string
          informacoes: any
          itens: any
          membros: any
          motivo_cancelamento: string | null
          observacoes: string | null
          origem: string | null
          pagamento_terceiro: any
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
          trechos: any
          vinculo_descricao: string | null
          vinculo_id: string | null
          vinculo_tipo: string | null
          vinculos: any
        }
        ComputedFields: never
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
          etapas?: any
          grupo_id?: string | null
          id?: string
          informacoes?: any
          itens?: any
          membros?: any
          motivo_cancelamento?: string | null
          observacoes?: string | null
          origem?: string | null
          pagamento_terceiro?: any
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
          trechos?: any
          vinculo_descricao?: string | null
          vinculo_id?: string | null
          vinculo_tipo?: string | null
          vinculos?: any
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
          etapas?: any
          grupo_id?: string | null
          id?: string
          informacoes?: any
          itens?: any
          membros?: any
          motivo_cancelamento?: string | null
          observacoes?: string | null
          origem?: string | null
          pagamento_terceiro?: any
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
          trechos?: any
          vinculo_descricao?: string | null
          vinculo_id?: string | null
          vinculo_tipo?: string | null
          vinculos?: any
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
      engenharia_desenvolvimento: {
        Row: {
          anexos: any
          area_livre: string | null
          atualizado_em: string
          cliente_nome: string | null
          cliente_nome_norm: string | null
          concluida: boolean
          criado_em: string
          criado_por: string | null
          criado_por_nome: string | null
          criado_por_nome_pessoa_id: string | null
          criado_por_pessoa_id: string | null
          descricao: string | null
          descricao_norm: string | null
          espera_material: any
          etapas: any
          historico: any
          id: string
          mudancas: any
          numero_opl: string | null
          numero_opl_norm: string | null
          opl_id: string | null
          opl_ids: string[]
          origem: string
          preciso_para: string | null
          previsao_entrega: string | null
          prioridade: string | null
          responsavel_pedido_id: string | null
          situacao: string
          solicitado_por_setor: string | null
          solicitante_email: string | null
          solicitante_nome: string | null
          solicitante_nome_pessoa_id: string | null
          tipo_desenvolvimento: string | null
          titulo: string
          titulo_norm: string | null
          veiculo_id: string | null
          veiculo_nome: string | null
        }
        ComputedFields: never
        Insert: {
          anexos?: any
          area_livre?: string | null
          atualizado_em?: string
          cliente_nome?: string | null
          cliente_nome_norm?: string | null
          concluida?: boolean
          criado_em?: string
          criado_por?: string | null
          criado_por_nome?: string | null
          criado_por_nome_pessoa_id?: string | null
          criado_por_pessoa_id?: string | null
          descricao?: string | null
          descricao_norm?: string | null
          espera_material?: any
          etapas?: any
          historico?: any
          id?: string
          mudancas?: any
          numero_opl?: string | null
          numero_opl_norm?: string | null
          opl_id?: string | null
          opl_ids?: string[]
          origem?: string
          preciso_para?: string | null
          previsao_entrega?: string | null
          prioridade?: string | null
          responsavel_pedido_id?: string | null
          situacao?: string
          solicitado_por_setor?: string | null
          solicitante_email?: string | null
          solicitante_nome?: string | null
          solicitante_nome_pessoa_id?: string | null
          tipo_desenvolvimento?: string | null
          titulo: string
          titulo_norm?: string | null
          veiculo_id?: string | null
          veiculo_nome?: string | null
        }
        Update: {
          anexos?: any
          area_livre?: string | null
          atualizado_em?: string
          cliente_nome?: string | null
          cliente_nome_norm?: string | null
          concluida?: boolean
          criado_em?: string
          criado_por?: string | null
          criado_por_nome?: string | null
          criado_por_nome_pessoa_id?: string | null
          criado_por_pessoa_id?: string | null
          descricao?: string | null
          descricao_norm?: string | null
          espera_material?: any
          etapas?: any
          historico?: any
          id?: string
          mudancas?: any
          numero_opl?: string | null
          numero_opl_norm?: string | null
          opl_id?: string | null
          opl_ids?: string[]
          origem?: string
          preciso_para?: string | null
          previsao_entrega?: string | null
          prioridade?: string | null
          responsavel_pedido_id?: string | null
          situacao?: string
          solicitado_por_setor?: string | null
          solicitante_email?: string | null
          solicitante_nome?: string | null
          solicitante_nome_pessoa_id?: string | null
          tipo_desenvolvimento?: string | null
          titulo?: string
          titulo_norm?: string | null
          veiculo_id?: string | null
          veiculo_nome?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "engenharia_desenvolvimento_opl_id_fkey"
            columns: ["opl_id"]
            isOneToOne: false
            referencedRelation: "oples"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "engenharia_desenvolvimento_responsavel_pedido_id_fkey"
            columns: ["responsavel_pedido_id"]
            isOneToOne: false
            referencedRelation: "auth_usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      licitacao_pedidos: {
        Row: {
          criado_em: string
          criado_por: string | null
          criado_por_nome: string | null
          criado_por_nome_pessoa_id: string | null
          criado_por_pessoa_id: string | null
          data_pedido: string | null
          documento: string | null
          endereco_id: string | null
          id: string
          item_id: string
          licitacao_id: string
          observacao: string | null
          opl: string | null
          opl_id: string | null
          prazo_entrega: string | null
          quantidade: number
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          criado_por?: string | null
          criado_por_nome?: string | null
          criado_por_nome_pessoa_id?: string | null
          criado_por_pessoa_id?: string | null
          data_pedido?: string | null
          documento?: string | null
          endereco_id?: string | null
          id?: string
          item_id: string
          licitacao_id: string
          observacao?: string | null
          opl?: string | null
          opl_id?: string | null
          prazo_entrega?: string | null
          quantidade: number
        }
        Update: {
          criado_em?: string
          criado_por?: string | null
          criado_por_nome?: string | null
          criado_por_nome_pessoa_id?: string | null
          criado_por_pessoa_id?: string | null
          data_pedido?: string | null
          documento?: string | null
          endereco_id?: string | null
          id?: string
          item_id?: string
          licitacao_id?: string
          observacao?: string | null
          opl?: string | null
          opl_id?: string | null
          prazo_entrega?: string | null
          quantidade?: number
        }
        Relationships: [
          {
            foreignKeyName: "licitacao_pedidos_endereco_id_fkey"
            columns: ["endereco_id"]
            isOneToOne: false
            referencedRelation: "licitacao_enderecos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "licitacao_pedidos_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "licitacao_contrato_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "licitacao_pedidos_licitacao_id_fkey"
            columns: ["licitacao_id"]
            isOneToOne: false
            referencedRelation: "licitacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "licitacao_pedidos_licitacao_id_fkey"
            columns: ["licitacao_id"]
            isOneToOne: false
            referencedRelation: "licitacoes_basico"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "licitacao_pedidos_opl_id_fkey"
            columns: ["opl_id"]
            isOneToOne: false
            referencedRelation: "oples"
            referencedColumns: ["id"]
          },
        ]
      }
      pcp_fretes: {
        Row: {
          aviso_sem_entrega_em: string | null
          canhoto_nome: string | null
          canhoto_url: string | null
          cep_destino: string | null
          cep_origem: string | null
          cnpj_cpf_destinatario: string | null
          cnpj_cpf_pagador: string | null
          cnpj_cpf_remetente: string | null
          codigo_rastreio: string | null
          criado_em: string
          criado_por: string | null
          criado_por_nome: string | null
          criado_por_nome_pessoa_id: string | null
          criado_por_pessoa_id: string | null
          data_coleta: string | null
          data_entrega: string | null
          data_prevista: string | null
          descricao: string
          destino: string | null
          destino_destinatario: string | null
          destino_endereco: string | null
          destino_telefone: string | null
          direcao: string
          empresa: string | null
          grupo_envio_id: string | null
          grupo_envio_obs: string | null
          id: string
          justificativa_vencedora: string | null
          medida_altura: number | null
          medida_comprimento: number | null
          medida_largura: number | null
          numero_cte: string | null
          observacoes: string | null
          origem: string | null
          pedido_compra_id: string | null
          peso_total: number | null
          quantidade_volumes: number | null
          status: string
          transportadora: string | null
          url_rastreio: string | null
          valor_frete: number | null
          valor_nota: number | null
          vencedora_id: string | null
          vinculo_desc: string | null
          vinculo_id: string | null
          vinculo_tipo: string | null
        }
        ComputedFields: never
        Insert: {
          aviso_sem_entrega_em?: string | null
          canhoto_nome?: string | null
          canhoto_url?: string | null
          cep_destino?: string | null
          cep_origem?: string | null
          cnpj_cpf_destinatario?: string | null
          cnpj_cpf_pagador?: string | null
          cnpj_cpf_remetente?: string | null
          codigo_rastreio?: string | null
          criado_em?: string
          criado_por?: string | null
          criado_por_nome?: string | null
          criado_por_nome_pessoa_id?: string | null
          criado_por_pessoa_id?: string | null
          data_coleta?: string | null
          data_entrega?: string | null
          data_prevista?: string | null
          descricao: string
          destino?: string | null
          destino_destinatario?: string | null
          destino_endereco?: string | null
          destino_telefone?: string | null
          direcao?: string
          empresa?: string | null
          grupo_envio_id?: string | null
          grupo_envio_obs?: string | null
          id?: string
          justificativa_vencedora?: string | null
          medida_altura?: number | null
          medida_comprimento?: number | null
          medida_largura?: number | null
          numero_cte?: string | null
          observacoes?: string | null
          origem?: string | null
          pedido_compra_id?: string | null
          peso_total?: number | null
          quantidade_volumes?: number | null
          status?: string
          transportadora?: string | null
          url_rastreio?: string | null
          valor_frete?: number | null
          valor_nota?: number | null
          vencedora_id?: string | null
          vinculo_desc?: string | null
          vinculo_id?: string | null
          vinculo_tipo?: string | null
        }
        Update: {
          aviso_sem_entrega_em?: string | null
          canhoto_nome?: string | null
          canhoto_url?: string | null
          cep_destino?: string | null
          cep_origem?: string | null
          cnpj_cpf_destinatario?: string | null
          cnpj_cpf_pagador?: string | null
          cnpj_cpf_remetente?: string | null
          codigo_rastreio?: string | null
          criado_em?: string
          criado_por?: string | null
          criado_por_nome?: string | null
          criado_por_nome_pessoa_id?: string | null
          criado_por_pessoa_id?: string | null
          data_coleta?: string | null
          data_entrega?: string | null
          data_prevista?: string | null
          descricao?: string
          destino?: string | null
          destino_destinatario?: string | null
          destino_endereco?: string | null
          destino_telefone?: string | null
          direcao?: string
          empresa?: string | null
          grupo_envio_id?: string | null
          grupo_envio_obs?: string | null
          id?: string
          justificativa_vencedora?: string | null
          medida_altura?: number | null
          medida_comprimento?: number | null
          medida_largura?: number | null
          numero_cte?: string | null
          observacoes?: string | null
          origem?: string | null
          pedido_compra_id?: string | null
          peso_total?: number | null
          quantidade_volumes?: number | null
          status?: string
          transportadora?: string | null
          url_rastreio?: string | null
          valor_frete?: number | null
          valor_nota?: number | null
          vencedora_id?: string | null
          vinculo_desc?: string | null
          vinculo_id?: string | null
          vinculo_tipo?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pcp_fretes_empresa_fkey"
            columns: ["empresa"]
            isOneToOne: false
            referencedRelation: "fiscal_emitentes"
            referencedColumns: ["codigo"]
          },
          {
            foreignKeyName: "pcp_fretes_pedido_compra_id_fkey"
            columns: ["pedido_compra_id"]
            isOneToOne: false
            referencedRelation: "pcp_pedidos_compra"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pcp_fretes_vencedora_fk"
            columns: ["vencedora_id"]
            isOneToOne: false
            referencedRelation: "pcp_cotacoes_fretes"
            referencedColumns: ["id"]
          },
        ]
      }
      engenharia_horas_tarefas: {
        Row: {
          atualizado_em: string
          criado_em: string
          criado_por: string | null
          criado_por_nome: string | null
          criado_por_nome_pessoa_id: string | null
          criado_por_pessoa_id: string | null
          data_conclusao: string | null
          data_inicio: string | null
          id: string
          numero_opl: string | null
          observacoes: string | null
          opl_id: string | null
          participantes: any
          pausas: any
          prazo: string | null
          responsavel_nome: string | null
          responsavel_nome_pessoa_id: string | null
          status: string
          tempo_pausado_segundos: number
          tempo_total_segundos: number | null
          titulo: string
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          criado_em?: string
          criado_por?: string | null
          criado_por_nome?: string | null
          criado_por_nome_pessoa_id?: string | null
          criado_por_pessoa_id?: string | null
          data_conclusao?: string | null
          data_inicio?: string | null
          id?: string
          numero_opl?: string | null
          observacoes?: string | null
          opl_id?: string | null
          participantes?: any
          pausas?: any
          prazo?: string | null
          responsavel_nome?: string | null
          responsavel_nome_pessoa_id?: string | null
          status?: string
          tempo_pausado_segundos?: number
          tempo_total_segundos?: number | null
          titulo: string
        }
        Update: {
          atualizado_em?: string
          criado_em?: string
          criado_por?: string | null
          criado_por_nome?: string | null
          criado_por_nome_pessoa_id?: string | null
          criado_por_pessoa_id?: string | null
          data_conclusao?: string | null
          data_inicio?: string | null
          id?: string
          numero_opl?: string | null
          observacoes?: string | null
          opl_id?: string | null
          participantes?: any
          pausas?: any
          prazo?: string | null
          responsavel_nome?: string | null
          responsavel_nome_pessoa_id?: string | null
          status?: string
          tempo_pausado_segundos?: number
          tempo_total_segundos?: number | null
          titulo?: string
        }
        Relationships: [
          {
            foreignKeyName: "engenharia_horas_tarefas_opl_id_fkey"
            columns: ["opl_id"]
            isOneToOne: false
            referencedRelation: "oples"
            referencedColumns: ["id"]
          },
        ]
      }
      ajustes_trabalhos: {
        Row: {
          chassi: string | null
          criado_por: string | null
          criado_por_nome: string | null
          criado_por_nome_pessoa_id: string | null
          criado_por_pessoa_id: string | null
          data_abertura: string | null
          data_atualizacao: string | null
          data_conclusao: string | null
          data_fechamento: string | null
          data_inicio: string | null
          data_limite: string | null
          descricao: string | null
          descricao_defeito: string | null
          id: string
          logs_ajuste: string[] | null
          numero_ajuste: string | null
          observacoes: string | null
          opl: string | null
          opl_referencia: string | null
          prioridade: string | null
          requerente: string | null
          responsavel: string | null
          responsavel_ajuste: string | null
          responsavel_ajuste_pessoa_id: string | null
          setor: string | null
          setor_origem: string | null
          solucao_engenharia: string | null
          status: string | null
          status_ajuste: string | null
          tempo_execucao_horas: number | null
        }
        ComputedFields: never
        Insert: {
          chassi?: string | null
          criado_por?: string | null
          criado_por_nome?: string | null
          criado_por_nome_pessoa_id?: string | null
          criado_por_pessoa_id?: string | null
          data_abertura?: string | null
          data_atualizacao?: string | null
          data_conclusao?: string | null
          data_fechamento?: string | null
          data_inicio?: string | null
          data_limite?: string | null
          descricao?: string | null
          descricao_defeito?: string | null
          id?: string
          logs_ajuste?: string[] | null
          numero_ajuste?: string | null
          observacoes?: string | null
          opl?: string | null
          opl_referencia?: string | null
          prioridade?: string | null
          requerente?: string | null
          responsavel?: string | null
          responsavel_ajuste?: string | null
          responsavel_ajuste_pessoa_id?: string | null
          setor?: string | null
          setor_origem?: string | null
          solucao_engenharia?: string | null
          status?: string | null
          status_ajuste?: string | null
          tempo_execucao_horas?: number | null
        }
        Update: {
          chassi?: string | null
          criado_por?: string | null
          criado_por_nome?: string | null
          criado_por_nome_pessoa_id?: string | null
          criado_por_pessoa_id?: string | null
          data_abertura?: string | null
          data_atualizacao?: string | null
          data_conclusao?: string | null
          data_fechamento?: string | null
          data_inicio?: string | null
          data_limite?: string | null
          descricao?: string | null
          descricao_defeito?: string | null
          id?: string
          logs_ajuste?: string[] | null
          numero_ajuste?: string | null
          observacoes?: string | null
          opl?: string | null
          opl_referencia?: string | null
          prioridade?: string | null
          requerente?: string | null
          responsavel?: string | null
          responsavel_ajuste?: string | null
          responsavel_ajuste_pessoa_id?: string | null
          setor?: string | null
          setor_origem?: string | null
          solucao_engenharia?: string | null
          status?: string | null
          status_ajuste?: string | null
          tempo_execucao_horas?: number | null
        }
        Relationships: []
      }
      agendamentos_manutencao: {
        Row: {
          agendado_por: string | null
          agendado_por_pessoa_id: string | null
          chassi: string | null
          cliente_nome: string | null
          created_at: string | null
          data_agendamento: string
          id: string
          modelo: string | null
          numero_opl: string | null
          observacoes: string | null
          opl_id: string | null
          participantes: any
          periodo: string
        }
        ComputedFields: never
        Insert: {
          agendado_por?: string | null
          agendado_por_pessoa_id?: string | null
          chassi?: string | null
          cliente_nome?: string | null
          created_at?: string | null
          data_agendamento: string
          id?: string
          modelo?: string | null
          numero_opl?: string | null
          observacoes?: string | null
          opl_id?: string | null
          participantes?: any
          periodo: string
        }
        Update: {
          agendado_por?: string | null
          agendado_por_pessoa_id?: string | null
          chassi?: string | null
          cliente_nome?: string | null
          created_at?: string | null
          data_agendamento?: string
          id?: string
          modelo?: string | null
          numero_opl?: string | null
          observacoes?: string | null
          opl_id?: string | null
          participantes?: any
          periodo?: string
        }
        Relationships: []
      }
      veiculo_regras: {
        Row: {
          criado_em: string
          criado_por_nome: string | null
          criado_por_nome_pessoa_id: string | null
          id: string
          nome: string | null
          ordem: number
          veiculo_id: string
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          criado_por_nome?: string | null
          criado_por_nome_pessoa_id?: string | null
          id?: string
          nome?: string | null
          ordem?: number
          veiculo_id: string
        }
        Update: {
          criado_em?: string
          criado_por_nome?: string | null
          criado_por_nome_pessoa_id?: string | null
          id?: string
          nome?: string | null
          ordem?: number
          veiculo_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "veiculo_regras_veiculo_id_fkey"
            columns: ["veiculo_id"]
            isOneToOne: false
            referencedRelation: "veiculos"
            referencedColumns: ["id"]
          },
        ]
      }
      item_perguntas: {
        Row: {
          criado_em: string
          criado_por_nome: string | null
          criado_por_nome_pessoa_id: string | null
          id: string
          item_id: string | null
          opcao_pai_id: string | null
          ordem: number
          quando_algum_item: string[] | null
          quando_itens: string[] | null
          quando_tambem_algum_item: string[] | null
          quando_veiculo_tipo: string[] | null
          texto: string
          tipo: string
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          criado_por_nome?: string | null
          criado_por_nome_pessoa_id?: string | null
          id?: string
          item_id?: string | null
          opcao_pai_id?: string | null
          ordem?: number
          quando_algum_item?: string[] | null
          quando_itens?: string[] | null
          quando_tambem_algum_item?: string[] | null
          quando_veiculo_tipo?: string[] | null
          texto: string
          tipo?: string
        }
        Update: {
          criado_em?: string
          criado_por_nome?: string | null
          criado_por_nome_pessoa_id?: string | null
          id?: string
          item_id?: string | null
          opcao_pai_id?: string | null
          ordem?: number
          quando_algum_item?: string[] | null
          quando_itens?: string[] | null
          quando_tambem_algum_item?: string[] | null
          quando_veiculo_tipo?: string[] | null
          texto?: string
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "item_perguntas_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "cadastro_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "item_perguntas_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_estoque_disponivel"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "item_perguntas_opcao_pai_fk"
            columns: ["opcao_pai_id"]
            isOneToOne: false
            referencedRelation: "item_pergunta_opcoes"
            referencedColumns: ["id"]
          },
        ]
      }
      item_pergunta_opcoes: {
        Row: {
          auto_quando_itens: string[] | null
          id: string
          ordem: number
          pergunta_id: string
          rotulo: string
        }
        ComputedFields: never
        Insert: {
          auto_quando_itens?: string[] | null
          id?: string
          ordem?: number
          pergunta_id: string
          rotulo: string
        }
        Update: {
          auto_quando_itens?: string[] | null
          id?: string
          ordem?: number
          pergunta_id?: string
          rotulo?: string
        }
        Relationships: [
          {
            foreignKeyName: "item_pergunta_opcoes_pergunta_id_fkey"
            columns: ["pergunta_id"]
            isOneToOne: false
            referencedRelation: "item_perguntas"
            referencedColumns: ["id"]
          },
        ]
      }
      veiculo_item_materiais: {
        Row: {
          acao: string
          criado_em: string
          criado_por_nome: string | null
          criado_por_nome_pessoa_id: string | null
          id: string
          item_id: string
          material_item_id: string
          multiplicar_pergunta_id: string | null
          observacoes: string | null
          opcao_id: string | null
          ordem: number
          quantidade: number
          veiculo_id: string
        }
        ComputedFields: never
        Insert: {
          acao?: string
          criado_em?: string
          criado_por_nome?: string | null
          criado_por_nome_pessoa_id?: string | null
          id?: string
          item_id: string
          material_item_id: string
          multiplicar_pergunta_id?: string | null
          observacoes?: string | null
          opcao_id?: string | null
          ordem?: number
          quantidade?: number
          veiculo_id: string
        }
        Update: {
          acao?: string
          criado_em?: string
          criado_por_nome?: string | null
          criado_por_nome_pessoa_id?: string | null
          id?: string
          item_id?: string
          material_item_id?: string
          multiplicar_pergunta_id?: string | null
          observacoes?: string | null
          opcao_id?: string | null
          ordem?: number
          quantidade?: number
          veiculo_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "veiculo_item_materiais_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "cadastro_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "veiculo_item_materiais_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_estoque_disponivel"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "veiculo_item_materiais_material_item_id_fkey"
            columns: ["material_item_id"]
            isOneToOne: false
            referencedRelation: "cadastro_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "veiculo_item_materiais_material_item_id_fkey"
            columns: ["material_item_id"]
            isOneToOne: false
            referencedRelation: "vw_estoque_disponivel"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "veiculo_item_materiais_multiplicar_pergunta_id_fkey"
            columns: ["multiplicar_pergunta_id"]
            isOneToOne: false
            referencedRelation: "item_perguntas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "veiculo_item_materiais_opcao_id_fkey"
            columns: ["opcao_id"]
            isOneToOne: false
            referencedRelation: "item_pergunta_opcoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "veiculo_item_materiais_veiculo_id_fkey"
            columns: ["veiculo_id"]
            isOneToOne: false
            referencedRelation: "veiculos"
            referencedColumns: ["id"]
          },
        ]
      }
      veiculo_regra_condicoes: {
        Row: {
          id: string
          item_id: string | null
          opcao_id: string | null
          pergunta_id: string | null
          regra_id: string
          tipo: string
          valor_numerico: number | null
        }
        ComputedFields: never
        Insert: {
          id?: string
          item_id?: string | null
          opcao_id?: string | null
          pergunta_id?: string | null
          regra_id: string
          tipo: string
          valor_numerico?: number | null
        }
        Update: {
          id?: string
          item_id?: string | null
          opcao_id?: string | null
          pergunta_id?: string | null
          regra_id?: string
          tipo?: string
          valor_numerico?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "veiculo_regra_condicoes_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "cadastro_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "veiculo_regra_condicoes_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_estoque_disponivel"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "veiculo_regra_condicoes_opcao_id_fkey"
            columns: ["opcao_id"]
            isOneToOne: false
            referencedRelation: "item_pergunta_opcoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "veiculo_regra_condicoes_pergunta_id_fkey"
            columns: ["pergunta_id"]
            isOneToOne: false
            referencedRelation: "item_perguntas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "veiculo_regra_condicoes_regra_id_fkey"
            columns: ["regra_id"]
            isOneToOne: false
            referencedRelation: "veiculo_regras"
            referencedColumns: ["id"]
          },
        ]
      }
      veiculo_regra_materiais: {
        Row: {
          acao: string
          id: string
          material_item_id: string
          ordem: number
          quantidade: number
          regra_id: string
        }
        ComputedFields: never
        Insert: {
          acao?: string
          id?: string
          material_item_id: string
          ordem?: number
          quantidade?: number
          regra_id: string
        }
        Update: {
          acao?: string
          id?: string
          material_item_id?: string
          ordem?: number
          quantidade?: number
          regra_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "veiculo_regra_materiais_material_item_id_fkey"
            columns: ["material_item_id"]
            isOneToOne: false
            referencedRelation: "cadastro_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "veiculo_regra_materiais_material_item_id_fkey"
            columns: ["material_item_id"]
            isOneToOne: false
            referencedRelation: "vw_estoque_disponivel"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "veiculo_regra_materiais_regra_id_fkey"
            columns: ["regra_id"]
            isOneToOne: false
            referencedRelation: "veiculo_regras"
            referencedColumns: ["id"]
          },
        ]
      }
      op_configuracao_respostas: {
        Row: {
          automatica: boolean
          id: string
          item_id: string | null
          opcao_id: string | null
          opl_id: string
          pergunta_id: string
          respondido_em: string
          respondido_por: string | null
          respondido_por_pessoa_id: string | null
          valor_numerico: number | null
        }
        ComputedFields: never
        Insert: {
          automatica?: boolean
          id?: string
          item_id?: string | null
          opcao_id?: string | null
          opl_id: string
          pergunta_id: string
          respondido_em?: string
          respondido_por?: string | null
          respondido_por_pessoa_id?: string | null
          valor_numerico?: number | null
        }
        Update: {
          automatica?: boolean
          id?: string
          item_id?: string | null
          opcao_id?: string | null
          opl_id?: string
          pergunta_id?: string
          respondido_em?: string
          respondido_por?: string | null
          respondido_por_pessoa_id?: string | null
          valor_numerico?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "op_configuracao_respostas_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "cadastro_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "op_configuracao_respostas_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_estoque_disponivel"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "op_configuracao_respostas_opcao_id_fkey"
            columns: ["opcao_id"]
            isOneToOne: false
            referencedRelation: "item_pergunta_opcoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "op_configuracao_respostas_opl_id_fkey"
            columns: ["opl_id"]
            isOneToOne: false
            referencedRelation: "oples"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "op_configuracao_respostas_pergunta_id_fkey"
            columns: ["pergunta_id"]
            isOneToOne: false
            referencedRelation: "item_perguntas"
            referencedColumns: ["id"]
          },
        ]
      }
      fluxo_config: {
        Row: {
          atualizado_em: string
          atualizado_por: string | null
          atualizado_por_pessoa_id: string | null
          fluxo: string
          veiculo_modo: string
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          atualizado_por?: string | null
          atualizado_por_pessoa_id?: string | null
          fluxo: string
          veiculo_modo?: string
        }
        Update: {
          atualizado_em?: string
          atualizado_por?: string | null
          atualizado_por_pessoa_id?: string | null
          fluxo?: string
          veiculo_modo?: string
        }
        Relationships: []
      }
      responsaveis_producao: {
        Row: {
          adicionado_por: string | null
          adicionado_por_nome: string | null
          adicionado_por_nome_pessoa_id: string | null
          adicionado_por_pessoa_id: string | null
          criado_em: string
          id: string
          papel: string
          referencia_id: string
          tecnico_id: string | null
          tecnico_nome: string
          tecnico_nome_pessoa_id: string | null
          tipo: string
        }
        ComputedFields: never
        Insert: {
          adicionado_por?: string | null
          adicionado_por_nome?: string | null
          adicionado_por_nome_pessoa_id?: string | null
          adicionado_por_pessoa_id?: string | null
          criado_em?: string
          id?: string
          papel?: string
          referencia_id: string
          tecnico_id?: string | null
          tecnico_nome: string
          tecnico_nome_pessoa_id?: string | null
          tipo: string
        }
        Update: {
          adicionado_por?: string | null
          adicionado_por_nome?: string | null
          adicionado_por_nome_pessoa_id?: string | null
          adicionado_por_pessoa_id?: string | null
          criado_em?: string
          id?: string
          papel?: string
          referencia_id?: string
          tecnico_id?: string | null
          tecnico_nome?: string
          tecnico_nome_pessoa_id?: string | null
          tipo?: string
        }
        Relationships: []
      }
      crm_anexos: {
        Row: {
          criado_em: string | null
          criado_por: string | null
          criado_por_pessoa_id: string | null
          id: string
          mime_type: string | null
          nome: string
          oportunidade_id: string
          tamanho: number | null
          tipo: string
          url: string
        }
        ComputedFields: never
        Insert: {
          criado_em?: string | null
          criado_por?: string | null
          criado_por_pessoa_id?: string | null
          id?: string
          mime_type?: string | null
          nome: string
          oportunidade_id: string
          tamanho?: number | null
          tipo?: string
          url: string
        }
        Update: {
          criado_em?: string | null
          criado_por?: string | null
          criado_por_pessoa_id?: string | null
          id?: string
          mime_type?: string | null
          nome?: string
          oportunidade_id?: string
          tamanho?: number | null
          tipo?: string
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "crm_anexos_oportunidade_id_fkey"
            columns: ["oportunidade_id"]
            isOneToOne: false
            referencedRelation: "crm_oportunidades"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "crm_anexos_oportunidade_id_fkey"
            columns: ["oportunidade_id"]
            isOneToOne: false
            referencedRelation: "crm_oportunidades_basico"
            referencedColumns: ["id"]
          },
        ]
      }
      cq_checklist_itens: {
        Row: {
          ativo: boolean | null
          categoria_nome: string | null
          categoria_servico_id: string | null
          created_at: string | null
          criado_por: string | null
          criado_por_pessoa_id: string | null
          descricao: string | null
          id: string
          item_texto: string
          ordem: number | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean | null
          categoria_nome?: string | null
          categoria_servico_id?: string | null
          created_at?: string | null
          criado_por?: string | null
          criado_por_pessoa_id?: string | null
          descricao?: string | null
          id?: string
          item_texto: string
          ordem?: number | null
        }
        Update: {
          ativo?: boolean | null
          categoria_nome?: string | null
          categoria_servico_id?: string | null
          created_at?: string | null
          criado_por?: string | null
          criado_por_pessoa_id?: string | null
          descricao?: string | null
          id?: string
          item_texto?: string
          ordem?: number | null
        }
        Relationships: []
      }
      compras_entregas: {
        Row: {
          alerta_mencionado_em: string | null
          atualizado_em: string
          cotacao_id: string | null
          criado_em: string
          criado_por: string | null
          criado_por_pessoa_id: string | null
          data_prevista: string
          data_recebimento_real: string | null
          fornecedor: string | null
          id: string
          itens: any
          numero_nf: string | null
          observacoes: string | null
          pedido_id: string
          posicao_em: string | null
          quantidade_recebida: number | null
          recebida_em: string | null
          recebida_por: string | null
          recebida_por_pessoa_id: string | null
          situacao: string
        }
        ComputedFields: never
        Insert: {
          alerta_mencionado_em?: string | null
          atualizado_em?: string
          cotacao_id?: string | null
          criado_em?: string
          criado_por?: string | null
          criado_por_pessoa_id?: string | null
          data_prevista: string
          data_recebimento_real?: string | null
          fornecedor?: string | null
          id?: string
          itens?: any
          numero_nf?: string | null
          observacoes?: string | null
          pedido_id: string
          posicao_em?: string | null
          quantidade_recebida?: number | null
          recebida_em?: string | null
          recebida_por?: string | null
          recebida_por_pessoa_id?: string | null
          situacao?: string
        }
        Update: {
          alerta_mencionado_em?: string | null
          atualizado_em?: string
          cotacao_id?: string | null
          criado_em?: string
          criado_por?: string | null
          criado_por_pessoa_id?: string | null
          data_prevista?: string
          data_recebimento_real?: string | null
          fornecedor?: string | null
          id?: string
          itens?: any
          numero_nf?: string | null
          observacoes?: string | null
          pedido_id?: string
          posicao_em?: string | null
          quantidade_recebida?: number | null
          recebida_em?: string | null
          recebida_por?: string | null
          recebida_por_pessoa_id?: string | null
          situacao?: string
        }
        Relationships: [
          {
            foreignKeyName: "compras_entregas_pedido_id_fkey"
            columns: ["pedido_id"]
            isOneToOne: false
            referencedRelation: "pcp_pedidos_compra"
            referencedColumns: ["id"]
          },
        ]
      }
      centro_custo_despesas: {
        Row: {
          categoria_id: string | null
          centro_custo_id: string
          competencia: string | null
          criado_em: string | null
          criado_por: string | null
          criado_por_nome: string | null
          criado_por_nome_pessoa_id: string | null
          criado_por_pessoa_id: string | null
          data: string
          descricao: string
          despesa_pai_id: string | null
          empresa: string | null
          fornecedor: string | null
          id: string
          num_parcelas: number | null
          numero_nf: string | null
          parcelado: boolean | null
          rateio_grupo_id: string | null
          rateio_percentual: number | null
          recorrencia_id: string | null
          titulo_id: string | null
          valor: number
          valor_total_negociado: number | null
        }
        ComputedFields: never
        Insert: {
          categoria_id?: string | null
          centro_custo_id: string
          competencia?: string | null
          criado_em?: string | null
          criado_por?: string | null
          criado_por_nome?: string | null
          criado_por_nome_pessoa_id?: string | null
          criado_por_pessoa_id?: string | null
          data?: string
          descricao: string
          despesa_pai_id?: string | null
          empresa?: string | null
          fornecedor?: string | null
          id?: string
          num_parcelas?: number | null
          numero_nf?: string | null
          parcelado?: boolean | null
          rateio_grupo_id?: string | null
          rateio_percentual?: number | null
          recorrencia_id?: string | null
          titulo_id?: string | null
          valor: number
          valor_total_negociado?: number | null
        }
        Update: {
          categoria_id?: string | null
          centro_custo_id?: string
          competencia?: string | null
          criado_em?: string | null
          criado_por?: string | null
          criado_por_nome?: string | null
          criado_por_nome_pessoa_id?: string | null
          criado_por_pessoa_id?: string | null
          data?: string
          descricao?: string
          despesa_pai_id?: string | null
          empresa?: string | null
          fornecedor?: string | null
          id?: string
          num_parcelas?: number | null
          numero_nf?: string | null
          parcelado?: boolean | null
          rateio_grupo_id?: string | null
          rateio_percentual?: number | null
          recorrencia_id?: string | null
          titulo_id?: string | null
          valor?: number
          valor_total_negociado?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "centro_custo_despesas_categoria_id_fkey"
            columns: ["categoria_id"]
            isOneToOne: false
            referencedRelation: "centro_custo_categorias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "centro_custo_despesas_centro_custo_id_fkey"
            columns: ["centro_custo_id"]
            isOneToOne: false
            referencedRelation: "centros_custo"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "centro_custo_despesas_despesa_pai_id_fkey"
            columns: ["despesa_pai_id"]
            isOneToOne: false
            referencedRelation: "centro_custo_despesas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "centro_custo_despesas_empresa_fkey"
            columns: ["empresa"]
            isOneToOne: false
            referencedRelation: "fiscal_emitentes"
            referencedColumns: ["codigo"]
          },
          {
            foreignKeyName: "centro_custo_despesas_recorrencia_id_fkey"
            columns: ["recorrencia_id"]
            isOneToOne: false
            referencedRelation: "centro_custo_recorrencias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "centro_custo_despesas_titulo_id_fkey"
            columns: ["titulo_id"]
            isOneToOne: false
            referencedRelation: "financeiro_titulos"
            referencedColumns: ["id"]
          },
        ]
      }
      centros_custo: {
        Row: {
          ativo: boolean | null
          codigo: string
          codigo_anterior: string | null
          criado_em: string | null
          descricao: string | null
          empresa: string | null
          id: string
          nome: string
          orcamento_modo: string
          parent_id: string | null
          recebe_lancamento: boolean
          responsavel_email: string | null
          responsavel_nome: string | null
          responsavel_nome_pessoa_id: string | null
          tipo_id: string | null
          vigencia_fim: string | null
          vigencia_inicio: string | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean | null
          codigo: string
          codigo_anterior?: string | null
          criado_em?: string | null
          descricao?: string | null
          empresa?: string | null
          id?: string
          nome: string
          orcamento_modo?: string
          parent_id?: string | null
          recebe_lancamento?: boolean
          responsavel_email?: string | null
          responsavel_nome?: string | null
          responsavel_nome_pessoa_id?: string | null
          tipo_id?: string | null
          vigencia_fim?: string | null
          vigencia_inicio?: string | null
        }
        Update: {
          ativo?: boolean | null
          codigo?: string
          codigo_anterior?: string | null
          criado_em?: string | null
          descricao?: string | null
          empresa?: string | null
          id?: string
          nome?: string
          orcamento_modo?: string
          parent_id?: string | null
          recebe_lancamento?: boolean
          responsavel_email?: string | null
          responsavel_nome?: string | null
          responsavel_nome_pessoa_id?: string | null
          tipo_id?: string | null
          vigencia_fim?: string | null
          vigencia_inicio?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "centros_custo_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "centros_custo"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "centros_custo_tipo_id_fkey"
            columns: ["tipo_id"]
            isOneToOne: false
            referencedRelation: "centros_custo_tipos"
            referencedColumns: ["id"]
          },
        ]
      }
      ofis: {
        Row: {
          concluido_em: string | null
          criado_em: string
          criado_por: string | null
          criado_por_nome: string | null
          criado_por_nome_pessoa_id: string | null
          criado_por_pessoa_id: string | null
          descricao: string
          id: string
          item_id: string | null
          numero_ofi: string | null
          observacoes: string | null
          origem: string | null
          origem_id: string | null
          quantidade: number | null
          responsavel_nome: string | null
          responsavel_nome_pessoa_id: string | null
          setor_destino: string
          status: string
          vinculo_descricao: string | null
          vinculo_id: string | null
          vinculo_tipo: string | null
        }
        ComputedFields: never
        Insert: {
          concluido_em?: string | null
          criado_em?: string
          criado_por?: string | null
          criado_por_nome?: string | null
          criado_por_nome_pessoa_id?: string | null
          criado_por_pessoa_id?: string | null
          descricao: string
          id?: string
          item_id?: string | null
          numero_ofi?: string | null
          observacoes?: string | null
          origem?: string | null
          origem_id?: string | null
          quantidade?: number | null
          responsavel_nome?: string | null
          responsavel_nome_pessoa_id?: string | null
          setor_destino: string
          status?: string
          vinculo_descricao?: string | null
          vinculo_id?: string | null
          vinculo_tipo?: string | null
        }
        Update: {
          concluido_em?: string | null
          criado_em?: string
          criado_por?: string | null
          criado_por_nome?: string | null
          criado_por_nome_pessoa_id?: string | null
          criado_por_pessoa_id?: string | null
          descricao?: string
          id?: string
          item_id?: string | null
          numero_ofi?: string | null
          observacoes?: string | null
          origem?: string | null
          origem_id?: string | null
          quantidade?: number | null
          responsavel_nome?: string | null
          responsavel_nome_pessoa_id?: string | null
          setor_destino?: string
          status?: string
          vinculo_descricao?: string | null
          vinculo_id?: string | null
          vinculo_tipo?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ofis_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "cadastro_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ofis_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_estoque_disponivel"
            referencedColumns: ["item_id"]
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
      rh_funcionarios_basico: {
        Row: {
          ativo: boolean | null
          cargo: string | null
          departamento: string | null
          email: string | null
          id: string | null
          incide_em: string | null
          jornada_entrada: string | null
          jornada_saida: string | null
          nome: string | null
          percentuais_por_tipo: Json | null
          percentual_comissao: number | null
          recebe_comissao: boolean | null
          status_presenca: string | null
          tipo_colaborador: string | null
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean | null
          cargo?: string | null
          departamento?: string | null
          email?: string | null
          id?: string | null
          incide_em?: string | null
          jornada_entrada?: string | null
          jornada_saida?: string | null
          nome?: string | null
          percentuais_por_tipo?: Json | null
          percentual_comissao?: number | null
          recebe_comissao?: boolean | null
          status_presenca?: string | null
          tipo_colaborador?: string | null
          usuario_id?: string | null
        }
        Update: {
          ativo?: boolean | null
          cargo?: string | null
          departamento?: string | null
          email?: string | null
          id?: string | null
          incide_em?: string | null
          jornada_entrada?: string | null
          jornada_saida?: string | null
          nome?: string | null
          percentuais_por_tipo?: Json | null
          percentual_comissao?: number | null
          recebe_comissao?: boolean | null
          status_presenca?: string | null
          tipo_colaborador?: string | null
          usuario_id?: string | null
        }
        Relationships: []
      }
      vw_estoque_disponivel: {
        Row: {
          codigo: string | null
          disponivel: number | null
          estoque_atual: number | null
          estoque_ideal: number | null
          estoque_minimo: number | null
          item_id: string | null
          nome: string | null
          reservado: number | null
          unidade: string | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      proximo_numero_os: { Args: Record<PropertyKey, never>; Returns: string }
      estrutura_gravar_regra: {
        Args: {
          p_condicoes: Json
          p_criado_por_nome?: string
          p_materiais: Json
          p_nome: string
          p_ordem: number
          p_substitui_id?: string
          p_veiculo_id: string
        }
        Returns: string
      }
      estrutura_copiar_regras: {
        Args: {
          p_criado_por_nome?: string
          p_destino: string
          p_origem: string
        }
        Returns: number
      }
      estrutura_copiar_item: {
        Args: {
          p_criado_por_nome?: string
          p_destino: string
          p_materiais: boolean
          p_origem: string
          p_perguntas: boolean
          p_regras: boolean
          p_veiculo?: string
        }
        Returns: any
      }
      estrutura_onde_item_e_usado: {
        Args: { p_item_id: string }
        Returns: any
      }
      op_pendencia_marcar: {
        Args: {
          p_etapa: string
          p_op: string
          p_pendencia: string
          p_por?: string
        }
        Returns: any
      }
      formacao_buscar: { Args: { p_termo: string }; Returns: any }
      formacao_fichas: {
        Args: { p_com_versoes?: boolean; p_ids: string[] }
        Returns: any
      }
      formacao_itens_da_venda: {
        Args: { p_crm?: string; p_licitacao?: string }
        Returns: any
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
