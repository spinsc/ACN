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
      licitacao_parceiros: {
        Row: {
          criado_em: string
          criado_por_nome: string | null
          criado_por_nome_pessoa_id: string | null
          id: string
          licitacao_id: string
          nome: string
          vencedor: boolean
        }
        Insert: {
          criado_em?: string
          criado_por_nome?: string | null
          criado_por_nome_pessoa_id?: string | null
          id?: string
          licitacao_id: string
          nome: string
          vencedor?: boolean
        }
        Update: {
          criado_em?: string
          criado_por_nome?: string | null
          criado_por_nome_pessoa_id?: string | null
          id?: string
          licitacao_id?: string
          nome?: string
          vencedor?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "licitacao_parceiros_licitacao_id_fkey"
            columns: ["licitacao_id"]
            isOneToOne: false
            referencedRelation: "licitacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "licitacao_parceiros_licitacao_id_fkey"
            columns: ["licitacao_id"]
            isOneToOne: false
            referencedRelation: "licitacoes_basico"
            referencedColumns: ["id"]
          },
        ]
      }
      licitacao_formacao_parceiro: {
        Row: {
          licitacao_id: string
          parceiro_id: string
          versao_raiz_id: string
        }
        Insert: {
          licitacao_id: string
          parceiro_id: string
          versao_raiz_id: string
        }
        Update: {
          licitacao_id?: string
          parceiro_id?: string
          versao_raiz_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "licitacao_formacao_parceiro_licitacao_id_fkey"
            columns: ["licitacao_id"]
            isOneToOne: false
            referencedRelation: "licitacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "licitacao_formacao_parceiro_licitacao_id_fkey"
            columns: ["licitacao_id"]
            isOneToOne: false
            referencedRelation: "licitacoes_basico"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "licitacao_formacao_parceiro_parceiro_id_fkey"
            columns: ["parceiro_id"]
            isOneToOne: false
            referencedRelation: "licitacao_parceiros"
            referencedColumns: ["id"]
          },
        ]
      }
      licitacao_anexos: {
        Row: {
          conteudo: string | null
          criado_em: string | null
          criado_por: string | null
          criado_por_nome: string | null
          criado_por_nome_pessoa_id: string | null
          criado_por_pessoa_id: string | null
          id: string
          licitacao_id: string
          nome: string | null
          tipo: string
          url: string | null
        }
        Insert: {
          conteudo?: string | null
          criado_em?: string | null
          criado_por?: string | null
          criado_por_nome?: string | null
          criado_por_nome_pessoa_id?: string | null
          criado_por_pessoa_id?: string | null
          id?: string
          licitacao_id: string
          nome?: string | null
          tipo: string
          url?: string | null
        }
        Update: {
          conteudo?: string | null
          criado_em?: string | null
          criado_por?: string | null
          criado_por_nome?: string | null
          criado_por_nome_pessoa_id?: string | null
          criado_por_pessoa_id?: string | null
          id?: string
          licitacao_id?: string
          nome?: string | null
          tipo?: string
          url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "licitacao_anexos_licitacao_id_fkey"
            columns: ["licitacao_id"]
            isOneToOne: false
            referencedRelation: "licitacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "licitacao_anexos_licitacao_id_fkey"
            columns: ["licitacao_id"]
            isOneToOne: false
            referencedRelation: "licitacoes_basico"
            referencedColumns: ["id"]
          },
        ]
      }
      registro_leituras: {
        Row: {
          id: string
          lido_em: string | null
          registro_id: string
          tabela: string
          usuario_email: string
        }
        Insert: {
          id?: string
          lido_em?: string | null
          registro_id: string
          tabela: string
          usuario_email: string
        }
        Update: {
          id?: string
          lido_em?: string | null
          registro_id?: string
          tabela?: string
          usuario_email?: string
        }
        Relationships: []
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
      lixeira: {
        Row: {
          dados: Json
          deletado_em: string | null
          deletado_por: string | null
          deletado_por_pessoa_id: string | null
          id: string
          registro_id: string
          restaurado: boolean | null
          restaurado_em: string | null
          restaurado_por: string | null
          restaurado_por_pessoa_id: string | null
          tabela: string
        }
        Insert: {
          dados: Json
          deletado_em?: string | null
          deletado_por?: string | null
          deletado_por_pessoa_id?: string | null
          id?: string
          registro_id: string
          restaurado?: boolean | null
          restaurado_em?: string | null
          restaurado_por?: string | null
          restaurado_por_pessoa_id?: string | null
          tabela: string
        }
        Update: {
          dados?: Json
          deletado_em?: string | null
          deletado_por?: string | null
          deletado_por_pessoa_id?: string | null
          id?: string
          registro_id?: string
          restaurado?: boolean | null
          restaurado_em?: string | null
          restaurado_por?: string | null
          restaurado_por_pessoa_id?: string | null
          tabela?: string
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
      licitacao_entrega_cancelar: {
        Args: { p_atualizado_em?: string; p_id: string; p_motivo: string }
        Returns: Record<string, any>
      }
      licitacao_entrega_gravar: {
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
          entregas_abertas: number
          entregas_atrasadas: number
          esgotados: number
          instrumento_id: string
          itens: number
          proxima_entrega: string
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
