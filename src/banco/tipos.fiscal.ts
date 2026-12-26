// GERADO por ferramentas/tipagem/gerar_tipos_banco.cjs — NÃO editar à mão. Fatia "fiscal" do esquema do banco (só nomes e tipos de coluna).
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
      fiscal_itens: {
        Row: {
          atualizado_em: string
          atualizado_por_id: string | null
          cest: string | null
          cest_nao_se_aplica: boolean
          enquadramento_ipi: string | null
          item_id: string
          monofasico: boolean | null
          origem_fiscal: number | null
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          atualizado_por_id?: string | null
          cest?: string | null
          cest_nao_se_aplica?: boolean
          enquadramento_ipi?: string | null
          item_id: string
          monofasico?: boolean | null
          origem_fiscal?: number | null
        }
        Update: {
          atualizado_em?: string
          atualizado_por_id?: string | null
          cest?: string | null
          cest_nao_se_aplica?: boolean
          enquadramento_ipi?: string | null
          item_id?: string
          monofasico?: boolean | null
          origem_fiscal?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "fiscal_itens_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: true
            referencedRelation: "cadastro_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fiscal_itens_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: true
            referencedRelation: "vw_estoque_disponivel"
            referencedColumns: ["item_id"]
          },
        ]
      }
      fiscal_nota_pdfs: {
        Row: {
          anexado_em: string
          anexado_por_nome: string | null
          anexado_por_nome_pessoa_id: string | null
          arquivo: string
          empresa: string
          id: string
          nome: string
          numero: string
          opl_id: string
          tipo: string
        }
        ComputedFields: never
        Insert: {
          anexado_em?: string
          anexado_por_nome?: string | null
          anexado_por_nome_pessoa_id?: string | null
          arquivo: string
          empresa: string
          id?: string
          nome: string
          numero: string
          opl_id: string
          tipo: string
        }
        Update: {
          anexado_em?: string
          anexado_por_nome?: string | null
          anexado_por_nome_pessoa_id?: string | null
          arquivo?: string
          empresa?: string
          id?: string
          nome?: string
          numero?: string
          opl_id?: string
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "fiscal_nota_pdfs_empresa_fkey"
            columns: ["empresa"]
            isOneToOne: false
            referencedRelation: "fiscal_emitentes"
            referencedColumns: ["codigo"]
          },
          {
            foreignKeyName: "fiscal_nota_pdfs_opl_id_fkey"
            columns: ["opl_id"]
            isOneToOne: false
            referencedRelation: "oples"
            referencedColumns: ["id"]
          },
        ]
      }
      fiscal_transportadoras: {
        Row: {
          ativo: boolean
          atualizado_em: string
          atualizado_por_id: string | null
          bairro: string | null
          cep: string | null
          cidade: string | null
          complemento: string | null
          criado_em: string
          documento: string | null
          email: string | null
          id: string
          inscricao_estadual: string | null
          logradouro: string | null
          nome: string
          numero: string | null
          observacao: string | null
          razao_social: string | null
          rntrc: string | null
          telefone: string | null
          uf: string | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          atualizado_em?: string
          atualizado_por_id?: string | null
          bairro?: string | null
          cep?: string | null
          cidade?: string | null
          complemento?: string | null
          criado_em?: string
          documento?: string | null
          email?: string | null
          id?: string
          inscricao_estadual?: string | null
          logradouro?: string | null
          nome: string
          numero?: string | null
          observacao?: string | null
          razao_social?: string | null
          rntrc?: string | null
          telefone?: string | null
          uf?: string | null
        }
        Update: {
          ativo?: boolean
          atualizado_em?: string
          atualizado_por_id?: string | null
          bairro?: string | null
          cep?: string | null
          cidade?: string | null
          complemento?: string | null
          criado_em?: string
          documento?: string | null
          email?: string | null
          id?: string
          inscricao_estadual?: string | null
          logradouro?: string | null
          nome?: string
          numero?: string | null
          observacao?: string | null
          razao_social?: string | null
          rntrc?: string | null
          telefone?: string | null
          uf?: string | null
        }
        Relationships: []
      }
      fiscal_regras: {
        Row: {
          aliquota_icms_pct: number | null
          atualizada_em: string
          atualizado_por_id: string | null
          cbenef: string | null
          cfop: string
          confirmada: boolean
          criada_em: string
          criada_por_id: string | null
          cst_csosn: string
          destino: string | null
          emitente: string | null
          exige_nota_referenciada: boolean
          fonte: string | null
          id: string
          indicador_ie: string | null
          informacao_complementar: string | null
          monofasico: boolean | null
          ncm_prefixo: string | null
          observacao: string | null
          origem_fiscal: number | null
          rotulo: string
          tipo_operacao: string | null
          tipo_orgao: string | null
          versao_id: string
        }
        ComputedFields: never
        Insert: {
          aliquota_icms_pct?: number | null
          atualizada_em?: string
          atualizado_por_id?: string | null
          cbenef?: string | null
          cfop: string
          confirmada?: boolean
          criada_em?: string
          criada_por_id?: string | null
          cst_csosn: string
          destino?: string | null
          emitente?: string | null
          exige_nota_referenciada?: boolean
          fonte?: string | null
          id?: string
          indicador_ie?: string | null
          informacao_complementar?: string | null
          monofasico?: boolean | null
          ncm_prefixo?: string | null
          observacao?: string | null
          origem_fiscal?: number | null
          rotulo: string
          tipo_operacao?: string | null
          tipo_orgao?: string | null
          versao_id: string
        }
        Update: {
          aliquota_icms_pct?: number | null
          atualizada_em?: string
          atualizado_por_id?: string | null
          cbenef?: string | null
          cfop?: string
          confirmada?: boolean
          criada_em?: string
          criada_por_id?: string | null
          cst_csosn?: string
          destino?: string | null
          emitente?: string | null
          exige_nota_referenciada?: boolean
          fonte?: string | null
          id?: string
          indicador_ie?: string | null
          informacao_complementar?: string | null
          monofasico?: boolean | null
          ncm_prefixo?: string | null
          observacao?: string | null
          origem_fiscal?: number | null
          rotulo?: string
          tipo_operacao?: string | null
          tipo_orgao?: string | null
          versao_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fiscal_regras_emitente_fkey"
            columns: ["emitente"]
            isOneToOne: false
            referencedRelation: "fiscal_emitentes"
            referencedColumns: ["codigo"]
          },
          {
            foreignKeyName: "fiscal_regras_versao_id_fkey"
            columns: ["versao_id"]
            isOneToOne: false
            referencedRelation: "fiscal_regras_versoes"
            referencedColumns: ["id"]
          },
        ]
      }
      fiscal_clientes: {
        Row: {
          atualizado_em: string
          atualizado_por_id: string | null
          cliente_id: string
          codigo_ibge: string | null
          indicador_ie: string | null
          inscricao_estadual: string | null
          inscricao_municipal: string | null
          inscricao_suframa: string | null
          observacao: string | null
          retem_ir: boolean | null
          tipo_orgao: string | null
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          atualizado_por_id?: string | null
          cliente_id: string
          codigo_ibge?: string | null
          indicador_ie?: string | null
          inscricao_estadual?: string | null
          inscricao_municipal?: string | null
          inscricao_suframa?: string | null
          observacao?: string | null
          retem_ir?: boolean | null
          tipo_orgao?: string | null
        }
        Update: {
          atualizado_em?: string
          atualizado_por_id?: string | null
          cliente_id?: string
          codigo_ibge?: string | null
          indicador_ie?: string | null
          inscricao_estadual?: string | null
          inscricao_municipal?: string | null
          inscricao_suframa?: string | null
          observacao?: string | null
          retem_ir?: boolean | null
          tipo_orgao?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fiscal_clientes_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: true
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
        ]
      }
      fiscal_notas: {
        Row: {
          alertas: number
          arquivo: string | null
          autorizada: boolean | null
          bloqueios: number
          chave: string
          cstat: string | null
          destinatario_doc: string | null
          destinatario_nome: string | null
          destinatario_uf: string | null
          emissao_dia: string | null
          emitente_cnpj: string
          emitente_nome: string | null
          fin_nfe: string | null
          id: string
          importada_em: string
          importada_por_id: string | null
          modelo: string | null
          natureza: string | null
          numero: number
          qtd_itens: number
          regras: string[]
          serie: number | null
        }
        ComputedFields: never
        Insert: {
          alertas?: number
          arquivo?: string | null
          autorizada?: boolean | null
          bloqueios?: number
          chave: string
          cstat?: string | null
          destinatario_doc?: string | null
          destinatario_nome?: string | null
          destinatario_uf?: string | null
          emissao_dia?: string | null
          emitente_cnpj: string
          emitente_nome?: string | null
          fin_nfe?: string | null
          id?: string
          importada_em?: string
          importada_por_id?: string | null
          modelo?: string | null
          natureza?: string | null
          numero: number
          qtd_itens?: number
          regras?: string[]
          serie?: number | null
        }
        Update: {
          alertas?: number
          arquivo?: string | null
          autorizada?: boolean | null
          bloqueios?: number
          chave?: string
          cstat?: string | null
          destinatario_doc?: string | null
          destinatario_nome?: string | null
          destinatario_uf?: string | null
          emissao_dia?: string | null
          emitente_cnpj?: string
          emitente_nome?: string | null
          fin_nfe?: string | null
          id?: string
          importada_em?: string
          importada_por_id?: string | null
          modelo?: string | null
          natureza?: string | null
          numero?: number
          qtd_itens?: number
          regras?: string[]
          serie?: number | null
        }
        Relationships: []
      }
      fiscal_eventos: {
        Row: {
          arquivo: string | null
          chave: string
          cstat: string | null
          data_dia: string | null
          id: string
          importado_em: string
          importado_por_id: string | null
          sequencia: number
          texto: string | null
          tp_evento: string
        }
        ComputedFields: never
        Insert: {
          arquivo?: string | null
          chave: string
          cstat?: string | null
          data_dia?: string | null
          id?: string
          importado_em?: string
          importado_por_id?: string | null
          sequencia?: number
          texto?: string | null
          tp_evento: string
        }
        Update: {
          arquivo?: string | null
          chave?: string
          cstat?: string | null
          data_dia?: string | null
          id?: string
          importado_em?: string
          importado_por_id?: string | null
          sequencia?: number
          texto?: string | null
          tp_evento?: string
        }
        Relationships: []
      }
      fiscal_emitentes: {
        Row: {
          apelidos: string[]
          ativo: boolean
          atualizado_em: string
          atualizado_por_id: string | null
          bairro: string | null
          cep: string | null
          cidade: string | null
          cnae: string | null
          cnpj: string | null
          codigo: string
          codigo_ibge: string | null
          complemento: string | null
          criado_em: string
          crt: number | null
          email_fiscal: string | null
          id: string
          inscricao_estadual: string | null
          inscricao_municipal: string | null
          letra_op: string | null
          logradouro: string | null
          nome_fantasia: string | null
          numero: string | null
          observacao: string | null
          razao_social: string | null
          serie_nfe: number | null
          serie_nfe_nova: number | null
          serie_nfse: string | null
          telefone: string | null
          uf: string | null
        }
        ComputedFields: never
        Insert: {
          apelidos?: string[]
          ativo?: boolean
          atualizado_em?: string
          atualizado_por_id?: string | null
          bairro?: string | null
          cep?: string | null
          cidade?: string | null
          cnae?: string | null
          cnpj?: string | null
          codigo: string
          codigo_ibge?: string | null
          complemento?: string | null
          criado_em?: string
          crt?: number | null
          email_fiscal?: string | null
          id?: string
          inscricao_estadual?: string | null
          inscricao_municipal?: string | null
          letra_op?: string | null
          logradouro?: string | null
          nome_fantasia?: string | null
          numero?: string | null
          observacao?: string | null
          razao_social?: string | null
          serie_nfe?: number | null
          serie_nfe_nova?: number | null
          serie_nfse?: string | null
          telefone?: string | null
          uf?: string | null
        }
        Update: {
          apelidos?: string[]
          ativo?: boolean
          atualizado_em?: string
          atualizado_por_id?: string | null
          bairro?: string | null
          cep?: string | null
          cidade?: string | null
          cnae?: string | null
          cnpj?: string | null
          codigo?: string
          codigo_ibge?: string | null
          complemento?: string | null
          criado_em?: string
          crt?: number | null
          email_fiscal?: string | null
          id?: string
          inscricao_estadual?: string | null
          inscricao_municipal?: string | null
          letra_op?: string | null
          logradouro?: string | null
          nome_fantasia?: string | null
          numero?: string | null
          observacao?: string | null
          razao_social?: string | null
          serie_nfe?: number | null
          serie_nfe_nova?: number | null
          serie_nfse?: string | null
          telefone?: string | null
          uf?: string | null
        }
        Relationships: []
      }
      fiscal_regras_versoes: {
        Row: {
          aprovada_em: string | null
          aprovada_pelo_proprio_editor: boolean | null
          aprovada_por_id: string | null
          atualizada_em: string
          baseada_em: string | null
          criada_em: string
          criada_por_id: string | null
          id: string
          nota_aprovacao: string | null
          numero: number
          situacao: string
          substituida_em: string | null
          substituida_por: string | null
          titulo: string
          ultimo_editor_id: string | null
        }
        ComputedFields: never
        Insert: {
          aprovada_em?: string | null
          aprovada_pelo_proprio_editor?: boolean | null
          aprovada_por_id?: string | null
          atualizada_em?: string
          baseada_em?: string | null
          criada_em?: string
          criada_por_id?: string | null
          id?: string
          nota_aprovacao?: string | null
          numero?: never
          situacao?: string
          substituida_em?: string | null
          substituida_por?: string | null
          titulo: string
          ultimo_editor_id?: string | null
        }
        Update: {
          aprovada_em?: string | null
          aprovada_pelo_proprio_editor?: boolean | null
          aprovada_por_id?: string | null
          atualizada_em?: string
          baseada_em?: string | null
          criada_em?: string
          criada_por_id?: string | null
          id?: string
          nota_aprovacao?: string | null
          numero?: never
          situacao?: string
          substituida_em?: string | null
          substituida_por?: string | null
          titulo?: string
          ultimo_editor_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fiscal_regras_versoes_baseada_em_fkey"
            columns: ["baseada_em"]
            isOneToOne: false
            referencedRelation: "fiscal_regras_versoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fiscal_regras_versoes_substituida_por_fkey"
            columns: ["substituida_por"]
            isOneToOne: false
            referencedRelation: "fiscal_regras_versoes"
            referencedColumns: ["id"]
          },
        ]
      }
      fiscal_notas_valores: {
        Row: {
          chave: string
          valor_nf: number | null
        }
        ComputedFields: never
        Insert: {
          chave: string
          valor_nf?: number | null
        }
        Update: {
          chave?: string
          valor_nf?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "fiscal_notas_valores_chave_fkey"
            columns: ["chave"]
            isOneToOne: true
            referencedRelation: "fiscal_notas"
            referencedColumns: ["chave"]
          },
        ]
      }
      fiscal_inutilizacoes: {
        Row: {
          ano: string | null
          arquivo: string | null
          ate: number
          cnpj: string
          cstat: string | null
          de: number
          id: string
          importada_em: string
          importada_por_id: string | null
          modelo: string
          serie: number
        }
        ComputedFields: never
        Insert: {
          ano?: string | null
          arquivo?: string | null
          ate: number
          cnpj: string
          cstat?: string | null
          de: number
          id?: string
          importada_em?: string
          importada_por_id?: string | null
          modelo?: string
          serie: number
        }
        Update: {
          ano?: string | null
          arquivo?: string | null
          ate?: number
          cnpj?: string
          cstat?: string | null
          de?: number
          id?: string
          importada_em?: string
          importada_por_id?: string | null
          modelo?: string
          serie?: number
        }
        Relationships: []
      }
      fiscal_arquivos: {
        Row: {
          guardado_em: string
          ref: string
          tamanho: number
          tipo: string
          xml: string
        }
        ComputedFields: never
        Insert: {
          guardado_em?: string
          ref: string
          tamanho: number
          tipo: string
          xml: string
        }
        Update: {
          guardado_em?: string
          ref?: string
          tamanho?: number
          tipo?: string
          xml?: string
        }
        Relationships: []
      }
      fiscal_servicos: {
        Row: {
          arquivo: string | null
          cancelada: boolean
          cancelada_em: string | null
          chave: string
          codigo_servico: string | null
          competencia: string | null
          emissao_dia: string | null
          empresa: string
          guardada_em: string
          guardada_por_id: string | null
          iss_retido: boolean | null
          local_prestacao: string | null
          numero: number
          prestador_doc: string
          prestador_municipio: string | null
          prestador_nome: string
          regras: string[]
          simples: string | null
          so_pdf: boolean
        }
        ComputedFields: never
        Insert: {
          arquivo?: string | null
          cancelada?: boolean
          cancelada_em?: string | null
          chave: string
          codigo_servico?: string | null
          competencia?: string | null
          emissao_dia?: string | null
          empresa: string
          guardada_em?: string
          guardada_por_id?: string | null
          iss_retido?: boolean | null
          local_prestacao?: string | null
          numero: number
          prestador_doc: string
          prestador_municipio?: string | null
          prestador_nome: string
          regras?: string[]
          simples?: string | null
          so_pdf?: boolean
        }
        Update: {
          arquivo?: string | null
          cancelada?: boolean
          cancelada_em?: string | null
          chave?: string
          codigo_servico?: string | null
          competencia?: string | null
          emissao_dia?: string | null
          empresa?: string
          guardada_em?: string
          guardada_por_id?: string | null
          iss_retido?: boolean | null
          local_prestacao?: string | null
          numero?: number
          prestador_doc?: string
          prestador_municipio?: string | null
          prestador_nome?: string
          regras?: string[]
          simples?: string | null
          so_pdf?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "fiscal_servicos_empresa_fkey"
            columns: ["empresa"]
            isOneToOne: false
            referencedRelation: "fiscal_emitentes"
            referencedColumns: ["codigo"]
          },
        ]
      }
      fiscal_servicos_valores: {
        Row: {
          chave: string
          desconto: number | null
          descricao: string | null
          informacoes: string | null
          ret_inss: number | null
          ret_irrf: number | null
          ret_iss: number | null
          ret_sociais: number | null
          total_retencoes: number | null
          valor_liquido: number | null
          valor_servico: number | null
        }
        ComputedFields: never
        Insert: {
          chave: string
          desconto?: number | null
          descricao?: string | null
          informacoes?: string | null
          ret_inss?: number | null
          ret_irrf?: number | null
          ret_iss?: number | null
          ret_sociais?: number | null
          total_retencoes?: number | null
          valor_liquido?: number | null
          valor_servico?: number | null
        }
        Update: {
          chave?: string
          desconto?: number | null
          descricao?: string | null
          informacoes?: string | null
          ret_inss?: number | null
          ret_irrf?: number | null
          ret_iss?: number | null
          ret_sociais?: number | null
          total_retencoes?: number | null
          valor_liquido?: number | null
          valor_servico?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "fiscal_servicos_valores_chave_fkey"
            columns: ["chave"]
            isOneToOne: true
            referencedRelation: "fiscal_servicos"
            referencedColumns: ["chave"]
          },
        ]
      }
      fiscal_servicos_arquivos: {
        Row: {
          anexado_em: string
          anexado_por_id: string | null
          arquivo: string | null
          chave: string
          hash: string
          id: string
          nome: string | null
          tamanho: number | null
          tipo: string
          xml: string | null
        }
        ComputedFields: never
        Insert: {
          anexado_em?: string
          anexado_por_id?: string | null
          arquivo?: string | null
          chave: string
          hash: string
          id?: string
          nome?: string | null
          tamanho?: number | null
          tipo: string
          xml?: string | null
        }
        Update: {
          anexado_em?: string
          anexado_por_id?: string | null
          arquivo?: string | null
          chave?: string
          hash?: string
          id?: string
          nome?: string | null
          tamanho?: number | null
          tipo?: string
          xml?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fiscal_servicos_arquivos_chave_fkey"
            columns: ["chave"]
            isOneToOne: false
            referencedRelation: "fiscal_servicos"
            referencedColumns: ["chave"]
          },
        ]
      }
      fiscal_ctes: {
        Row: {
          alertas: number
          arquivo: string | null
          autorizada: boolean | null
          bloqueios: number
          cfop: string | null
          chave: string
          cstat: string | null
          destinatario_doc: string | null
          destinatario_nome: string | null
          destino: string | null
          emissao_dia: string | null
          emitente_cnpj: string
          emitente_nome: string | null
          emitente_uf: string | null
          empresa: string
          id: string
          importado_em: string
          importado_por_id: string | null
          modelo: string | null
          natureza: string | null
          nfe_chaves: string[]
          numero: number
          observacao: string | null
          origem: string | null
          pago_por_nos: boolean
          regras: string[]
          remetente_doc: string | null
          remetente_nome: string | null
          serie: number | null
          so_pdf: boolean
          tomador_doc: string | null
          tomador_nome: string | null
          tomador_papel: string | null
          tp_cte: string | null
        }
        ComputedFields: never
        Insert: {
          alertas?: number
          arquivo?: string | null
          autorizada?: boolean | null
          bloqueios?: number
          cfop?: string | null
          chave: string
          cstat?: string | null
          destinatario_doc?: string | null
          destinatario_nome?: string | null
          destino?: string | null
          emissao_dia?: string | null
          emitente_cnpj: string
          emitente_nome?: string | null
          emitente_uf?: string | null
          empresa: string
          id?: string
          importado_em?: string
          importado_por_id?: string | null
          modelo?: string | null
          natureza?: string | null
          nfe_chaves?: string[]
          numero: number
          observacao?: string | null
          origem?: string | null
          pago_por_nos?: boolean
          regras?: string[]
          remetente_doc?: string | null
          remetente_nome?: string | null
          serie?: number | null
          so_pdf?: boolean
          tomador_doc?: string | null
          tomador_nome?: string | null
          tomador_papel?: string | null
          tp_cte?: string | null
        }
        Update: {
          alertas?: number
          arquivo?: string | null
          autorizada?: boolean | null
          bloqueios?: number
          cfop?: string | null
          chave?: string
          cstat?: string | null
          destinatario_doc?: string | null
          destinatario_nome?: string | null
          destino?: string | null
          emissao_dia?: string | null
          emitente_cnpj?: string
          emitente_nome?: string | null
          emitente_uf?: string | null
          empresa?: string
          id?: string
          importado_em?: string
          importado_por_id?: string | null
          modelo?: string | null
          natureza?: string | null
          nfe_chaves?: string[]
          numero?: number
          observacao?: string | null
          origem?: string | null
          pago_por_nos?: boolean
          regras?: string[]
          remetente_doc?: string | null
          remetente_nome?: string | null
          serie?: number | null
          so_pdf?: boolean
          tomador_doc?: string | null
          tomador_nome?: string | null
          tomador_papel?: string | null
          tp_cte?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fiscal_ctes_empresa_fkey"
            columns: ["empresa"]
            isOneToOne: false
            referencedRelation: "fiscal_emitentes"
            referencedColumns: ["codigo"]
          },
        ]
      }
      fiscal_ctes_valores: {
        Row: {
          chave: string
          valor_carga: number | null
          valor_icms: number | null
          valor_prestacao: number | null
          valor_receber: number | null
        }
        ComputedFields: never
        Insert: {
          chave: string
          valor_carga?: number | null
          valor_icms?: number | null
          valor_prestacao?: number | null
          valor_receber?: number | null
        }
        Update: {
          chave?: string
          valor_carga?: number | null
          valor_icms?: number | null
          valor_prestacao?: number | null
          valor_receber?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "fiscal_ctes_valores_chave_fkey"
            columns: ["chave"]
            isOneToOne: true
            referencedRelation: "fiscal_ctes"
            referencedColumns: ["chave"]
          },
        ]
      }
      fiscal_ctes_eventos: {
        Row: {
          arquivo: string | null
          chave: string
          cstat: string | null
          data_dia: string | null
          id: string
          importado_em: string
          importado_por_id: string | null
          sequencia: number
          texto: string | null
          tp_evento: string
        }
        ComputedFields: never
        Insert: {
          arquivo?: string | null
          chave: string
          cstat?: string | null
          data_dia?: string | null
          id?: string
          importado_em?: string
          importado_por_id?: string | null
          sequencia?: number
          texto?: string | null
          tp_evento: string
        }
        Update: {
          arquivo?: string | null
          chave?: string
          cstat?: string | null
          data_dia?: string | null
          id?: string
          importado_em?: string
          importado_por_id?: string | null
          sequencia?: number
          texto?: string | null
          tp_evento?: string
        }
        Relationships: [
          {
            foreignKeyName: "fiscal_ctes_eventos_chave_fkey"
            columns: ["chave"]
            isOneToOne: false
            referencedRelation: "fiscal_ctes"
            referencedColumns: ["chave"]
          },
        ]
      }
      fiscal_entradas_pdfs: {
        Row: {
          anexado_em: string
          anexado_por_id: string | null
          arquivo: string
          chave: string
          empresa: string
          hash: string
          id: string
          nome: string
          tamanho: number | null
          tipo: string
        }
        ComputedFields: never
        Insert: {
          anexado_em?: string
          anexado_por_id?: string | null
          arquivo: string
          chave: string
          empresa: string
          hash: string
          id?: string
          nome: string
          tamanho?: number | null
          tipo: string
        }
        Update: {
          anexado_em?: string
          anexado_por_id?: string | null
          arquivo?: string
          chave?: string
          empresa?: string
          hash?: string
          id?: string
          nome?: string
          tamanho?: number | null
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "fiscal_entradas_pdfs_empresa_fkey"
            columns: ["empresa"]
            isOneToOne: false
            referencedRelation: "fiscal_emitentes"
            referencedColumns: ["codigo"]
          },
        ]
      }
      fiscal_entradas: {
        Row: {
          alertas: number
          arquivo: string | null
          autorizada: boolean | null
          bloqueios: number
          chave: string
          cstat: string | null
          destinatario_doc: string
          destinatario_nome: string | null
          emissao_dia: string | null
          emitente_cnpj: string
          emitente_ie: string | null
          emitente_nome: string | null
          emitente_uf: string | null
          empresa: string
          fin_nfe: string | null
          fornecedor_id: string | null
          fornecedor_ligado_em: string | null
          fornecedor_ligado_por_id: string | null
          id: string
          importada_em: string
          importada_por_id: string | null
          inf_adicional: string | null
          modelo: string | null
          natureza: string | null
          numero: number
          qtd_itens: number
          qtd_parcelas: number
          regras: string[]
          serie: number | null
          so_pdf: boolean
        }
        ComputedFields: never
        Insert: {
          alertas?: number
          arquivo?: string | null
          autorizada?: boolean | null
          bloqueios?: number
          chave: string
          cstat?: string | null
          destinatario_doc: string
          destinatario_nome?: string | null
          emissao_dia?: string | null
          emitente_cnpj: string
          emitente_ie?: string | null
          emitente_nome?: string | null
          emitente_uf?: string | null
          empresa: string
          fin_nfe?: string | null
          fornecedor_id?: string | null
          fornecedor_ligado_em?: string | null
          fornecedor_ligado_por_id?: string | null
          id?: string
          importada_em?: string
          importada_por_id?: string | null
          inf_adicional?: string | null
          modelo?: string | null
          natureza?: string | null
          numero: number
          qtd_itens?: number
          qtd_parcelas?: number
          regras?: string[]
          serie?: number | null
          so_pdf?: boolean
        }
        Update: {
          alertas?: number
          arquivo?: string | null
          autorizada?: boolean | null
          bloqueios?: number
          chave?: string
          cstat?: string | null
          destinatario_doc?: string
          destinatario_nome?: string | null
          emissao_dia?: string | null
          emitente_cnpj?: string
          emitente_ie?: string | null
          emitente_nome?: string | null
          emitente_uf?: string | null
          empresa?: string
          fin_nfe?: string | null
          fornecedor_id?: string | null
          fornecedor_ligado_em?: string | null
          fornecedor_ligado_por_id?: string | null
          id?: string
          importada_em?: string
          importada_por_id?: string | null
          inf_adicional?: string | null
          modelo?: string | null
          natureza?: string | null
          numero?: number
          qtd_itens?: number
          qtd_parcelas?: number
          regras?: string[]
          serie?: number | null
          so_pdf?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "fiscal_entradas_fornecedor_id_fkey"
            columns: ["fornecedor_id"]
            isOneToOne: false
            referencedRelation: "compras_fornecedores"
            referencedColumns: ["id"]
          },
        ]
      }
      fiscal_entradas_valores: {
        Row: {
          chave: string
          valor_desconto: number | null
          valor_frete: number | null
          valor_ipi: number | null
          valor_nf: number | null
          valor_outras: number | null
          valor_produtos: number | null
          valor_st: number | null
        }
        ComputedFields: never
        Insert: {
          chave: string
          valor_desconto?: number | null
          valor_frete?: number | null
          valor_ipi?: number | null
          valor_nf?: number | null
          valor_outras?: number | null
          valor_produtos?: number | null
          valor_st?: number | null
        }
        Update: {
          chave?: string
          valor_desconto?: number | null
          valor_frete?: number | null
          valor_ipi?: number | null
          valor_nf?: number | null
          valor_outras?: number | null
          valor_produtos?: number | null
          valor_st?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "fiscal_entradas_valores_chave_fkey"
            columns: ["chave"]
            isOneToOne: true
            referencedRelation: "fiscal_entradas"
            referencedColumns: ["chave"]
          },
        ]
      }
      fiscal_entradas_itens: {
        Row: {
          cest: string | null
          cfop: string | null
          chave: string
          codigo: string | null
          cst: string | null
          descricao: string | null
          ean: string | null
          n: number
          ncm: string | null
          origem: string | null
          quantidade: number | null
          unidade: string | null
          x_ped: string | null
        }
        ComputedFields: never
        Insert: {
          cest?: string | null
          cfop?: string | null
          chave: string
          codigo?: string | null
          cst?: string | null
          descricao?: string | null
          ean?: string | null
          n: number
          ncm?: string | null
          origem?: string | null
          quantidade?: number | null
          unidade?: string | null
          x_ped?: string | null
        }
        Update: {
          cest?: string | null
          cfop?: string | null
          chave?: string
          codigo?: string | null
          cst?: string | null
          descricao?: string | null
          ean?: string | null
          n?: number
          ncm?: string | null
          origem?: string | null
          quantidade?: number | null
          unidade?: string | null
          x_ped?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fiscal_entradas_itens_chave_fkey"
            columns: ["chave"]
            isOneToOne: false
            referencedRelation: "fiscal_entradas"
            referencedColumns: ["chave"]
          },
        ]
      }
      fiscal_entradas_itens_valores: {
        Row: {
          chave: string
          n: number
          valor_desconto: number | null
          valor_frete: number | null
          valor_ipi: number | null
          valor_outras: number | null
          valor_st: number | null
          valor_total: number | null
          valor_unitario: number | null
        }
        ComputedFields: never
        Insert: {
          chave: string
          n: number
          valor_desconto?: number | null
          valor_frete?: number | null
          valor_ipi?: number | null
          valor_outras?: number | null
          valor_st?: number | null
          valor_total?: number | null
          valor_unitario?: number | null
        }
        Update: {
          chave?: string
          n?: number
          valor_desconto?: number | null
          valor_frete?: number | null
          valor_ipi?: number | null
          valor_outras?: number | null
          valor_st?: number | null
          valor_total?: number | null
          valor_unitario?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "fiscal_entradas_itens_valores_chave_n_fkey"
            columns: ["chave", "n"]
            isOneToOne: true
            referencedRelation: "fiscal_entradas_itens"
            referencedColumns: ["chave", "n"]
          },
        ]
      }
      fiscal_entradas_parcelas: {
        Row: {
          chave: string
          n: number
          numero: string | null
          valor: number | null
          vencimento: string | null
        }
        ComputedFields: never
        Insert: {
          chave: string
          n: number
          numero?: string | null
          valor?: number | null
          vencimento?: string | null
        }
        Update: {
          chave?: string
          n?: number
          numero?: string | null
          valor?: number | null
          vencimento?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fiscal_entradas_parcelas_chave_fkey"
            columns: ["chave"]
            isOneToOne: false
            referencedRelation: "fiscal_entradas"
            referencedColumns: ["chave"]
          },
        ]
      }
      fiscal_entradas_arquivos: {
        Row: {
          guardado_em: string
          ref: string
          tamanho: number
          tipo: string
          xml: string
        }
        ComputedFields: never
        Insert: {
          guardado_em?: string
          ref: string
          tamanho: number
          tipo: string
          xml: string
        }
        Update: {
          guardado_em?: string
          ref?: string
          tamanho?: number
          tipo?: string
          xml?: string
        }
        Relationships: []
      }
      fiscal_entradas_eventos: {
        Row: {
          arquivo: string | null
          chave: string
          cstat: string | null
          data_dia: string | null
          id: string
          importado_em: string
          importado_por_id: string | null
          sequencia: number
          texto: string | null
          tp_evento: string
        }
        ComputedFields: never
        Insert: {
          arquivo?: string | null
          chave: string
          cstat?: string | null
          data_dia?: string | null
          id?: string
          importado_em?: string
          importado_por_id?: string | null
          sequencia?: number
          texto?: string | null
          tp_evento: string
        }
        Update: {
          arquivo?: string | null
          chave?: string
          cstat?: string | null
          data_dia?: string | null
          id?: string
          importado_em?: string
          importado_por_id?: string | null
          sequencia?: number
          texto?: string | null
          tp_evento?: string
        }
        Relationships: [
          {
            foreignKeyName: "fiscal_entradas_eventos_chave_fkey"
            columns: ["chave"]
            isOneToOne: false
            referencedRelation: "fiscal_entradas"
            referencedColumns: ["chave"]
          },
        ]
      }
      fiscal_entradas_veiculos: {
        Row: {
          chassi: string
          chave: string
        }
        ComputedFields: never
        Insert: {
          chassi: string
          chave: string
        }
        Update: {
          chassi?: string
          chave?: string
        }
        Relationships: [
          {
            foreignKeyName: "fiscal_entradas_veiculos_chave_fkey"
            columns: ["chave"]
            isOneToOne: false
            referencedRelation: "fiscal_entradas"
            referencedColumns: ["chave"]
          },
        ]
      }
      fiscal_entradas_tipos: {
        Row: {
          cfop_planilha: string | null
          chave: string
          confirmado_em: string
          confirmado_por_id: string | null
          detalhe: string | null
          itens: any
          origem: string
          tipo: string
        }
        ComputedFields: never
        Insert: {
          cfop_planilha?: string | null
          chave: string
          confirmado_em?: string
          confirmado_por_id?: string | null
          detalhe?: string | null
          itens?: any
          origem: string
          tipo: string
        }
        Update: {
          cfop_planilha?: string | null
          chave?: string
          confirmado_em?: string
          confirmado_por_id?: string | null
          detalhe?: string | null
          itens?: any
          origem?: string
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "fiscal_entradas_tipos_chave_fkey"
            columns: ["chave"]
            isOneToOne: true
            referencedRelation: "fiscal_entradas"
            referencedColumns: ["chave"]
          },
        ]
      }
      fiscal_produtos_fornecedor: {
        Row: {
          codigo: string
          descricao: string | null
          emitente_cnpj: string
          fator: number | null
          historico: any
          id: string
          item_id: string | null
          ligado_em: string
          ligado_por_id: string | null
          situacao: string
          unidade: string
        }
        ComputedFields: never
        Insert: {
          codigo: string
          descricao?: string | null
          emitente_cnpj: string
          fator?: number | null
          historico?: any
          id?: string
          item_id?: string | null
          ligado_em?: string
          ligado_por_id?: string | null
          situacao: string
          unidade?: string
        }
        Update: {
          codigo?: string
          descricao?: string | null
          emitente_cnpj?: string
          fator?: number | null
          historico?: any
          id?: string
          item_id?: string | null
          ligado_em?: string
          ligado_por_id?: string | null
          situacao?: string
          unidade?: string
        }
        Relationships: [
          {
            foreignKeyName: "fiscal_produtos_fornecedor_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "cadastro_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fiscal_produtos_fornecedor_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_estoque_disponivel"
            referencedColumns: ["item_id"]
          },
        ]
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
      op_remessas: {
        Row: {
          cancelada: boolean
          cancelada_em: string | null
          cancelada_por_nome: string | null
          cancelada_por_nome_pessoa_id: string | null
          criado_em: string
          criado_por: string | null
          criado_por_nome: string | null
          criado_por_nome_pessoa_id: string | null
          criado_por_pessoa_id: string | null
          data_envio: string | null
          destino_cep: string | null
          destino_cidade: string | null
          destino_uf: string | null
          faltando: any
          frete_id: string | null
          frete_responsavel: string | null
          frete_responsavel_pessoa_id: string | null
          id: string
          itens: any
          medida_altura: number | null
          medida_comprimento: number | null
          medida_largura: number | null
          motivo_cancelamento: string | null
          nf_numero: string | null
          numero: number
          observacoes: string | null
          opl_id: string
          peso_total: number | null
          rastreio: string | null
          unidades: number
          volumes: number | null
        }
        ComputedFields: never
        Insert: {
          cancelada?: boolean
          cancelada_em?: string | null
          cancelada_por_nome?: string | null
          cancelada_por_nome_pessoa_id?: string | null
          criado_em?: string
          criado_por?: string | null
          criado_por_nome?: string | null
          criado_por_nome_pessoa_id?: string | null
          criado_por_pessoa_id?: string | null
          data_envio?: string | null
          destino_cep?: string | null
          destino_cidade?: string | null
          destino_uf?: string | null
          faltando?: any
          frete_id?: string | null
          frete_responsavel?: string | null
          frete_responsavel_pessoa_id?: string | null
          id?: string
          itens?: any
          medida_altura?: number | null
          medida_comprimento?: number | null
          medida_largura?: number | null
          motivo_cancelamento?: string | null
          nf_numero?: string | null
          numero: number
          observacoes?: string | null
          opl_id: string
          peso_total?: number | null
          rastreio?: string | null
          unidades: number
          volumes?: number | null
        }
        Update: {
          cancelada?: boolean
          cancelada_em?: string | null
          cancelada_por_nome?: string | null
          cancelada_por_nome_pessoa_id?: string | null
          criado_em?: string
          criado_por?: string | null
          criado_por_nome?: string | null
          criado_por_nome_pessoa_id?: string | null
          criado_por_pessoa_id?: string | null
          data_envio?: string | null
          destino_cep?: string | null
          destino_cidade?: string | null
          destino_uf?: string | null
          faltando?: any
          frete_id?: string | null
          frete_responsavel?: string | null
          frete_responsavel_pessoa_id?: string | null
          id?: string
          itens?: any
          medida_altura?: number | null
          medida_comprimento?: number | null
          medida_largura?: number | null
          motivo_cancelamento?: string | null
          nf_numero?: string | null
          numero?: number
          observacoes?: string | null
          opl_id?: string
          peso_total?: number | null
          rastreio?: string | null
          unidades?: number
          volumes?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "op_remessas_frete_id_fkey"
            columns: ["frete_id"]
            isOneToOne: false
            referencedRelation: "pcp_fretes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "op_remessas_opl_id_fkey"
            columns: ["opl_id"]
            isOneToOne: false
            referencedRelation: "oples"
            referencedColumns: ["id"]
          },
        ]
      }
      clientes: {
        Row: {
          atualizado_em: string | null
          bairro: string | null
          cargo_contato: string | null
          cep: string | null
          cidade: string | null
          cidade_norm: string | null
          complemento: string | null
          criado_em: string | null
          documento: string | null
          documento_norm: string | null
          emails: any
          empresa: string | null
          empresa_id: string | null
          empresa_norm: string | null
          endereco: string | null
          estado: string | null
          foco_id: string | null
          id: string
          nome: string
          nome_contato: string | null
          nome_norm: string | null
          numero: string | null
          observacoes: string | null
          telefones: any
          tipo: string | null
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string | null
          bairro?: string | null
          cargo_contato?: string | null
          cep?: string | null
          cidade?: string | null
          cidade_norm?: string | null
          complemento?: string | null
          criado_em?: string | null
          documento?: string | null
          documento_norm?: string | null
          emails?: any
          empresa?: string | null
          empresa_id?: string | null
          empresa_norm?: string | null
          endereco?: string | null
          estado?: string | null
          foco_id?: string | null
          id?: string
          nome: string
          nome_contato?: string | null
          nome_norm?: string | null
          numero?: string | null
          observacoes?: string | null
          telefones?: any
          tipo?: string | null
        }
        Update: {
          atualizado_em?: string | null
          bairro?: string | null
          cargo_contato?: string | null
          cep?: string | null
          cidade?: string | null
          cidade_norm?: string | null
          complemento?: string | null
          criado_em?: string | null
          documento?: string | null
          documento_norm?: string | null
          emails?: any
          empresa?: string | null
          empresa_id?: string | null
          empresa_norm?: string | null
          endereco?: string | null
          estado?: string | null
          foco_id?: string | null
          id?: string
          nome?: string
          nome_contato?: string | null
          nome_norm?: string | null
          numero?: string | null
          observacoes?: string | null
          telefones?: any
          tipo?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "clientes_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
        ]
      }
      cadastro_itens: {
        Row: {
          ativo: boolean
          atualizado_em: string
          categoria: string | null
          categoria_estoque_id: string | null
          codigo: string | null
          codigo_norm: string | null
          compra_multiplo: number
          controla_estoque: boolean
          criado_em: string
          criado_por: string | null
          criado_por_pessoa_id: string | null
          custo_embalagem: number | null
          custo_fixo_pct: number
          custo_unit: number
          descricao: string | null
          difal_pct: number
          eh_conjunto_instalacao: boolean
          estoque_atual: number
          estoque_ideal: number | null
          estoque_inacabado: number
          estoque_minimo: number | null
          fornecedor: string | null
          id: string
          imposto_pct: number
          inacabado_ideal: number | null
          inacabado_minimo: number | null
          inclui_item_id: string | null
          ipi_pct: number
          local_estoque: string | null
          marca: string | null
          marca_norm: string | null
          markup_pct: number
          moeda: string
          ncm: string | null
          nome: string
          nome_norm: string | null
          origem_producao: string | null
          servico_acabamento: string | null
          servico_bruto: string | null
          setor_fabricante: string | null
          setor_separacao: string | null
          st_pct: number
          tem_inacabado: boolean
          tem_serial: boolean
          tipo_calculo: string | null
          unidade: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          atualizado_em?: string
          categoria?: string | null
          categoria_estoque_id?: string | null
          codigo?: string | null
          codigo_norm?: string | null
          compra_multiplo?: number
          controla_estoque?: boolean
          criado_em?: string
          criado_por?: string | null
          criado_por_pessoa_id?: string | null
          custo_embalagem?: number | null
          custo_fixo_pct?: number
          custo_unit?: number
          descricao?: string | null
          difal_pct?: number
          eh_conjunto_instalacao?: boolean
          estoque_atual?: number
          estoque_ideal?: number | null
          estoque_inacabado?: number
          estoque_minimo?: number | null
          fornecedor?: string | null
          id?: string
          imposto_pct?: number
          inacabado_ideal?: number | null
          inacabado_minimo?: number | null
          inclui_item_id?: string | null
          ipi_pct?: number
          local_estoque?: string | null
          marca?: string | null
          marca_norm?: string | null
          markup_pct?: number
          moeda?: string
          ncm?: string | null
          nome: string
          nome_norm?: string | null
          origem_producao?: string | null
          servico_acabamento?: string | null
          servico_bruto?: string | null
          setor_fabricante?: string | null
          setor_separacao?: string | null
          st_pct?: number
          tem_inacabado?: boolean
          tem_serial?: boolean
          tipo_calculo?: string | null
          unidade?: string
        }
        Update: {
          ativo?: boolean
          atualizado_em?: string
          categoria?: string | null
          categoria_estoque_id?: string | null
          codigo?: string | null
          codigo_norm?: string | null
          compra_multiplo?: number
          controla_estoque?: boolean
          criado_em?: string
          criado_por?: string | null
          criado_por_pessoa_id?: string | null
          custo_embalagem?: number | null
          custo_fixo_pct?: number
          custo_unit?: number
          descricao?: string | null
          difal_pct?: number
          eh_conjunto_instalacao?: boolean
          estoque_atual?: number
          estoque_ideal?: number | null
          estoque_inacabado?: number
          estoque_minimo?: number | null
          fornecedor?: string | null
          id?: string
          imposto_pct?: number
          inacabado_ideal?: number | null
          inacabado_minimo?: number | null
          inclui_item_id?: string | null
          ipi_pct?: number
          local_estoque?: string | null
          marca?: string | null
          marca_norm?: string | null
          markup_pct?: number
          moeda?: string
          ncm?: string | null
          nome?: string
          nome_norm?: string | null
          origem_producao?: string | null
          servico_acabamento?: string | null
          servico_bruto?: string | null
          setor_fabricante?: string | null
          setor_separacao?: string | null
          st_pct?: number
          tem_inacabado?: boolean
          tem_serial?: boolean
          tipo_calculo?: string | null
          unidade?: string
        }
        Relationships: [
          {
            foreignKeyName: "cadastro_itens_categoria_estoque_id_fkey"
            columns: ["categoria_estoque_id"]
            isOneToOne: false
            referencedRelation: "estoque_categorias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cadastro_itens_inclui_item_id_fkey"
            columns: ["inclui_item_id"]
            isOneToOne: false
            referencedRelation: "cadastro_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cadastro_itens_inclui_item_id_fkey"
            columns: ["inclui_item_id"]
            isOneToOne: false
            referencedRelation: "vw_estoque_disponivel"
            referencedColumns: ["item_id"]
          },
        ]
      }
      sac_ordens_servico: {
        Row: {
          acessorios: any
          acompanhamento_engenharia: boolean | null
          aprovado: boolean | null
          aprovador_nome: string | null
          aprovador_nome_pessoa_id: string | null
          arquivos_os: any
          assinatura_aprovacao_url: string | null
          assinatura_saida_url: string | null
          atendimento_externo: any
          atendimento_setor: string | null
          atualizado_em: string | null
          cancelada_em: string | null
          cancelada_por: string | null
          cancelada_por_pessoa_id: string | null
          chassi: string | null
          cliente_nome: string
          cliente_nome_norm: string | null
          cnpj_faturamento: string | null
          cobranca: string | null
          condicoes_pagamento: string | null
          cpf_cnpj: string | null
          cq_auditor: string | null
          cq_auditor_pessoa_id: string | null
          criado_por_email: string | null
          criado_por_nome: string | null
          criado_por_nome_pessoa_id: string | null
          crm_oportunidade_id: string | null
          data_abertura: string | null
          data_aprovacao: string | null
          data_chegada_veiculo: string | null
          data_conclusao_manutencao: string | null
          data_cq: string | null
          data_emissao_nf: string | null
          data_envio_fiscal: string | null
          data_envio_orcamento: string | null
          data_faturamento: string | null
          data_finalizacao_execucao: string | null
          data_finalizacao_orcamento: string | null
          data_inicio_diagnostico: string | null
          data_inicio_execucao_lab: string | null
          data_inicio_manutencao: string | null
          data_prevista_entrega: string | null
          data_prevista_pos_aprovacao: string | null
          data_provisionamento: string | null
          data_retirada_reprovacao: string | null
          data_saida: string | null
          defeito_reclamado: string | null
          demanda_id: string | null
          despesa_alimentacao: number | null
          despesa_deslocamento: number | null
          despesa_hospedagem: number | null
          email: string | null
          empresa: string | null
          empresa_orgao: string | null
          endereco: string | null
          endereco_faturamento: string | null
          equipamento_nome: string | null
          equipamento_nome_norm: string | null
          equipamentos_lista: any
          equipe_id: string | null
          equipe_nome: string | null
          fotos_entrada: any
          fotos_saida: any
          garantia_id: string | null
          horas_cobradas_cotacao: number | null
          id: string
          is_manutencao_veicular: boolean | null
          itens_cotacao: any
          itens_revisados: any
          kpi_execucao_horas: number | null
          kpi_orcamento_horas: number | null
          logs_acompanhamento_eng: any
          lote_descricao: string | null
          lote_id: string | null
          marca: string | null
          materiais_utilizados: any
          modelo: string | null
          modo_execucao: string | null
          motivo_cancelamento: string | null
          motivo_reprovacao: string | null
          nome_retirada_reprovacao: string | null
          nome_retirada_saida: string | null
          numero_nf: string | null
          numero_nf_servico: string | null
          numero_os: string
          numero_os_norm: string | null
          numero_pv: string | null
          numero_serie: string | null
          obs_reprovacao_cq: string | null
          observacoes: string | null
          observacoes_lab: string | null
          observacoes_manutencao: string | null
          periodo_provisionamento: string | null
          prazo_orcamento: string | null
          previsao_chegada_veiculo: string | null
          quantidade: number | null
          quem_executa: string | null
          razao_social_faturamento: string | null
          responsavel_fiscal: string | null
          responsavel_fiscal_pessoa_id: string | null
          responsavel_nome: string | null
          responsavel_nome_pessoa_id: string | null
          resultado_cq: string | null
          resumo_servicos: string | null
          revisao_pendente: boolean
          setor_execucao: string | null
          status: string | null
          status_desde: string | null
          tecnico_producao_2_id: string | null
          tecnico_producao_2_nome: string | null
          tecnico_producao_2_nome_pessoa_id: string | null
          tecnico_producao_id: string | null
          tecnico_responsavel: string | null
          tecnico_responsavel_pessoa_id: string | null
          telefone: string | null
          tempo_fiscal_horas: number | null
          tipo_avaliacao: string | null
          tipo_projeto: string | null
          tipo_servico: string
          total_despesas: number | null
          valor_mao_de_obra: number | null
          valor_orcamento: number | null
          valor_orcamento_revisado: number | null
          valor_total: number | null
          veiculo_modelo: string | null
          veiculo_modelo_norm: string | null
          viagem_id: string | null
        }
        ComputedFields: never
        Insert: {
          acessorios?: any
          acompanhamento_engenharia?: boolean | null
          aprovado?: boolean | null
          aprovador_nome?: string | null
          aprovador_nome_pessoa_id?: string | null
          arquivos_os?: any
          assinatura_aprovacao_url?: string | null
          assinatura_saida_url?: string | null
          atendimento_externo?: any
          atendimento_setor?: string | null
          atualizado_em?: string | null
          cancelada_em?: string | null
          cancelada_por?: string | null
          cancelada_por_pessoa_id?: string | null
          chassi?: string | null
          cliente_nome: string
          cliente_nome_norm?: string | null
          cnpj_faturamento?: string | null
          cobranca?: string | null
          condicoes_pagamento?: string | null
          cpf_cnpj?: string | null
          cq_auditor?: string | null
          cq_auditor_pessoa_id?: string | null
          criado_por_email?: string | null
          criado_por_nome?: string | null
          criado_por_nome_pessoa_id?: string | null
          crm_oportunidade_id?: string | null
          data_abertura?: string | null
          data_aprovacao?: string | null
          data_chegada_veiculo?: string | null
          data_conclusao_manutencao?: string | null
          data_cq?: string | null
          data_emissao_nf?: string | null
          data_envio_fiscal?: string | null
          data_envio_orcamento?: string | null
          data_faturamento?: string | null
          data_finalizacao_execucao?: string | null
          data_finalizacao_orcamento?: string | null
          data_inicio_diagnostico?: string | null
          data_inicio_execucao_lab?: string | null
          data_inicio_manutencao?: string | null
          data_prevista_entrega?: string | null
          data_prevista_pos_aprovacao?: string | null
          data_provisionamento?: string | null
          data_retirada_reprovacao?: string | null
          data_saida?: string | null
          defeito_reclamado?: string | null
          demanda_id?: string | null
          despesa_alimentacao?: number | null
          despesa_deslocamento?: number | null
          despesa_hospedagem?: number | null
          email?: string | null
          empresa?: string | null
          empresa_orgao?: string | null
          endereco?: string | null
          endereco_faturamento?: string | null
          equipamento_nome?: string | null
          equipamento_nome_norm?: string | null
          equipamentos_lista?: any
          equipe_id?: string | null
          equipe_nome?: string | null
          fotos_entrada?: any
          fotos_saida?: any
          garantia_id?: string | null
          horas_cobradas_cotacao?: number | null
          id?: string
          is_manutencao_veicular?: boolean | null
          itens_cotacao?: any
          itens_revisados?: any
          kpi_execucao_horas?: number | null
          kpi_orcamento_horas?: number | null
          logs_acompanhamento_eng?: any
          lote_descricao?: string | null
          lote_id?: string | null
          marca?: string | null
          materiais_utilizados?: any
          modelo?: string | null
          modo_execucao?: string | null
          motivo_cancelamento?: string | null
          motivo_reprovacao?: string | null
          nome_retirada_reprovacao?: string | null
          nome_retirada_saida?: string | null
          numero_nf?: string | null
          numero_nf_servico?: string | null
          numero_os: string
          numero_os_norm?: string | null
          numero_pv?: string | null
          numero_serie?: string | null
          obs_reprovacao_cq?: string | null
          observacoes?: string | null
          observacoes_lab?: string | null
          observacoes_manutencao?: string | null
          periodo_provisionamento?: string | null
          prazo_orcamento?: string | null
          previsao_chegada_veiculo?: string | null
          quantidade?: number | null
          quem_executa?: string | null
          razao_social_faturamento?: string | null
          responsavel_fiscal?: string | null
          responsavel_fiscal_pessoa_id?: string | null
          responsavel_nome?: string | null
          responsavel_nome_pessoa_id?: string | null
          resultado_cq?: string | null
          resumo_servicos?: string | null
          revisao_pendente?: boolean
          setor_execucao?: string | null
          status?: string | null
          status_desde?: string | null
          tecnico_producao_2_id?: string | null
          tecnico_producao_2_nome?: string | null
          tecnico_producao_2_nome_pessoa_id?: string | null
          tecnico_producao_id?: string | null
          tecnico_responsavel?: string | null
          tecnico_responsavel_pessoa_id?: string | null
          telefone?: string | null
          tempo_fiscal_horas?: number | null
          tipo_avaliacao?: string | null
          tipo_projeto?: string | null
          tipo_servico: string
          total_despesas?: number | null
          valor_mao_de_obra?: number | null
          valor_orcamento?: number | null
          valor_orcamento_revisado?: number | null
          valor_total?: number | null
          veiculo_modelo?: string | null
          veiculo_modelo_norm?: string | null
          viagem_id?: string | null
        }
        Update: {
          acessorios?: any
          acompanhamento_engenharia?: boolean | null
          aprovado?: boolean | null
          aprovador_nome?: string | null
          aprovador_nome_pessoa_id?: string | null
          arquivos_os?: any
          assinatura_aprovacao_url?: string | null
          assinatura_saida_url?: string | null
          atendimento_externo?: any
          atendimento_setor?: string | null
          atualizado_em?: string | null
          cancelada_em?: string | null
          cancelada_por?: string | null
          cancelada_por_pessoa_id?: string | null
          chassi?: string | null
          cliente_nome?: string
          cliente_nome_norm?: string | null
          cnpj_faturamento?: string | null
          cobranca?: string | null
          condicoes_pagamento?: string | null
          cpf_cnpj?: string | null
          cq_auditor?: string | null
          cq_auditor_pessoa_id?: string | null
          criado_por_email?: string | null
          criado_por_nome?: string | null
          criado_por_nome_pessoa_id?: string | null
          crm_oportunidade_id?: string | null
          data_abertura?: string | null
          data_aprovacao?: string | null
          data_chegada_veiculo?: string | null
          data_conclusao_manutencao?: string | null
          data_cq?: string | null
          data_emissao_nf?: string | null
          data_envio_fiscal?: string | null
          data_envio_orcamento?: string | null
          data_faturamento?: string | null
          data_finalizacao_execucao?: string | null
          data_finalizacao_orcamento?: string | null
          data_inicio_diagnostico?: string | null
          data_inicio_execucao_lab?: string | null
          data_inicio_manutencao?: string | null
          data_prevista_entrega?: string | null
          data_prevista_pos_aprovacao?: string | null
          data_provisionamento?: string | null
          data_retirada_reprovacao?: string | null
          data_saida?: string | null
          defeito_reclamado?: string | null
          demanda_id?: string | null
          despesa_alimentacao?: number | null
          despesa_deslocamento?: number | null
          despesa_hospedagem?: number | null
          email?: string | null
          empresa?: string | null
          empresa_orgao?: string | null
          endereco?: string | null
          endereco_faturamento?: string | null
          equipamento_nome?: string | null
          equipamento_nome_norm?: string | null
          equipamentos_lista?: any
          equipe_id?: string | null
          equipe_nome?: string | null
          fotos_entrada?: any
          fotos_saida?: any
          garantia_id?: string | null
          horas_cobradas_cotacao?: number | null
          id?: string
          is_manutencao_veicular?: boolean | null
          itens_cotacao?: any
          itens_revisados?: any
          kpi_execucao_horas?: number | null
          kpi_orcamento_horas?: number | null
          logs_acompanhamento_eng?: any
          lote_descricao?: string | null
          lote_id?: string | null
          marca?: string | null
          materiais_utilizados?: any
          modelo?: string | null
          modo_execucao?: string | null
          motivo_cancelamento?: string | null
          motivo_reprovacao?: string | null
          nome_retirada_reprovacao?: string | null
          nome_retirada_saida?: string | null
          numero_nf?: string | null
          numero_nf_servico?: string | null
          numero_os?: string
          numero_os_norm?: string | null
          numero_pv?: string | null
          numero_serie?: string | null
          obs_reprovacao_cq?: string | null
          observacoes?: string | null
          observacoes_lab?: string | null
          observacoes_manutencao?: string | null
          periodo_provisionamento?: string | null
          prazo_orcamento?: string | null
          previsao_chegada_veiculo?: string | null
          quantidade?: number | null
          quem_executa?: string | null
          razao_social_faturamento?: string | null
          responsavel_fiscal?: string | null
          responsavel_fiscal_pessoa_id?: string | null
          responsavel_nome?: string | null
          responsavel_nome_pessoa_id?: string | null
          resultado_cq?: string | null
          resumo_servicos?: string | null
          revisao_pendente?: boolean
          setor_execucao?: string | null
          status?: string | null
          status_desde?: string | null
          tecnico_producao_2_id?: string | null
          tecnico_producao_2_nome?: string | null
          tecnico_producao_2_nome_pessoa_id?: string | null
          tecnico_producao_id?: string | null
          tecnico_responsavel?: string | null
          tecnico_responsavel_pessoa_id?: string | null
          telefone?: string | null
          tempo_fiscal_horas?: number | null
          tipo_avaliacao?: string | null
          tipo_projeto?: string | null
          tipo_servico?: string
          total_despesas?: number | null
          valor_mao_de_obra?: number | null
          valor_orcamento?: number | null
          valor_orcamento_revisado?: number | null
          valor_total?: number | null
          veiculo_modelo?: string | null
          veiculo_modelo_norm?: string | null
          viagem_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sac_ordens_servico_equipe_id_fkey"
            columns: ["equipe_id"]
            isOneToOne: false
            referencedRelation: "producao_equipes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sac_ordens_servico_garantia_id_fkey"
            columns: ["garantia_id"]
            isOneToOne: false
            referencedRelation: "garantia_atendimentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sac_ordens_servico_tecnico_producao_2_id_fkey"
            columns: ["tecnico_producao_2_id"]
            isOneToOne: false
            referencedRelation: "rh_comissoes"
            referencedColumns: ["operador_id"]
          },
          {
            foreignKeyName: "sac_ordens_servico_tecnico_producao_2_id_fkey"
            columns: ["tecnico_producao_2_id"]
            isOneToOne: false
            referencedRelation: "rh_funcionarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sac_ordens_servico_tecnico_producao_2_id_fkey"
            columns: ["tecnico_producao_2_id"]
            isOneToOne: false
            referencedRelation: "rh_funcionarios_basico"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sac_ordens_servico_tecnico_producao_id_fkey"
            columns: ["tecnico_producao_id"]
            isOneToOne: false
            referencedRelation: "rh_comissoes"
            referencedColumns: ["operador_id"]
          },
          {
            foreignKeyName: "sac_ordens_servico_tecnico_producao_id_fkey"
            columns: ["tecnico_producao_id"]
            isOneToOne: false
            referencedRelation: "rh_funcionarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sac_ordens_servico_tecnico_producao_id_fkey"
            columns: ["tecnico_producao_id"]
            isOneToOne: false
            referencedRelation: "rh_funcionarios_basico"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sac_ordens_servico_viagem_id_fkey"
            columns: ["viagem_id"]
            isOneToOne: false
            referencedRelation: "viagens"
            referencedColumns: ["id"]
          },
        ]
      }
      logs_movimentacao_opl: {
        Row: {
          criado_em: string | null
          data_hora: string | null
          detalhes: any
          evento: string
          id: string
          numero_opl: string
          observacoes: string | null
          opl_id: string
          setor: string
          status_anterior: string | null
          status_novo: string | null
          tempo_decorrido_horas: number | null
          usuario_email: string | null
          usuario_nome: string
          usuario_nome_pessoa_id: string | null
          usuario_setor: string | null
        }
        ComputedFields: never
        Insert: {
          criado_em?: string | null
          data_hora?: string | null
          detalhes?: any
          evento: string
          id?: string
          numero_opl: string
          observacoes?: string | null
          opl_id: string
          setor: string
          status_anterior?: string | null
          status_novo?: string | null
          tempo_decorrido_horas?: number | null
          usuario_email?: string | null
          usuario_nome: string
          usuario_nome_pessoa_id?: string | null
          usuario_setor?: string | null
        }
        Update: {
          criado_em?: string | null
          data_hora?: string | null
          detalhes?: any
          evento?: string
          id?: string
          numero_opl?: string
          observacoes?: string | null
          opl_id?: string
          setor?: string
          status_anterior?: string | null
          status_novo?: string | null
          tempo_decorrido_horas?: number | null
          usuario_email?: string | null
          usuario_nome?: string
          usuario_nome_pessoa_id?: string | null
          usuario_setor?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "logs_movimentacao_opl_fk"
            columns: ["opl_id"]
            isOneToOne: false
            referencedRelation: "oples"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "logs_movimentacao_opl_opl_id_fkey"
            columns: ["opl_id"]
            isOneToOne: false
            referencedRelation: "oples"
            referencedColumns: ["id"]
          },
        ]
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
      sac_categorias: {
        Row: {
          ativo: boolean | null
          criado_em: string | null
          id: string
          nome: string
          tem_despesas: boolean | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean | null
          criado_em?: string | null
          id?: string
          nome: string
          tem_despesas?: boolean | null
        }
        Update: {
          ativo?: boolean | null
          criado_em?: string | null
          id?: string
          nome?: string
          tem_despesas?: boolean | null
        }
        Relationships: []
      }
      emissor_empresas: {
        Row: {
          ambiente: string
          atualizado_em: string
          atualizado_por_id: string | null
          certificado_valido_ate: string | null
          ciencia_automatica: boolean
          emissao_teste: boolean
          empresa: string
          receber: boolean
          receber_cte: boolean
          receber_nfse: boolean
          rodando_desde: string | null
          ultima_leitura_em: string | null
          ultima_leitura_erro: string | null
          ultima_leitura_ok: boolean | null
          ultima_leitura_resumo: string | null
          versao_cte: number
          versao_lida: number
          versao_nfse: number
        }
        ComputedFields: never
        Insert: {
          ambiente?: string
          atualizado_em?: string
          atualizado_por_id?: string | null
          certificado_valido_ate?: string | null
          ciencia_automatica?: boolean
          emissao_teste?: boolean
          empresa: string
          receber?: boolean
          receber_cte?: boolean
          receber_nfse?: boolean
          rodando_desde?: string | null
          ultima_leitura_em?: string | null
          ultima_leitura_erro?: string | null
          ultima_leitura_ok?: boolean | null
          ultima_leitura_resumo?: string | null
          versao_cte?: number
          versao_lida?: number
          versao_nfse?: number
        }
        Update: {
          ambiente?: string
          atualizado_em?: string
          atualizado_por_id?: string | null
          certificado_valido_ate?: string | null
          ciencia_automatica?: boolean
          emissao_teste?: boolean
          empresa?: string
          receber?: boolean
          receber_cte?: boolean
          receber_nfse?: boolean
          rodando_desde?: string | null
          ultima_leitura_em?: string | null
          ultima_leitura_erro?: string | null
          ultima_leitura_ok?: boolean | null
          ultima_leitura_resumo?: string | null
          versao_cte?: number
          versao_lida?: number
          versao_nfse?: number
        }
        Relationships: [
          {
            foreignKeyName: "emissor_empresas_empresa_fkey"
            columns: ["empresa"]
            isOneToOne: true
            referencedRelation: "fiscal_emitentes"
            referencedColumns: ["codigo"]
          },
        ]
      }
      emissor_documentos: {
        Row: {
          ambiente: string
          atualizada_em: string
          bruto: any
          cancelada_em: string | null
          cancelamento_motivo: string | null
          carta_correcao_em: string | null
          chave: string
          ciencia_definitiva: boolean
          ciencia_em: string | null
          ciencia_erro: string | null
          ciencia_tentativas: number
          data_emissao: string | null
          emitente_documento: string | null
          emitente_nome: string | null
          empresa: string
          estado: string
          id: string
          manifestacao: string
          motivo_estado: string | null
          recebida_em: string
          situacao: string | null
          tipo: string
          trazida_em: string | null
          trazida_por_id: string | null
          versao: number
          xml_em: string | null
          xml_erro: string | null
          xml_tentativas: number
        }
        ComputedFields: never
        Insert: {
          ambiente: string
          atualizada_em?: string
          bruto?: any
          cancelada_em?: string | null
          cancelamento_motivo?: string | null
          carta_correcao_em?: string | null
          chave: string
          ciencia_definitiva?: boolean
          ciencia_em?: string | null
          ciencia_erro?: string | null
          ciencia_tentativas?: number
          data_emissao?: string | null
          emitente_documento?: string | null
          emitente_nome?: string | null
          empresa: string
          estado?: string
          id?: string
          manifestacao?: string
          motivo_estado?: string | null
          recebida_em?: string
          situacao?: string | null
          tipo?: string
          trazida_em?: string | null
          trazida_por_id?: string | null
          versao: number
          xml_em?: string | null
          xml_erro?: string | null
          xml_tentativas?: number
        }
        Update: {
          ambiente?: string
          atualizada_em?: string
          bruto?: any
          cancelada_em?: string | null
          cancelamento_motivo?: string | null
          carta_correcao_em?: string | null
          chave?: string
          ciencia_definitiva?: boolean
          ciencia_em?: string | null
          ciencia_erro?: string | null
          ciencia_tentativas?: number
          data_emissao?: string | null
          emitente_documento?: string | null
          emitente_nome?: string | null
          empresa?: string
          estado?: string
          id?: string
          manifestacao?: string
          motivo_estado?: string | null
          recebida_em?: string
          situacao?: string | null
          tipo?: string
          trazida_em?: string | null
          trazida_por_id?: string | null
          versao?: number
          xml_em?: string | null
          xml_erro?: string | null
          xml_tentativas?: number
        }
        Relationships: [
          {
            foreignKeyName: "emissor_documentos_empresa_fkey"
            columns: ["empresa"]
            isOneToOne: false
            referencedRelation: "fiscal_emitentes"
            referencedColumns: ["codigo"]
          },
        ]
      }
      emissor_documentos_xml: {
        Row: {
          documento_id: string
          guardado_em: string
          tamanho: number
          xml: string
        }
        ComputedFields: never
        Insert: {
          documento_id: string
          guardado_em?: string
          tamanho: number
          xml: string
        }
        Update: {
          documento_id?: string
          guardado_em?: string
          tamanho?: number
          xml?: string
        }
        Relationships: [
          {
            foreignKeyName: "emissor_documentos_xml_documento_id_fkey"
            columns: ["documento_id"]
            isOneToOne: true
            referencedRelation: "emissor_documentos"
            referencedColumns: ["id"]
          },
        ]
      }
      emissor_rodadas: {
        Row: {
          ambiente: string
          chamadas: number | null
          em: string
          empresa: string
          erro: string | null
          id: number
          ok: boolean
          resumo: string | null
          versao: number | null
        }
        ComputedFields: never
        Insert: {
          ambiente: string
          chamadas?: number | null
          em?: string
          empresa: string
          erro?: string | null
          id?: never
          ok: boolean
          resumo?: string | null
          versao?: number | null
        }
        Update: {
          ambiente?: string
          chamadas?: number | null
          em?: string
          empresa?: string
          erro?: string | null
          id?: never
          ok?: boolean
          resumo?: string | null
          versao?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "emissor_rodadas_empresa_fkey"
            columns: ["empresa"]
            isOneToOne: false
            referencedRelation: "fiscal_emitentes"
            referencedColumns: ["codigo"]
          },
        ]
      }
      fiscal_emissoes: {
        Row: {
          ambiente: string
          atualizada_em: string
          chave: string | null
          codigo_status: string | null
          concluida_em: string | null
          consultando_desde: string | null
          danfe_caminho: string | null
          descricao: string | null
          empresa: string
          enviada_em: string | null
          enviando_desde: string | null
          id: string
          mensagem: string | null
          numero: string | null
          origem: string
          pedida_em: string
          pedida_por_id: string | null
          protocolo: string | null
          ref: string
          serie: string | null
          situacao: string
          tentativas_consulta: number
          tentativas_envio: number
          tipo: string
          xml_caminho: string | null
        }
        ComputedFields: never
        Insert: {
          ambiente?: string
          atualizada_em?: string
          chave?: string | null
          codigo_status?: string | null
          concluida_em?: string | null
          consultando_desde?: string | null
          danfe_caminho?: string | null
          descricao?: string | null
          empresa: string
          enviada_em?: string | null
          enviando_desde?: string | null
          id?: string
          mensagem?: string | null
          numero?: string | null
          origem?: string
          pedida_em?: string
          pedida_por_id?: string | null
          protocolo?: string | null
          ref: string
          serie?: string | null
          situacao?: string
          tentativas_consulta?: number
          tentativas_envio?: number
          tipo?: string
          xml_caminho?: string | null
        }
        Update: {
          ambiente?: string
          atualizada_em?: string
          chave?: string | null
          codigo_status?: string | null
          concluida_em?: string | null
          consultando_desde?: string | null
          danfe_caminho?: string | null
          descricao?: string | null
          empresa?: string
          enviada_em?: string | null
          enviando_desde?: string | null
          id?: string
          mensagem?: string | null
          numero?: string | null
          origem?: string
          pedida_em?: string
          pedida_por_id?: string | null
          protocolo?: string | null
          ref?: string
          serie?: string | null
          situacao?: string
          tentativas_consulta?: number
          tentativas_envio?: number
          tipo?: string
          xml_caminho?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fiscal_emissoes_empresa_fkey"
            columns: ["empresa"]
            isOneToOne: false
            referencedRelation: "fiscal_emitentes"
            referencedColumns: ["codigo"]
          },
        ]
      }
      fiscal_emissoes_valores: {
        Row: {
          emissao_id: string
          payload: any
          resposta: any
        }
        ComputedFields: never
        Insert: {
          emissao_id: string
          payload: any
          resposta?: any
        }
        Update: {
          emissao_id?: string
          payload?: any
          resposta?: any
        }
        Relationships: [
          {
            foreignKeyName: "fiscal_emissoes_valores_emissao_id_fkey"
            columns: ["emissao_id"]
            isOneToOne: true
            referencedRelation: "fiscal_emissoes"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      fiscal_veiculo_cancelar: {
        Args: { p_id: string; p_motivo: string }
        Returns: Json
      }
      fiscal_cte_fretes_ler: { Args: Record<PropertyKey, never>; Returns: Json }
      fiscal_cte_frete_gravar: { Args: { p: Json }; Returns: Json }
      fiscal_veiculo_registrar: { Args: { p: Json }; Returns: Json }
      fiscal_veiculos_ler: { Args: { p_op_id?: string }; Returns: Json }
      fiscal_guardar: {
        Args: { p_eventos?: Json; p_inutilizacoes?: Json; p_notas?: Json }
        Returns: any
      }
      fiscal_entrada_guardar: {
        Args: { p_eventos?: Json; p_notas?: Json }
        Returns: any
      }
      fiscal_servico_guardar: {
        Args: { p_eventos?: Json; p_notas?: Json }
        Returns: any
      }
      fiscal_servico_pdf_anexar: { Args: { p: Json }; Returns: any }
      fiscal_cte_guardar: {
        Args: { p_ctes?: Json; p_eventos?: Json }
        Returns: any
      }
      fiscal_entrada_pdf_anexar: { Args: { p: Json }; Returns: any }
      fiscal_entrada_so_pdf: { Args: { p: Json }; Returns: any }
      empresa_codigo: { Args: { p_texto: string }; Returns: string }
      empresa_do_cnpj: { Args: { p_cnpj: string }; Returns: string }
      empresas_do_texto: { Args: { p_texto: string }; Returns: string[] }
      fiscal_entrada_fornecedor_ligar: {
        Args: { p_cnpj: string; p_fornecedor_id?: string; p_novo?: Json }
        Returns: any
      }
      fiscal_entrada_fornecedor_desligar: {
        Args: { p_cnpj: string }
        Returns: any
      }
      fiscal_regras_aprovar: {
        Args: { p_nota: string; p_versao: string }
        Returns: any
      }
      fiscal_regras_descartar: {
        Args: { p_versao: string }
        Returns: undefined
      }
      fiscal_regras_nova_versao: {
        Args: { p_base?: string; p_titulo?: string }
        Returns: string
      }
      fiscal_entrada_classificar: { Args: { p_linhas: Json }; Returns: any }
      fiscal_entradas_cfops: { Args: Record<PropertyKey, never>; Returns: any }
      fiscal_produtos_das_notas: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      fiscal_produto_ligar: { Args: { p: Json }; Returns: Json }
      fiscal_custo_das_entradas: {
        Args: { p_item_ids: string[]; p_por_item?: number }
        Returns: any
      }
      fiscal_custo_aplicar: { Args: { p: Json }; Returns: any }
      fiscal_custo_aplicacoes_do_item: {
        Args: { p_item_id: string; p_limite?: number }
        Returns: any
      }
      fiscal_item_em_ops_com_nota: {
        Args: { p_item_id: string }
        Returns: number
      }
      emissor_empresa_gravar: { Args: { p: Json }; Returns: Json }
      emissor_marcar_trazidas: { Args: { p_chaves: string[] }; Returns: number }
      emissor_pode_rodar: { Args: Record<PropertyKey, never>; Returns: boolean }
      emissor_reabrir: { Args: { p_empresa: string }; Returns: number }
      fiscal_emissao_pode_emitir: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      fiscal_emissao_pedir: { Args: { p: Json }; Returns: Json }
      fiscal_emissao_encerrar: {
        Args: { p_id: string; p_motivo: string }
        Returns: Json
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
