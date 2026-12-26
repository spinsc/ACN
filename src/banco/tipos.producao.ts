// GERADO por ferramentas/tipagem/gerar_tipos_banco.cjs — NÃO editar à mão. Fatia "producao" do esquema do banco (só nomes e tipos de coluna).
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
      auth_usuarios: {
        Row: {
          ver_saldos: boolean
          abas_permitidas: any
          ativo: boolean | null
          auth_id: string | null
          created_at: string | null
          eh_dev: boolean
          email: string
          gestor_id: string | null
          id: string
          nome: string
          perfil: string | null
          permissoes_crm: string[] | null
          permissoes_rh: string[] | null
          permissoes_terceiros: string[] | null
          pode_alterar_numero_op: boolean
          pode_aprovar_compra: boolean
          pode_autorizar_rh: boolean | null
          pode_copiar_op: boolean
          pode_corrigir_data_nota: boolean
          pode_deletar_anexos: boolean | null
          pode_excluir_formacao: boolean
          pode_excluir_op: boolean
          pode_excluir_registros: boolean
          pode_gerir_terceiros: boolean
          pode_postar_inicio: boolean
          primeiro_acesso: boolean | null
          recebe_alerta_analise: boolean | null
          ultimo_login: string | null
          ve_todas_tarefas_financeiro: boolean
          ver_valores: boolean | null
          whatsapp: string | null
        }
        ComputedFields: never
        Insert: {
          ver_saldos?: boolean
          abas_permitidas?: any
          ativo?: boolean | null
          auth_id?: string | null
          created_at?: string | null
          eh_dev?: boolean
          email: string
          gestor_id?: string | null
          id?: string
          nome: string
          perfil?: string | null
          permissoes_crm?: string[] | null
          permissoes_rh?: string[] | null
          permissoes_terceiros?: string[] | null
          pode_alterar_numero_op?: boolean
          pode_aprovar_compra?: boolean
          pode_autorizar_rh?: boolean | null
          pode_copiar_op?: boolean
          pode_corrigir_data_nota?: boolean
          pode_deletar_anexos?: boolean | null
          pode_excluir_formacao?: boolean
          pode_excluir_op?: boolean
          pode_excluir_registros?: boolean
          pode_gerir_terceiros?: boolean
          pode_postar_inicio?: boolean
          primeiro_acesso?: boolean | null
          recebe_alerta_analise?: boolean | null
          ultimo_login?: string | null
          ve_todas_tarefas_financeiro?: boolean
          ver_valores?: boolean | null
          whatsapp?: string | null
        }
        Update: {
          ver_saldos?: boolean
          abas_permitidas?: any
          ativo?: boolean | null
          auth_id?: string | null
          created_at?: string | null
          eh_dev?: boolean
          email?: string
          gestor_id?: string | null
          id?: string
          nome?: string
          perfil?: string | null
          permissoes_crm?: string[] | null
          permissoes_rh?: string[] | null
          permissoes_terceiros?: string[] | null
          pode_alterar_numero_op?: boolean
          pode_aprovar_compra?: boolean
          pode_autorizar_rh?: boolean | null
          pode_copiar_op?: boolean
          pode_corrigir_data_nota?: boolean
          pode_deletar_anexos?: boolean | null
          pode_excluir_formacao?: boolean
          pode_excluir_op?: boolean
          pode_excluir_registros?: boolean
          pode_gerir_terceiros?: boolean
          pode_postar_inicio?: boolean
          primeiro_acesso?: boolean | null
          recebe_alerta_analise?: boolean | null
          ultimo_login?: string | null
          ve_todas_tarefas_financeiro?: boolean
          ver_valores?: boolean | null
          whatsapp?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "auth_usuarios_gestor_id_fkey"
            columns: ["gestor_id"]
            isOneToOne: false
            referencedRelation: "auth_usuarios"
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
      mencoes: {
        Row: {
          aba_destino: string | null
          campo: string | null
          contexto: string
          contexto_descricao: string | null
          contexto_id: string | null
          criado_em: string | null
          id: string
          lida: boolean | null
          mencionado_id: string | null
          mencionado_nome: string | null
          mencionado_nome_pessoa_id: string | null
          mencionante_id: string | null
          mencionante_nome: string | null
          mencionante_nome_pessoa_id: string | null
          resolvida: boolean
          resolvida_em: string | null
          resolvida_por: string | null
          resolvida_por_pessoa_id: string | null
          texto_trecho: string | null
        }
        ComputedFields: never
        Insert: {
          aba_destino?: string | null
          campo?: string | null
          contexto: string
          contexto_descricao?: string | null
          contexto_id?: string | null
          criado_em?: string | null
          id?: string
          lida?: boolean | null
          mencionado_id?: string | null
          mencionado_nome?: string | null
          mencionado_nome_pessoa_id?: string | null
          mencionante_id?: string | null
          mencionante_nome?: string | null
          mencionante_nome_pessoa_id?: string | null
          resolvida?: boolean
          resolvida_em?: string | null
          resolvida_por?: string | null
          resolvida_por_pessoa_id?: string | null
          texto_trecho?: string | null
        }
        Update: {
          aba_destino?: string | null
          campo?: string | null
          contexto?: string
          contexto_descricao?: string | null
          contexto_id?: string | null
          criado_em?: string | null
          id?: string
          lida?: boolean | null
          mencionado_id?: string | null
          mencionado_nome?: string | null
          mencionado_nome_pessoa_id?: string | null
          mencionante_id?: string | null
          mencionante_nome?: string | null
          mencionante_nome_pessoa_id?: string | null
          resolvida?: boolean
          resolvida_em?: string | null
          resolvida_por?: string | null
          resolvida_por_pessoa_id?: string | null
          texto_trecho?: string | null
        }
        Relationships: []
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
      producao_equipes: {
        Row: {
          ativa: boolean | null
          criado_em: string | null
          head_line_id: string | null
          head_line_nome: string
          id: string
          membros: any
          nome: string
        }
        ComputedFields: never
        Insert: {
          ativa?: boolean | null
          criado_em?: string | null
          head_line_id?: string | null
          head_line_nome: string
          id?: string
          membros?: any
          nome: string
        }
        Update: {
          ativa?: boolean | null
          criado_em?: string | null
          head_line_id?: string | null
          head_line_nome?: string
          id?: string
          membros?: any
          nome?: string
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
      tipos_servico_voucher: {
        Row: {
          criado_em: string | null
          id: string
          nome: string
        }
        ComputedFields: never
        Insert: {
          criado_em?: string | null
          id?: string
          nome: string
        }
        Update: {
          criado_em?: string | null
          id?: string
          nome?: string
        }
        Relationships: []
      }
      viagens: {
        Row: {
          atendimento_setor: string | null
          atualizado_em: string
          atualizado_por_nome: string | null
          atualizado_por_nome_pessoa_id: string | null
          aviso_saida_em: string | null
          chave_origem: string | null
          comprovantes: any
          contrato_anexos: any
          contrato_obs: string | null
          criado_em: string
          criado_por_nome: string | null
          criado_por_nome_pessoa_id: string | null
          custo_real: any
          custos: any
          data_saida: string | null
          equipe: any
          frota_id: string | null
          historico: any
          horas_viagem: number | null
          hotel: any
          id: string
          ida_e_volta: boolean
          km_saida: number | null
          km_total: number | null
          km_volta: number | null
          op_ids: string[]
          origem: any
          otimizar_ordem: boolean
          paradas: any
          pedagio_modo: string | null
          pessoas: number
          rota: any
          servico_descricao: string | null
          status: string
          status_desde: string
          sugestao_destino: string | null
          titulo: string
          total_custo: number | null
          total_orcamento: number | null
          veiculo_nome: string | null
          veiculo_placa: string | null
          verba_empresa: string | null
          verba_liberada_em: string | null
          verba_liberada_por: string | null
          verba_liberada_por_pessoa_id: string | null
          verba_liberada_valor: number | null
          verba_total: number | null
          vinculo: string | null
          vinculos: any
        }
        ComputedFields: never
        Insert: {
          atendimento_setor?: string | null
          atualizado_em?: string
          atualizado_por_nome?: string | null
          atualizado_por_nome_pessoa_id?: string | null
          aviso_saida_em?: string | null
          chave_origem?: string | null
          comprovantes?: any
          contrato_anexos?: any
          contrato_obs?: string | null
          criado_em?: string
          criado_por_nome?: string | null
          criado_por_nome_pessoa_id?: string | null
          custo_real?: any
          custos?: any
          data_saida?: string | null
          equipe?: any
          frota_id?: string | null
          historico?: any
          horas_viagem?: number | null
          hotel?: any
          id?: string
          ida_e_volta?: boolean
          km_saida?: number | null
          km_total?: number | null
          km_volta?: number | null
          op_ids?: string[]
          origem?: any
          otimizar_ordem?: boolean
          paradas?: any
          pedagio_modo?: string | null
          pessoas?: number
          rota?: any
          servico_descricao?: string | null
          status?: string
          status_desde?: string
          sugestao_destino?: string | null
          titulo: string
          total_custo?: number | null
          total_orcamento?: number | null
          veiculo_nome?: string | null
          veiculo_placa?: string | null
          verba_empresa?: string | null
          verba_liberada_em?: string | null
          verba_liberada_por?: string | null
          verba_liberada_por_pessoa_id?: string | null
          verba_liberada_valor?: number | null
          verba_total?: number | null
          vinculo?: string | null
          vinculos?: any
        }
        Update: {
          atendimento_setor?: string | null
          atualizado_em?: string
          atualizado_por_nome?: string | null
          atualizado_por_nome_pessoa_id?: string | null
          aviso_saida_em?: string | null
          chave_origem?: string | null
          comprovantes?: any
          contrato_anexos?: any
          contrato_obs?: string | null
          criado_em?: string
          criado_por_nome?: string | null
          criado_por_nome_pessoa_id?: string | null
          custo_real?: any
          custos?: any
          data_saida?: string | null
          equipe?: any
          frota_id?: string | null
          historico?: any
          horas_viagem?: number | null
          hotel?: any
          id?: string
          ida_e_volta?: boolean
          km_saida?: number | null
          km_total?: number | null
          km_volta?: number | null
          op_ids?: string[]
          origem?: any
          otimizar_ordem?: boolean
          paradas?: any
          pedagio_modo?: string | null
          pessoas?: number
          rota?: any
          servico_descricao?: string | null
          status?: string
          status_desde?: string
          sugestao_destino?: string | null
          titulo?: string
          total_custo?: number | null
          total_orcamento?: number | null
          veiculo_nome?: string | null
          veiculo_placa?: string | null
          verba_empresa?: string | null
          verba_liberada_em?: string | null
          verba_liberada_por?: string | null
          verba_liberada_por_pessoa_id?: string | null
          verba_liberada_valor?: number | null
          verba_total?: number | null
          vinculo?: string | null
          vinculos?: any
        }
        Relationships: [
          {
            foreignKeyName: "viagens_frota_id_fkey"
            columns: ["frota_id"]
            isOneToOne: false
            referencedRelation: "frota_veiculos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "viagens_verba_empresa_fkey"
            columns: ["verba_empresa"]
            isOneToOne: false
            referencedRelation: "fiscal_emitentes"
            referencedColumns: ["codigo"]
          },
        ]
      }
      vouchers_servico: {
        Row: {
          autorizado_por: string | null
          autorizado_por_pessoa_id: string | null
          criado_em: string | null
          criado_por: string | null
          criado_por_pessoa_id: string | null
          data_servico: string | null
          id: string
          itens_voucher: any
          numero_pvop: string | null
          prestador: string | null
          tipo_servico: string | null
          valor_total: number | null
        }
        ComputedFields: never
        Insert: {
          autorizado_por?: string | null
          autorizado_por_pessoa_id?: string | null
          criado_em?: string | null
          criado_por?: string | null
          criado_por_pessoa_id?: string | null
          data_servico?: string | null
          id?: string
          itens_voucher?: any
          numero_pvop?: string | null
          prestador?: string | null
          tipo_servico?: string | null
          valor_total?: number | null
        }
        Update: {
          autorizado_por?: string | null
          autorizado_por_pessoa_id?: string | null
          criado_em?: string | null
          criado_por?: string | null
          criado_por_pessoa_id?: string | null
          data_servico?: string | null
          id?: string
          itens_voucher?: any
          numero_pvop?: string | null
          prestador?: string | null
          tipo_servico?: string | null
          valor_total?: number | null
        }
        Relationships: []
      }
      rh_comissoes_fechamento: {
        Row: {
          ano: number
          aprovado_em: string | null
          aprovado_por: string | null
          aprovado_por_pessoa_id: string | null
          criado_em: string | null
          detalhes: any
          id: string
          incide_em: string | null
          mes: number
          percentual: number | null
          qtd_ops: number | null
          qtd_oss: number | null
          status: string | null
          tecnico_id: string | null
          tecnico_nome: string | null
          tecnico_nome_pessoa_id: string | null
          total_base: number | null
          total_comissao: number | null
        }
        ComputedFields: never
        Insert: {
          ano: number
          aprovado_em?: string | null
          aprovado_por?: string | null
          aprovado_por_pessoa_id?: string | null
          criado_em?: string | null
          detalhes?: any
          id?: string
          incide_em?: string | null
          mes: number
          percentual?: number | null
          qtd_ops?: number | null
          qtd_oss?: number | null
          status?: string | null
          tecnico_id?: string | null
          tecnico_nome?: string | null
          tecnico_nome_pessoa_id?: string | null
          total_base?: number | null
          total_comissao?: number | null
        }
        Update: {
          ano?: number
          aprovado_em?: string | null
          aprovado_por?: string | null
          aprovado_por_pessoa_id?: string | null
          criado_em?: string | null
          detalhes?: any
          id?: string
          incide_em?: string | null
          mes?: number
          percentual?: number | null
          qtd_ops?: number | null
          qtd_oss?: number | null
          status?: string | null
          tecnico_id?: string | null
          tecnico_nome?: string | null
          tecnico_nome_pessoa_id?: string | null
          total_base?: number | null
          total_comissao?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "rh_comissoes_fechamento_tecnico_id_fkey"
            columns: ["tecnico_id"]
            isOneToOne: false
            referencedRelation: "rh_comissoes"
            referencedColumns: ["operador_id"]
          },
          {
            foreignKeyName: "rh_comissoes_fechamento_tecnico_id_fkey"
            columns: ["tecnico_id"]
            isOneToOne: false
            referencedRelation: "rh_funcionarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rh_comissoes_fechamento_tecnico_id_fkey"
            columns: ["tecnico_id"]
            isOneToOne: false
            referencedRelation: "rh_funcionarios_basico"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      oples_gravar_parte_adaptacao: {
        Args: { p_fase: string; p_id: string; p_parte: Json; p_setor: string }
        Returns: Record<string, any>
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
