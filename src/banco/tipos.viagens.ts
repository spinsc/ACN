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
          atualizado_em: string
          atualizado_por_nome: string | null
          atualizado_por_nome_pessoa_id: string | null
          aviso_saida_em: string | null
          chave_origem: string | null
          comprovantes: Json
          contrato_anexos: Json
          contrato_obs: string | null
          criado_em: string
          criado_por_nome: string | null
          criado_por_nome_pessoa_id: string | null
          custo_real: Json | null
          custos: Json
          data_saida: string | null
          equipe: Json
          frota_id: string | null
          historico: Json
          horas_viagem: number | null
          hotel: Json | null
          id: string
          ida_e_volta: boolean
          km_saida: number | null
          km_total: number | null
          km_volta: number | null
          op_ids: string[]
          origem: Json | null
          otimizar_ordem: boolean
          paradas: Json
          pedagio_modo: string | null
          pessoas: number
          rota: Json | null
          servico_descricao: string | null
          status: string
          status_desde: string
          sugestao_destino: string | null
          titulo: string
          total_custo: number | null
          total_orcamento: number | null
          veiculo_nome: string | null
          veiculo_placa: string | null
          verba_liberada_em: string | null
          verba_liberada_por: string | null
          verba_liberada_por_pessoa_id: string | null
          verba_liberada_valor: number | null
          verba_total: number | null
          vinculo: string | null
          vinculos: Json
        }
        Insert: {
          atualizado_em?: string
          atualizado_por_nome?: string | null
          atualizado_por_nome_pessoa_id?: string | null
          aviso_saida_em?: string | null
          chave_origem?: string | null
          comprovantes?: Json
          contrato_anexos?: Json
          contrato_obs?: string | null
          criado_em?: string
          criado_por_nome?: string | null
          criado_por_nome_pessoa_id?: string | null
          custo_real?: Json | null
          custos?: Json
          data_saida?: string | null
          equipe?: Json
          frota_id?: string | null
          historico?: Json
          horas_viagem?: number | null
          hotel?: Json | null
          id?: string
          ida_e_volta?: boolean
          km_saida?: number | null
          km_total?: number | null
          km_volta?: number | null
          op_ids?: string[]
          origem?: Json | null
          otimizar_ordem?: boolean
          paradas?: Json
          pedagio_modo?: string | null
          pessoas?: number
          rota?: Json | null
          servico_descricao?: string | null
          status?: string
          status_desde?: string
          sugestao_destino?: string | null
          titulo: string
          total_custo?: number | null
          total_orcamento?: number | null
          veiculo_nome?: string | null
          veiculo_placa?: string | null
          verba_liberada_em?: string | null
          verba_liberada_por?: string | null
          verba_liberada_por_pessoa_id?: string | null
          verba_liberada_valor?: number | null
          verba_total?: number | null
          vinculo?: string | null
          vinculos?: Json
        }
        Update: {
          atualizado_em?: string
          atualizado_por_nome?: string | null
          atualizado_por_nome_pessoa_id?: string | null
          aviso_saida_em?: string | null
          chave_origem?: string | null
          comprovantes?: Json
          contrato_anexos?: Json
          contrato_obs?: string | null
          criado_em?: string
          criado_por_nome?: string | null
          criado_por_nome_pessoa_id?: string | null
          custo_real?: Json | null
          custos?: Json
          data_saida?: string | null
          equipe?: Json
          frota_id?: string | null
          historico?: Json
          horas_viagem?: number | null
          hotel?: Json | null
          id?: string
          ida_e_volta?: boolean
          km_saida?: number | null
          km_total?: number | null
          km_volta?: number | null
          op_ids?: string[]
          origem?: Json | null
          otimizar_ordem?: boolean
          paradas?: Json
          pedagio_modo?: string | null
          pessoas?: number
          rota?: Json | null
          servico_descricao?: string | null
          status?: string
          status_desde?: string
          sugestao_destino?: string | null
          titulo?: string
          total_custo?: number | null
          total_orcamento?: number | null
          veiculo_nome?: string | null
          veiculo_placa?: string | null
          verba_liberada_em?: string | null
          verba_liberada_por?: string | null
          verba_liberada_por_pessoa_id?: string | null
          verba_liberada_valor?: number | null
          verba_total?: number | null
          vinculo?: string | null
          vinculos?: Json
        }
        Relationships: [
          {
            foreignKeyName: "viagens_frota_id_fkey"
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
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}
