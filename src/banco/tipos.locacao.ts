// GERADO por ferramentas/tipagem/gerar_tipos_banco.cjs — NÃO editar à mão. Fatia "locacao" do esquema do banco (só nomes e tipos de coluna).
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
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      locacao_ler: { Args: { p_contrato?: string }; Returns: Json }
      locacao_radio_gravar: { Args: { p: Json }; Returns: Json }
      locacao_contrato_gravar: { Args: { p: Json }; Returns: Json }
      locacao_movimento_gravar: { Args: { p: Json }; Returns: Json }
      locacao_conserto_gravar: { Args: { p: Json }; Returns: Json }
      locacao_radio_historico: { Args: { p_radio: string }; Returns: Json }
      locacao_financeiro_ler: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      locacao_cobranca_conferir: { Args: { p: Json }; Returns: Json }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}
