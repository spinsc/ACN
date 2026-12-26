// GERADO por ferramentas/tipagem/gerar_tipos_banco.cjs — NÃO editar à mão. Fatia "chat" do esquema do banco (só nomes e tipos de coluna).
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
      chat_mensagens: {
        Row: {
          anexo_apagado_em: string | null
          anexo_nome: string | null
          anexo_tipo: string | null
          anexo_url: string | null
          apagada_em: string | null
          apagada_por: string | null
          apagada_por_pessoa_id: string | null
          criado_em: string | null
          id: string
          lida_por: any
          ref_contexto: string | null
          ref_contexto_id: string | null
          ref_desc: string | null
          remetente_id: string
          remetente_nome: string
          remetente_nome_pessoa_id: string | null
          sala_id: string | null
          texto: string
        }
        ComputedFields: never
        Insert: {
          anexo_apagado_em?: string | null
          anexo_nome?: string | null
          anexo_tipo?: string | null
          anexo_url?: string | null
          apagada_em?: string | null
          apagada_por?: string | null
          apagada_por_pessoa_id?: string | null
          criado_em?: string | null
          id?: string
          lida_por?: any
          ref_contexto?: string | null
          ref_contexto_id?: string | null
          ref_desc?: string | null
          remetente_id: string
          remetente_nome: string
          remetente_nome_pessoa_id?: string | null
          sala_id?: string | null
          texto: string
        }
        Update: {
          anexo_apagado_em?: string | null
          anexo_nome?: string | null
          anexo_tipo?: string | null
          anexo_url?: string | null
          apagada_em?: string | null
          apagada_por?: string | null
          apagada_por_pessoa_id?: string | null
          criado_em?: string | null
          id?: string
          lida_por?: any
          ref_contexto?: string | null
          ref_contexto_id?: string | null
          ref_desc?: string | null
          remetente_id?: string
          remetente_nome?: string
          remetente_nome_pessoa_id?: string | null
          sala_id?: string | null
          texto?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_mensagens_sala_id_fkey"
            columns: ["sala_id"]
            isOneToOne: false
            referencedRelation: "chat_salas"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_salas: {
        Row: {
          criado_em: string | null
          criado_por: string | null
          criado_por_nome: string | null
          criado_por_nome_pessoa_id: string | null
          criado_por_pessoa_id: string | null
          id: string
          membros: any
          nome: string | null
          tipo: string
        }
        ComputedFields: never
        Insert: {
          criado_em?: string | null
          criado_por?: string | null
          criado_por_nome?: string | null
          criado_por_nome_pessoa_id?: string | null
          criado_por_pessoa_id?: string | null
          id?: string
          membros?: any
          nome?: string | null
          tipo?: string
        }
        Update: {
          criado_em?: string | null
          criado_por?: string | null
          criado_por_nome?: string | null
          criado_por_nome_pessoa_id?: string | null
          criado_por_pessoa_id?: string | null
          id?: string
          membros?: any
          nome?: string | null
          tipo?: string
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
    }
    Views: {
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
