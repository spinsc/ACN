// GERADO por ferramentas/tipagem/gerar_tipos_banco.cjs — NÃO editar à mão. Fatia "mencoes" do esquema do banco (só nomes e tipos de coluna).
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
      crm_historico: {
        Row: {
          checklist_estado: any
          conteudo: string | null
          criado_em: string | null
          editado_em: string | null
          editado_por: string | null
          editado_por_pessoa_id: string | null
          estagio_anterior: string | null
          estagio_novo: string | null
          id: string
          oportunidade_id: string | null
          texto: string | null
          tipo: string | null
          usuario_nome: string | null
          usuario_nome_pessoa_id: string | null
        }
        Insert: {
          checklist_estado?: any
          conteudo?: string | null
          criado_em?: string | null
          editado_em?: string | null
          editado_por?: string | null
          editado_por_pessoa_id?: string | null
          estagio_anterior?: string | null
          estagio_novo?: string | null
          id?: string
          oportunidade_id?: string | null
          texto?: string | null
          tipo?: string | null
          usuario_nome?: string | null
          usuario_nome_pessoa_id?: string | null
        }
        Update: {
          checklist_estado?: any
          conteudo?: string | null
          criado_em?: string | null
          editado_em?: string | null
          editado_por?: string | null
          editado_por_pessoa_id?: string | null
          estagio_anterior?: string | null
          estagio_novo?: string | null
          id?: string
          oportunidade_id?: string | null
          texto?: string | null
          tipo?: string | null
          usuario_nome?: string | null
          usuario_nome_pessoa_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "crm_historico_oportunidade_id_fkey"
            columns: ["oportunidade_id"]
            isOneToOne: false
            referencedRelation: "crm_oportunidades"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "crm_historico_oportunidade_id_fkey"
            columns: ["oportunidade_id"]
            isOneToOne: false
            referencedRelation: "crm_oportunidades_basico"
            referencedColumns: ["id"]
          },
        ]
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
      pcp_pedidos_compra: {
        Row: {
          alerta_entrega_mencionado_em: string | null
          centro_custo: string | null
          centro_custo_id: string | null
          codigo_antigo: string | null
          coletado_em: string | null
          coletado_por_nome: string | null
          coletado_por_nome_pessoa_id: string | null
          comprador_email: string | null
          comprador_nome: string | null
          comprador_nome_pessoa_id: string | null
          criado_por: string | null
          criado_por_nome: string | null
          criado_por_nome_pessoa_id: string | null
          criado_por_pessoa_id: string | null
          criado_por_setor: string | null
          data_atualizacao: string | null
          data_conclusao: string | null
          data_criacao: string | null
          data_prevista_recebimento: string | null
          data_recebimento_real: string | null
          data_solicitacao: string | null
          demanda_avulsa_id: string | null
          departamento_id: string | null
          descartado_em: string | null
          descartado_por_nome: string | null
          descartado_por_nome_pessoa_id: string | null
          descricao_material: string | null
          forma_recebimento: string | null
          fornecedor: string | null
          id: string
          itens: any
          justificativa_vencedora: string | null
          link_url: string | null
          motivo_descarte: string | null
          numero_nf: string | null
          numero_oc: string | null
          numero_pedido: string | null
          observacoes: string | null
          observacoes_compra: string | null
          opl: string | null
          oportunidade_id: string | null
          prazo_entrega: string | null
          prazo_prometido_destino: string | null
          prazo_prometido_entrega: string | null
          quantidade: number | null
          quantidade_comprada: number | null
          quantidade_recebida: number | null
          reprocessos: number
          status_antes_descarte: string | null
          status_compra: string | null
          status_execucao: string | null
          tem_divergencia: boolean | null
          tempo_compra_horas: number | null
          ultima_movimentacao_em: string | null
          valor_compra: number | null
          vencedora_id: string | null
          vencedoras: any
          vinculo_descricao: string | null
          vinculo_id: string | null
          vinculo_tipo: string | null
        }
        Insert: {
          alerta_entrega_mencionado_em?: string | null
          centro_custo?: string | null
          centro_custo_id?: string | null
          codigo_antigo?: string | null
          coletado_em?: string | null
          coletado_por_nome?: string | null
          coletado_por_nome_pessoa_id?: string | null
          comprador_email?: string | null
          comprador_nome?: string | null
          comprador_nome_pessoa_id?: string | null
          criado_por?: string | null
          criado_por_nome?: string | null
          criado_por_nome_pessoa_id?: string | null
          criado_por_pessoa_id?: string | null
          criado_por_setor?: string | null
          data_atualizacao?: string | null
          data_conclusao?: string | null
          data_criacao?: string | null
          data_prevista_recebimento?: string | null
          data_recebimento_real?: string | null
          data_solicitacao?: string | null
          demanda_avulsa_id?: string | null
          departamento_id?: string | null
          descartado_em?: string | null
          descartado_por_nome?: string | null
          descartado_por_nome_pessoa_id?: string | null
          descricao_material?: string | null
          forma_recebimento?: string | null
          fornecedor?: string | null
          id?: string
          itens?: any
          justificativa_vencedora?: string | null
          link_url?: string | null
          motivo_descarte?: string | null
          numero_nf?: string | null
          numero_oc?: string | null
          numero_pedido?: string | null
          observacoes?: string | null
          observacoes_compra?: string | null
          opl?: string | null
          oportunidade_id?: string | null
          prazo_entrega?: string | null
          prazo_prometido_destino?: string | null
          prazo_prometido_entrega?: string | null
          quantidade?: number | null
          quantidade_comprada?: number | null
          quantidade_recebida?: number | null
          reprocessos?: number
          status_antes_descarte?: string | null
          status_compra?: string | null
          status_execucao?: string | null
          tem_divergencia?: boolean | null
          tempo_compra_horas?: number | null
          ultima_movimentacao_em?: string | null
          valor_compra?: number | null
          vencedora_id?: string | null
          vencedoras?: any
          vinculo_descricao?: string | null
          vinculo_id?: string | null
          vinculo_tipo?: string | null
        }
        Update: {
          alerta_entrega_mencionado_em?: string | null
          centro_custo?: string | null
          centro_custo_id?: string | null
          codigo_antigo?: string | null
          coletado_em?: string | null
          coletado_por_nome?: string | null
          coletado_por_nome_pessoa_id?: string | null
          comprador_email?: string | null
          comprador_nome?: string | null
          comprador_nome_pessoa_id?: string | null
          criado_por?: string | null
          criado_por_nome?: string | null
          criado_por_nome_pessoa_id?: string | null
          criado_por_pessoa_id?: string | null
          criado_por_setor?: string | null
          data_atualizacao?: string | null
          data_conclusao?: string | null
          data_criacao?: string | null
          data_prevista_recebimento?: string | null
          data_recebimento_real?: string | null
          data_solicitacao?: string | null
          demanda_avulsa_id?: string | null
          departamento_id?: string | null
          descartado_em?: string | null
          descartado_por_nome?: string | null
          descartado_por_nome_pessoa_id?: string | null
          descricao_material?: string | null
          forma_recebimento?: string | null
          fornecedor?: string | null
          id?: string
          itens?: any
          justificativa_vencedora?: string | null
          link_url?: string | null
          motivo_descarte?: string | null
          numero_nf?: string | null
          numero_oc?: string | null
          numero_pedido?: string | null
          observacoes?: string | null
          observacoes_compra?: string | null
          opl?: string | null
          oportunidade_id?: string | null
          prazo_entrega?: string | null
          prazo_prometido_destino?: string | null
          prazo_prometido_entrega?: string | null
          quantidade?: number | null
          quantidade_comprada?: number | null
          quantidade_recebida?: number | null
          reprocessos?: number
          status_antes_descarte?: string | null
          status_compra?: string | null
          status_execucao?: string | null
          tem_divergencia?: boolean | null
          tempo_compra_horas?: number | null
          ultima_movimentacao_em?: string | null
          valor_compra?: number | null
          vencedora_id?: string | null
          vencedoras?: any
          vinculo_descricao?: string | null
          vinculo_id?: string | null
          vinculo_tipo?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pcp_pedidos_compra_centro_custo_id_fkey"
            columns: ["centro_custo_id"]
            isOneToOne: false
            referencedRelation: "centros_custo"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pcp_pedidos_compra_departamento_id_fkey"
            columns: ["departamento_id"]
            isOneToOne: false
            referencedRelation: "compras_departamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pcp_pedidos_compra_vencedora_fk"
            columns: ["vencedora_id"]
            isOneToOne: false
            referencedRelation: "pcp_cotacoes_fornecedores"
            referencedColumns: ["id"]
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
      engenharia_desenvolvimento: {
        Row: {
          anexos: any
          area_livre: string | null
          atualizado_em: string
          cliente_nome: string | null
          cliente_nome_norm: string | null
          concluida: boolean
          criado_em: string
          criado_por: string | null
          criado_por_nome: string | null
          criado_por_nome_pessoa_id: string | null
          criado_por_pessoa_id: string | null
          descricao: string | null
          descricao_norm: string | null
          espera_material: any
          etapas: any
          historico: any
          id: string
          mudancas: any
          numero_opl: string | null
          numero_opl_norm: string | null
          opl_id: string | null
          opl_ids: string[]
          origem: string
          situacao: string
          solicitado_por_setor: string | null
          solicitante_email: string | null
          solicitante_nome: string | null
          solicitante_nome_pessoa_id: string | null
          tipo_desenvolvimento: string | null
          titulo: string
          titulo_norm: string | null
          veiculo_id: string | null
          veiculo_nome: string | null
        }
        Insert: {
          anexos?: any
          area_livre?: string | null
          atualizado_em?: string
          cliente_nome?: string | null
          cliente_nome_norm?: string | null
          concluida?: boolean
          criado_em?: string
          criado_por?: string | null
          criado_por_nome?: string | null
          criado_por_nome_pessoa_id?: string | null
          criado_por_pessoa_id?: string | null
          descricao?: string | null
          descricao_norm?: string | null
          espera_material?: any
          etapas?: any
          historico?: any
          id?: string
          mudancas?: any
          numero_opl?: string | null
          numero_opl_norm?: string | null
          opl_id?: string | null
          opl_ids?: string[]
          origem?: string
          situacao?: string
          solicitado_por_setor?: string | null
          solicitante_email?: string | null
          solicitante_nome?: string | null
          solicitante_nome_pessoa_id?: string | null
          tipo_desenvolvimento?: string | null
          titulo: string
          titulo_norm?: string | null
          veiculo_id?: string | null
          veiculo_nome?: string | null
        }
        Update: {
          anexos?: any
          area_livre?: string | null
          atualizado_em?: string
          cliente_nome?: string | null
          cliente_nome_norm?: string | null
          concluida?: boolean
          criado_em?: string
          criado_por?: string | null
          criado_por_nome?: string | null
          criado_por_nome_pessoa_id?: string | null
          criado_por_pessoa_id?: string | null
          descricao?: string | null
          descricao_norm?: string | null
          espera_material?: any
          etapas?: any
          historico?: any
          id?: string
          mudancas?: any
          numero_opl?: string | null
          numero_opl_norm?: string | null
          opl_id?: string | null
          opl_ids?: string[]
          origem?: string
          situacao?: string
          solicitado_por_setor?: string | null
          solicitante_email?: string | null
          solicitante_nome?: string | null
          solicitante_nome_pessoa_id?: string | null
          tipo_desenvolvimento?: string | null
          titulo?: string
          titulo_norm?: string | null
          veiculo_id?: string | null
          veiculo_nome?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "engenharia_desenvolvimento_opl_id_fkey"
            columns: ["opl_id"]
            isOneToOne: false
            referencedRelation: "oples"
            referencedColumns: ["id"]
          },
        ]
      }
      demandas_avulsas: {
        Row: {
          atualizado_em: string | null
          cancelada_em: string | null
          cancelada_por: string | null
          cancelada_por_pessoa_id: string | null
          centro_custo: string | null
          centro_custo_id: string | null
          criado_em: string | null
          criado_por: string | null
          criado_por_nome: string | null
          criado_por_nome_pessoa_id: string | null
          criado_por_pessoa_id: string | null
          data_fim: string | null
          data_inicio: string | null
          descricao: string | null
          etapas: any
          grupo_id: string | null
          id: string
          informacoes: any
          itens: any
          membros: any
          motivo_cancelamento: string | null
          observacoes: string | null
          origem: string | null
          pagamento_terceiro: any
          pedido_compra_id: string | null
          pintura: boolean
          pintura_pedido_id: string | null
          pintura_servico_id: string | null
          pintura_tipo: string | null
          prazo: string | null
          prioridade: string
          responsavel_email: string | null
          responsavel_nome: string | null
          responsavel_nome_pessoa_id: string | null
          setor: string
          status: string
          titulo: string
          trechos: any
          vinculo_descricao: string | null
          vinculo_id: string | null
          vinculo_tipo: string | null
          vinculos: any
        }
        Insert: {
          atualizado_em?: string | null
          cancelada_em?: string | null
          cancelada_por?: string | null
          cancelada_por_pessoa_id?: string | null
          centro_custo?: string | null
          centro_custo_id?: string | null
          criado_em?: string | null
          criado_por?: string | null
          criado_por_nome?: string | null
          criado_por_nome_pessoa_id?: string | null
          criado_por_pessoa_id?: string | null
          data_fim?: string | null
          data_inicio?: string | null
          descricao?: string | null
          etapas?: any
          grupo_id?: string | null
          id?: string
          informacoes?: any
          itens?: any
          membros?: any
          motivo_cancelamento?: string | null
          observacoes?: string | null
          origem?: string | null
          pagamento_terceiro?: any
          pedido_compra_id?: string | null
          pintura?: boolean
          pintura_pedido_id?: string | null
          pintura_servico_id?: string | null
          pintura_tipo?: string | null
          prazo?: string | null
          prioridade?: string
          responsavel_email?: string | null
          responsavel_nome?: string | null
          responsavel_nome_pessoa_id?: string | null
          setor?: string
          status?: string
          titulo: string
          trechos?: any
          vinculo_descricao?: string | null
          vinculo_id?: string | null
          vinculo_tipo?: string | null
          vinculos?: any
        }
        Update: {
          atualizado_em?: string | null
          cancelada_em?: string | null
          cancelada_por?: string | null
          cancelada_por_pessoa_id?: string | null
          centro_custo?: string | null
          centro_custo_id?: string | null
          criado_em?: string | null
          criado_por?: string | null
          criado_por_nome?: string | null
          criado_por_nome_pessoa_id?: string | null
          criado_por_pessoa_id?: string | null
          data_fim?: string | null
          data_inicio?: string | null
          descricao?: string | null
          etapas?: any
          grupo_id?: string | null
          id?: string
          informacoes?: any
          itens?: any
          membros?: any
          motivo_cancelamento?: string | null
          observacoes?: string | null
          origem?: string | null
          pagamento_terceiro?: any
          pedido_compra_id?: string | null
          pintura?: boolean
          pintura_pedido_id?: string | null
          pintura_servico_id?: string | null
          pintura_tipo?: string | null
          prazo?: string | null
          prioridade?: string
          responsavel_email?: string | null
          responsavel_nome?: string | null
          responsavel_nome_pessoa_id?: string | null
          setor?: string
          status?: string
          titulo?: string
          trechos?: any
          vinculo_descricao?: string | null
          vinculo_id?: string | null
          vinculo_tipo?: string | null
          vinculos?: any
        }
        Relationships: [
          {
            foreignKeyName: "demandas_avulsas_centro_custo_id_fkey"
            columns: ["centro_custo_id"]
            isOneToOne: false
            referencedRelation: "centros_custo"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "demandas_avulsas_pedido_compra_id_fkey"
            columns: ["pedido_compra_id"]
            isOneToOne: false
            referencedRelation: "pcp_pedidos_compra"
            referencedColumns: ["id"]
          },
        ]
      }
      demandas_setoriais: {
        Row: {
          anexos: any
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
          logs_demanda: any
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
          anexos?: any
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
          logs_demanda?: any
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
          anexos?: any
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
          logs_demanda?: any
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
      op_acompanhamentos: {
        Row: {
          criado_em: string | null
          editado_em: string | null
          id: string
          referencia_desc: string | null
          referencia_id: string
          referencia_tipo: string
          setor: string | null
          texto: string
          texto_original: string | null
          usuario_id: string | null
          usuario_nome: string | null
          usuario_nome_pessoa_id: string | null
        }
        Insert: {
          criado_em?: string | null
          editado_em?: string | null
          id?: string
          referencia_desc?: string | null
          referencia_id: string
          referencia_tipo: string
          setor?: string | null
          texto: string
          texto_original?: string | null
          usuario_id?: string | null
          usuario_nome?: string | null
          usuario_nome_pessoa_id?: string | null
        }
        Update: {
          criado_em?: string | null
          editado_em?: string | null
          id?: string
          referencia_desc?: string | null
          referencia_id?: string
          referencia_tipo?: string
          setor?: string | null
          texto?: string
          texto_original?: string | null
          usuario_id?: string | null
          usuario_nome?: string | null
          usuario_nome_pessoa_id?: string | null
        }
        Relationships: []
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
      analise_setores: {
        Row: {
          analisado_em: string | null
          analisado_por: string | null
          analisado_por_pessoa_id: string | null
          id: string
          notas: string | null
          notas_editado_em: string | null
          notas_editado_por: string | null
          notas_editado_por_pessoa_id: string | null
          setor: string
          solicitacao_id: string | null
          status: string | null
        }
        Insert: {
          analisado_em?: string | null
          analisado_por?: string | null
          analisado_por_pessoa_id?: string | null
          id?: string
          notas?: string | null
          notas_editado_em?: string | null
          notas_editado_por?: string | null
          notas_editado_por_pessoa_id?: string | null
          setor: string
          solicitacao_id?: string | null
          status?: string | null
        }
        Update: {
          analisado_em?: string | null
          analisado_por?: string | null
          analisado_por_pessoa_id?: string | null
          id?: string
          notas?: string | null
          notas_editado_em?: string | null
          notas_editado_por?: string | null
          notas_editado_por_pessoa_id?: string | null
          setor?: string
          solicitacao_id?: string | null
          status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "analise_setores_solicitacao_id_fkey"
            columns: ["solicitacao_id"]
            isOneToOne: false
            referencedRelation: "analise_solicitacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      analise_solicitacoes: {
        Row: {
          cancelada_em: string | null
          cancelada_por: string | null
          cancelada_por_pessoa_id: string | null
          criado_em: string | null
          criado_por: string | null
          criado_por_pessoa_id: string | null
          id: string
          motivo_cancelamento: string | null
          origem: string
          origem_id: string
          origem_numero: string | null
          origem_titulo: string | null
          setores: any
          status: string | null
        }
        Insert: {
          cancelada_em?: string | null
          cancelada_por?: string | null
          cancelada_por_pessoa_id?: string | null
          criado_em?: string | null
          criado_por?: string | null
          criado_por_pessoa_id?: string | null
          id?: string
          motivo_cancelamento?: string | null
          origem: string
          origem_id: string
          origem_numero?: string | null
          origem_titulo?: string | null
          setores?: any
          status?: string | null
        }
        Update: {
          cancelada_em?: string | null
          cancelada_por?: string | null
          cancelada_por_pessoa_id?: string | null
          criado_em?: string | null
          criado_por?: string | null
          criado_por_pessoa_id?: string | null
          id?: string
          motivo_cancelamento?: string | null
          origem?: string
          origem_id?: string
          origem_numero?: string | null
          origem_titulo?: string | null
          setores?: any
          status?: string | null
        }
        Relationships: []
      }
      analise_logs: {
        Row: {
          acao: string
          criado_em: string | null
          id: string
          notas: string | null
          origem: string | null
          origem_numero: string | null
          origem_titulo: string | null
          setor: string | null
          setor_id: string | null
          solicitacao_id: string | null
          usuario: string | null
          usuario_pessoa_id: string | null
        }
        Insert: {
          acao: string
          criado_em?: string | null
          id?: string
          notas?: string | null
          origem?: string | null
          origem_numero?: string | null
          origem_titulo?: string | null
          setor?: string | null
          setor_id?: string | null
          solicitacao_id?: string | null
          usuario?: string | null
          usuario_pessoa_id?: string | null
        }
        Update: {
          acao?: string
          criado_em?: string | null
          id?: string
          notas?: string | null
          origem?: string | null
          origem_numero?: string | null
          origem_titulo?: string | null
          setor?: string | null
          setor_id?: string | null
          solicitacao_id?: string | null
          usuario?: string | null
          usuario_pessoa_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "analise_logs_setor_id_fkey"
            columns: ["setor_id"]
            isOneToOne: false
            referencedRelation: "analise_setores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "analise_logs_solicitacao_id_fkey"
            columns: ["solicitacao_id"]
            isOneToOne: false
            referencedRelation: "analise_solicitacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      analise_anexos: {
        Row: {
          criado_em: string | null
          criado_por: string | null
          criado_por_pessoa_id: string | null
          id: string
          nome: string
          setor: string | null
          solicitacao_id: string | null
          url: string
        }
        Insert: {
          criado_em?: string | null
          criado_por?: string | null
          criado_por_pessoa_id?: string | null
          id?: string
          nome: string
          setor?: string | null
          solicitacao_id?: string | null
          url: string
        }
        Update: {
          criado_em?: string | null
          criado_por?: string | null
          criado_por_pessoa_id?: string | null
          id?: string
          nome?: string
          setor?: string | null
          solicitacao_id?: string | null
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "analise_anexos_solicitacao_id_fkey"
            columns: ["solicitacao_id"]
            isOneToOne: false
            referencedRelation: "analise_solicitacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      avisos_sistema: {
        Row: {
          ativo: boolean
          criado_em: string | null
          criado_por: string | null
          criado_por_nome: string | null
          criado_por_nome_pessoa_id: string | null
          criado_por_pessoa_id: string | null
          criticidade: string
          data_expiracao: string | null
          id: string
          mensagem: string
          permanente: boolean
          tipo: string
          titulo: string
        }
        Insert: {
          ativo?: boolean
          criado_em?: string | null
          criado_por?: string | null
          criado_por_nome?: string | null
          criado_por_nome_pessoa_id?: string | null
          criado_por_pessoa_id?: string | null
          criticidade?: string
          data_expiracao?: string | null
          id?: string
          mensagem: string
          permanente?: boolean
          tipo?: string
          titulo: string
        }
        Update: {
          ativo?: boolean
          criado_em?: string | null
          criado_por?: string | null
          criado_por_nome?: string | null
          criado_por_nome_pessoa_id?: string | null
          criado_por_pessoa_id?: string | null
          criticidade?: string
          data_expiracao?: string | null
          id?: string
          mensagem?: string
          permanente?: boolean
          tipo?: string
          titulo?: string
        }
        Relationships: []
      }
    }
    Views: {
      licitacoes_basico: {
        Row: {
          analista_nome: string | null
          atualizado_em: string | null
          criado_em: string | null
          data_disputa: string | null
          horario_sessao: string | null
          id: string | null
          nome_projeto: string | null
          nome_projeto_norm: string | null
          numero: string | null
          numero_norm: string | null
          objeto_principal: string | null
          operador: string | null
          orgao: string | null
          orgao_norm: string | null
          status: string | null
        }
        Insert: {
          analista_nome?: string | null
          atualizado_em?: string | null
          criado_em?: string | null
          data_disputa?: string | null
          horario_sessao?: string | null
          id?: string | null
          nome_projeto?: string | null
          nome_projeto_norm?: string | null
          numero?: string | null
          numero_norm?: string | null
          objeto_principal?: string | null
          operador?: string | null
          orgao?: string | null
          orgao_norm?: string | null
          status?: string | null
        }
        Update: {
          analista_nome?: string | null
          atualizado_em?: string | null
          criado_em?: string | null
          data_disputa?: string | null
          horario_sessao?: string | null
          id?: string | null
          nome_projeto?: string | null
          nome_projeto_norm?: string | null
          numero?: string | null
          numero_norm?: string | null
          objeto_principal?: string | null
          operador?: string | null
          orgao?: string | null
          orgao_norm?: string | null
          status?: string | null
        }
        Relationships: []
      }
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
      mencoes_resolver_todos: {
        Args: {
          p_campo?: string
          p_contexto: string
          p_contexto_id: string
          p_por?: string
        }
        Returns: number
      }
      mencoes_ja_pendente: {
        Args: { p_campo: string; p_contexto_id: string; p_mencionado: string }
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
