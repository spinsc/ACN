// GERADO por ferramentas/tipagem/gerar_tipos_banco.cjs — NÃO editar à mão. Fatia "ponto" do esquema do banco (só nomes e tipos de coluna).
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
      ponto_totais: {
        Row: {
          ate_dia: string
          atualizado_em: string
          mes: string
          rh_id: string
          valores: any
        }
        ComputedFields: never
        Insert: {
          ate_dia: string
          atualizado_em?: string
          mes: string
          rh_id: string
          valores?: any
        }
        Update: {
          ate_dia?: string
          atualizado_em?: string
          mes?: string
          rh_id?: string
          valores?: any
        }
        Relationships: [
          {
            foreignKeyName: "ponto_totais_rh_id_fkey"
            columns: ["rh_id"]
            isOneToOne: false
            referencedRelation: "rh_comissoes"
            referencedColumns: ["operador_id"]
          },
          {
            foreignKeyName: "ponto_totais_rh_id_fkey"
            columns: ["rh_id"]
            isOneToOne: false
            referencedRelation: "rh_funcionarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ponto_totais_rh_id_fkey"
            columns: ["rh_id"]
            isOneToOne: false
            referencedRelation: "rh_funcionarios_basico"
            referencedColumns: ["id"]
          },
        ]
      }
      ponto_dias: {
        Row: {
          atualizado_em: string
          dia: string
          rh_id: string
          valores: any
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          dia: string
          rh_id: string
          valores?: any
        }
        Update: {
          atualizado_em?: string
          dia?: string
          rh_id?: string
          valores?: any
        }
        Relationships: [
          {
            foreignKeyName: "ponto_dias_rh_id_fkey"
            columns: ["rh_id"]
            isOneToOne: false
            referencedRelation: "rh_comissoes"
            referencedColumns: ["operador_id"]
          },
          {
            foreignKeyName: "ponto_dias_rh_id_fkey"
            columns: ["rh_id"]
            isOneToOne: false
            referencedRelation: "rh_funcionarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ponto_dias_rh_id_fkey"
            columns: ["rh_id"]
            isOneToOne: false
            referencedRelation: "rh_funcionarios_basico"
            referencedColumns: ["id"]
          },
        ]
      }
      ponto_rodadas: {
        Row: {
          consultas_calculo: number
          detalhes: any
          erro: string | null
          id: number
          iniciada_em: string
          ok: boolean | null
          origem: string
          pessoas: number
          por: string | null
          restante_na_hora: number | null
          terminada_em: string | null
        }
        ComputedFields: never
        Insert: {
          consultas_calculo?: number
          detalhes?: any
          erro?: string | null
          id?: never
          iniciada_em?: string
          ok?: boolean | null
          origem: string
          pessoas?: number
          por?: string | null
          restante_na_hora?: number | null
          terminada_em?: string | null
        }
        Update: {
          consultas_calculo?: number
          detalhes?: any
          erro?: string | null
          id?: never
          iniciada_em?: string
          ok?: boolean | null
          origem?: string
          pessoas?: number
          por?: string | null
          restante_na_hora?: number | null
          terminada_em?: string | null
        }
        Relationships: []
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
      rh_funcionarios: {
        Row: {
          adicional_cargo_confianca: number | null
          ajuda_custo: number | null
          alimentacao: number | null
          atividades_exercidas: string | null
          atividades_paralelas: string | null
          ativo: boolean
          cargo: string | null
          cargo_confianca: boolean
          cep: string | null
          cnpj: string | null
          cpf: string | null
          criado_em: string | null
          data_admissao: string | null
          data_desligamento: string | null
          data_nascimento: string | null
          departamento: string | null
          email: string | null
          emergencia_nome: string | null
          emergencia_parentesco: string | null
          emergencia_telefone: string | null
          empresa: string | null
          empresa_prestador: string | null
          endereco_bairro: string | null
          endereco_cidade: string | null
          endereco_complemento: string | null
          endereco_logradouro: string | null
          endereco_numero: string | null
          endereco_uf: string | null
          id: string
          incide_em: string | null
          insalubridade_percentual: number | null
          insalubridade_valor: number | null
          jornada_entrada: string | null
          jornada_saida: string | null
          motivo_desligamento: string | null
          nao_bate_ponto: boolean
          nome: string
          nome_completo: string | null
          percentuais_por_tipo: any
          percentual_comissao: number | null
          recebe_comissao: boolean | null
          salario: number | null
          sexo: string | null
          status_presenca: string
          tamanho_calca: string | null
          tamanho_camiseta: string | null
          tamanho_sapato: string | null
          tipo_colaborador: string | null
          usuario_id: string | null
          valor_servicos: number | null
        }
        ComputedFields: never
        Insert: {
          adicional_cargo_confianca?: number | null
          ajuda_custo?: number | null
          alimentacao?: number | null
          atividades_exercidas?: string | null
          atividades_paralelas?: string | null
          ativo?: boolean
          cargo?: string | null
          cargo_confianca?: boolean
          cep?: string | null
          cnpj?: string | null
          cpf?: string | null
          criado_em?: string | null
          data_admissao?: string | null
          data_desligamento?: string | null
          data_nascimento?: string | null
          departamento?: string | null
          email?: string | null
          emergencia_nome?: string | null
          emergencia_parentesco?: string | null
          emergencia_telefone?: string | null
          empresa?: string | null
          empresa_prestador?: string | null
          endereco_bairro?: string | null
          endereco_cidade?: string | null
          endereco_complemento?: string | null
          endereco_logradouro?: string | null
          endereco_numero?: string | null
          endereco_uf?: string | null
          id?: string
          incide_em?: string | null
          insalubridade_percentual?: number | null
          insalubridade_valor?: number | null
          jornada_entrada?: string | null
          jornada_saida?: string | null
          motivo_desligamento?: string | null
          nao_bate_ponto?: boolean
          nome: string
          nome_completo?: string | null
          percentuais_por_tipo?: any
          percentual_comissao?: number | null
          recebe_comissao?: boolean | null
          salario?: number | null
          sexo?: string | null
          status_presenca?: string
          tamanho_calca?: string | null
          tamanho_camiseta?: string | null
          tamanho_sapato?: string | null
          tipo_colaborador?: string | null
          usuario_id?: string | null
          valor_servicos?: number | null
        }
        Update: {
          adicional_cargo_confianca?: number | null
          ajuda_custo?: number | null
          alimentacao?: number | null
          atividades_exercidas?: string | null
          atividades_paralelas?: string | null
          ativo?: boolean
          cargo?: string | null
          cargo_confianca?: boolean
          cep?: string | null
          cnpj?: string | null
          cpf?: string | null
          criado_em?: string | null
          data_admissao?: string | null
          data_desligamento?: string | null
          data_nascimento?: string | null
          departamento?: string | null
          email?: string | null
          emergencia_nome?: string | null
          emergencia_parentesco?: string | null
          emergencia_telefone?: string | null
          empresa?: string | null
          empresa_prestador?: string | null
          endereco_bairro?: string | null
          endereco_cidade?: string | null
          endereco_complemento?: string | null
          endereco_logradouro?: string | null
          endereco_numero?: string | null
          endereco_uf?: string | null
          id?: string
          incide_em?: string | null
          insalubridade_percentual?: number | null
          insalubridade_valor?: number | null
          jornada_entrada?: string | null
          jornada_saida?: string | null
          motivo_desligamento?: string | null
          nao_bate_ponto?: boolean
          nome?: string
          nome_completo?: string | null
          percentuais_por_tipo?: any
          percentual_comissao?: number | null
          recebe_comissao?: boolean | null
          salario?: number | null
          sexo?: string | null
          status_presenca?: string
          tamanho_calca?: string | null
          tamanho_camiseta?: string | null
          tamanho_sapato?: string | null
          tipo_colaborador?: string | null
          usuario_id?: string | null
          valor_servicos?: number | null
        }
        Relationships: []
      }
      feriados: {
        Row: {
          abrangencia: string
          criado_em: string
          criado_por_nome: string | null
          criado_por_nome_pessoa_id: string | null
          data: string
          data_fim: string | null
          id: string
          nome: string
        }
        ComputedFields: never
        Insert: {
          abrangencia?: string
          criado_em?: string
          criado_por_nome?: string | null
          criado_por_nome_pessoa_id?: string | null
          data: string
          data_fim?: string | null
          id?: string
          nome: string
        }
        Update: {
          abrangencia?: string
          criado_em?: string
          criado_por_nome?: string | null
          criado_por_nome_pessoa_id?: string | null
          data?: string
          data_fim?: string | null
          id?: string
          nome?: string
        }
        Relationships: []
      }
      horas_extras: {
        Row: {
          aprovador_id: string | null
          aprovador_nome: string | null
          aprovador_nome_pessoa_id: string | null
          criado_em: string
          decidido_em: string | null
          decidido_por_nome: string | null
          decidido_por_nome_pessoa_id: string | null
          fim: string
          id: string
          inicio: string
          motivo: string
          pessoa_nome: string
          registro_direto: boolean
          resposta: string | null
          setor: string
          solicitado_por_email: string | null
          solicitado_por_nome: string | null
          solicitado_por_nome_pessoa_id: string | null
          status: string
          tarefa_id: string | null
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          aprovador_id?: string | null
          aprovador_nome?: string | null
          aprovador_nome_pessoa_id?: string | null
          criado_em?: string
          decidido_em?: string | null
          decidido_por_nome?: string | null
          decidido_por_nome_pessoa_id?: string | null
          fim: string
          id?: string
          inicio: string
          motivo: string
          pessoa_nome: string
          registro_direto?: boolean
          resposta?: string | null
          setor?: string
          solicitado_por_email?: string | null
          solicitado_por_nome?: string | null
          solicitado_por_nome_pessoa_id?: string | null
          status?: string
          tarefa_id?: string | null
          usuario_id?: string | null
        }
        Update: {
          aprovador_id?: string | null
          aprovador_nome?: string | null
          aprovador_nome_pessoa_id?: string | null
          criado_em?: string
          decidido_em?: string | null
          decidido_por_nome?: string | null
          decidido_por_nome_pessoa_id?: string | null
          fim?: string
          id?: string
          inicio?: string
          motivo?: string
          pessoa_nome?: string
          registro_direto?: boolean
          resposta?: string | null
          setor?: string
          solicitado_por_email?: string | null
          solicitado_por_nome?: string | null
          solicitado_por_nome_pessoa_id?: string | null
          status?: string
          tarefa_id?: string | null
          usuario_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "horas_extras_tarefa_id_fkey"
            columns: ["tarefa_id"]
            isOneToOne: false
            referencedRelation: "engenharia_horas_tarefas"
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
      ponto_pode_ver_todos: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      pode_ver_rh: { Args: Record<PropertyKey, never>; Returns: boolean }
      ponto_meu_rh_id: { Args: Record<PropertyKey, never>; Returns: string }
      ponto_ligacoes: {
        Args: Record<PropertyKey, never>
        Returns: {
          rh_id: string
          usuario_id: string
        }[]
      }
      mencoes_resolver_todos: {
        Args: {
          p_campo?: string
          p_contexto: string
          p_contexto_id: string
          p_por?: string
        }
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
