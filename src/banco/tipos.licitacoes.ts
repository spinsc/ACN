// GERADO por ferramentas/tipagem/gerar_tipos_banco.cjs — NÃO editar à mão. Fatia "licitacoes" do esquema do banco (só nomes e tipos de coluna).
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
          excluida_desligado: Json | null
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
          itens: Json | null
          licitacao_id: string | null
          nome: string
          numero_cotacao: string | null
          opl_id: string | null
          opl_numero: string | null
          orgao_cliente: string | null
          parametros_globais: Json | null
          plataforma_id: string | null
          setor: string | null
          status: string | null
          tipo: string | null
          vencedora: boolean | null
          versao: number | null
          versao_raiz_id: string | null
        }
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
          excluida_desligado?: Json | null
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
          itens?: Json | null
          licitacao_id?: string | null
          nome: string
          numero_cotacao?: string | null
          opl_id?: string | null
          opl_numero?: string | null
          orgao_cliente?: string | null
          parametros_globais?: Json | null
          plataforma_id?: string | null
          setor?: string | null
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
          excluida_desligado?: Json | null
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
          itens?: Json | null
          licitacao_id?: string | null
          nome?: string
          numero_cotacao?: string | null
          opl_id?: string | null
          opl_numero?: string | null
          orgao_cliente?: string | null
          parametros_globais?: Json | null
          plataforma_id?: string | null
          setor?: string | null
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
      cotacoes_precos_vinculos: {
        Row: {
          cotacao_excluida: boolean
          cotacao_id: string
          criado_em: string | null
          id: string
          processo_id: string
          tipo: string
        }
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
      licitacao_aditivos: {
        Row: {
          criado_em: string
          criado_por: string | null
          criado_por_nome: string | null
          criado_por_nome_pessoa_id: string | null
          criado_por_pessoa_id: string | null
          data: string | null
          documento: string | null
          id: string
          item_id: string
          licitacao_id: string
          observacao: string | null
          quantidade: number
        }
        Insert: {
          criado_em?: string
          criado_por?: string | null
          criado_por_nome?: string | null
          criado_por_nome_pessoa_id?: string | null
          criado_por_pessoa_id?: string | null
          data?: string | null
          documento?: string | null
          id?: string
          item_id: string
          licitacao_id: string
          observacao?: string | null
          quantidade: number
        }
        Update: {
          criado_em?: string
          criado_por?: string | null
          criado_por_nome?: string | null
          criado_por_nome_pessoa_id?: string | null
          criado_por_pessoa_id?: string | null
          data?: string | null
          documento?: string | null
          id?: string
          item_id?: string
          licitacao_id?: string
          observacao?: string | null
          quantidade?: number
        }
        Relationships: [
          {
            foreignKeyName: "licitacao_aditivos_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "licitacao_contrato_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "licitacao_aditivos_licitacao_id_fkey"
            columns: ["licitacao_id"]
            isOneToOne: false
            referencedRelation: "licitacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "licitacao_aditivos_licitacao_id_fkey"
            columns: ["licitacao_id"]
            isOneToOne: false
            referencedRelation: "licitacoes_basico"
            referencedColumns: ["id"]
          },
        ]
      }
      licitacao_contatos: {
        Row: {
          criado_em: string | null
          email: string | null
          id: string
          licitacao_id: string
          nome: string | null
          observacao: string | null
          telefones: Json | null
          tipo_contato: string | null
        }
        Insert: {
          criado_em?: string | null
          email?: string | null
          id?: string
          licitacao_id: string
          nome?: string | null
          observacao?: string | null
          telefones?: Json | null
          tipo_contato?: string | null
        }
        Update: {
          criado_em?: string | null
          email?: string | null
          id?: string
          licitacao_id?: string
          nome?: string | null
          observacao?: string | null
          telefones?: Json | null
          tipo_contato?: string | null
        }
        Relationships: []
      }
      licitacao_contrato_itens: {
        Row: {
          criado_em: string
          descricao: string
          id: string
          licitacao_id: string
          ordem: number
          quantidade_contratada: number
          unidade: string
        }
        Insert: {
          criado_em?: string
          descricao: string
          id?: string
          licitacao_id: string
          ordem?: number
          quantidade_contratada?: number
          unidade?: string
        }
        Update: {
          criado_em?: string
          descricao?: string
          id?: string
          licitacao_id?: string
          ordem?: number
          quantidade_contratada?: number
          unidade?: string
        }
        Relationships: [
          {
            foreignKeyName: "licitacao_contrato_itens_licitacao_id_fkey"
            columns: ["licitacao_id"]
            isOneToOne: false
            referencedRelation: "licitacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "licitacao_contrato_itens_licitacao_id_fkey"
            columns: ["licitacao_id"]
            isOneToOne: false
            referencedRelation: "licitacoes_basico"
            referencedColumns: ["id"]
          },
        ]
      }
      licitacao_enderecos: {
        Row: {
          cep: string | null
          cidade: string | null
          criado_em: string
          endereco: string | null
          id: string
          identificacao: string | null
          licitacao_id: string
          ordem: number
          uf: string | null
        }
        Insert: {
          cep?: string | null
          cidade?: string | null
          criado_em?: string
          endereco?: string | null
          id?: string
          identificacao?: string | null
          licitacao_id: string
          ordem?: number
          uf?: string | null
        }
        Update: {
          cep?: string | null
          cidade?: string | null
          criado_em?: string
          endereco?: string | null
          id?: string
          identificacao?: string | null
          licitacao_id?: string
          ordem?: number
          uf?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "licitacao_enderecos_licitacao_id_fkey"
            columns: ["licitacao_id"]
            isOneToOne: false
            referencedRelation: "licitacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "licitacao_enderecos_licitacao_id_fkey"
            columns: ["licitacao_id"]
            isOneToOne: false
            referencedRelation: "licitacoes_basico"
            referencedColumns: ["id"]
          },
        ]
      }
      licitacao_instrumentos: {
        Row: {
          aceita_adesao: boolean
          atualizado_em: string
          atualizado_por_nome: string | null
          atualizado_por_nome_pessoa_id: string | null
          criado_em: string
          criado_por: string | null
          criado_por_nome: string | null
          criado_por_nome_pessoa_id: string | null
          criado_por_pessoa_id: string | null
          data_assinatura: string | null
          destino_cep: string | null
          destino_cidade: string | null
          destino_uf: string | null
          empresa: string
          esfera: string | null
          fluxo_entrega: string | null
          historico: Json
          id: string
          licitacao_id: string
          limite_adesao_pct: number | null
          limite_adesoes_total_x: number | null
          numero: string
          observacao: string | null
          orgao_gerenciador: string | null
          prazo_entrega_dias: number | null
          prazo_entrega_regra: string | null
          prazo_entrega_unidade: string | null
          prorrogavel: boolean
          responsavel_nome: string | null
          responsavel_nome_pessoa_id: string | null
          situacao: string
          tipo: string
          vigencia_fim: string
          vigencia_inicio: string | null
        }
        Insert: {
          aceita_adesao?: boolean
          atualizado_em?: string
          atualizado_por_nome?: string | null
          atualizado_por_nome_pessoa_id?: string | null
          criado_em?: string
          criado_por?: string | null
          criado_por_nome?: string | null
          criado_por_nome_pessoa_id?: string | null
          criado_por_pessoa_id?: string | null
          data_assinatura?: string | null
          destino_cep?: string | null
          destino_cidade?: string | null
          destino_uf?: string | null
          empresa: string
          esfera?: string | null
          fluxo_entrega?: string | null
          historico?: Json
          id?: string
          licitacao_id: string
          limite_adesao_pct?: number | null
          limite_adesoes_total_x?: number | null
          numero: string
          observacao?: string | null
          orgao_gerenciador?: string | null
          prazo_entrega_dias?: number | null
          prazo_entrega_regra?: string | null
          prazo_entrega_unidade?: string | null
          prorrogavel?: boolean
          responsavel_nome?: string | null
          responsavel_nome_pessoa_id?: string | null
          situacao?: string
          tipo: string
          vigencia_fim: string
          vigencia_inicio?: string | null
        }
        Update: {
          aceita_adesao?: boolean
          atualizado_em?: string
          atualizado_por_nome?: string | null
          atualizado_por_nome_pessoa_id?: string | null
          criado_em?: string
          criado_por?: string | null
          criado_por_nome?: string | null
          criado_por_nome_pessoa_id?: string | null
          criado_por_pessoa_id?: string | null
          data_assinatura?: string | null
          destino_cep?: string | null
          destino_cidade?: string | null
          destino_uf?: string | null
          empresa?: string
          esfera?: string | null
          fluxo_entrega?: string | null
          historico?: Json
          id?: string
          licitacao_id?: string
          limite_adesao_pct?: number | null
          limite_adesoes_total_x?: number | null
          numero?: string
          observacao?: string | null
          orgao_gerenciador?: string | null
          prazo_entrega_dias?: number | null
          prazo_entrega_regra?: string | null
          prazo_entrega_unidade?: string | null
          prorrogavel?: boolean
          responsavel_nome?: string | null
          responsavel_nome_pessoa_id?: string | null
          situacao?: string
          tipo?: string
          vigencia_fim?: string
          vigencia_inicio?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "licitacao_instrumentos_licitacao_id_fkey"
            columns: ["licitacao_id"]
            isOneToOne: false
            referencedRelation: "licitacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "licitacao_instrumentos_licitacao_id_fkey"
            columns: ["licitacao_id"]
            isOneToOne: false
            referencedRelation: "licitacoes_basico"
            referencedColumns: ["id"]
          },
        ]
      }
      licitacao_instrumentos_valores: {
        Row: {
          atualizado_em: string
          instrumento_id: string
          valor_global: number | null
        }
        Insert: {
          atualizado_em?: string
          instrumento_id: string
          valor_global?: number | null
        }
        Update: {
          atualizado_em?: string
          instrumento_id?: string
          valor_global?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "licitacao_instrumentos_valores_instrumento_id_fkey"
            columns: ["instrumento_id"]
            isOneToOne: true
            referencedRelation: "licitacao_instrumentos"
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
      licitacoes: {
        Row: {
          analista_email: string | null
          analista_nome: string | null
          analista_nome_pessoa_id: string | null
          areas_livres: Json | null
          atualizado_em: string | null
          classificacao: string
          coordenador_email: string | null
          coordenador_nome: string | null
          criado_em: string | null
          criado_por: string | null
          criado_por_nome: string | null
          criado_por_nome_pessoa_id: string | null
          criado_por_pessoa_id: string | null
          data_disputa: string | null
          data_limite_analise_tecnica: string | null
          data_limite_esclarecimentos: string | null
          data_limite_proposta: string | null
          data_registro: string
          destino_cep: string | null
          destino_cidade: string | null
          destino_uf: string | null
          epp: boolean
          faturamento_empresa: string | null
          fluxo_entrega: string | null
          forma_disputa: string | null
          historico: Json | null
          horario_sessao: string | null
          id: string
          julgamento: string[] | null
          marcadores: Json | null
          nome_projeto: string
          nome_projeto_norm: string | null
          numero: string
          numero_norm: string | null
          objeto_principal: string | null
          obs_encerramento: string | null
          operador: string | null
          operador_pessoa_id: string | null
          orgao: string
          orgao_norm: string | null
          prazo_entrega: string | null
          prioridade: string
          status: string
          temperatura: string | null
          tipo_objeto: string | null
          valor_estimado: number | null
        }
        Insert: {
          analista_email?: string | null
          analista_nome?: string | null
          analista_nome_pessoa_id?: string | null
          areas_livres?: Json | null
          atualizado_em?: string | null
          classificacao?: string
          coordenador_email?: string | null
          coordenador_nome?: string | null
          criado_em?: string | null
          criado_por?: string | null
          criado_por_nome?: string | null
          criado_por_nome_pessoa_id?: string | null
          criado_por_pessoa_id?: string | null
          data_disputa?: string | null
          data_limite_analise_tecnica?: string | null
          data_limite_esclarecimentos?: string | null
          data_limite_proposta?: string | null
          data_registro?: string
          destino_cep?: string | null
          destino_cidade?: string | null
          destino_uf?: string | null
          epp?: boolean
          faturamento_empresa?: string | null
          fluxo_entrega?: string | null
          forma_disputa?: string | null
          historico?: Json | null
          horario_sessao?: string | null
          id?: string
          julgamento?: string[] | null
          marcadores?: Json | null
          nome_projeto: string
          nome_projeto_norm?: string | null
          numero: string
          numero_norm?: string | null
          objeto_principal?: string | null
          obs_encerramento?: string | null
          operador?: string | null
          operador_pessoa_id?: string | null
          orgao: string
          orgao_norm?: string | null
          prazo_entrega?: string | null
          prioridade?: string
          status?: string
          temperatura?: string | null
          tipo_objeto?: string | null
          valor_estimado?: number | null
        }
        Update: {
          analista_email?: string | null
          analista_nome?: string | null
          analista_nome_pessoa_id?: string | null
          areas_livres?: Json | null
          atualizado_em?: string | null
          classificacao?: string
          coordenador_email?: string | null
          coordenador_nome?: string | null
          criado_em?: string | null
          criado_por?: string | null
          criado_por_nome?: string | null
          criado_por_nome_pessoa_id?: string | null
          criado_por_pessoa_id?: string | null
          data_disputa?: string | null
          data_limite_analise_tecnica?: string | null
          data_limite_esclarecimentos?: string | null
          data_limite_proposta?: string | null
          data_registro?: string
          destino_cep?: string | null
          destino_cidade?: string | null
          destino_uf?: string | null
          epp?: boolean
          faturamento_empresa?: string | null
          fluxo_entrega?: string | null
          forma_disputa?: string | null
          historico?: Json | null
          horario_sessao?: string | null
          id?: string
          julgamento?: string[] | null
          marcadores?: Json | null
          nome_projeto?: string
          nome_projeto_norm?: string | null
          numero?: string
          numero_norm?: string | null
          objeto_principal?: string | null
          obs_encerramento?: string | null
          operador?: string | null
          operador_pessoa_id?: string | null
          orgao?: string
          orgao_norm?: string | null
          prazo_entrega?: string | null
          prioridade?: string
          status?: string
          temperatura?: string | null
          tipo_objeto?: string | null
          valor_estimado?: number | null
        }
        Relationships: []
      }
      visualizacoes_recentes: {
        Row: {
          id: string
          registro_id: string
          tipo: string
          usuario_id: string
          visualizado_em: string | null
        }
        Insert: {
          id?: string
          registro_id: string
          tipo: string
          usuario_id: string
          visualizado_em?: string | null
        }
        Update: {
          id?: string
          registro_id?: string
          tipo?: string
          usuario_id?: string
          visualizado_em?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      licitacao_empenho_cancelar: {
        Args: { p_atualizado_em?: string; p_id: string; p_motivo: string }
        Returns: Record<string, any>
      }
      licitacao_empenho_gravar: {
        Args: { p_atualizado_em?: string; p_dados: Json; p_id: string }
        Returns: Record<string, any>
      }
      licitacao_instrumento_detalhe: { Args: { p_id: string }; Returns: Record<string, any> }
      licitacao_instrumento_gravar: {
        Args: { p_atualizado_em?: string; p_dados: Json; p_id: string }
        Returns: Record<string, any>
      }
      licitacao_instrumentos_saldos: {
        Args: never
        Returns: {
          adesao: number
          empenhada: number
          empenhos: number
          esgotados: number
          instrumento_id: string
          itens: number
          registrada: number
          unidades: number
        }[]
      }
      licitacao_itens_gravar: {
        Args: { p_instrumento_id: string; p_itens: Json }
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
