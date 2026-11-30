// GERADO por ferramentas/tipagem/gerar_tipos_banco.cjs — NÃO editar à mão. Fatia "sac" do esquema do banco (só nomes e tipos de coluna).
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
      chamados_suporte: {
        Row: {
          atendido_por: string | null
          atendido_por_pessoa_id: string | null
          atualizado_em: string | null
          chassi: string | null
          contato_telefone: string | null
          created_at: string | null
          descricao_defeito: string | null
          id: string
          modelo: string | null
          nome_solicitante: string | null
          notas_atendimento: string | null
          orgao_cliente: string | null
          placa: string | null
          status: string | null
          veiculo_id: string | null
        }
        Insert: {
          atendido_por?: string | null
          atendido_por_pessoa_id?: string | null
          atualizado_em?: string | null
          chassi?: string | null
          contato_telefone?: string | null
          created_at?: string | null
          descricao_defeito?: string | null
          id?: string
          modelo?: string | null
          nome_solicitante?: string | null
          notas_atendimento?: string | null
          orgao_cliente?: string | null
          placa?: string | null
          status?: string | null
          veiculo_id?: string | null
        }
        Update: {
          atendido_por?: string | null
          atendido_por_pessoa_id?: string | null
          atualizado_em?: string | null
          chassi?: string | null
          contato_telefone?: string | null
          created_at?: string | null
          descricao_defeito?: string | null
          id?: string
          modelo?: string | null
          nome_solicitante?: string | null
          notas_atendimento?: string | null
          orgao_cliente?: string | null
          placa?: string | null
          status?: string | null
          veiculo_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "chamados_suporte_veiculo_id_fkey"
            columns: ["veiculo_id"]
            isOneToOne: false
            referencedRelation: "veiculos_nfc"
            referencedColumns: ["id"]
          },
        ]
      }
      demandas_setoriais: {
        Row: {
          anexos: Json | null
          centro_custo: string | null
          centro_custo_id: string | null
          chassi: string | null
          criado_por: string | null
          criado_por_nome: string | null
          criado_por_nome_pessoa_id: string | null
          criado_por_pessoa_id: string | null
          data_abertura: string | null
          data_conclusao: string | null
          data_inicio: string | null
          data_pausa: string | null
          data_prevista_recebimento: string | null
          descricao: string
          estoque_creditado_em: string | null
          estoque_creditado_por: string | null
          estoque_creditado_por_pessoa_id: string | null
          id: string
          item_id: string | null
          logs_demanda: Json | null
          numero_demanda: string | null
          numero_opl: string | null
          observacoes_execucao: string | null
          opl: string | null
          opl_id: string | null
          pausado: boolean | null
          prioridade: string | null
          quantidade: number | null
          quantidade_produzida: number | null
          responsavel_nome: string | null
          responsavel_nome_pessoa_id: string | null
          sac_fase: string | null
          sac_os_id: string | null
          segundos_pausados: number | null
          setor_destino: string
          setor_origem: string | null
          status: string | null
          tempo_execucao_horas: number | null
          tempo_pausado_horas: number | null
          tipo_solicitacao: string | null
          unidade: string | null
          updated_at: string | null
          valor_compra: number | null
        }
        Insert: {
          anexos?: Json | null
          centro_custo?: string | null
          centro_custo_id?: string | null
          chassi?: string | null
          criado_por?: string | null
          criado_por_nome?: string | null
          criado_por_nome_pessoa_id?: string | null
          criado_por_pessoa_id?: string | null
          data_abertura?: string | null
          data_conclusao?: string | null
          data_inicio?: string | null
          data_pausa?: string | null
          data_prevista_recebimento?: string | null
          descricao: string
          estoque_creditado_em?: string | null
          estoque_creditado_por?: string | null
          estoque_creditado_por_pessoa_id?: string | null
          id?: string
          item_id?: string | null
          logs_demanda?: Json | null
          numero_demanda?: string | null
          numero_opl?: string | null
          observacoes_execucao?: string | null
          opl?: string | null
          opl_id?: string | null
          pausado?: boolean | null
          prioridade?: string | null
          quantidade?: number | null
          quantidade_produzida?: number | null
          responsavel_nome?: string | null
          responsavel_nome_pessoa_id?: string | null
          sac_fase?: string | null
          sac_os_id?: string | null
          segundos_pausados?: number | null
          setor_destino: string
          setor_origem?: string | null
          status?: string | null
          tempo_execucao_horas?: number | null
          tempo_pausado_horas?: number | null
          tipo_solicitacao?: string | null
          unidade?: string | null
          updated_at?: string | null
          valor_compra?: number | null
        }
        Update: {
          anexos?: Json | null
          centro_custo?: string | null
          centro_custo_id?: string | null
          chassi?: string | null
          criado_por?: string | null
          criado_por_nome?: string | null
          criado_por_nome_pessoa_id?: string | null
          criado_por_pessoa_id?: string | null
          data_abertura?: string | null
          data_conclusao?: string | null
          data_inicio?: string | null
          data_pausa?: string | null
          data_prevista_recebimento?: string | null
          descricao?: string
          estoque_creditado_em?: string | null
          estoque_creditado_por?: string | null
          estoque_creditado_por_pessoa_id?: string | null
          id?: string
          item_id?: string | null
          logs_demanda?: Json | null
          numero_demanda?: string | null
          numero_opl?: string | null
          observacoes_execucao?: string | null
          opl?: string | null
          opl_id?: string | null
          pausado?: boolean | null
          prioridade?: string | null
          quantidade?: number | null
          quantidade_produzida?: number | null
          responsavel_nome?: string | null
          responsavel_nome_pessoa_id?: string | null
          sac_fase?: string | null
          sac_os_id?: string | null
          segundos_pausados?: number | null
          setor_destino?: string
          setor_origem?: string | null
          status?: string | null
          tempo_execucao_horas?: number | null
          tempo_pausado_horas?: number | null
          tipo_solicitacao?: string | null
          unidade?: string | null
          updated_at?: string | null
          valor_compra?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "demandas_setoriais_centro_custo_id_fkey"
            columns: ["centro_custo_id"]
            isOneToOne: false
            referencedRelation: "centros_custo"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "demandas_setoriais_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "cadastro_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "demandas_setoriais_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_estoque_disponivel"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "demandas_setoriais_opl_id_fkey"
            columns: ["opl_id"]
            isOneToOne: false
            referencedRelation: "oples"
            referencedColumns: ["id"]
          },
        ]
      }
      garantia_atendimentos: {
        Row: {
          aberto_por_email: string
          aberto_por_nome: string
          aberto_por_nome_pessoa_id: string | null
          alinhamentos: Json
          ano: number
          apontamentos: Json
          atualizado_em: string
          autorizacoes: Json
          avaliacao: Json | null
          chassi: string | null
          cliente_contato: string
          cliente_nome: string
          copiados: Json
          criado_em: string
          custos: Json
          data_ocorrencia: string
          descricao_falha: string
          encerramento: Json | null
          etapa: string
          execucao: Json | null
          fornecedor: Json | null
          historico: Json
          id: string
          motivo_cancelamento: string | null
          numero: string
          opl_id: string | null
          origem_ref: string
          origem_tipo: string
          os_id: string | null
          pecas: Json
          pedidos_compra: Json
          placa: string | null
          responsavel: Json
          seq: number
          situacao: string
          veiculo_id: string | null
          veiculo_nome: string
        }
        Insert: {
          aberto_por_email: string
          aberto_por_nome: string
          aberto_por_nome_pessoa_id?: string | null
          alinhamentos?: Json
          ano: number
          apontamentos?: Json
          atualizado_em?: string
          autorizacoes?: Json
          avaliacao?: Json | null
          chassi?: string | null
          cliente_contato: string
          cliente_nome: string
          copiados: Json
          criado_em?: string
          custos?: Json
          data_ocorrencia: string
          descricao_falha: string
          encerramento?: Json | null
          etapa?: string
          execucao?: Json | null
          fornecedor?: Json | null
          historico?: Json
          id?: string
          motivo_cancelamento?: string | null
          numero: string
          opl_id?: string | null
          origem_ref: string
          origem_tipo: string
          os_id?: string | null
          pecas?: Json
          pedidos_compra?: Json
          placa?: string | null
          responsavel: Json
          seq: number
          situacao?: string
          veiculo_id?: string | null
          veiculo_nome: string
        }
        Update: {
          aberto_por_email?: string
          aberto_por_nome?: string
          aberto_por_nome_pessoa_id?: string | null
          alinhamentos?: Json
          ano?: number
          apontamentos?: Json
          atualizado_em?: string
          autorizacoes?: Json
          avaliacao?: Json | null
          chassi?: string | null
          cliente_contato?: string
          cliente_nome?: string
          copiados?: Json
          criado_em?: string
          custos?: Json
          data_ocorrencia?: string
          descricao_falha?: string
          encerramento?: Json | null
          etapa?: string
          execucao?: Json | null
          fornecedor?: Json | null
          historico?: Json
          id?: string
          motivo_cancelamento?: string | null
          numero?: string
          opl_id?: string | null
          origem_ref?: string
          origem_tipo?: string
          os_id?: string | null
          pecas?: Json
          pedidos_compra?: Json
          placa?: string | null
          responsavel?: Json
          seq?: number
          situacao?: string
          veiculo_id?: string | null
          veiculo_nome?: string
        }
        Relationships: []
      }
      sac_categorias: {
        Row: {
          ativo: boolean | null
          criado_em: string | null
          id: string
          nome: string
          tem_despesas: boolean | null
        }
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
      sac_equipamentos: {
        Row: {
          ativo: boolean | null
          criado_em: string | null
          descricao: string | null
          id: string
          nome: string
        }
        Insert: {
          ativo?: boolean | null
          criado_em?: string | null
          descricao?: string | null
          id?: string
          nome: string
        }
        Update: {
          ativo?: boolean | null
          criado_em?: string | null
          descricao?: string | null
          id?: string
          nome?: string
        }
        Relationships: []
      }
      sac_ordens_servico: {
        Row: {
          acessorios: Json | null
          acompanhamento_engenharia: boolean | null
          aprovado: boolean | null
          aprovador_nome: string | null
          aprovador_nome_pessoa_id: string | null
          arquivos_os: Json | null
          assinatura_aprovacao_url: string | null
          assinatura_saida_url: string | null
          atendimento_externo: Json | null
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
          equipamentos_lista: Json | null
          equipe_id: string | null
          equipe_nome: string | null
          fotos_entrada: Json | null
          fotos_saida: Json | null
          garantia_id: string | null
          horas_cobradas_cotacao: number | null
          id: string
          is_manutencao_veicular: boolean | null
          itens_cotacao: Json | null
          itens_revisados: Json | null
          kpi_execucao_horas: number | null
          kpi_orcamento_horas: number | null
          logs_acompanhamento_eng: Json | null
          lote_descricao: string | null
          lote_id: string | null
          marca: string | null
          materiais_utilizados: Json | null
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
        Insert: {
          acessorios?: Json | null
          acompanhamento_engenharia?: boolean | null
          aprovado?: boolean | null
          aprovador_nome?: string | null
          aprovador_nome_pessoa_id?: string | null
          arquivos_os?: Json | null
          assinatura_aprovacao_url?: string | null
          assinatura_saida_url?: string | null
          atendimento_externo?: Json | null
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
          equipamentos_lista?: Json | null
          equipe_id?: string | null
          equipe_nome?: string | null
          fotos_entrada?: Json | null
          fotos_saida?: Json | null
          garantia_id?: string | null
          horas_cobradas_cotacao?: number | null
          id?: string
          is_manutencao_veicular?: boolean | null
          itens_cotacao?: Json | null
          itens_revisados?: Json | null
          kpi_execucao_horas?: number | null
          kpi_orcamento_horas?: number | null
          logs_acompanhamento_eng?: Json | null
          lote_descricao?: string | null
          lote_id?: string | null
          marca?: string | null
          materiais_utilizados?: Json | null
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
          acessorios?: Json | null
          acompanhamento_engenharia?: boolean | null
          aprovado?: boolean | null
          aprovador_nome?: string | null
          aprovador_nome_pessoa_id?: string | null
          arquivos_os?: Json | null
          assinatura_aprovacao_url?: string | null
          assinatura_saida_url?: string | null
          atendimento_externo?: Json | null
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
          equipamentos_lista?: Json | null
          equipe_id?: string | null
          equipe_nome?: string | null
          fotos_entrada?: Json | null
          fotos_saida?: Json | null
          garantia_id?: string | null
          horas_cobradas_cotacao?: number | null
          id?: string
          is_manutencao_veicular?: boolean | null
          itens_cotacao?: Json | null
          itens_revisados?: Json | null
          kpi_execucao_horas?: number | null
          kpi_orcamento_horas?: number | null
          logs_acompanhamento_eng?: Json | null
          lote_descricao?: string | null
          lote_id?: string | null
          marca?: string | null
          materiais_utilizados?: Json | null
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
      sac_tipos_servico: {
        Row: {
          ativo: boolean | null
          criado_em: string | null
          id: string
          nome: string
        }
        Insert: {
          ativo?: boolean | null
          criado_em?: string | null
          id?: string
          nome: string
        }
        Update: {
          ativo?: boolean | null
          criado_em?: string | null
          id?: string
          nome?: string
        }
        Relationships: []
      }
    }
    Views: {
      crm_oportunidades_basico: {
        Row: {
          atualizado_em: string | null
          cliente_final: string | null
          cliente_id: string | null
          contato: string | null
          criado_em: string | null
          data_sessao: string | null
          estagio_id: string | null
          funil: string | null
          hora_prox_contato: string | null
          hora_sessao: string | null
          id: string | null
          licitacao_processo_id: string | null
          nome_contato: string | null
          numero_edital: string | null
          numero_edital_norm: string | null
          numero_pv: string | null
          orgao: string | null
          orgao_norm: string | null
          participantes: Json | null
          prox_contato: string | null
          responsavel_id: string | null
          responsavel_nome: string | null
          responsavel_nome_norm: string | null
          setor_venda: string | null
          tipo_negocio: string | null
          titulo: string | null
          titulo_norm: string | null
          valor_registrado: number | null
        }
        Insert: {
          atualizado_em?: string | null
          cliente_final?: string | null
          cliente_id?: string | null
          contato?: never
          criado_em?: string | null
          data_sessao?: string | null
          estagio_id?: string | null
          funil?: string | null
          hora_prox_contato?: string | null
          hora_sessao?: string | null
          id?: string | null
          licitacao_processo_id?: string | null
          nome_contato?: never
          numero_edital?: string | null
          numero_edital_norm?: string | null
          numero_pv?: string | null
          orgao?: string | null
          orgao_norm?: string | null
          participantes?: Json | null
          prox_contato?: string | null
          responsavel_id?: string | null
          responsavel_nome?: string | null
          responsavel_nome_norm?: string | null
          setor_venda?: string | null
          tipo_negocio?: string | null
          titulo?: string | null
          titulo_norm?: string | null
          valor_registrado?: never
        }
        Update: {
          atualizado_em?: string | null
          cliente_final?: string | null
          cliente_id?: string | null
          contato?: never
          criado_em?: string | null
          data_sessao?: string | null
          estagio_id?: string | null
          funil?: string | null
          hora_prox_contato?: string | null
          hora_sessao?: string | null
          id?: string | null
          licitacao_processo_id?: string | null
          nome_contato?: never
          numero_edital?: string | null
          numero_edital_norm?: string | null
          numero_pv?: string | null
          orgao?: string | null
          orgao_norm?: string | null
          participantes?: Json | null
          prox_contato?: string | null
          responsavel_id?: string | null
          responsavel_nome?: string | null
          responsavel_nome_norm?: string | null
          setor_venda?: string | null
          tipo_negocio?: string | null
          titulo?: string | null
          titulo_norm?: string | null
          valor_registrado?: never
        }
        Relationships: [
          {
            foreignKeyName: "crm_oportunidades_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "crm_oportunidades_estagio_id_fkey"
            columns: ["estagio_id"]
            isOneToOne: false
            referencedRelation: "crm_estagios_funil"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "crm_oportunidades_licitacao_processo_id_fkey"
            columns: ["licitacao_processo_id"]
            isOneToOne: false
            referencedRelation: "licitacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "crm_oportunidades_licitacao_processo_id_fkey"
            columns: ["licitacao_processo_id"]
            isOneToOne: false
            referencedRelation: "licitacoes_basico"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "crm_oportunidades_responsavel_id_fkey"
            columns: ["responsavel_id"]
            isOneToOne: false
            referencedRelation: "rh_comissoes"
            referencedColumns: ["operador_id"]
          },
          {
            foreignKeyName: "crm_oportunidades_responsavel_id_fkey"
            columns: ["responsavel_id"]
            isOneToOne: false
            referencedRelation: "rh_funcionarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "crm_oportunidades_responsavel_id_fkey"
            columns: ["responsavel_id"]
            isOneToOne: false
            referencedRelation: "rh_funcionarios_basico"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      proximo_numero_os: { Args: never; Returns: string }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}
