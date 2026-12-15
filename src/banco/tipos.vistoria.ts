// GERADO por ferramentas/tipagem/gerar_tipos_banco.cjs — NÃO editar à mão. Fatia "vistoria" do esquema do banco (só nomes e tipos de coluna).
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
      vistorias_patio: {
        Row: {
          assinatura_envio_url: string | null
          assinatura_recebimento_url: string | null
          assinatura_retorno_url: string | null
          chassi: string | null
          constatacoes: string | null
          criado_por: string | null
          criado_por_nome: string | null
          criado_por_nome_pessoa_id: string | null
          criado_por_pessoa_id: string | null
          data_atualizacao: string | null
          data_criacao: string | null
          data_retorno: string | null
          data_saida: string | null
          data_vistoria: string | null
          descricao_vistoria: string | null
          destino: string | null
          fotos: any
          fotos_saida: any
          id: string
          km_retorno: string | null
          km_saida: string | null
          numero_documento: string | null
          obs_retorno: string | null
          observacoes: string | null
          opl: string | null
          previsao_retorno: string | null
          responsavel_envio: string | null
          responsavel_envio_pessoa_id: string | null
          responsavel_recebimento: string | null
          responsavel_recebimento_pessoa_id: string | null
          responsavel_vistoria: string | null
          responsavel_vistoria_pessoa_id: string | null
          solicitante: string | null
          solicitante_pessoa_id: string | null
          status: string | null
          status_vistoria: string | null
          tipo_documento: string | null
          tipo_servico: string | null
          ts_vistoria: string | null
          veiculo_modelo: string | null
          veiculo_placa: string | null
        }
        ComputedFields: never
        Insert: {
          assinatura_envio_url?: string | null
          assinatura_recebimento_url?: string | null
          assinatura_retorno_url?: string | null
          chassi?: string | null
          constatacoes?: string | null
          criado_por?: string | null
          criado_por_nome?: string | null
          criado_por_nome_pessoa_id?: string | null
          criado_por_pessoa_id?: string | null
          data_atualizacao?: string | null
          data_criacao?: string | null
          data_retorno?: string | null
          data_saida?: string | null
          data_vistoria?: string | null
          descricao_vistoria?: string | null
          destino?: string | null
          fotos?: any
          fotos_saida?: any
          id?: string
          km_retorno?: string | null
          km_saida?: string | null
          numero_documento?: string | null
          obs_retorno?: string | null
          observacoes?: string | null
          opl?: string | null
          previsao_retorno?: string | null
          responsavel_envio?: string | null
          responsavel_envio_pessoa_id?: string | null
          responsavel_recebimento?: string | null
          responsavel_recebimento_pessoa_id?: string | null
          responsavel_vistoria?: string | null
          responsavel_vistoria_pessoa_id?: string | null
          solicitante?: string | null
          solicitante_pessoa_id?: string | null
          status?: string | null
          status_vistoria?: string | null
          tipo_documento?: string | null
          tipo_servico?: string | null
          ts_vistoria?: string | null
          veiculo_modelo?: string | null
          veiculo_placa?: string | null
        }
        Update: {
          assinatura_envio_url?: string | null
          assinatura_recebimento_url?: string | null
          assinatura_retorno_url?: string | null
          chassi?: string | null
          constatacoes?: string | null
          criado_por?: string | null
          criado_por_nome?: string | null
          criado_por_nome_pessoa_id?: string | null
          criado_por_pessoa_id?: string | null
          data_atualizacao?: string | null
          data_criacao?: string | null
          data_retorno?: string | null
          data_saida?: string | null
          data_vistoria?: string | null
          descricao_vistoria?: string | null
          destino?: string | null
          fotos?: any
          fotos_saida?: any
          id?: string
          km_retorno?: string | null
          km_saida?: string | null
          numero_documento?: string | null
          obs_retorno?: string | null
          observacoes?: string | null
          opl?: string | null
          previsao_retorno?: string | null
          responsavel_envio?: string | null
          responsavel_envio_pessoa_id?: string | null
          responsavel_recebimento?: string | null
          responsavel_recebimento_pessoa_id?: string | null
          responsavel_vistoria?: string | null
          responsavel_vistoria_pessoa_id?: string | null
          solicitante?: string | null
          solicitante_pessoa_id?: string | null
          status?: string | null
          status_vistoria?: string | null
          tipo_documento?: string | null
          tipo_servico?: string | null
          ts_vistoria?: string | null
          veiculo_modelo?: string | null
          veiculo_placa?: string | null
        }
        Relationships: []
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
