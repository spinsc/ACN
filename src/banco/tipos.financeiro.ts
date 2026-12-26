// GERADO por ferramentas/tipagem/gerar_tipos_banco.cjs — NÃO editar à mão. Fatia "financeiro" do esquema do banco (só nomes e tipos de coluna).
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
      cartoes: {
        Row: {
          apelido: string
          ativo: boolean
          atualizado_em: string
          banco: string | null
          criado_em: string
          criado_por_id: string | null
          dia_fechamento: number
          dia_vencimento: number
          empresa: string
          final4: string
          id: string
        }
        ComputedFields: never
        Insert: {
          apelido: string
          ativo?: boolean
          atualizado_em?: string
          banco?: string | null
          criado_em?: string
          criado_por_id?: string | null
          dia_fechamento: number
          dia_vencimento: number
          empresa: string
          final4: string
          id?: string
        }
        Update: {
          apelido?: string
          ativo?: boolean
          atualizado_em?: string
          banco?: string | null
          criado_em?: string
          criado_por_id?: string | null
          dia_fechamento?: number
          dia_vencimento?: number
          empresa?: string
          final4?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "cartoes_empresa_fkey"
            columns: ["empresa"]
            isOneToOne: false
            referencedRelation: "fiscal_emitentes"
            referencedColumns: ["codigo"]
          },
        ]
      }
      cartao_estornos: {
        Row: {
          atualizado_em: string
          cancelado_em: string | null
          cancelado_motivo: string | null
          cancelado_por_id: string | null
          cartao_id: string
          credito_id: string | null
          criado_em: string
          criado_por_id: string | null
          data_esperada: string | null
          descricao: string
          dia_compra: string
          empresa: string
          fatura_ref: string
          fornecedor: string | null
          historico: any
          id: string
          numero: string
          pagamento_id: string | null
          recebido_em: string | null
          recebido_por_id: string | null
          situacao: string
          valor: number
          valor_recebido: number | null
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          cancelado_em?: string | null
          cancelado_motivo?: string | null
          cancelado_por_id?: string | null
          cartao_id: string
          credito_id?: string | null
          criado_em?: string
          criado_por_id?: string | null
          data_esperada?: string | null
          descricao: string
          dia_compra: string
          empresa: string
          fatura_ref: string
          fornecedor?: string | null
          historico?: any
          id?: string
          numero?: string
          pagamento_id?: string | null
          recebido_em?: string | null
          recebido_por_id?: string | null
          situacao?: string
          valor: number
          valor_recebido?: number | null
        }
        Update: {
          atualizado_em?: string
          cancelado_em?: string | null
          cancelado_motivo?: string | null
          cancelado_por_id?: string | null
          cartao_id?: string
          credito_id?: string | null
          criado_em?: string
          criado_por_id?: string | null
          data_esperada?: string | null
          descricao?: string
          dia_compra?: string
          empresa?: string
          fatura_ref?: string
          fornecedor?: string | null
          historico?: any
          id?: string
          numero?: string
          pagamento_id?: string | null
          recebido_em?: string | null
          recebido_por_id?: string | null
          situacao?: string
          valor?: number
          valor_recebido?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "cartao_estornos_cancelado_por_id_fkey"
            columns: ["cancelado_por_id"]
            isOneToOne: false
            referencedRelation: "auth_usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cartao_estornos_cartao_id_fkey"
            columns: ["cartao_id"]
            isOneToOne: false
            referencedRelation: "cartoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cartao_estornos_credito_id_fkey"
            columns: ["credito_id"]
            isOneToOne: false
            referencedRelation: "compras_pagamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cartao_estornos_criado_por_id_fkey"
            columns: ["criado_por_id"]
            isOneToOne: false
            referencedRelation: "auth_usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cartao_estornos_empresa_fkey"
            columns: ["empresa"]
            isOneToOne: false
            referencedRelation: "fiscal_emitentes"
            referencedColumns: ["codigo"]
          },
          {
            foreignKeyName: "cartao_estornos_pagamento_id_fkey"
            columns: ["pagamento_id"]
            isOneToOne: false
            referencedRelation: "compras_pagamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cartao_estornos_recebido_por_id_fkey"
            columns: ["recebido_por_id"]
            isOneToOne: false
            referencedRelation: "auth_usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      compras_pagamentos: {
        Row: {
          cancelado_em: string | null
          cancelado_motivo: string | null
          cancelado_por_id: string | null
          cartao_id: string | null
          conta_fixa_id: string | null
          conta_fixa_mes: string | null
          cotacao_id: string | null
          criado_em: string
          criado_por_id: string | null
          descricao: string | null
          dia_compra: string | null
          empresa: string
          empresa_compra: string | null
          estorno: boolean
          forma: string
          fornecedor: string | null
          id: string
          mercado_livre: boolean
          parcelas: number
          pedido_id: string | null
          rateio: any
        }
        ComputedFields: never
        Insert: {
          cancelado_em?: string | null
          cancelado_motivo?: string | null
          cancelado_por_id?: string | null
          cartao_id?: string | null
          conta_fixa_id?: string | null
          conta_fixa_mes?: string | null
          cotacao_id?: string | null
          criado_em?: string
          criado_por_id?: string | null
          descricao?: string | null
          dia_compra?: string | null
          empresa: string
          empresa_compra?: string | null
          estorno?: boolean
          forma: string
          fornecedor?: string | null
          id?: string
          mercado_livre?: boolean
          parcelas?: number
          pedido_id?: string | null
          rateio?: any
        }
        Update: {
          cancelado_em?: string | null
          cancelado_motivo?: string | null
          cancelado_por_id?: string | null
          cartao_id?: string | null
          conta_fixa_id?: string | null
          conta_fixa_mes?: string | null
          cotacao_id?: string | null
          criado_em?: string
          criado_por_id?: string | null
          descricao?: string | null
          dia_compra?: string | null
          empresa?: string
          empresa_compra?: string | null
          estorno?: boolean
          forma?: string
          fornecedor?: string | null
          id?: string
          mercado_livre?: boolean
          parcelas?: number
          pedido_id?: string | null
          rateio?: any
        }
        Relationships: [
          {
            foreignKeyName: "compras_pagamentos_cartao_id_fkey"
            columns: ["cartao_id"]
            isOneToOne: false
            referencedRelation: "cartoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compras_pagamentos_conta_fixa_id_fkey"
            columns: ["conta_fixa_id"]
            isOneToOne: false
            referencedRelation: "financeiro_contas_fixas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compras_pagamentos_empresa_compra_fkey"
            columns: ["empresa_compra"]
            isOneToOne: false
            referencedRelation: "fiscal_emitentes"
            referencedColumns: ["codigo"]
          },
          {
            foreignKeyName: "compras_pagamentos_empresa_fkey"
            columns: ["empresa"]
            isOneToOne: false
            referencedRelation: "fiscal_emitentes"
            referencedColumns: ["codigo"]
          },
        ]
      }
      compras_pagamentos_valores: {
        Row: {
          pagamento_id: string
          parcelas_valores: number[]
          valor: number
        }
        ComputedFields: never
        Insert: {
          pagamento_id: string
          parcelas_valores?: number[]
          valor: number
        }
        Update: {
          pagamento_id?: string
          parcelas_valores?: number[]
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "compras_pagamentos_valores_pagamento_id_fkey"
            columns: ["pagamento_id"]
            isOneToOne: true
            referencedRelation: "compras_pagamentos"
            referencedColumns: ["id"]
          },
        ]
      }
      compras_pagamentos_parcelas: {
        Row: {
          fatura_mes: string
          n: number
          pagamento_id: string
          vencimento: string
        }
        ComputedFields: never
        Insert: {
          fatura_mes: string
          n: number
          pagamento_id: string
          vencimento: string
        }
        Update: {
          fatura_mes?: string
          n?: number
          pagamento_id?: string
          vencimento?: string
        }
        Relationships: [
          {
            foreignKeyName: "compras_pagamentos_parcelas_pagamento_id_fkey"
            columns: ["pagamento_id"]
            isOneToOne: false
            referencedRelation: "compras_pagamentos"
            referencedColumns: ["id"]
          },
        ]
      }
      auth_usuarios: {
        Row: {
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
          ver_saldos: boolean
          ver_valores: boolean | null
          whatsapp: string | null
        }
        ComputedFields: never
        Insert: {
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
          ver_saldos?: boolean
          ver_valores?: boolean | null
          whatsapp?: string | null
        }
        Update: {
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
          ver_saldos?: boolean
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
      centro_custo_categorias: {
        Row: {
          ativo: boolean
          criado_em: string
          id: string
          nome: string
          ordem: number
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          criado_em?: string
          id?: string
          nome: string
          ordem?: number
        }
        Update: {
          ativo?: boolean
          criado_em?: string
          id?: string
          nome?: string
          ordem?: number
        }
        Relationships: []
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
      centro_custo_fechamentos: {
        Row: {
          ano: number
          fechado_em: string
          fechado_por_email: string | null
          fechado_por_nome: string | null
          fechado_por_nome_pessoa_id: string | null
          id: string
          mes: number
          motivo_reabertura: string | null
          reaberto_em: string | null
          reaberto_por_email: string | null
          reaberto_por_nome: string | null
          reaberto_por_nome_pessoa_id: string | null
        }
        ComputedFields: never
        Insert: {
          ano: number
          fechado_em?: string
          fechado_por_email?: string | null
          fechado_por_nome?: string | null
          fechado_por_nome_pessoa_id?: string | null
          id?: string
          mes: number
          motivo_reabertura?: string | null
          reaberto_em?: string | null
          reaberto_por_email?: string | null
          reaberto_por_nome?: string | null
          reaberto_por_nome_pessoa_id?: string | null
        }
        Update: {
          ano?: number
          fechado_em?: string
          fechado_por_email?: string | null
          fechado_por_nome?: string | null
          fechado_por_nome_pessoa_id?: string | null
          id?: string
          mes?: number
          motivo_reabertura?: string | null
          reaberto_em?: string | null
          reaberto_por_email?: string | null
          reaberto_por_nome?: string | null
          reaberto_por_nome_pessoa_id?: string | null
        }
        Relationships: []
      }
      centro_custo_recorrencias: {
        Row: {
          ativo: boolean
          categoria_id: string | null
          centro_custo_id: string | null
          criado_em: string
          criado_por: string | null
          criado_por_nome: string | null
          criado_por_nome_pessoa_id: string | null
          criado_por_pessoa_id: string | null
          descricao: string
          dia_do_mes: number
          empresa: string | null
          fim: string | null
          fornecedor: string | null
          id: string
          inicio: string
          rateio: any
          valor: number
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          categoria_id?: string | null
          centro_custo_id?: string | null
          criado_em?: string
          criado_por?: string | null
          criado_por_nome?: string | null
          criado_por_nome_pessoa_id?: string | null
          criado_por_pessoa_id?: string | null
          descricao: string
          dia_do_mes: number
          empresa?: string | null
          fim?: string | null
          fornecedor?: string | null
          id?: string
          inicio: string
          rateio?: any
          valor: number
        }
        Update: {
          ativo?: boolean
          categoria_id?: string | null
          centro_custo_id?: string | null
          criado_em?: string
          criado_por?: string | null
          criado_por_nome?: string | null
          criado_por_nome_pessoa_id?: string | null
          criado_por_pessoa_id?: string | null
          descricao?: string
          dia_do_mes?: number
          empresa?: string | null
          fim?: string | null
          fornecedor?: string | null
          id?: string
          inicio?: string
          rateio?: any
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "centro_custo_recorrencias_categoria_id_fkey"
            columns: ["categoria_id"]
            isOneToOne: false
            referencedRelation: "centro_custo_categorias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "centro_custo_recorrencias_centro_custo_id_fkey"
            columns: ["centro_custo_id"]
            isOneToOne: false
            referencedRelation: "centros_custo"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "centro_custo_recorrencias_empresa_fkey"
            columns: ["empresa"]
            isOneToOne: false
            referencedRelation: "fiscal_emitentes"
            referencedColumns: ["codigo"]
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
      centros_custo_alertas: {
        Row: {
          ano: number
          centro_id: string
          criado_em: string
          faixa: number
          id: string
          mes: number
          percentual: number | null
        }
        ComputedFields: never
        Insert: {
          ano: number
          centro_id: string
          criado_em?: string
          faixa: number
          id?: string
          mes: number
          percentual?: number | null
        }
        Update: {
          ano?: number
          centro_id?: string
          criado_em?: string
          faixa?: number
          id?: string
          mes?: number
          percentual?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "centros_custo_alertas_centro_id_fkey"
            columns: ["centro_id"]
            isOneToOne: false
            referencedRelation: "centros_custo"
            referencedColumns: ["id"]
          },
        ]
      }
      centros_custo_orcamento: {
        Row: {
          ano: number
          atualizado_em: string
          atualizado_por: string | null
          atualizado_por_pessoa_id: string | null
          centro_id: string
          id: string
          mes: number
          valor: number
        }
        ComputedFields: never
        Insert: {
          ano: number
          atualizado_em?: string
          atualizado_por?: string | null
          atualizado_por_pessoa_id?: string | null
          centro_id: string
          id?: string
          mes: number
          valor?: number
        }
        Update: {
          ano?: number
          atualizado_em?: string
          atualizado_por?: string | null
          atualizado_por_pessoa_id?: string | null
          centro_id?: string
          id?: string
          mes?: number
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "centros_custo_orcamento_centro_id_fkey"
            columns: ["centro_id"]
            isOneToOne: false
            referencedRelation: "centros_custo"
            referencedColumns: ["id"]
          },
        ]
      }
      centros_custo_tipos: {
        Row: {
          ativo: boolean
          criado_em: string
          id: string
          nome: string
          ordem: number
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          criado_em?: string
          id?: string
          nome: string
          ordem?: number
        }
        Update: {
          ativo?: boolean
          criado_em?: string
          id?: string
          nome?: string
          ordem?: number
        }
        Relationships: []
      }
      conciliacao_extratos: {
        Row: {
          arquivo_nome: string | null
          conta: string
          conta_id: string | null
          formato: string | null
          id: string
          importado_em: string
          importado_por: string | null
          importado_por_pessoa_id: string | null
          periodo_fim: string | null
          periodo_inicio: string | null
          qtd_lancamentos: number
          saldo_final: number | null
        }
        ComputedFields: never
        Insert: {
          arquivo_nome?: string | null
          conta: string
          conta_id?: string | null
          formato?: string | null
          id?: string
          importado_em?: string
          importado_por?: string | null
          importado_por_pessoa_id?: string | null
          periodo_fim?: string | null
          periodo_inicio?: string | null
          qtd_lancamentos?: number
          saldo_final?: number | null
        }
        Update: {
          arquivo_nome?: string | null
          conta?: string
          conta_id?: string | null
          formato?: string | null
          id?: string
          importado_em?: string
          importado_por?: string | null
          importado_por_pessoa_id?: string | null
          periodo_fim?: string | null
          periodo_inicio?: string | null
          qtd_lancamentos?: number
          saldo_final?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "conciliacao_extratos_conta_id_fkey"
            columns: ["conta_id"]
            isOneToOne: false
            referencedRelation: "contas_bancarias"
            referencedColumns: ["id"]
          },
        ]
      }
      conciliacao_lancamentos: {
        Row: {
          centro_custo_id: string | null
          chave: string
          conciliado_em: string | null
          conciliado_por: string | null
          conciliado_por_pessoa_id: string | null
          conta: string
          conta_id: string | null
          criado_em: string
          data: string
          descricao: string | null
          documento: string | null
          extrato_id: string | null
          gerou_baixa: boolean
          id: string
          observacao: string | null
          status: string
          valor: number
          vinculo_descricao: string | null
          vinculo_id: string | null
          vinculo_tipo: string | null
        }
        ComputedFields: never
        Insert: {
          centro_custo_id?: string | null
          chave: string
          conciliado_em?: string | null
          conciliado_por?: string | null
          conciliado_por_pessoa_id?: string | null
          conta: string
          conta_id?: string | null
          criado_em?: string
          data: string
          descricao?: string | null
          documento?: string | null
          extrato_id?: string | null
          gerou_baixa?: boolean
          id?: string
          observacao?: string | null
          status?: string
          valor: number
          vinculo_descricao?: string | null
          vinculo_id?: string | null
          vinculo_tipo?: string | null
        }
        Update: {
          centro_custo_id?: string | null
          chave?: string
          conciliado_em?: string | null
          conciliado_por?: string | null
          conciliado_por_pessoa_id?: string | null
          conta?: string
          conta_id?: string | null
          criado_em?: string
          data?: string
          descricao?: string | null
          documento?: string | null
          extrato_id?: string | null
          gerou_baixa?: boolean
          id?: string
          observacao?: string | null
          status?: string
          valor?: number
          vinculo_descricao?: string | null
          vinculo_id?: string | null
          vinculo_tipo?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "conciliacao_lancamentos_centro_custo_id_fkey"
            columns: ["centro_custo_id"]
            isOneToOne: false
            referencedRelation: "centros_custo"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conciliacao_lancamentos_conta_id_fkey"
            columns: ["conta_id"]
            isOneToOne: false
            referencedRelation: "contas_bancarias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conciliacao_lancamentos_extrato_id_fkey"
            columns: ["extrato_id"]
            isOneToOne: false
            referencedRelation: "conciliacao_extratos"
            referencedColumns: ["id"]
          },
        ]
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
      contas_bancarias: {
        Row: {
          agencia: string | null
          apelido: string
          ativo: boolean
          atualizado_em: string
          atualizado_por_id: string | null
          banco_codigo: string | null
          banco_nome: string
          chave_pix: string | null
          conta: string | null
          criado_em: string
          criado_por_id: string | null
          empresa: string
          id: string
          observacao: string | null
          tipo: string
        }
        ComputedFields: never
        Insert: {
          agencia?: string | null
          apelido: string
          ativo?: boolean
          atualizado_em?: string
          atualizado_por_id?: string | null
          banco_codigo?: string | null
          banco_nome: string
          chave_pix?: string | null
          conta?: string | null
          criado_em?: string
          criado_por_id?: string | null
          empresa: string
          id?: string
          observacao?: string | null
          tipo?: string
        }
        Update: {
          agencia?: string | null
          apelido?: string
          ativo?: boolean
          atualizado_em?: string
          atualizado_por_id?: string | null
          banco_codigo?: string | null
          banco_nome?: string
          chave_pix?: string | null
          conta?: string | null
          criado_em?: string
          criado_por_id?: string | null
          empresa?: string
          id?: string
          observacao?: string | null
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "contas_bancarias_empresa_fkey"
            columns: ["empresa"]
            isOneToOne: false
            referencedRelation: "fiscal_emitentes"
            referencedColumns: ["codigo"]
          },
        ]
      }
      financeiro_titulos: {
        Row: {
          ajustado_em: string | null
          ajustado_por_id: string | null
          anexo: string | null
          anexo_nome: string | null
          antes_do_inicio: boolean | null
          aprovado_em: string | null
          aprovado_limite: number | null
          aprovado_por_id: string | null
          atualizado_em: string
          baixa_em: string | null
          baixa_por_id: string | null
          cancelado_em: string | null
          cancelado_motivo: string | null
          cancelado_origem: string | null
          cancelado_por_id: string | null
          carga_id: string | null
          categoria_id: string | null
          chave: string
          competencia: string | null
          comprovante: string | null
          comprovante_nome: string | null
          conta_fixa_id: string | null
          credor_doc: string | null
          credor_nome: string
          criado_em: string
          criado_por_id: string | null
          desconto: number | null
          descricao: string | null
          emissao_dia: string | null
          empresa: string
          entre_empresas: boolean
          fornecedor_id: string | null
          historico: any
          id: string
          juros: number | null
          multa: number | null
          nota_numero: number | null
          nota_serie: number | null
          numero: string
          origem: string
          pago_conta_id: string | null
          pago_em: string | null
          pago_fora_motivo: string | null
          pago_pelo_extrato: boolean
          pago_sem_aprovacao: boolean
          parcela_n: number
          parcela_numero: string | null
          parcelas_total: number | null
          programado_conta_id: string | null
          programado_em: string | null
          programado_para: string | null
          programado_por_id: string | null
          rateio: any
          referente_descricao: string | null
          referente_id: string | null
          referente_tipo: string | null
          situacao: string
          trava_liberada_assinatura: string | null
          trava_liberada_em: string | null
          trava_liberada_motivo: string | null
          trava_liberada_por_id: string | null
          valor: number
          valor_a_confirmar: boolean
          valor_pago: number | null
          vencimento: string
          vencimento_a_confirmar: boolean
          vencimento_original: string | null
        }
        ComputedFields: never
        Insert: {
          ajustado_em?: string | null
          ajustado_por_id?: string | null
          anexo?: string | null
          anexo_nome?: string | null
          antes_do_inicio?: never
          aprovado_em?: string | null
          aprovado_limite?: number | null
          aprovado_por_id?: string | null
          atualizado_em?: string
          baixa_em?: string | null
          baixa_por_id?: string | null
          cancelado_em?: string | null
          cancelado_motivo?: string | null
          cancelado_origem?: string | null
          cancelado_por_id?: string | null
          carga_id?: string | null
          categoria_id?: string | null
          chave: string
          competencia?: string | null
          comprovante?: string | null
          comprovante_nome?: string | null
          conta_fixa_id?: string | null
          credor_doc?: string | null
          credor_nome: string
          criado_em?: string
          criado_por_id?: string | null
          desconto?: number | null
          descricao?: string | null
          emissao_dia?: string | null
          empresa: string
          entre_empresas?: boolean
          fornecedor_id?: string | null
          historico?: any
          id?: string
          juros?: number | null
          multa?: number | null
          nota_numero?: number | null
          nota_serie?: number | null
          numero?: string
          origem: string
          pago_conta_id?: string | null
          pago_em?: string | null
          pago_fora_motivo?: string | null
          pago_pelo_extrato?: boolean
          pago_sem_aprovacao?: boolean
          parcela_n?: number
          parcela_numero?: string | null
          parcelas_total?: number | null
          programado_conta_id?: string | null
          programado_em?: string | null
          programado_para?: string | null
          programado_por_id?: string | null
          rateio?: any
          referente_descricao?: string | null
          referente_id?: string | null
          referente_tipo?: string | null
          situacao?: string
          trava_liberada_assinatura?: string | null
          trava_liberada_em?: string | null
          trava_liberada_motivo?: string | null
          trava_liberada_por_id?: string | null
          valor: number
          valor_a_confirmar?: boolean
          valor_pago?: number | null
          vencimento: string
          vencimento_a_confirmar?: boolean
          vencimento_original?: string | null
        }
        Update: {
          ajustado_em?: string | null
          ajustado_por_id?: string | null
          anexo?: string | null
          anexo_nome?: string | null
          antes_do_inicio?: never
          aprovado_em?: string | null
          aprovado_limite?: number | null
          aprovado_por_id?: string | null
          atualizado_em?: string
          baixa_em?: string | null
          baixa_por_id?: string | null
          cancelado_em?: string | null
          cancelado_motivo?: string | null
          cancelado_origem?: string | null
          cancelado_por_id?: string | null
          carga_id?: string | null
          categoria_id?: string | null
          chave?: string
          competencia?: string | null
          comprovante?: string | null
          comprovante_nome?: string | null
          conta_fixa_id?: string | null
          credor_doc?: string | null
          credor_nome?: string
          criado_em?: string
          criado_por_id?: string | null
          desconto?: number | null
          descricao?: string | null
          emissao_dia?: string | null
          empresa?: string
          entre_empresas?: boolean
          fornecedor_id?: string | null
          historico?: any
          id?: string
          juros?: number | null
          multa?: number | null
          nota_numero?: number | null
          nota_serie?: number | null
          numero?: string
          origem?: string
          pago_conta_id?: string | null
          pago_em?: string | null
          pago_fora_motivo?: string | null
          pago_pelo_extrato?: boolean
          pago_sem_aprovacao?: boolean
          parcela_n?: number
          parcela_numero?: string | null
          parcelas_total?: number | null
          programado_conta_id?: string | null
          programado_em?: string | null
          programado_para?: string | null
          programado_por_id?: string | null
          rateio?: any
          referente_descricao?: string | null
          referente_id?: string | null
          referente_tipo?: string | null
          situacao?: string
          trava_liberada_assinatura?: string | null
          trava_liberada_em?: string | null
          trava_liberada_motivo?: string | null
          trava_liberada_por_id?: string | null
          valor?: number
          valor_a_confirmar?: boolean
          valor_pago?: number | null
          vencimento?: string
          vencimento_a_confirmar?: boolean
          vencimento_original?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "financeiro_titulos_ajustado_por_id_fkey"
            columns: ["ajustado_por_id"]
            isOneToOne: false
            referencedRelation: "auth_usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_titulos_aprovado_por_id_fkey"
            columns: ["aprovado_por_id"]
            isOneToOne: false
            referencedRelation: "auth_usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_titulos_baixa_por_id_fkey"
            columns: ["baixa_por_id"]
            isOneToOne: false
            referencedRelation: "auth_usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_titulos_cancelado_por_id_fkey"
            columns: ["cancelado_por_id"]
            isOneToOne: false
            referencedRelation: "auth_usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_titulos_carga_id_fkey"
            columns: ["carga_id"]
            isOneToOne: false
            referencedRelation: "financeiro_cargas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_titulos_categoria_id_fkey"
            columns: ["categoria_id"]
            isOneToOne: false
            referencedRelation: "centro_custo_categorias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_titulos_conta_fixa_id_fkey"
            columns: ["conta_fixa_id"]
            isOneToOne: false
            referencedRelation: "financeiro_contas_fixas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_titulos_criado_por_id_fkey"
            columns: ["criado_por_id"]
            isOneToOne: false
            referencedRelation: "auth_usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_titulos_empresa_fkey"
            columns: ["empresa"]
            isOneToOne: false
            referencedRelation: "fiscal_emitentes"
            referencedColumns: ["codigo"]
          },
          {
            foreignKeyName: "financeiro_titulos_fornecedor_id_fkey"
            columns: ["fornecedor_id"]
            isOneToOne: false
            referencedRelation: "compras_fornecedores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_titulos_pago_conta_id_fkey"
            columns: ["pago_conta_id"]
            isOneToOne: false
            referencedRelation: "contas_bancarias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_titulos_programado_conta_id_fkey"
            columns: ["programado_conta_id"]
            isOneToOne: false
            referencedRelation: "contas_bancarias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_titulos_programado_por_id_fkey"
            columns: ["programado_por_id"]
            isOneToOne: false
            referencedRelation: "auth_usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_titulos_trava_liberada_por_id_fkey"
            columns: ["trava_liberada_por_id"]
            isOneToOne: false
            referencedRelation: "auth_usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      financeiro_receber: {
        Row: {
          aceite_dia: string | null
          ajustado_em: string | null
          ajustado_por_id: string | null
          antecipacao_liquido: number | null
          antecipacao_taxa: number | null
          antecipado_em: string | null
          antes_do_inicio: boolean | null
          atualizado_em: string
          bordero_id: string | null
          cancelado_em: string | null
          cancelado_motivo: string | null
          cancelado_origem: string | null
          cancelado_por_id: string | null
          carga_id: string | null
          chave: string | null
          cliente_doc: string | null
          cliente_id: string | null
          cliente_nome: string
          conta_id: string | null
          criado_em: string
          descricao: string | null
          emissao_dia: string | null
          empresa: string
          entre_empresas: boolean
          historico: any
          id: string
          liquidacao_dia: string | null
          nota_cancelada_com_recebimento: boolean
          nota_de_servico: boolean
          nota_numero: number | null
          nota_serie: number | null
          numero: string
          onde: string
          origem: string
          parcela_n: number
          parcela_numero: string | null
          parcelas_total: number | null
          situacao: string
          valor: number
          valor_a_confirmar: boolean
          vencimento: string | null
          vencimento_a_confirmar: boolean
        }
        ComputedFields: never
        Insert: {
          aceite_dia?: string | null
          ajustado_em?: string | null
          ajustado_por_id?: string | null
          antecipacao_liquido?: number | null
          antecipacao_taxa?: number | null
          antecipado_em?: string | null
          antes_do_inicio?: never
          atualizado_em?: string
          bordero_id?: string | null
          cancelado_em?: string | null
          cancelado_motivo?: string | null
          cancelado_origem?: string | null
          cancelado_por_id?: string | null
          carga_id?: string | null
          chave?: string | null
          cliente_doc?: string | null
          cliente_id?: string | null
          cliente_nome: string
          conta_id?: string | null
          criado_em?: string
          descricao?: string | null
          emissao_dia?: string | null
          empresa: string
          entre_empresas?: boolean
          historico?: any
          id?: string
          liquidacao_dia?: string | null
          nota_cancelada_com_recebimento?: boolean
          nota_de_servico?: boolean
          nota_numero?: number | null
          nota_serie?: number | null
          numero?: string
          onde?: string
          origem: string
          parcela_n?: number
          parcela_numero?: string | null
          parcelas_total?: number | null
          situacao?: string
          valor: number
          valor_a_confirmar?: boolean
          vencimento?: string | null
          vencimento_a_confirmar?: boolean
        }
        Update: {
          aceite_dia?: string | null
          ajustado_em?: string | null
          ajustado_por_id?: string | null
          antecipacao_liquido?: number | null
          antecipacao_taxa?: number | null
          antecipado_em?: string | null
          antes_do_inicio?: never
          atualizado_em?: string
          bordero_id?: string | null
          cancelado_em?: string | null
          cancelado_motivo?: string | null
          cancelado_origem?: string | null
          cancelado_por_id?: string | null
          carga_id?: string | null
          chave?: string | null
          cliente_doc?: string | null
          cliente_id?: string | null
          cliente_nome?: string
          conta_id?: string | null
          criado_em?: string
          descricao?: string | null
          emissao_dia?: string | null
          empresa?: string
          entre_empresas?: boolean
          historico?: any
          id?: string
          liquidacao_dia?: string | null
          nota_cancelada_com_recebimento?: boolean
          nota_de_servico?: boolean
          nota_numero?: number | null
          nota_serie?: number | null
          numero?: string
          onde?: string
          origem?: string
          parcela_n?: number
          parcela_numero?: string | null
          parcelas_total?: number | null
          situacao?: string
          valor?: number
          valor_a_confirmar?: boolean
          vencimento?: string | null
          vencimento_a_confirmar?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "financeiro_receber_ajustado_por_id_fkey"
            columns: ["ajustado_por_id"]
            isOneToOne: false
            referencedRelation: "auth_usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_receber_bordero_id_fkey"
            columns: ["bordero_id"]
            isOneToOne: false
            referencedRelation: "financeiro_borderos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_receber_cancelado_por_id_fkey"
            columns: ["cancelado_por_id"]
            isOneToOne: false
            referencedRelation: "auth_usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_receber_carga_id_fkey"
            columns: ["carga_id"]
            isOneToOne: false
            referencedRelation: "financeiro_cargas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_receber_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_receber_conta_id_fkey"
            columns: ["conta_id"]
            isOneToOne: false
            referencedRelation: "contas_bancarias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_receber_empresa_fkey"
            columns: ["empresa"]
            isOneToOne: false
            referencedRelation: "fiscal_emitentes"
            referencedColumns: ["codigo"]
          },
        ]
      }
      financeiro_cargas: {
        Row: {
          arquivo_nome: string | null
          criadas: number
          criado_em: string
          criado_por_id: string | null
          criado_por_nome: string | null
          desfeita_em: string | null
          desfeita_motivo: string | null
          desfeita_por_nome: string | null
          desfeitas: number | null
          empresa: string
          id: string
          linhas: number
          numero: string
          repetidas: number
          tipo: string
        }
        ComputedFields: never
        Insert: {
          arquivo_nome?: string | null
          criadas?: number
          criado_em?: string
          criado_por_id?: string | null
          criado_por_nome?: string | null
          desfeita_em?: string | null
          desfeita_motivo?: string | null
          desfeita_por_nome?: string | null
          desfeitas?: number | null
          empresa: string
          id?: string
          linhas?: number
          numero?: string
          repetidas?: number
          tipo: string
        }
        Update: {
          arquivo_nome?: string | null
          criadas?: number
          criado_em?: string
          criado_por_id?: string | null
          criado_por_nome?: string | null
          desfeita_em?: string | null
          desfeita_motivo?: string | null
          desfeita_por_nome?: string | null
          desfeitas?: number | null
          empresa?: string
          id?: string
          linhas?: number
          numero?: string
          repetidas?: number
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "financeiro_cargas_criado_por_id_fkey"
            columns: ["criado_por_id"]
            isOneToOne: false
            referencedRelation: "auth_usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_cargas_empresa_fkey"
            columns: ["empresa"]
            isOneToOne: false
            referencedRelation: "fiscal_emitentes"
            referencedColumns: ["codigo"]
          },
        ]
      }
      financeiro_tarefa_anexos: {
        Row: {
          criado_em: string
          criado_por: string | null
          criado_por_nome: string | null
          criado_por_nome_pessoa_id: string | null
          criado_por_pessoa_id: string | null
          id: string
          nome: string
          tamanho: number | null
          tarefa_id: string
          url: string
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          criado_por?: string | null
          criado_por_nome?: string | null
          criado_por_nome_pessoa_id?: string | null
          criado_por_pessoa_id?: string | null
          id?: string
          nome: string
          tamanho?: number | null
          tarefa_id: string
          url: string
        }
        Update: {
          criado_em?: string
          criado_por?: string | null
          criado_por_nome?: string | null
          criado_por_nome_pessoa_id?: string | null
          criado_por_pessoa_id?: string | null
          id?: string
          nome?: string
          tamanho?: number | null
          tarefa_id?: string
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "financeiro_tarefa_anexos_tarefa_id_fkey"
            columns: ["tarefa_id"]
            isOneToOne: false
            referencedRelation: "financeiro_tarefas"
            referencedColumns: ["id"]
          },
        ]
      }
      financeiro_tarefas: {
        Row: {
          atraso_motivo: string | null
          atraso_registrado_em: string | null
          atualizado_em: string
          concluido_em: string | null
          criado_em: string
          criado_por: string | null
          criado_por_nome: string | null
          criado_por_nome_pessoa_id: string | null
          criado_por_pessoa_id: string | null
          data_vencimento: string | null
          descricao: string | null
          etapa: string
          gerada_de_id: string | null
          id: string
          observacoes: any
          participantes: any
          recorrencia: string | null
          recorrencia_ativa: boolean
          responsavel_email: string | null
          responsavel_nome: string | null
          responsavel_nome_pessoa_id: string | null
          tipo_id: string | null
          titulo: string
        }
        ComputedFields: never
        Insert: {
          atraso_motivo?: string | null
          atraso_registrado_em?: string | null
          atualizado_em?: string
          concluido_em?: string | null
          criado_em?: string
          criado_por?: string | null
          criado_por_nome?: string | null
          criado_por_nome_pessoa_id?: string | null
          criado_por_pessoa_id?: string | null
          data_vencimento?: string | null
          descricao?: string | null
          etapa?: string
          gerada_de_id?: string | null
          id?: string
          observacoes?: any
          participantes?: any
          recorrencia?: string | null
          recorrencia_ativa?: boolean
          responsavel_email?: string | null
          responsavel_nome?: string | null
          responsavel_nome_pessoa_id?: string | null
          tipo_id?: string | null
          titulo: string
        }
        Update: {
          atraso_motivo?: string | null
          atraso_registrado_em?: string | null
          atualizado_em?: string
          concluido_em?: string | null
          criado_em?: string
          criado_por?: string | null
          criado_por_nome?: string | null
          criado_por_nome_pessoa_id?: string | null
          criado_por_pessoa_id?: string | null
          data_vencimento?: string | null
          descricao?: string | null
          etapa?: string
          gerada_de_id?: string | null
          id?: string
          observacoes?: any
          participantes?: any
          recorrencia?: string | null
          recorrencia_ativa?: boolean
          responsavel_email?: string | null
          responsavel_nome?: string | null
          responsavel_nome_pessoa_id?: string | null
          tipo_id?: string | null
          titulo?: string
        }
        Relationships: [
          {
            foreignKeyName: "financeiro_tarefas_gerada_de_id_fkey"
            columns: ["gerada_de_id"]
            isOneToOne: false
            referencedRelation: "financeiro_tarefas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_tarefas_tipo_id_fkey"
            columns: ["tipo_id"]
            isOneToOne: false
            referencedRelation: "financeiro_tipos_tarefa"
            referencedColumns: ["id"]
          },
        ]
      }
      financeiro_tipos_tarefa: {
        Row: {
          ativo: boolean
          cor: string | null
          criado_em: string
          criado_por_nome: string | null
          criado_por_nome_pessoa_id: string | null
          id: string
          nome: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          cor?: string | null
          criado_em?: string
          criado_por_nome?: string | null
          criado_por_nome_pessoa_id?: string | null
          id?: string
          nome: string
        }
        Update: {
          ativo?: boolean
          cor?: string | null
          criado_em?: string
          criado_por_nome?: string | null
          criado_por_nome_pessoa_id?: string | null
          id?: string
          nome?: string
        }
        Relationships: []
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
      financeiro_alcadas_pagamento: {
        Row: {
          definida_em: string
          definida_por_id: string | null
          id: number
          motivo: string
          perfis: string[]
          valor_limite: number
        }
        ComputedFields: never
        Insert: {
          definida_em?: string
          definida_por_id?: string | null
          id?: never
          motivo: string
          perfis: string[]
          valor_limite: number
        }
        Update: {
          definida_em?: string
          definida_por_id?: string | null
          id?: never
          motivo?: string
          perfis?: string[]
          valor_limite?: number
        }
        Relationships: [
          {
            foreignKeyName: "financeiro_alcadas_pagamento_definida_por_id_fkey"
            columns: ["definida_por_id"]
            isOneToOne: false
            referencedRelation: "auth_usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      financeiro_carga_focco: { Args: { p: Json }; Returns: Json }
      financeiro_centro_do_fornecedor_gravar: {
        Args: { p: Json }
        Returns: Json
      }
      financeiro_fornecedores_das_notas: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      financeiro_carga_focco_desfazer: {
        Args: { p_id: string; p_motivo: string }
        Returns: Json
      }
      cartao_fatura_fechar: {
        Args: { p_cartao: string; p_mes: string }
        Returns: Json
      }
      cartao_estorno_gravar: { Args: { p: Json }; Returns: Json }
      cartao_linha_valor: {
        Args: { p_id: string; p_valor: number; p_valor_visto?: number }
        Returns: Json
      }
      ml_ler: { Args: Record<PropertyKey, never>; Returns: any }
      ml_cobranca_juntar: { Args: { p: Json }; Returns: any }
      ml_cobranca_desfazer: { Args: { p_id: string }; Returns: any }
      ml_sem_nota_gravar: {
        Args: { p_compra: string; p_motivo: string }
        Returns: any
      }
      ml_nota_ligar: { Args: { p: Json }; Returns: any }
      ml_notas_candidatas: {
        Args: { p_busca: string; p_compra: string }
        Returns: any
      }
      compra_pagamento_cancelar: {
        Args: { p_id: string; p_motivo: string }
        Returns: Json
      }
      compra_pagamento_gravar: { Args: { p: Json }; Returns: Json }
      aplicar_centro_em_compras: {
        Args: {
          p_itens: Json
          p_usuario_email?: string
          p_usuario_nome?: string
        }
        Returns: { aplicados?: number; ja_tinham_centro?: number } | null
      }
      centro_aviso_saldo: {
        Args: { p_ano?: number; p_centro: string; p_mes?: number }
        Returns: any
      }
      financeiro_titulo_gravar: { Args: { p: Json }; Returns: any }
      financeiro_titulos_ler: { Args: { p_ids?: string[] }; Returns: any }
      financeiro_titulos_refazer: {
        Args: Record<PropertyKey, never>
        Returns: any
      }
      renomear_codigo_centro_custo: {
        Args: { p_id: string; p_novo: string }
        Returns: { compras?: number; faturamentos?: number; demandas_setores?: number; demandas_avulsas?: number; ops?: number } | null
      }
      financeiro_titulos_aprovar: { Args: { p: Json }; Returns: any }
      financeiro_titulos_travas: { Args: { p_chaves: string[] }; Returns: any }
      financeiro_titulos_pagar_lote: { Args: { p: Json }; Returns: any }
      financeiro_titulos_registrar_pagos: { Args: { p: Json }; Returns: any }
      financeiro_conciliar: { Args: { p: Json }; Returns: any }
      financeiro_folha_prevista: {
        Args: Record<PropertyKey, never>
        Returns: any
      }
      financeiro_folha_gravar: { Args: { p: Json }; Returns: any }
      financeiro_meu_poder: { Args: Record<PropertyKey, never>; Returns: any }
      financeiro_alcada_ler: { Args: Record<PropertyKey, never>; Returns: any }
      financeiro_alcada_gravar: { Args: { p: Json }; Returns: any }
      financeiro_previsoes_ler: {
        Args: Record<PropertyKey, never>
        Returns: any
      }
      financeiro_previsao_dispensar: { Args: { p: Json }; Returns: any }
      financeiro_notas_servico_ler: {
        Args: Record<PropertyKey, never>
        Returns: any
      }
      financeiro_nota_servico_gravar: { Args: { p: Json }; Returns: any }
      financeiro_titulo_avulso_gravar: { Args: { p: Json }; Returns: any }
      financeiro_conta_fixa_gravar: { Args: { p: Json }; Returns: any }
      financeiro_contas_fixas_ler: {
        Args: Record<PropertyKey, never>
        Returns: any
      }
      centro_custo_contas_a_pagar: {
        Args: Record<PropertyKey, never>
        Returns: any
      }
      financeiro_receber_ler: { Args: { p_ids?: string[] }; Returns: any }
      financeiro_receber_gravar: { Args: { p: Json }; Returns: any }
      financeiro_receber_refazer: {
        Args: Record<PropertyKey, never>
        Returns: any
      }
      financeiro_bordero_ler: { Args: { p_id?: string }; Returns: any }
      financeiro_bordero_gravar: { Args: { p: Json }; Returns: any }
      financeiro_fluxo_ler: { Args: Record<PropertyKey, never>; Returns: any }
      financeiro_fluxo_gravar: { Args: { p: Json }; Returns: any }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}
