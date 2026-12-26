// GERADO por ferramentas/tipagem/gerar_tipos_banco.cjs — NÃO editar à mão. Fatia "admin" do esquema do banco (só nomes e tipos de coluna).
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
      admin_perfis_sistema: {
        Row: {
          abas_permitidas: any
          criado_em: string | null
          descricao: string | null
          extras: any
          id: string
          nome: string
          pode_autorizar_rh: boolean | null
        }
        ComputedFields: never
        Insert: {
          abas_permitidas?: any
          criado_em?: string | null
          descricao?: string | null
          extras?: any
          id?: string
          nome: string
          pode_autorizar_rh?: boolean | null
        }
        Update: {
          abas_permitidas?: any
          criado_em?: string | null
          descricao?: string | null
          extras?: any
          id?: string
          nome?: string
          pode_autorizar_rh?: boolean | null
        }
        Relationships: []
      }
      usuarios_renomeios: {
        Row: {
          em: string
          feito_por: string | null
          id: string
          nome_antes: string | null
          nome_depois: string | null
          registros: number
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          em?: string
          feito_por?: string | null
          id?: string
          nome_antes?: string | null
          nome_depois?: string | null
          registros?: number
          usuario_id: string
        }
        Update: {
          em?: string
          feito_por?: string | null
          id?: string
          nome_antes?: string | null
          nome_depois?: string | null
          registros?: number
          usuario_id?: string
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
      lixeira: {
        Row: {
          dados: any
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
        ComputedFields: never
        Insert: {
          dados: any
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
          dados?: any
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
      pcp_aprovacoes: {
        Row: {
          aprovador_id: string | null
          aprovador_nome: string | null
          aprovador_nome_pessoa_id: string | null
          criado_em: string
          id: string
          nivel: number
          nivel_nome: string | null
          pedido_id: string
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
          tipo: string
          valor_no_momento: number | null
        }
        ComputedFields: never
        Insert: {
          aprovador_id?: string | null
          aprovador_nome?: string | null
          aprovador_nome_pessoa_id?: string | null
          criado_em?: string
          id?: string
          nivel: number
          nivel_nome?: string | null
          pedido_id: string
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
          tipo?: string
          valor_no_momento?: number | null
        }
        Update: {
          aprovador_id?: string | null
          aprovador_nome?: string | null
          aprovador_nome_pessoa_id?: string | null
          criado_em?: string
          id?: string
          nivel?: number
          nivel_nome?: string | null
          pedido_id?: string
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
          tipo?: string
          valor_no_momento?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "pcp_aprovacoes_pedido_id_fkey"
            columns: ["pedido_id"]
            isOneToOne: false
            referencedRelation: "pcp_pedidos_compra"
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
      contratos_padrao: {
        Row: {
          arquivo_nome: string | null
          arquivo_url: string | null
          ativo: boolean
          criado_em: string
          criado_por: string | null
          criado_por_pessoa_id: string | null
          descricao: string | null
          id: string
          nome: string
          tipo: string
        }
        ComputedFields: never
        Insert: {
          arquivo_nome?: string | null
          arquivo_url?: string | null
          ativo?: boolean
          criado_em?: string
          criado_por?: string | null
          criado_por_pessoa_id?: string | null
          descricao?: string | null
          id?: string
          nome: string
          tipo: string
        }
        Update: {
          arquivo_nome?: string | null
          arquivo_url?: string | null
          ativo?: boolean
          criado_em?: string
          criado_por?: string | null
          criado_por_pessoa_id?: string | null
          descricao?: string | null
          id?: string
          nome?: string
          tipo?: string
        }
        Relationships: []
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
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      auth_admin_definir_senha: {
        Args: {
          p_admin_id: string
          p_admin_senha: string
          p_nova: string
          p_usuario_id: string
        }
        Returns: any
      }
      auth_confirmar_senha: {
        Args: { p_senha: string; p_usuario_id: string }
        Returns: boolean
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
