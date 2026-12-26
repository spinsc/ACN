// GERADO por ferramentas/tipagem/gerar_tipos_banco.cjs — NÃO editar à mão. Fatia "logistica" do esquema do banco (só nomes e tipos de coluna).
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
      fretes_alcadas_aprovacao: {
        Row: {
          ativo: boolean
          criado_em: string
          id: string
          nivel: number
          nome: string
          perfis_aprovadores: any
          valor_minimo: number
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          criado_em?: string
          id?: string
          nivel: number
          nome: string
          perfis_aprovadores?: any
          valor_minimo: number
        }
        Update: {
          ativo?: boolean
          criado_em?: string
          id?: string
          nivel?: number
          nome?: string
          perfis_aprovadores?: any
          valor_minimo?: number
        }
        Relationships: []
      }
      licitacao_documentos: {
        Row: {
          anexo_nome: string | null
          anexo_url: string | null
          atualizado_em: string | null
          categoria: string
          conteudo: string | null
          criado_em: string | null
          criado_por: string | null
          criado_por_nome: string | null
          criado_por_nome_pessoa_id: string | null
          criado_por_pessoa_id: string | null
          editado_em: string | null
          editado_por: string | null
          editado_por_pessoa_id: string | null
          id: string
          licitacao_id: string
          nome: string | null
          url: string | null
        }
        ComputedFields: never
        Insert: {
          anexo_nome?: string | null
          anexo_url?: string | null
          atualizado_em?: string | null
          categoria: string
          conteudo?: string | null
          criado_em?: string | null
          criado_por?: string | null
          criado_por_nome?: string | null
          criado_por_nome_pessoa_id?: string | null
          criado_por_pessoa_id?: string | null
          editado_em?: string | null
          editado_por?: string | null
          editado_por_pessoa_id?: string | null
          id?: string
          licitacao_id: string
          nome?: string | null
          url?: string | null
        }
        Update: {
          anexo_nome?: string | null
          anexo_url?: string | null
          atualizado_em?: string | null
          categoria?: string
          conteudo?: string | null
          criado_em?: string | null
          criado_por?: string | null
          criado_por_nome?: string | null
          criado_por_nome_pessoa_id?: string | null
          criado_por_pessoa_id?: string | null
          editado_em?: string | null
          editado_por?: string | null
          editado_por_pessoa_id?: string | null
          id?: string
          licitacao_id?: string
          nome?: string | null
          url?: string | null
        }
        Relationships: []
      }
      logistica_manifestos: {
        Row: {
          chassi: string | null
          criado_por: string | null
          criado_por_nome: string | null
          criado_por_nome_pessoa_id: string | null
          criado_por_pessoa_id: string | null
          data: string | null
          data_atualizacao: string | null
          data_criacao: string | null
          data_envio: string | null
          descricao: string | null
          destinatario: string | null
          fluxo: string | null
          foto_cam: string | null
          foto_gal: string | null
          fotos: any
          id: string
          material: string | null
          nf_conferida: boolean
          nf_referencia: string | null
          nf_remessa: string | null
          observacoes: string | null
          pedido_compra_id: string | null
          peso: string | null
          previsao_retorno: string | null
          quantidade: string | null
          remetente: string | null
          responsavel_saida: string | null
          responsavel_saida_pessoa_id: string | null
          seriais: string | null
          status: string | null
          tipo: string | null
          tipo_mercadoria: string | null
          veiculo_placa: string | null
          volume: number | null
        }
        ComputedFields: never
        Insert: {
          chassi?: string | null
          criado_por?: string | null
          criado_por_nome?: string | null
          criado_por_nome_pessoa_id?: string | null
          criado_por_pessoa_id?: string | null
          data?: string | null
          data_atualizacao?: string | null
          data_criacao?: string | null
          data_envio?: string | null
          descricao?: string | null
          destinatario?: string | null
          fluxo?: string | null
          foto_cam?: string | null
          foto_gal?: string | null
          fotos?: any
          id?: string
          material?: string | null
          nf_conferida?: boolean
          nf_referencia?: string | null
          nf_remessa?: string | null
          observacoes?: string | null
          pedido_compra_id?: string | null
          peso?: string | null
          previsao_retorno?: string | null
          quantidade?: string | null
          remetente?: string | null
          responsavel_saida?: string | null
          responsavel_saida_pessoa_id?: string | null
          seriais?: string | null
          status?: string | null
          tipo?: string | null
          tipo_mercadoria?: string | null
          veiculo_placa?: string | null
          volume?: number | null
        }
        Update: {
          chassi?: string | null
          criado_por?: string | null
          criado_por_nome?: string | null
          criado_por_nome_pessoa_id?: string | null
          criado_por_pessoa_id?: string | null
          data?: string | null
          data_atualizacao?: string | null
          data_criacao?: string | null
          data_envio?: string | null
          descricao?: string | null
          destinatario?: string | null
          fluxo?: string | null
          foto_cam?: string | null
          foto_gal?: string | null
          fotos?: any
          id?: string
          material?: string | null
          nf_conferida?: boolean
          nf_referencia?: string | null
          nf_remessa?: string | null
          observacoes?: string | null
          pedido_compra_id?: string | null
          peso?: string | null
          previsao_retorno?: string | null
          quantidade?: string | null
          remetente?: string | null
          responsavel_saida?: string | null
          responsavel_saida_pessoa_id?: string | null
          seriais?: string | null
          status?: string | null
          tipo?: string | null
          tipo_mercadoria?: string | null
          veiculo_placa?: string | null
          volume?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "logistica_manifestos_pedido_compra_id_fkey"
            columns: ["pedido_compra_id"]
            isOneToOne: false
            referencedRelation: "pcp_pedidos_compra"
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
      op_remessa_complementos: {
        Row: {
          cancelado: boolean
          cancelado_em: string | null
          cancelado_por_nome: string | null
          cancelado_por_nome_pessoa_id: string | null
          criado_em: string
          criado_por: string | null
          criado_por_nome: string | null
          criado_por_nome_pessoa_id: string | null
          criado_por_pessoa_id: string | null
          data_envio: string
          id: string
          itens: any
          motivo_cancelamento: string | null
          nf_numero: string | null
          observacoes: string | null
          opl_id: string
          rastreio: string | null
          remessa_id: string
        }
        ComputedFields: never
        Insert: {
          cancelado?: boolean
          cancelado_em?: string | null
          cancelado_por_nome?: string | null
          cancelado_por_nome_pessoa_id?: string | null
          criado_em?: string
          criado_por?: string | null
          criado_por_nome?: string | null
          criado_por_nome_pessoa_id?: string | null
          criado_por_pessoa_id?: string | null
          data_envio?: string
          id?: string
          itens?: any
          motivo_cancelamento?: string | null
          nf_numero?: string | null
          observacoes?: string | null
          opl_id: string
          rastreio?: string | null
          remessa_id: string
        }
        Update: {
          cancelado?: boolean
          cancelado_em?: string | null
          cancelado_por_nome?: string | null
          cancelado_por_nome_pessoa_id?: string | null
          criado_em?: string
          criado_por?: string | null
          criado_por_nome?: string | null
          criado_por_nome_pessoa_id?: string | null
          criado_por_pessoa_id?: string | null
          data_envio?: string
          id?: string
          itens?: any
          motivo_cancelamento?: string | null
          nf_numero?: string | null
          observacoes?: string | null
          opl_id?: string
          rastreio?: string | null
          remessa_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "op_remessa_complementos_remessa_id_fkey"
            columns: ["remessa_id"]
            isOneToOne: false
            referencedRelation: "op_remessas"
            referencedColumns: ["id"]
          },
        ]
      }
      op_remessas: {
        Row: {
          cancelada: boolean
          cancelada_em: string | null
          cancelada_por_nome: string | null
          cancelada_por_nome_pessoa_id: string | null
          criado_em: string
          criado_por: string | null
          criado_por_nome: string | null
          criado_por_nome_pessoa_id: string | null
          criado_por_pessoa_id: string | null
          data_envio: string | null
          destino_cep: string | null
          destino_cidade: string | null
          destino_uf: string | null
          faltando: any
          frete_id: string | null
          frete_responsavel: string | null
          frete_responsavel_pessoa_id: string | null
          id: string
          itens: any
          medida_altura: number | null
          medida_comprimento: number | null
          medida_largura: number | null
          motivo_cancelamento: string | null
          nf_numero: string | null
          numero: number
          observacoes: string | null
          opl_id: string
          peso_total: number | null
          rastreio: string | null
          unidades: number
          volumes: number | null
        }
        ComputedFields: never
        Insert: {
          cancelada?: boolean
          cancelada_em?: string | null
          cancelada_por_nome?: string | null
          cancelada_por_nome_pessoa_id?: string | null
          criado_em?: string
          criado_por?: string | null
          criado_por_nome?: string | null
          criado_por_nome_pessoa_id?: string | null
          criado_por_pessoa_id?: string | null
          data_envio?: string | null
          destino_cep?: string | null
          destino_cidade?: string | null
          destino_uf?: string | null
          faltando?: any
          frete_id?: string | null
          frete_responsavel?: string | null
          frete_responsavel_pessoa_id?: string | null
          id?: string
          itens?: any
          medida_altura?: number | null
          medida_comprimento?: number | null
          medida_largura?: number | null
          motivo_cancelamento?: string | null
          nf_numero?: string | null
          numero: number
          observacoes?: string | null
          opl_id: string
          peso_total?: number | null
          rastreio?: string | null
          unidades: number
          volumes?: number | null
        }
        Update: {
          cancelada?: boolean
          cancelada_em?: string | null
          cancelada_por_nome?: string | null
          cancelada_por_nome_pessoa_id?: string | null
          criado_em?: string
          criado_por?: string | null
          criado_por_nome?: string | null
          criado_por_nome_pessoa_id?: string | null
          criado_por_pessoa_id?: string | null
          data_envio?: string | null
          destino_cep?: string | null
          destino_cidade?: string | null
          destino_uf?: string | null
          faltando?: any
          frete_id?: string | null
          frete_responsavel?: string | null
          frete_responsavel_pessoa_id?: string | null
          id?: string
          itens?: any
          medida_altura?: number | null
          medida_comprimento?: number | null
          medida_largura?: number | null
          motivo_cancelamento?: string | null
          nf_numero?: string | null
          numero?: number
          observacoes?: string | null
          opl_id?: string
          peso_total?: number | null
          rastreio?: string | null
          unidades?: number
          volumes?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "op_remessas_frete_id_fkey"
            columns: ["frete_id"]
            isOneToOne: false
            referencedRelation: "pcp_fretes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "op_remessas_opl_id_fkey"
            columns: ["opl_id"]
            isOneToOne: false
            referencedRelation: "oples"
            referencedColumns: ["id"]
          },
        ]
      }
      op_retiradas: {
        Row: {
          atualizado_em: string
          atualizado_por: string | null
          atualizado_por_pessoa_id: string | null
          cancelada_em: string | null
          cancelada_motivo: string | null
          cancelada_por: string | null
          cancelada_por_pessoa_id: string | null
          combinada_para: string | null
          criado_em: string
          criado_por: string | null
          criado_por_pessoa_id: string | null
          frete_id: string | null
          historico: any
          id: string
          observacao: string | null
          opl: string
          opl_id: string
          quem_retira: string | null
          remessa_id: string | null
          retirada_em: string | null
          retirou_nome: string | null
          volumes_conferidos: number | null
          volumes_embalados: number | null
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          atualizado_por?: string | null
          atualizado_por_pessoa_id?: string | null
          cancelada_em?: string | null
          cancelada_motivo?: string | null
          cancelada_por?: string | null
          cancelada_por_pessoa_id?: string | null
          combinada_para?: string | null
          criado_em?: string
          criado_por?: string | null
          criado_por_pessoa_id?: string | null
          frete_id?: string | null
          historico?: any
          id?: string
          observacao?: string | null
          opl: string
          opl_id: string
          quem_retira?: string | null
          remessa_id?: string | null
          retirada_em?: string | null
          retirou_nome?: string | null
          volumes_conferidos?: number | null
          volumes_embalados?: number | null
        }
        Update: {
          atualizado_em?: string
          atualizado_por?: string | null
          atualizado_por_pessoa_id?: string | null
          cancelada_em?: string | null
          cancelada_motivo?: string | null
          cancelada_por?: string | null
          cancelada_por_pessoa_id?: string | null
          combinada_para?: string | null
          criado_em?: string
          criado_por?: string | null
          criado_por_pessoa_id?: string | null
          frete_id?: string | null
          historico?: any
          id?: string
          observacao?: string | null
          opl?: string
          opl_id?: string
          quem_retira?: string | null
          remessa_id?: string | null
          retirada_em?: string | null
          retirou_nome?: string | null
          volumes_conferidos?: number | null
          volumes_embalados?: number | null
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
      pcp_aprovacoes_fretes: {
        Row: {
          criado_em: string
          frete_id: string
          id: string
          nivel: number
          nivel_nome: string
          respondido_em: string | null
          respondido_por: string | null
          respondido_por_nome: string | null
          respondido_por_nome_pessoa_id: string | null
          respondido_por_pessoa_id: string | null
          resposta: string | null
          solicitado_em: string
          solicitado_por: string | null
          solicitado_por_nome: string | null
          solicitado_por_nome_pessoa_id: string | null
          solicitado_por_pessoa_id: string | null
          status: string
          valor_no_momento: number | null
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          frete_id: string
          id?: string
          nivel: number
          nivel_nome: string
          respondido_em?: string | null
          respondido_por?: string | null
          respondido_por_nome?: string | null
          respondido_por_nome_pessoa_id?: string | null
          respondido_por_pessoa_id?: string | null
          resposta?: string | null
          solicitado_em?: string
          solicitado_por?: string | null
          solicitado_por_nome?: string | null
          solicitado_por_nome_pessoa_id?: string | null
          solicitado_por_pessoa_id?: string | null
          status?: string
          valor_no_momento?: number | null
        }
        Update: {
          criado_em?: string
          frete_id?: string
          id?: string
          nivel?: number
          nivel_nome?: string
          respondido_em?: string | null
          respondido_por?: string | null
          respondido_por_nome?: string | null
          respondido_por_nome_pessoa_id?: string | null
          respondido_por_pessoa_id?: string | null
          resposta?: string | null
          solicitado_em?: string
          solicitado_por?: string | null
          solicitado_por_nome?: string | null
          solicitado_por_nome_pessoa_id?: string | null
          solicitado_por_pessoa_id?: string | null
          status?: string
          valor_no_momento?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "pcp_aprovacoes_fretes_frete_id_fkey"
            columns: ["frete_id"]
            isOneToOne: false
            referencedRelation: "pcp_fretes"
            referencedColumns: ["id"]
          },
        ]
      }
      pcp_cotacoes_fretes: {
        Row: {
          anexo_nome: string | null
          anexo_url: string | null
          condicao_pagamento: string | null
          criado_em: string
          criado_por: string | null
          criado_por_nome: string | null
          criado_por_nome_pessoa_id: string | null
          criado_por_pessoa_id: string | null
          frete_id: string
          id: string
          prazo_entrega: string | null
          transportadora_nome: string
          valor: number | null
        }
        ComputedFields: never
        Insert: {
          anexo_nome?: string | null
          anexo_url?: string | null
          condicao_pagamento?: string | null
          criado_em?: string
          criado_por?: string | null
          criado_por_nome?: string | null
          criado_por_nome_pessoa_id?: string | null
          criado_por_pessoa_id?: string | null
          frete_id: string
          id?: string
          prazo_entrega?: string | null
          transportadora_nome: string
          valor?: number | null
        }
        Update: {
          anexo_nome?: string | null
          anexo_url?: string | null
          condicao_pagamento?: string | null
          criado_em?: string
          criado_por?: string | null
          criado_por_nome?: string | null
          criado_por_nome_pessoa_id?: string | null
          criado_por_pessoa_id?: string | null
          frete_id?: string
          id?: string
          prazo_entrega?: string | null
          transportadora_nome?: string
          valor?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "pcp_cotacoes_fretes_frete_id_fkey"
            columns: ["frete_id"]
            isOneToOne: false
            referencedRelation: "pcp_fretes"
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
      pcp_pedidos_faturamento: {
        Row: {
          centro_custo: string | null
          criado_em: string
          data_pagamento: string | null
          fornecedor: string | null
          id: string
          nf_fornecedor_numero: string | null
          nf_fornecedor_url: string | null
          numero_oc: string | null
          numero_pedido: string | null
          observacoes: string | null
          pago_por_titulos_em: string | null
          pedido_id: string
          recebimento_confirmado: boolean
          recebimento_confirmado_em: string | null
          status_faturamento: string
          valor: number | null
        }
        ComputedFields: never
        Insert: {
          centro_custo?: string | null
          criado_em?: string
          data_pagamento?: string | null
          fornecedor?: string | null
          id?: string
          nf_fornecedor_numero?: string | null
          nf_fornecedor_url?: string | null
          numero_oc?: string | null
          numero_pedido?: string | null
          observacoes?: string | null
          pago_por_titulos_em?: string | null
          pedido_id: string
          recebimento_confirmado?: boolean
          recebimento_confirmado_em?: string | null
          status_faturamento?: string
          valor?: number | null
        }
        Update: {
          centro_custo?: string | null
          criado_em?: string
          data_pagamento?: string | null
          fornecedor?: string | null
          id?: string
          nf_fornecedor_numero?: string | null
          nf_fornecedor_url?: string | null
          numero_oc?: string | null
          numero_pedido?: string | null
          observacoes?: string | null
          pago_por_titulos_em?: string | null
          pedido_id?: string
          recebimento_confirmado?: boolean
          recebimento_confirmado_em?: string | null
          status_faturamento?: string
          valor?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "pcp_pedidos_faturamento_pedido_id_fkey"
            columns: ["pedido_id"]
            isOneToOne: true
            referencedRelation: "pcp_pedidos_compra"
            referencedColumns: ["id"]
          },
        ]
      }
      notificacoes_responsaveis: {
        Row: {
          criado_em: string
          id: string
          perfil: string
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          id?: string
          perfil: string
          usuario_id: string
        }
        Update: {
          criado_em?: string
          id?: string
          perfil?: string
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notificacoes_responsaveis_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "auth_usuarios"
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
      compras_entradas_estoque: {
        Row: {
          criado_em: string
          criado_por_nome: string | null
          fator: number
          id: number
          indice: number
          item_id: string | null
          parte: string
          pedido_id: string
          quantidade: number
          total_compra: number
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          criado_por_nome?: string | null
          fator?: number
          id?: never
          indice: number
          item_id?: string | null
          parte?: string
          pedido_id: string
          quantidade: number
          total_compra: number
        }
        Update: {
          criado_em?: string
          criado_por_nome?: string | null
          fator?: number
          id?: never
          indice?: number
          item_id?: string | null
          parte?: string
          pedido_id?: string
          quantidade?: number
          total_compra?: number
        }
        Relationships: [
          {
            foreignKeyName: "compras_entradas_estoque_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "cadastro_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compras_entradas_estoque_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_estoque_disponivel"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "compras_entradas_estoque_pedido_id_fkey"
            columns: ["pedido_id"]
            isOneToOne: false
            referencedRelation: "pcp_pedidos_compra"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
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
      op_cancelar_conferir: { Args: { p_id: string }; Returns: Json }
      op_cancelar_venda: {
        Args: { p_id: string; p_motivo: string; p_status_esperado: string }
        Returns: Json
      }
      op_negar_cancelamento: {
        Args: { p_id: string; p_motivo: string }
        Returns: undefined
      }
      op_pausar: {
        Args: { p_ids: string[]; p_motivo: string }
        Returns: number
      }
      op_pedir_cancelamento: {
        Args: { p_ids: string[]; p_motivo: string }
        Returns: Json
      }
      op_retirar_cancelamento: {
        Args: { p_ids: string[]; p_motivo: string }
        Returns: Json
      }
      op_retirada_cancelar: {
        Args: { p_id: string; p_motivo: string }
        Returns: Json
      }
      op_retirada_combinar: { Args: { p: Json }; Returns: Json }
      op_retirada_registrar: { Args: { p: Json }; Returns: Json }
      op_prometida_gravar: {
        Args: {
          p_data: string
          p_data_vista?: string
          p_dias: number
          p_dias_vistos?: number
          p_id: string
          p_motivo: string
        }
        Returns: Json
      }
      op_retomar: {
        Args: { p_ids: string[]; p_obs?: string; p_somar_prometida?: boolean }
        Returns: number
      }
      op_saidas_conjuntas_ler: {
        Args: { p_ids?: string[]; p_op?: string }
        Returns: Json
      }
      op_saida_conjunta_candidatas: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      op_saida_conjunta_criar: {
        Args: { p_observacao?: string; p_ops: string[] }
        Returns: Json
      }
      op_saida_conjunta_incluir: {
        Args: { p_grupo: string; p_ops: string[] }
        Returns: Json
      }
      op_saida_conjunta_tirar: {
        Args: { p_grupo: string; p_motivo: string; p_op: string }
        Returns: Json
      }
      op_saida_conjunta_desfazer: {
        Args: { p_grupo: string; p_motivo: string }
        Returns: Json
      }
      op_saida_conjunta_embalada: { Args: { p_op: string }; Returns: Json }
      op_saida_conjunta_registrar: { Args: { p_grupo: string }; Returns: Json }
      estoque_receber_compra: {
        Args: {
          p_criado_por?: string
          p_criado_por_nome?: string
          p_linhas: Json
          p_parte: string
          p_pedido: string
        }
        Returns: Json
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
