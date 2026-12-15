// GERADO por ferramentas/tipagem/gerar_tipos_banco.cjs — NÃO editar à mão. Fatia "viagens" do esquema do banco (só nomes e tipos de coluna).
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
      frota_veiculos: {
        Row: {
          apelido: string
          ativo: boolean
          atualizado_em: string
          atualizado_por_nome: string | null
          atualizado_por_nome_pessoa_id: string | null
          criado_em: string
          criado_por_nome: string | null
          criado_por_nome_pessoa_id: string | null
          id: string
          km_atual: number | null
          modelo: string | null
          placa: string
        }
        ComputedFields: never
        Insert: {
          apelido: string
          ativo?: boolean
          atualizado_em?: string
          atualizado_por_nome?: string | null
          atualizado_por_nome_pessoa_id?: string | null
          criado_em?: string
          criado_por_nome?: string | null
          criado_por_nome_pessoa_id?: string | null
          id?: string
          km_atual?: number | null
          modelo?: string | null
          placa: string
        }
        Update: {
          apelido?: string
          ativo?: boolean
          atualizado_em?: string
          atualizado_por_nome?: string | null
          atualizado_por_nome_pessoa_id?: string | null
          criado_em?: string
          criado_por_nome?: string | null
          criado_por_nome_pessoa_id?: string | null
          id?: string
          km_atual?: number | null
          modelo?: string | null
          placa?: string
        }
        Relationships: []
      }
      frota_manutencoes: {
        Row: {
          criado_em: string
          criado_por_nome: string | null
          criado_por_nome_pessoa_id: string | null
          custo: number | null
          data: string
          descricao: string | null
          frota_id: string
          id: string
          km: number | null
          proxima_data: string | null
          proxima_km: number | null
          tipo: string
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          criado_por_nome?: string | null
          criado_por_nome_pessoa_id?: string | null
          custo?: number | null
          data: string
          descricao?: string | null
          frota_id: string
          id?: string
          km?: number | null
          proxima_data?: string | null
          proxima_km?: number | null
          tipo: string
        }
        Update: {
          criado_em?: string
          criado_por_nome?: string | null
          criado_por_nome_pessoa_id?: string | null
          custo?: number | null
          data?: string
          descricao?: string | null
          frota_id?: string
          id?: string
          km?: number | null
          proxima_data?: string | null
          proxima_km?: number | null
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "frota_manutencoes_frota_id_fkey"
            columns: ["frota_id"]
            isOneToOne: false
            referencedRelation: "frota_veiculos"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      viagem_titulos_da_verba: { Args: { p_viagem: string }; Returns: Json }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}
